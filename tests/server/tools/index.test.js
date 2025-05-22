/**
 * Unit tests for the tools index module
 */
const {
  createTool,
  createTools,
  getAvailableTools,
  getToolsMetadata,
  registerTool
} = require('../../../server/tools');
const NewsSearchTool = require('../../../server/tools/news');
const NewsRankerTool = require('../../../server/tools/newsRanker');
const WikipediaTool = require('../../../server/tools/wikipedia');
const CalculatorTool = require('../../../server/tools/calculator');

// Mock the tool modules
jest.mock('../../../server/tools/news', () => {
  return jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue({}),
    name: 'news_search',
    description: 'Search for news articles',
    getMetadata: jest.fn().mockReturnValue({
      name: 'news_search',
      description: 'Search for news articles',
      parameters: { query: { type: 'string', required: true } }
    })
  }));
});

jest.mock('../../../server/tools/newsRanker', () => {
  return jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue({}),
    name: 'news_ranker',
    description: 'Rank news articles by relevance',
    getMetadata: jest.fn().mockReturnValue({
      name: 'news_ranker',
      description: 'Rank news articles by relevance',
      parameters: { query: { type: 'string', required: true } }
    })
  }));
});

jest.mock('../../../server/tools/wikipedia', () => {
  return jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue({}),
    name: 'wikipedia',
    description: 'Search Wikipedia',
    getMetadata: jest.fn().mockReturnValue({
      name: 'wikipedia',
      description: 'Search Wikipedia',
      parameters: { query: { type: 'string', required: true } }
    })
  }));
});

jest.mock('../../../server/tools/calculator', () => {
  return jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue({}),
    name: 'calculator',
    description: 'Perform calculations',
    getMetadata: jest.fn().mockReturnValue({
      name: 'calculator',
      description: 'Perform calculations',
      parameters: { expression: { type: 'string', required: true } }
    })
  }));
});

