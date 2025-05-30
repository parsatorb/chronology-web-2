/**
 * Forecast API endpoints
 */
const express = require('express');
const router = express.Router();
const { fetchPolymarketPricesHistory } = require('../tools/polymarket/PriceHistories');

/**
 * Initialize the forecast router with the given agent
 * @param {Object} agent - The forecast agent
 * @returns {Object} - The initialized router
 */
function initForecastRouter(agent) {
  if (!agent) {
    throw new Error('Forecast agent is required');
  }

  // Get the forecast agents from the global agents object
  const smartAgent = global.agents && global.agents.smart_forecast;
  const enhancedSmartAgent = global.agents && global.agents.enhanced_smart_forecast;

  /**
   * Basic forecast endpoint
   * POST /api/forecast
   */
  router.post('/', async (req, res) => {
    try {
      const { question } = req.body;

      if (!question) {
        return res.status(400).json({
          error: 'Question is required'
        });
      }

      const result = await agent.process(question);

      res.json({
        question: question,
        forecast: result.forecast
      });
    } catch (error) {
      console.error('Error processing forecast:', error);
      res.status(500).json({
        error: 'Failed to process forecast',
        details: error.message
      });
    }
  });

  /**
   * Advanced forecast endpoint with news search
   * POST /api/forecast/v2
   */
  router.post('/v2', async (req, res) => {
    try {
      const { question, start_date, end_date } = req.body;

      if (!question) {
        return res.status(400).json({
          error: 'Question is required'
        });
      }

      // Get today's date and 10 days ago for default date range
      const today = new Date();
      const tenDaysAgo = new Date();
      tenDaysAgo.setDate(today.getDate() - 10);

      // Format dates as YYYY-MM-DD
      const formatDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const defaultEndDate = formatDate(today);
      const defaultStartDate = formatDate(tenDaysAgo);

      // Use provided dates or defaults
      const startDate = start_date || defaultStartDate;
      const endDate = end_date || defaultEndDate;

      // Log date range being used
      console.log(`Using date range: ${startDate} to ${endDate} ${!start_date || !end_date ? '(using defaults)' : ''}`);

      const result = await agent.process(question, {
        useNews: true,
        startDate,
        endDate
      });

      res.json({
        question: question,
        forecast: result.forecast,
        search_result: {
          results: result.articles || []
        }
      });
    } catch (error) {
      console.error('Error processing forecast with news:', error);
      res.status(500).json({
        error: 'Failed to process forecast with news',
        details: error.message
      });
    }
  });

  /**
   * Smart forecast endpoint with LLM-generated search queries and ranked results
   * POST /api/forecast/smart
   */
  router.post('/smart', async (req, res) => {
    try {
      // If smart agent is not available, return an error
      if (!smartAgent) {
        return res.status(500).json({
          error: 'Smart forecast agent is not available',
          details: 'The smart forecast agent has not been initialized'
        });
      }

      let { question, today } = req.body;

      if (!question) {
        return res.status(400).json({
          error: 'Question is required'
        });
      }

      // Format dates as YYYY-MM-DD
      const formatDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      // Get today's date and 10 days ago for default date range
      if (!today) {
        today = formatDate(new Date());
      }
      const result = await smartAgent.process(question, { today });

      res.json({
        question: question,
        forecast: result.forecast,
        search_query: result.query,
        search_result: {
          results: result.articles || []
        }
      });
    } catch (error) {
      console.error('Error processing smart forecast:', error);
      res.status(500).json({
        error: 'Failed to process smart forecast',
        details: error.message
      });
    }
  });

  /**
   * Enhanced smart forecast endpoint with multi-round decision making
   * POST /api/forecast/enhanced
   */
  router.post('/enhanced', async (req, res) => {
    try {
      // If enhanced smart agent is not available, return an error
      if (!enhancedSmartAgent) {
        return res.status(500).json({
          error: 'Enhanced smart forecast agent is not available',
          details: 'The enhanced smart forecast agent has not been initialized'
        });
      }

      let { question, today } = req.body;

      if (!question) {
        return res.status(400).json({
          error: 'Question is required'
        });
      }

      // Format dates as YYYY-MM-DD
      const formatDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      // Get today's date if not provided
      if (!today) {
        today = formatDate(new Date());
      }

      const result = await enhancedSmartAgent.process(question, { today });

      res.json({
        question: question,
        forecast: result.forecast,
        rounds_used: result.rounds_used,
        max_rounds: result.max_rounds,
        decision_history: result.decision_history,
        search_result: { results: result.articles || [] }
      });
    } catch (error) {
      console.error('Error processing enhanced smart forecast:', error);
      res.status(500).json({
        error: 'Failed to process enhanced smart forecast',
        details: error.message
      });
    }
  });

  /**
   * New forecast endpoint which compares to Polymarket price history 
   * POST /api/forecast/compare
   */
  router.post('/compare', async (req, res) => {
    try {
      const { question, tokenId, limit } = req.body; // tokenId is 'market' for polymarket

      if (!tokenId || !question) {
        return res.status(400).json({ error: 'tokenId and question are required' });
      }

      const priceHistoryResponse = await fetchPolymarketPricesHistory({ market: tokenId });
      if (!priceHistoryResponse || !priceHistoryResponse.success || !priceHistoryResponse.data) {
        console.error('Failed to fetch price history or received unsuccessful response:', priceHistoryResponse);
        return res.status(500).json({ error: 'Failed to fetch price history or data is missing' });
      }
      let priceHistory = priceHistoryResponse.data;

      if (limit && priceHistory.length > limit) {
        priceHistory = priceHistory.slice(-1*limit); // Last limit entries
      }

      if (!priceHistory || priceHistory.length === 0) {
        return res.json({
          question,
          tokenId,
          message: 'No recent price history found',
          forecasts: []
        });
      }
      
      const formatDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const forecasts = [];

      for (const point of priceHistory) {
        const historicalPointDate = new Date(point.timestamp * 1000); // Date of the historical data point
        
        const forecastEndDate = formatDate(historicalPointDate); // endDate for news forecast is the historical point's date

        const forecastStartDateObj = new Date(historicalPointDate);
        forecastStartDateObj.setDate(historicalPointDate.getDate() - 30); // startDate is 30 days before historical point
        const forecastStartDate = formatDate(forecastStartDateObj);
        
        if (!agent) {
            console.error('Forecast agent is not available for compare. This should not happen if router is initialized correctly.');
            forecasts.push({
              historicalDataPoint: point,
              error: 'Forecast agent not available for this point',
            });
            continue; 
        }

        try {
            const result = await agent.process(question, {
              useNews: true,
              startDate: forecastStartDate,
              endDate: forecastEndDate 
            });
            
            forecasts.push({
              historicalDataPoint: point, // TimeSeriesPoint,
              forecast: result.forecast, // String,
              search_results: {
                results: result.articles || [] // Array of "content", "date", "id", "score" (float), "source", "source_domain", "text", "title", "url" 
              },
            });
        } catch (forecastError) {
            console.error(`Error processing forecast for historical point ${point.timestamp} (startDate: ${forecastStartDate}, endDate: ${forecastEndDate}):`, forecastError);
            forecasts.push({
              historicalDataPoint: point,
              error: 'Failed to process forecast for this point',
              details: forecastError.message,
              forecastParams: { startDate: forecastStartDate, endDate: forecastEndDate }
            });
        }
      }

      res.json({
        question,
        tokenId,
        forecasts
      });

    } catch (error) {
      console.error('Error in /api/forecast/compare endpoint:', error);
      res.status(500).json({
        error: 'Failed to process forecast with polymarket context',
        details: error.message
      });
    }
  });

  return router;
}

// Store agents globally for cross-router access
function setGlobalAgents(agents) {
  global.agents = agents;
}

module.exports = {
  initForecastRouter,
  setGlobalAgents
};
