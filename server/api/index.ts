/**
 * API Router
 * Combines all API endpoints
 */
import express, { Request, Response, Router } from 'express';
import { initForecastRouter, setGlobalAgents } from './forecast';
import initPolymarketRouter from './polymarket';
import telemetryRouter from './telemetry'; // Import the new telemetry router

/**
 * Initialize the API router with the given agents
 * @param agents - Map of agent types to agent instances
 * @returns The initialized router
 */
function initApiRouter(agents: any = {}): Router {
  const router = express.Router();

  // Store agents globally for cross-router access
  setGlobalAgents(agents);

  // Add forecast endpoints
  if (agents.forecast) {
    router.use('/forecast', initForecastRouter(agents.forecast) as Router);
  }

  // Add a health check endpoint
  router.get('/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      agents: Object.keys(agents),
      timestamp: new Date().toISOString()
    });
  });

  // Add an endpoint to list available agents
  router.get('/agents', (req: Request, res: Response) => {
    const agentInfo: Record<string, any> = {};

    for (const [agentType, agent] of Object.entries(agents)) {
      //@ts-ignore TODO: Need to convert agent to typescript 
      agentInfo[agentType] = agent.getMetadata();
    }

    res.json({
      agents: agentInfo
    });
  });

  // Add polymarket routes
  router.use('/polymarket', initPolymarketRouter());

  // Add telemetry routes
  router.use('/telemetry', telemetryRouter);

  return router;
}

export default initApiRouter;
