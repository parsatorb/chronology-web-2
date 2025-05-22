/**
 * API Router
 * Combines all API endpoints
 */
const express = require('express');
const router = express.Router();
const { initForecastRouter, setGlobalAgents } = require('./forecast');

/**
 * Initialize the API router with the given agents
 * @param {Object} agents - Map of agent types to agent instances
 * @returns {Object} - The initialized router
 */
function initApiRouter(agents = {}) {
  // Store agents globally for cross-router access
  setGlobalAgents(agents);

  // Add forecast endpoints
  if (agents.forecast) {
    router.use('/forecast', initForecastRouter(agents.forecast));
  }

  // Add a health check endpoint
  router.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      agents: Object.keys(agents),
      timestamp: new Date().toISOString()
    });
  });

  // Add an endpoint to list available agents
  router.get('/agents', (req, res) => {
    const agentInfo = {};

    for (const [agentType, agent] of Object.entries(agents)) {
      agentInfo[agentType] = agent.getMetadata();
    }

    res.json({
      agents: agentInfo
    });
  });

  return router;
}

module.exports = initApiRouter;
