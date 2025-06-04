/**
 * News Ranker Tool
 * Ranks news articles based on their title and content relevance to a given search query using an LLM
 */
import BaseTool from './base.js';
import { createLLMProvider } from '../llm/index';
import NewsSearchTool from './news';
import { BaseLLMProvider } from '@server/llm/base.js';
import { Article } from '@server/shared/types/Article.types';


interface SearchResults {
  articles?: Article[];
  results?: Article[];
}

interface NewsRankerConfig {
  llmType?: string;
  llmConfig?: Record<string, any>;
  remove_duplicates?: boolean;
  [key: string]: any;
}

interface ExecuteParams {
  query: string;
  start_date: string;
  end_date: string;
  top_k?: number;
  remove_duplicates?: boolean;
}

interface ParameterSchema {
  [key: string]: {
    type: 'string' | 'number' | 'boolean';
    description: string;
    required: boolean;
    default?: any;
  };
}

interface ExecuteResult {
  query: string;
  articles: Article[];
}

export class NewsRankerTool extends BaseTool {
  public readonly name: string = 'news_ranker';
  public readonly description: string = 'Rank news articles based on their relevance to a given search query';
  private llmProvider: BaseLLMProvider | null = null;
  private newsSearchTool: NewsSearchTool | null = null;
  private readonly llmType: string;
  private readonly llmConfig: Record<string, any>;
  private readonly removeDuplicates: boolean;

  constructor(config: NewsRankerConfig = {}) {
    super(config);
    this.llmType = config.llmType || 'anthropic';
    this.llmConfig = config.llmConfig || {};
    this.removeDuplicates = config.remove_duplicates !== undefined ? config.remove_duplicates : true;
  }

  /**
   * Initialize the tool with the given configuration
   * @returns The initialized tool
   */
  public async initialize(): Promise<void> {
    // Initialize the LLM provider
    try {
      this.llmProvider = await createLLMProvider(this.llmType, this.llmConfig);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.warn(`Failed to initialize LLM provider: ${errorMessage}`);
      console.warn('News ranker will use simple keyword matching instead of LLM for relevance scoring');
      this.llmProvider = null;
    }

    // Initialize the news search tool
    this.newsSearchTool = new NewsSearchTool(this.config.apiUrl);
    await this.newsSearchTool.initialize();

  }

