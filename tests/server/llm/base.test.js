/**
 * Unit tests for the Base LLM Provider
 */
const BaseLLMProvider = require('../../../server/llm/base');

describe('BaseLLMProvider', () => {
  let provider;

  beforeEach(() => {
    provider = new BaseLLMProvider({ testConfig: true });
  });

  describe('constructor', () => {
    it('should initialize with the provided configuration', () => {
      expect(provider.config).toEqual({ testConfig: true });
    });

    it('should initialize with an empty configuration if none is provided', () => {
      const emptyProvider = new BaseLLMProvider();
      expect(emptyProvider.config).toEqual({});
    });
  });

  describe('initialize', () => {
    it('should throw an error when called directly', async () => {
      await expect(provider.initialize()).rejects.toThrow('Method initialize() must be implemented by subclass');
    });
  });

  describe('generateCompletion', () => {
    it('should throw an error when called directly', async () => {
      await expect(provider.generateCompletion('system', 'user')).rejects.toThrow(
        'Method generateCompletion() must be implemented by subclass'
      );
    });
  });

  describe('generateChatCompletion', () => {
    it('should throw an error when called directly', async () => {
      await expect(provider.generateChatCompletion([{ role: 'user', content: 'Hello' }])).rejects.toThrow(
        'Method generateChatCompletion() must be implemented by subclass'
      );
    });
  });
});
