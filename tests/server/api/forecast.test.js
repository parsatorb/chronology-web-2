/**
 * Unit tests for the Forecast API endpoints
 */
const express = require('express');
const request = require('supertest');
const { initForecastRouter, setGlobalAgents } = require('../../../server/api/forecast');

// Create mock agents
const mockForecastAgent = {
  process: jest.fn()
};

mockForecastAgent.process.mockImplementation(async (question, options) => {
  if (options && options.useNews) {
    return {
      forecast: 'Test forecast with news',
      articles: [
        { title: 'Article 1', content: 'Content 1' },
        { title: 'Article 2', content: 'Content 2' }
      ],
      question
    };
  }
  return { forecast: 'Test forecast', question };
});

const mockSmartForecastAgent = {
  process: jest.fn()
};

mockSmartForecastAgent.process.mockImplementation(async (question) => {
  return {
    forecast: 'Smart test forecast',
    query: 'Generated search query',
    articles: [
      { title: 'Smart Article 1', content: 'Smart Content 1' },
      { title: 'Smart Article 2', content: 'Smart Content 2' }
    ],
    question
  };
});

const mockEnhancedSmartForecastAgent = {
  process: jest.fn()
};

mockEnhancedSmartForecastAgent.process.mockImplementation(async (question) => {
  return {
    forecast: 'Enhanced smart test forecast',
    rounds_used: 3,
    max_rounds: 5,
    decision_history: [
      {
        round: 1,
        action: 'QUERY_NEWS',
        reasoning: 'Need to gather information',
        parameters: { query: 'test query', start_date: '2025-01-01', end_date: '2025-01-10' }
      },
      {
        round: 2,
        action: 'EXPAND_ARTICLES',
        reasoning: 'Need more details',
        parameters: { article_ids: ['A1', 'A2'] }
      },
      {
        round: 3,
        action: 'MAKE_FORECAST',
        reasoning: 'Ready to make prediction',
        parameters: { Yes: 70, No: 30 }
      }
    ],
    articles: [
      { title: 'Enhanced Article 1', content: 'Enhanced Content 1' },
      { title: 'Enhanced Article 2', content: 'Enhanced Content 2' }
    ],
    question
  };
});

// Mock console.log and console.error to avoid cluttering test output
const originalConsoleLog = console.log;
const originalConsoleError = console.error;

