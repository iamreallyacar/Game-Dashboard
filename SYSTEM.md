# System design

## BEHAVIOR

### SYS-1: Dashboard and page navigation

Serves: REQ-1, REQ-1.1, REQ-1.2, REQ-1.3, REQ-1.4

The dashboard lists the Number Game, the Block Game, and the Colour Game with a name and a short description, and every page links back to the dashboard through the site title.

Check:

- Input: open `/` in a 360 by 640 CSS-pixel phone portrait viewport.
- Expected: the page lists `Number Game`, `Block Game`, and `Colour Game`, each with a name and a short description; selecting each game opens `/games/number-game`, `/games/block-game`, or `/games/colour-game`; selecting the site title returns to `/`; the page needs no sideways scrolling and every control is reachable.
- Input: open `/games/number-game`, `/games/block-game`, and `/games/colour-game` in a 360 by 640 CSS-pixel phone portrait viewport.
- Expected: all three pages load, a finger selects cells in the Number Game, drags or selects shapes in the Block Game, and selects tiles in the Colour Game, every control is reachable, and no page needs sideways scrolling.
- Input: open `/games/number-game`, `/games/block-game`, and `/games/colour-game` in a 1280 by 800 laptop viewport.
- Expected: all three pages load, a mouse selects cells, shapes, and tiles, and no page needs sideways scrolling.
- Error: open `/games/unknown-game` -> the not-found page appears with a link to the dashboard.

### SYS-2: Player IDs without passwords

Serves: REQ-2, REQ-2.1, REQ-2.2, REQ-2.3, REQ-2.4

A player creates an identity by typing a name, and that identity is shared by all three games and visible from every device without a password. A player ID is 1 to 24 characters: letters or digits in any language, `_`, `.`, or `-`, with single spaces between words and no leading or trailing space. Letter case does not make an ID different.

Check:

- Input: type `Sam` and confirm on device A, then open the player list on device B.
- Expected: `Sam` is created, appears in all three game pages, and can be picked on device B without a password.
- Input: with `Sam` stored, try to create `sam`.
- Expected: the name is refused and no second player ID is created.
- Input: with `Élodie` stored, try to create `élodie`.
- Expected: the name is refused as already in use.
- Error: try to create an empty name, ` Sam`, `Sam  Lee`, or a 25-character name -> the name is refused and the player list does not change.

### SYS-3: Game page, save slots, and starting a game

Serves: REQ-3, REQ-3.1, REQ-3.2, REQ-3.3, REQ-3.4, REQ-3.5, REQ-3.6, REQ-3.7, REQ-3.8, REQ-3.9

A game page shows its leaderboard and its save slots together, and selecting an empty slot starts a new game after the player picks an identity and any game options.

Check:

- Input: open the Number Game page when slot 1 holds Sam at stage 4 with 1250 points on Normal and slot 2 is empty.
- Expected: the leaderboard and the slot list appear on the same page; slot 1 shows Sam, 1250 points, stage 4, Normal, and the last played time; slot 2 shows Empty and a New Game control.
- Input: select empty slot 2, pick Sam, pick Easy, and confirm.
- Expected: a new Number Game starts in slot 2 for Sam on Easy.
- Input: select an empty slot and type a new name `Alex`.
- Expected: Alex is created and picked for the new game.
- Input: select an empty Block Game slot and pick Sam.
- Expected: a new Block Game starts in that slot for Sam with no extra game options.
- Input: open the Colour Game page when slot 1 holds Sam at 1450 points with 37 tiles left on Normal and slot 2 is empty.
- Expected: slot 1 shows Sam, 1450 points, 37 tiles left, Normal, and the last played time; slot 2 shows Empty and a New Game control.
- Input: select an empty Colour Game slot, pick Sam, pick Hard, and confirm.
- Expected: a new Colour Game starts in that slot for Sam on Hard.
- Input: open any game page on a new installation.
- Expected: exactly 10 save slots are listed.
- Error: select a slot that another request filled first -> the page says the slot is already in use and no game is replaced.

### SYS-4: Continue a saved game on any device

Serves: REQ-4, REQ-4.1, REQ-4.2, REQ-4.3, REQ-4.4, REQ-4.5, REQ-22.5

Any device can open a used save slot and continue the exact game that was left there, whoever started it.

Check:

- Input: slot 1 holds a Normal Number Game for Sam at stage 4 with 1250 points, 3 Add Numbers uses left, Reshuffle unused, and a known board; open slot 1 on a laptop.
- Expected: the board, stage 4, 1250 points, Sam, 3 Add Numbers uses, and 1 Reshuffle use are shown.
- Input: make a move on a phone, wait for it to save, then open the same save on a laptop.
- Expected: the laptop shows the board after that move.
- Input: let a different player open Sam's save.
- Expected: the game opens and still names Sam as its player.
- Input: Sam's save in slot 1 on a phone has reached stage 3 with 1200 points and has used Reshuffle; open slot 1 on a laptop.
- Expected: the game continues at stage 3 with 1200 points and Reshuffle shows no uses left.
- Input: a used Block Game slot shows Sam, 420 points, and 17 lines cleared.
- Expected: the slot shows Sam, 420 points, 17 lines cleared, and the last played time; opening it continues the same board, score, hand, and streak.
- Input: slot 1 holds a Colour Game for Sam on Normal with 1450 points, 37 tiles left, and a red tile at row 1 column 1; open slot 1 on a laptop.
- Expected: the game continues with the red tile at row 1 column 1, 1450 points, 37 tiles left, and Normal.
- Error: open a play link whose save id is no longer the save in that slot -> no game opens and the game over notice offers the save slots and the dashboard.

### SYS-5: Save automatically and report failures

Serves: REQ-5, REQ-5.1, REQ-5.2, REQ-5.3, REQ-5.4, REQ-5.5

Every move is saved without a save button, and a failed save is reported and retried without losing the open game.

Check:

- Input: clear a pair in the Number Game, use Add Numbers, use Reshuffle, or clear a stage.
- Expected: the new board, score, stage, and remaining action uses are saved without any save action.
- Input: place a Block Game shape.
- Expected: the board, score, hand, streak, and lines cleared are saved without any save action.
- Input: pop a group of 3 tiles in a Colour Game.
- Expected: the board after the pop, the score, the tiles left, and the difficulty preset are saved without any save action; a first selection that pops nothing is not saved.
- Input: make a move while the shared saves are unreachable, then restore the connection.
- Expected: the game stays open, says the move could not be saved, retries after 1 second, then 2, 5, and 10 seconds, and repeats the 10-second wait until a retry succeeds; after success the failure message disappears.
- Error: a network or server failure shows the banner `Your last move could not be saved: <message>` and `Trying again. Keep this page open so no moves are lost.`, and no reload is offered.
- Error: when a device that no longer holds a save next submits a move, it shows `This game was opened on another device, so this device stopped saving it.` with `Continue here` and `Dashboard`; `Continue here` reloads the save and takes the lock.
- Error: a save that ended or was replaced shows `This game has ended or was replaced by a new game in the same slot, so this device stopped saving it.` with `Save Slots` and `Dashboard`, and no reload.
- Error: a move the server refuses as out of sync shows `The server did not accept the last move: <message>` and `Reload the game to continue from the last saved move.` with `Reload game` and `Dashboard`.

### SYS-6: Hand a save to the device that opened it most recently

Serves: REQ-6, REQ-6.1, REQ-6.2, REQ-6.3, REQ-6.4

Only the device that opened a save most recently may save moves to it, so two devices cannot overwrite each other. The earlier device is not notified in the background; it learns that the game was opened elsewhere when it next submits a move.

Check:

- Input: open slot 1 on a phone, then open the same save on a laptop.
- Expected: the laptop holds the save; the phone is not notified at that moment; when the phone next submits a move, the server returns 409 `opened-elsewhere`, the move is not applied, and the phone shows the opened-elsewhere notice.
- Input: after the phone is refused, make another move on the phone.
- Expected: the move is not saved and the opened-elsewhere notice stays.
- Input: with the laptop holding the save, select slot 1 on the phone again.
- Expected: the phone now holds the save; the laptop is not notified at that moment; when the laptop next submits a move, the server returns 409 `opened-elsewhere` and the laptop shows the notice.
- Input: while the phone holds a save, open the slot list on a laptop without selecting that save.
- Expected: the phone still holds the save.
- Error: a move from a device that does not hold the save -> 409 `opened-elsewhere`, and the move is not applied.

### SYS-7: Delete saves and follow old links safely

Serves: REQ-7, REQ-7.1, REQ-7.2, REQ-7.3, REQ-7.4, REQ-7.5

Deleting a save empties only that slot, and an old link can never open, change, or delete a newer game in the same slot.

Check:

