import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { TelemetryService, LogCategory } from '@server/services/telemetry';

describe('TelemetryService (in-memory)', () => {
  let telemetry: TelemetryService<any, LogCategory, any>;
  const TASK_ID = 'test-task';

  beforeEach(() => {
    telemetry = new TelemetryService();
  });

  it('should start with no logs or state', async () => {
    const logs = await telemetry.getTaskLogs(TASK_ID);
    const state = await telemetry.getTaskState(TASK_ID);
    expect(logs).toEqual([]);
    expect(state).toEqual({});
  });

  it('should log entries and retrieve them in chronological order', async () => {
    await telemetry.log(TASK_ID, { msg: 'first' }, LogCategory.INFO);
    await telemetry.log(TASK_ID, { msg: 'second' }, LogCategory.INFO);
    await telemetry.log(TASK_ID, { msg: 'third' }, LogCategory.INFO);

    const logs = await telemetry.getTaskLogs(TASK_ID);
    expect(logs).toHaveLength(3);
    expect(logs![0].data.msg).toBe('first');
    expect(logs![1].data.msg).toBe('second');
    expect(logs![2].data.msg).toBe('third');
  });

  it('should update state via handlers', async () => {
    interface State { count: number; }
    const initialState = (): State => ({ count: 0 });
    const svc = new TelemetryService<any, LogCategory, State>(undefined, initialState);
    svc.registerHandler('*', (state, entry) => ({ count: state.count + 1 }));

    await svc.log(TASK_ID, {}, LogCategory.INFO);
    await svc.log(TASK_ID, {}, LogCategory.ERROR);

    const state = await svc.getTaskState(TASK_ID);
    expect(state).toEqual({ count: 2 });
  });
});

describe('TelemetryService (with persistence)', () => {
  const root = process.cwd();
  const tempDir = path.join(root, 'telemetry_logs/tests');
  let telemetry: TelemetryService<any, LogCategory, any>;
  let TASK_ID = 'persist-task';
  let TASK_COUNTER = 0;

  beforeEach(async () => {
    TASK_COUNTER++;
    TASK_ID = `persist-task-${TASK_COUNTER}`;
    telemetry = new TelemetryService(tempDir);
  });

  afterAll(async () => {
    // Cleanup persistence files
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('should persist and reload logs and state', async () => {
    // register a simple handler
    telemetry.registerHandler('*', ({ calls = 0, ...state } = {}, entry) => ({ ...state, calls: calls + 1 }));
    console.log('TEST 1:', telemetry.getTaskState(TASK_ID));
    await telemetry.log(TASK_ID, { info: 123 }, LogCategory.INFO);
    console.log(await telemetry.getTaskLogs(TASK_ID));
    console.log(await telemetry.getTaskState(TASK_ID));
    await telemetry.log(TASK_ID, { info: 456 }, LogCategory.INFO);
    console.log(await telemetry.getTaskLogs(TASK_ID));
    console.log(await telemetry.getTaskState(TASK_ID));

    // re-create service to load from disk
    const fresh = new TelemetryService(tempDir, () => ({ calls: 0 }));
    fresh.registerHandler('*', (state: any, entry) => ({ calls: state.calls + 1 }));

    const logs = await fresh.getTaskLogs(TASK_ID);
    const state = await fresh.getTaskState(TASK_ID);

    expect(logs).toHaveLength(2);
    expect((logs![0].data as any).info).toBe(123);
    expect((logs![1].data as any).info).toBe(456);
    expect(state).toEqual({ calls: 2 });
  });

  it('should list all known task IDs from disk', async () => {
    await telemetry.log('a', {}, LogCategory.INFO);
    await telemetry.log('b', {}, LogCategory.INFO);

    const ids = await telemetry.getAllTaskIds();
    expect(ids).toEqual(expect.arrayContaining(['a', 'b']));
  });

  it('should clear task from memory but reload on next access', async () => {
    await telemetry.log(TASK_ID, { val: 1 }, LogCategory.INFO);
    await telemetry.clearTaskLogs(TASK_ID);

    // ensure memory cleared
    let logs = await telemetry.getTaskLogs(TASK_ID);
    expect(logs).toHaveLength(1);

    // test that calling clear then log still appends correctly
    await telemetry.clearTaskLogs(TASK_ID);
    await telemetry.log(TASK_ID, { val: 2 }, LogCategory.INFO);
    logs = await telemetry.getTaskLogs(TASK_ID);
    expect(logs).toHaveLength(2);
    expect(logs![1].data.val).toBe(2);
  });
});
