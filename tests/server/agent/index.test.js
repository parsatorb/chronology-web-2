/**
 * Unit tests for the agent index module
 */
const { createAgent, getAvailableAgents, registerAgent, BaseAgent } = require('../../../server/agent');
const ForecastAgent = require('../../../server/agent/forecast');
const SmartForecastAgent = require('../../../server/agent/smartForecast');

// Mock the agent modules
jest.mock('../../../server/agent/forecast', () => {
  return jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue({}),
    name: 'forecast',
    description: 'Agent for making forecasts'
  }));
});

jest.mock('../../../server/agent/smartForecast', () => {
  return jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue({}),
    name: 'smart_forecast',
    description: 'Advanced agent for making forecasts with LLM-generated search queries and ranked results'
  }));
});

jest.mock('../../../server/agent/base', () => {
  return jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue({}),
    name: 'base',
    description: 'Base agent'
  }));
});

describe('Agent Index', () => {
  let mockLLMProvider;
  let mockTools;

  beforeEach(() => {
    // Reset the mocks
    jest.clearAllMocks();

    // Create mock LLM provider
    mockLLMProvider = {
      generateCompletion: jest.fn().mockResolvedValue('Test response')
    };

    // Create mock tools
    mockTools = {
      news_search: {
        execute: jest.fn().mockResolvedValue({ articles: [] })
      }
    };
  });

  describe('createAgent', () => {
    it('should create a ForecastAgent', async () => {
      const agent = await createAgent('forecast', {}, mockLLMProvider, mockTools);

      expect(agent).toBeDefined();
      expect(ForecastAgent).toHaveBeenCalledWith({}, mockLLMProvider, mockTools);
      expect(agent.name).toBe('forecast');
      expect(agent.description).toBe('Agent for making forecasts');
      expect(agent.initialize).toHaveBeenCalled();
    });

    it('should create a SmartForecastAgent', async () => {
      const agent = await createAgent('smart_forecast', {}, mockLLMProvider, mockTools);

      expect(agent).toBeDefined();
      expect(SmartForecastAgent).toHaveBeenCalledWith({}, mockLLMProvider, mockTools);
      expect(agent.name).toBe('smart_forecast');
      expect(agent.description).toBe('Advanced agent for making forecasts with LLM-generated search queries and ranked results');
      expect(agent.initialize).toHaveBeenCalled();
    });

    it('should create a BaseAgent', async () => {
      const agent = await createAgent('base', {}, mockLLMProvider, mockTools);

      expect(agent).toBeDefined();
      expect(BaseAgent).toHaveBeenCalledWith({}, mockLLMProvider, mockTools);
      expect(agent.name).toBe('base');
      expect(agent.description).toBe('Base agent');
      expect(agent.initialize).toHaveBeenCalled();
    });

    it('should throw an error for unknown agent type', async () => {
      await expect(createAgent('unknown', {}, mockLLMProvider, mockTools))
        .rejects.toThrow('Unknown agent type: unknown');
    });

    it('should pass config to the agent constructor', async () => {
      const config = { key: 'value', another: 123 };
      await createAgent('forecast', config, mockLLMProvider, mockTools);
      expect(ForecastAgent).toHaveBeenCalledWith(config, mockLLMProvider, mockTools);
    });

    it('should work with default parameters', async () => {
      const agent = await createAgent('forecast');
      expect(agent).toBeDefined();
      expect(ForecastAgent).toHaveBeenCalledWith({}, null, {});
    });
  });

  describe('getAvailableAgents', () => {
    it('should return all available agent types', () => {
      const availableAgents = getAvailableAgents();
      expect(availableAgents).toContain('base');
      expect(availableAgents).toContain('forecast');
      expect(availableAgents).toContain('smart_forecast');
      expect(availableAgents).toContain('enhanced_smart_forecast');
      expect(availableAgents.length).toBe(4); // Now we have 4 agent types
    });
  });

  describe('registerAgent', () => {
    it('should register a new agent type', async () => {
      // Create a mock agent class
      const MockAgentClass = jest.fn().mockImplementation(() => ({
        initialize: jest.fn().mockResolvedValue({}),
        name: 'mock_agent',
        description: 'Mock agent for testing'
      }));

      // Register the new agent type
      registerAgent('mock_agent', MockAgentClass);

      // Verify it's available
      const availableAgents = getAvailableAgents();
      expect(availableAgents).toContain('mock_agent');

      // Create an instance of the new agent type
      const agent = await createAgent('mock_agent', {}, mockLLMProvider, mockTools);
      expect(agent).toBeDefined();
      expect(MockAgentClass).toHaveBeenCalledWith({}, mockLLMProvider, mockTools);
      expect(agent.name).toBe('mock_agent');
      expect(agent.description).toBe('Mock agent for testing');
    });

    it('should override an existing agent type', async () => {
      // Create a mock agent class
      const OverrideForecastAgent = jest.fn().mockImplementation(() => ({
        initialize: jest.fn().mockResolvedValue({}),
        name: 'forecast_override',
        description: 'Overridden forecast agent'
      }));

      // Register the new agent type, overriding the existing 'forecast' type
      registerAgent('forecast', OverrideForecastAgent);

      // Create an instance of the overridden agent type
      const agent = await createAgent('forecast', {}, mockLLMProvider, mockTools);
      expect(agent).toBeDefined();
      expect(OverrideForecastAgent).toHaveBeenCalledWith({}, mockLLMProvider, mockTools);
      expect(agent.name).toBe('forecast_override');
      expect(agent.description).toBe('Overridden forecast agent');
    });
  });
});
