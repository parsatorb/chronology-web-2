// ForecastAgent.ts
/**
 * Forecast Agent
 * Specialized agent for making forecasts based on user queries
 * (ES 2022 module, TypeScript)
 */

import { AppConfig } from '@server/config/default';
import { BaseAgent } from './base';
import { BaseLLMProvider } from '@server/llm/base';
import { Article } from '@server/shared/types/Article.types';
import BaseTool from '@server/tools/base';

export interface ProcessOptions {
  useNews?: boolean;
  startDate?: string;
  endDate?: string;
  topK?: number;
  [key: string]: unknown;
}

interface NewsResult {
  articles?: Article[];
  results?: Article[];
  [key: string]: unknown;
}

export class ForecastAgent extends BaseAgent {
  /** Override BaseAgent name */
  override name = 'forecast';

  /** Override BaseAgent description */
  override description = 'Agent for making forecasts based on user queries';

  /** Store articles by short ID */
  protected articleDatabase: Map<string, Article> = new Map();

  /** Counter for generating short article IDs */
  protected nextArticleId = 1;

  /** Track which articles have been expanded */
  protected expandedArticleIds: Set<string> = new Set();

  constructor(
    config: AppConfig,
    tools: Record<string, BaseTool> = {},
    llmProvider: BaseLLMProvider,
  ) {
    super(config, tools, llmProvider,);
  }

  /**
   * Generate a short ID for an article and store it in the database
   */
  generateShortArticleId(article: Article): string {
    const shortId = `A${this.nextArticleId}`;
    this.articleDatabase.set(shortId, article);
    this.nextArticleId++;
    return shortId;
  }

  /**
   * Get article by short ID
   */
  getArticleByShortId(shortId: string): Article | null {
    return this.articleDatabase.get(shortId) || null;
  }

  /**
   * Get articles by multiple short IDs
   */
  getArticlesByShortIds(shortIds: string[]): Article[] {
    return shortIds
      .map((id) => this.getArticleByShortId(id))
      .filter((article): article is Article => article !== null);
  }

