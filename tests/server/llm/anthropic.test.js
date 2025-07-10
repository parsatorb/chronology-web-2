/**
 * Unit tests for the Anthropic LLM Provider
 */
const Anthropic = require('@anthropic-ai/sdk');
const AnthropicProvider = require('../../../server/llm/anthropic').default;

// Mock the Anthropic module
jest.mock('@anthropic-ai/sdk', () => {
  const mockCreate = jest.fn();
  return jest.fn().mockImplementation(() => ({
    messages: {
      create: mockCreate
    }
  }));
});

describe('AnthropicProvider', () => {
  let provider;
  let mockAnthropicInstance;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Create a new provider instance
    provider = new AnthropicProvider({
      apiKey: 'test-api-key',
      model: 'test-model'
    });

    // Get the mock Anthropic instance
    mockAnthropicInstance = new Anthropic();
  });

  describe('constructor', () => {
    it('should initialize with the provided configuration', () => {
      expect(provider.config).toEqual({
        apiKey: 'test-api-key',
        model: 'test-model'
      });
      expect(provider.defaultModel).toBe('test-model');
    });

    it('should use default model if not provided', () => {
      const defaultProvider = new AnthropicProvider({
        apiKey: 'test-api-key'
      });
      expect(defaultProvider.defaultModel).toBe('claude-3-5-sonnet-20240620');
    });
  });

  describe('initialize', () => {
    it('should initialize the Anthropic client with the API key', async () => {
      await provider.initialize();

      expect(Anthropic).toHaveBeenCalledWith({
        apiKey: 'test-api-key'
      });
      expect(provider.client).not.toBeNull();
    });

    it('should throw an error if API key is not provided', async () => {
      const invalidProvider = new AnthropicProvider({});
      await expect(invalidProvider.initialize()).rejects.toThrow('Anthropic API key is required');
    });
  });

  describe('generateCompletion', () => {
    beforeEach(() => {
      // Mock successful response
      mockAnthropicInstance.messages.create.mockResolvedValue({
        content: [{ type: 'text', text: 'Test completion' }]
      });
    });

    it('should initialize the client if not already initialized', async () => {
      await provider.generateCompletion('system prompt', 'user prompt');
      expect(Anthropic).toHaveBeenCalled();
    });

    it('should call the Anthropic API with the correct parameters', async () => {
      await provider.generateCompletion('system prompt', 'user prompt', {
        model: 'custom-model',
        maxTokens: 500,
        temperature: 0.5
      });

      expect(mockAnthropicInstance.messages.create).toHaveBeenCalledWith({
        model: 'custom-model',
        system: 'system prompt',
        messages: [
          {
            role: 'user',
            content: [{ type: 'text', text: 'user prompt' }]
          }
        ],
        max_tokens: 500,
        temperature: 0.5
      });
    });

    it('should use default parameters if not provided', async () => {
      await provider.generateCompletion('system prompt', 'user prompt');

      expect(mockAnthropicInstance.messages.create).toHaveBeenCalledWith({
        model: 'test-model',
        system: 'system prompt',
        messages: [
          {
            role: 'user',
            content: [{ type: 'text', text: 'user prompt' }]
          }
        ],
        max_tokens: 1024,
        temperature: 0.7
      });
    });

    it('should return the completion content', async () => {
      const result = await provider.generateCompletion('system prompt', 'user prompt');
      expect(result).toBe('Test completion');
    });

    it('should throw an error if the API call fails', async () => {
      mockAnthropicInstance.messages.create.mockRejectedValue(new Error('API error'));

      await expect(provider.generateCompletion('system prompt', 'user prompt'))
        .rejects.toThrow('Anthropic API error: API error');
    });
  });

  describe('generateChatCompletion', () => {
    const messages = [
      { role: 'system', content: 'system prompt' },
      { role: 'user', content: 'user prompt' },
      { role: 'assistant', content: 'assistant response' },
      { role: 'user', content: 'follow-up question' }
    ];

    beforeEach(() => {
      // Mock successful response
      mockAnthropicInstance.messages.create.mockResolvedValue({
        content: [{ type: 'text', text: 'Test chat completion' }]
      });
    });

    it('should initialize the client if not already initialized', async () => {
      await provider.generateChatCompletion(messages);
      expect(Anthropic).toHaveBeenCalled();
    });

    it('should call the Anthropic API with the correct parameters and extract system message', async () => {
      await provider.generateChatCompletion(messages, {
        model: 'custom-model',
        maxTokens: 500,
        temperature: 0.5
      });

      expect(mockAnthropicInstance.messages.create).toHaveBeenCalledWith({
        model: 'custom-model',
        system: 'system prompt',
        messages: [
          {
            role: 'user',
            content: [{ type: 'text', text: 'user prompt' }]
          },
          {
            role: 'assistant',
            content: [{ type: 'text', text: 'assistant response' }]
          },
          {
            role: 'user',
            content: [{ type: 'text', text: 'follow-up question' }]
          }
        ],
        max_tokens: 500,
        temperature: 0.5
      });
    });

    it('should use default parameters if not provided', async () => {
      await provider.generateChatCompletion(messages);

      expect(mockAnthropicInstance.messages.create).toHaveBeenCalledWith({
        model: 'test-model',
        system: 'system prompt',
        messages: expect.any(Array),
        max_tokens: 1024,
        temperature: 0.7
      });
    });

    it('should handle messages without a system message', async () => {
      const messagesWithoutSystem = [
        { role: 'user', content: 'user prompt' },
        { role: 'assistant', content: 'assistant response' }
      ];

      await provider.generateChatCompletion(messagesWithoutSystem);

      expect(mockAnthropicInstance.messages.create).toHaveBeenCalledWith({
        model: 'test-model',
        system: '',
        messages: [
          {
            role: 'user',
            content: [{ type: 'text', text: 'user prompt' }]
          },
          {
            role: 'assistant',
            content: [{ type: 'text', text: 'assistant response' }]
          }
        ],
        max_tokens: 1024,
        temperature: 0.7
      });
    });

    it('should return the completion message', async () => {
      const result = await provider.generateChatCompletion(messages);
      expect(result).toEqual({
        role: 'assistant',
        content: 'Test chat completion'
      });
    });

    it('should throw an error if the API call fails', async () => {
      mockAnthropicInstance.messages.create.mockRejectedValue(new Error('API error'));

      await expect(provider.generateChatCompletion(messages))
        .rejects.toThrow('Anthropic API error: API error');
    });
  });
});
