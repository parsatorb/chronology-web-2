/**
 * Base LLM Provider class that defines the interface for all LLM providers
 */
class BaseLLMProvider {
  constructor(config = {}) {
    this.config = config;
  }

  /**
   * Initialize the LLM provider with the given configuration
   * @param {Object} config - Configuration for the LLM provider
   */
  async initialize() {
    throw new Error('Method initialize() must be implemented by subclass');
  }

  /**
   * Generate a completion using the LLM provider
   * @param {string} systemPrompt - The system prompt to use
   * @param {string} userPrompt - The user prompt to use
   * @param {Object} options - Additional options for the completion
   * @returns {Promise<string>} - The generated completion
   */
  /* eslint-disable no-unused-vars */
  async generateCompletion(systemPrompt, userPrompt, options = {}) {
    // Parameters are intentionally unused in the base class
    // They will be used by the implementing subclasses
    throw new Error('Method generateCompletion() must be implemented by subclass');
  }
  /* eslint-enable no-unused-vars */

  /**
   * Generate a chat completion using the LLM provider
   * @param {Array} messages - Array of message objects with role and content
   * @param {Object} options - Additional options for the chat completion
   * @returns {Promise<Object>} - The generated chat completion
   */
  /* eslint-disable no-unused-vars */
  async generateChatCompletion(messages, options = {}) {
    // Parameters are intentionally unused in the base class
    // They will be used by the implementing subclasses
    throw new Error('Method generateChatCompletion() must be implemented by subclass');
  }
  /* eslint-enable no-unused-vars */
}

module.exports = BaseLLMProvider;
