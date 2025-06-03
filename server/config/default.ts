/**
 * Default configuration for the application
 */

export interface ServerConfig {
  port?: string;
  cors: {
    origin: string;
  };
}

export interface OpenAIConfig {
  apiKey?: string;
  model: string;
  temperature: number;
}

export interface AnthropicConfig {
  apiKey?: string;
  model: string;
  temperature: number;
}

export interface OpenAICompatibleConfig {
  apiKey?: string;
  baseURL?: string;
  model: string;
  temperature: number;
}

export interface LLMConfig {
  defaultProvider: string;
  openai: OpenAIConfig;
  anthropic: AnthropicConfig;
  "openai-compatible": OpenAICompatibleConfig;
}

export interface NewsSearchConfig {
  apiUrl: string;
}

export interface NewsRankerConfig {
  apiUrl: string;
  remove_duplicates: boolean;
  llmType: string;
  llmConfig?: OpenAIConfig | AnthropicConfig | OpenAICompatibleConfig;
}

export interface ToolsConfig {
  news_search: NewsSearchConfig;
  news_ranker: NewsRankerConfig;
  wikipedia: Record<string, unknown>;
  calculator: Record<string, unknown>;
}

export interface AgentCommonConfig {
  maxMemorySize: number;
  newsContentLimit: number;
  wikipediaContentLimit: number;
}

export interface AgentConfig {
  common: AgentCommonConfig;
}

export interface AppConfig {
  server: ServerConfig;
  llm: LLMConfig;
  tools: ToolsConfig;
  agent: AgentConfig;
}

const config: AppConfig = {
  server: {
    port: process.env.BACKEND_PORT,
    cors: {
      origin: `http://localhost:${process.env.FRONTEND_PORT}`,
    },
  },

  llm: {
    defaultProvider: process.env.DEFAULT_LLM_PROVIDER || "anthropic",

    openai: {
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE || "0.7"),
    },

    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-20240620",
      temperature: parseFloat(process.env.ANTHROPIC_TEMPERATURE || "0.7"),
    },

    "openai-compatible": {
      apiKey: process.env.OPENAI_COMPATIBLE_API_KEY,
      baseURL: process.env.OPENAI_COMPATIBLE_BASE_URL,
      model: process.env.OPENAI_COMPATIBLE_MODEL || "Qwen/Qwen2.5-7B-Instruct",
      temperature: parseFloat(
        process.env.OPENAI_COMPATIBLE_TEMPERATURE || "0.7"
      ),
    },
  },

  tools: {
    news_search: {
      apiUrl: process.env.NEWS_API_URL || "http://74.235.120.93:5001/search",
    },

    news_ranker: {
      apiUrl: process.env.NEWS_API_URL || "http://74.235.120.93:5001/search",
      remove_duplicates:
        process.env.NEWS_RANKER_REMOVE_DUPLICATES !== "false",
      llmType: "",
    },

    wikipedia: {},

    calculator: {},
  },

  agent: {
    common: {
      maxMemorySize: parseInt(process.env.AGENT_MAX_MEMORY_SIZE || "100", 10),
      newsContentLimit: parseInt(
        process.env.NEWS_CONTENT_LIMIT || "2000",
        10
      ),
      wikipediaContentLimit: parseInt(
        process.env.WIKIPEDIA_CONTENT_LIMIT || "5000",
        10
      ),
    },
  },
};

export default config;
