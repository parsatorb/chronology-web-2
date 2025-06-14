// EnhancedSmartForecastAgent.ts
import { BaseLLMProvider } from '@server/llm/base';
import { SmartForecastAgent } from './smartForecast';
import { Article } from '@server/shared/types/Article.types';
import { AppConfig } from '@server/config/default';
import { ProcessOptions } from './forecast';
import BaseTool from '@server/tools/base';

export interface Decision {
  round: number;
  action: string;
  reasoning: string;
  parameters: Record<string, any>;
}

interface ForecastResult {
  reasoning: string;
  forecast: { Yes: number; No: number };
}

export class EnhancedSmartForecastAgent extends SmartForecastAgent {
  override name = 'enhanced_smart_forecast';
  override description =
    'Enhanced agent that can make multi-round decisions to gather information before forecasting';

  maxRounds: number;
  currentRound: number;

  constructor(
    config: AppConfig,
    tools: Record<string, BaseTool>,
    llmProvider: BaseLLMProvider,
  ) {
    super(config, tools, llmProvider);
    this.maxRounds = config.maxRounds as number;
    this.currentRound = 0;
  }

  formatArticlesWithShortIds(articles: Article[]): string {
    if (!articles || articles.length === 0) return 'No articles available.';

    const grouped: Record<number, { query: string; articles: Article[] }> = {};

    for (const article of articles) {
      const shortId = article.shortId || this.generateShortArticleId(article);
      article.shortId = shortId;
      const queryNumber = article.queryNumber ?? 1;
      const query = article.query || 'Unknown query';
      if (!grouped[queryNumber]) grouped[queryNumber] = { query, articles: [] };
      grouped[queryNumber].articles.push(article);
    }

    return Object.entries(grouped)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(
        ([num, { query, articles }]) =>
          `Query #${num}: "${query}"\n` +
          articles.map((a) => `  ${this.formatArticle(a)}`).join('\n')
      )
      .join('\n\n');
  }

  /**
   * Generate the available actions list based on the tools that are available
   */
  getAvailableActions(): { actions: string[]; descriptions: Record<string, string>; parameterExamples: Record<string, string> } {
    const actions: string[] = [];
    const descriptions: Record<string, string> = {};
    const parameterExamples: Record<string, string> = {};

    // News search is always available
    actions.push('QUERY_NEWS');
    descriptions['QUERY_NEWS'] = 'Search for news articles with a new query (more curated but less comprehensive than Google)';
    parameterExamples['QUERY_NEWS'] = `{
      "query": "search terms",
      "start_date": "YYYY-MM-DD", // You SHOULD set this date range parameter
      "end_date": "YYYY-MM-DD"    // You SHOULD set this date range parameter
    }`;

    // Wikipedia if available
    if (this.tools.wikipedia) {
      actions.push('QUERY_WIKIPEDIA');
      descriptions['QUERY_WIKIPEDIA'] = 'Search Wikipedia for information on a specific topic';
      parameterExamples['QUERY_WIKIPEDIA'] = `{
      "query": "search terms",
      "limit": 1  // Optional: number of results to return (default: 1)
    }`;
    }

    // Google search if available (for future extension)
    if (this.tools.google_search) {
      actions.push('QUERY_GOOGLE');
      descriptions['QUERY_GOOGLE'] = 'Search Google for information on a specific topic (Perform at least one search for the latest information on the web!)';
      parameterExamples['QUERY_GOOGLE'] = `{
      "query": "search terms",
      "limit": 5  // Optional: number of results to return (default: 5)
    }`;
    }

    // Expand articles is always available
    actions.push('EXPAND_ARTICLES');
    const wikiNote = this.tools.wikipedia ? ', including Wikipedia articles' : '';
    descriptions['EXPAND_ARTICLES'] = `Use full text content from specific articles (by their IDs) for detailed analysis${wikiNote}`;
    const wikiExample = this.tools.wikipedia ? ', "W1"' : '';
    parameterExamples['EXPAND_ARTICLES'] = `{ "article_ids": ["A1", "A2"${wikiExample}, ...] }`;

    // Make forecast is always available
    actions.push('MAKE_FORECAST');
    descriptions['MAKE_FORECAST'] = 'Make the final forecast prediction';
    parameterExamples['MAKE_FORECAST'] = `{ "Yes": 30, "No": 70 }`;

    return { actions, descriptions, parameterExamples };
  }

