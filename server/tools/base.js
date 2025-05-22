/**
 * Base Tool class that defines the interface for all tools
 */
class BaseTool {
  /**
   * Create a new tool
   * @param {Object} config - Configuration for the tool
   */
  constructor(config = {}) {
    this.config = config;
    this.name = this.constructor.name;
    this.description = 'Base tool';
  }

  /**
   * Initialize the tool with the given configuration
   * @returns {Promise<BaseTool>} - The initialized tool
   */
  async initialize() {
    return this;
  }

  /**
   * Execute the tool with the given parameters
   * @param {Object} params - Parameters for the tool execution
   * @returns {Promise<Object>} - The result of the tool execution
   */
  /* eslint-disable no-unused-vars */
  async execute(params = {}) {
    throw new Error('Method execute() must be implemented by subclass');
  }
  /* eslint-enable no-unused-vars */

  /**
   * Get the tool's metadata
   * @returns {Object} - The tool's metadata
   */
  getMetadata() {
    return {
      name: this.name,
      description: this.description,
      parameters: this.getParameterSchema()
    };
  }

  /**
   * Get the parameter schema for the tool
   * @returns {Object} - The parameter schema
   */
  getParameterSchema() {
    return {};
  }
}

module.exports = BaseTool;
