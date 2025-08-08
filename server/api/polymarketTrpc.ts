import { z } from 'zod';
import { protectedProcedure, router } from '@server/trpc/core';
import PolymarketEventSearchTool from '@server/tools/polymarket/Events';
import { PolymarketEventSearchParams } from '@server/shared/types/PolymarketEventSearch.types';

const polymarketTool = new PolymarketEventSearchTool();

export const polymarketRouter = router({
  newest: protectedProcedure
    .input(
      z.object({
        cursor: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
        active: z.boolean().optional(),
        closed: z.boolean().optional(),
        archived: z.boolean().optional(),
        volume_min: z.number().optional(),
        liquidity_min: z.number().optional(),
        tag: z.string().optional(),
        tag_slug: z.string().optional(),
        start_date_min: z.string().optional(),
        start_date_max: z.string().optional(),
        end_date_min: z.string().optional(),
        end_date_max: z.string().optional(),
      }),
    )
    .query(async ({ input }) => {
      const { cursor, limit, ...filters } = input;
      const offset = (cursor - 1) * limit;

      const searchParams: PolymarketEventSearchParams = {
        limit,
        offset,
        order: 'createdAt',
        ascending: false,
        ...filters,
      };

      const result = await polymarketTool.execute(searchParams);
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch newest events');
      }
      return result.data;
    }),

  trending: protectedProcedure
    .input(
      z.object({
        cursor: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
        volume_min: z.number().min(0).default(1000),
        tag_slug: z.string().optional(),
      }),
    )
    .query(async ({ input }) => {
      const { cursor, limit, volume_min, tag_slug } = input;
      const offset = (cursor - 1) * limit;

      const result = await polymarketTool.searchActiveEvents(volume_min, {
        limit,
        offset,
        order: 'volume',
        ascending: false,
        ...(tag_slug && { tag_slug }),
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch trending events');
      }

      return result.data;
    }),

  byDate: protectedProcedure
    .input(
      z.object({
        start_date: z.string(),
        end_date: z.string(),
        cursor: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
        active: z.boolean().optional(),
        category: z.string().optional(),
      }),
    )
    .query(async ({ input }) => {
      const { start_date, end_date, cursor, limit, ...filters } = input;
      const offset = (cursor - 1) * limit;

      const result = await polymarketTool.searchByDateRange(start_date, end_date, {
        limit,
        offset,
        order: 'startDate',
        ascending: true,
        ...filters,
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch events by date range');
      }
      return result.data;
    }),

  getByIdentifier: protectedProcedure
    .input(z.object({ identifier: z.string() }))
    .query(async ({ input }) => {
      const { identifier } = input;
      const isNumeric = /^\d+$/.test(identifier);
      const searchParams: PolymarketEventSearchParams = isNumeric
        ? { id: parseInt(identifier, 10) }
        : { slug: identifier };

      const result = await polymarketTool.execute(searchParams);

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch event');
      }
      if (result.data.length === 0) {
        return { found: false, data: null };
      }
      return { found: true, data: result.data[0] };
    }),
});
