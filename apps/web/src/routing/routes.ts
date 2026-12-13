import { saveIdSchema } from '@local/game-server-api';
import { Value } from 'typebox/value';

export type Route =
  | { readonly page: 'dashboard' }
  | { readonly page: 'game'; readonly gameId: string }
  | {
      readonly page: 'play';
      readonly gameId: string;
      readonly slotNumber: number;
      readonly saveId: string;
    }
  | { readonly page: 'outdated-play-link'; readonly gameId: string }
  | { readonly page: 'not-found' };

export type PageRoute = Exclude<Route, { readonly page: 'not-found' | 'outdated-play-link' }>;

const FORMER_GAME_SUB_PAGES: readonly string[] = ['new', 'load', 'high-scores'];

const SLOT_NUMBER_PATTERN = /^[1-9]\d*$/;

function decodePathPart(part: string): string | null {
  try {
    return decodeURIComponent(part);
  } catch {
    return null;
  }
}

export function parseRoute(path: string): Route {
  const parts = path.split('/').filter((part) => part !== '');
  if (parts.length === 0) {
    return { page: 'dashboard' };
  }
  const [section, encodedGameId, subPage, slotText, savesText, saveId, ...extraParts] = parts;
  if (section !== 'games' || encodedGameId === undefined || extraParts.length > 0) {
    return { page: 'not-found' };
  }
  const gameId = decodePathPart(encodedGameId);
  if (gameId === null) {
    return { page: 'not-found' };
  }
  if (subPage === undefined) {
    return { page: 'game', gameId };
  }
  if (slotText === undefined) {
    return FORMER_GAME_SUB_PAGES.includes(subPage)
      ? { page: 'game', gameId }
      : { page: 'not-found' };
  }
  if (subPage !== 'slots' || !SLOT_NUMBER_PATTERN.test(slotText)) {
    return { page: 'not-found' };
  }
  if (savesText === undefined) {
    return { page: 'outdated-play-link', gameId };
  }
  if (savesText === 'saves' && Value.Check(saveIdSchema, saveId)) {
    return { page: 'play', gameId, slotNumber: Number(slotText), saveId };
  }
  return { page: 'not-found' };
}

export function routePath(route: PageRoute): string {
  if (route.page === 'dashboard') {
    return '/';
  }
  const gamePath = `/games/${encodeURIComponent(route.gameId)}`;
  switch (route.page) {
    case 'game':
      return gamePath;
    case 'play':
      return `${gamePath}/slots/${String(route.slotNumber)}/saves/${route.saveId}`;
  }
}
