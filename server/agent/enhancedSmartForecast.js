/**
 * Enhanced Smart Forecast Agent
 * Advanced agent that can make multi-round decisions to gather information before forecasting
 */
const SmartForecastAgent = require('./smartForecast');

class EnhancedSmartForecastAgent extends SmartForecastAgent {
  constructor(config = {}, llmProvider = null, tools = {}) {
    super(config, llmProvider, tools);
    this.name = 'enhanced_smart_forecast';
    this.description = 'Enhanced agent that can make multi-round decisions to gather information before forecasting';
    this.maxRounds = config.maxRounds || 5; // Default to 5 rounds if not specified
    this.currentRound = 0;
    this.config = config; // Store the full config for later use
  }

  /**
   * Format articles with short IDs for display to the LLM, grouped by query number
   * @param {Array<Object>} articles - Array of articles
   * @returns {string} - Formatted article list with short IDs, grouped by query number
   */
  formatArticlesWithShortIds(articles) {
    if (!articles || articles.length === 0) {
      return 'No articles available.';
    }

    // Group articles by query number
    const articlesByQueryNumber = {};

    articles.forEach(article => {
      const shortId = article.shortId || this.generateShortArticleId(article);
      article.shortId = shortId; // Store the short ID in the article for future reference

      // Use the queryNumber if available, otherwise use 1 (not 0)
      const queryNumber = article.queryNumber || 1;
      const queryText = article.query || 'Unknown query';

      if (!articlesByQueryNumber[queryNumber]) {
        articlesByQueryNumber[queryNumber] = {
          query: queryText,
          articles: []
        };
      }

      articlesByQueryNumber[queryNumber].articles.push(article);
    });

    // Format articles by query group
    const formattedGroups = Object.entries(articlesByQueryNumber)
      .sort(([numA], [numB]) => parseInt(numA) - parseInt(numB)) // Sort by query number
      .map(([queryNumber, group]) => {
        const articlesText = group.articles.map(article => {
          return `  ${this.formatArticle(article)}`;
        }).join('\n');

        return `Query #${queryNumber}: "${group.query}"\n${articlesText}`;
      });

    return formattedGroups.join('\n\n');
  }

  /**
   * @deprecated Use formatArticlesWithShortIds instead
   * Kept for backward compatibility
   */
  formatArticlesForLLM(articles) {
    return this.formatArticlesWithShortIds(articles);
  }

