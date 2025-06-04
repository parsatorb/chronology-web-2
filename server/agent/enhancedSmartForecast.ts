// EnhancedSmartForecastAgent.ts
import { BaseLLMProvider } from '@server/llm/base';
import { SmartForecastAgent } from './smartForecast';
import { Article } from '@server/shared/types/Article.types';
import { AppConfig } from '@server/config/default';
import { ProcessOptions } from './forecast';
import BaseTool from '@server/tools/base';

interface Decision {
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

  formatPrompt(
    question: string,
    articles: Article[] = [],
    options: Record<string, any> = {}
  ): { systemPrompt: string; userPrompt: string } {
    const date = options.today ? new Date(options.today) : new Date();
    const dt = this.formatDateYYYYMMDD(date);
    const t = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(
      2,
      '0'
    )}:${String(date.getSeconds()).padStart(2, '0')}`;

    const systemPrompt = `You are an expert forecasting agent that can gather information before making predictions. You have ${this.maxRounds - (options.round || 0)} rounds remaining.
... [prompt content remains unchanged for brevity] ...
TODAY'S DATE AND TIME IS: ${dt} ${t}
...`;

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

    try {
      const response = await this.llmProvider!.generateCompletion(systemPrompt, userPrompt, {
        temperature: this.config.temperature as number,
        max_tokens: this.config.max_tokens as number
      });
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

    const tool = this.tools.news_ranker || this.tools.news_search;
    if (!tool) return [];

    const results = await this.executeTool(tool === this.tools.news_ranker ? 'news_ranker' : 'news_search', {
      query,
      start_date: startDate,
      end_date: endDate,
      top_k: options.topK || (tool === this.tools.news_ranker ? 10 : 20),
      remove_duplicates: options.removeDuplicates ?? true
    });

    return (results.articles || results.results || []).map((a: Article) => ({
      ...a,
      query,
      queryNumber
    }));
  }

  async executeQueryWikipedia(parameters: any, options: any): Promise<Article[]> {
    const { query, limit = 1 } = parameters;
    if (!this.tools.wikipedia) return [];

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
  }

  async executeExpandArticles(parameters: any): Promise<Article[]> {
    const ids = parameters.article_ids?.filter((id: string) => !this.expandedArticleIds.has(id)) || [];
    ids.forEach((id: string) => this.expandedArticleIds.add(id));
    return ids.map((id: string) => ({ ...this.getArticleByShortId(id), expanded: true }) as Article);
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
        forecast: {"Yes": action.parameters.Yes, "No": action.parameters.No}
      };
    }

    const selected = articles.filter((a) => a.expanded);
    const input = selected.length ? selected : articles;
    const { systemPrompt, userPrompt } = this.formatPrompt(question, input, options);
    const forecast = await this.llmProvider!.generateCompletion(systemPrompt, userPrompt);
    return forecast;
  }

  override async process(
      question: string,
      options: ProcessOptions = {}
  ): Promise<any> {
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
          const wiki = await this.executeQueryWikipedia(action.parameters, options);
          allArticles = [...allArticles, ...wiki];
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
