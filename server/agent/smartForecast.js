/**
 * Smart Forecast Agent
 * Advanced agent for making forecasts based on user queries with improved search capabilities
 */
const ForecastAgent = require('./forecast');

class SmartForecastAgent extends ForecastAgent {
  constructor(config = {}, llmProvider = null, tools = {}) {
    super(config, llmProvider, tools);
    this.name = 'smart_forecast';
    this.description = 'Advanced agent for making forecasts with LLM-generated search queries and ranked results';
    this.queryLLMProvider = null;
  }

  /**
   * Initialize the agent with the given configuration
   * @returns {Promise<SmartForecastAgent>} - The initialized agent
   */
  async initialize() {
    // Initialize the query LLM provider (can be the same as the main LLM provider)
    if (!this.queryLLMProvider && this.llmProvider) {
      this.queryLLMProvider = this.llmProvider;
    }

    return this;
  }

  /**
   * Generate a search query based on the forecasting question using an LLM
   * @param {string} question - The forecasting question
   * @returns {Promise<string>} - The generated search query
   */
  async generateSearchQuery(question) {
    console.log(`Generating search query for question: ${question}`);

    const systemPrompt = `You are an expert at generating effective search queries for news articles. 
Your task is to convert a forecasting question into a search query that will find the most relevant news articles.
Your search query should:
1. Focus on the key entities and concepts in the question
2. Include relevant synonyms or related terms
3. Be concise and specific
4. Exclude unnecessary words like "will", "is", "the", etc.
5. NOT include any special operators or syntax

Provide ONLY the search query with no explanation or additional text.`;

    const userPrompt = `Convert the following forecasting question into an effective search query for finding relevant news articles:

Question: ${question}

Search Query:`;

    try {
      const query = await this.llmProvider.generateCompletion(systemPrompt, userPrompt, {
        temperature: 0.3, // Low temperature for more focused queries
        max_tokens: 50    // Keep queries concise
      });

      // Clean up the query (remove quotes, trim whitespace)
      const cleanedQuery = query.replace(/["']/g, '').trim();
      console.log(`Generated search query: ${cleanedQuery}`);

      return cleanedQuery;
    } catch (error) {
      console.error('Error generating search query:', error);
      // Fall back to using the original question as the query
      console.log('Falling back to original question as query');
      return question;
    }
  }

  /**
   * Process a forecasting question with enhanced search capabilities
   * @param {string} question - The forecasting question
   * @param {Object} options - Additional options for processing
   * @param {boolean} options.useNews - Whether to use news search for context
   * @param {string} options.startDate - Start date for news search (YYYY-MM-DD)
   * @param {string} options.endDate - End date for news search (YYYY-MM-DD)
   * @returns {Promise<Object>} - The forecast result
   */
  async process(question, options = {}) {
    console.log(`Processing smart forecast question: ${question}`);

    let articles = null;
    let query = question;

    // Use news search if requested
    if (options.useNews) {
      try {
        // Generate a better search query using LLM
        query = await this.generateSearchQuery(question);
        console.log(`Using generated search query: ${query}`);

        // Use the news ranker tool if available
        if (this.tools.news_ranker) {
          console.log('Using news ranker for search...');
          const rankerResult = await this.executeTool('news_ranker', {
            question: question,
            query: query,
            start_date: options.startDate,
            end_date: options.endDate,
            top_k: options.topK || 10,
            remove_duplicates: options.removeDuplicates !== undefined ? options.removeDuplicates : undefined
          });

          articles = rankerResult.articles || [];
          console.log(`Found ${articles.length} ranked news articles`);
        }
        // Fall back to regular news search if ranker not available
        else if (this.tools.news_search) {
          console.log('News ranker not available, falling back to regular search...');
          const newsResult = await this.executeTool('news_search', {
            query: query,
            start_date: options.startDate,
            end_date: options.endDate,
            top_k: options.topK || 20
          });

          articles = newsResult.articles || newsResult.results || [];
          console.log(`Found ${articles.length} news articles`);
        }
      } catch (error) {
        console.error('Error in smart search process:', error);
      }
    }

    // Format the prompt
    const { systemPrompt, userPrompt } = this.formatPrompt(question, articles);

    // Generate the forecast
    console.log('Generating forecast...');
    const forecast = await this.llmProvider.generateCompletion(systemPrompt, userPrompt);

    // Add to memory
    this.addMemory({
      type: 'smart_forecast',
      question,
      query,
      forecast,
      articles: articles ? articles.map(a => ({
        title: a.title,
        date: a.date,
        relevance_score: a.relevance_score
      })) : null
    });

    return {
      forecast,
      articles,
      question,
      query
    };
  }
}

module.exports = SmartForecastAgent;
