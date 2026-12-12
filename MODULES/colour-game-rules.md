# Colour Game Rules

Component: Colour Game Rules in `ARCHITECTURE.md`

## MODULES

- `game-id`: Exports the single game ID used by the server registry, browser registry, and every game URL. Public.
- `colour-set`: Defines the five colour IDs with their fixed colour name, symbol, and symbol description, and the guard for a known colour. Public.
- `difficulty`: Defines the Easy, Normal, and Hard preset IDs in order, each preset's fixed colour list, and the guard for a known difficulty. Public.
- `board`: Defines the fixed 10 by 10 board, the reading-order cell index, the row and column conversions, and the tile fall and empty-column close. Public.
- `group`: Finds the side-connected same-colour group that contains one cell. Public.
- `scoring`: Computes the points for a popped group and the clear bonus for a finished board. Public.
- `pop`: Applies the pop move, removes the group, collapses the board, and scores the pop. Public.
- `move`: Defines every Colour Game move and dispatches it to its rule. Public.
- `game-over`: Reports whether no two same-colour tiles touch on a side. Public.
- `game-state`: Defines the complete stored game state, including the empty cells a pop leaves behind. Public.
- `new-game`: Creates a starting board from a difficulty and seed. Public.
- `starting-board`: Fills the board from the preset's colour set and keeps drawing until at least one side-touching same-colour group exists. Private.
- `parse-game-state`: Checks an upgraded stored game state, including empty cells and their count, and returns it typed or throws. Public.
- `summary`: Builds and checks the score, category, and detail fields used for Colour Game save slots. Public.
- `stored-format-upgrades`: Holds the append-only state and summary detail upgrade lists and the current format versions. Public.
- `index`: Re-exports the public game rules from `@local/colour-game`. Public.

M9 adds this workspace and these modules. It covers only the board, difficulty, saved state, and save summary. Group selection, pops, tile falls, scoring, game over, and moves are not part of this milestone.

M10 adds `group`, `scoring`, `pop`, `move`, and `game-over`, and widens the stored state so a cell can be empty after a pop. The stored format version stays 1 because a save written before M10 is an all-filled board that the widened check still accepts, and a popped board only adds empty cells to the same JSON shape. Starting boards, difficulty presets, colour identities, and save summaries are unchanged by M10.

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

### BOARD_WIDTH, BOARD_CELL_COUNT, CellIndex, rowOf, columnOf, and collapseBoard

Signature: `const BOARD_WIDTH = 10`, `const BOARD_CELL_COUNT = 100`, `type CellIndex = number`, `rowOf(index: CellIndex, width: number): number`, `columnOf(index: CellIndex, width: number): number`, and `collapseBoard(cells: readonly (ColourId | null)[], width: number): readonly (ColourId | null)[]`
Serves: CON-14, CON-15, SYS-4, SYS-28, SYS-42, SYS-44
Uses: None
Does: Names the fixed board size, converts a reading-order cell index to a zero-based row or column, and collapses a board after a pop so the remaining tiles fall and empty columns close.
Edge cases:

- Index 0 -> row 0 and column 0
- Index 9 with width 10 -> row 0 and column 9
- Index 10 with width 10 -> row 1 and column 0
- Index 99 with width 10 -> row 9 and column 9
- A column with empty cells above filled tiles -> its filled tiles fall to the bottom in their top-to-bottom order
- One or more fully empty columns -> they close and every column to their right moves left, while the board keeps 100 cells with empty columns padded on the right

Errors:

- None -> the caller supplies an index inside the board
- The cell count is not a whole number of rows or the width is below 1 -> throws `RangeError` because the board shape is impossible

### findTileGroup

Signature: `findTileGroup(cells: readonly (ColourId | null)[], index: CellIndex): TileGroup | null`
Serves: CON-14, CON-15, SYS-43
Uses: None
Does: Returns the tiles of the same colour that touch the selected tile on a side and reach it through further side-touching tiles, in reading order, or `null` when the selected cell is empty.
Edge cases:

- A tile with same-colour neighbours above, below, left, or right -> every connected tile is included transitively
- Diagonal neighbours -> never included, even when their colour matches
- A tile with no same-colour side neighbour -> returns a one-tile group
- Empty cell -> returns `null`
- Group indexes -> sorted in reading order and each tile appears once

Errors:

- Index outside 0 to 99 -> throws `RangeError` naming the index, because the caller must supply a board cell

### groupPoints and clearBonus

