/**
 * News Ranker Tool
 * Ranks news articles based on their title's relevance to a given question using an LLM
 */
const BaseTool = require('./base');
const { createLLMProvider } = require('../llm');
const NewsSearchTool = require('./news');

class NewsRankerTool extends BaseTool {
  constructor(config = {}) {
    super(config);
    this.name = 'news_ranker';
    this.description = 'Rank news articles based on their title\'s relevance to a given question';
    this.llmProvider = null;
    this.newsSearchTool = null;
    this.llmType = config.llmType || 'anthropic';
    this.llmConfig = config.llmConfig || {};
    this.removeDuplicates = config.remove_duplicates !== undefined ? config.remove_duplicates : true;
  }

  /**
   * Initialize the tool with the given configuration
   * @returns {Promise<NewsRankerTool>} - The initialized tool
   */
  async initialize() {
    // Initialize the LLM provider
    try {
      this.llmProvider = await createLLMProvider(this.llmType, this.llmConfig);
    } catch (error) {
      console.warn(`Failed to initialize LLM provider: ${error.message}`);
      console.warn('News ranker will use simple keyword matching instead of LLM for relevance scoring');
      this.llmProvider = null;
    }

    // Initialize the news search tool
    this.newsSearchTool = new NewsSearchTool(this.config);
    await this.newsSearchTool.initialize();

    return this;
  }

  /**
   * Get the parameter schema for the tool
   * @returns {Object} - The parameter schema
   */
  getParameterSchema() {
    return {
      question: {
        type: 'string',
        description: 'The question to evaluate article title relevance against',
        required: true
      },
      query: {
        type: 'string',
        description: 'The search query for finding news articles',
        required: true
      },
      start_date: {
        type: 'string',
        description: 'The start date for the search (YYYY-MM-DD)',
        required: true
      },
      end_date: {
        type: 'string',
        description: 'The end date for the search (YYYY-MM-DD)',
        required: true
      },
      top_k: {
        type: 'number',
        description: 'The number of results to return',
        required: false,
        default: 10
      },
      remove_duplicates: {
        type: 'boolean',
        description: 'Whether to remove duplicate articles based on title',
        required: false,
        default: true
      }
    };
  }

  /**
   * Rate the relevance of an article title to a question using an LLM or keyword matching
   * @param {string} question - The question to evaluate relevance against
   * @param {Object} article - The article with title to evaluate
   * @returns {Promise<number>} - The relevance score (0-10)
   */
  async rateArticleTitleRelevance(question, article) {
    // If LLM provider is not available, use keyword matching
    if (!this.llmProvider) {
      return this.rateArticleTitleRelevanceByKeywords(question, article);
    }

    // Get current date for reference
    const currentDate = new Date();
    const formattedCurrentDate = `${currentDate.getFullYear()}-${currentDate.getMonth() + 1}-${currentDate.getDate()}`;

    const systemPrompt = `You are an expert at evaluating the relevance of news article titles to specific questions.
Your task is to rate how relevant the given news article title is to the question on a scale of 0 to 10, where:
- 0 means completely irrelevant
- 10 means extremely relevant and directly addresses the question

Today's date is ${formattedCurrentDate}.

When evaluating articles:
- Relevance to the question is the PRIMARY criteria - irrelevant articles should still receive low scores regardless of date
- Consider the source of the article in relation to the question:
  * For questions about specific regions or countries, prioritize sources from those regions
  * For example, Canadian news sources are more relevant for questions about Canada than U.S. news sources
  * International sources may be more relevant for global questions
- For rapidly evolving events (breaking news, ongoing crises, current developments), downweigh older news articles slightly:
  * Articles from the past 1-2 weeks should be given priority
  * Articles older than 1 month should be downweighed by 1-2 points if the event is rapidly evolving
- For events with limited news coverage or historical topics, treat recency as less important
- When articles present contradictory information of similar relevance, prefer the more recent article

Provide ONLY a numeric score between 0 and 10, with no explanation or additional text.`;

    const userPrompt = `Question: ${question}

Article Title: ${article.title}
Article Date: ${article.date || article.published_date || 'Unknown date'}
Article Source: ${article.source || article.source_name || article.publisher || 'Unknown source'}

Rate the relevance of this article title to the question on a scale of 0-10:`;

    try {
      const response = await this.llmProvider.generateCompletion(systemPrompt, userPrompt, {
        temperature: 0.1, // Low temperature for more consistent ratings
        max_tokens: 10    // We only need a number
      });

      // Extract the numeric score from the response
      const scoreMatch = response.match(/(\d+(\.\d+)?)/);
      if (scoreMatch) {
        const score = parseFloat(scoreMatch[0]);
        // Ensure the score is within the 0-10 range
        return Math.min(Math.max(score, 0), 10);
      }

      console.warn('Could not extract numeric score from LLM response:', response);
      return this.rateArticleTitleRelevanceByKeywords(question, article);
    } catch (error) {
      console.error('Error rating article title relevance with LLM:', error);
      return this.rateArticleTitleRelevanceByKeywords(question, article);
    }
  }

