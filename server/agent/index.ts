// AgentFactory.ts

import { BaseAgent } from './base';
import { ForecastAgent } from './forecast';
import { SmartForecastAgent } from './smartForecast';
import { EnhancedSmartForecastAgent } from './enhancedSmartForecast';
import { AppConfig } from '@server/config/default';
import { createLLMProvider } from '@server/llm';
import { createTools } from '@server/tools';

export type AgentType =
  | 'base'
  | 'forecast'
  | 'smart_forecast'
  | 'enhanced_smart_forecast';

const agentRegistry: Record<AgentType, typeof BaseAgent> = {
  base: BaseAgent,
  forecast: ForecastAgent,
  smart_forecast: SmartForecastAgent,
  enhanced_smart_forecast: EnhancedSmartForecastAgent,
};

/**
 * Create an agent instance by type
 * @param agentType - The type of agent to create
 * @param config - Configuration for the agent
 * @param llmProvider - The LLM provider to use
 * @param tools - Map of tool names to tool instances
 * @returns The initialized agent
 */
export async function createAgent(
  agentType: AgentType,
  config: AppConfig
): Promise<BaseAgent> {

    /* ───────────────── init agents & tools ───── */
  const llmConfig    = config.llm[config.llm.defaultProvider as keyof Omit<typeof config.llm, "defaultProvider">];
  const llmProvider  = await createLLMProvider(config.llm.defaultProvider, llmConfig);

  const unifiedTools = { ...config.tools };
  if (unifiedTools.news_ranker) {
    unifiedTools.news_ranker = { ...unifiedTools.news_ranker, llmType: config.llm.defaultProvider, llmConfig };
  }
  const tools = await createTools(unifiedTools);

  const AgentClass = agentRegistry[agentType];

  if (!AgentClass) {
    throw new Error(`Unknown agent type: ${agentType}`);
  }

  const agent = new AgentClass(config, tools, llmProvider);
  await agent.initialize();

  return agent;
}

/**
 * Get all available agent types
 * @returns Array of available agent types
 */
export function getAvailableAgents(): AgentType[] {
  return Object.keys(agentRegistry) as AgentType[];
}

// Export the agent classes for convenience
export {
  BaseAgent,
  ForecastAgent,
  SmartForecastAgent,
  EnhancedSmartForecastAgent,
};