- Input: delete slot 1 after confirming the deletion.
- Expected: slot 1 becomes empty and every other slot keeps its game.
- Input: delete a save that another device holds.
- Expected: the save is deleted, the slot becomes empty, and the other device's next move is refused as save-gone.
- Input: open an old play link for a game that ended, was deleted, or was replaced in its slot.
- Expected: no game opens, no data changes, the device lock does not move, and the page offers the save slots and the dashboard without a reload control.
- Input: open an old link that names only a slot.
- Expected: no game opens and the page offers the save slots and the dashboard.
- Input: use a stale slot list to delete the older game after slot 1 has received a newer game.
- Expected: the newer game is not deleted and the player is told the save has changed.
- Error: delete or open a save whose id no longer matches the slot -> 410 `save-gone`, and nothing changes.

### SYS-8: Show broken saves and unreadable scores without hiding the rest

Serves: REQ-4.1, REQ-8, REQ-8.1, REQ-8.2, REQ-8.3

One unreadable record never hides the other records: a broken save still appears so it can be deleted, and an unreadable high score is left out while readable results stay in order. Corrupted, older-version, or newer-version records are set up by placing a fixture data file in `DATA_DIR` (see `SYS-33`) before starting the server.

Check:

- Input: slot 2 holds a save whose stored game state cannot be read, while slots 1 and 3 hold readable saves.
- Expected: the slot list returns all three slots; slot 2 is marked broken, has a save id and no summary, and slots 1 and 3 still show their player, score, details, and last played time.
- Input: delete the broken slot 2.
- Expected: slot 2 becomes empty and no other slot changes.
- Input: open the broken save or make a move on it with the device that holds its lock.
- Expected: the request returns 500 `broken-save`; the open does not move the lock and the move does not change the save.
- Input: one high score record has details `{"stage":"six","difficulty":"normal"}` while three readable records exist.
- Expected: the leaderboard leaves out the unreadable record and shows the three readable results in score order; personal bests use the best readable result for each category.
- Input: read a saved game or high score written by an older version of the same game.
- Expected: the older format is upgraded and shown normally; a format newer than the running version is treated as unreadable.
- Input: open an in-progress Number Game save written before Reshuffle existed.
- Expected: the save opens normally and is not marked broken; its board, score, stage, Add Numbers uses, and hints are unchanged, and Reshuffle shows 1 use available.
- Input: Number Game summary details contain stage 6 and difficulty Normal, Block Game details contain 17 lines cleared, or Colour Game details contain 4 tiles left.
- Expected: the details are readable. A Number Game summary must contain exactly `stage` (a whole number of 1 or more) and `difficulty` (`easy`, `normal`, or `hard`); a Block Game summary must contain exactly `linesCleared` (a whole number of 0 or more); a Colour Game summary must contain exactly `tilesLeft` (a whole number of 0 or more). An extra field makes a stored high score unreadable. A saved game is broken when its stored game state cannot be read or is newer than the server knows.
- Error: opening or moving a broken save -> 500 `broken-save`; deleting the same save -> 204 and the slot becomes empty.

### SYS-9: Compare results on leaderboards and personal bests

Serves: REQ-9, REQ-9.1, REQ-9.2, REQ-9.3, REQ-9.4, REQ-9.5, REQ-9.6, REQ-9.7, REQ-9.8, REQ-9.9, REQ-9.10, REQ-9.11

Each game page shows its best results and each player's best result per category, and finishing a game records exactly one result. The Number Game category IDs are `easy`, `normal`, and `hard`, labelled Easy, Normal, and Hard; the Block Game category ID is `standard`, labelled All games; the Colour Game category IDs are `easy`, `normal`, and `hard`, labelled Easy, Normal, and Hard.

Check:

- Input: the Number Game leaderboard holds Easy, Normal, and Hard results.
- Expected: results appear from highest score to lowest with player, score, stage, difficulty, and date; filtering to Hard leaves only Hard results, highest first; picking Sam shows Sam's best score for Easy, Normal, and Hard.
- Input: the Block Game leaderboard holds results.
- Expected: results show player, score, lines cleared, and date, and all results share the single `standard` category with no category filter.
- Input: Sam finishes a Number Game at stage 6 with 840 points on Normal.
- Expected: exactly one result lists Sam, 840 points, stage 6, Normal, and the finish date.
- Input: Sam finishes a Block Game with 420 points and 17 lines cleared.
- Expected: exactly one result lists Sam, 420 points, 17 lines cleared, and the finish date.
- Input: the Colour Game leaderboard holds Easy, Normal, and Hard results.
- Expected: results appear from highest score to lowest with player, score, tiles left or `board cleared`, difficulty, and date; filtering to Hard leaves only Hard results, highest first; picking Sam shows Sam's best score for Easy, Normal, and Hard.
- Input: Sam finishes a Colour Game with 2860 points, 4 tiles left, on Normal.
- Expected: exactly one result lists Sam, 2860 points, 4 tiles left, Normal, and the finish date.
- Input: a Colour Game result ends with 0 tiles left.
- Expected: its leaderboard row says `board cleared` in place of a tiles-left number.
- Error: request a category that the game does not have -> 400 `unknown-category`, and no results are returned.

### SYS-10: Play the Number Game board and make matches

Serves: REQ-10, REQ-10.1, REQ-10.2, REQ-10.3, REQ-10.4, REQ-10.5, REQ-10.6, REQ-10.7

The Number Game board is a 10-column grid of digits, a match clears two numbers that pair and can see each other, and every starting board can be cleared without Add Numbers.

Check:

- Input: start a Number Game.
- Expected: the first stage has 10 columns and 10 rows, every cell holds a digit from 1 to 9, and grid lines separate every row and column.
- Input: row 1 column 2 holds 3 and row 1 column 5 holds 7, with empty cells between them; select the 3 and then the 7.
- Expected: both cells become empty and the score rises by 10.
- Input: row 2 column 1 holds 4 and row 2 column 4 holds 4; select both.
- Expected: both clear and the score rises by 10.
- Input: row 3 column 2 holds 5 and row 3 column 6 holds 5; select both.
- Expected: both clear and the score rises by 10.
- Input: row 1 column 2 holds 3 and row 1 column 5 holds 6; select both.
- Expected: nothing clears, the selection resets, and both cells flash.
- Input: select one number, then select it again.
- Expected: it is deselected and nothing else changes.
- Input: start a new stage and play without Add Numbers.
- Expected: a sequence of valid matches exists that clears the whole board.
- Error: select two numbers that do not pair or select an empty cell -> nothing clears, the selection resets, and mismatched cells flash (selecting the same cell again deselects it in the UI; API `same-cell` refusals are covered in `SYS-29`).

### SYS-11: Match across rows, columns, diagonals, and reading order

Serves: REQ-11, REQ-11.1, REQ-11.2, REQ-11.3, REQ-11.4, REQ-11.5, REQ-11.6, REQ-11.7, REQ-11.8

Two numbers can pair across a row, a column, a diagonal, or the end of a row when every cell between them is empty. A diagonal means the row difference between the two cells equals their column difference.

Check:

- Input: row 2 column 1 holds 2 and row 2 column 4 holds 8, with empty cells between them; select both.
- Expected: they clear.
- Input: column 2 row 1 holds 3 and column 2 row 4 holds 7, with empty cells between them; select both.
- Expected: they clear.
- Input: row 1 column 1 holds 4 and row 3 column 3 holds 6, with row 2 column 2 empty; select both.
- Expected: they clear.
- Input: row 1 column 7 holds 3 and row 2 column 2 holds 7; row 1 columns 8 to 10 and row 2 column 1 are empty; select both.
- Expected: they clear because reading order passes from the end of row 1 into row 2.
- Input: row 1 column 1 holds 2 and row 3 column 3 holds 8, with 5 at row 2 column 2; select both.
- Expected: they do not clear and both cells flash.
- Input: row 1 column 1 holds 4 and row 1 column 3 holds 6, with 5 at row 1 column 2; select both.
- Expected: they do not clear.
- Input: row 1 column 7 holds 3 and row 2 column 2 holds 7, with 1 at row 1 column 9; select both.
- Expected: they do not clear.
- Input: row 1 column 1 holds 3 and row 1 column 2 holds 7 with no cell between them; select both.
- Expected: they clear.
- Error: a vertical or diagonal line that would leave the board stops at the edge and never wraps.

### SYS-12: Remove empty rows and score Number Game moves

Serves: REQ-12, REQ-12.1, REQ-12.2, REQ-15.2, REQ-15.10

A fully empty row disappears and the rows below move up, while gaps in a partly filled row stay where they are.

Check:

