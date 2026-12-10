// Server entry point: reads the settings, opens the database, and starts listening.
import { fileURLToPath } from 'node:url';
import { ConfigError } from './config.js';
import {
  createShutdownHandler,
  startGameServer,
  type RunningGameServer,
} from './start-game-server.js';

// The built browser app sits next to this package in the workspace: apps/web/dist.
const WEB_APP_DIR = fileURLToPath(new URL('../../web/dist/', import.meta.url));

async function startOrExit(): Promise<RunningGameServer> {
  try {
    return await startGameServer({
      env: process.env,
      webAppDir: WEB_APP_DIR,
      logRequests: true,
    });
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(`Configuration error: ${error.message}`);
      process.exit(1);
    }
    throw error;
  }
}

const running = await startOrExit();
const shutDown = createShutdownHandler(running, (code) => {
  process.exit(code);
});

process.on('SIGINT', () => {
  shutDown('SIGINT');
});
process.on('SIGTERM', () => {
  shutDown('SIGTERM');
});
