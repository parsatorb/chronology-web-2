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
    this.config = config; // Store the full config for later use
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
   * @param {Object} options - Additional options including custom today date
   * @returns {Promise<string>} - The generated search query
   */
  async generateSearchQuery(question, options = {}) {
    console.log(`Generating search query for question: ${question}`);

    // Allow overriding "today" for testing or simulating different dates
    let currentDate;
    if (options.today) {
      currentDate = new Date(options.today);
    } else {
      currentDate = new Date();
    }

    const formattedCurrentDate = this.formatDateYYYYMMDD(currentDate);

    const systemPrompt = `You are an expert at generating effective search queries for news articles. 
Your task is to convert a forecasting question into a search query that will find the most relevant news articles.
Your search query should:
1. Focus on the key entities and concepts in the question
2. Include relevant synonyms or related terms
3. Be concise and specific
4. Exclude unnecessary words like "will", "is", "the", etc.
5. NOT include any special operators or syntax

TODAY'S DATE IS: ${formattedCurrentDate}

Consider the time context of the question when generating your query and date range. For questions about:
- YOU MUST ALWAYS set both start_date and end_date parameters yourself - DO NOT rely on defaults
- The end_date must not be after today's date (${formattedCurrentDate})
- Choose date ranges based on the forecasting question's time context
- For rapidly evolving events (e.g., breaking news, ongoing crises), use very tight ranges (1-2 weeks)
- For standard recent events, use a moderate range (e.g., last 1-3 months)
- For events with limited news coverage, use broader ranges (3-6 months or more)
- For historical trends or long-term forecasts, use a wider range (6-12 months)
- For questions about specific events, focus on dates surrounding those events
- When articles present contradictory information, prefer more recent articles

Provide ONLY the search query with no explanation or additional text.

Your output should look like this: 
{
    "query": "search terms",
    "start_date": "YYYY-MM-DD", // You SHOULD set this date range parameter
    "end_date": "YYYY-MM-DD"    // You SHOULD set this date range parameter
}
`;

    const userPrompt = `Convert the following forecasting question into an effective search query for finding relevant news articles:

Question: ${question}

Output: `

    try {
      const output = await this.llmProvider.generateCompletion(systemPrompt, userPrompt, {
        temperature: 0.3, // Low temperature for more focused queries
        max_tokens: 50    // Keep queries concise
      });

      // Clean up the query (remove quotes, trim whitespace)
      const { query, start_date, end_date } = JSON.parse(output);
      const startDate = start_date;
      const endDate = end_date;
      const cleanedQuery = query.replace(/["']/g, '').trim();
      console.log(`Generated search query: ${cleanedQuery}`);
      console.log(`Generated start date: ${startDate}`);
      console.log(`Generated end date: ${endDate}`);

      return { query: cleanedQuery, startDate, endDate };
    } catch (error) {
      console.error('Error generating search query:', error);
      // Fall back to using the original question as the query
      console.log('Falling back to original question as query');
      const { startDate, endDate } = this.getDefaultDateRange();
      return { query: question, startDate, endDate };
    }
  }

  /**
   * Format a date as YYYY-MM-DD, ensuring months and days are two digits
   * @param {Date} date - The date to format
   * @returns {string} - The formatted date string
   */
  formatDateYYYYMMDD(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }


  createLocalDate(dateString) {
    // 1. Split the string into parts
    const parts = dateString.split('-');

    // 2. Extract year, month, and day as numbers
    //    Ensure they are parsed as base-10 integers.
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    // 3. Create the Date object.
    //    IMPORTANT: The month parameter is 0-indexed (0=Jan, 1=Feb, ...),
    //    so we need to subtract 1 from the parsed month.
    //    This constructor (year, month, day) ALWAYS uses local time.
    const localDate = new Date(year, month - 1, day);

    return localDate;
  }

  /**
   * Calculate default date range for news queries based on the current date
   * @param {Object} options - Options containing today parameter
   * @returns {Object} - Object with startDate and endDate
   */
  getDefaultDateRange(options = {}) {
    // Allow overriding "today" for testing or simulating different dates
    let currentDate;
    if (options.today) {
      console.log(`Using custom "today" date: ${options.today}`);
      currentDate = this.createLocalDate(options.today);
    } else {
      currentDate = new Date();
    }
    const defaultStartDate = new Date(currentDate.getTime());
    defaultStartDate.setMonth(defaultStartDate.getMonth() - 1);
    const formattedDefaultStartDate = this.formatDateYYYYMMDD(defaultStartDate);
    const formattedCurrentDate = this.formatDateYYYYMMDD(currentDate);

    console.log(`Using date range: ${formattedDefaultStartDate} to ${formattedCurrentDate}`);

    return {
      startDate: formattedDefaultStartDate,
      endDate: formattedCurrentDate
    };
  }

  /**
   * Format the prompt for the LLM with current date information
   * @param {string} question - The forecasting question
   * @param {Array} articles - Optional array of news articles for context
   * @param {Object} options - Additional options for formatting
   * @returns {Object} - The formatted system and user prompts
   */
  formatPrompt(question, articles = null, options = {}) {
    // Allow overriding "today" for testing or simulating different dates
    let currentDate;
    if (options.today) {
      currentDate = new Date(options.today);
    } else {
      currentDate = new Date();
    }

    const formattedCurrentDate = this.formatDateYYYYMMDD(currentDate);
    // Format time with leading zeros for hours, minutes, and seconds
    const hours = String(currentDate.getHours()).padStart(2, '0');
    const minutes = String(currentDate.getMinutes()).padStart(2, '0');
    const seconds = String(currentDate.getSeconds()).padStart(2, '0');
    const formattedCurrentDateTime = `${formattedCurrentDate} ${hours}:${minutes}:${seconds}`;

    let systemPrompt = `You're an expert in forecasting events. You will NEVER refuse to answer a forecasting question by saying "I cannot predict the future", even if without 100% certainty. When answering questions, always provide the probability of "Yes" and "No" in percentage form, ensuring they sum to 100%. Your response must strictly follow this format: {"Yes": X, "No": Y} (X+Y=100).

TODAY'S DATE AND TIME IS: ${formattedCurrentDateTime}

IMPORTANT: Always consider the current date when making forecasts. For questions about future events, assess how much time remains until the event date. For questions about past events, consider how much time has passed since the event.`;

    let userPrompt = '';

    if (articles && articles.length > 0) {
      const articlesText = this.formatArticlesWithShortIds(articles || []);
      userPrompt = `You should output the probability of "Yes" and "No" as percentages summing to 100%. Below are the top ${articles.length} relevant news article fragments retrieved for the question, which may or may not assist you in making a forecast.
${articlesText}

Question: ${question}
Provide your answer in the following format:
{"Yes": X, "No": Y}`;
    } else {
      userPrompt = `You should output the probability of "Yes" and "No" as percentages summing to 100%. 

Question: ${question}
Provide your answer in the following format:
{"Yes": X, "No": Y}`;
    }

    return {
      systemPrompt,
      userPrompt
    };
  }

  /**
   * Process a forecasting question with enhanced search capabilities
   * @param {string} question - The forecasting question
   * @param {Object} options - Additional options for processing
   * @param {boolean} options.useNews - Whether to use news search for context
   * @param {string} options.today - Override for current date (YYYY-MM-DD) for testing or simulating different dates
   * @param {number} options.topK - Number of articles to retrieve (default: 10 for ranker, 20 for regular search)
   * @param {boolean} options.removeDuplicates - Whether to remove duplicate articles (default: true)
   * @returns {Promise<Object>} - The forecast result
   */
  async process(question, options = {}) {
    console.log(`Processing smart forecast question: ${question}`);

    let articles = null;
    let query = question;

    // Use news search if requested
    if (options.useNews) {
      try {
        // Generate a better search query using LLM with the same options (including custom today date)
        let searchResult = await this.generateSearchQuery(question, options);
        query = searchResult.query; // Update the outer query variable with the generated query
        let { startDate, endDate } = searchResult;
        console.log(`Using generated search query: ${query} ${startDate} ${endDate}`);

        // Use the news ranker tool if available
        if (this.tools.news_ranker) {
          console.log('Using news ranker for search...');
          const rankerResult = await this.executeTool('news_ranker', {
            query: query,
            start_date: startDate,
            end_date: endDate,
            top_k: options.topK || 20,
            remove_duplicates: options.removeDuplicates !== undefined ? options.removeDuplicates : true
          });

          articles = rankerResult.articles || [];
          console.log(`Found ${articles.length} ranked news articles`);
        }
        // Fall back to regular news search if ranker not available
        else if (this.tools.news_search) {
          console.log('News ranker not available, falling back to regular search...');
          const newsResult = await this.executeTool('news_search', {
            query: query,
            start_date: startDate,
            end_date: endDate,
            top_k: options.topK || 40
          });

          articles = newsResult.articles || newsResult.results || [];
          console.log(`Found ${articles.length} news articles`);
        }
      } catch (error) {
        console.error('Error in smart search process:', error);
      }
    }

    // Format the prompt with the same options (including custom today date)
    const { systemPrompt, userPrompt } = this.formatPrompt(question, articles, options);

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
