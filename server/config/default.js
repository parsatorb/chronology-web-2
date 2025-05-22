/**
 * Default configuration for the application
 */
module.exports = {
  // Server configuration
  server: {
    port: process.env.PORT || 5173,
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173'
    }
  },

  // LLM providers configuration
  llm: {
    // Default provider to use
    defaultProvider: process.env.DEFAULT_LLM_PROVIDER || 'anthropic',

    // OpenAI configuration
    openai: {
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.7')
    },

    // Anthropic configuration
    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20240620',
      temperature: parseFloat(process.env.ANTHROPIC_TEMPERATURE || '0.7')
    }
  },

  // Tools configuration
  tools: {
    // News search configuration
    news_search: {
      apiUrl: process.env.NEWS_API_URL || 'http://74.235.120.93:5001/search'
    },

    // News ranker configuration
    news_ranker: {
      apiUrl: process.env.NEWS_API_URL || 'http://74.235.120.93:5001/search',
      remove_duplicates: process.env.NEWS_RANKER_REMOVE_DUPLICATES !== 'false' // Default to true unless explicitly set to 'false'
    },

    // Wikipedia configuration
    wikipedia: {
      // No specific configuration needed for now
    },

    // Calculator configuration
    calculator: {
      // No specific configuration needed for now
    }
  },

  // Agent configuration
  agent: {
    // Forecast agent configuration
    forecast: {
      maxMemorySize: parseInt(process.env.FORECAST_MAX_MEMORY_SIZE || '100')
    },

    // Smart forecast agent configuration
    smart_forecast: {
      maxMemorySize: parseInt(process.env.SMART_FORECAST_MAX_MEMORY_SIZE || process.env.FORECAST_MAX_MEMORY_SIZE || '100')
    }
  }
};
