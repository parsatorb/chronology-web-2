/**
 * Unit tests for the LLM Provider Factory
 */
const { createLLMProvider, OpenAIProvider, AnthropicProvider } = require('../../../server/llm/index');

// Mock the provider classes
jest.mock('../../../server/llm/openai');
jest.mock('../../../server/llm/anthropic');

describe('LLM Provider Factory', () => {
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
  });

  describe('createLLMProvider', () => {
    it('should create an OpenAI provider when "openai" is specified', async () => {
      const config = { apiKey: 'test-key' };
      const provider = await createLLMProvider('openai', config);

      expect(provider).toBeInstanceOf(OpenAIProvider);
      expect(OpenAIProvider).toHaveBeenCalledWith(config);
    });

    it('should create an Anthropic provider when "anthropic" is specified', async () => {
      const config = { apiKey: 'test-key' };
      const provider = await createLLMProvider('anthropic', config);

      expect(provider).toBeInstanceOf(AnthropicProvider);
      expect(AnthropicProvider).toHaveBeenCalledWith(config);
    });

    it('should handle case-insensitive provider names', async () => {
      await createLLMProvider('OPENAI', {});
      expect(OpenAIProvider).toHaveBeenCalled();

      await createLLMProvider('Anthropic', {});
      expect(AnthropicProvider).toHaveBeenCalled();
    });

    it('should throw an error for unsupported providers', async () => {
      await expect(createLLMProvider('unsupported', {}))
        .rejects.toThrow('Unsupported LLM provider: unsupported');
    });

    it('should use an empty config object if none is provided', async () => {
      await createLLMProvider('openai');
      expect(OpenAIProvider).toHaveBeenCalledWith({});
    });
  });

  describe('exported providers', () => {
    it('should export the OpenAIProvider class', () => {
      expect(OpenAIProvider).toBeDefined();
    });

    it('should export the AnthropicProvider class', () => {
      expect(AnthropicProvider).toBeDefined();
    });
  });
});
