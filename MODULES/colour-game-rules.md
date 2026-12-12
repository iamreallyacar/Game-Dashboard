# Colour Game Rules

Component: Colour Game Rules in `ARCHITECTURE.md`

## MODULES

- `game-id`: Exports the single game ID used by the server registry, browser registry, and every game URL. Public.
- `colour-set`: Defines the five colour IDs with their fixed colour name, symbol, and symbol description, and the guard for a known colour. Public.
- `difficulty`: Defines the Easy, Normal, and Hard preset IDs in order, each preset's fixed colour list, and the guard for a known difficulty. Public.
- `board`: Defines the fixed 10 by 10 board, the reading-order cell index, and the row and column conversions. Public.
- `game-state`: Defines the complete stored game state. Public.
- `new-game`: Creates a starting board from a difficulty and seed. Public.
- `starting-board`: Fills the board from the preset's colour set and keeps drawing until at least one side-touching same-colour group exists. Private.
- `parse-game-state`: Checks an upgraded stored game state and returns it typed or throws. Public.
- `summary`: Builds and checks the score, category, and detail fields used for Colour Game save slots. Public.
- `stored-format-upgrades`: Holds the append-only state and summary detail upgrade lists and the current format versions. Public.
- `index`: Re-exports the public game rules from `@local/colour-game`. Public.

M9 adds this workspace and these modules. It covers only the board, difficulty, saved state, and save summary. Group selection, pops, tile falls, scoring, game over, and moves are not part of this milestone.

## PUBLIC INTERFACE

### COLOUR_GAME_ID

Signature: `const COLOUR_GAME_ID = 'colour-game' as const`
Serves: CON-14, CON-15, SYS-3, SYS-4, SYS-28
Uses: None
Does: Names the Colour Game everywhere the game is registered or addressed.
Edge cases:

- Server registry, browser registry, and every game URL -> all use the same `colour-game` string

Errors:

- None

### COLOUR_DEFINITIONS, ColourId, and isColourId

Signature: `COLOUR_DEFINITIONS: Readonly<Record<ColourId, ColourDefinition>>`, `type ColourId = 'red' | 'blue' | 'green' | 'yellow' | 'purple'`, and `isColourId(value: unknown): value is ColourId`
Serves: CON-14, CON-15, SYS-4, SYS-8, SYS-42
Uses: None
Does: Defines the five fixed colours in display order and reports whether a value is a known colour ID.
Edge cases:

- Red -> name `Red`, symbol `●`, symbol description `filled circle`
- Blue -> name `Blue`, symbol `▲`, symbol description `filled triangle`
- Green -> name `Green`, symbol `■`, symbol description `filled square`
- Yellow -> name `Yellow`, symbol `★`, symbol description `filled star`
- Purple -> name `Purple`, symbol `◆`, symbol description `filled diamond`
- Unknown value -> `isColourId` returns `false`

Errors:

- None

### DIFFICULTY_IDS, DIFFICULTY_PRESETS, DifficultyId, and isDifficultyId

Signature: `DIFFICULTY_IDS: readonly DifficultyId[]`, `DIFFICULTY_PRESETS: Readonly<Record<DifficultyId, DifficultyPreset>>`, `type DifficultyId = 'easy' | 'normal' | 'hard'`, and `isDifficultyId(value: unknown): value is DifficultyId`
Serves: CON-14, CON-15, SYS-3, SYS-4, SYS-8, SYS-28, SYS-42
Uses: None
Does: Defines the three presets in display order, each preset's fixed colour list, and the guard for a known preset.
Edge cases:

- Easy -> Red, Blue, and Green, 3 colours
- Normal -> Red, Blue, Green, and Yellow, 4 colours
- Hard -> Red, Blue, Green, Yellow, and Purple, 5 colours
- Unknown value -> `isDifficultyId` returns `false`

Errors:

- None

### BOARD_WIDTH, BOARD_CELL_COUNT, CellIndex, rowOf, and columnOf

Signature: `const BOARD_WIDTH = 10`, `const BOARD_CELL_COUNT = 100`, `type CellIndex = number`, `rowOf(index: CellIndex, width: number): number`, and `columnOf(index: CellIndex, width: number): number`
Serves: CON-14, CON-15, SYS-4, SYS-28, SYS-42
Uses: None
Does: Names the fixed board size and converts a reading-order cell index to a zero-based row or column.
Edge cases:

