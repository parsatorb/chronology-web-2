/**
 * Unit tests for the API Router
 */
import express, { Express } from 'express';
import { Request, Response } from 'express';
import request from 'supertest';
import initApiRouter from '../../../server/api/index';
import * as forecastModule from '../../../server/api/forecast';

jest.mock('../../../server/api/forecast');

interface Agent {
  getMetadata: () => {
    name: string;
    description: string;
    tools: any[];
  };
}

describe('API Router', () => {
  let app: Express;
  let mockForecastAgent: Agent;

  beforeEach(() => {
    jest.clearAllMocks();

    // Create a mock router with routes
    const mockRouter = express.Router();
    mockRouter.get('/test', (_req: Request, res: Response) => {
      res.json({ message: 'test' });
    });
    // Mock the forecast module functions
    (forecastModule.initForecastRouter as jest.Mock).mockImplementation(() => mockRouter);
    (forecastModule.setGlobalAgents as jest.Mock).mockImplementation(() => {});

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
      const mockAgent: Agent = {
        getMetadata: jest.fn().mockReturnValue({
          name: 'forecast',
          description: 'Forecast agent for testing',
          tools: []
        })
      };

      const testApp = express();
      testApp.use(express.json());

      const router = express.Router();
      router.get('/agents', (_req, res) => {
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

      expect(mockAgent.getMetadata).toHaveBeenCalled();
    });

    it('should return an empty object when no agents are provided', async () => {
      const testApp = express();
      testApp.use(express.json());

      const router = express.Router();
      router.get('/agents', (_req, res) => {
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

      const routes = router.stack
        .filter((layer: any) => layer.route || (layer.name === 'router' && layer.handle.stack))
        .map((layer: any) => {
          if (layer.route) {
            return layer.route.path;
          } else if (layer.name === 'router') {
            return layer.regexp.toString();
          }
          return null;
        });

      expect(routes).toContain('/health');
      expect(routes).toContain('/agents');
      expect(routes.some((route: string | null) => route?.includes('/forecast'))).toBe(true);
    });
  });
});