- Input: row 2 holds its last two numbers at columns 1 and 10; clear both.
- Expected: row 2 disappears and every row below it moves up one.
- Input: row 3 holds numbers only at columns 1, 2, and 10; clear a pair in row 5.
- Expected: the numbers in row 3 stay at columns 1, 2, and 10.
- Input: clear a pair that removes one empty row.
- Expected: the score rises by 60, which is 10 for the pair and 50 for the row, and the floating points show +60.
- Input: clear a pair that removes two empty rows.
- Expected: the score rises by 110 and the floating points show +110.
- Error: None.

### SYS-13: Add Numbers at the end of the board

Serves: REQ-12.3, REQ-12.4, REQ-12.5, REQ-12.6, REQ-12.7, REQ-12.8

Add Numbers sits below the board and shows how many uses remain. It adds digits after the last number in reading order, using only digits still on the board: half the remaining numbers rounded up, at least 10, plus 1 when needed so the combined count of each pairing set (1s with 9s, 2s with 8s, 3s with 7s, 4s with 6s, and 5s alone) ends even. For a 20-number board, the five pairing totals sum to an even number, so it always adds exactly 10 digits.

Check:

- Input: 20 numbers are on the board and Add Numbers has 5 uses left; press Add Numbers.
- Expected: 10 new digits from 1 to 9 are placed right after the last number, filling the rest of its row and then new rows below; 4 uses remain.
- Input: a 20-number board has an even total in each pairing set and its last number is 3; press Add Numbers.
- Expected: 10 digits are added; the first added digit is 3 or 7 and pairs with the last 3; after the press the 1s-and-9s, 2s-and-8s, 3s-and-7s, 4s-and-6s, and 5s totals are all even.
- Input: a 19-number board has an odd total only in the 1s-and-9s pairing set; press Add Numbers.
- Expected: 11 digits are added; after the press the 1s-and-9s, 2s-and-8s, 3s-and-7s, 4s-and-6s, and 5s totals are all even.
- Input: Add Numbers has no uses left; press it.
- Expected: the control is disabled, shows no uses left, and the board does not change.
- Input: every 3 has been cleared from the board; use Add Numbers later in the same stage, then start the next stage.
- Expected: no 3 is added in that stage, and 3s can appear again in the next stage.
- Input: the board still holds numbers, no pair has line of sight, and Add Numbers has 1 use left; press Add Numbers.
- Expected: at least one pair with line of sight exists after the press.
- Input: start a new stage on Normal.
- Expected: Add Numbers shows 5 uses, the full count for Normal.
- Input: the board holds 10 rows and Add Numbers adds numbers past the last row.
- Expected: new rows appear below the board and the player can scroll down to reach them.
- Error: use Add Numbers with no uses left -> the move is refused with `no-uses-left` and the board does not change.

### SYS-14: Choose a Number Game difficulty and use hints

Serves: REQ-13, REQ-13.1, REQ-13.2, REQ-13.3, REQ-13.4, REQ-13.5, REQ-13.6, REQ-12.7

The Number Game offers Easy, Normal, and Hard, each with its own Add Numbers uses, hint allowance, and opening pair range. Every starting board can be cleared without Add Numbers and begins with the opening pair count for its preset.

Check:

- Input: start a new Number Game.
- Expected: Easy, Normal, and Hard are offered.
- Input: start a stage on Easy.
- Expected: Add Numbers has 8 uses, hints are unlimited, and a starting board has 5 or 6 pairs with line of sight.
- Input: start a stage on Normal.
- Expected: Add Numbers has 5 uses, hints are 3, and a starting board has 3 or 4 pairs with line of sight.
- Input: start a stage on Hard.
- Expected: Add Numbers has 3 uses, no hint control is shown, and a starting board has 1 or 2 pairs with line of sight.
- Input: on Normal with 3 hints, ask for a hint.
- Expected: one valid pair is highlighted and 2 hints remain.
- Input: start a new stage.
- Expected: Add Numbers uses and hints return to the full count for the difficulty.
- Input: start a stage on any preset.
- Expected: the board can be cleared without Add Numbers and has the opening pair count for that preset.
- Error: ask for a hint with no hints left -> no hint is shown and nothing changes; ask for a hint when no pair exists -> no hint use is spent.

### SYS-15: Clear Number Game stages and finish a game

Serves: REQ-14, REQ-14.1, REQ-14.2, REQ-14.3, REQ-14.4, REQ-14.5, REQ-14.6, REQ-14.7, REQ-14.8, REQ-14.9, REQ-14.10, REQ-14.11, REQ-14.12

Clearing every number advances to the next stage with a stage bonus of 500 multiplied by the stage number just cleared, and the game ends only when no pair is left and both Add Numbers and Reshuffle are used up.

Check:

- Input: stage 1 has one pair left; clear it.
- Expected: the board empties, the game does not end, the score rises by 500 for the stage, and stage 2 starts with a full board.
- Input: clear stage 4.
- Expected: the score rises by 2000.
- Input: clear stage 7.
- Expected: the score rises by 3500, which is 500 multiplied by 7.
- Input: clear stage 12.
- Expected: stage 13 starts and the game continues, because there is no final stage.
- Input: a game is in progress.
- Expected: the current stage and score are visible.
- Input: no pair has line of sight, Add Numbers has 2 uses left, and Reshuffle is unused.
- Expected: the game stays open and a message suggests using both Add Numbers and Reshuffle.
- Input: no pair has line of sight, Add Numbers has no uses left, and Reshuffle is unused.
- Expected: the game stays open and a message suggests using Reshuffle.
- Input: no pair has line of sight, Add Numbers has 2 uses left, and Reshuffle has no uses left.
- Expected: the game stays open and a message suggests using Add Numbers.
- Input: no pair has line of sight, Add Numbers has no uses left, Reshuffle has no uses left, and the last move completes.
- Expected: the game ends, shows the final score and stage, records the result, and offers a new game or the dashboard.
- Input: end a game, then return to the save slot list.
- Expected: its slot is empty.
- Input: leave a game in progress.
- Expected: the game stays in its slot and can be continued later.
- Error: press Add Numbers when no uses are left -> the board does not change and the game does not advance.

### SYS-16: Show Number Game feedback and sounds

Serves: REQ-15, REQ-15.1, REQ-15.3, REQ-15.4, REQ-15.5, REQ-15.6, REQ-15.7, REQ-15.8, REQ-15.9

Every Number Game move shows and, when sound is on, plays feedback for what happened without changing the rules or score.

Check:

- Input: a pair clears at row 3 columns 2 and 5; sound is on.
- Expected: both cells show a burst, +10 floats up from the second cell, and a Chinese cheer from the shared cheer pool plays.
- Input: a pair clear also removes one empty row; sound is on.
- Expected: the floating points show +60 and the cheer plays.
- Input: a cheer plays with a score pop-up.
- Expected: the Chinese words of the cheer, such as `huat`, appear beside the points, larger than the points, and stay for about 2 seconds.
- Input: select a number, clear a pair, make a wrong match, use Add Numbers, use Reshuffle, ask for a hint, clear a stage, or end the game; sound is on.
- Expected: a sound plays for each event; a wrong match plays the Mandarin `fan shu`; a stage clear plays a cheer over a run of bells; a move that ends the game plays a comic Chinese groan alone in place of the move sound.
- Input: sound is muted and a pair clears.
- Expected: no cheer plays and no Chinese words appear.
- Error: None.

### SYS-17: Play the Block Game board and hands

Serves: REQ-16, REQ-16.1, REQ-16.2, REQ-16.3, REQ-16.5, REQ-16.6, REQ-16.7

The Block Game is a fixed 10 by 10 board played with hands of three fixed shapes that can be placed in any order.

Check:

- Input: start a Block Game.
- Expected: the board has 10 rows and 10 columns, is empty, keeps that size for the whole game, and has grid lines between every row and column.
- Input: a new hand is dealt.
- Expected: 3 shapes appear in 3 slots, each fits within a 5 by 5 area, and each has a fixed colour and a fixed orientation.
- Input: place the three shapes of a hand in a different order.
- Expected: any order is accepted.
- Input: place the last shape of a hand; the placement and any line clears finish.
- Expected: all 3 slots are empty and a new hand is dealt at once.
- Input: place a shape from slot 1.
- Expected: slot 1 becomes empty and stays empty until the next hand is dealt.
- Input: try to rotate a shape.
- Expected: no rotation is offered; the shape keeps its fixed orientation.
- Error: try to place from an empty slot -> the move is refused, nothing changes, and the slot shows refusal feedback.

### SYS-18: Block Game shapes and colours

Serves: REQ-16.2, REQ-16.6

The game deals each shape in a fixed orientation and colour.

The 19 kinds are:

