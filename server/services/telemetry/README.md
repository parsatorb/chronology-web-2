# Telemetry Service

This service provides a flexible and extensible way to log telemetry data for various tasks within the application.

## Core Features

-   **Task-Based Organization**: All telemetry data is organized under a unique `taskId`.
-   **Timestamped & Sorted Logs**: Log entries are automatically timestamped and kept sorted in chronological order for each task.
-   **Generic Data Logging**: Supports logging of any data type (`TData`).
-   **Categorization**: Log entries can be tagged with a category (`TCategory`). This can be a predefined enum (e.g., `LogCategory.INFO`) or a custom user-defined enum or even a simple string.
-   **Stateful Logging**: Allows for task-specific state management (`TState`) that can be updated by registered "handler" functions triggered by log entries of specific categories. This enables features like counters, aggregations, or tracking specific sequences of events per task.
-   **Extensible Handlers**: Custom logic can be executed upon logging by registering handlers for specific log categories or for all log entries (global handlers).

## Persistence Strategy

If a `persistenceDir` is provided to the constructor, the service enables persistence with an event-sourced approach:

-   **Log Entries (`{taskId}.log.jsonl`)**: Each log entry is appended as a new JSON line to this file. This file is append-only.
-   **State Snapshots (`{taskId}.state_snapshots.jsonl`)**: Whenever a log entry causes a state change (after handlers are run), a snapshot of the new state, along with the timestamp of the causative log entry, is appended as a new JSON line to this file. This file is also append-only.

This ensures a full history of all log entries and all state changes is preserved on disk. When loading a task, the service reconstructs the latest state by replaying the state snapshots.

## Main Components

-   **`TelemetryService<TData, TCategory, TState>`**: The main class.
    -   `constructor(persistenceDir?: string, initialStateFactory?: () => TState)`: Initializes the service.
        -   `persistenceDir` (optional): Path to the directory for storing log and state snapshot files.
        -   `initialStateFactory` (optional): Function to create the initial state for new tasks if no persisted state exists.
    -   `async log(taskId: string, data: TData, category: TCategory): Promise<void>`: Logs data. If persistence is enabled, appends the log entry to `.log.jsonl` and the resulting state snapshot to `.state_snapshots.jsonl`.
    -   `async getTaskLogs(taskId: string): Promise<ReadonlyArray<LogEntry<TData, TCategory>> | undefined>`: Retrieves all log entries for a task (from memory, loading from disk if needed).
    -   `async getTaskState(taskId: string): Promise<Readonly<TState> | undefined>`: Retrieves the current state for a task (from memory, loading from disk and determining latest state if needed).
    -   `registerHandler(category: TCategory | '*', handler: LogHandler<TData, TCategory, TState>): void`: Registers a handler for state updates.
    -   `async getAllTaskIds(): Promise<string[]>`: Returns all known task IDs (from memory and by scanning the persistence directory).
    -   `async clearTaskLogs(taskId: string): Promise<boolean>`: Removes a task from memory to free resources. Does **not** delete persisted files.
    -   `async clearAllLogs(): Promise<void>`: Removes all tasks from memory. Does **not** delete persisted files.

-   **`LogEntry<TData, TCategory>`**: Represents a single log item (`timestamp`, `data`, `category`).
-   **`StateSnapshot<TState>`**: Represents a state snapshot (`timestamp`, `state`).
-   **`TaskLog<TData, TCategory, TState>`**: In-memory representation of a task's logs and current state.
-   **`TaskState`**: Base interface for task-specific state.
-   **`LogHandler<TData, TCategory, TState>`**: Type for handler functions.
-   **`LogCategory` (enum)**: Default log categories.

## Basic Usage Example

```typescript
import { TelemetryService, LogCategory } from './index'; // Assuming index.ts exports these

// Define custom state if needed
interface MyTaskState extends TaskState { // Ensure it extends TaskState
  eventCount: number;
  lastEventType?: string;
}
const initialStateFactory = (): MyTaskState => ({ eventCount: 0 });

// Initialize with persistence (e.g., in a 'telemetry_data' subdirectory)
const telemetry = new TelemetryService<any, LogCategory, MyTaskState>('./telemetry_data', initialStateFactory);

// Register a handler to count events and track last event type
telemetry.registerHandler('*', (currentState, logEntry) => {
  return {
    ...currentState,
    eventCount: currentState.eventCount + 1,
    lastEventType: logEntry.category.toString(), // Example: store category as string
  };
});

async function runExample() {
  // Log some data
  await telemetry.log('my-task-001', { message: 'Application started' }, LogCategory.INFO);
  await telemetry.log('my-task-001', { details: 'User logged in', userId: 'user123' }, LogCategory.AUDIT);
  await telemetry.log('my-task-002', { error: 'Failed to connect' }, LogCategory.ERROR);
  await telemetry.log('my-task-001', { timing: 1200 }, LogCategory.PERFORMANCE);


  // Retrieve logs and state for task-001
  const logs1 = await telemetry.getTaskLogs('my-task-001');
  const state1 = await telemetry.getTaskState('my-task-001');

  if (state1) {
    console.log(`Task 001 Event Count: ${state1.eventCount}`);
    console.log(`Task 001 Last Event Type: ${state1.lastEventType}`);
  }
  // console.log('Task 001 Logs:', logs1);

  // Clear task-001 from memory (data remains on disk)
  await telemetry.clearTaskLogs('my-task-001');
  console.log('Task 001 cleared from memory.');

  // Task 001 is no longer in memory, but its data is on disk.
  // If we log to it again, it will be reloaded from disk, and new logs appended.
  await telemetry.log('my-task-001', { message: 'Resuming task after clearing from memory' }, LogCategory.INFO);
  const state1_reloaded = await telemetry.getTaskState('my-task-001');
  if (state1_reloaded) {
    console.log(`Task 001 Event Count (after reload): ${state1_reloaded.eventCount}`);
  }

  const allIds = await telemetry.getAllTaskIds();
  console.log('All known task IDs:', allIds);
}

runExample().catch(console.error);
```

This service is designed to be integrated into parts of the application where detailed, structured, stateful, and persistent logging is required for monitoring, debugging, or analytics purposes.
The append-only nature of the persisted files ensures data integrity and a complete history.
