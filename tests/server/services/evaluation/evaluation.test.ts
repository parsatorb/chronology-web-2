import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { runEvaluationService } from '@server/services/evaluation';
import { evaluateTask } from '@server/services/evaluation/evaluate';
import { forecastCrud } from '@server/services/crud';
import { Context } from '@server/trpc/core';

// Mock dependencies
jest.mock('@server/services/evaluation/evaluate');
jest.mock('@server/services/crud');

describe('Evaluation Service', () => {
  let mockPrisma: any;
  let mockContext: Context;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Create a mock Prisma client with the methods we need
    mockPrisma = {
      task: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      forecast: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
      },
      eval: {
        findMany: jest.fn(),
      },
      $disconnect: jest.fn(),
    };
    
    // Create mock context
    mockContext = {
      prisma: mockPrisma,
      // Add any other context properties your app uses
    } as unknown as Context;
  });

  describe('Forecast Generation', () => {
    it('should generate forecasts for tasks that need them based on fidelity', async () => {
      const now = new Date();
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
      
      const mockTask = {
        id: 'task-1',
        name: 'Test Task',
        active: true,
        fidelity: 60, // 60 minutes
        historicalMarketTokenId: 'token-1',
        forecasts: [
          { id: 'forecast-1', timestamp: twoHoursAgo, prediction: 0.5 }
        ]
      };

      mockPrisma.task.findMany.mockResolvedValue([mockTask]);
      mockPrisma.forecast.findFirst.mockResolvedValue(mockTask.forecasts[0]);
      // @ts-ignore
      const mockForecastCreate = jest.fn().mockResolvedValue({ id: 'new-forecast' });
      (forecastCrud as jest.Mock).mockReturnValue({ create: mockForecastCreate });

      await runEvaluationService(mockContext);

      // Should create 2 forecasts (2 hours / 60 minutes = 2)
      expect(mockForecastCreate).toHaveBeenCalledTimes(2);
    });

    it('should not generate forecasts for tasks without fidelity', async () => {
      const mockTask = {
        id: 'task-1',
        name: 'Test Task',
        active: true,
        fidelity: null,
        historicalMarketTokenId: 'token-1',
      };

      mockPrisma.task.findMany.mockResolvedValue([mockTask]);
      
      const mockForecastCreate = jest.fn();
      (forecastCrud as jest.Mock).mockReturnValue({ create: mockForecastCreate });

      await runEvaluationService(mockContext);

      expect(mockForecastCreate).not.toHaveBeenCalled();
    });

    it('should not generate forecasts for inactive tasks', async () => {
      const mockTask = {
        id: 'task-1',
        name: 'Test Task',
        active: false,
        fidelity: 60,
        historicalMarketTokenId: 'token-1',
      };

      mockPrisma.task.findMany.mockResolvedValue([mockTask]);
      
      const mockForecastCreate = jest.fn();
      (forecastCrud as jest.Mock).mockReturnValue({ create: mockForecastCreate });

      await runEvaluationService(mockContext);

      expect(mockForecastCreate).not.toHaveBeenCalled();
    });

    it('should skip tasks without historical market token', async () => {
      const mockTask = {
        id: 'task-1',
        name: 'Test Task',
        active: true,
        fidelity: 60,
        historicalMarketTokenId: null,
      };

      mockPrisma.task.findMany.mockResolvedValue([mockTask]);
      
      await runEvaluationService(mockContext);

      expect(evaluateTask).not.toHaveBeenCalled();
    });

    it('should continue with other tasks if evaluation fails', async () => {
      const mockTasks = [
        {
          id: 'task-1',
          name: 'Test Task 1',
          active: true,
          fidelity: null,
          historicalMarketTokenId: 'token-1',
        },
        {
          id: 'task-2',
          name: 'Test Task 2',
          active: true,
          fidelity: null,
          historicalMarketTokenId: 'token-2',
        }
      ];

      mockPrisma.task.findMany.mockResolvedValue(mockTasks);
      mockPrisma.forecast.findMany.mockResolvedValue([
        { id: 'f1', taskId: 'task-1', timestamp: new Date(), prediction: 0.5 },
        { id: 'f2', taskId: 'task-2', timestamp: new Date(), prediction: 0.6 },
      ]);
      mockPrisma.eval.findMany.mockResolvedValue([]);
      
      (evaluateTask as jest.Mock)
        // @ts-ignore
        .mockRejectedValueOnce(new Error('Evaluation failed'))
        // @ts-ignore
        .mockResolvedValueOnce([{ id: 'new-eval' }]);

      await runEvaluationService(mockContext);

      expect(evaluateTask).toHaveBeenCalledTimes(2);
    });
  });

  describe('Integration', () => {
    it('should handle both forecast generation and evaluation creation in one run', async () => {
      const now = new Date();
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
      
      const mockTask = {
        id: 'task-1',
        name: 'Test Task',
        active: true,
        fidelity: 60,
        historicalMarketTokenId: 'token-1',
      };

      mockPrisma.task.findMany.mockResolvedValue([mockTask]);
      mockPrisma.forecast.findFirst.mockResolvedValue({ 
        id: 'old-forecast', 
        timestamp: twoHoursAgo, 
        prediction: 0.5 
      });
      mockPrisma.forecast.findMany.mockResolvedValue([
        { id: 'old-forecast', taskId: 'task-1', timestamp: twoHoursAgo, prediction: 0.5 },
      ]);
      mockPrisma.eval.findMany.mockResolvedValue([]);
      // @ts-ignore
      const mockForecastCreate = jest.fn().mockResolvedValue({ id: 'new-forecast' });
      (forecastCrud as jest.Mock).mockReturnValue({ create: mockForecastCreate });
      // @ts-ignore
      (evaluateTask as jest.Mock).mockResolvedValue([{ id: 'new-eval' }]);

      await runEvaluationService(mockContext);

      // Should create 2 forecasts
      expect(mockForecastCreate).toHaveBeenCalledTimes(2);
      // Should create evaluation
      expect(evaluateTask).toHaveBeenCalled();
    });
  });
});