- Single cell: 1 orientation, 1 block.
- 2 cell line: 2 orientations, horizontal and vertical, 2 blocks.
- 3 cell line: 2 orientations, horizontal and vertical, 3 blocks.
- 4 cell line: 2 orientations, horizontal and vertical, 4 blocks.
- 5 cell line: 2 orientations, horizontal and vertical, 5 blocks.
- 2 by 2 square: 1 orientation, 4 blocks.
- 3 by 3 square: 1 orientation, 9 blocks.
- 4 by 4 square: 1 orientation, 16 blocks.
- 2 by 3 rectangle: 2 orientations, wide and tall, 6 blocks.
- Small corner: 4 orientations, 3 blocks.
- Big corner, a 3 by 3 L: 4 orientations, 5 blocks.
- L shape: 8 orientations, every turn and mirror, 4 blocks.
- T shape: 4 orientations, 4 blocks.
- Big T, a 3 by 3 T: 4 orientations, 5 blocks.
- U shape: 4 orientations, 5 blocks.
- S and Z shapes: 4 orientations, wide and tall of each, 4 blocks.
- 2 cell diagonal: 2 orientations, both directions, 2 blocks.
- 3 cell diagonal: 2 orientations, both directions, 3 blocks.
- Plus: 1 orientation, 5 blocks.

Check:

- Input: deal a sample of hands across multiple games and place the dealt shapes onto the board.
- Expected: every dealt shape matches one of the 19 kinds (51 fixed orientations) listed above, fits within a 5 by 5 box, cannot be rotated, and every placed block keeps the fixed colour of its shape.
- Input: deal several hands.
- Expected: the same shape may appear more than once in one hand.
- Error: None.

### SYS-19: Deal only fair Block Game hands

Serves: REQ-16.4

Every hand dealt to the player can be placed in full in some order, so a game never ends from an unfair deal.

Check:

- Input: deal a hand on a non-empty board.
- Expected: at least one order exists that places all 3 shapes, counting the lines each placement clears.
- Input: deal a hand on a crowded 10 by 10 board with no full row or column whose only 10 empty cells are at row 1 column 1, row 2 column 4, row 3 column 7, row 4 column 10, row 5 column 2, row 6 column 5, row 7 column 8, row 8 column 3, row 9 column 6, and row 10 column 9 (so no multi-block shape fits anywhere).
- Expected: the dealt hand contains 3 single cells, and placing each of the 3 single cells onto an empty cell is accepted.
- Error: None.

### SYS-20: Place Block Game shapes by drag or by two selections

Serves: REQ-17, REQ-17.1, REQ-17.2, REQ-17.3, REQ-17.4, REQ-17.5, REQ-17.6, REQ-17.7

A shape can be placed by dragging it or by selecting its slot and then a destination cell, and both ways work with touch, a mouse, a keyboard, and assistive technology.

Check:

- Input: slot 1 holds a 2 by 2 square; drag it so its top-left corner lands at row 3 column 4.
- Expected: its four cells fill row 3 columns 4 and 5 and row 4 columns 4 and 5.
- Input: slot 1 holds a 2 by 2 square; select slot 1, then select row 3 column 4.
- Expected: the square is placed with its top-left corner at row 3 column 4 without a drag.
- Input: select a shape and then a cell where it cannot fit.
- Expected: nothing changes, the shape stays in its slot, the slot shakes, a message explains the refusal, and the wrong-placement sound plays when sound is on.
- Input: drag a shape over the board or focus a destination cell while its slot is selected.
- Expected: the cells it would fill and any rows or columns it would clear are shown before placement.
- Input: place a shape with a fixed colour.
- Expected: every block keeps that colour.
- Input: a big 3 by 3 corner shape is in slot 1 and a filled cell sits in an empty part of its 3 by 3 area; place the corner around that cell.
- Expected: the placement is allowed and only the corner's own cells are filled.
- Input: use only the keyboard: Tab to slot 1, press Enter, Tab to row 3 column 4, press Enter.
- Expected: the shape is placed as in the two-selection check, and each slot and destination cell has an accessible name with its slot number or its row and column.
- Error: a shape would land outside the board or on a filled cell -> nothing changes, the shape stays in its slot, and refusal feedback appears.

### SYS-21: Clear Block Game lines and build streaks

Serves: REQ-18, REQ-18.1, REQ-18.2, REQ-18.3, REQ-18.4, REQ-18.5, REQ-18.6, REQ-18.9, REQ-18.10

Full rows and columns clear together, a placement scores 1 for each of its blocks, line points are 10 multiplied by the number of cleared lines squared and by the streak, and the streak survives from one hand to the next.

Check:

- Input: a placement fills the last empty cell of row 4 and the last empty cell of column 7.
- Expected: row 4 and column 7 clear together and their crossing cell counts for both lines.
- Input: a placement fills row 4 but no column.
- Expected: only row 4 clears, the rest of the placed shape stays, and no block falls or slides.
- Input: a placement clears 2 lines with a streak of 3.
- Expected: the line points are 120, which is 10 multiplied by 2 by 2 by 3.
- Input: a placement clears a line with streak 0.
- Expected: the streak becomes 1, and each following placement that clears a line adds 1.
- Input: a placement clears no line.
- Expected: the streak becomes 0.
- Input: a game is in progress.
- Expected: the score and streak are visible.
- Input: place a 2 by 2 square and clear no line.
- Expected: the score rises by 4, which is 1 for each of its 4 blocks.
- Input: a hand ends with a streak of 3; the next hand's first placement clears a line.
- Expected: the streak becomes 4.
- Input: clear a row and a column together.
- Expected: the lines-cleared count rises by 2.
- Error: None.

### SYS-22: Finish a Block Game and show its feedback

Serves: REQ-18.7, REQ-18.8, REQ-19, REQ-19.1, REQ-19.2, REQ-19.3, REQ-19.4, REQ-19.5

A Block Game ends only when the remaining shapes of a hand fit nowhere, and its result is recorded while its slot is freed.

Check:

- Input: a hand still has shapes and none fits anywhere on the board; finish the last placement.
- Expected: the game ends, shows the final score and lines cleared, records exactly one result, and offers a new game or the dashboard.
- Input: end a Block Game, then return to the save slot list.
- Expected: its slot is empty.
- Input: leave a Block Game in progress.
- Expected: the game stays in its slot and can be continued later.
- Input: a placement clears lines; sound is on.
- Expected: the cleared cells show an effect, the points float up from the board, and a Chinese cheer from the shared cheer pool plays over a run of bells that grows with the number of lines and the streak; the cheer words appear beside the points for about 2 seconds.
- Input: place a shape without clearing a line; sound is on.
- Expected: a wooden knock plays.
- Input: a placement ends the game; sound is on.
- Expected: a comic Chinese groan plays alone in place of the placement sound.
- Error: None.

### SYS-23: Control sound and remember the choice per device

Serves: REQ-20, REQ-20.1, REQ-20.2, REQ-20.3, REQ-20.4, REQ-20.5, REQ-20.6

Sound is on by default, a clearly labelled mute control appears on every page, and the choice is remembered only on that device.

Check:

- Input: open the dashboard for the first time and play a sound.
- Expected: the sound is heard.
- Input: open the dashboard, a game page, and a play page.
- Expected: every page shows the mute control in the header.
- Input: with sound on, read or focus the mute control.
- Expected: its visible text and accessible name are `Sound on. Mute sound`, stating both the current state and the action.
- Input: use the mute control while sound is on.
- Expected: all game sounds stop, the control reads `Sound off. Unmute sound`, and no cheer words appear.
- Input: use the control again while sound is off.
- Expected: game sounds play again and the control reads `Sound on. Mute sound`.
- Input: mute sound on a laptop, then open the dashboard on a phone.
- Expected: sound on the phone is still on, because the choice is stored only on the laptop.
- Error: None.

### SYS-24: Respect the device motion setting

Serves: REQ-20.7, REQ-27.2

When the device asks for reduced motion, moving effects are turned off or reduced and every result stays visible.

Check:

- Input: set the device to reduce motion; clear a Number Game pair, a Block Game line, and a Colour Game group.
- Expected: shakes, bursts, and floating movement are removed or reduced; the cleared cells and popped Colour Game tiles still show a static highlight, the points and cheer words remain visible for the same time, and the game remains playable.
- Input: with reduced motion set, make a refused Number Game match and a refused Block Game placement.
- Expected: the refusal is still clear through colour, a static mark, and a message, and the game remains playable.
- Error: None.

### SYS-41: Rearrange the board with Reshuffle

Serves: REQ-22, REQ-22.1, REQ-22.2, REQ-22.3, REQ-22.4, REQ-22.6, REQ-22.7

The Number Game offers one Reshuffle per round, which rearranges the digits still on the board without adding, removing, or clearing any number. A round is the whole game, so Reshuffle does not return when a new stage starts. The rearranged numbers keep their digit counts and fill the board in reading order from row 1 column 1, with no empty cells between them. The arrangement puts at least the smaller of 3 and the largest number of non-overlapping pairs the remaining digits can form into line of sight.

Check:

