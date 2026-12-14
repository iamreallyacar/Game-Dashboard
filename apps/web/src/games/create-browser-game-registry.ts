import { blockGameBrowserModule } from './block-game/block-game-module.js';
import { BrowserGameRegistry, type BrowserGame } from './browser-game.js';
import { colourGameBrowserModule } from './colour-game/colour-game-module.js';
import { numberGameBrowserModule } from './number-game/number-game-module.js';

export function createBrowserGameRegistry(): BrowserGameRegistry<BrowserGame> {
  const registry = new BrowserGameRegistry<BrowserGame>();
  registry.register(numberGameBrowserModule);
  registry.register(blockGameBrowserModule);
  registry.register(colourGameBrowserModule);
  return registry;
}
