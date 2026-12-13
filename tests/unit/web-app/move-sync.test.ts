import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '../../../apps/web/src/api/api-request.js';
import { MoveSync, type SaveStatus } from '../../../apps/web/src/saving/move-sync.js';

interface PendingSend {
  readonly move: unknown;
  readonly moveNumber: number;
  succeed(): void;
  fail(error: unknown): void;
}

function createFakeSender() {
  const sends: PendingSend[] = [];
  return {
    sends,
    sendMove: (move: unknown, moveNumber: number): Promise<unknown> =>
      new Promise((resolve, reject) => {
        sends.push({
          move,
          moveNumber,
          succeed: () => {
            resolve({});
          },
          fail: reject,
        });
      }),
  };
}

function lastSend(sends: readonly PendingSend[]): PendingSend {
  const send = sends.at(-1);
  if (send === undefined) {
    throw new Error('No move was sent');
  }
  return send;
}

const SAVE_GONE = new ApiError(410, 'save-gone', 'The game ended', null);

describe('saving/move-sync', () => {
  let statuses: SaveStatus[];

  beforeEach(() => {
    vi.useFakeTimers();
    statuses = [];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends queued moves in order and reports saving then saved', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('first');
    sync.saveMove('second');
    expect(sends.map((send) => send.move)).toEqual(['first']);
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    expect(sync.hasUnsavedMoves).toBe(false);
    expect(statuses).toEqual([{ kind: 'saving' }, { kind: 'saved' }]);
  });

  it('retries after 1, 2, 5, and 10 seconds and keeps the move number', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 4, (status) => statuses.push(status));
    sync.saveMove('only');
    const delays = [1000, 2000, 5000, 10000];
    let expectedSendCount = 1;
    for (const delay of delays) {
      lastSend(sends).fail(new NetworkError('offline'));
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(delay - 1);
      expect(sends).toHaveLength(expectedSendCount);
      await vi.advanceTimersByTimeAsync(1);
      expectedSendCount += 1;
      expect(sends).toHaveLength(expectedSendCount);
      expect(sends.at(-1)?.moveNumber).toBe(4);
    }
    lastSend(sends).fail(new ApiError(500, 'internal-error', 'Server broke', null));
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(10_000 - 1);
    expect(sends).toHaveLength(expectedSendCount);
    await vi.advanceTimersByTimeAsync(1);
    expect(sends).toHaveLength(expectedSendCount + 1);
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    expect(statuses.at(-1)).toEqual({ kind: 'saved' });
  });

  it('stops on refusals and save-gone and drops moves after stop', async () => {
    for (const [error, expected] of [
      [
        new ApiError(409, 'opened-elsewhere', 'Opened elsewhere', null),
        { kind: 'opened-elsewhere' },
      ],
      [SAVE_GONE, { kind: 'save-gone' }],
      [
        new ApiError(422, 'move-refused', 'Bad move', 'not-a-pair'),
        { kind: 'out-of-sync', message: 'Bad move' },
      ],
    ] as const) {
      const { sends, sendMove } = createFakeSender();
      const statusesForCase: SaveStatus[] = [];
      const sync = new MoveSync(sendMove, 0, (status) => statusesForCase.push(status));
      sync.saveMove('first');
      lastSend(sends).fail(error);
      await vi.runAllTimersAsync();
      expect(statusesForCase.at(-1)).toEqual(expected);
      sync.saveMove('dropped');
      await vi.runAllTimersAsync();
      expect(sends).toHaveLength(1);
    }

    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, () => undefined);
    sync.saveMove('first');
    sync.saveMove('second');
    sync.stop();
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    expect(sends).toHaveLength(1);
  });

  it('finishes pending moves once without retrying, ignores later moves, and silences callbacks', async () => {
    const { sends, sendMove } = createFakeSender();
    const callback = vi.fn();
    const sync = new MoveSync(sendMove, 0, callback);
    sync.saveMove('first');
    sync.saveMove('second');
    callback.mockClear();
    sync.finishPendingMoves();
    sync.saveMove('ignored');
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    expect(sends.map((send) => send.move)).toEqual(['first', 'second']);
    expect(sync.hasUnsavedMoves).toBe(false);
    expect(callback).not.toHaveBeenCalled();

    const retry = createFakeSender();
    const retryingSync = new MoveSync(retry.sendMove, 0, () => undefined);
    retryingSync.saveMove('only');
    lastSend(retry.sends).fail(new NetworkError('offline'));
    await vi.advanceTimersByTimeAsync(0);
    retryingSync.finishPendingMoves();
    lastSend(retry.sends).fail(new NetworkError('offline'));
    await vi.runAllTimersAsync();
    expect(retry.sends).toHaveLength(2);
    expect(retryingSync.hasUnsavedMoves).toBe(true);
  });

  it('treats save-gone on a retried game-ending move as saved and continues with later moves', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('final', { endsGame: true });
    sync.saveMove('later');

    lastSend(sends).fail(new NetworkError('offline'));
    await vi.advanceTimersByTimeAsync(0);
    expect(statuses.at(-1)).toEqual({ kind: 'retrying', message: 'offline' });

    await vi.advanceTimersByTimeAsync(1000);
    expect(sends).toHaveLength(2);
    lastSend(sends).fail(SAVE_GONE);
    await vi.runAllTimersAsync();
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();

    expect(sends.map((send) => send.move)).toEqual(['final', 'final', 'later']);
    expect(sends.at(-1)?.moveNumber).toBe(1);
    expect(statuses.map((status) => status.kind)).not.toContain('save-gone');
    expect(statuses.at(-1)).toEqual({ kind: 'saved' });
    expect(sync.hasUnsavedMoves).toBe(false);
  });

  it('reports save-gone for a first-attempt game-ending move and any non-ending move', async () => {
    for (const options of [{ endsGame: true }, undefined]) {
      const { sends, sendMove } = createFakeSender();
      const caseStatuses: SaveStatus[] = [];
      const sync = new MoveSync(sendMove, 0, (status) => caseStatuses.push(status));
      sync.saveMove('move', options);
      lastSend(sends).fail(SAVE_GONE);
      await vi.runAllTimersAsync();
      expect(caseStatuses.at(-1)).toEqual({ kind: 'save-gone' });
    }

    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('move');
    lastSend(sends).fail(new NetworkError('offline'));
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(1000);
    lastSend(sends).fail(SAVE_GONE);
    await vi.runAllTimersAsync();
    expect(statuses.at(-1)).toEqual({ kind: 'save-gone' });
  });
});
