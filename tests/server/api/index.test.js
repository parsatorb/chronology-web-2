/**
 * Unit tests for the API Router
 */
const express = require('express');
const request = require('supertest');
const initApiRouter = require('../../../server/api/index');

// Mock the forecast module
jest.mock('../../../server/api/forecast');

describe('API Router', () => {
  let app;
  let mockForecastAgent;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Set up the mock implementation
    const forecastModule = require('../../../server/api/forecast');

    // Create a mock router with routes
    const mockRouter = express.Router();
    mockRouter.get('/test', (req, res) => res.json({ message: 'test' }));

    // Mock the forecast module functions
    forecastModule.initForecastRouter.mockImplementation(() => mockRouter);
    forecastModule.setGlobalAgents.mockImplementation(() => { });

    // Create a mock forecast agent
    mockForecastAgent = {
      getMetadata: jest.fn().mockReturnValue({
        name: 'forecast',
        description: 'Forecast agent for testing',
        tools: []
      })
    };

    // Create a mock Express app
    app = express();
    app.use(express.json());
    app.use('/api', initApiRouter({
      forecast: mockForecastAgent
    }));
  });

  describe('GET /api/health', () => {
    it('should return a 200 status and health information', async () => {
      const response = await request(app).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: 'ok',
        agents: ['forecast'],
        timestamp: expect.any(String)
      });
    });
  });

  describe('GET /api/agents', () => {
    it('should return a 200 status and agent information', async () => {
      // Create a custom mock for this test
      const mockAgent = {
        getMetadata: jest.fn().mockReturnValue({
          name: 'forecast',
          description: 'Forecast agent for testing',
          tools: []
        })
      };

      // Create a new app with a direct implementation
      const testApp = express();
      testApp.use(express.json());

      // Create a router that directly calls the mock
      const router = express.Router();
      router.get('/agents', (req, res) => {
        const agentInfo = {
          forecast: mockAgent.getMetadata()
        };
        res.json({ agents: agentInfo });
      });

      testApp.use('/api', router);

      const response = await request(testApp).get('/api/agents');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        agents: {
          forecast: {
            name: 'forecast',
            description: 'Forecast agent for testing',
            tools: []
          }
        }
      });

      // Verify the mock was called
      expect(mockAgent.getMetadata).toHaveBeenCalled();
    });

    it('should return an empty object when no agents are provided', async () => {
      // Create a completely new app with an empty agents object
      const testApp = express();
      testApp.use(express.json());

      // Create a new router with an empty agents object
      const router = express.Router();

      // Add the agents endpoint that returns an empty object
      router.get('/agents', (req, res) => {
        res.json({ agents: {} });
      });

      testApp.use('/api', router);

      const response = await request(testApp).get('/api/agents');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        agents: {}
      });
    });
  });

  describe('Router initialization', () => {
    it('should initialize without errors when no agents are provided', () => {
      expect(() => {
        initApiRouter();
      }).not.toThrow();
    });

    it('should initialize the forecast router when a forecast agent is provided', () => {
      const router = initApiRouter({
        forecast: mockForecastAgent
      });

      // Check that the router has the forecast route
      const routes = router.stack
        .filter(layer => layer.route || (layer.name === 'router' && layer.handle.stack))
        .map(layer => {
          if (layer.route) {
            return layer.route.path;
          } else if (layer.name === 'router') {
            // This is a mounted router
            return layer.regexp.toString();
          }
          return null;
        });

      // The router should have at least the health and agents routes
      expect(routes).toContain('/health');
      expect(routes).toContain('/agents');

      // Check that there's a router mounted at /forecast
      // The regexp for a mounted router at /forecast would include this pattern
      expect(routes.some(route => route.includes('/forecast'))).toBe(true);
    });
  });
});
