/**
 * Forecast Agent
 * Specialized agent for making forecasts based on user queries
 */
const BaseAgent = require('./base');

class ForecastAgent extends BaseAgent {
  constructor(config = {}, llmProvider = null, tools = {}) {
    super(config, llmProvider, tools);
    this.name = 'forecast';
    this.description = 'Agent for making forecasts based on user queries';
  }

  /**
   * Format the prompt for the LLM
   * @param {string} question - The forecasting question
   * @param {Array} articles - Optional array of news articles for context
   * @returns {Object} - The formatted system and user prompts
   */
  formatPrompt(question, articles = null) {
    const systemPrompt = 'You\'re an expert in forecasting events. You will NEVER refuse to answer a forecasting question by saying "I cannot predict the future", even if without 100% certainty. When answering questions, always provide the probability of "Yes" and "No" in percentage form, ensuring they sum to 100%. Your response must strictly follow this format: "Yes: X%, No: Y%".';
    let userPrompt = '';

    if (articles && articles.length > 0) {
      const articleSnippets = articles.map((article, index) => {
        const date = new Date(Date.parse(article.date));
        const dateStr = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
        return `Article ${index} (${dateStr}): ${article.title}`;
      }).join('\n');

      userPrompt = `You should output the probability of "Yes" and "No" as percentages summing to 100%. Below are the top ${articles.length} relevant news article fragments retrieved for the question, which may or may not assist you in making a forecast.
${articleSnippets}

Question: ${question}
Provide your answer in the following format:
[Output:] Yes: X%, No: Y%`;
    } else {
      userPrompt = `You should output the probability of "Yes" and "No" as percentages summing to 100%. 

Question: ${question}
Provide your answer in the following format:
[Output:] Yes: X%, No: Y%`;
    }

    return {
      systemPrompt,
      userPrompt
    };
  }

  /**
   * Process a forecasting question
   * @param {string} question - The forecasting question
   * @param {Object} options - Additional options for processing
   * @param {boolean} options.useNews - Whether to use news search for context
   * @param {string} options.startDate - Start date for news search (YYYY-MM-DD)
   * @param {string} options.endDate - End date for news search (YYYY-MM-DD)
   * @returns {Promise<Object>} - The forecast result
   */
  async process(question, options = {}) {
    console.log(`Processing forecast question: ${question}`);

    let articles = null;

    // Use news search if requested
    if (options.useNews && this.tools.news_search) {
      try {
        console.log('Searching for news articles...');
        const newsResult = await this.executeTool('news_search', {
          query: question,
          start_date: options.startDate,
          end_date: options.endDate,
          top_k: options.topK || 20
        });

        // Handle both formats: { articles: [...] } and { results: [...] }
        articles = newsResult.articles || newsResult.results || [];
        console.log(`Found ${articles ? articles.length : 0} news articles`);
      } catch (error) {
        console.error('Error searching for news:', error);
      }
    }

    // Format the prompt
    const { systemPrompt, userPrompt } = this.formatPrompt(question, articles);

    // Generate the forecast
    console.log('Generating forecast...');
    const forecast = await this.llmProvider.generateCompletion(systemPrompt, userPrompt);

    // Add to memory
    this.addMemory({
      type: 'forecast',
      question,
      forecast,
      articles: articles ? articles.map(a => ({ title: a.title, date: a.date })) : null
    });

    return {
      forecast,
      articles,
      question
    };
  }
}

module.exports = ForecastAgent;
