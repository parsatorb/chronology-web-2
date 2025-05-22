/**
 * LLM Provider Factory
 * Creates and returns the appropriate LLM provider based on the configuration
 */
const OpenAIProvider = require('./openai');
const AnthropicProvider = require('./anthropic');

/**
 * Create an LLM provider based on the given configuration
 * @param {string} provider - The provider type ('openai' or 'anthropic')
 * @param {Object} config - Configuration for the provider
 * @returns {Object} - The initialized LLM provider
 */
async function createLLMProvider(provider, config = {}) {
  switch (provider.toLowerCase()) {
    case 'openai':
      return new OpenAIProvider(config);
    case 'anthropic':
      return new AnthropicProvider(config);
    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

module.exports = {
  createLLMProvider,
  OpenAIProvider,
  AnthropicProvider
};