  /**
   * Rate the relevance of an article title to a question using keyword matching
   * @param {string} question - The question to evaluate relevance against
   * @param {Object} article - The article with title to evaluate
   * @returns {number} - The relevance score (0-10)
   */
  rateArticleTitleRelevanceByKeywords(question, article) {
    // Simple keyword matching algorithm
    const title = article.title.toLowerCase();
    const questionWords = question.toLowerCase()
      .replace(/[.,?!;:()[\]{}'"]/g, '') // Remove punctuation
      .split(/\s+/) // Split by whitespace
      .filter(word => word.length > 2 && !['the', 'and', 'for', 'with', 'what', 'when', 'where', 'why', 'how', 'will', 'does', 'did', 'has', 'have', 'had'].includes(word)); // Filter out common words and short words

    // Count how many question words appear in the title
    let matchCount = 0;
    for (const word of questionWords) {
      if (title.includes(word)) {
        matchCount++;
      }
    }

    // Calculate score based on percentage of matched words
    const matchPercentage = questionWords.length > 0 ? (matchCount / questionWords.length) : 0;

    // Convert to a 0-10 scale with some weighting to favor higher matches
    const score = Math.min(10, Math.round(matchPercentage * 12)); // Slightly boost scores

    console.log(`Keyword relevance score for "${article.title}": ${score} (matched ${matchCount}/${questionWords.length} keywords)`);

    return score;
  }

  /**
   * Execute the news ranker with the given parameters
   * @param {Object} params - Parameters for the news ranker
   * @param {string} params.question - The question to evaluate article title relevance against
   * @param {string} params.query - The search query for finding news articles
   * @param {string} params.start_date - The start date for the search (YYYY-MM-DD)
   * @param {string} params.end_date - The end date for the search (YYYY-MM-DD)
   * @param {number} params.top_k - The number of results to return
   * @returns {Promise<Object>} - The ranked news articles
   */
  async execute(params = {}) {
    const { question, query, start_date, end_date, top_k = 10 } = params;

    if (!question) {
      throw new Error('Question is required');
    }

    if (!query) {
      throw new Error('Query is required');
    }

    if (!start_date) {
      throw new Error('Start date is required');
    }

    if (!end_date) {
      throw new Error('End date is required');
    }

    console.log('Executing news ranker with parameters:', params);

    try {
      // First, search for news articles
      // Try different query formats to maximize chances of finding articles
      let searchResults = await this.newsSearchTool.execute({
        query,
        start_date,
        end_date,
        top_k: top_k * 2 // Get more articles than needed to ensure we have enough after ranking
      });

      // console.log('Search results:', JSON.stringify(searchResults, null, 2));

      // Extract articles from the search results
      // Handle both formats: { articles: [...] } and { results: [...] }
      let articles = searchResults.articles || searchResults.results || [];

      // If no articles found, try with a more general query
      if (articles.length === 0) {
        console.log('No articles found with specific query.');
        return { articles: [] };
      }

      console.log(`Found ${articles.length} articles, ranking them by title relevance now...`);

      // Rate each article's title relevance to the question
      const ratedArticles = await Promise.all(
        articles.map(async (article) => {
          const relevanceScore = await this.rateArticleTitleRelevance(question, article);
          return {
            ...article,
            relevance_score: relevanceScore
          };
        })
      );

      // Sort articles by relevance score (highest first) and filter out articles with 0.0 relevance score
      const rankedArticles = ratedArticles
        .filter(article => article.relevance_score > 0)
        .sort((a, b) => b.relevance_score - a.relevance_score);

      console.log(`Filtered out ${ratedArticles.length - rankedArticles.length} articles with 0.0 relevance score`);

      // Remove duplicate articles based on title if configured to do so
      let dedupedArticles;
      // Check if remove_duplicates is explicitly set in params, otherwise use the default
      const shouldRemoveDuplicates = params.remove_duplicates !== undefined ?
        params.remove_duplicates : this.removeDuplicates;

      if (shouldRemoveDuplicates) {
        dedupedArticles = this.removeDuplicateArticles(rankedArticles);
      } else {
        dedupedArticles = rankedArticles;
        console.log('Keeping duplicate articles as requested');
      }

      // Take only the top k most relevant articles
      const finalArticles = dedupedArticles.slice(0, top_k);

      return {
        question,
        query,
        articles: finalArticles
      };
    } catch (error) {
      console.error('Error in news ranker execution:', error);
      throw new Error(`News ranker error: ${error.message}`);
    }
  }

  /**
   * Remove duplicate articles based on their titles
   * @param {Array} articles - The array of articles to deduplicate
   * @returns {Array} - The array of articles with duplicates removed
   */
  removeDuplicateArticles(articles) {
    const uniqueArticles = [];
    const titleMap = new Map();

    for (const article of articles) {
      // Normalize the title by converting to lowercase and removing extra whitespace
      const normalizedTitle = article.title.toLowerCase().trim().replace(/\s+/g, ' ');

      // If we haven't seen this title before, add it to our unique articles
      if (!titleMap.has(normalizedTitle)) {
        titleMap.set(normalizedTitle, true);
        uniqueArticles.push(article);
      } else {
        console.log(`Removing duplicate article: "${article.title}"`);
      }
    }

    console.log(`Removed ${articles.length - uniqueArticles.length} duplicate articles`);
    return uniqueArticles;
  }
}

module.exports = NewsRankerTool;