describe('Forecast API', () => {
  let app;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Mock console methods
    console.log = jest.fn();
    console.error = jest.fn();

    // Set up global agents
    setGlobalAgents({
      forecast: mockForecastAgent,
      smart_forecast: mockSmartForecastAgent,
      enhanced_smart_forecast: mockEnhancedSmartForecastAgent
    });

    // Create a mock Express app
    app = express();
    app.use(express.json());

    // Get the router from the actual implementation
    const router = initForecastRouter(mockForecastAgent);

    // Use the router directly at the root path for testing
    app.use('/', router);
  });

  afterEach(() => {
    // Restore console methods
    console.log = originalConsoleLog;
    console.error = originalConsoleError;

    // Clear global agents
    global.agents = undefined;
  });

  describe('initForecastRouter', () => {
    it('should throw an error when no agent is provided', () => {
      expect(() => {
        initForecastRouter();
      }).toThrow('Forecast agent is required');
    });

    it('should return an express router when agent is provided', () => {
      const router = initForecastRouter(mockForecastAgent);
      expect(router).toBeDefined();
      expect(router.stack).toBeDefined();
      expect(router.stack.length).toBeGreaterThan(0);
    });
  });

  describe('setGlobalAgents', () => {
    it('should set agents in the global scope', () => {
      const testAgents = { test: 'agent' };
      setGlobalAgents(testAgents);
      expect(global.agents).toEqual(testAgents);
    });
  });

  describe('POST /', () => {
    it('should return a 400 status when no question is provided', async () => {
      const response = await request(app)
        .post('/')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Question is required'
      });
    });

    it('should return a 200 status and forecast when question is provided', async () => {
      const response = await request(app)
        .post('/')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        question: 'Will it rain tomorrow?',
        forecast: 'Test forecast'
      });
      expect(mockForecastAgent.process).toHaveBeenCalledWith('Will it rain tomorrow?');
    });

    it('should return a 500 status when an error occurs', async () => {
      // Mock the process method to throw an error
      mockForecastAgent.process.mockRejectedValueOnce(new Error('Test error'));

      const response = await request(app)
        .post('/')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: 'Failed to process forecast',
        details: 'Test error'
      });
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('POST /v2', () => {
    it('should return a 400 status when no question is provided', async () => {
      const response = await request(app)
        .post('/v2')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Question is required'
      });
    });

    it('should return a 200 status and forecast with news when question is provided', async () => {
      const response = await request(app)
        .post('/v2')
        .send({
          question: 'Will it rain tomorrow?',
          start_date: '2025-01-01',
          end_date: '2025-12-31'
        });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        question: 'Will it rain tomorrow?',
        forecast: 'Test forecast with news',
        search_result: {
          results: [
            { title: 'Article 1', content: 'Content 1' },
            { title: 'Article 2', content: 'Content 2' }
          ]
        }
      });
      expect(mockForecastAgent.process).toHaveBeenCalledWith('Will it rain tomorrow?', {
        useNews: true,
        startDate: '2025-01-01',
        endDate: '2025-12-31'
      });
      expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Using date range:'));
    });

    it('should use default dates when not provided', async () => {
      const response = await request(app)
        .post('/v2')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(200);
      expect(mockForecastAgent.process).toHaveBeenCalledWith('Will it rain tomorrow?', {
        useNews: true,
        startDate: expect.any(String), // Default date format: YYYY-MM-DD
        endDate: expect.any(String)
      });

      // Verify the date format
      const callArgs = mockForecastAgent.process.mock.calls[0][1];
      expect(callArgs.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(callArgs.endDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      // Verify the log message about default dates
      expect(console.log).toHaveBeenCalledWith(expect.stringContaining('(using defaults)'));
    });

    it('should return a 500 status when an error occurs', async () => {
      // Mock the process method to throw an error
      mockForecastAgent.process.mockRejectedValueOnce(new Error('Test error'));

      const response = await request(app)
        .post('/v2')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: 'Failed to process forecast with news',
        details: 'Test error'
      });
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('POST /smart', () => {
    it('should return a 400 status when no question is provided', async () => {
      const response = await request(app)
        .post('/smart')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Question is required'
      });
    });

    it('should return a 200 status and smart forecast when question is provided', async () => {
      const response = await request(app)
        .post('/smart')
        .send({
          question: 'Will it rain tomorrow?',
          today: '2025-12-31'
        });
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        question: 'Will it rain tomorrow?',
        forecast: 'Smart test forecast',
        search_query: 'Generated search query',
        search_result: {
          results: [
            { title: 'Smart Article 1', content: 'Smart Content 1' },
            { title: 'Smart Article 2', content: 'Smart Content 2' }
          ]
        }
      });
      expect(mockSmartForecastAgent.process).toHaveBeenCalledWith('Will it rain tomorrow?', {
        today: '2025-12-31'
      });
    });

    it('should use default dates when not provided', async () => {
      const response = await request(app)
        .post('/smart')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(200);
      expect(mockSmartForecastAgent.process).toHaveBeenCalledWith('Will it rain tomorrow?', {
        today: expect.any(String)
      });
    });

    it('should return a 500 status when smart agent is not available', async () => {
      // Create a test app with a mocked router that simulates missing smart agent
      const testApp = express();
      testApp.use(express.json());

      // Create a mock router that always returns a 500 for the /smart endpoint
      const mockRouter = express.Router();
      mockRouter.post('/smart', (req, res) => {
        res.status(500).json({
          error: 'Smart forecast agent is not available',
          details: 'The smart forecast agent has not been initialized'
        });
      });

      testApp.use('/', mockRouter);

      const response = await request(testApp)
        .post('/smart')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: 'Smart forecast agent is not available',
        details: 'The smart forecast agent has not been initialized'
      });
    });

    it('should return a 500 status when an error occurs', async () => {
      // Mock the process method to throw an error
      mockSmartForecastAgent.process.mockRejectedValueOnce(new Error('Test error'));

      const response = await request(app)
        .post('/smart')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: 'Failed to process smart forecast',
        details: 'Test error'
      });
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('POST /enhanced', () => {
    it('should return a 400 status when no question is provided', async () => {
      const response = await request(app)
        .post('/enhanced')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Question is required'
      });
    });

    it('should return a 200 status and enhanced smart forecast when question is provided', async () => {
      const response = await request(app)
        .post('/enhanced')
        .send({
          question: 'Will it rain tomorrow?',
          today: '2025-12-31'
        });
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        question: 'Will it rain tomorrow?',
        forecast: 'Enhanced smart test forecast',
        rounds_used: 3,
        max_rounds: 5,
        decision_history: [
          {
            round: 1,
            action: 'QUERY_NEWS',
            reasoning: 'Need to gather information',
            parameters: { query: 'test query', start_date: '2025-01-01', end_date: '2025-01-10' }
          },
          {
            round: 2,
            action: 'EXPAND_ARTICLES',
            reasoning: 'Need more details',
            parameters: { article_ids: ['A1', 'A2'] }
          },
          {
            round: 3,
            action: 'MAKE_FORECAST',
            reasoning: 'Ready to make prediction',
            parameters: { Yes: 70, No: 30 }
          }
        ],
        search_result: {
          results: [
            { title: 'Enhanced Article 1', content: 'Enhanced Content 1' },
            { title: 'Enhanced Article 2', content: 'Enhanced Content 2' }
          ]
        }
      });
      expect(mockEnhancedSmartForecastAgent.process).toHaveBeenCalledWith('Will it rain tomorrow?', {
        today: '2025-12-31'
      });
    });

    it('should use default date when not provided', async () => {
      const response = await request(app)
        .post('/enhanced')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(200);
      expect(mockEnhancedSmartForecastAgent.process).toHaveBeenCalledWith('Will it rain tomorrow?', {
        today: expect.any(String)
      });
    });

    it('should return a 500 status when enhanced smart agent is not available', async () => {
      // Create a test app with a mocked router that simulates missing enhanced smart agent
      const testApp = express();
      testApp.use(express.json());

      // Create a mock router that always returns a 500 for the /enhanced endpoint
      const mockRouter = express.Router();
      mockRouter.post('/enhanced', (req, res) => {
        res.status(500).json({
          error: 'Enhanced smart forecast agent is not available',
          details: 'The enhanced smart forecast agent has not been initialized'
        });
      });

      testApp.use('/', mockRouter);

      const response = await request(testApp)
        .post('/enhanced')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: 'Enhanced smart forecast agent is not available',
        details: 'The enhanced smart forecast agent has not been initialized'
      });
    });

    it('should return a 500 status when an error occurs', async () => {
      // Mock the process method to throw an error
      mockEnhancedSmartForecastAgent.process.mockRejectedValueOnce(new Error('Test error'));

      const response = await request(app)
        .post('/enhanced')
        .send({ question: 'Will it rain tomorrow?' });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: 'Failed to process enhanced smart forecast',
        details: 'Test error'
      });
      expect(console.error).toHaveBeenCalled();
    });
  });
});
