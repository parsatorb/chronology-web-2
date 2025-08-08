import React, { useState, useEffect, useMemo } from 'react';
import { useGetTelemetryDataQuery, LogEntry, TaskState } from '../../store/features/telemetry/telemetrySlice';

import { create as createDiff, Options as DiffOptions } from 'jsondiffpatch';
import { format as htmlFormat, hideUnchanged } from 'jsondiffpatch/formatters/html';
import 'jsondiffpatch/formatters/styles/html.css';
import { diff_match_patch } from '@dmsnell/diff-match-patch';

// Configure jsondiffpatch once
const diffOptions: DiffOptions = {
  objectHash: (obj: any, index?: number) => {
    const idx = typeof index === 'number' ? index : 0;
    return (
      (obj && (obj.id ?? obj._id ?? obj.key ?? obj.name)) ||
      `$$index:${idx}`
    );
  },
  textDiff: {
    diffMatchPatch: diff_match_patch,
    minLength: 60,
  },
  arrays: {
    detectMove: true,
    includeValueOnMove: false,
  },
};
const jsonDiff = createDiff(diffOptions);

const TelemetryView: React.FC = () => {
  const [taskId, setTaskId] = useState<string>('');
  const [debouncedTaskId, setDebouncedTaskId] = useState<string>('');
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);
  const [currentStateToDisplay, setCurrentStateToDisplay] = useState<TaskState | null>(null);
  const [previousStateToDisplay, setPreviousStateToDisplay] = useState<TaskState | null>(null);

  // Debounce input
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedTaskId(taskId.trim()), 500);
    return () => clearTimeout(handler);
  }, [taskId]);

  const {
    data: telemetryData,
    isLoading,
    isFetching,
    isError,
    error: apiError,
  } = useGetTelemetryDataQuery(debouncedTaskId, { skip: !debouncedTaskId });

  const logs = useMemo(() => telemetryData?.logs || [], [telemetryData]);
  const stateSnapshots = useMemo(() => telemetryData?.stateSnapshots || [], [telemetryData]);

  // Reset when task or data changes
  useEffect(() => {
    setSelectedLog(null);
    setCurrentStateToDisplay(null);
    setPreviousStateToDisplay(null);
  }, [debouncedTaskId, telemetryData]);

  // Update states on log select
  useEffect(() => {
    if (selectedLog && stateSnapshots.length) {
      const current = stateSnapshots.find(s => s.timestamp === selectedLog.timestamp);
      setCurrentStateToDisplay(current?.state || null);
      const prev = stateSnapshots
        .filter(s => s.timestamp < selectedLog.timestamp)
        .sort((a, b) => b.timestamp - a.timestamp);
      setPreviousStateToDisplay(prev.length ? prev[0].state : null);
    } else {
      setCurrentStateToDisplay(null);
      setPreviousStateToDisplay(null);
    }
  }, [selectedLog, stateSnapshots]);

  // Compute diff or fallback to raw state
  const diffHtml = useMemo(() => {
    if (!currentStateToDisplay) return '<div class="no-diff">No state to display</div>';
    if (!previousStateToDisplay) {
      // no previous snapshot: show current state
      return `<pre class=\"bg-card dark:bg-secondary-50 dark:text-secondary py-3 pr-3 pl-3 rounded text-xs whitespace-pre-wrap break-all\">${JSON.stringify(currentStateToDisplay, null, 2)}</pre>`;
    }

    const delta = jsonDiff.diff(previousStateToDisplay, currentStateToDisplay);
    if (!delta) {
      // no changes: show current state without highlights
      return `<pre class=\"bg-card dark:bg-secondary-50 dark:text-secondary py-3 pr-3 pl-3 rounded text-xs whitespace-pre-wrap break-all\">${JSON.stringify(currentStateToDisplay, null, 2)}</pre>`;
    }

    // render colored diff
    const html = `<pre class=\"dark:bg-secondary-50 py-3 pr-3 dark:text-secondary rounded\">${htmlFormat(delta, previousStateToDisplay) || ''}</pre>`;
    return html;
  }, [previousStateToDisplay, currentStateToDisplay]);

  // Determine error message
  let errorMessage: string | null = null;
  if (isError && apiError) {
    if ('status' in apiError) {
      const msg = 'error' in apiError ? apiError.error : JSON.stringify(apiError.data);
      errorMessage = `Error ${apiError.status}: ${msg}`;
    } else if ('message' in apiError) {
      errorMessage = apiError.message || null;
    } else {
      errorMessage = 'An unknown error occurred';
    }
  }

  return (
    <div className="p-4 flex flex-col h-[calc(100vh-var(--header-height,60px))]">
      <h1 className="text-xl font-semibold mb-4">Telemetry</h1>
      <div className="mb-4">
        <input
          type="text"
          value={taskId}
          onChange={e => setTaskId(e.target.value)}
          placeholder="Enter Task ID (e.g., persist-task-1)"
          className="border p-2 rounded w-full md:w-1/2 lg:w-1/3 bg-background text-foreground placeholder-muted-foreground"
        />
      </div>

      {(isLoading || isFetching) && <p className="text-muted-foreground">Loading telemetry data...</p>}
      {errorMessage && <p className="text-red-500">Error: {errorMessage}</p>}
      {!isLoading && !isFetching && debouncedTaskId && !logs.length && !stateSnapshots.length && !errorMessage && (
        <p className="text-muted-foreground">No telemetry data found for Task ID: {debouncedTaskId}.</p>
      )}

      <div className="flex flex-1 min-h-0 gap-4 mt-4">
        {/* Logs panel */}
        <div className="w-1/2 pr-2 overflow-y-auto border-r border-border">
          <h2 className="text-xl font-semibold mb-2 sticky top-0 bg-background py-2">Logs ({logs.length})</h2>
          {!logs.length && !isLoading && !isFetching && debouncedTaskId && !errorMessage && (
            <p className="text-muted-foreground">No logs available.</p>
          )}
          <ul className="space-y-2">
            {logs.map((log, idx) => (
              <li
                key={`${log.timestamp}-${idx}-${log.category}`}
                onClick={() => setSelectedLog(log)}
                className={`p-3 border rounded cursor-pointer hover:bg-muted/50 transition-colors ${
                  selectedLog?.timestamp === log.timestamp && selectedLog?.category === log.category && JSON.stringify(selectedLog.data) === JSON.stringify(log.data)
                  ? 'bg-primary/10 border-primary ring-1 ring-primary' : 'bg-card'}
                `}
              >
                <div className="font-semibold text-sm text-muted-foreground">
                  {new Date(log.timestamp).toLocaleString()}
                </div>
                <div className="text-xs mt-1">
                  <span className="font-medium">Category:</span>
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-xs">
                    {log.category}
                  </span>
                </div>
                <pre className="mt-1.5 whitespace-pre-wrap break-all bg-muted p-2 rounded text-xs text-muted-foreground max-h-40 overflow-y-auto">
                  {JSON.stringify(log.data, null, 2)}
                </pre>
              </li>
            ))}
          </ul>
        </div>

        {/* Diff viewer panel */}
        <div className="w-1/2 pl-2 overflow-y-auto">
          <h2 className="text-xl font-semibold mb-2 sticky top-0 bg-background py-2">State Inspector</h2>
          {!selectedLog && <p className="text-muted-foreground">Select a log entry to view the JSON diff.</p>}

          {selectedLog && (
            <div className="space-y-4">
              <div
                className="diff-container overflow-auto border border-border p-4 rounded text-xs"
                dangerouslySetInnerHTML={{ __html: diffHtml }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TelemetryView;