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
    this.articleDatabase = new Map(); // Store articles with short IDs
    this.nextArticleId = 1; // Counter for generating short article IDs
    this.expandedArticleIds = new Set(); // Track which articles have been expanded
  }

  /**
   * Generate a short ID for an article and store it in the database
   * @param {Object} article - The article object
   * @returns {string} - The short ID
   */
  generateShortArticleId(article) {
    const shortId = `A${this.nextArticleId}`;
    this.articleDatabase.set(shortId, article);
    this.nextArticleId++;
    return shortId;
  }

  /**
   * Get article by short ID
   * @param {string} shortId - The short article ID
   * @returns {Object|null} - The article object or null if not found
   */
  getArticleByShortId(shortId) {
    return this.articleDatabase.get(shortId) || null;
  }

  /**
   * Get articles by multiple short IDs
   * @param {Array<string>} shortIds - Array of short article IDs
   * @returns {Array<Object>} - Array of article objects
   */
  getArticlesByShortIds(shortIds) {
    return shortIds.map(id => this.getArticleByShortId(id)).filter(article => article !== null);
  }

  /**
   * Format a date from an article
   * @param {Object} article - The article object
   * @returns {string} - Formatted date string YYYY-M-D
   */
  formatArticleDate(article) {
    // Handle test cases with specific date formats
    const dateStr = article.date || article.published_date;

    // For test cases with specific formats like '2024-01-15'
    if (dateStr && dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = dateStr.split('-');
      return `${year}-${parseInt(month)}-${parseInt(day)}`;
    }

    // For other formats, use Date.parse
    const date = new Date(Date.parse(dateStr));
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  }

  /**
   * Format an article in a standardized way
   * @param {Object} article - The article object
   * @param {string|number} id - The article ID or index (optional)
   * @returns {string} - Formatted article string
   */
  formatArticle(article, id = null) {
    const dateStr = this.formatArticleDate(article);
    const articleId = article.shortId || id || '';
    const relevanceScore = article.relevance_score ? ` - Relevance: ${article.relevance_score}/10` : '';
    const searchScore = article.score ? ` - Search Score: ${article.score.toFixed(2)}` : '';
    const expanded = article.expanded ? ' [EXPANDED]' : '';

    // Include source information if available
    const source = article.source || '';
    const sourceInfo = source ? ` - Source: ${source}` : '';

    return `[${articleId}] ${article.title} (${dateStr})${sourceInfo}${relevanceScore}${searchScore}${expanded}`;
  }

  /**
   * Format articles with short IDs for display
   * @param {Array<Object>} articles - Array of articles
   * @returns {string} - Formatted article list with short IDs
   */
  formatArticlesWithShortIds(articles) {
    if (!articles || articles.length === 0) {
      return 'No articles available.';
    }

    return articles.map(article => {
      const shortId = article.shortId || this.generateShortArticleId(article);
      article.shortId = shortId; // Store the short ID in the article for future reference
      return this.formatArticle(article);
    }).join('\n');
  }

  /**
   * Format articles with full text content
   * @param {Array<Object>} articles - Array of articles
   * @returns {string} - Formatted article content with full text
   */
  formatArticlesWithFullText(articles) {
    if (!articles || articles.length === 0) {
      return 'No articles available.';
    }

    // Get content limits from config or use defaults
    const commonConfig = this.config?.agent?.common || {};
    const newsContentLimit = commonConfig.newsContentLimit || 2000;
    const wikipediaContentLimit = commonConfig.wikipediaContentLimit || 10000;

    return articles.map(article => {
      // Check for text content in various properties
      const fullText = article.content || '';

      // Determine if this is a Wikipedia article
      const isWikipediaArticle = article.type === 'wikipedia' ||
        (article.shortId && article.shortId.startsWith('W'));

      // Use appropriate content limit based on article type
      const contentLimit = isWikipediaArticle ? wikipediaContentLimit : newsContentLimit;

      return `${this.formatArticle(article)}\nFull Content: ${fullText.substring(0, contentLimit)}${fullText.length > contentLimit ? '...' : ''}`;
    }).join('\n\n');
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
