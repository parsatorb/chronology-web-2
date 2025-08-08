/**
 * Default log categories.
 * Users can define and use their own enum or string types for categories.
 */
export enum LogCategory {
  INFO = 'INFO',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  DEBUG = 'DEBUG',
  PERFORMANCE = 'PERFORMANCE',
  API_CALL = 'API_CALL',
  USER_MESSAGE = 'USER_MESSAGE',
  SYSTEM_EVENT = 'SYSTEM_MESSAGE',
}

/**
 * Represents a single log entry.
 * @template TData The type of the data being logged.
 * @template TCategory The type of the category tag (defaults to LogCategory).
 */
export interface LogEntry<TData, TCategory = LogCategory> {
  /** Timestamp of when the log entry was created (e.g., Date.now()). */
  timestamp: number;
  /** The actual data payload of the log entry. */
  data: TData;
  /** The category tag for this log entry. */
  category: TCategory;
}

/**
 * Base interface for task-specific state.
 * This can be extended to define more specific state structures for tasks.
 */
export interface TaskState {
  [key: string]: any;
}

/**
 * Represents a snapshot of a task's state at a specific point in time,
 * typically linked to the timestamp of a LogEntry that caused this state.
 * @template TState The type of the task-specific state.
 */
export interface StateSnapshot<TState extends TaskState = TaskState> {
  /** Timestamp corresponding to the LogEntry that resulted in this state. */
  timestamp: number;
  /** The state object at this timestamp. */
  state: TState;
}

/**
 * Represents the collection of log entries and the current state for a single task in memory.
 * @template TData The type of the data in log entries.
 * @template TCategory The type of the category in log entries.
 * @template TState The type of the task-specific state (defaults to TaskState).
 */
export interface TaskLog<
  TData,
  TCategory = LogCategory,
  TState extends TaskState = TaskState
> {
  /** Array of log entries, kept sorted by timestamp. */
  entries: LogEntry<TData, TCategory>[];
  /** The current state associated with this task. In memory, this is the latest known state. */
  state: TState;
}

/**
 * Defines the signature for a log handler function.
 * Handlers are executed when a log entry is made and can modify the task's state.
 * @template TData The type of the data in log entries.
 * @template TCategory The type of the category in log entries.
 * @template TState The type of the task-specific state.
 * @param currentState The current state of the task before this log entry.
 * @param logEntry The log entry that was just processed and added. This is a read-only view.
 * @param taskId The ID of the task for which the log entry was made.
 * @returns The new state for the task. This new state will be snapshotted with the logEntry's timestamp.
 */
export type LogHandler<
  TData,
  TCategory,
  TState extends TaskState
> = (
  currentState: TState,
  logEntry: Readonly<LogEntry<TData, TCategory>>,
  taskId: string
) => TState;
