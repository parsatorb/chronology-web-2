/**
 * Unit tests for the OpenAI LLM Provider
 */
const { OpenAI } = require('openai');
const OpenAIProvider = require('../../../server/llm/openai').default;

// Mock the OpenAI module
jest.mock('openai', () => {
  const mockCreate = jest.fn();
  return {
    OpenAI: jest.fn().mockImplementation(() => ({
      chat: {
        completions: {
          create: mockCreate
        }
      }
    }))
  };
});

describe('OpenAIProvider', () => {
  let provider;
  let mockOpenAIInstance;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Create a new provider instance
    provider = new OpenAIProvider({
      apiKey: 'test-api-key',
      model: 'test-model'
    });

    // Get the mock OpenAI instance
    mockOpenAIInstance = new OpenAI();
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
      const defaultProvider = new OpenAIProvider({
        apiKey: 'test-api-key'
      });
      expect(defaultProvider.defaultModel).toBe('gpt-4o-mini');
    });
  });

  describe('initialize', () => {
    it('should initialize the OpenAI client with the API key', async () => {
      await provider.initialize();

      expect(OpenAI).toHaveBeenCalledWith({
        apiKey: 'test-api-key'
      });
      expect(provider.client).not.toBeNull();
    });

    it('should throw an error if API key is not provided', async () => {
      const invalidProvider = new OpenAIProvider({});
      await expect(invalidProvider.initialize()).rejects.toThrow('OpenAI API key is required');
    });
  });

  describe('generateCompletion', () => {
    beforeEach(() => {
      // Mock successful response
      mockOpenAIInstance.chat.completions.create.mockResolvedValue({
        choices: [
          {
            message: {
              content: 'Test completion'
            }
          }
        ]
      });
    });

    it('should initialize the client if not already initialized', async () => {
      await provider.generateCompletion('system prompt', 'user prompt');
      expect(OpenAI).toHaveBeenCalled();
    });

    it('should call the OpenAI API with the correct parameters', async () => {
      await provider.generateCompletion('system prompt', 'user prompt', {
        model: 'custom-model',
        maxTokens: 500,
        temperature: 0.5
      });

      expect(mockOpenAIInstance.chat.completions.create).toHaveBeenCalledWith({
        model: 'custom-model',
        messages: [
          { role: 'system', content: 'system prompt' },
          { role: 'user', content: 'user prompt' }
        ],
        max_tokens: 500,
        temperature: 0.5
      });
    });

    it('should use default parameters if not provided', async () => {
      await provider.generateCompletion('system prompt', 'user prompt');

      expect(mockOpenAIInstance.chat.completions.create).toHaveBeenCalledWith({
        model: 'test-model',
        messages: [
          { role: 'system', content: 'system prompt' },
          { role: 'user', content: 'user prompt' }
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
      mockOpenAIInstance.chat.completions.create.mockRejectedValue(new Error('API error'));

      await expect(provider.generateCompletion('system prompt', 'user prompt'))
        .rejects.toThrow('OpenAI API error: API error');
    });
  });

  describe('generateChatCompletion', () => {
    const messages = [
      { role: 'system', content: 'system prompt' },
      { role: 'user', content: 'user prompt' }
    ];

    beforeEach(() => {
      // Mock successful response
      mockOpenAIInstance.chat.completions.create.mockResolvedValue({
        choices: [
          {
            message: {
              role: 'assistant',
              content: 'Test chat completion'
            }
          }
        ]
      });
    });

    it('should initialize the client if not already initialized', async () => {
      await provider.generateChatCompletion(messages);
      expect(OpenAI).toHaveBeenCalled();
    });

    it('should call the OpenAI API with the correct parameters', async () => {
      await provider.generateChatCompletion(messages, {
        model: 'custom-model',
        maxTokens: 500,
        temperature: 0.5
      });

      expect(mockOpenAIInstance.chat.completions.create).toHaveBeenCalledWith({
        model: 'custom-model',
        messages,
        max_tokens: 500,
        temperature: 0.5
      });
    });

    it('should use default parameters if not provided', async () => {
      await provider.generateChatCompletion(messages);

      expect(mockOpenAIInstance.chat.completions.create).toHaveBeenCalledWith({
        model: 'test-model',
        messages,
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
      mockOpenAIInstance.chat.completions.create.mockRejectedValue(new Error('API error'));

      await expect(provider.generateChatCompletion(messages))
        .rejects.toThrow('OpenAI API error: API error');
    });
  });
});
