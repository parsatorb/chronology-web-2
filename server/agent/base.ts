// BaseAgent.ts
/**
 * Base Agent class that defines the interface for all agents
 * (ES 2022 module, TypeScript)
 */

import { AppConfig } from "@server/config/default";
import { BaseLLMProvider } from "@server/llm/base";
import BaseTool from "@server/tools/base";

export interface MemoryEntry {
  /** Arbitrary fields recorded by the agent */
  [key: string]: unknown;
  /** ISO‑8601 timestamp (added automatically) */
  timestamp?: string;
}

export class BaseAgent {
  /** Human‑readable agent name (defaults to class name) */
  readonly name: string;

  /** One‑line description; subclasses should override */
  readonly description: string = 'Base agent';

  /** Large‑language‑model provider (subclass‑specific) */
  protected llmProvider: BaseLLMProvider;

  /** Chronological memory log */
  protected memory: MemoryEntry[] = [];
  tools: Record<string, BaseTool>;
  config: AppConfig;

  constructor(config: AppConfig, tools: Record<string, BaseTool>,  llmProvider: BaseLLMProvider) {
    this.config = config;
    this.llmProvider = llmProvider;
    this.tools = tools;
    this.name = this.constructor.name;
  }

  /** Optional async set‑up hook */
  async initialize(): Promise<this> {
    return this;
  }

  /**
   * Process a user query (MUST be overridden by subclasses)
   * eslint‑disable added to mirror original intent
   */
  /* eslint-disable @typescript-eslint/no-unused-vars */
  async process(query: string, options: Record<string, unknown> = {}): Promise<any> {
    throw new Error('Method process() must be implemented by subclass');
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */

  /** Execute a registered tool */
  async executeTool(
    toolName: string,
    params: any
  ): Promise<any> {
    const tool = this.tools[toolName] as BaseTool;
    if (!tool) throw new Error(`Tool not found: ${toolName}`);
    return tool.execute(params);
  }

  /** Append a memory entry (trims when over maxMemorySize) */
  addMemory(entry: MemoryEntry): void {
    this.memory.push({ ...entry, timestamp: new Date().toISOString() });

    const maxMemorySize = this.config.agent.common.maxMemorySize;
    if (maxMemorySize && this.memory.length > maxMemorySize) {
      this.memory = this.memory.slice(-maxMemorySize);
    }
  }

  /** Retrieve memory (optionally limited to last *n* entries) */
  getMemory(limit?: number): MemoryEntry[] {
    return limit ? this.memory.slice(-limit) : [...this.memory];
  }

  /** Clear all stored memory */
  clearMemory(): void {
    this.memory = [];
  }

  /** Structured metadata for external consumers */
  getMetadata() {
    return {
      name: this.name,
      description: this.description,
      tools: Object.values(this.tools).map((t) => t.getMetadata()),
    };
  }
}
