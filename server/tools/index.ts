/**
 * Tool Factory
 * Creates and manages tools for the agent
 */
import NewsSearchTool from './news';
import NewsRankerTool from './newsRanker';
import CalculatorTool from './calculator';
import WikipediaTool from './wikipedia';
import GoogleSearchTool from './google';
import WebpageReaderTool from './webpageReader';
import BaseTool from './base'; // Import BaseTool for typing
import { ToolsConfig } from '@server/config/default';

/**
 * Tool registry that maps tool names to their classes
 */
const toolRegistry: Record<string, typeof BaseTool> = {
  news_search: NewsSearchTool,
  news_ranker: NewsRankerTool,
  calculator: CalculatorTool,
  wikipedia: WikipediaTool,
  google_search: GoogleSearchTool,
  webpage_reader: WebpageReaderTool,
};

/**
 * Create a tool instance by name
 * @param toolName - The name of the tool to create
 * @param config - Configuration for the tool
 * @returns The initialized tool
 */
export async function createTool(toolName: string, config: Record<string, any> = {}): Promise<BaseTool> {
  const ToolClass = toolRegistry[toolName];

  if (!ToolClass) {
    throw new Error(`Unknown tool: ${toolName}`);
  }

  const tool = new ToolClass(config as any);
  await tool.initialize();

  return tool;
}

/**
 * Create multiple tools
 * @param toolConfigs - Map of tool names to their configurations
 * @returns Map of tool names to their instances
 */
export async function createTools(toolConfigs: ToolsConfig): Promise<Record<string, BaseTool>> {
  const tools: Record<string, BaseTool> = {};

  for (const [toolName, config] of Object.entries(toolConfigs)) {
    try {
      // Skip creating the tool if it's explicitly disabled
      if (config.hasOwnProperty('enabled') && config.enabled === false) {
        console.log(`Tool ${toolName} is disabled, skipping creation`);
        continue;
      }
      
      // Type assertion to handle the specific tool config types
      tools[toolName] = await createTool(toolName, config as Record<string, any>);
    } catch (error) {
      console.error(`Error creating tool ${toolName}:`, error);
    }
  }

  return tools;
}

/**
 * Get all available tool names
 * @returns Array of available tool names
 */
export function getAvailableTools(): string[] {
  return Object.keys(toolRegistry);
}

/**
 * Get metadata for all available tools
 * @returns Map of tool names to their metadata
 */
export function getToolsMetadata(): Record<string, ReturnType<BaseTool['getMetadata']>> {
  const metadata: Record<string, ReturnType<BaseTool['getMetadata']>> = {};

  for (const [toolName, ToolClass] of Object.entries(toolRegistry)) {
    const tool = new ToolClass();
    metadata[toolName] = tool.getMetadata();
  }

  return metadata;
}

/**
 * Register a new tool
 * @param toolName - The name of the tool
 * @param ToolClass - The tool class
 */
export function registerTool(toolName: string, ToolClass: typeof BaseTool): void {
  toolRegistry[toolName] = ToolClass;
}

export {
  NewsSearchTool,
  NewsRankerTool,
  CalculatorTool,
  WikipediaTool,
  GoogleSearchTool,
  WebpageReaderTool,
};