- Input: stage 2 holds 16 numbers, no pair has line of sight, and Reshuffle is unused; use Reshuffle.
- Expected: each digit appears the same number of times as before; the 16 numbers fill row 1 columns 1 to 10 and row 2 columns 1 to 6; at least 3 pairs have line of sight; the stage stays 2; no cell clears and the score does not change; Reshuffle shows no uses left.
- Input: start a new Number Game on Easy, Normal, or Hard and open the first stage.
- Expected: Reshuffle shows 1 use available.
- Input: use Reshuffle, then select it again before the game ends.
- Expected: it shows no uses left and the board does not change.
- Input: use Reshuffle, clear the stage, and open the next stage.
- Expected: Reshuffle still shows no uses left while Add Numbers uses and hints return to the full count for the difficulty.
- Input: a board with a pair in line of sight and Reshuffle unused; use Reshuffle.
- Expected: the numbers are rearranged as in the 16-number check, no pair clears, and Reshuffle shows no uses left.
- Input: a stage holds 4 numbers, 3, 7, 3, and 7, and Reshuffle is unused; use Reshuffle.
- Expected: the 4 numbers fill row 1 columns 1 to 4, at least 2 pairs have line of sight, the stage stays the same, no pair clears, and Reshuffle shows no uses left.
- Input: a stage holds 4 numbers, 1, 2, 3, and 4, and Reshuffle is unused; use Reshuffle.
- Expected: the 4 numbers fill row 1 columns 1 to 4, no pair has line of sight, the stage stays the same, no pair clears, and Reshuffle shows no uses left.
- Input: a stage holds 2 numbers, 3 and 7, and Reshuffle is unused; use Reshuffle.
- Expected: the 3 and 7 fill row 1 columns 1 and 2, they have line of sight, the stage stays the same, no pair clears, and Reshuffle shows no uses left.
- Input: a Number Game is in progress on Easy, Normal, or Hard.
- Expected: below Add Numbers the text `(resets each stage)` appears; below Reshuffle the text `(once per round)` appears; below Hint on Easy and Normal the text `(resets each stage)` appears; Hard shows no Hint control and no Hint note.
- Error: use Reshuffle after its one use is spent -> the control shows no uses left and the board does not change.

### SYS-42: Play the Colour Game board and choose a difficulty

Serves: REQ-23, REQ-23.1, REQ-23.2, REQ-23.3, REQ-23.4, REQ-23.5

The Colour Game is a fixed 10 by 10 board where every cell holds one coloured tile, and the Easy, Normal, and Hard presets use 3, 4, and 5 colours. Every starting board holds at least one group of 2 or more tiles of the same colour that touch on a side, and no undo, shuffle, or helper action is offered.

Each colour has one fixed symbol and one fixed colour name:

- Red: filled circle `●`
- Blue: filled triangle `▲`
- Green: filled square `■`
- Yellow: filled star `★`
- Purple: filled diamond `◆`

Easy uses Red, Blue, and Green; Normal adds Yellow; Hard uses all five. Every tile shows the symbol of its colour, and each tile's colour name is shown through its tooltip on hover or focus, its accessible name, and the legend; the accessible name also states the tile's row and column, and the legend lists the colours in play with their symbols and colour names.

Check:

- Input: start a new Colour Game on Easy, Normal, or Hard.
- Expected: the board has 10 columns and 10 rows, every cell holds one tile, grid lines separate every row and column, and the board keeps that size for the whole game.
- Input: open the difficulty choices for a new Colour Game.
- Expected: Easy, Normal, and Hard are offered and use 3, 4, and 5 colours.
- Input: start 100 new Colour Games on each preset.
- Expected: every starting board holds at least one group of 2 or more tiles of the same colour that touch on a side.
- Input: inspect the tiles and the legend on each preset.
- Expected: Easy shows only Red, Blue, and Green; Normal adds Yellow; Hard shows all five; every tile of the same colour shows the same symbol, shows the same colour name in its tooltip, and has an accessible name that names its colour and symbol and its row and column, for example `Red filled circle, row 3 column 2`; no two colours share a symbol or a colour name.
- Input: look for an undo, shuffle, or helper action during a game.
- Expected: no such action is offered.
- Error: start a Colour Game with a difficulty other than `easy`, `normal`, or `hard` -> 400 `invalid-options`, and no game starts.

### SYS-43: Select and pop connected groups with two selections

Serves: REQ-24, REQ-24.1, REQ-24.2, REQ-24.3, REQ-24.4, REQ-24.5, REQ-24.6, REQ-24.7

Tiles connect only when they touch on a side, so diagonal tiles never form a group. A first selection of a tile in a group of 2 or more highlights the whole group and previews its tile count and points without popping or saving. A second selection of any tile in the highlighted group pops it. Selecting a tile in a different valid group moves the highlight to that group without popping, selecting an isolated tile clears the highlight and is refused, and selecting an empty cell clears the highlight and preview.

Check:

- Input: row 3 columns 2 and 3 hold red tiles and no other red tile touches either on a side; select row 3 column 2.
- Expected: both red tiles are highlighted, the group is shown as 2 tiles worth 10 points, no tile pops, and the score and save do not change.
- Input: the same group is highlighted; select row 3 column 3.
- Expected: both tiles pop and the score rises by 10.
- Input: row 1 columns 1 to 4 hold blue tiles highlighted as a group worth 60 points and row 7 columns 1 to 3 hold green tiles; select row 7 column 2.
- Expected: the blue highlight clears, the green group is highlighted as 3 tiles worth 30 points, and no tile pops.
- Input: row 5 column 5 holds a yellow tile with no yellow tile in the four cells beside it and a green group is highlighted elsewhere; select the yellow tile.
- Expected: no tile pops, the green highlight clears, and the yellow tile and board flash or shake.
- Input: a group is highlighted; select an empty cell.
- Expected: the highlight and points preview clear and no tile pops.
- Input: row 4 column 4 and row 5 column 5 hold red tiles and no other red tile touches either; select row 4 column 4.
- Expected: the two diagonal red tiles are not treated as a group, no tile pops, and the tile and board flash or shake.
- Input: use a finger on a phone, a mouse on a laptop, or assistive technology; select a group of 2 or more tiles and then select it again.
- Expected: the first selection highlights the group and the second pops it, and each tile has an accessible name that gives its colour, symbol, row, and column.
- Input: use only the keyboard: Tab to a tile in a group, press Enter, then press Enter again.
- Expected: the first press highlights the group and the second pops it.
- Error: select an isolated tile or a tile that only touches a matching tile diagonally -> no tile pops, the highlight clears, the tile and board flash or shake, and the score and save do not change.

### SYS-44: Let tiles fall and close empty columns

Serves: REQ-25, REQ-25.1, REQ-25.2, REQ-25.3

After a pop, the remaining tiles in each column fall to the bottom of that column without changing their top-to-bottom order, then every fully empty column closes and the columns to its right move left to fill the gap.

Check:

- Input: column 2 holds a red tile at row 7, a blue tile at row 8, a blue tile at row 9, and a red tile at row 10, with rows 1 to 6 of column 2 empty; pop the two blue tiles.
- Expected: the red tile from row 7 comes to rest at row 9, the red tile from row 10 stays at row 10, and rows 1 to 8 of column 2 are empty.
- Input: column 3 becomes completely empty after a pop and columns 4 to 10 each hold at least one tile.
- Expected: the tiles from column 4 move to column 3, the tiles from columns 5 to 10 each move one column left, and column 10 is empty.
- Input: columns 3 and 6 become completely empty in the same pop.
- Expected: the tiles from columns 4 and 5 move to columns 3 and 4, the tiles from columns 7 to 10 move to columns 5 to 8, and columns 9 and 10 are empty.
- Error: None.

### SYS-45: Score Colour Game pops and finish a game

Serves: REQ-26, REQ-26.1, REQ-26.2, REQ-26.3, REQ-26.4, REQ-26.5, REQ-26.6, REQ-26.7, REQ-26.8, REQ-26.9, REQ-26.10, REQ-26.11, REQ-26.12

A group of n tiles scores `5 * n * (n - 1)` points. After a pop, the game ends when 0 tiles remain or when no two tiles of the same colour touch on a side. When the game ends with fewer than 10 tiles left, a clear bonus of `100 * (10 - n)` points is added to the score, where n is the tiles left; with 10 or more tiles left no clear bonus is added. The final score includes the clear bonus, one result is recorded under the game's difficulty preset, and the slot becomes empty.

Check:

