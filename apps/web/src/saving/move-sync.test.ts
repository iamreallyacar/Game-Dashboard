import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '../api/api-request.js';
import { MoveSync, RETRY_DELAYS_MS, type SaveStatus } from './move-sync.js';

interface PendingSend {
  readonly move: unknown;
  readonly moveNumber: number;
  succeed(): void;
  fail(error: unknown): void;
}

function createFakeSender() {
  const sends: PendingSend[] = [];
  const sendMove = (move: unknown, moveNumber: number): Promise<unknown> =>
    new Promise((resolve, reject) => {
      sends.push({
        move,
        moveNumber,
        succeed: () => {
          resolve({});
        },
        fail: reject,
      });
    });
  return { sends, sendMove };
}

function lastSend(sends: readonly PendingSend[]): PendingSend {
  const send = sends.at(-1);
  if (send === undefined) {
    throw new Error('No move was sent');
  }
  return send;
}

describe('MoveSync', () => {
  let statuses: SaveStatus[];

  beforeEach(() => {
    vi.useFakeTimers();
    statuses = [];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends moves one at a time and in order', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('first');
    sync.saveMove('second');
    expect(sends.map((send) => send.move)).toEqual(['first']);
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    expect(sends.map((send) => send.move)).toEqual(['first', 'second']);
    expect(sync.hasUnsavedMoves).toBe(true);
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    expect(sync.hasUnsavedMoves).toBe(false);
    expect(statuses).toEqual([{ kind: 'saving' }, { kind: 'saved' }]);
  });

  it('keeps retrying the same move after network failures and tells the player', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('only');
    lastSend(sends).fail(new NetworkError('offline'));
    await vi.advanceTimersByTimeAsync(0);
    expect(statuses.at(-1)).toEqual({ kind: 'retrying', message: 'offline' });
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0]);
    expect(sends).toHaveLength(2);
    lastSend(sends).fail(new ApiError(500, 'internal-error', 'Server broke', null));
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[1]);
    expect(sends.map((send) => send.move)).toEqual(['only', 'only', 'only']);
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    expect(statuses.at(-1)).toEqual({ kind: 'saved' });
  });

  it('stops saving when the game was opened on another device', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('first');
    sync.saveMove('second');
    lastSend(sends).fail(new ApiError(409, 'opened-elsewhere', 'Opened elsewhere', null));
    await vi.runAllTimersAsync();
    sync.saveMove('third');
    await vi.runAllTimersAsync();
    expect(sends).toHaveLength(1);
    expect(statuses.at(-1)).toEqual({ kind: 'opened-elsewhere' });
  });

  it('stops saving when the slot no longer holds this game', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('first');
    sync.saveMove('second');
    lastSend(sends).fail(new ApiError(410, 'save-gone', 'The game has ended', null));
    await vi.runAllTimersAsync();
    sync.saveMove('third');
    await vi.runAllTimersAsync();
    expect(sends).toHaveLength(1);
    expect(statuses.at(-1)).toEqual({ kind: 'save-gone' });
  });

  it('asks for a reload when the server refuses a move', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('bad');
    lastSend(sends).fail(new ApiError(422, 'move-refused', 'Move refused', 'not-a-pair'));
    await vi.runAllTimersAsync();
    expect(statuses.at(-1)).toEqual({ kind: 'out-of-sync', message: 'Move refused' });
    expect(sends).toHaveLength(1);
  });

  it('still sends the queued moves after the game screen closes, without reporting', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('first');
    sync.saveMove('second');
    sync.finishPendingMoves();
    sync.saveMove('made after closing');
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    expect(sends.map((send) => send.move)).toEqual(['first', 'second']);
    expect(sync.hasUnsavedMoves).toBe(false);
    expect(statuses).toEqual([{ kind: 'saving' }]);
  });

  it('tries a waiting retry once more when the game screen closes, then gives up', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('first');
    lastSend(sends).fail(new NetworkError('Offline'));
    await vi.advanceTimersByTimeAsync(0);
    sync.finishPendingMoves();
    expect(sends).toHaveLength(2);
    lastSend(sends).fail(new NetworkError('Offline'));
    await vi.runAllTimersAsync();
    expect(sends).toHaveLength(2);
    expect(statuses.map((status) => status.kind)).toEqual(['saving', 'retrying']);
  });

  it('drops the queued moves when it is stopped', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('first');
    sync.saveMove('second');
    sync.stop();
    lastSend(sends).succeed();
    await vi.runAllTimersAsync();
    expect(sends.map((send) => send.move)).toEqual(['first']);
  });

  it('numbers moves from the opened count and sends the next number after a success', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 7, (status) => statuses.push(status));
    sync.saveMove('first');
    sync.saveMove('second');
    expect(lastSend(sends).moveNumber).toBe(7);
    lastSend(sends).succeed();
    await vi.advanceTimersByTimeAsync(0);
    expect(sends.map((send) => send.moveNumber)).toEqual([7, 8]);
  });

  it('sends the same move number again when it retries after a network error', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 3, (status) => statuses.push(status));
    sync.saveMove('first');
    lastSend(sends).fail(new NetworkError('Offline'));
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0]);
    expect(sends.map((send) => send.moveNumber)).toEqual([3, 3]);
    lastSend(sends).succeed();
    await vi.advanceTimersByTimeAsync(0);
    sync.saveMove('second');
    expect(sends.map((send) => send.moveNumber)).toEqual([3, 3, 4]);
  });

  it('tells the player the game ended when a retried move finds the slot empty', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('last move of the game');
    lastSend(sends).fail(new NetworkError('Offline'));
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0]);
    lastSend(sends).fail(new ApiError(410, 'save-gone', 'The game has ended', null));
    await vi.advanceTimersByTimeAsync(0);
    expect(statuses.at(-1)).toEqual({ kind: 'save-gone' });
  });
});
