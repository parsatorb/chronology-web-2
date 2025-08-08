import { describe, it, expect } from '@jest/globals';
import { groupForecastsByDay, startOfDay, endOfDay } from '@server/services/evaluation';

describe('Helper Functions', () => {
  describe('groupForecastsByDay', () => {
    it('should group forecasts by day correctly', () => {
      const forecasts = [
        {
          id: 'f1',
          taskId: 'task-1',
          timestamp: new Date('2024-01-01T10:00:00Z'),
          prediction: 0.5,
          series: 0,
          error: null,
          details: null,
          reasoningTrace: null,
          historicalPriceId: null,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 'f2',
          taskId: 'task-1',
          timestamp: new Date('2024-01-01T15:00:00Z'),
          prediction: 0.6,
          series: 0,
          error: null,
          details: null,
          reasoningTrace: null,
          historicalPriceId: null,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 'f3',
          taskId: 'task-1',
          timestamp: new Date('2024-01-02T08:00:00Z'),
          prediction: 0.7,
          series: 0,
          error: null,
          details: null,
          reasoningTrace: null,
          historicalPriceId: null,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const grouped = groupForecastsByDay(forecasts);

      expect(grouped.size).toBe(2);
      expect(grouped.get('2024-01-01')).toHaveLength(2);
      expect(grouped.get('2024-01-02')).toHaveLength(1);
    });

    it('should handle empty array', () => {
      const grouped = groupForecastsByDay([]);
      expect(grouped.size).toBe(0);
    });

    it('should handle single forecast', () => {
      const forecast = {
        id: 'f1',
        taskId: 'task-1',
        timestamp: new Date('2024-01-01T10:00:00Z'),
        prediction: 0.5,
        series: 0,
        error: null,
        details: null,
        reasoningTrace: null,
        historicalPriceId: null,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const grouped = groupForecastsByDay([forecast]);
      expect(grouped.size).toBe(1);
      expect(grouped.get('2024-01-01')).toHaveLength(1);
    });
  });

  describe('startOfDay', () => {
    it('should return start of day in UTC', () => {
      const date = new Date('2024-01-15T14:30:45.123Z');
      const start = startOfDay(date);
      
      expect(start.toISOString()).toBe('2024-01-15T00:00:00.000Z');
    });

    it('should handle already start of day', () => {
      const date = new Date('2024-01-15T00:00:00.000Z');
      const start = startOfDay(date);
      
      expect(start.toISOString()).toBe('2024-01-15T00:00:00.000Z');
    });

    it('should handle different timezones correctly', () => {
      const date = new Date('2024-01-15T23:59:59.999Z');
      const start = startOfDay(date);
      
      // Should still be the same day's start
      expect(start.toISOString()).toBe('2024-01-15T00:00:00.000Z');
    });
  });

  describe('endOfDay', () => {
    it('should return end of day in UTC', () => {
      const date = new Date('2024-01-15T14:30:45.123Z');
      const end = endOfDay(date);
      
      expect(end.toISOString()).toBe('2024-01-15T23:59:59.999Z');
    });

    it('should handle already end of day', () => {
      const date = new Date('2024-01-15T23:59:59.999Z');
      const end = endOfDay(date);
      
      expect(end.toISOString()).toBe('2024-01-15T23:59:59.999Z');
    });

    it('should handle start of day correctly', () => {
      const date = new Date('2024-01-15T00:00:00.000Z');
      const end = endOfDay(date);
      
      expect(end.toISOString()).toBe('2024-01-15T23:59:59.999Z');
    });
  });

  describe('Date range consistency', () => {
    it('should create non-overlapping day ranges', () => {
      const day1 = new Date('2024-01-15T12:00:00Z');
      const day2 = new Date('2024-01-16T12:00:00Z');
      
      const end1 = endOfDay(day1);
      const start2 = startOfDay(day2);
      
      // End of day 1 should be before start of day 2
      expect(end1.getTime()).toBeLessThan(start2.getTime());
      // They should be exactly 1ms apart
      expect(start2.getTime() - end1.getTime()).toBe(1);
    });
  });
});