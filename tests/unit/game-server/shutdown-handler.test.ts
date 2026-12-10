import { describe, expect, it, vi } from 'vitest';
import {
  createShutdownHandler,
  type RunningGameServer,
} from '../../../apps/server/src/start-game-server.js';

interface FakeServer {
  readonly server: RunningGameServer;
  readonly info: ReturnType<typeof vi.fn>;
  readonly error: ReturnType<typeof vi.fn>;
  readonly close: ReturnType<typeof vi.fn<() => Promise<void>>>;
}

function fakeServer(closeImplementation: () => Promise<void>): FakeServer {
  const info = vi.fn();
  const error = vi.fn();
  const close = vi.fn(closeImplementation);
  const server = {
    app: { log: { info, error } },
    close,
  } as unknown as RunningGameServer;
  return { server, info, error, close };
}

function deferredClose(): {
  readonly close: () => Promise<void>;
  resolve(): void;
  reject(error: Error): void;
} {
  let resolveClose!: () => void;
  let rejectClose!: (error: Error) => void;
  const promise = new Promise<void>((resolve, reject) => {
    resolveClose = resolve;
    rejectClose = reject;
  });
  return {
    close: () => promise,
    resolve: resolveClose,
    reject: rejectClose,
  };
}

describe('start-game-server createShutdownHandler M7 (SYS-34)', () => {
  it('start-game-server_createShutdownHandler_logs_the_signal_closes_once_and_exits_zero_after_a_clean_close', async () => {
    const closing = deferredClose();
    const { server, info, close } = fakeServer(closing.close);
    const exit = vi.fn();
    const handler = createShutdownHandler(server, exit);

    handler('SIGTERM');
    expect(info).toHaveBeenCalledWith('Received SIGTERM, shutting down');
    expect(close).toHaveBeenCalledTimes(1);

    closing.resolve();
    await vi.waitFor(() => {
      expect(exit).toHaveBeenCalledWith(0);
    });
    expect(exit).toHaveBeenCalledTimes(1);
  });

  it('start-game-server_createShutdownHandler_logs_the_close_error_and_exits_one_without_an_unhandled_rejection', async () => {
    const closing = deferredClose();
    const { server, info, error, close } = fakeServer(closing.close);
    const exit = vi.fn();
    const handler = createShutdownHandler(server, exit);
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown): void => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    try {
      handler('SIGINT');
      expect(info).toHaveBeenCalledWith('Received SIGINT, shutting down');
      const failure = new Error('The listener refused to close');
      closing.reject(failure);

      await vi.waitFor(() => {
        expect(exit).toHaveBeenCalledWith(1);
      });
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(error.mock.calls.flat()).toContain(failure);
      expect(unhandled).toEqual([]);
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('start-game-server_createShutdownHandler_ignores_a_second_signal_while_the_first_shutdown_is_still_running', async () => {
    const closing = deferredClose();
    const { server, close } = fakeServer(closing.close);
    const exit = vi.fn();
    const handler = createShutdownHandler(server, exit);

    handler('SIGTERM');
    handler('SIGTERM');
    handler('SIGINT');
    expect(close).toHaveBeenCalledTimes(1);
    expect(exit).not.toHaveBeenCalled();

    closing.resolve();
    await vi.waitFor(() => {
      expect(exit).toHaveBeenCalledWith(0);
    });
    expect(exit).toHaveBeenCalledTimes(1);

    handler('SIGTERM');
    expect(close).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
  });
});
