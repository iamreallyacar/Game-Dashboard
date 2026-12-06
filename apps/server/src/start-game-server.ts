/* eslint-disable @typescript-eslint/no-unused-vars -- Phase 6 stub keeps the approved Phase 5 signature until Phase 7 fills it in. */
import type { DatabaseSync } from 'node:sqlite';
import type { ServerConfig } from './config.js';
import type { TypedFastify } from './typed-fastify.js';

/**
 * Game Server release startup path (CON-12, SYS-34).
 *
 * Phase 6 stub: the start handle and signature are declared from MODULES/game-server.md
 * but the function throws a not-implemented error. Phase 7 extracts the startup work
 * from index.ts and returns the running server handle.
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

export function startGameServer(_options: StartGameServerOptions): Promise<RunningGameServer> {
  return Promise.reject(new Error('The game server start path is not implemented yet'));
}
