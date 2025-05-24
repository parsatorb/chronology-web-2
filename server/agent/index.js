/**
 * Agent Factory
 * Creates and manages agents
 */
const BaseAgent = require('./base');
const ForecastAgent = require('./forecast');
const SmartForecastAgent = require('./smartForecast');
const EnhancedSmartForecastAgent = require('./enhancedSmartForecast');

/**
 * Agent registry that maps agent types to their classes
 */
const agentRegistry = {
  base: BaseAgent,
  forecast: ForecastAgent,
  smart_forecast: SmartForecastAgent,
  enhanced_smart_forecast: EnhancedSmartForecastAgent
};

/**
 * Create an agent instance by type
 * @param {string} agentType - The type of agent to create
 * @param {Object} config - Configuration for the agent
 * @param {Object} llmProvider - The LLM provider to use
 * @param {Object} tools - Map of tool names to tool instances
 * @returns {Promise<Object>} - The initialized agent
 */
async function createAgent(agentType, config = {}, llmProvider = null, tools = {}) {
  const AgentClass = agentRegistry[agentType];

  if (!AgentClass) {
    throw new Error(`Unknown agent type: ${agentType}`);
  }

  const agent = new AgentClass(config, llmProvider, tools);
  await agent.initialize();

  return agent;
}

/**
 * Get all available agent types
 * @returns {Array<string>} - Array of available agent types
 */
function getAvailableAgents() {
  return Object.keys(agentRegistry);
}

/**
 * Register a new agent type
 * @param {string} agentType - The type of agent
 * @param {Class} AgentClass - The agent class
 */
function registerAgent(agentType, AgentClass) {
  agentRegistry[agentType] = AgentClass;
}

module.exports = {
  createAgent,
  getAvailableAgents,
  registerAgent,
  BaseAgent,
  ForecastAgent,
  SmartForecastAgent,
  EnhancedSmartForecastAgent
};
