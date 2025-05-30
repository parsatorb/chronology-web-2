/**
 * LLM Provider Factory
 * Creates and returns the appropriate LLM provider based on the configuration
 */
import OpenAIProvider from './openai';
import AnthropicProvider from './anthropic';
import OpenAICompatibleProvider from './OpenAICompatible';

/**
 * Create an LLM provider based on the given configuration
 * @param {string} provider - The provider type ('openai' or 'anthropic')
 * @param {Object} config - Configuration for the provider
 * @returns {Object} - The initialized LLM provider
 */
export async function createLLMProvider(provider: string, config = {}) {
  switch (provider.toLowerCase()) {
    case 'openai':
      return new OpenAIProvider(config);
    case 'anthropic':
      return new AnthropicProvider(config);
    case 'openai-compatible':
      return new OpenAICompatibleProvider(config);
    default:
      throw Error(`Unsupported LLM provider: ${provider}`);
  }
}

module.exports = {
  createLLMProvider,
  OpenAIProvider,
  AnthropicProvider
};