- Input: a Colour Game is at 0 points; pop a group of 2 tiles.
- Expected: the score becomes 10.
- Input: the score is 10; pop a group of 3 tiles.
- Expected: the score becomes 40.
- Input: the score is 40; pop a group of 4 tiles.
- Expected: the score becomes 100.
- Input: the score is 100; pop a group of 5 tiles.
- Expected: the score becomes 200.
- Input: the score is 200; pop a group of 10 tiles.
- Expected: the score becomes 650.
- Input: a Colour Game is in progress.
- Expected: the score, tiles left, and difficulty preset are visible.
- Input: a pop leaves 0 tiles or leaves a board with no two tiles of the same colour touching on a side.
- Expected: the game ends.
- Input: a game ends with 4 tiles left on a score of 500.
- Expected: 600 is added, the final score is 1100, and the game-over view shows 4 tiles left and a clear bonus of 600.
- Input: a game ends with 0 tiles left.
- Expected: 1000 is added, and the game-over view says the board was cleared.
- Input: a game ends with 12 tiles left on a score of 900.
- Expected: no clear bonus is added and the final score is 900.
- Input: a Colour Game ends for Sam on Normal.
- Expected: the game-over view shows the final score and the tiles left or board cleared, exactly one result is recorded under Normal, the slot becomes empty, and the view offers a new game or the dashboard.
- Input: leave a Colour Game in progress.
- Expected: the game stays in its slot and can be continued later.
- Error: None.

### SYS-46: Show Colour Game feedback and sounds

Serves: REQ-27, REQ-27.1, REQ-27.3, REQ-27.4, REQ-27.5, REQ-27.6, REQ-27.7, REQ-27.8, REQ-27.9

Every accepted pop shows its points above the popped group. When sound is on, selecting a tile in a valid group plays a selection tone, a pop of 2 to 4 tiles plays a pop sound with no cheer, a pop of 5 or more tiles plays the pop sound and a Chinese cheer from the shared recorded cheer pool with its Chinese words beside the points, and a refused selection plays the shared wrong-match sound. The game-ending rules override the pop rules above: a game-ending pop that earns a clear bonus plays a Chinese cheer over a run of bells in place of the pop sound, and a game-ending pop with no clear bonus plays a comic Chinese groan from the shared game-over pool alone, with no pop sound and no cheer.

Check:

- Input: a group of 3 tiles pops for 30 points.
- Expected: `+30` floats up from the popped group.
- Input: sound is on; select a tile in a valid group.
- Expected: a selection tone plays.
- Input: sound is on; a group of 3 tiles pops.
- Expected: the pop sound plays and no Chinese cheer and no Chinese words appear.
- Input: sound is on; a group of 4 tiles pops.
- Expected: the pop sound plays and no Chinese cheer and no Chinese words appear.
- Input: sound is on; a group of 5 tiles pops for 100 points.
- Expected: the pop sound and a Chinese cheer from the shared recorded cheer pool play, and the cheer's Chinese words appear beside `+100` for about 2 seconds.
- Input: sound is muted; a group of 5 tiles pops for 100 points.
- Expected: no cheer plays, no Chinese words appear, and `+100` still appears.
- Input: sound is on; select an isolated tile.
- Expected: the shared wrong-match sound plays.
- Input: sound is on; a pop leaves 6 tiles, ends the game, and earns a clear bonus of 400.
- Expected: a Chinese cheer plays over a run of bells, the clear bonus stays visible, and no groan plays.
- Input: sound is on; a pop leaves 14 tiles and ends the game.
- Expected: a comic Chinese groan plays alone, with no pop sound and no cheer.
- Error: None.

## EXTERNAL INTERFACES

### SYS-25: Browser pages and routes

Serves: REQ-1.2, REQ-1.3, REQ-3.2, REQ-7.3, REQ-7.4

The browser exposes a small set of page addresses and keeps old addresses working without opening a game they cannot identify.

Check:

- Input: open `/`.
- Expected: the dashboard page opens.
- Input: open `/games/number-game`, `/games/block-game`, or `/games/colour-game`.
- Expected: the matching game page opens with its leaderboard and save slots.
- Input: open `/games/number-game/new`, `/games/number-game/load`, or `/games/number-game/high-scores`, or the same three addresses with `block-game` or `colour-game` in place of `number-game`.
- Expected: each compatibility address opens the matching game page.
- Input: open `/games/number-game/slots/2/saves/123e4567-e89b-12d3-a456-426614174000`.
- Expected: the play page for slot 2 and that save opens.
- Input: open `/games/number-game/slots/2`.
- Expected: the outdated play link page opens, opens no game, and offers the save slots and the dashboard.
- Input: open `/unknown/path` or a game id that does not exist.
- Expected: the not-found page opens with a link to the dashboard.
- Failures: a play page whose save is gone shows the game over notice and the save slots and dashboard links, with no reload control; a play path with a slot below 1 or a save id that is not a lowercase UUID shows the not-found page; when the play page cannot reach the API, it shows `Could not load slot N: <message>` with `Try again` and `Save Slots`.

### SYS-26: HTTP conventions and error codes

Serves: REQ-2.2, REQ-3.4, REQ-5.3, REQ-6.2, REQ-7.5, REQ-8.1, REQ-9.2

The HTTP API has exactly ten routes and uses JSON bodies and a single error shape, and every client can tell a refused request from a server failure. Three routes cover health and players, four cover slots and saves, one covers moves, and two cover high scores and personal bests. The earlier code `broken-high-score` is retired: no route returns it because unreadable results are omitted from high score responses. The browser UI branches on the error codes `save-gone` and `opened-elsewhere` by name; every other code is shown through its `message`.

Check:

- Input: `POST /api/players` with `{"playerId":""}`.
- Expected: 400 and a body with this shape:

```json
{
  "error": "<code>",
  "message": "<text>"
}
```

- Input: send a Number Game match between a 3 and a 6 that have line of sight but do not pair.
- Expected: 422 and the same shape with an extra `reason` field, for example `{"error":"move-refused","message":"Move refused: not-a-pair","reason":"not-a-pair"}`.
- Input: send a request that starts, opens, or moves a save without an `x-device-id` header.
- Expected: 400 `invalid-request`; the header must be 8 to 64 characters from `A-Z`, `a-z`, `0-9`, and `-`.
- Input: send a save id that is not a lowercase UUID.
- Expected: 400 `invalid-request`.
- Input: send `GET /api/unknown`.
- Expected: 404 `not-found`.
- Input: send a body that is not valid JSON.
- Expected: 400 `invalid-request`.
- Failures: any failed request returns one of these codes with the listed status:

- `invalid-request`: 400 when the request fails its request-shape check or cannot be parsed; sent by every route.
- `internal-error`: 500 for an unexpected failure; details appear only in the server log.
- `not-found`: 404 when the path is not a route or is an unknown path under `/api/`.
- `unknown-game`: 404 when no game has that id; sent by every `/api/games/:gameId/` route.
- `unknown-slot`: 404 when the slot number is above the configured number of slots; sent by start, open, delete, and move.
- `slot-in-use`: 409 when the slot already holds a save; sent by start.
- `save-gone`: 410 when the slot is empty or holds a different save; sent by open, delete, and move.
- `opened-elsewhere`: 409 when the save is locked to another device; sent by move.
- `move-out-of-order`: 409 when `moveNumber` is neither the next number nor a repeat of the last applied move; sent by move.
- `invalid-options`: 400 when the game's new game options fail the game's own check; sent by start.
- `invalid-move`: 400 when the move fails the game's own shape check; sent by move.
- `move-refused`: 422 when a well-formed move breaks the game rules; the `reason` field says why; sent by move.
- `broken-save`: 500 when a stored game state is newer than the server knows or fails its check; sent by open and move.
- `unknown-category`: 400 when the category is not a category of the game; sent by high scores.
- `unknown-player`: 404 when the player ID does not exist; sent by start and personal bests.
- `player-exists`: 409 when the player ID is taken in any letter case; sent by create player.

### SYS-27: Health and player routes

Serves: REQ-2.1, REQ-2.2, REQ-2.3, REQ-2.4, REQ-21.4

The API reports health, lists player IDs, and creates a player ID.

Check:

- Input: `GET /api/health`.
- Expected: 200 with `{"status":"ok"}`.
- Input: `GET /api/players` after Sam and Ana exist.
- Expected: 200 with `{"playerIds":["Ana","Sam"]}`.
- Input: `POST /api/players` with `{"playerId":"Sam"}`.
- Expected: 201 with `{"playerId":"Sam"}`.
- Input: `POST /api/players` with `{"playerId":"sam"}` after Sam exists.
- Expected: 409 `player-exists`, and the player list is unchanged.
- Failures: a missing, empty, over-24-character, or wrongly punctuated player ID -> 400 `invalid-request`.

### SYS-28: Slot and save routes

Serves: REQ-3.1, REQ-3.4, REQ-3.6, REQ-3.8, REQ-3.9, REQ-4.1, REQ-4.4, REQ-4.5, REQ-7.1, REQ-7.5, REQ-8.1, REQ-8.2, REQ-26.11