- Index 0 -> row 0 and column 0
- Index 9 with width 10 -> row 0 and column 9
- Index 10 with width 10 -> row 1 and column 0
- Index 99 with width 10 -> row 9 and column 9

Errors:

- None -> the caller supplies an index inside the board

### createGame

Signature: `createGame(options: NewGameOptions): GameState`
Serves: CON-14, CON-15, SYS-3, SYS-4, SYS-42
Uses: CON-17 (draws each tile's colour from the preset's colour set)
Does: Creates a 10 by 10 board with every cell filled from the preset's colours, score 0, 100 tiles left, the chosen difficulty, the generator state that follows the board, and at least one group of 2 or more same-colour tiles that touch on a side.
Edge cases:

- Easy, Normal, or Hard -> the board uses only that preset's 3, 4, or 5 colours
- A full board without a side-touching same-colour group -> discarded, and the next 100 cells are drawn from the following generator state
- Same seed and difficulty -> the same board, tiles left, and generator state on the browser and the server
- Every starting board -> exactly 100 filled cells and at least one side-touching same-colour group

Errors:

- Difficulty is not a known ID -> the TypeScript type prevents the call; at the server boundary the options schema returns `invalid-options`

### parseGameState

Signature: `parseGameState(stored: unknown): GameState`
Serves: CON-14, CON-15, SYS-4, SYS-8, SYS-28
Uses: CON-16 (stored field checks, unknown field check, and whole-number limits), CON-17 (`isRandomState`)
Does: Checks an upgraded stored value and returns the typed Colour Game state.
Edge cases:

- Valid saved state -> returns the typed state without adding unrelated fields
- Unknown field -> fails naming that field
- A board that is not exactly 100 cells, or a cell that is not a known colour ID -> fails with the first problem
- Score that is negative or fractional, tiles left that is not a whole number from 0 to 100, or tiles left that differs from the filled cell count -> fails
- Unknown difficulty or a random state that is not a whole number from 0 to 4294967295 -> fails

Errors:

- Any invalid stored value -> throws `InvalidGameStateError` naming the first problem

### summarizeGame

Signature: `summarizeGame(state: GameState): ColourGameSummary`
Serves: CON-14, CON-15, SYS-3, SYS-4, SYS-8, SYS-28
Uses: None
Does: Returns the score, the difficulty as the category, and exactly the tiles-left fact for a save slot or result.
Edge cases:

- Any valid state -> returns `{ score, category: difficulty, details: { tilesLeft } }`

Errors:

- None

### parseSummaryDetails

Signature: `parseSummaryDetails(stored: unknown): ColourGameSummaryDetails`
Serves: CON-15, SYS-8
Uses: CON-16 (stored field checks, unknown field check, and whole-number limits)
Does: Checks stored summary details and returns exactly the tiles-left fact.
Edge cases:

- `tilesLeft` is a whole number from 0 to 100 and no other field is present -> returns `{ tilesLeft }`
- Extra field -> fails naming it
- Missing, negative, fractional, above 100, or string `tilesLeft` -> fails

Errors:

- Any invalid value -> throws `InvalidSummaryDetailsError` naming the first problem

### GAME_STATE_UPGRADES, SUMMARY_DETAILS_UPGRADES, CURRENT_GAME_STATE_VERSION, and CURRENT_SUMMARY_DETAILS_VERSION

Signature: `GAME_STATE_UPGRADES: readonly StoredFormatUpgrade[] = []`, `SUMMARY_DETAILS_UPGRADES: readonly StoredFormatUpgrade[] = []`, `const CURRENT_GAME_STATE_VERSION = 1`, and `const CURRENT_SUMMARY_DETAILS_VERSION = 1`
Serves: CON-15, SYS-4, SYS-8
Uses: CON-16 (`StoredFormatUpgrade`)
Does: Holds the append-only upgrade chains and the current format versions for saved states and result details.
Edge cases:

- Version 1 value -> used unchanged because both upgrade lists are empty
- An upgraded value -> every step is applied in order before `parseGameState` or `parseSummaryDetails` checks it
- A newer stored version -> the server reports the value as broken before a check runs

Errors:

- None -> an upgrade function that throws is reported by the server as a broken stored value

### NewGameOptions

Fields:

- `difficulty`: `DifficultyId` - the chosen preset
- `seed`: `number` - the caller's seed, turned into the first generator state

### ColourDefinition and DifficultyPreset

Fields:

- `ColourDefinition`: `id: ColourId`, `name: string`, `symbol: string`, and `symbolLabel: string` - the fixed colour identity
- `DifficultyPreset`: `colours: readonly ColourId[]` - the fixed colours in play for that difficulty

### GameState and CellIndex

Fields:

- `GameState`: `cells: readonly ColourId[]`, `score: number`, `tilesLeft: number`, `difficulty: DifficultyId`, and `randomState: RandomState`
- `CellIndex`: `number` - position in reading order starting at 0

### ColourGameSummary and ColourGameSummaryDetails

Fields:

- `ColourGameSummary`: `score: number`, `category: DifficultyId`, and `details: ColourGameSummaryDetails`
- `ColourGameSummaryDetails`: `tilesLeft: number`

## OWNED DATA

### Colour set and difficulty presets

```ts
export const COLOUR_DEFINITIONS = {
  red: { id: 'red', name: 'Red', symbol: '●', symbolLabel: 'filled circle' },
  blue: { id: 'blue', name: 'Blue', symbol: '▲', symbolLabel: 'filled triangle' },
  green: { id: 'green', name: 'Green', symbol: '■', symbolLabel: 'filled square' },
  yellow: { id: 'yellow', name: 'Yellow', symbol: '★', symbolLabel: 'filled star' },
  purple: { id: 'purple', name: 'Purple', symbol: '◆', symbolLabel: 'filled diamond' },
} as const;

export const DIFFICULTY_PRESETS = {
  easy: { colours: ['red', 'blue', 'green'] },
  normal: { colours: ['red', 'blue', 'green', 'yellow'] },
  hard: { colours: ['red', 'blue', 'green', 'yellow', 'purple'] },
} as const;
```

Holds the five fixed colour identities and the three preset colour lists, so every tile, legend, and accessible name uses the same colour name and symbol (`SYS-42`).

### Colour Game state

```ts
export interface GameState {
  readonly cells: readonly ('red' | 'blue' | 'green' | 'yellow' | 'purple')[];
  readonly score: number;
  readonly tilesLeft: number;
  readonly difficulty: 'easy' | 'normal' | 'hard';
  readonly randomState: number;
}
```

Holds the whole Colour Game save as plain JSON: the fixed 10 by 10 board in reading order, score, tiles left, difficulty, and the seeded generator state (`SYS-3`, `SYS-4`, `SYS-8`, `SYS-28`, `SYS-42`).

### Colour Game summary details

```ts
export type ColourGameSummaryDetails = {
  readonly tilesLeft: number;
};
```

Holds the one fact stored beside a Colour Game save. The difficulty is carried as the summary category, so the details stay exactly `tilesLeft` (`SYS-3`, `SYS-8`, `SYS-28`).

### Stored format versions

```ts
export const GAME_STATE_UPGRADES: readonly StoredFormatUpgrade[];
export const SUMMARY_DETAILS_UPGRADES: readonly StoredFormatUpgrade[];
export const CURRENT_GAME_STATE_VERSION = 1;
export const CURRENT_SUMMARY_DETAILS_VERSION = 1;
```

Holds the append-only upgrade chain for saved states and summary details, so an older record is upgraded before checking and a newer one is reported as broken (`SYS-8`).

## UNIT TESTS

- board: reports a fixed 10 by 10 board of 100 reading-order cells and converts index 0, 9, 10, and 99 to the expected row and column
- colour-set: defines the five colours with unique names, symbols, and symbol descriptions, and reports a known and an unknown colour ID
- difficulty: lists Easy, Normal, and Hard in order with 3, 4, and 5 fixed colours, and reports a known and an unknown difficulty
- new-game: creates a 10 by 10 board with every cell filled from the preset's colours, score 0, 100 tiles left, the chosen difficulty, and the generator state that follows the board
- new-game: gives the same board, tiles left, and generator state for the same seed and difficulty on the browser and the server
- new-game: keeps at least one side-touching group of 2 or more same-colour tiles on every starting board across many seeds on each preset
- parse-game-state: accepts a valid saved state and rejects an unknown field, a board that is not 100 cells, an unknown colour, bad score or tiles left, an unknown difficulty, and an invalid random state
- summary: returns the score, the difficulty as the category, and exactly `tilesLeft`, and accepts 0 to 100 while rejecting a missing, extra, negative, fractional, or string tiles-left fact
- stored-format-upgrades: keeps a version 1 state and version 1 details unchanged and reports both current format versions as 1
