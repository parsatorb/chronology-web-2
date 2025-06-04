/**
 * OpenAI LLM Provider implementation
 */
import { OpenAI } from 'openai';
import { ChatCompletionMessageParam } from 'openai/resources';
import { BaseLLMProvider, BaseLLMProviderConfig } from './base';

interface OpenAIProviderConfig extends BaseLLMProviderConfig {
  apiKey?: string;
  model?: string;
}

export default class OpenAIProvider extends BaseLLMProvider {
  private client: OpenAI | null;
  private defaultModel: string;

  constructor(config: OpenAIProviderConfig = {}) {
    super(config);
    this.client = null;
    this.defaultModel = config.model || 'gpt-4o-mini';
  }

  /**
   * Initialize the OpenAI client with the given configuration
   */
  async initialize(): Promise<void> {
    if (!this.config.apiKey) {
      throw new Error('OpenAI API key is required');
    }

    this.client = new OpenAI({
      apiKey: this.config.apiKey as string,
    });
  }

  /**
   * Generate a completion using the OpenAI API
   * @param systemPrompt - The system prompt to use
   * @param userPrompt - The user prompt to use
   * @param options - Additional options for the completion
   * @returns The generated completion text
   */
  async generateCompletion(
    systemPrompt: string,
    userPrompt: string,
    options: Record<string, unknown> = {}
  ): Promise<string> {
    if (!this.client) {
      await this.initialize();
    }

    const model = (options.model as string) || this.defaultModel;
    const maxTokens = (options.maxTokens as number) || 1024;
    const temperature = (options.temperature as number) || 0.7;

    try {
      const completion = await this.client!.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: maxTokens,
        temperature,
      });

      return completion.choices[0].message.content || '';
    } catch (error: unknown) {
      console.error('OpenAI API error:', error);
      if (error instanceof Error) {
        throw new Error(`OpenAI API error: ${error.message}`);
      }
      throw new Error('An unknown OpenAI API error occurred');
    }
  }

  /**
   * Generate a chat completion using the OpenAI API
   * @param messages - Array of message objects with role and content
   * @param options - Additional options for the chat completion
   * @returns The generated chat completion
   */
  async generateChatCompletion(
    messages: ChatCompletionMessageParam[],
    options: Record<string, unknown> = {}
  ): Promise<ChatCompletionMessageParam> {
    if (!this.client) {
      await this.initialize();
    }

    const model = (options.model as string) || this.defaultModel;
    const maxTokens = (options.maxTokens as number) || 1024;
    const temperature = (options.temperature as number) || 0.7;

    try {
      const completion = await this.client!.chat.completions.create({
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
      });

      return completion.choices[0].message;
    } catch (error: unknown) {
      console.error('OpenAI API error:', error);
      if (error instanceof Error) {
        throw new Error(`OpenAI API error: ${error.message}`);
      }
      throw new Error('An unknown OpenAI API error occurred');
    }
  }
}