Signature: `groupPoints(tileCount: number): number` and `clearBonus(tilesLeft: number): number`
Serves: CON-14, CON-15, SYS-45
Uses: None
Does: Returns `5 * tileCount * (tileCount - 1)` for a popped group, and `100 * (10 - tilesLeft)` when a finished game leaves fewer than 10 tiles, or 0 when it leaves 10 or more.
Edge cases:

- Group of 2, 3, 4, 5, or 10 tiles -> 10, 30, 60, 100, or 450 points
- Group of 0 or 1 tile -> 0 points
- Finished board with 0, 4, or 9 tiles left -> 1000, 600, or 100 bonus points
- Finished board with 10, 12, or 100 tiles left -> 0 bonus points

Errors:

- A fractional or negative count, or a negative, fractional, or above-100 tiles-left value -> throws `RangeError` because the value cannot describe a board

### applyPop

Signature: `applyPop(state: GameState, index: CellIndex): PopResult`
Serves: CON-14, CON-15, SYS-29, SYS-43, SYS-44, SYS-45
Uses: `findTileGroup` (the selected group), `groupPoints` and `clearBonus` (scoring), `collapseBoard` (tile fall and column close), `isGameOver` (finish check)
Does: Pops the side-connected group that contains the selected tile, removes its tiles, collapses the board, adds the group points and, when the pop ends the game, the clear bonus, and reports the popped tiles, points, clear bonus, and game over state.
Edge cases:

- Group of 2 or more tiles -> removes exactly that group and leaves every other tile
- Remaining tiles -> fall in their columns and fully empty columns close before the score is reported
- Score and tiles left -> updated from the pop; the difficulty and generator state stay unchanged
- Pop that leaves 0 tiles -> game over with a 1000 point clear bonus
- Pop that leaves 1 to 9 tiles and no side-touching pair -> game over with the matching clear bonus
- Pop that leaves 10 or more tiles and still leaves a side-touching pair -> game continues with no clear bonus
- Pop that leaves 10 or more tiles with no side-touching pair -> game over with no clear bonus
- Empty cell -> `{ accepted: false, reason: 'empty-cell' }` with the state unchanged
- Tile whose group has one tile, including a tile with only diagonal same-colour neighbours -> `{ accepted: false, reason: 'isolated-tile' }` with the state unchanged
- Index that is not a whole number, or is outside 0 to 99 -> `{ accepted: false, reason: 'cell-out-of-range' }` with the state unchanged

Errors:

- None -> every refusal is returned as a value and the state is never changed by a refused pop

### applyMove

Signature: `applyMove(state: GameState, move: ColourGameMove): MoveResult`
Serves: CON-14, CON-15, SYS-29
Uses: `applyPop` (the pop move)
Does: Applies the one Colour Game move, a pop at a selected tile index, and returns the accepted pop result or its refusal reason.
Edge cases:

- `{ type: 'pop', index }` -> applies the pop at that tile
- Empty cell, isolated tile, or an index outside 0 to 99 -> returns `empty-cell`, `isolated-tile`, or `cell-out-of-range` with the state unchanged

Errors:

- None -> every refusal is returned as a value and the state is never changed by a refused move

### isGameOver

Signature: `isGameOver(state: Pick<GameState, 'cells'>): boolean`
Serves: CON-14, CON-15, SYS-45
Uses: None
Does: Reports that a game is over when no tiles remain or when no two tiles of the same colour touch on a side.
Edge cases:

- No tiles left -> `true`
- A board where same-colour tiles meet only diagonally -> `true`
- At least one same-colour pair touches on a side, including across different columns and rows -> `false`

Errors:

- None -> the board length is checked when the state is parsed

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
Does: Checks an upgraded stored value and returns the typed Colour Game state, where a cell is either a known colour or empty.
Edge cases:

- Valid saved state, including a board with empty cells left by a pop -> returns the typed state without adding unrelated fields
- Unknown field -> fails naming that field
- A board that is not exactly 100 cells, or a cell that is neither a known colour ID nor `null` -> fails with the first problem
- Score that is negative or fractional, tiles left that is not a whole number from 0 to 100, or tiles left that differs from the count of filled cells -> fails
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

### TileGroup, PopResult, ColourGameMove, MoveResult, GameState, and CellIndex

Fields:

- `TileGroup`: `colour: ColourId` and `indexes: readonly CellIndex[]` - one side-connected same-colour group in reading order
- `PopResult`: `{ accepted: true; state: GameState; poppedIndexes: readonly CellIndex[]; pointsEarned: number; clearBonus: number; gameOver: boolean } | { accepted: false; reason: 'cell-out-of-range' | 'empty-cell' | 'isolated-tile' }` - the popped group and its outcome, or the refusal
- `ColourGameMove`: `{ readonly type: 'pop'; readonly index: CellIndex }` - the one move a player can make
- `MoveResult`: the same accepted or refused shape as `PopResult`
- `GameState`: `cells: readonly (ColourId | null)[]`, `score: number`, `tilesLeft: number`, `difficulty: DifficultyId`, and `randomState: RandomState`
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
  readonly cells: readonly ('red' | 'blue' | 'green' | 'yellow' | 'purple' | null)[];
  readonly score: number;
  readonly tilesLeft: number;
  readonly difficulty: 'easy' | 'normal' | 'hard';
  readonly randomState: number;
}
```

Holds the whole Colour Game save as plain JSON: the fixed 10 by 10 board in reading order with empty cells after a pop, score, tiles left, difficulty, and the seeded generator state (`SYS-3`, `SYS-4`, `SYS-5`, `SYS-8`, `SYS-28`, `SYS-29`, `SYS-42`, `SYS-44`).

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

Holds the append-only upgrade chain for saved states and summary details, so an older record is upgraded before checking and a newer one is reported as broken (`SYS-8`). M10 keeps both versions at 1: a pre-M10 save is an all-filled board that the widened check accepts, and a popped board only adds empty cells to the same JSON shape.

## UNIT TESTS

- board: reports a fixed 10 by 10 board of 100 reading-order cells and converts index 0, 9, 10, and 99 to the expected row and column
- colour-set: defines the five colours with unique names, symbols, and symbol descriptions, and reports a known and an unknown colour ID
- difficulty: lists Easy, Normal, and Hard in order with 3, 4, and 5 fixed colours, and reports a known and an unknown difficulty
- new-game: creates a 10 by 10 board with every cell filled from the preset's colours, score 0, 100 tiles left, the chosen difficulty, and the generator state that follows the board
- new-game: gives the same board, tiles left, and generator state for the same seed and difficulty on the browser and the server
- new-game: keeps at least one side-touching group of 2 or more same-colour tiles on every starting board across many seeds on each preset
- parse-game-state: accepts a valid saved state and a board with empty cells left by a pop, and rejects an unknown field, a board that is not 100 cells, an unknown colour, a cell that is neither a colour nor empty, bad score or tiles left, a tiles-left count that differs from the filled cells, an unknown difficulty, and an invalid random state
- group: finds a side-connected same-colour group in every direction, includes every tile reachable through further side neighbours, and lists the indexes in reading order
- group: stops at different colours and diagonals, reports a tile with no same-colour side neighbour as a one-tile group, and returns null for an empty cell
- group: throws for an index outside 0 to 99
- scoring: awards 10, 30, 60, 100, and 450 points for groups of 2, 3, 4, 5, and 10 tiles, and 0 for a group of 0 or 1
- scoring: awards 1000, 600, and 100 clear-bonus points when 0, 4, and 9 tiles remain, and no bonus when 10 or more remain
- scoring: throws for a negative or fractional group count and a negative, fractional, or above-100 tiles-left value
- board: falls remaining tiles in each column to the bottom without changing their top-to-bottom order
- board: closes one empty column and several empty columns in the same pop, moves the columns to their right left, pads the right edge, and keeps 100 cells
- board: throws for a cell count that is not a whole number of rows and for a width below 1
- pop: pops a group of 2 or more tiles, removes exactly that group, awards its points, updates the score and tiles left, and leaves the difficulty and generator state unchanged
- pop: adds the clear bonus when the pop ends the game with fewer than 10 tiles, adds none when the game ends with 10 or more tiles, and adds none when the game continues
- pop: refuses an empty cell as `empty-cell`, a one-tile group as `isolated-tile`, and an index outside 0 to 99 as `cell-out-of-range`, without changing the state
- game-over: reports false while a same-colour pair touches on a side, true when no tiles remain, and true when same-colour tiles meet only diagonally
- move: applies a pop move through the pop rule and returns the accepted state or the refusal reason, including `cell-out-of-range`
- summary: returns the score, the difficulty as the category, and exactly `tilesLeft`, and accepts 0 to 100 while rejecting a missing, extra, negative, fractional, or string tiles-left fact
- stored-format-upgrades: keeps a version 1 state and version 1 details unchanged and reports both current format versions as 1
