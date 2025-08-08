/**
 * Polymarket Events API endpoints
 */
import express from 'express';
import type { Request, Response, Router, RequestHandler } from 'express';
import PolymarketEventSearchTool from '@server/tools/polymarket/Events';
import { PolymarketEventSearchParams } from '@server/shared/types/PolymarketEventSearch.types';

/**
 * Initialize the events router with the Polymarket tool
 * @param tool - The Polymarket event search tool instance
 * @returns The initialized router
 */
function initPolymarketRouter(): Router {
  const router = express.Router();
  
  // Create a default tool instance if none provided
  const polymarketTool = new PolymarketEventSearchTool();

  /**
   * Get newest events with pagination
   * GET /api/events/newest
   */
  router.get('/newest', (async (req: Request, res: Response) => {
    try {
      const {
        page = '1',
        limit = '20',
        active,
        closed,
        archived,
        volume_min,
        liquidity_min,
        tag,
        tag_slug,
        start_date_min,
        start_date_max,
        end_date_min,
        end_date_max
      } = req.query;

      // Parse and validate pagination parameters
      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limitNum = Math.max(1, parseInt(limit as string, 10) || 20);
      const offset = (pageNum - 1) * limitNum;

      // Build search parameters
      const searchParams: PolymarketEventSearchParams = {
        limit: limitNum,
        offset: offset,
        order: 'createdAt', // Sort by newest
        ascending: false // Descending order for newest first
      };

      // Add optional filters
      if (active !== undefined) searchParams.active = active === 'true';
      if (closed !== undefined) searchParams.closed = closed === 'true';
      if (archived !== undefined) searchParams.archived = archived === 'true';
      if (volume_min) searchParams.volume_min = parseFloat(volume_min as string);
      if (liquidity_min) searchParams.liquidity_min = parseFloat(liquidity_min as string);
      if (tag) searchParams.tag = tag as string;
      if (tag_slug) searchParams.tag_slug = tag_slug as string;
      if (start_date_min) searchParams.start_date_min = start_date_min as string;
      if (start_date_max) searchParams.start_date_max = start_date_max as string;
      if (end_date_min) searchParams.end_date_min = end_date_min as string;
      if (end_date_max) searchParams.end_date_max = end_date_max as string;

      // Execute the search
      const result = await polymarketTool.execute(searchParams);

      if (!result.success) {
        return res.status(500).json({
          error: 'Failed to fetch events',
          details: result.error
        });
      }

      res.json(result.data);
    } catch (error) {
      console.error('Error fetching newest events:', error);
      res.status(500).json({
        error: 'Failed to fetch newest events',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }) as RequestHandler);

  /**
   * Get active events with high volume
   * GET /api/events/trending
   */
  router.get('/trending', (async (req: Request, res: Response) => {
    try {
      const {
        page = '1',
        limit = '20',
        volume_min = '1000',
        tag_slug
      } = req.query;

      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
      const offset = (pageNum - 1) * limitNum;

      const result = await polymarketTool.searchActiveEvents(parseFloat(volume_min as string), {
        limit: limitNum as number,
        offset: offset as number,
        order: 'volume',
        ascending: false,
        ...(tag_slug && { tag_slug: tag_slug as string })
      });

      if (!result.success) {
        return res.status(500).json({
          error: 'Failed to fetch trending events',
          details: result.error
        });
      }

      res.json(result.data);
    } catch (error) {
      console.error('Error fetching trending events:', error);
      res.status(500).json({
        error: 'Failed to fetch trending events',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }) as RequestHandler);

  /**
   * Get events by date range
   * GET /api/events/by-date
   */
  router.get('/by-date', (async (req: Request, res: Response) => {
    try {
      const {
        start_date,
        end_date,
        page = '1',
        limit = '20',
        active,
        category
      } = req.query;

      if (!start_date || !end_date) {
        return res.status(400).json({
          error: 'Both start_date and end_date are required',
          details: 'Please provide dates in ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)'
        });
      }

      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
      const offset = (pageNum - 1) * limitNum;

      const result = await polymarketTool.searchByDateRange(start_date as string, end_date as string, {
        limit: limitNum,
        offset: offset,
        order: 'startDate',
        ascending: true,
        ...(active !== undefined && { active: active === 'true' }),
        ...(category && { category })
      });

      if (!result.success) {
        return res.status(500).json({
          error: 'Failed to fetch events by date range',
          details: result.error
        });
      }

      res.json(result.data);
    } catch (error) {
      console.error('Error fetching events by date range:', error);
      res.status(500).json({
        error: 'Failed to fetch events by date range',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }) as RequestHandler);

  /**
   * Get event by ID or slug
   * GET /api/events/:identifier
   */
  router.get('/:identifier', (async (req: Request, res: Response) => {
    try {
      const { identifier } = req.params;
      
      // Determine if identifier is numeric (ID) or string (slug)
      const isNumeric = /^\d+$/.test(identifier);
      
      const searchParams: PolymarketEventSearchParams = isNumeric 
        ? { id: parseInt(identifier, 10) }
        : { slug: identifier };

      const result = await polymarketTool.execute(searchParams);

      if (!result.success) {
        return res.status(500).json({
          error: 'Failed to fetch event',
          details: result.error
        });
      }

      if (result.data.length === 0) {
        return res.status(404).json({
          error: 'Event not found',
          details: `No event found with ${isNumeric ? 'ID' : 'slug'}: ${identifier}`
        });
      }

      res.json({
        data: result.data[0],
        found: true
      });
    } catch (error) {
      console.error('Error fetching event by identifier:', error);
      res.status(500).json({
        error: 'Failed to fetch event',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }) as RequestHandler);

  return router;
}

export default initPolymarketRouter;