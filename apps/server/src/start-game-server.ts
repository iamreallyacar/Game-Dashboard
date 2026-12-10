import type { DatabaseSync } from 'node:sqlite';
import { buildApp } from './app.js';
import { readConfig, type ServerConfig } from './config.js';
import { openDatabase } from './database/open-database.js';
import { createGameRegistry } from './games/create-game-registry.js';
import type { TypedFastify } from './typed-fastify.js';

/**
 * Game Server release startup path (CON-12, SYS-34).
 *
 * Reads the release settings, opens the data folder and database, builds the HTTP server, and
 * listens. A listen failure releases both the app and the database before the error is rethrown.
 */

export interface StartGameServerOptions {
  readonly env: NodeJS.ProcessEnv;
  readonly webAppDir: string;
  readonly logRequests: boolean;
}

export interface RunningGameServer {
  readonly app: TypedFastify;
  readonly database: DatabaseSync;
  readonly config: ServerConfig;
  readonly close: () => Promise<void>;
}

/**
 * Builds the one-shot signal handler that logs the signal, closes the server once, and exits 0
 * after a clean close or 1 when closing fails, without an unhandled rejection (SYS-34).
 */
export function createShutdownHandler(
  server: RunningGameServer,
  exit: (code: number) => void,
): (signal: string) => void {
  let shutdownStarted = false;
  return (signal: string): void => {
    if (shutdownStarted) {
      return;
    }
    shutdownStarted = true;
    server.app.log.info(`Received ${signal}, shutting down`);
    server.close().then(
      () => {
        exit(0);
      },
      (error: unknown) => {
        server.app.log.error(error);
        exit(1);
      },
    );
  };
}

export async function startGameServer(options: StartGameServerOptions): Promise<RunningGameServer> {
  const config = readConfig(options.env);
  const database = openDatabase(config.dataDir);

  try {
    const app = await buildApp({
      database,
      games: createGameRegistry(),
      saveSlotsPerGame: config.saveSlotsPerGame,
      webAppDir: options.webAppDir,
      logRequests: options.logRequests,
    });

    try {
      await app.listen({ host: config.host, port: config.port });
    } catch (error) {
      await app.close();
      throw error;
    }

    let closed = false;
    return {
      app,
      database,
      config,
      close: async () => {
        if (closed) {
          return;
        }
        closed = true;
        await app.close();
        database.close();
      },
    };
  } catch (error) {
    database.close();
    throw error;
  }
}
