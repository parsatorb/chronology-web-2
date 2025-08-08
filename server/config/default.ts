/**
 * Default configuration for the application
 */
import dotenv from 'dotenv';
dotenv.config();


export interface ServerConfig {
  port?: string;
  cors: {
    origin: string;
  };
}

export interface BaseLLMConfig {
  apiKey?: string;
  model: string;
  temperature: number;
}
export interface OpenAIConfig extends BaseLLMConfig { }
export interface AnthropicConfig extends BaseLLMConfig { }
export interface OpenAICompatibleConfig extends BaseLLMConfig {
  baseURL?: string;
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

export interface WikipediaConfig {
  enabled: boolean;
}

export interface CalculatorConfig {
  enabled: boolean;
}

export interface GoogleSearchConfig {
  enabled: boolean;
  apiKey: string;
  apiUrl: string;
  cx: string;
}

export interface WebpageReaderConfig {
  enabled: boolean;
  userAgentRotation?: boolean;
  browserHeaderSimulation?: boolean;
  referrerSpoofing?: boolean;
  retryOnFailure?: boolean;
  maxRetries?: number;
  requestTimeout?: number;
}

export interface ToolsConfig {
  news_search: NewsSearchConfig;
  news_ranker: NewsRankerConfig;
  wikipedia: WikipediaConfig;
  calculator: CalculatorConfig;
  google_search: GoogleSearchConfig;
  webpage_reader: WebpageReaderConfig;
}

export interface AgentCommonConfig {
  maxMemorySize: number;
  newsContentLimit: number;
  webpageContentLimit: number;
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
  [key: string]: unknown;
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
      // apiUrl: process.env.NEWS_API_URL || "http://74.235.120.93:5001/search",
      apiUrl: process.env.NEWS_API_URL || "http://mengyer.ddns.net:22444/search"
    },

    news_ranker: {
      // apiUrl: process.env.NEWS_API_URL || "http://74.235.120.93:5001/search",
      apiUrl: process.env.NEWS_API_URL || "http://mengyer.ddns.net:22444/search",
      remove_duplicates:
        process.env.NEWS_RANKER_REMOVE_DUPLICATES !== "false",
      llmType: process.env.DEFAULT_LLM_PROVIDER || 'anthropic',
    },

    wikipedia: {
      enabled: process.env.ENABLE_WIKIPEDIA_TOOL !== "false",
    },

    calculator: {
      enabled: process.env.ENABLE_CALCULATOR_TOOL !== "false",
    },

    google_search: {
      enabled: process.env.ENABLE_GOOGLE_SEARCH_TOOL === "true",
      apiKey: process.env.GOOGLE_API_KEY || "",
      apiUrl: process.env.GOOGLE_API_BASE_URL || "https://www.googleapis.com/customsearch/v1",
      cx: process.env.GOOGLE_CUSTOM_SEARCH_CX || "",
    },

    webpage_reader: {
      enabled: true,
      userAgentRotation: true,
      browserHeaderSimulation: true,
      referrerSpoofing: true,
      retryOnFailure: true,
      maxRetries: 3,
      requestTimeout: 30000,
    },
  },

  agent: {
    common: {
      maxMemorySize: parseInt(process.env.AGENT_MAX_MEMORY_SIZE || "100", 10),
      newsContentLimit: parseInt(
        process.env.NEWS_CONTENT_LIMIT || "2000",
        10
      ),
      webpageContentLimit: parseInt(
        process.env.WEBPAGE_CONTENT_LIMIT || "10000",
        10
      ),
      wikipediaContentLimit: parseInt(
        process.env.WIKIPEDIA_CONTENT_LIMIT || "10000",
        10
      ),
    },
  },
};

export default config;
