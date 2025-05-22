/**
 * Anthropic LLM Provider implementation
 */
const Anthropic = require('@anthropic-ai/sdk');
const BaseLLMProvider = require('./base');

class AnthropicProvider extends BaseLLMProvider {
  constructor(config = {}) {
    super(config);
    this.client = null;
    this.defaultModel = config.model || 'claude-3-5-sonnet-20240620';
  }

  /**
   * Initialize the Anthropic client with the given configuration
   */
  async initialize() {
    if (!this.config.apiKey) {
      throw new Error('Anthropic API key is required');
    }

    this.client = new Anthropic({
      apiKey: this.config.apiKey
    });

    return this;
  }

  /**
   * Generate a completion using the Anthropic API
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
      const completion = await this.client.messages.create({
        model,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: [{ type: 'text', text: userPrompt }]
          }
        ],
        max_tokens: maxTokens,
        temperature,
      });

      return completion.content[0].text;
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw new Error(`Anthropic API error: ${error.message}`);
    }
  }

  /**
   * Generate a chat completion using the Anthropic API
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

    // Extract system message if present
    let systemMessage = '';
    const formattedMessages = [];

    for (const message of messages) {
      if (message.role === 'system') {
        systemMessage = message.content;
      } else {
        // Format messages for Anthropic API
        formattedMessages.push({
          role: message.role,
          content: [{ type: 'text', text: message.content }]
        });
      }
    }

    try {
      const completion = await this.client.messages.create({
        model,
        system: systemMessage,
        messages: formattedMessages,
        max_tokens: maxTokens,
        temperature,
      });

      return {
        role: 'assistant',
        content: completion.content[0].text
      };
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw new Error(`Anthropic API error: ${error.message}`);
    }
  }
}

module.exports = AnthropicProvider;