  /**
   * Format a date from an article (YYYY-M-D)
   */
  formatArticleDate(article: Article): string {
    const dateStr = article.date || article.published_date || '';
    // If already in YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split('-');
      return `${year}-${parseInt(month, 10)}-${parseInt(day, 10)}`;
    }
    // Fallback to Date.parse
    const parsed = Date.parse(dateStr);
    if (isNaN(parsed)) {
      return '';
    }
    const dt = new Date(parsed);
    return `${dt.getFullYear()}-${dt.getMonth() + 1}-${dt.getDate()}`;
  }

  /**
   * Format a single article into a standardized string
   */
  formatArticle(article: Article, id: string | number | null = null): string {
    const dateStr = this.formatArticleDate(article);
    const articleId = article.shortId ?? (id !== null ? String(id) : '');
    const relevanceScore = article.relevance_score
      ? ` - Relevance: ${article.relevance_score}/10`
      : '';
    const searchScore = typeof article.score === 'number'
      ? ` - Search Score: ${article.score.toFixed(2)}`
      : '';
    const expandedFlag = article.expanded ? ' [EXPANDED]' : '';
    const sourceInfo = article.source ? ` - Source: ${article.source}` : '';

    return `[${articleId}] ${article.title} (${dateStr})${sourceInfo}${relevanceScore}${searchScore}${expandedFlag}`;
  }

  /**
   * Format an array of articles, generating and embedding short IDs
   */
  formatArticlesWithShortIds(articles: Article[]): string {
    if (!articles || articles.length === 0) {
      return 'No articles available.';
    }

    return articles
      .map((article) => {
        const shortId = article.shortId ?? this.generateShortArticleId(article);
        article.shortId = shortId;
        return this.formatArticle(article);
      })
      .join('\n');
  }

  /**
   * Format an array of articles with their full text (truncated by config)
   */
  formatArticlesWithFullText(articles: Article[]): string {
    if (!articles || articles.length === 0) {
      return 'No articles available.';
    }

    const commonConfig = (this.config.agent as Record<string, any>)?.common || {};
    const newsContentLimit =
      typeof commonConfig.newsContentLimit === 'number'
        ? commonConfig.newsContentLimit
        : 2000;
    const webpageContentLimit =
      typeof commonConfig.webpageContentLimit === 'number'
        ? commonConfig.webpageContentLimit
        : 10000;
    const wikipediaContentLimit =
      typeof commonConfig.wikipediaContentLimit === 'number'
        ? commonConfig.wikipediaContentLimit
        : 10000;

    return articles
      .map((article) => {
        const fullText = article.content ?? '';
        const isWikipedia =
          article.type === 'wikipedia' ||
          (article.shortId?.startsWith('W') ?? false);
        const isWebpage = article.type === 'google' ||
          (article.shortId?.startsWith('G') ?? false);
        let limit;
        if (isWikipedia) {
          limit = wikipediaContentLimit;
        } else if (isWebpage) {
          limit = webpageContentLimit;
        } else {
          limit = newsContentLimit;
        }
        const truncated =
          fullText.length > limit ? fullText.substring(0, limit) + '...' : fullText;
        return `${this.formatArticle(article)}\nFull Content: ${truncated}`;
      })
      .join('\n\n');
  }

  /**
   * Format the prompt payload for the LLM
   */
  formatPrompt(
    question: string,
    articles: Article[] | null = null
  ): { systemPrompt: string; userPrompt: string } {
    const systemPrompt =
      "You're an expert in forecasting events. You will NEVER refuse to answer a forecasting question by saying \"I cannot predict the future\", even if without 100% certainty. When answering questions, always provide the probability of \"Yes\" and \"No\" in percentage form, ensuring they sum to 100%. Your response must strictly follow this format: \"Yes: X%, No: Y%\".";

    let userPrompt: string;
    if (articles && articles.length > 0) {
      const snippets = articles
        .map((article, idx) => {
          const parsed = Date.parse(article.date ?? '');
          const dt = isNaN(parsed) ? new Date() : new Date(parsed);
          const dateStr = `${dt.getFullYear()}-${dt.getMonth() + 1}-${dt.getDate()}`;
          return `Article ${idx} (${dateStr}): ${article.title}`;
        })
        .join('\n');

      userPrompt = `You should output the probability of "Yes" and "No" as percentages summing to 100%. Below are the top ${articles.length
        } relevant news article fragments retrieved for the question, which may or may not assist you in making a forecast.
${snippets}

Question: ${question}
Provide your answer in the following format:
[Output:] Yes: X%, No: Y%`;
    } else {
      userPrompt = `You should output the probability of "Yes" and "No" as percentages summing to 100%.

Question: ${question}
Provide your answer in the following format:
[Output:] Yes: X%, No: Y%`;
    }

    return { systemPrompt, userPrompt };
  }

  /**
   * Process a forecasting question
   */
  override async process(
    question: string,
    options: ProcessOptions = {}
  ): Promise<{ forecast: string; articles: Article[] | null; question: string }> {
    console.log(`Processing forecast question: ${question}`);

    let articles: Article[] | null = null;

    if (options.useNews && this.tools.news_search) {
      try {
        console.log('Searching for news articles...');
        const newsResult = (await this.executeTool('news_search', {
          query: question,
          start_date: options.startDate,
          end_date: options.endDate,
          top_k: options.topK ?? 20,
        })) as NewsResult;

        articles = newsResult.articles ?? newsResult.results ?? [];
        console.log(`Found ${articles.length} news articles`);
      } catch (err) {
        console.error('Error searching for news:', err);
      }
    }

    const { systemPrompt, userPrompt } = this.formatPrompt(question, articles);
    console.log('Generating forecast...');
    const llm = this.llmProvider as BaseLLMProvider;
    const forecast = await llm.generateCompletion(systemPrompt, userPrompt);

    this.addMemory({
      type: 'forecast',
      question,
      forecast,
      articles: articles
        ? articles.map((a) => ({ title: a.title, date: a.date ?? a.published_date }))
        : null,
    });

    return { forecast, articles, question };
  }
}