  formatPrompt(
    question: string,
    articles: Article[] = [],
    options: Record<string, any> = {}
  ): { systemPrompt: string; userPrompt: string } {
    const date = options.today ? new Date(options.today) : new Date();
    const formattedCurrentDate = this.formatDateYYYYMMDD(date);
    // Format time with leading zeros for hours, minutes, and seconds
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    const formattedCurrentDateTime = `${formattedCurrentDate} ${hours}:${minutes}:${seconds}`;

    // Get available actions
    const { actions, descriptions, parameterExamples } = this.getAvailableActions();

    // Generate the actions list for the prompt
    const actionsList = actions.map((action, index) =>
      `${index + 1}. ${action}: ${descriptions[action]}`
    ).join('\n');

    // Generate the action options for the JSON format
    const actionOptions = actions.map(action => `"${action}"`).join(' | ');

    // Generate the parameter examples
    const parameterExamplesList = actions.map(action =>
      `    // For ${action}: ${parameterExamples[action]}`
    ).join('\n');

    const systemPrompt = `You are an expert forecasting agent that can gather information before making predictions. You have ${this.maxRounds - options.round} rounds remaining.
You will NEVER refuse to answer a forecasting question by saying "I cannot predict the future", even if without 100% certainty. When making final forecast, always provide the probability of "Yes" and "No" in percentage form, ensuring they sum to 100%. Your response must strictly follow this format: {"Yes": X, "No": Y} (X+Y=100).

TODAY'S DATE AND TIME IS: ${formattedCurrentDateTime}

IMPORTANT: Always consider the current date when making forecasts. For questions about future events, assess how much time remains until the event date. For questions about past events, consider how much time has passed since the event.

Available actions:
${actionsList}

You must choose one action per round. If you're on the final round, you MUST choose MAKE_FORECAST.

Respond with a JSON object in this format (replace the example values with your own):
{
  "action": ${actionOptions},
  "reasoning": "Brief explanation of why you chose this action",
  "step_reasoning": ["...", "...", ...] // Optional. Recommended for making final forecast. Explain your step-by-step thought process for this action.
  "parameters": {
${parameterExamplesList}
  },
}

When setting date ranges for QUERY_NEWS:
- YOU MUST ALWAYS set both start_date and end_date parameters yourself - DO NOT rely on defaults
- The end_date must not be after today's date (${formattedCurrentDate})
- Choose date ranges based on the forecasting question's time context
- For rapidly evolving events (e.g., breaking news, ongoing crises), use very tight ranges (1 to 2 weeks)
- For standard recent events, use a moderate range (e.g., 2 weeks to 1 month)
- For events with limited news coverage, use broader ranges (1 to 3 months or more)
- For historical trends or long-term forecasts, use a wider range (3 to 6 months)
- For questions about specific events, focus on dates surrounding those events
- When articles present contradictory information, prefer more recent articles
`;

    const historyText = (options.decisionHistory || [])
      .map((d: Decision) => {
        let desc = `Round ${d.round}: ${d.action}`;
        if (d.parameters?.query) desc += ` (query: "${d.parameters.query}")`;
        return `${desc} - ${d.reasoning}`;
      })
      .join('\n');

    const expandedArticles = articles.filter((a) => a.expanded);
    const expandedText = expandedArticles.length
      ? super.formatArticlesWithFullText(expandedArticles)
      : '';

    const userPrompt = `Question: ${question}

Current Round: ${options.round}/${this.maxRounds}

${historyText ? historyText + '\n\n' : ''}Currently Available Articles:
${this.formatArticlesWithShortIds(articles)}

Already Expanded Articles:
${expandedText}

What action would you like to take next?`;

    return { systemPrompt, userPrompt };
  }

  async chooseNextAction(
    question: string,
    articles: Article[],
    round: number,
    history: Decision[] = []
  ): Promise<Decision> {
    const { systemPrompt, userPrompt } = this.formatPrompt(question, articles, {
      round,
      decisionHistory: history
    });
    if (round == 1) {
      // Log the system prompt only for the first round.
      console.log(`-----------------\nSystem prompt:\n${systemPrompt}`);
    }
    console.log(`-----------------\nPrompt for round ${round}:\n${userPrompt}`);

    try {
      const response = await this.llmProvider!.generateCompletion(systemPrompt, userPrompt, {
        temperature: this.config.temperature as number,
        max_tokens: this.config.max_tokens as number
      });
      console.log(`-----------------\nResponse for round ${round}:`, response);
      console.log(`-----------------`);
      const json = JSON.parse(response.match(/\{[\s\S]*\}/)?.[0] || '{}');
      if (round >= this.maxRounds && json.action !== 'MAKE_FORECAST') {
        return { action: 'MAKE_FORECAST', reasoning: 'Final round', parameters: {}, round };
      }

      return { ...json, round };
    } catch (err) {
      return {
        action: round >= this.maxRounds ? 'MAKE_FORECAST' : 'QUERY_NEWS',
        reasoning: 'Fallback due to error',
        parameters: { query: question },
        round
      };
    }
  }

