// SmartForecastAgent.ts
import { AppConfig } from '@server/config/default';
import { ForecastAgent } from './forecast';
import { Article } from '@server/shared/types/Article.types';
import { BaseLLMProvider } from '@server/llm/base';
import BaseTool from '@server/tools/base';

interface GenerateSearchQueryOptions {
  today?: string;
  [key: string]: any;
}
interface SearchQueryResult {
  query: string;
  startDate: string;
  endDate: string;
}

interface ProcessOptions extends GenerateSearchQueryOptions {
  topK?: number;
  removeDuplicates?: boolean;
}

export class SmartForecastAgent extends ForecastAgent {
  override name = 'smart_forecast';
  override description =
    'Advanced agent for making forecasts with LLM-generated search queries and ranked results';

  queryLLMProvider: any = null;

  constructor(
    config: AppConfig,
    tools: Record<string, BaseTool>,
    llmProvider: BaseLLMProvider,
  ) {
    super(config, tools, llmProvider);
    this.config = config;
  }

  /** Initialize the agent, including the query LLM provider */
  override async initialize(): Promise<this> {
    if (!this.queryLLMProvider && this.llmProvider) {
      this.queryLLMProvider = this.llmProvider;
    }
    return this;
  }

  /** Generate a search query using the LLM, handling dates and options */
  async generateSearchQuery(
    question: string,
    options: GenerateSearchQueryOptions = {}
  ): Promise<SearchQueryResult> {
    console.log(`Generating search query for question: ${question}`);

    let currentDate: Date;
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
- For rapidly evolving events (e.g., breaking news, ongoing crises), use very tight ranges (1 to 2 weeks)
- For standard recent events, use a moderate range (e.g., 2 weeks to 1 month)
- For events with limited news coverage, use broader ranges (1 to 3 months or more)
- For historical trends or long-term forecasts, use a wider range (3 to 6 months)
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

Output: `;

    try {
      const output = await this.llmProvider.generateCompletion(systemPrompt, userPrompt, {
        temperature: 0.3,
        max_tokens: 50
      });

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
      console.log('Falling back to original question as query');
      const { startDate, endDate } = this.getDefaultDateRange(options);
      return { query: question, startDate, endDate };
    }
  }

  /** Format a Date as YYYY-MM-DD */
  formatDateYYYYMMDD(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /** Create a Date from a YYYY-MM-DD string (local time) */
  createLocalDate(dateString: string): Date {
    const [year, month, day] = dateString.split('-').map((p) => parseInt(p, 10));
    return new Date(year, month - 1, day);
  }

  /** Get default date range for news search, based on today or an override */
  getDefaultDateRange(options: { today?: string } = {}): { startDate: string; endDate: string } {
    let currentDate: Date;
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
   * Format the LLM prompt with current date information
   */
  override formatPrompt(
    question: string,
    articles: Article[] | null = null,
    options: { today?: string } = {}
  ): { systemPrompt: string; userPrompt: string } {
    let currentDate: Date;
    if (options.today) {
      currentDate = new Date(options.today);
    } else {
      currentDate = new Date();
    }

    const formattedCurrentDate = this.formatDateYYYYMMDD(currentDate);
    const hours = String(currentDate.getHours()).padStart(2, '0');
    const minutes = String(currentDate.getMinutes()).padStart(2, '0');
    const seconds = String(currentDate.getSeconds()).padStart(2, '0');
    const formattedCurrentDateTime = `${formattedCurrentDate} ${hours}:${minutes}:${seconds}`;

    const systemPrompt = `You're an expert in forecasting events. You will NEVER refuse to answer a forecasting question by saying "I cannot predict the future", even if without 100% certainty. When answering questions, always provide the probability of "Yes" and "No" in percentage form, ensuring they sum to 100%. Your response must strictly follow this format: {"Yes": X, "No": Y} (X+Y=100).

TODAY'S DATE AND TIME IS: ${formattedCurrentDateTime}

IMPORTANT: Always consider the current date when making forecasts. For questions about future events, assess how much time remains until the event date. For questions about past events, consider how much time has passed since the event.`;

    let userPrompt: string;
    if (articles && articles.length > 0) {
      const articlesText = this.formatArticlesWithShortIds(articles);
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

    return { systemPrompt, userPrompt };
  }

  /**
   * Process a forecasting question with enhanced search capabilities
   */
  override async process(
    question: string,
    options: ProcessOptions = {}
  ): Promise<{ forecast: string; articles: Article[] | null; question: string; query?: string }> {
    console.log(`Processing smart forecast question: ${question}`);
    this.articleDatabase.clear();
    this.nextArticleId = 1;
    this.expandedArticleIds.clear();

    let articles: Article[] | null = null;
    let query: string = question;
    try {
      // Generate a better search query using LLM with the same options (including custom today date)
      let searchResult = await this.generateSearchQuery(question, options);
      query = searchResult.query;
      let { startDate, endDate } = searchResult;
      console.log(`Using generated search query: ${query} ${startDate} ${endDate}`);

      // First, search for news articles
      if (this.tools.news_search) {
        console.log('Searching for news articles...');
        const newsResult = await this.executeTool('news_search', {
          query: query,
          start_date: startDate,
          end_date: endDate,
          top_k: (options.topK || 20) * 2 // Get more articles than needed to ensure we have enough after ranking
        });
        
        const searchArticles = newsResult.articles || newsResult.results || [];
        console.log(`Found ${searchArticles?.length} news articles`);
        
        // Then, rank the articles if the ranker is available
        if (this.tools.news_ranker && searchArticles.length > 0) {
          console.log('Ranking news articles by relevance...');
          const rankerResult = await this.executeTool('news_ranker', {
            query: query,
            articles: searchArticles,
            top_k: options.topK || 20,
            remove_duplicates: options.removeDuplicates !== undefined ? options.removeDuplicates : true
          });
          articles = rankerResult.articles || [];
          console.log(`Ranked ${articles?.length} news articles by relevance`);
        } else {
          // If no ranker available or no articles found, use the search results directly
          articles = searchArticles;
          console.log('Using unranked search results');
        }
      }
    } catch (error) {
      console.error('Error in smart search process:', error);
    }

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
      articles: articles
        ? articles.map((a) => ({
            title: a.title,
            date: a.date,
            relevance_score: a.relevance_score
          }))
        : null
    });

    return { forecast, articles, question, query };
  }
}
