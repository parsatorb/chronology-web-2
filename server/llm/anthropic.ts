/**
 * Anthropic LLM Provider implementation
 */
import Anthropic from '@anthropic-ai/sdk';
import { MessageParam, TextBlock } from '@anthropic-ai/sdk/resources';
import { BaseLLMProvider, BaseLLMProviderConfig } from './base';

interface AnthropicProviderConfig extends BaseLLMProviderConfig {
  apiKey?: string;
  model?: string;
}

export default class AnthropicProvider extends BaseLLMProvider {
  private client: Anthropic | null;
  private defaultModel: string;

  constructor(config: AnthropicProviderConfig = {}) {
    super(config);
    this.client = null;
    this.defaultModel = config.model || 'claude-3-5-sonnet-20240620';
  }

  /**
   * Initialize the Anthropic client with the given configuration
   */
  async initialize(): Promise<void> {
    if (!this.config.apiKey) {
      throw new Error('Anthropic API key is required');
    }

    this.client = new Anthropic({
      apiKey: this.config.apiKey as string,
    });
  }

  /**
   * Generate a completion using the Anthropic API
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
      const completion = await this.client!.messages.create({
        model,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: [{ type: 'text', text: userPrompt }],
          },
        ],
        max_tokens: maxTokens,
        temperature,
      });

      return (completion.content[0] as TextBlock).text;
    } catch (error: unknown) {
      console.error('Anthropic API error:', error);
      if (error instanceof Error) {
        throw new Error(`Anthropic API error: ${error.message}`);
      }
      throw new Error('An unknown Anthropic API error occurred');
    }
  }

  /**
   * Generate a chat completion using the Anthropic API
   * @param messages - Array of message objects with role and content
   * @param options - Additional options for the chat completion
   * @returns The generated chat completion
   */
  async generateChatCompletion(
    messages: MessageParam[],
    options: Record<string, unknown> = {}
  ): Promise<{ role: string; content: string }> {
    if (!this.client) {
      await this.initialize();
    }

    const model = (options.model as string) || this.defaultModel;
    const maxTokens = (options.maxTokens as number) || 1024;
    const temperature = (options.temperature as number) || 0.7;

    // Extract system message if present
    let systemMessage = '';
    const formattedMessages: MessageParam[] = [];

    for (const message of messages) {
        // Format messages for Anthropic API
        formattedMessages.push({
            role: message.role,
            content: [{ type: 'text', text: message.content as string }],
        });
    }

    try {
      const completion = await this.client!.messages.create({
        model,
        system: systemMessage,
        messages: formattedMessages,
        max_tokens: maxTokens,
        temperature,
      });

      return {
        role: 'assistant',
        content: (completion.content[0] as TextBlock).text,
      };
    } catch (error: unknown) {
      console.error('Anthropic API error:', error);
      if (error instanceof Error) {
        throw new Error(`Anthropic API error: ${error.message}`);
      }
      throw new Error('An unknown Anthropic API error occurred');
    }
  }
}
