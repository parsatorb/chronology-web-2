import {
  LogEntry,
  TaskLog,
  LogCategory as DefaultLogCategory,
  TaskState as DefaultTaskState,
  LogHandler,
  StateSnapshot, // Added StateSnapshot
  TaskState,
} from './types';
import * as fs from 'fs/promises';
import * as path from 'path';

/**
 * A service for logging telemetry data, organized by tasks, with support for
 * custom categories, generic data types, and stateful processing via handlers.
 *
 * @template TData The type of the data payload in log entries.
 * @template TCategory The type used for categorizing logs (e.g., an enum or string). Defaults to DefaultLogCategory.
 * @template TState The shape of the state object associated with each task. Defaults to DefaultTaskState.
 */
export class TelemetryService<
  TData,
  TCategory = DefaultLogCategory,
  TState extends TaskState = DefaultTaskState
> {
  private tasks: Map<string, TaskLog<TData, TCategory, TState>>;
  private handlers: Map<TCategory | '*', LogHandler<TData, TCategory, TState>[]>;
  private defaultInitialStateFactory: () => TState;
  private persistenceDir?: string;
  private isPersistenceEnabled: boolean;

  /**
   * Creates an instance of TelemetryService.
   * @param persistenceDir Optional. The directory path where task logs will be persisted.
   *                       If provided, persistence features are enabled.
   * @param initialStateFactory An optional function that returns the initial state for new tasks.
   *                            If not provided, tasks will start with an empty object as their state.
   */
  constructor(
    persistenceDir?: string,
    initialStateFactory?: () => TState,
  ) {
    this.tasks = new Map<string, TaskLog<TData, TCategory, TState>>();
    this.handlers = new Map<TCategory | '*', LogHandler<TData, TCategory, TState>[]>();
    this.defaultInitialStateFactory = initialStateFactory || (() => ({}) as TState);
    this.persistenceDir = persistenceDir;
    this.isPersistenceEnabled = typeof persistenceDir === 'string';

    if (this.isPersistenceEnabled && this.persistenceDir) {
      // Ensure the persistence directory exists
      fs.mkdir(this.persistenceDir, { recursive: true }).catch(err => {
        console.error(`[TelemetryService] Failed to create persistence directory ${this.persistenceDir}:`, err);
        // Potentially disable persistence if directory creation fails critically
        // For now, we'll let operations fail later if the dir is unusable.
      });
    }
  }

  // Ensures a task is in memory, loading from disk if necessary.
  // Returns the TaskLog object from memory.
  private async _ensureTaskLoaded(taskId: string): Promise<TaskLog<TData, TCategory, TState>> {
    if (this.tasks.has(taskId)) {
      return this.tasks.get(taskId)!;
    }
    return this._loadTask(taskId);
  }

  // Loads a task from disk: entries from .log.jsonl, state from .state_snapshots.jsonl.
  // Initializes a new TaskLog if files don't exist.
  // Sets the loaded/initialized task in memory and returns it.
  private async _loadTask(taskId: string): Promise<TaskLog<TData, TCategory, TState>> {
    const entries: LogEntry<TData, TCategory>[] = [];
    let currentState: TState = this.defaultInitialStateFactory();

    if (this.isPersistenceEnabled && this.persistenceDir) {
      const logFilePath = path.join(this.persistenceDir, `${taskId}.log.jsonl`);
      const stateSnapshotsFilePath = path.join(this.persistenceDir, `${taskId}.state_snapshots.jsonl`);

      // Load log entries
      try {
        const logFileContent = await fs.readFile(logFilePath, 'utf-8');
        const logLines = logFileContent.split('\n').filter(line => line.trim() !== '');
        for (const line of logLines) {
          try {
            entries.push(JSON.parse(line) as LogEntry<TData, TCategory>);
          } catch (parseError) {
            console.error(`[TelemetryService] Error parsing log entry for ${taskId} from ${logFilePath}:`, parseError, `Line: "${line}"`);
          }
        }
        entries.sort((a, b) => a.timestamp - b.timestamp); // Ensure sorted
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          console.error(`[TelemetryService] Error reading log file ${logFilePath} for ${taskId}:`, error);
        }
      }

      // Load state snapshots and determine the latest state
      try {
        const stateFileContent = await fs.readFile(stateSnapshotsFilePath, 'utf-8');
        const stateLines = stateFileContent.split('\n').filter(line => line.trim() !== '');
        let latestSnapshot: StateSnapshot<TState> | null = null;
        for (const line of stateLines) {
          try {
            const snapshot = JSON.parse(line) as StateSnapshot<TState>;
            if (!latestSnapshot || snapshot.timestamp > latestSnapshot.timestamp) {
              latestSnapshot = snapshot;
            }
          } catch (parseError) {
            console.error(`[TelemetryService] Error parsing state snapshot for ${taskId} from ${stateSnapshotsFilePath}:`, parseError, `Line: "${line}"`);
          }
        }
        if (latestSnapshot) {
          currentState = latestSnapshot.state;
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          console.error(`[TelemetryService] Error reading state snapshots file ${stateSnapshotsFilePath} for ${taskId}:`, error);
        }
      }
    }

    const taskLog: TaskLog<TData, TCategory, TState> = { entries, state: currentState };
    this.tasks.set(taskId, taskLog);
    return taskLog;
  }

  // Appends a single log entry to the task's .log.jsonl file.
  private async _saveLogEntry(taskId: string, entry: LogEntry<TData, TCategory>): Promise<void> {
    if (!this.isPersistenceEnabled || !this.persistenceDir) return;
    const logFilePath = path.join(this.persistenceDir, `${taskId}.log.jsonl`);
    const line = JSON.stringify(entry) + '\n';
    try {
      await fs.appendFile(logFilePath, line, 'utf-8');
    } catch (error) {
      console.error(`[TelemetryService] Error appending to ${logFilePath} for ${taskId}:`, error);
    }
  }

  // Appends a state snapshot to the task's .state_snapshots.jsonl file.
  private async _saveStateSnapshot(taskId: string, timestamp: number, state: TState): Promise<void> {
    if (!this.isPersistenceEnabled || !this.persistenceDir) return;
    const stateSnapshotsFilePath = path.join(this.persistenceDir, `${taskId}.state_snapshots.jsonl`);
    const snapshot: StateSnapshot<TState> = { timestamp, state };
    const line = JSON.stringify(snapshot) + '\n';
    try {
      await fs.appendFile(stateSnapshotsFilePath, line, 'utf-8');
    } catch (error) {
      console.error(`[TelemetryService] Error appending to ${stateSnapshotsFilePath} for ${taskId}:`, error);
    }
  }

  /**
   * Registers a handler function that will be executed when a log entry is made.
   * Handlers can be registered for a specific category or for all categories (using '*').
   *
   * @param category The category to trigger this handler, or '*' for all categories.
   * @param handler The function to execute. It receives the current task state, the new log entry,
   *                and the task ID, and should return the updated task state.
   */
  public registerHandler(
    category: TCategory | '*',
    handler: LogHandler<TData, TCategory, TState>
  ): void {
    if (!this.handlers.has(category)) {
      this.handlers.set(category, []);
    }
    this.handlers.get(category)!.push(handler);
  }

  /**
   * Logs data for a specific task with a given category.
   * The log entry will be timestamped and inserted into the task's log list,
   * maintaining chronological order. Registered handlers will be executed.
   * If persistence is enabled, the task data will be saved to disk.
   *
   * @param taskId The unique identifier for the task.
   * @param data The data payload to log.
   * @param category The category of this log entry.
   */
  public async log(taskId: string, data: TData, category: TCategory): Promise<void> {
    await this._ensureTaskLoaded(taskId);

    if (!this.tasks.has(taskId)) {
      this.tasks.set(taskId, {
        entries: [],
        state: this.defaultInitialStateFactory(),
      });
    }

    const taskLog = this.tasks.get(taskId)!;
    const timestamp = Date.now();
    const newEntry: LogEntry<TData, TCategory> = { timestamp, data, category };

    taskLog.entries.push(newEntry);
    taskLog.entries.sort((a, b) => a.timestamp - b.timestamp);

    // Apply handlers
    let currentState = taskLog.state;
    const readOnlyEntry = Object.freeze({...newEntry}); // Provide a read-only view to handlers

    // Apply category-specific handlers
    const categoryHandlers = this.handlers.get(category);
    if (categoryHandlers) {
      for (const handler of categoryHandlers) {
        currentState = handler(currentState, readOnlyEntry, taskId);
      }
    }

    // Apply global handlers (those registered with '*')
    const globalHandlers = this.handlers.get('*');
    if (globalHandlers) {
      for (const handler of globalHandlers) {
        currentState = handler(currentState, readOnlyEntry, taskId);
      }
    }
    taskLog.state = currentState; // Update the task's state in memory

    if (this.isPersistenceEnabled) {
      // Persist the new log entry and the resulting state snapshot
      await this._saveLogEntry(taskId, newEntry);
      await this._saveStateSnapshot(taskId, newEntry.timestamp, currentState);
    }
  }

  /**
   * Retrieves all log entries for a specific task, sorted chronologically.
   * If persistence is enabled, it will attempt to load the task from disk if not in memory.
   *
   * @param taskId The ID of the task.
   * @returns A promise that resolves to a read-only array of log entries, or undefined if the task does not exist.
   */
  public async getTaskLogs(
    taskId: string
  ): Promise<ReadonlyArray<Readonly<LogEntry<TData, TCategory>>> | undefined> {
    await this._ensureTaskLoaded(taskId);
    const taskLog = this.tasks.get(taskId);
    return taskLog
      ? Object.freeze(taskLog.entries.map(entry => Object.freeze({ ...entry })))
      : undefined;
  }

  /**
   * Retrieves the current state object for a specific task.
   * If persistence is enabled, it will attempt to load the task from disk if not in memory.
   *
   * @param taskId The ID of the task.
   * @returns A promise that resolves to a read-only copy of the task's state, or undefined if the task does not exist.
   */
  public async getTaskState(taskId: string): Promise<Readonly<TState> | undefined> {
    await this._ensureTaskLoaded(taskId);
    const taskLog = this.tasks.get(taskId);
    return taskLog ? Object.freeze({ ...taskLog.state }) : undefined;
  }

  /**
   * Retrieves all state snapshots for a specific task, sorted chronologically.
   * This method reads directly from the persisted .state_snapshots.jsonl file.
   *
   * @param taskId The ID of the task.
   * @returns A promise that resolves to a read-only array of state snapshots,
   *          or an empty array if no snapshots are found or persistence is disabled,
   *          or undefined if there's a critical error reading the file.
   */
  public async getTaskStateSnapshots(
    taskId: string
  ): Promise<ReadonlyArray<Readonly<StateSnapshot<TState>>> | undefined> {
    if (!this.isPersistenceEnabled || !this.persistenceDir) {
      // If persistence is not enabled, there are no snapshot files to read.
      // Depending on strictness, could also check if task is in memory and has a state,
      // but snapshots are inherently tied to persistence in this design.
      return [];
    }

    // No need to call _ensureTaskLoaded as we are reading the snapshot file directly.
    // _ensureTaskLoaded is more for ensuring the *current* state and logs are in memory.

    const stateSnapshotsFilePath = path.join(this.persistenceDir, `${taskId}.state_snapshots.jsonl`);
    const snapshots: StateSnapshot<TState>[] = [];

    try {
      const stateFileContent = await fs.readFile(stateSnapshotsFilePath, 'utf-8');
      const stateLines = stateFileContent.split('\n').filter(line => line.trim() !== '');
      for (const line of stateLines) {
        try {
          snapshots.push(JSON.parse(line) as StateSnapshot<TState>);
        } catch (parseError) {
          console.error(`[TelemetryService] Error parsing state snapshot for ${taskId} from ${stateSnapshotsFilePath}:`, parseError, `Line: "${line}"`);
          // Optionally, continue to parse other lines or re-throw
        }
      }
      snapshots.sort((a, b) => a.timestamp - b.timestamp); // Ensure sorted by timestamp
      return Object.freeze(snapshots.map(s => Object.freeze({ ...s })));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        // File not found is a valid scenario (e.g., task exists but has no state changes logged yet, or no logs at all)
        return []; // Return empty array, indicating no snapshots found
      }
      // For other errors (e.g., permission issues), log and return undefined or re-throw
      console.error(`[TelemetryService] Error reading state snapshots file ${stateSnapshotsFilePath} for ${taskId}:`, error);
      return undefined; // Indicates an actual error occurred during file access/reading
    }
  }

  /**
   * Gets a list of all task IDs. If persistence is enabled, this includes task IDs
   * from both in-memory tasks and by scanning the persistence directory for
   * .log.jsonl or .state_snapshots.jsonl files.
   *
   * @returns A promise that resolves to an array of unique task ID strings.
   */
  public async getAllTaskIds(): Promise<string[]> {
    const allTaskIds = new Set(this.tasks.keys());

    if (this.isPersistenceEnabled && this.persistenceDir) {
      try {
        const files = await fs.readdir(this.persistenceDir);
        files.forEach(file => {
          if (file.endsWith('.log.jsonl')) {
            allTaskIds.add(file.substring(0, file.length - '.log.jsonl'.length));
          } else if (file.endsWith('.state_snapshots.jsonl')) {
            allTaskIds.add(file.substring(0, file.length - '.state_snapshots.jsonl'.length));
          }
        });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          console.error(`[TelemetryService] Error reading persistence directory ${this.persistenceDir} for getAllTaskIds:`, error);
        }
      }
    }
    return Array.from(allTaskIds);
  }

  /**
   * Removes the specified task from memory to free up resources.
   * Log entries and state snapshots on disk are NOT affected or deleted.
   * This method does not save anything before removing from memory, as `log()` handles persistence.
   *
   * @param taskId The ID of the task to clear from memory.
   * @returns A promise that resolves to true if the task was in memory and removed, false otherwise.
   */
  public async clearTaskLogs(taskId: string): Promise<boolean> {
    // This method is now purely for memory management.
    // Persistence is handled by log() ensuring each log and state snapshot is written.
    if (this.tasks.has(taskId)) {
      this.tasks.delete(taskId); // Remove from memory
      return true;
    }
    return false; // Task was not in memory
  }

  /**
   * Removes all tasks from memory.
   * Log entries and state snapshots on disk are NOT affected or deleted.
   * This method is for freeing up memory. `log()` handles persistence.
   */
  public async clearAllLogs(): Promise<void> {
    // This method is now purely for memory management.
    this.tasks.clear(); // Clear all tasks from memory
    // Note: Handlers are not cleared. Disk files are not touched.
  }
}
