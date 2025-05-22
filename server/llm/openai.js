/**
 * OpenAI LLM Provider implementation
 */
const { OpenAI } = require('openai');
const BaseLLMProvider = require('./base');

class OpenAIProvider extends BaseLLMProvider {
  constructor(config = {}) {
    super(config);
    this.client = null;
    this.defaultModel = config.model || 'gpt-4o-mini';
  }

  /**
   * Initialize the OpenAI client with the given configuration
   */
  async initialize() {
    if (!this.config.apiKey) {
      throw new Error('OpenAI API key is required');
    }

    this.client = new OpenAI({
      apiKey: this.config.apiKey
    });

    return this;
  }

  /**
   * Generate a completion using the OpenAI API
   * @param {string} systemPrompt - The system prompt to use
   * @param {string} userPrompt - The user prompt to use
   * @param {Object} options - Additional options for the completion
   * @returns {Promise<string>} - The generated completion text
   */
  async generateCompletion(systemPrompt, userPrompt, options = {}) {
    if (!this.client) {
      await this.initialize();
    }

    const model = options.model || this.defaultModel;
    const maxTokens = options.maxTokens || 1024;
    const temperature = options.temperature || 0.7;

    try {
      const completion = await this.client.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: maxTokens,
        temperature,
      });

      return completion.choices[0].message.content;
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw new Error(`OpenAI API error: ${error.message}`);
    }
  }

  /**
   * Generate a chat completion using the OpenAI API
   * @param {Array} messages - Array of message objects with role and content
   * @param {Object} options - Additional options for the chat completion
   * @returns {Promise<Object>} - The generated chat completion
   */
  async generateChatCompletion(messages, options = {}) {
    if (!this.client) {
      await this.initialize();
    }

    const model = options.model || this.defaultModel;
    const maxTokens = options.maxTokens || 1024;
    const temperature = options.temperature || 0.7;

    try {
      const completion = await this.client.chat.completions.create({
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
      });

      return completion.choices[0].message;
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw new Error(`OpenAI API error: ${error.message}`);
    }
  }
}

module.exports = OpenAIProvider;