The API lists every slot, starts a game in an empty slot, opens a save and takes its device lock, and deletes a named save. The `state` field is an object whose fields are defined by the game; start and open return it, and a move response does not. `lastPlayedAt` is an ISO 8601 timestamp set when a game starts and after every accepted move; opening a save does not change it.

Check:

- Input: `GET /api/games/number-game/slots` with slot 1 readable and slot 2 broken.
- Expected: 200 with every slot from 1 to the configured count, in slot order. A readable slot has this shape:

```json
{
  "slotNumber": 1,
  "save": {
    "saveId": "123e4567-e89b-12d3-a456-426614174000",
    "playerId": "Sam",
    "lastPlayedAt": "2026-12-03T12:00:00.000Z",
    "summary": {
      "score": 840,
      "category": "normal",
      "details": {"stage": 6, "difficulty": "normal"}
    }
  }
}
```

- Input: list the Block Game slots with a readable save.
- Expected: the readable summary uses `{"score":420,"category":"standard","details":{"linesCleared":17}}`.
- Input: list the Colour Game slots with a readable save.
- Expected: the readable summary uses `{"score":1450,"category":"normal","details":{"tilesLeft":37}}`.
- Input: the same list with an unreadable save in slot 2.
- Expected: slot 2 still appears, marked broken, with no summary:

```json
{
  "slotNumber": 2,
  "save": {
    "saveId": "223e4567-e89b-12d3-a456-426614174000",
    "playerId": "Sam",
    "lastPlayedAt": "2026-12-03T12:00:00.000Z",
    "broken": true
  }
}
```

- Input: `POST /api/games/number-game/slots/2` with header `x-device-id: device-a` and body `{"playerId":"Sam","options":{"difficulty":"easy"}}`.
- Expected: 201 with this shape, where `state` is the new game JSON, `moveCount` is 0, and the slot is locked to `device-a`:

```json
{
  "saveId": "123e4567-e89b-12d3-a456-426614174000",
  "slotNumber": 2,
  "playerId": "Sam",
  "lastPlayedAt": "2026-12-03T12:00:00.000Z",
  "moveCount": 0,
  "state": { "game-specific": "..." }
}
```

- Input: `POST /api/games/block-game/slots/3` with header `x-device-id: device-a` and body `{"playerId":"Sam","options":{}}`.
- Expected: 201 with a new Block Game in slot 3.
- Input: `POST /api/games/colour-game/slots/2` with header `x-device-id: device-a` and body `{"playerId":"Sam","options":{"difficulty":"hard"}}`.
- Expected: 201 with a new Colour Game in slot 2 on the Hard preset.
- Input: `POST /api/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174000/open` with header `x-device-id: device-b`.
- Expected: 200 with `saveId`, `slotNumber`, `playerId`, `lastPlayedAt`, `moveCount`, and `state`; the save is now locked to `device-b`.
- Input: `DELETE /api/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174000` with no device header.
- Expected: 204 with no body, and slot 1 becomes empty even if another device held the lock.
- Failures: start in a used slot -> 409 `slot-in-use`; open, delete, or move an empty slot or a different save -> 410 `save-gone`; start with unknown options -> 400 `invalid-options`; unknown game -> 404 `unknown-game`; slot above the configured count -> 404 `unknown-slot`; unknown player -> 404 `unknown-player`; open a broken save -> 500 `broken-save` and the lock does not move.

### SYS-29: Move route

Serves: REQ-5.1, REQ-5.2, REQ-5.5, REQ-6.1, REQ-6.2, REQ-7.3, REQ-9.5, REQ-9.6, REQ-9.10, REQ-14.6, REQ-19.1, REQ-22.3, REQ-24.1, REQ-24.2, REQ-24.3, REQ-24.4, REQ-24.5, REQ-24.6, REQ-24.7, REQ-26.7, REQ-26.11

The API applies one numbered move to a named save, saves it at once, and returns a game over result when that move ends the game. Number Game refusal reasons are `cell-out-of-range`, `same-cell`, `empty-cell`, `not-a-pair`, `no-line-of-sight`, `no-uses-left`, `no-hints-left`, and `no-pair-available`. A Reshuffle move uses `{"type":"reshuffle"}`; both Add Numbers and Reshuffle are refused with `no-uses-left` when their remaining uses are spent. Block Game refusal reasons are `game-over`, `slot-out-of-range`, `slot-empty`, `out-of-bounds`, and `cell-occupied`. Colour Game refusal reasons are `cell-out-of-range`, `empty-cell`, and `isolated-tile`.

Check:

- Input: `POST /api/games/number-game/slots/1/saves/123e4567-e89b-12d3-a456-426614174000/moves` with header `x-device-id: device-a` and body `{"move":{"type":"match","firstIndex":1,"secondIndex":4},"moveNumber":0}`.
- Expected: 200 with `{"gameOver":false}`, the move is applied, and the save's move count becomes 1.
- Input: send the same request again with `moveNumber: 0`.
- Expected: 200 with `{"gameOver":false}`, the move is not applied a second time, and the save does not change.
- Input: send `moveNumber: 2` while the save's move count is 1.
- Expected: 409 `move-out-of-order`, and nothing changes.
- Input: send `moveNumber: 1` next.
- Expected: the move is applied and the move count becomes 2.
- Input: a Number Game move uses `{"type":"add-numbers"}` or `{"type":"hint"}`.
- Expected: both are accepted or refused by the Number Game rules like any other move.
- Input: a Number Game move uses `{"type":"reshuffle"}` while Reshuffle has 1 use left.
- Expected: the move is accepted, the board is rearranged, no pair clears, the score and stage do not change, and reopening the save shows no Reshuffle uses left.
- Input: send `{"type":"reshuffle"}` after Reshuffle has no uses left.
- Expected: 422 `move-refused` with reason `no-uses-left`, and the save does not change.
- Input: a Block Game move uses `{"type":"place-shape","slotIndex":0,"topRow":2,"leftColumn":3}`.
- Expected: the shape from slot 0 is placed with the top-left of its bounding box at row 3 column 4 on screen; slot indexes are 0 to 2 and board indexes are 0 to 9.
- Input: a Colour Game move uses `{"type":"pop","index":27}`.
- Expected: `index` is a flat cell index in reading order, starting at 0 for row 1 column 1; row 3 column 8 is located, and when it belongs to a group of 2 or more matching tiles that touch on a side, the whole group pops, the score rises by `5 * n * (n - 1)` for n popped tiles, and the tiles left and board after the pop are saved.
- Input: send a Colour Game pop for an empty cell or a tile with no matching tile beside it.
- Expected: 422 `move-refused` with reason `empty-cell` or `isolated-tile`, and the save does not change.
- Input: a Number Game match uses `firstIndex` and `secondIndex` as flat cell indexes in reading order, starting at 0 for row 1 column 1.
- Expected: the named cells are used.
- Input: a move ends the game.
- Expected: 200 with this shape, the result is recorded once, and the slot becomes empty:

```json
{
  "gameOver": true,
  "result": {
    "playerId": "Sam",
    "score": 840,
    "category": "normal",
    "details": {"stage": 6, "difficulty": "normal"},
    "finishedAt": "2026-12-03T12:00:00.000Z"
  }
}
```

- Input: a Colour Game pop leaves 4 tiles and ends the game for Sam on Normal with a final score of 2860.
- Expected: 200 with `{"gameOver":true,"result":{"playerId":"Sam","score":2860,"category":"normal","details":{"tilesLeft":4},"finishedAt":"2026-12-03T12:00:00.000Z"}}`, the result is recorded once, and the slot becomes empty.
- Input: send a move whose `moveNumber` equals the save's move count.
- Expected: it is applied and the count rises by one in the same save.
- Input: send a move whose `moveNumber` is one less than the save's move count.
- Expected: 200 with `{"gameOver":false}`, because it is a repeat whose answer was lost; it is not applied again.
- Input: send any other whole number of 0 or more as `moveNumber`.
- Expected: 409 `move-out-of-order`, and nothing changes.
- Input: send a negative or non-integer `moveNumber`.
- Expected: 400 `invalid-request`, and nothing changes.
- Input: send a move to a save whose id does not match the slot, even from the wrong device.
- Expected: 410 `save-gone` is returned before any lock check, so a stale page never takes the lock of a newer game.
- Input: send a move from a device that does not hold the save.
- Expected: 409 `opened-elsewhere`, and nothing changes.
- Failures: a missing or malformed body -> 400 `invalid-request`; a move with the wrong game-specific shape -> 400 `invalid-move`; a well-formed move that breaks the rules -> 422 `move-refused` with a reason; a broken save held by the device -> 500 `broken-save`; a repeated move that ended the game finds the slot empty -> 410 `save-gone`.

### SYS-30: High score and personal best routes

