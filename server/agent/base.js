/**
 * Base Agent class that defines the interface for all agents
 */
class BaseAgent {
  /**
   * Create a new agent
   * @param {Object} config - Configuration for the agent
   * @param {Object} llmProvider - The LLM provider to use
   * @param {Object} tools - Map of tool names to tool instances
   */
  constructor(config = {}, llmProvider = null, tools = {}) {
    this.config = config;
    this.llmProvider = llmProvider;
    this.tools = tools;
    this.name = this.constructor.name;
    this.description = 'Base agent';
    this.memory = [];
  }

  /**
   * Initialize the agent with the given configuration
   * @returns {Promise<BaseAgent>} - The initialized agent
   */
  async initialize() {
    return this;
  }

  /**
   * Process a user query
   * @param {string} query - The user query to process
   * @param {Object} options - Additional options for processing
   * @returns {Promise<Object>} - The result of processing the query
   */
  /* eslint-disable no-unused-vars */
  async process(query, options = {}) {
    throw new Error('Method process() must be implemented by subclass');
  }
  /* eslint-enable no-unused-vars */

  /**
   * Execute a tool with the given parameters
   * @param {string} toolName - The name of the tool to execute
   * @param {Object} params - Parameters for the tool execution
   * @returns {Promise<Object>} - The result of the tool execution
   */
  async executeTool(toolName, params = {}) {
    const tool = this.tools[toolName];

    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }

    return await tool.execute(params);
  }

  /**
   * Add a memory entry to the agent's memory
   * @param {Object} entry - The memory entry to add
   */
  addMemory(entry) {
    this.memory.push({
      ...entry,
      timestamp: new Date().toISOString()
    });

    // Limit memory size if configured
    if (this.config.maxMemorySize && this.memory.length > this.config.maxMemorySize) {
      this.memory = this.memory.slice(-this.config.maxMemorySize);
    }
  }

  /**
   * Get the agent's memory
   * @param {number} limit - The maximum number of memory entries to return
   * @returns {Array} - The agent's memory
   */
  getMemory(limit = null) {
    if (limit) {
      return this.memory.slice(-limit);
    }

    return this.memory;
  }

  /**
   * Clear the agent's memory
   */
  clearMemory() {
    this.memory = [];
  }

  /**
   * Get the agent's metadata
   * @returns {Object} - The agent's metadata
   */
  getMetadata() {
    return {
      name: this.name,
      description: this.description,
      tools: Object.keys(this.tools).map(toolName => this.tools[toolName].getMetadata())
    };
  }
}

module.exports = BaseAgent;
