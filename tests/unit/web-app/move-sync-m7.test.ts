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

describe('saving/move-sync M7 (SYS-5)', () => {
  let statuses: SaveStatus[];

  beforeEach(() => {
    vi.useFakeTimers();
    statuses = [];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('saving_move-sync_treats_save_gone_on_a_retried_game_ending_move_as_saved_and_continues_with_later_moves', async () => {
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

  it('saving_move-sync_reports_save_gone_for_a_first_attempt_game_ending_move_and_for_any_move_that_does_not_end_the_game', async () => {
    for (const options of [{ endsGame: true }, undefined]) {
      const { sends, sendMove } = createFakeSender();
      const caseStatuses: SaveStatus[] = [];
      const sync = new MoveSync(sendMove, 0, (status) => caseStatuses.push(status));
      sync.saveMove('move', options);
      lastSend(sends).fail(SAVE_GONE);
      await vi.runAllTimersAsync();
      expect(caseStatuses.at(-1)).toEqual({ kind: 'save-gone' });
    }
  });

  it('saving_move-sync_reports_save_gone_for_a_move_that_does_not_end_the_game_after_a_retry', async () => {
    const { sends, sendMove } = createFakeSender();
    const sync = new MoveSync(sendMove, 0, (status) => statuses.push(status));
    sync.saveMove('move');
    lastSend(sends).fail(new NetworkError('offline'));
    await vi.advanceTimersByTimeAsync(0);
    expect(statuses.at(-1)).toEqual({ kind: 'retrying', message: 'offline' });

    await vi.advanceTimersByTimeAsync(1000);
    expect(sends).toHaveLength(2);
    lastSend(sends).fail(SAVE_GONE);
    await vi.runAllTimersAsync();
    expect(statuses.at(-1)).toEqual({ kind: 'save-gone' });
  });
});