  async executeQueryNews(parameters: any, options: any): Promise<Article[]> {
    const { query, start_date, end_date } = parameters;
    let startDate = start_date,
      endDate = end_date;

    const today = this.formatDateYYYYMMDD(options.today ? new Date(options.today) : new Date());
    if (!startDate || !endDate) {
      ({ startDate, endDate } = this.getDefaultDateRange(options));
    } else if (new Date(endDate) > new Date(today)) {
      endDate = today;
    }

    const queryNumber = this.currentRound;

    // First, check if we have the news search tool
    if (!this.tools.news_search) {
      console.log('News search tool is not available');
      return [];
    }

    try {
      // Step 1: Search for news articles
      console.log('Searching for news articles...');
      const searchResults = await this.executeTool('news_search', {
        query,
        start_date: startDate,
        end_date: endDate,
        top_k: (options.topK || 20) * 2 // Get more articles than needed to ensure we have enough after ranking
      });

      const searchArticles = searchResults.articles || searchResults.results || [];
      console.log(`Found ${searchArticles.length} news articles`);

      // If no articles found, return empty array
      if (searchArticles.length === 0) {
        return [];
      }

      // Step 2: Rank the articles if the ranker is available
      if (this.tools.news_ranker) {
        console.log('Ranking news articles by relevance...');
        const rankerResult = await this.executeTool('news_ranker', {
          query,
          articles: searchArticles,
          top_k: options.topK || 20,
          remove_duplicates: options.removeDuplicates ?? true
        });

        const rankedArticles = rankerResult.articles || [];
        console.log(`Ranked ${rankedArticles.length} news articles by relevance`);

        // Add query and queryNumber to each article
        return rankedArticles.map((a: Article) => ({
          ...a,
          query,
          queryNumber
        }));
      } else {
        // If no ranker available, use the search results directly
        console.log('News ranker not available, using unranked search results');
        return searchArticles.map((a: Article) => ({
          ...a,
          query,
          queryNumber
        }));
      }
    } catch (error) {
      console.error('Error executing news query:', error);
      return [];
    }
  }

  async executeQueryWikipedia(parameters: any, options: any): Promise<Article[]> {
    const { query, limit = 1 } = parameters;
    // Check if Wikipedia tool is available
    if (!this.tools.wikipedia) {
      console.log('Wikipedia tool is not available or disabled');
      return [];
    }

    try {
      const results = await this.executeTool('wikipedia', { query, limit });
      const today = this.formatDateYYYYMMDD(options.today ? new Date(options.today) : new Date());
      return (results.results || []).map((r: any, i: number) => {
        const article = {
          shortId: `W${i + 1}`,
          title: r.title,
          date: today,
          content: r.extract,
          url: r.url,
          source: 'Wikipedia',
          source_name: 'Wikipedia',
          query,
          queryNumber: this.currentRound,
          relevance_score: 10,
          type: 'wikipedia'
        };
        this.articleDatabase.set(article.shortId, article);
        return article;
      });
    } catch (error) {
      console.error('Error executing Wikipedia query:', error);
      return [];
    }
  }

  async executeExpandArticles(parameters: any): Promise<Article[]> {
    const ids = parameters.article_ids?.filter((id: string) => !this.expandedArticleIds.has(id)) || [];
    ids.forEach((id: string) => this.expandedArticleIds.add(id));
    
    const expandedArticles: Article[] = [];
    
    for (const id of ids) {
      const article = this.getArticleByShortId(id);
      if (!article) continue;
      
      // Mark the article as expanded
      article.expanded = true;
      
      // For Google search results, use the webpage reader to fetch the full content
      if (article.type === 'google' && article.url && this.tools.webpage_reader) {
        try {
          console.log(`Fetching full content for article ${id} from ${article.url}`);
          const webpageResult = await this.executeTool('webpage_reader', { url: article.url });
          
          if (webpageResult && webpageResult.content) {
            // Update the article with the full content
            article.content = webpageResult.content;
            console.log(`Successfully fetched full content for article ${id}`);
          } else {
            console.log(`No content returned for article ${id}`);
          }
        } catch (error) {
          console.error(`Error fetching content for article ${id}:`, error);
        }
      }
      
      expandedArticles.push(article as Article);
    }
    
    return expandedArticles;
  }