  /**
   * Get the parameter schema for the tool
   * @returns The parameter schema
   */
  public getParameterSchema(): ParameterSchema {
    return {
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
   * Rate the relevance of an article to a query using an LLM or keyword matching
   * @param article - The article to evaluate
   * @param query - The search query to evaluate relevance against
   * @returns The relevance score (0-10)
   */
  private async rateArticleRelevance(article: Article, query: string): Promise<number> {
    // If LLM provider is not available, use keyword matching
    if (!this.llmProvider) {
      return this.rateArticleRelevanceByKeywords(article, query);
    }

    // Get current date for reference
    const currentDate = new Date();
    const formattedCurrentDate = `${currentDate.getFullYear()}-${currentDate.getMonth() + 1}-${currentDate.getDate()}`;

    // Extract content and limit to first 1000 characters if it exists
    const content = article.content || '';
    const truncatedContent = content.length > 1000 ? content.substring(0, 1000) + '...' : content;

    const systemPrompt = `You are an expert at evaluating the relevance of news articles to specific search queries.
Your task is to rate how relevant the given news article is to the search query on a scale of 0 to 10, where:
- 0 means completely irrelevant
- 10 means extremely relevant and directly addresses the query

Today's date is ${formattedCurrentDate}.

When evaluating articles:
- Consider both the article title and content in relation to the search query
- The search query represents the specific information need
- Consider the source of the article in relation to the topic:
  * For topics about specific regions or countries, prioritize sources from those regions
  * For example, Canadian news sources are more relevant for Canadian topics than U.S. news sources
  * International sources may be more relevant for global topics
- For rapidly evolving events (breaking news, ongoing crises, current developments), downweigh older news articles slightly:
  * Articles from the past 1-2 weeks should be given priority
  * Articles older than 1 month should be downweighed by 1-2 points if the event is rapidly evolving
- For events with limited news coverage or historical topics, treat recency as less important
- When articles present contradictory information of similar relevance, prefer the more recent article

Provide ONLY a numeric score between 0 and 10, with no explanation or additional text.`;

    const userPrompt = `Search Query: ${query}

Article Title: ${article.title}
Article Date: ${article.date || article.published_date || 'Unknown date'}
Article Source: ${article.source || article.source_name || article.publisher || 'Unknown source'}
Article Content: ${truncatedContent}

Rate the relevance of this article to the search query on a scale of 0-10:`;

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
      return this.rateArticleRelevanceByKeywords(article, query);
    } catch (error) {
      console.error('Error rating article relevance with LLM:', error);
      return this.rateArticleRelevanceByKeywords(article, query);
    }
  }

  /**
   * Rate the relevance of an article to a query using keyword matching
   * @param article - The article to evaluate
   * @param query - The search query used to find the article
   * @returns The relevance score (0-10)
   */
  private rateArticleRelevanceByKeywords(article: Article, query: string): number {
    // Simple keyword matching algorithm
    const title = article.title.toLowerCase();
    const content = (article.content || article.description || article.summary as string || '').toLowerCase();

    // Process query words
    const queryWords = query ? query.toLowerCase()
      .replace(/[.,?!;:()[\]{}'"]/g, '') // Remove punctuation
      .split(/\s+/) // Split by whitespace
      .filter(word => word.length > 2 && !['the', 'and', 'for', 'with', 'what', 'when', 'where', 'why', 'how', 'will', 'does', 'did', 'has', 'have', 'had'].includes(word)) : []; // Filter out common words and short words

    // Count how many query words appear in the title and content
    let titleMatchCount = 0;
    let contentMatchCount = 0;

    for (const word of queryWords) {
      if (title.includes(word)) {
        titleMatchCount++;
      }
      if (content.includes(word)) {
        contentMatchCount++;
      }
    }

    // Calculate score based on percentage of matched words, giving more weight to title matches
    const titleMatchPercentage = queryWords.length > 0 ? (titleMatchCount / queryWords.length) : 0;
    const contentMatchPercentage = queryWords.length > 0 ? (contentMatchCount / queryWords.length) : 0;

    // Title matches are weighted more heavily (70%) than content matches (30%)
    const combinedPercentage = (titleMatchPercentage * 0.7) + (contentMatchPercentage * 0.3);

    // Convert to a 0-10 scale with some weighting to favor higher matches
    const score = Math.min(10, Math.round(combinedPercentage * 12)); // Slightly boost scores

    console.log(`Keyword relevance score for "${article.title}": ${score} (matched ${titleMatchCount}/${queryWords.length} title keywords, ${contentMatchCount}/${queryWords.length} content keywords)`);

    return score;
  }

  /**
   * Execute the news ranker with the given parameters
   * @param params - Parameters for the news ranker
   * @returns The ranked news articles
   */
  public async execute(params: ExecuteParams): Promise<ExecuteResult> {
    const { query, start_date, end_date, top_k = 10 } = params;

    if (!query) {
      throw new Error('Query is required');
    }

    if (!start_date) {
      throw new Error('Start date is required');
    }

    if (!end_date) {
      throw new Error('End date is required');
    }

    if (!this.newsSearchTool) {
      throw new Error('News search tool not initialized');
    }

    console.log('Executing news ranker with parameters:', params);

    try {
      // First, search for news articles
      // Try different query formats to maximize chances of finding articles
      const searchResults: SearchResults = await this.newsSearchTool.execute({
        query,
        start_date,
        end_date,
        top_k: top_k * 2 // Get more articles than needed to ensure we have enough after ranking
      });

      // Extract articles from the search results
      // Handle both formats: { articles: [...] } and { results: [...] }
      let articles = searchResults.articles || searchResults.results || [];

      // If no articles found, try with a more general query
      if (articles.length === 0) {
        console.log('No articles found with specific query.');
        return { 
          query,
          articles: [] 
        };
      }

      console.log(`Found ${articles.length} articles, ranking them by title and content relevance now...`);

      // Rate each article's relevance to the query
      const ratedArticles = await Promise.all(
        articles.map(async (article) => {
          const relevanceScore = await this.rateArticleRelevance(article, query);
          return {
            ...article,
            relevance_score: relevanceScore
          };
        })
      );

      // Sort articles by relevance score (highest first) and filter out articles with 0.0 relevance score
      const rankedArticles = ratedArticles
        .filter(article => article.relevance_score! > 0)
        .sort((a, b) => b.relevance_score! - a.relevance_score!);

      console.log(`Filtered out ${ratedArticles.length - rankedArticles.length} articles with 0.0 relevance score`);

      // Remove duplicate articles based on title if configured to do so
      let dedupedArticles: Article[];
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
        query,
        articles: finalArticles
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Error in news ranker execution:', error);
      throw new Error(`News ranker error: ${errorMessage}`);
    }
  }

  /**
   * Remove duplicate articles based on their titles
   * @param articles - The array of articles to deduplicate
   * @returns The array of articles with duplicates removed
   */
  private removeDuplicateArticles(articles: Article[]): Article[] {
    const uniqueArticles: Article[] = [];
    const titleMap = new Map<string, boolean>();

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

export default NewsRankerTool;