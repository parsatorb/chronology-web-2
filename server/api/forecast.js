/**
 * Forecast API endpoints
 */
const express = require('express');
const router = express.Router();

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
