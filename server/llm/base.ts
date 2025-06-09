// BaseLLMProvider.ts
/**
 * Base LLM Provider class that defines the interface for all LLM providers
 * (ES 2022 module, TypeScript)
 */
import { MessageParam } from '@anthropic-ai/sdk/resources';
import { BaseLLMConfig } from '@server/config/default';
import { ChatCompletionMessageParam } from 'openai/resources';


export interface BaseLLMProviderConfig {
  [key: string]: unknown;
}

export class BaseLLMProvider {
  protected config: BaseLLMConfig;

  constructor(config: BaseLLMConfig) {
    this.config = config;
  }

  /**
   * Initialize the LLM provider with the given configuration
   */
  async initialize(): Promise<void> {
    throw new Error('Method initialize() must be implemented by subclass');
  }

  /**
   * Generate a completion using the LLM provider
   * @param systemPrompt - The system prompt to use
   * @param userPrompt - The user prompt to use
   * @param options - Additional options for the completion
   * @returns The generated completion
   */
  /* eslint-disable @typescript-eslint/no-unused-vars */
  async generateCompletion(
    systemPrompt: string,
    userPrompt: string,
    options: Record<string, unknown> = {}
  ): Promise<string> {
    // Parameters are intentionally unused in the base class
    // They will be used by the implementing subclasses
    throw new Error('Method generateCompletion() must be implemented by subclass');
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */

  /**
   * Generate a chat completion using the LLM provider
   * @param messages - Array of message objects with role and content
   * @param options - Additional options for the chat completion
   * @returns The generated chat completion
   */
  /* eslint-disable @typescript-eslint/no-unused-vars */
  async generateChatCompletion(
    messages: ChatCompletionMessageParam[] | MessageParam[],
    options: Record<string, unknown> = {}
  ): Promise<unknown> {
    // Parameters are intentionally unused in the base class
    // They will be used by the implementing subclasses
    throw new Error('Method generateChatCompletion() must be implemented by subclass');
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */
}
