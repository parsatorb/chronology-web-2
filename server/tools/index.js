/**
 * Tool Factory
 * Creates and manages tools for the agent
 */
const NewsSearchTool = require('./news');
const NewsRankerTool = require('./newsRanker');
const CalculatorTool = require('./calculator');
const WikipediaTool = require('./wikipedia');

/**
 * Tool registry that maps tool names to their classes
 */
const toolRegistry = {
  news_search: NewsSearchTool,
  news_ranker: NewsRankerTool,
  calculator: CalculatorTool,
  wikipedia: WikipediaTool
};

/**
 * Create a tool instance by name
 * @param {string} toolName - The name of the tool to create
 * @param {Object} config - Configuration for the tool
 * @returns {Object} - The initialized tool
 */
async function createTool(toolName, config = {}) {
  const ToolClass = toolRegistry[toolName];

  if (!ToolClass) {
    throw new Error(`Unknown tool: ${toolName}`);
  }

  const tool = new ToolClass(config);
  await tool.initialize();

  return tool;
}

/**
 * Create multiple tools
 * @param {Object} toolConfigs - Map of tool names to their configurations
 * @returns {Object} - Map of tool names to their instances
 */
async function createTools(toolConfigs = {}) {
  const tools = {};

  for (const [toolName, config] of Object.entries(toolConfigs)) {
    try {
      tools[toolName] = await createTool(toolName, config);
    } catch (error) {
      console.error(`Error creating tool ${toolName}:`, error);
    }
  }

  return tools;
}

/**
 * Get all available tool names
 * @returns {Array<string>} - Array of available tool names
 */
function getAvailableTools() {
  return Object.keys(toolRegistry);
}

/**
 * Get metadata for all available tools
 * @returns {Object} - Map of tool names to their metadata
 */
function getToolsMetadata() {
  const metadata = {};

  for (const [toolName, ToolClass] of Object.entries(toolRegistry)) {
    const tool = new ToolClass();
    metadata[toolName] = tool.getMetadata();
  }

  return metadata;
}

/**
 * Register a new tool
 * @param {string} toolName - The name of the tool
 * @param {Class} ToolClass - The tool class
 */
function registerTool(toolName, ToolClass) {
  toolRegistry[toolName] = ToolClass;
}

module.exports = {
  createTool,
  createTools,
  getAvailableTools,
  getToolsMetadata,
  registerTool,
  NewsSearchTool,
  NewsRankerTool,
  CalculatorTool,
  WikipediaTool
};
