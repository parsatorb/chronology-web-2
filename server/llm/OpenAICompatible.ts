import BaseLLMProvider from './base'
import { OpenAI } from 'openai';

import { parseErrorMessage } from '@server/utils';
import { ChatCompletionMessageParam } from 'openai/resources';

export default class OpenAICompatibleProvider extends BaseLLMProvider {
    client: OpenAI;
    private model: string;
    private baseUrl: any;
    private apiKey: string | undefined;
    constructor(config: any = {}) {
        super(config);
        this.baseUrl = process.env.OPENAI_COMPATIBLE_BASE_URL;
        this.model = process.env.OPENAI_COMPATIBLE_MODEL || '';
        this.apiKey = process.env.OPENAI_COMPATIBLE_API_KEY;
        this.client = new OpenAI({
            apiKey: this.apiKey, 
            baseURL: this.baseUrl
        })
    }

  /**
   * Initialize the OpenAI client with the given configuration
   */
  async initialize() : Promise<void> {
    if (!this.apiKey) {
      throw new Error('API key is required');
    }
    if (!this.baseUrl) {
      throw new Error('Base URL is required');
    }
    if (!this.model || this.model === '') {
      throw new Error('Model is required');
    }
  }

  /**
   * Generate a completion using the OpenAI API
   * @param {string} systemPrompt - The system prompt to use
   * @param {string} userPrompt - The user prompt to use
   * @param {Object} options - Additional options for the completion
   * @returns {Promise<string>} - The generated completion text
   */
  async generateCompletion(systemPrompt: string, userPrompt: string, options: any = {}) : Promise<string> {
    if (!this.client) {
      await this.initialize();
    }

    const maxTokens = options.maxTokens || 1024;
    const temperature = options.temperature || 0.7;

    try {
      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: maxTokens,
        temperature,
      });

      return completion.choices[0].message.content || '';
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw new Error(`OpenAI API error: ${parseErrorMessage(error)}`);
    }
  }

  /**
   * Generate a chat completion using the OpenAI API
   * @param {Array} messages - Array of message objects with role and content
   * @param {Object} options - Additional options for the chat completion
   * @returns {Promise<Object>} - The generated chat completion
   */
  async generateChatCompletion(messages: ChatCompletionMessageParam[], options: any = {}) {
    if (!this.client) {
      await this.initialize();
    }

    const model = options.model || this.model;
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
      throw new Error(`OpenAI API error: ${parseErrorMessage(error)}`);
    }
  }
}
