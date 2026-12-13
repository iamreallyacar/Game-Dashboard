import { describe, expect, it } from 'vitest';
import { describeBlockGameDetails } from '../../../apps/web/src/games/block-game/describe-block-game-details.js';
import { describeColourGameDetails } from '../../../apps/web/src/games/colour-game/describe-colour-game-details.js';
import { describeNumberGameDetails } from '../../../apps/web/src/games/number-game/describe-number-game-details.js';

describe('describe-game-details', () => {
  it('labels block game lines cleared and rejects malformed details', () => {
    expect(describeBlockGameDetails({ linesCleared: 14 })).toEqual([
      { label: 'Lines cleared', value: '14' },
    ]);
    expect(() => describeBlockGameDetails({ size: 10, linesCleared: 0 })).toThrow(
      "unknown field 'size'",
    );
    expect(() => describeBlockGameDetails({ linesCleared: '3' })).toThrow(
      'linesCleared must be a whole number',
    );
  });

  it('labels number game stage and difficulty and rejects malformed details', () => {
    expect(describeNumberGameDetails({ stage: 3, difficulty: 'hard' })).toEqual([
      { label: 'Stage', value: '3' },
      { label: 'Difficulty', value: 'Hard' },
    ]);
    expect(() => describeNumberGameDetails({ stage: '3', difficulty: 'hard' })).toThrow(
      'stage must be a whole number',
    );
    expect(() => describeNumberGameDetails({ stage: 3, difficulty: 'odd' })).toThrow(
      'difficulty must be one of',
    );
  });

  it('labels colour game tiles left or board cleared and rejects invalid categories', () => {
    expect(describeColourGameDetails({ tilesLeft: 0 }, 'normal')).toEqual([
      { label: 'Tiles left', value: 'board cleared' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(describeColourGameDetails({ tilesLeft: 4 }, 'normal')).toEqual([
      { label: 'Tiles left', value: '4' },
      { label: 'Difficulty', value: 'Normal' },
    ]);
    expect(describeColourGameDetails({ tilesLeft: 37 }, 'easy')).toEqual([
      { label: 'Tiles left', value: '37' },
      { label: 'Difficulty', value: 'Easy' },
    ]);
    expect(() => describeColourGameDetails({ tilesLeft: 0 }, 'standard')).toThrow(/standard/);
    expect(() => describeColourGameDetails({ tilesLeft: 0 }, undefined)).toThrow();
  });
});