describe('Tools Index', () => {
  beforeEach(() => {
    // Reset the mocks
    jest.clearAllMocks();
  });

  describe('createTool', () => {
    it('should create a tool by name', async () => {
      const tool = await createTool('calculator', { precision: 2 });

      expect(tool).toBeDefined();
      expect(CalculatorTool).toHaveBeenCalledWith({ precision: 2 });
      expect(tool.initialize).toHaveBeenCalled();
    });

    it('should throw an error for unknown tool', async () => {
      await expect(createTool('unknown_tool')).rejects.toThrow('Unknown tool: unknown_tool');
    });

    it('should use empty config if none provided', async () => {
      await createTool('calculator');
      expect(CalculatorTool).toHaveBeenCalledWith({});
    });
  });

  describe('createTools', () => {
    it('should create all tools when config is provided', async () => {
      const config = {
        news_search: { api_key: 'test_key' },
        news_ranker: { remove_duplicates: true },
        wikipedia: {},
        calculator: {}
      };

      const tools = await createTools(config);

      expect(tools).toBeDefined();
      expect(Object.keys(tools)).toHaveLength(4);

      expect(NewsSearchTool).toHaveBeenCalledWith({ api_key: 'test_key' });
      expect(NewsRankerTool).toHaveBeenCalledWith({ remove_duplicates: true });
      expect(WikipediaTool).toHaveBeenCalledWith({});
      expect(CalculatorTool).toHaveBeenCalledWith({});

      expect(tools.news_search).toBeDefined();
      expect(tools.news_search.name).toBe('news_search');
      expect(tools.news_search.initialize).toHaveBeenCalled();

      expect(tools.news_ranker).toBeDefined();
      expect(tools.news_ranker.name).toBe('news_ranker');
      expect(tools.news_ranker.initialize).toHaveBeenCalled();

      expect(tools.wikipedia).toBeDefined();
      expect(tools.wikipedia.name).toBe('wikipedia');
      expect(tools.wikipedia.initialize).toHaveBeenCalled();

      expect(tools.calculator).toBeDefined();
      expect(tools.calculator.name).toBe('calculator');
      expect(tools.calculator.initialize).toHaveBeenCalled();
    });

    it('should create only specified tools when partial config is provided', async () => {
      const config = {
        news_search: { api_key: 'test_key' },
        news_ranker: { remove_duplicates: true }
      };

      const tools = await createTools(config);

      expect(tools).toBeDefined();
      expect(Object.keys(tools)).toHaveLength(2);

      expect(NewsSearchTool).toHaveBeenCalledWith({ api_key: 'test_key' });
      expect(NewsRankerTool).toHaveBeenCalledWith({ remove_duplicates: true });
      expect(WikipediaTool).not.toHaveBeenCalled();
      expect(CalculatorTool).not.toHaveBeenCalled();

      expect(tools.news_search).toBeDefined();
      expect(tools.news_ranker).toBeDefined();
      expect(tools.wikipedia).toBeUndefined();
      expect(tools.calculator).toBeUndefined();
    });

    it('should create no tools when empty config is provided', async () => {
      const config = {};

      const tools = await createTools(config);

      expect(tools).toBeDefined();
      expect(Object.keys(tools)).toHaveLength(0);

      expect(NewsSearchTool).not.toHaveBeenCalled();
      expect(NewsRankerTool).not.toHaveBeenCalled();
      expect(WikipediaTool).not.toHaveBeenCalled();
      expect(CalculatorTool).not.toHaveBeenCalled();
    });

    it('should handle initialization errors gracefully', async () => {
      // Mock a tool that fails to initialize
      NewsSearchTool.mockImplementationOnce(() => ({
        initialize: jest.fn().mockRejectedValue(new Error('Initialization error')),
        name: 'news_search',
        description: 'Search for news articles'
      }));

      const config = {
        news_search: { api_key: 'test_key' },
        news_ranker: { remove_duplicates: true }
      };

      const tools = await createTools(config);

      expect(tools).toBeDefined();
      expect(Object.keys(tools)).toHaveLength(1);
      expect(tools.news_search).toBeUndefined();
      expect(tools.news_ranker).toBeDefined();
    });

    it('should use empty config object if none is provided', async () => {
      const tools = await createTools();
      expect(tools).toBeDefined();
      expect(Object.keys(tools)).toHaveLength(0);
    });
  });

  describe('getAvailableTools', () => {
    it('should return all available tool names', () => {
      const toolNames = getAvailableTools();

      expect(toolNames).toBeDefined();
      expect(toolNames).toContain('news_search');
      expect(toolNames).toContain('news_ranker');
      expect(toolNames).toContain('calculator');
      expect(toolNames).toContain('wikipedia');
      expect(toolNames.length).toBe(4);
    });
  });

  describe('getToolsMetadata', () => {
    it('should return metadata for all tools', () => {
      const metadata = getToolsMetadata();

      expect(metadata).toBeDefined();
      expect(Object.keys(metadata)).toHaveLength(4);

      expect(metadata.calculator).toBeDefined();
      expect(metadata.calculator.name).toBe('calculator');
      expect(metadata.calculator.description).toBe('Perform calculations');
      expect(metadata.calculator.parameters).toBeDefined();

      expect(metadata.wikipedia).toBeDefined();
      expect(metadata.news_search).toBeDefined();
      expect(metadata.news_ranker).toBeDefined();

      // Verify that getMetadata was called for each tool
      const calculatorInstance = CalculatorTool.mock.results[0].value;
      expect(calculatorInstance.getMetadata).toHaveBeenCalled();
    });
  });

  describe('registerTool', () => {
    it('should register a new tool', async () => {
      // Create a mock tool class
      const MockToolClass = jest.fn().mockImplementation(() => ({
        initialize: jest.fn().mockResolvedValue({}),
        name: 'mock_tool',
        description: 'Mock tool for testing',
        getMetadata: jest.fn().mockReturnValue({
          name: 'mock_tool',
          description: 'Mock tool for testing'
        })
      }));

      // Register the new tool
      registerTool('mock_tool', MockToolClass);

      // Verify the tool is available
      const toolNames = getAvailableTools();
      expect(toolNames).toContain('mock_tool');

      // Create an instance of the new tool
      const tool = await createTool('mock_tool', { test: true });

      expect(tool).toBeDefined();
      expect(MockToolClass).toHaveBeenCalledWith({ test: true });
      expect(tool.initialize).toHaveBeenCalled();

      // Get metadata for the new tool
      const metadata = getToolsMetadata();
      expect(metadata.mock_tool).toBeDefined();
    });
  });
});
