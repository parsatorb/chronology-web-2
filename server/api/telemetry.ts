import express, { Request, Response, Router } from 'express';
import { TelemetryService } from '../services/telemetry/TelemetryService';
import { LogEntry, StateSnapshot, TaskState } from '../services/telemetry/types'; // Assuming TData, TCategory are generic for now
import { RequestHandler } from 'express';

// Define a more specific type for the TelemetryService instance if possible,
// or use `any` if the TData, TCategory, TState are truly variable at this level.
// For this example, we'll use `any` for TData and TCategory, and a generic TaskState.
// The actual types would depend on how TelemetryService is used across the application.
type AppTelemetryService = TelemetryService<any, any, TaskState>;

const router: Router = express.Router();

// Initialize TelemetryService.
// The persistence directory should ideally come from a configuration file or environment variable.
// For now, hardcoding as per the plan.
const telemetryServiceInstance: AppTelemetryService = new TelemetryService('./telemetry_logs/tests');

/**
 * @route GET /api/telemetry/:taskId
 * @description Fetches all log entries and state snapshots for a given task ID.
 * @access Public
 */
router.get('/:taskId', (async (req: Request, res: Response) => {
  const { taskId } = req.params;

  if (!taskId) {
    return res.status(400).json({ message: 'Task ID is required.' });
  }

  try {
    const logs: ReadonlyArray<Readonly<LogEntry<any, any>>> | undefined =
      await telemetryServiceInstance.getTaskLogs(taskId);

    const stateSnapshots: ReadonlyArray<Readonly<StateSnapshot<TaskState>>> | undefined =
      await telemetryServiceInstance.getTaskStateSnapshots(taskId);

    if (logs === undefined && stateSnapshots === undefined) {
      // This might indicate an error in one of the service methods, or if both return undefined for other reasons.
      // If getTaskLogs/getTaskStateSnapshots return [] for "not found", this condition needs adjustment.
      // Based on current implementation, [] is for "found but empty", undefined for "error during fetch".
      return res.status(404).json({ message: `Telemetry data not found for Task ID: ${taskId}, or an error occurred.` });
    }
    
    // If logs or stateSnapshots are undefined due to an error, they will be returned as such.
    // The client can then decide how to handle this (e.g. show partial data or an error).
    // Or, we can be stricter:
    // if (logs === undefined || stateSnapshots === undefined) {
    //   return res.status(500).json({ message: `Error fetching telemetry data for Task ID: ${taskId}.` });
    // }

    res.json({
      logs: logs || [], // Default to empty array if undefined (e.g. task exists but no logs)
      stateSnapshots: stateSnapshots || [], // Default to empty array
    });
  } catch (error) {
    console.error(`[API Telemetry] Error fetching data for taskId ${taskId}:`, error);
    res.status(500).json({ message: 'Internal server error while fetching telemetry data.' });
  }
}) as RequestHandler);

export default router;