  async executeMakeForecast(
    question: string,
    articles: Article[],
    action: Decision,
    options: any = {}
  ): Promise<ForecastResult | string> {
    if (action?.parameters?.Yes !== undefined && action?.parameters?.No !== undefined) {
      return {
        reasoning: action.reasoning,
        forecast: { "Yes": action.parameters.Yes, "No": action.parameters.No }
      };
    }

    const selected = articles.filter((a) => a.expanded);
    const input = selected.length ? selected : articles;
    const { systemPrompt, userPrompt } = this.formatPrompt(question, input, options);
    const forecast = await this.llmProvider!.generateCompletion(systemPrompt, userPrompt);
    return forecast;
  }

  /**
   * Execute a Google search query
   * @param parameters - Parameters for the Google search
   * @param options - Additional options
   * @returns The search results as articles
   */
  async executeQueryGoogle(parameters: any, options: any): Promise<Article[]> {
    const { query, limit = 5 } = parameters;

    // Check if Google search tool is available
    if (!this.tools.google_search) {
      console.log('Google search tool is not available or disabled');
      return [];
    }

    try {
      const results = await this.executeTool('google_search', { query, limit });
      const queryNumber = this.currentRound;

      return (results.results || []).map((r: any, i: number) => {
        // TODO: Implement proper relevance scoring for Google search results
        // TODO: Verify and improve source_name extraction from search result››s
        const article = {
          shortId: `G${i + 1}`,
          title: r.title + (" | " + r.snippet) || '',
          date: r.date || new Date().toISOString().split('T')[0],
          content: '',
          snippet: r.snippet || '',
          url: r.url,
          source: 'Google',
          source_name: r.source_name || 'Google Search',
          query,
          queryNumber,
          relevance_score: 8, // Default relevance score - TODO: Implement proper scoring
          type: 'google'
        };
        this.articleDatabase.set(article.shortId, article);
        return article;
      });
    } catch (error) {
      console.error('Error executing Google search query:', error);
      return [];
    }
  }

  override async process(
    question: string,
    options: ProcessOptions = {}
  ) {
    this.currentRound = 0;
    this.articleDatabase.clear();
    this.nextArticleId = 1;
    this.expandedArticleIds.clear();

    let allArticles: Article[] = [];
    const decisionHistory: Decision[] = [];
    options.originalQuestion = question;

    let forecast: any = null;

    while (this.currentRound < this.maxRounds) {
      this.currentRound++;
      const action = await this.chooseNextAction(question, allArticles, this.currentRound, decisionHistory);
      decisionHistory.push(action);

      switch (action.action) {
        case 'QUERY_NEWS':
          const news = await this.executeQueryNews(action.parameters, options);
          allArticles = [...allArticles, ...news];
          break;
        case 'QUERY_WIKIPEDIA':
          // Only execute if Wikipedia tool is available
          if (this.tools.wikipedia) {
            const wiki = await this.executeQueryWikipedia(action.parameters, options);
            allArticles = [...allArticles, ...wiki];
          } else {
            console.log('Wikipedia tool is not available, skipping action');
          }
          break;
        case 'QUERY_GOOGLE':
          // For future extension - Google search tool
          if (this.tools.google_search) {
            const googleResults = await this.executeQueryGoogle(action.parameters, options);
            allArticles = [...allArticles, ...googleResults];
          } else {
            console.log('Google search tool is not available, skipping action');
          }
          break;
        case 'EXPAND_ARTICLES':
          const expanded = await this.executeExpandArticles(action.parameters);
          allArticles = allArticles.map((a) => expanded.find((e) => e.shortId === a.shortId) || a);
          break;
        case 'MAKE_FORECAST':
          forecast = await this.executeMakeForecast(question, allArticles, action, options);
          break;
      }

      if (forecast) break;
    }

    if (!forecast) {
      forecast = await this.executeMakeForecast(question, allArticles, {} as any, options);
    }

    this.addMemory({
      type: 'enhanced_smart_forecast',
      question,
      forecast,
      rounds_used: this.currentRound,
      decision_history: decisionHistory,
      total_articles: allArticles.length,
      articles: allArticles.map((a) => ({
        shortId: a.shortId,
        title: a.title,
        date: a.date,
        relevance_score: a.relevance_score,
        expanded: a.expanded || false
      }))
    });

    return {
      forecast: forecast,
      articles: allArticles,
      question: question,
      rounds_used: this.currentRound,
      max_rounds: this.maxRounds,
      decision_history: decisionHistory
    };
  }
}