  /**
   * Format the prompt for the LLM with enhanced support for full text content
   * @param {string} question - The forecasting question
   * @param {Array} articles - Optional array of news articles for context
   * @param {Object} options - Additional options for formatting
   * @returns {Object} - The formatted system and user prompts
   */
  formatPrompt(question, articles = null, options = {}) {
    let systemPrompt = '';
    let userPrompt = '';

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

    // Action prompt for choosing next action
    systemPrompt = `You are an expert forecasting agent that can gather information before making predictions. You have ${this.maxRounds - options.round} rounds remaining.
You will NEVER refuse to answer a forecasting question by saying "I cannot predict the future", even if without 100% certainty. When making final forecast, always provide the probability of "Yes" and "No" in percentage form, ensuring they sum to 100%. Your response must strictly follow this format: {"Yes": X, "No": Y} (X+Y=100).

TODAY'S DATE AND TIME IS: ${formattedCurrentDateTime}

IMPORTANT: Always consider the current date when making forecasts. For questions about future events, assess how much time remains until the event date. For questions about past events, consider how much time has passed since the event.

Available actions:
1. QUERY_NEWS: Search for news articles with a new query
2. QUERY_WIKIPEDIA: Search Wikipedia for information on a specific topic
3. EXPAND_ARTICLES: Use full text content from specific articles (by their IDs) for detailed analysis. This includes Wikipedia articles.
4. MAKE_FORECAST: Make the final forecast prediction

You must choose one action per round. If you're on the final round, you MUST choose MAKE_FORECAST.

Respond with a JSON object in this format (replace the example values with your own):
{
  "action": "QUERY_NEWS" | "QUERY_WIKIPEDIA" | "EXPAND_ARTICLES" | "MAKE_FORECAST",
  "reasoning": "Brief explanation of why you chose this action",
  "parameters": {
    // For QUERY_NEWS: { 
    //   "query": "search terms",
    //   "start_date": "YYYY-MM-DD", // You SHOULD set this date range parameter
    //   "end_date": "YYYY-MM-DD"    // You SHOULD set this date range parameter
    // }
    // For QUERY_WIKIPEDIA: {
    //   "query": "search terms",
    //   "limit": 1  // Optional: number of results to return (default: 1)
    // }
    // For EXPAND_ARTICLES: { "article_ids": ["A1", "A2", "W1", ...] }
    // For MAKE_FORECAST: { "Yes": 30, "No": 70 }
  }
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

    const articlesText = this.formatArticlesWithShortIds(articles || []);

    // Format decision history for the prompt with parameters
    let historyText = '';
    if (options.decisionHistory && options.decisionHistory.length > 0) {
      historyText = 'Previous Actions:\n' + options.decisionHistory.map(decision => {
        let paramText = '';
        if (decision.parameters) {
          if (decision.action === 'QUERY_NEWS') {
            let queryText = decision.parameters.query ? `query: "${decision.parameters.query}"` : '';
            let dateRangeText = '';

            if (decision.parameters.start_date && decision.parameters.end_date) {
              dateRangeText = `, date range: ${decision.parameters.start_date} to ${decision.parameters.end_date}`;
            } else if (decision.parameters.start_date) {
              dateRangeText = `, from: ${decision.parameters.start_date}`;
            } else if (decision.parameters.end_date) {
              dateRangeText = `, until: ${decision.parameters.end_date}`;
            }

            paramText = ` (${queryText}${dateRangeText})`;
          } else if (decision.action === 'QUERY_WIKIPEDIA') {
            let queryText = decision.parameters.query ? `query: "${decision.parameters.query}"` : '';
            let limitText = decision.parameters.limit ? `, limit: ${decision.parameters.limit}` : '';
            paramText = ` (${queryText}${limitText})`;
          } else if (decision.action === 'EXPAND_ARTICLES' && decision.parameters.article_ids) {
            paramText = ` (articles: ${decision.parameters.article_ids.join(', ')})`;
          } else if (decision.action === 'MAKE_FORECAST' && (decision.parameters.Yes !== undefined || decision.parameters.No !== undefined)) {
            paramText = ` (Yes: ${decision.parameters.Yes * 100}%, No: ${decision.parameters.No * 100}%)`;
          }
        }
        return `Round ${decision.round}: ${decision.action}${paramText} - ${decision.reasoning}`;
      }).join('\n');
    }

    // Format expanded articles with full text
    const expandedArticles = articles && articles.length > 0 ?
      articles.filter(article => article.expanded) : [];
    const expandedArticlesText = expandedArticles.length > 0 ?
      super.formatArticlesWithFullText(expandedArticles) : '';

    userPrompt = `Question: ${question}

Current Round: ${options.round}/${this.maxRounds}

${historyText ? historyText + '\n\n' : ''}
Currently Available Articles:
${articlesText}

Already Expanded Articles:
${expandedArticlesText}

What action would you like to take next?`;

    return {
      systemPrompt,
      userPrompt
    };
  }

  /**
   * Ask the LLM to choose the next action
   * @param {string} question - The forecasting question
   * @param {Array<Object>} currentArticles - Currently available articles
   * @param {number} round - Current round number
   * @param {Array} decisionHistory - History of previous decisions
   * @returns {Promise<Object>} - The chosen action and parameters
   */
  async chooseNextAction(question, currentArticles, round, decisionHistory = []) {
    // Use the formatPrompt method with action prompt options
    const { systemPrompt, userPrompt } = this.formatPrompt(question, currentArticles, {
      round,
      decisionHistory
    });

    console.log('=========== UserPrompt ============');
    console.log(userPrompt);
    console.log('===================================');
    try {
      const response = await this.llmProvider.generateCompletion(systemPrompt, userPrompt, {
        temperature: this.config.temperature,
        max_tokens: this.config.max_tokens
      });

      // Parse the JSON response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No valid JSON found in response');
      }

      const actionData = JSON.parse(jsonMatch[0]);

      // Validate the action
      if (!['QUERY_NEWS', 'QUERY_WIKIPEDIA', 'EXPAND_ARTICLES', 'MAKE_FORECAST'].includes(actionData.action)) {
        throw new Error(`Invalid action: ${actionData.action}`);
      }

      // Force MAKE_FORECAST on final round
      if (round >= this.maxRounds && actionData.action !== 'MAKE_FORECAST') {
        console.log('Forcing MAKE_FORECAST on final round');
        return {
          action: 'MAKE_FORECAST',
          reasoning: 'Final round - must make forecast',
          parameters: {}
        };
      }

      return actionData;
    } catch (error) {
      console.error('Error parsing LLM action choice:', error);

      // Default fallback based on round
      if (round >= this.maxRounds) {
        return {
          action: 'MAKE_FORECAST',
          reasoning: 'Final round - must make forecast',
          parameters: {}
        };
      } else if (currentArticles.length === 0) {
        return {
          action: 'QUERY_NEWS',
          reasoning: 'No articles available - need to search',
          parameters: { query: question }
        };
      } else {
        return {
          action: 'MAKE_FORECAST',
          reasoning: 'Error in action selection - defaulting to forecast',
          parameters: {}
        };
      }
    }
  }

  /**
   * Execute a QUERY_NEWS action
   * @param {Object} parameters - Action parameters
   * @param {Object} options - Original options from process method
   * @returns {Promise<Array<Object>>} - New articles found
   */
  async executeQueryNews(parameters, options) {
    const { query, start_date, end_date } = parameters;
    console.log(`Executing QUERY_NEWS with query: ${query}`);

    // Allow overriding "today" for testing or simulating different dates
    let currentDate;
    if (options.today) {
      currentDate = new Date(options.today);
    } else {
      currentDate = new Date();
    }

    // Use agent-provided dates if available, otherwise calculate based on today's date
    let startDate, endDate;

    // For testing purposes, if the current date is exactly May 15, 2025,
    // we want to use April 15, 2025 as the start date and May 15, 2025 as the end date
    if (start_date && end_date) {
      // Use the dates provided by the agent
      startDate = start_date;
      endDate = end_date;

      // But ensure end_date is not after today
      const formattedCurrentDate = this.formatDateYYYYMMDD(currentDate);
      const endDateObj = new Date(endDate);

      if (endDateObj > currentDate) {
        console.log(`End date ${endDate} is after today, using today's date instead`);
        endDate = formattedCurrentDate;
      }
    } else {
      // Calculate date range using the parent class method
      const dateRange = this.getDefaultDateRange(options);
      startDate = dateRange.startDate;
      endDate = dateRange.endDate;
    }

    console.log(`Using date range: ${startDate} to ${endDate}`);

    try {
      // Use the current round number as the query number
      const queryNumber = this.currentRound;

      // Use the news ranker tool if available
      if (this.tools.news_ranker) {
        const rankerResult = await this.executeTool('news_ranker', {
          query: query,
          start_date: startDate,
          end_date: endDate,
          top_k: options.topK || 10,
          remove_duplicates: options.removeDuplicates !== undefined ? options.removeDuplicates : true
        });

        // Add query and queryNumber to each article
        const articles = rankerResult.articles || [];
        articles.forEach(article => {
          article.query = query;
          article.queryNumber = queryNumber;
        });

        return articles;
      }
      // Fall back to regular news search
      else if (this.tools.news_search) {
        const newsResult = await this.executeTool('news_search', {
          query: query,
          start_date: startDate,
          end_date: endDate,
          top_k: options.topK || 20
        });

        // Add query and queryNumber to each article
        const articles = newsResult.articles || newsResult.results || [];
        articles.forEach(article => {
          article.query = query;
          article.queryNumber = queryNumber;
        });

        return articles;
      }
    } catch (error) {
      console.error('Error in QUERY_NEWS action:', error);
    }

    return [];
  }

  /**
   * Execute an EXPAND_ARTICLES action
   * @param {Object} parameters - Action parameters
   * @returns {Promise<Array<Object>>} - Expanded articles with full text
   */
  async executeExpandArticles(parameters) {
    const { article_ids } = parameters;

    // Filter out already expanded articles
    const newArticleIds = article_ids.filter(id => !this.expandedArticleIds.has(id));

    if (newArticleIds.length === 0) {
      console.log(`All requested articles have already been expanded`);
      return [];
    }

    console.log(`Executing EXPAND_ARTICLES with IDs: ${newArticleIds.join(', ')}`);

    // Get the articles by their short IDs
    const expandedArticles = this.getArticlesByShortIds(newArticleIds);

    console.log(`Found ${expandedArticles.length} articles to expand`);

    // Mark these articles as expanded
    newArticleIds.forEach(id => this.expandedArticleIds.add(id));

    // Process each article based on its type
    return expandedArticles.map(article => {
      return {
        ...article,
        expanded: true
      };
    });
  }

  /**
   * Execute a QUERY_WIKIPEDIA action
   * @param {Object} parameters - Action parameters
   * @param {Object} options - Original options from process method
   * @returns {Promise<Array<Object>>} - Wikipedia results formatted as articles
   */
  async executeQueryWikipedia(parameters, options) {
    const { query, limit = 1 } = parameters;
    console.log(`Executing QUERY_WIKIPEDIA with query: ${query}`);

    try {
      // Use the current round number as the query number
      const queryNumber = this.currentRound;

      // Check if the wikipedia tool is available
      if (this.tools.wikipedia) {
        // Pass the original question as context if available
        const originalQuestion = options.originalQuestion || query;
        console.log(`Using original question as context: ${originalQuestion}`);

        const wikipediaResult = await this.executeTool('wikipedia', {
          query: query,
          limit: limit
        });

        // Format Wikipedia results as articles
        const results = wikipediaResult.results || [];
        const formattedResults = results.map((result, index) => {
          // Create a unique ID for this Wikipedia result
          const shortId = `W${index + 1}`;

          // Format the date as today's date since Wikipedia articles don't have publication dates
          // Allow overriding "today" for testing or simulating different dates
          let currentDate;
          if (options.today) {
            currentDate = new Date(options.today);
          } else {
            currentDate = new Date();
          }
          const formattedDate = `${currentDate.getFullYear()}-${currentDate.getMonth() + 1}-${currentDate.getDate()}`;

          // Create the formatted article
          const formattedArticle = {
            shortId: shortId,
            title: result.title,
            date: formattedDate,
            content: result.extract,
            url: result.url,
            source: 'Wikipedia',
            source_name: 'Wikipedia',
            query: query,
            queryNumber: queryNumber,
            relevance_score: 10, // Wikipedia results are considered highly relevant
            type: 'wikipedia'
          };

          // Store the article in the database for later retrieval
          this.articleDatabase.set(shortId, formattedArticle);

          return formattedArticle;
        });

        return formattedResults;
      } else {
        console.log('Wikipedia tool not available');
        return [];
      }
    } catch (error) {
      console.error('Error in QUERY_WIKIPEDIA action:', error);
      return [];
    }
  }

  /**
   * Execute a MAKE_FORECAST action
   * @param {string} question - The forecasting question
   * @param {Array<Object>} allArticles - All available articles
   * @param {Object} actionData - The action data from chooseNextAction
   * @param {Object} options - Original options from process method
   * @returns {Promise<Object>} - The forecast result with reasoning
   */
  async executeMakeForecast(question, allArticles, actionData, options = {}) {
    console.log('Executing MAKE_FORECAST');

    // Check if the action data contains a forecast result
    if (actionData) {
      // Check if parameters are empty or don't have Yes/No values
      const params = actionData.parameters || {};
      const hasValidForecast = params.Yes !== undefined && params.No !== undefined;

      if (hasValidForecast) {
        return {
          reasoning: actionData.reasoning || 'Forecast based on available information',
          forecast: params
        };
      }

      console.log('Invalid forecast parameters, generating forecast from articles');
    }

    // Fallback: Use expanded articles if available, otherwise use all articles
    const expandedArticles = allArticles.filter(a => a.expanded);
    const articlesToUse = expandedArticles.length > 0 ? expandedArticles : allArticles;

    // Format the prompt using our enhanced formatPrompt method with the same options (including custom today date)
    const { systemPrompt, userPrompt } = this.formatPrompt(question, articlesToUse, {
      today: options && options.today
    });

    // Generate the forecast
    const forecast = await this.llmProvider.generateCompletion(systemPrompt, userPrompt);

    return forecast;
  }

  /**
   * Process a forecasting question with multi-round decision making
   * @param {string} question - The forecasting question
   * @param {Object} options - Additional options for processing
   * @returns {Promise<Object>} - The forecast result with decision history
   */
  async process(question, options = {}) {
    console.log(`Processing enhanced smart forecast question: ${question}`);

    // Reset state for new processing
    this.currentRound = 0;
    this.articleDatabase.clear();
    this.nextArticleId = 1;
    this.expandedArticleIds.clear();

    // Store original question in options for reference
    options.originalQuestion = question;

    let allArticles = [];
    const decisionHistory = [];
    let finalForecast = null;

    // Multi-round decision making
    while (this.currentRound < this.maxRounds) {
      this.currentRound++;
      console.log(`\n--- Round ${this.currentRound}/${this.maxRounds} ---`);

      // Ask LLM to choose next action, providing decision history
      const actionData = await this.chooseNextAction(question, allArticles, this.currentRound, decisionHistory);

      console.log(`Action chosen: ${actionData.action}`);
      console.log(`Reasoning: ${actionData.reasoning}`);
      console.log(`Parameters: ${JSON.stringify(actionData.parameters)}`);

      decisionHistory.push({
        round: this.currentRound,
        action: actionData.action,
        reasoning: actionData.reasoning,
        parameters: actionData.parameters
      });

      // Execute the chosen action
      switch (actionData.action) {
        case 'QUERY_NEWS': {
          // Pass the decision history to executeQueryNews for query numbering
          options.decisionHistory = decisionHistory;
          const newArticles = await this.executeQueryNews(actionData.parameters, options);
          allArticles = [...allArticles, ...newArticles];
          console.log(`Found ${newArticles.length} new articles. Total: ${allArticles.length}`);
          break;
        }

        case 'QUERY_WIKIPEDIA': {
          const wikipediaResults = await this.executeQueryWikipedia(actionData.parameters, options);
          allArticles = [...allArticles, ...wikipediaResults];
          console.log(`Found ${wikipediaResults.length} Wikipedia results. Total: ${allArticles.length}`);
          break;
        }

        case 'EXPAND_ARTICLES': {
          const expandedArticles = await this.executeExpandArticles(actionData.parameters);
          // Update the articles in our main list with expanded versions
          expandedArticles.forEach(expandedArticle => {
            const index = allArticles.findIndex(a => a.shortId === expandedArticle.shortId);
            if (index !== -1) {
              allArticles[index] = expandedArticle;
            }
          });
          console.log(`Expanded ${expandedArticles.length} articles for detailed analysis`);
          break;
        }

        case 'MAKE_FORECAST':
          finalForecast = await this.executeMakeForecast(question, allArticles, actionData, options);
          // console.log(`Final forecast made: ${JSON.stringify(finalForecast)}`);
          console.log('Forecast completed');
          // Break out of the loop since we have our final forecast
          break;
      }

      // If we made a forecast, we're done
      if (finalForecast) {
        break;
      }
    }

    // If we haven't made a forecast yet (shouldn't happen), make one now
    if (!finalForecast) {
      console.log('Making final forecast after all rounds completed');
      finalForecast = await this.executeMakeForecast(question, allArticles);
    }

    // Add to memory
    this.addMemory({
      type: 'enhanced_smart_forecast',
      question,
      forecast: finalForecast,
      rounds_used: this.currentRound,
      decision_history: decisionHistory,
      total_articles: allArticles.length,
      articles: allArticles.map(a => ({
        shortId: a.shortId,
        title: a.title,
        date: a.date,
        relevance_score: a.relevance_score,
        expanded: a.expanded || false
      }))
    });

    return {
      forecast: finalForecast,
      articles: allArticles,
      question,
      rounds_used: this.currentRound,
      max_rounds: this.maxRounds,
      decision_history: decisionHistory
    };
  }
}

module.exports = EnhancedSmartForecastAgent;