Serves: REQ-8.3, REQ-9.1, REQ-9.2, REQ-9.3, REQ-9.4, REQ-9.5, REQ-9.6, REQ-9.7, REQ-9.8, REQ-9.9, REQ-9.10, REQ-9.11

The API returns ranked results and each player's best result per category, with one player named on each result. The `limit` query defaults to 20 and accepts 1 to 100. Omitting `category` returns every category.

Check:

- Input: `GET /api/games/number-game/high-scores`.
- Expected: 200 with `{"highScores":[...]}`, best score first and earlier finish first on a tie, each result using this shape:

```json
{
  "playerId": "Sam",
  "score": 840,
  "category": "normal",
  "details": {"stage": 6, "difficulty": "normal"},
  "finishedAt": "2026-12-03T12:00:00.000Z"
}
```

- Input: `GET /api/games/number-game/high-scores?category=hard&limit=5`.
- Expected: only Hard results, at most 5 readable results.
- Input: `GET /api/games/block-game/high-scores`.
- Expected: results use category `standard` and details `{"linesCleared":17}`.
- Input: `GET /api/games/colour-game/high-scores?category=hard&limit=5`.
- Expected: at most 5 readable results, each with category `hard` and a `details` object whose only field is `tilesLeft`.
- Input: a fixture data file in `DATA_DIR` (see `SYS-33`) contains a stored Number Game result with details `{"stage":"six","difficulty":"normal"}`.
- Expected: that result is omitted before the limit is applied, and the readable results stay in score order.
- Input: a fixture data file in `DATA_DIR` contains an older stored result naming more than one player.
- Expected: the result is still readable and is returned with its first stored player as `playerId`.
- Input: `GET /api/games/number-game/personal-bests/sam`.
- Expected: 200 with `{"personalBests":[...]}`, the best readable result for Sam in each category, sorted Easy, Normal, Hard.
- Input: `GET /api/games/block-game/personal-bests/Sam`.
- Expected: 200 with Sam's best readable `standard` result, if any.
- Input: `GET /api/games/colour-game/personal-bests/Sam`.
- Expected: 200 with Sam's best readable result for each Colour Game category, sorted Easy, Normal, Hard.
- Failures: a category the game does not have -> 400 `unknown-category`; an unknown player -> 404 `unknown-player`; `limit` below 1 or above 100 or not a whole number -> 400 `invalid-request`; unknown game -> 404 `unknown-game`.

### SYS-31: Serve the browser app from the same address

Serves: REQ-1.2, REQ-7.3, REQ-21.1

The same HTTP address serves the API and the browser pages, and a direct load or refresh of any page returns the browser app while unknown API paths stay JSON errors.

Check:

- Input: `GET /games/number-game/slots/2/saves/123e4567-e89b-12d3-a456-426614174000`.
- Expected: 200 with the browser app entry page, so the browser can open the play page.
- Input: `GET /api/unknown`.
- Expected: 404 with a JSON `not-found` body.
- Input: `POST /games/number-game`.
- Expected: 404 with a JSON `not-found` body, because only GET outside `/api/` falls back to the browser app.
- Input: start the server before the browser app has been built, then request a non-API page.
- Expected: the server logs a warning and serves only the API; the non-API page returns 404 `not-found`.
- Failures: an API path that matches no route -> JSON `not-found`; a missing browser build -> warning and API-only service.

### SYS-32: Environment configuration

Serves: REQ-3.7, REQ-21, REQ-21.2, REQ-21.3

The host configures the server through environment variables, with documented defaults and a clear startup error for an invalid value.

Check:

- Input: start with no variables set.
- Expected: `HOST=0.0.0.0`, `PORT=3000`, `DATA_DIR=./data`, and `SAVE_SLOTS_PER_GAME=10`.
- Input: set `PORT=4000` and restart.
- Expected: the server listens on port 4000.
- Input: set `SAVE_SLOTS_PER_GAME=5` and restart.
- Expected: each game lists 5 slots; saves in slots 6 and above are kept but hidden until the setting is raised again.
- Input: set `SAVE_SLOTS_PER_GAME=101`, `PORT=0`, or leave a variable set but empty.
- Expected: startup stops with an error naming the variable and the allowed range, and no server starts.
- Input: read the settings documentation.
- Expected: every variable is listed with its purpose and default.
- Failures: `PORT` outside 1 to 65535, `SAVE_SLOTS_PER_GAME` outside 1 to 100, or an empty value -> startup stops with a clear error.

### SYS-33: Data directory and persistence

Serves: REQ-21.2, REQ-21.4

Players, saves, and high scores live in one data folder that the host can move or back up, and the server refuses to start if that folder cannot be written.

Check:

- Input: start with `DATA_DIR` pointing at a missing folder.
- Expected: the folder and the data file are created, and the server starts.
- Input: stop and restart the server, or rebuild the container.
- Expected: players, saves, and high scores are still present.
- Input: start with a data folder that the running user cannot write.
- Expected: startup stops with an error that names the folder and the user id, and no server starts.
- Failures: an unwritable data folder -> clear startup error naming the folder and user id.

### SYS-34: Container runtime and health check

Serves: REQ-21.1, REQ-21.4

A container image and compose file start the dashboard with a few commands, publish one host port, keep the data folder on the host, and report health.

Check:

- Input: create a host data folder owned by user id 1000, copy the example settings, and run `docker compose up -d --build`.
- Expected: the container starts, serves the dashboard on the host `PORT`, and becomes healthy after the start period.
- Input: set host `PORT=4000` and `DATA_DIR=./game-data`.
- Expected: the dashboard is reachable at `http://<server>:4000`; the host `./game-data` folder is mounted at `/data`; inside the container the server uses `HOST=0.0.0.0`, `PORT=3000`, and `DATA_DIR=/data`.
- Input: rebuild or update the container.
- Expected: the stored data in the host data folder is unchanged and still used.
- Input: run the documented health check.
- Expected: it calls `GET /api/health` every 30 seconds with a 5-second timeout, starts checking after 10 seconds, and marks the container unhealthy after 3 failed checks.
- Failures: a data folder not writable by user id 1000 -> the server stops with a clear error; a failed health check -> the container is reported unhealthy.

## CONSTRAINTS

### SYS-35: Trusted local network without accounts

Reason: the project is a private household dashboard, so authentication and public hosting are outside its scope.

The dashboard is meant for a trusted local network, has no sign-in, no passwords, and no public-internet hosting configuration.

Check:

- Input: open the dashboard from a device on the same local network.
- Expected: no sign-in or password is requested, and player IDs can be created and used directly.
- Input: inspect the project for a public hosting, account, or password feature.
- Expected: none is present.

### SYS-36: Current mobile and desktop browsers without installation

Reason: players use phones and laptops with ordinary browsers.

The site works in current mobile and desktop browsers without installing an app, with touch and mouse input.

Check:

- Input: open the dashboard in a current phone browser and a current laptop browser.
- Expected: the dashboard, all three game pages, and all three play pages load without installing anything, and touch or mouse input works.
- Input: inspect the project for a native mobile app.
- Expected: none is present.

### SYS-37: Linux host with Node.js 24 or newer, or Docker

Reason: the documented hosting target is a home Linux server such as a Proxmox VM or LXC container.

A direct install needs Node.js 24 or newer on Linux; the packaged route needs Docker with the compose plugin.

Check:

- Input: follow the direct-install steps on Linux with Node.js 24.
- Expected: the server builds and starts.
- Input: follow the packaged steps on Linux with Docker and the compose plugin.
- Expected: the container starts without installing the parts by hand.

### SYS-38: MIT licence

Serves: REQ-21.5

Reason: the project is distributed for others to self-host and modify.

The repository is released under the MIT licence, and a licence file is included.

Check:

- Input: read the repository licence file.
- Expected: it contains the MIT licence text and names the project's copyright holder.

### SYS-39: Wikimedia Commons audio credits

Serves: REQ-20.8

Reason: the recorded sound clips come from Wikimedia Commons under licences that require attribution.

Every recorded clip lists its source, author, licence, and changes in a sound credits document, the Wikimedia Commons source is named, and the rest of the repository stays under the MIT licence.

Check:

- Input: read the sound credits document.
- Expected: every recorded clip has a source URL, an author, a licence, and a note of changes; the licences include CC0, CC BY 2.0 FR, CC BY-SA 3.0 US, and CC BY-SA 4.0, and Wikimedia Commons is named.
- Input: inspect a clip with no credit entry.
- Expected: the credits are incomplete and the check fails.

### SYS-40: No secrets in the project files

Serves: REQ-21.6

Reason: the project is shared and self-hosted, so tracked files must not contain passwords or secret keys.

No tracked project file contains a password, secret key, or private credential.

Check:

- Input: search every tracked file for passwords, secret keys, and private credentials.
- Expected: none is found, and the example settings file contains only non-secret values.
