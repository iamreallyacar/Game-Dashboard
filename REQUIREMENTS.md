# Requirements

## Non-Goals

- Public internet hosting, user accounts or passwords, and leaderboards shared across servers.
- Native mobile apps.
- The Survivor Game (lives in its own project with its own server and database).
- Undo, shuffle, and helper actions in the Colour Game.

## USERS

- Household player: a person in a household or small group who opens the dashboard from a phone or a laptop to play a game.
- Host: the person who runs the dashboard on one machine at home and keeps it available to the other players.

## REQUIREMENTS

### REQ-1: Find and open games from one dashboard

A player can see every game on one dashboard and move between the dashboard and a game so that they can choose what to play without searching through menus.

Acceptance criteria:

- REQ-1.1: Given the dashboard is open, when it appears, then the Number Game, the Block Game, and the Colour Game are each listed with a name and a description.
- REQ-1.2: Given the dashboard lists the Number Game, the Block Game, and the Colour Game, when the player selects any one of them, then that game's page opens.
- REQ-1.3: Given any game page is open, when the player chooses the way back to the dashboard, then the dashboard opens with all three games listed.
- REQ-1.4: Given a phone held upright and a laptop computer, when the player opens the Number Game, the Block Game, and the Colour Game on both, then each game can be played with a finger on the phone and with a mouse on the laptop, and no part of any page needs sideways scrolling.

### REQ-2: Create and share player IDs without passwords

A player can create an identity by typing a name so that every game and every device recognises their saves and results without a password.

Acceptance criteria:

- REQ-2.1: Given no player ID named Sam exists, when a player types Sam and confirms, then a player ID named Sam is created and can be chosen for the Number Game, the Block Game, and the Colour Game.
- REQ-2.2: Given a player ID named Sam exists, when someone tries to create sam instead, then the name is refused as already in use and no second player ID is created.
- REQ-2.3: Given a player ID named Élodie exists, when someone tries to create élodie, then the name is refused as already in use.
- REQ-2.4: Given player ID Sam exists, when a player on a second device opens the player list, then Sam appears and can be picked without a password.

### REQ-3: See and start games in save slots

A player can see which save slots are free or in use and start a new game in a free slot so that several games can be played side by side without mixing their progress.

Acceptance criteria:

- REQ-3.1: Given the Number Game page is open with slot 1 used by Sam and slot 2 empty, when the page appears, then slot 1 shows Sam, its score, stage, difficulty, and when it was last played, and slot 2 is shown as empty.
- REQ-3.2: Given any game page is open, when it appears, then its leaderboard and its save slot list are shown together without a separate menu between them.
- REQ-3.3: Given slot 2 is empty, when the player selects it, then the page asks for a player ID and, for the Number Game or the Colour Game, a difficulty.
- REQ-3.4: Given the choices are shown for slot 2, when the player picks Sam and the Easy preset and confirms, then a new Number Game starts in slot 2 with Sam as its player and the Easy preset as its difficulty.
- REQ-3.5: Given the new game choices are shown and Alex does not exist, when the player types Alex and confirms, then Alex is created and picked for the new game.
- REQ-3.6: Given an empty Block Game slot, when the player selects it and picks Sam, then a new Block Game starts in that slot with Sam as its player.
- REQ-3.7: Given a new installation, when any game page appears, then 10 save slots are listed.
- REQ-3.8: Given the Colour Game page is open with slot 1 used by Sam at 1450 points with 37 tiles left on the Normal preset and slot 2 empty, when the page appears, then slot 1 shows Sam, 1450 points, 37 tiles left, the Normal preset, and when it was last played, and slot 2 is shown as empty.
- REQ-3.9: Given an empty Colour Game slot, when the player selects it, picks Sam and the Hard preset, and confirms, then a new Colour Game starts in that slot with Sam as its player and the Hard preset as its difficulty.

### REQ-4: Continue a saved game on any device

A player can open a used save slot from any device so that a game started on one device can be finished on another.

Acceptance criteria:

- REQ-4.1: Given slot 1 holds a game on the Normal preset for Sam at stage 4 with 1250 points and 3 Add Numbers uses left, when a player opens slot 1 on a laptop, then the game continues at stage 4 with 1250 points, the same board, and 3 Add Numbers uses left.
- REQ-4.2: Given slot 1 is open on a phone and its latest move is saved, when the same slot is opened on a laptop, then the laptop shows the game with that move included.
- REQ-4.3: Given slot 1 belongs to Sam, when a different player opens it, then the game opens and still shows Sam as its player.
- REQ-4.4: Given a used Block Game slot, when it is opened, then it shows the player ID, score, lines cleared, and when it was last played, and the game continues exactly where it stopped.
- REQ-4.5: Given slot 1 holds a Colour Game for Sam on the Normal preset with 1450 points, 37 tiles left, and a red tile at row 1 column 1, when a player opens slot 1 on a laptop, then the game continues with the red tile at row 1 column 1, 1450 points, 37 tiles left, and the Normal preset.

### REQ-5: Save automatically and report failures

A player can play without saving by hand so that no move is lost when they leave or change device, and they always know when a save has not reached the shared saves.

Acceptance criteria:

- REQ-5.1: Given a Number Game in slot 1 is open, when the player clears a pair, uses Add Numbers, uses Reshuffle, or clears a stage, then the board, score, and remaining action uses are saved without the player choosing a save action.
- REQ-5.2: Given a Block Game in slot 2 is open, when the player places a shape, then the board, score, and hand are saved without the player choosing a save action.
- REQ-5.3: Given the shared saves cannot be reached, when the player makes a move, then the game says the move could not be saved, keeps the game open, and tries to save again without the player asking.
- REQ-5.4: Given a save failed and a later retry succeeds, when the retry completes, then the failure message is removed and the game shows that saving works again.
- REQ-5.5: Given a Colour Game in slot 1 is open, when the player pops a group of 3 tiles, then the board after the pop, the score, the tiles left, and the Normal preset are saved without the player choosing a save action.

### REQ-6: Hand a save to the device that opened it most recently

A player can see when a save has been opened on another device so that two devices do not overwrite each other's moves.

Acceptance criteria:

- REQ-6.1: Given slot 1 is open on a phone, when the same save is opened on a laptop, then the laptop holds the save, and when the player next makes a move on the phone, the phone is told the game was opened elsewhere.
- REQ-6.2: Given the phone has been told the game was opened elsewhere, when the player makes another move on the phone, then the move is not saved and the message that the game was opened elsewhere stays.
- REQ-6.3: Given the laptop holds the save, when the player on the phone selects slot 1 again, then the phone holds the save, and when the player next makes a move on the laptop, the laptop is told the game was opened elsewhere.
- REQ-6.4: Given a save is open on a phone, when a laptop opens the save slot list without selecting that save, then the phone still holds the save.

### REQ-7: Delete saves and follow old links without touching another game

A player can delete a saved game and follow an old link without risking another game, so that every save slot keeps the right game and no one loses the wrong game.

Acceptance criteria:

- REQ-7.1: Given slot 1 holds a game, when the player deletes it and confirms, then slot 1 becomes empty and every other slot keeps its game.
- REQ-7.2: Given a save is held by another device, when the player deletes it from the save slot list, then the save is deleted and the slot becomes empty.
- REQ-7.3: Given a game has ended, was deleted, or had its slot taken by a different game, when an old link that names the game is opened, then no game opens, nothing changes, not even which device holds a save, and the player is offered the save slots and the dashboard.
- REQ-7.4: Given an old link names only a slot and not a game, when it is opened, then no game opens and the player is offered the save slots and the dashboard.
- REQ-7.5: Given a save slot list is out of date and slot 1 now holds a newer game, when a player deletes the older game from that list, then the newer game is not deleted and the player is told the save has changed.

### REQ-8: Show broken saves and unreadable scores without hiding the rest

A player can still see and delete a saved game that cannot be read, and still read a leaderboard that contains an unreadable result, so that one bad record does not block the rest.

Acceptance criteria:

- REQ-8.1: Given slot 2 holds a saved game that cannot be read, when the save slot list appears, then slot 2 is shown as broken with no summary and used slots 1 and 3 still show their player, score, game details, and last played time.
- REQ-8.2: Given slot 2 is shown as broken, when the player deletes it, then slot 2 becomes empty and no other slot changes.
- REQ-8.3: Given one high score record cannot be read, when the leaderboard appears, then that record is left out and every readable result still appears in score order.

### REQ-9: Compare results on leaderboards and personal bests

A player can see the best results for each game and filter them by category so that they can compare scores within the same category and track their own best.

Acceptance criteria:

- REQ-9.1: Given the Number Game page is open, when its leaderboard appears, then it shows results from highest score to lowest, each with the player ID, score, stage, difficulty, and date.
- REQ-9.2: Given the Number Game leaderboard holds results for the Easy, Normal, and Hard presets, when the player filters to the Hard preset, then only Hard preset results remain and the highest Hard score is first.
- REQ-9.3: Given the Number Game leaderboard is shown, when the player picks Sam, then Sam's best score for the Easy, Normal, and Hard presets is shown.
- REQ-9.4: Given the Block Game page is open, when its leaderboard appears, then results show the player ID, score, lines cleared, and date, and all Block Game results share one category.
- REQ-9.5: Given a Number Game ends for Sam at stage 6 with 840 points on the Normal preset, when the result is recorded, then exactly one Number Game result lists Sam, 840 points, stage 6, the Normal preset, and the date.
- REQ-9.6: Given a Block Game ends for Sam with 420 points and 17 lines, when the result is recorded, then exactly one Block Game result lists Sam, 420 points, 17 lines, and the date.
- REQ-9.7: Given the Colour Game page is open, when its leaderboard appears, then it shows results from highest score to lowest, each with the player ID, score, tiles left or the words board cleared, difficulty preset, and date.
- REQ-9.8: Given the Colour Game leaderboard holds results for the Easy, Normal, and Hard presets, when the player filters to the Hard preset, then only Hard preset results remain and the highest Hard score is first.
- REQ-9.9: Given the Colour Game leaderboard is shown, when the player picks Sam, then Sam's best score for the Easy, Normal, and Hard presets is shown.
- REQ-9.10: Given a Colour Game ends for Sam with 2860 points, 4 tiles left, and the Normal preset, when the result is recorded, then exactly one Colour Game result lists Sam, 2860 points, 4 tiles left, the Normal preset, and the date.
- REQ-9.11: Given a Colour Game ends with 0 tiles left, when its leaderboard row appears, then the tiles field says board cleared.

### REQ-10: Play the Number Game board and make matches

A player can select pairs of numbers that are equal or add up to 10 so that cleared cells open new matches and the score grows.

Acceptance criteria:

- REQ-10.1: Given a Number Game starts, when its first stage appears, then the board has 10 columns and 10 rows, every cell holds a number from 1 to 9, and grid lines separate every row and column.
- REQ-10.2: Given row 1 holds a 3 in column 2 and a 7 in column 5 with empty cells between them, when the player selects the 3 and then the 7, then both cells become empty and the score rises by 10.
- REQ-10.3: Given row 2 holds a 4 in column 1 and a 4 in column 4 with empty cells between them, when the player selects both 4s, then both cells become empty and the score rises by 10.
- REQ-10.4: Given row 3 holds a 5 in column 2 and a 5 in column 6 with empty cells between them, when the player selects both 5s, then both cells become empty and the score rises by 10.
- REQ-10.5: Given row 1 holds a 3 in column 2 and a 6 in column 5, when the player selects the 3 and then the 6, then nothing clears, the selection resets, and the two cells flash.
- REQ-10.6: Given the player selects one number, when the player selects it again, then it is deselected and nothing else changes.
- REQ-10.7: Given a new stage starts, when the player plays without Add Numbers, then a way exists to clear the whole board.

### REQ-11: Match across rows, columns, diagonals, and reading order

A player can clear pairs that see each other along a row, a column, a diagonal, or through the end of a row so that more matches open as the board empties.

Acceptance criteria:

- REQ-11.1: Given row 2 holds a 2 in column 1 and an 8 in column 4 with empty cells between them, when the player selects both, then they clear.
- REQ-11.2: Given column 2 holds a 3 in row 1 and a 7 in row 4 with empty cells between them, when the player selects both, then they clear.
- REQ-11.3: Given row 1 column 1 holds a 4 and row 3 column 3 holds a 6 with row 2 column 2 empty, when the player selects both, then they clear.
- REQ-11.4: Given row 1 column 7 holds a 3 and row 2 column 2 holds a 7, with row 1 columns 8 to 10 and row 2 column 1 empty, when the player selects both, then they clear.
- REQ-11.5: Given row 1 column 1 holds a 2 and row 3 column 3 holds an 8 with a 5 in row 2 column 2, when the player selects both, then they do not clear and the two cells flash.
- REQ-11.6: Given row 1 column 1 holds a 4 and row 1 column 3 holds a 6 with a 5 in row 1 column 2, when the player selects both, then they do not clear.
- REQ-11.7: Given row 1 column 7 holds a 3 and row 2 column 2 holds a 7 with a 1 in row 1 column 9, when the player selects both, then they do not clear.
- REQ-11.8: Given row 1 column 1 holds a 3 and row 1 column 2 holds a 7 with no cell between them, when the player selects both, then they clear.

### REQ-12: Remove empty rows and add numbers when needed

A player can use Add Numbers to bring new numbers onto the board, and empty rows close up, so that a board that looks stuck can still be cleared.

Acceptance criteria:

- REQ-12.1: Given row 2 holds its last two numbers at columns 1 and 10, when both are cleared, then row 2 disappears and every row below it moves up one.
- REQ-12.2: Given row 3 holds numbers only in columns 1, 2, and 10, when a pair clears in row 5, then the numbers in row 3 stay in columns 1, 2, and 10.
- REQ-12.3: Given 20 numbers are on the board and Add Numbers has 5 uses left, when the player uses Add Numbers, then 10 new numbers from 1 to 9 are placed right after the last number in reading order, filling the rest of its row and then new rows below, and 4 uses remain.
- REQ-12.4: Given Add Numbers has no uses left for the stage, when the player tries to use it, then it shows no uses left and the board does not change.
- REQ-12.5: Given every 3 has been cleared from the board, when Add Numbers is used later in the same stage, then no 3 is added, and when the next stage starts, then 3s can appear again.
- REQ-12.6: Given the board still holds numbers, no pair on the board has line of sight, and Add Numbers has 1 use left, when the player uses Add Numbers, then at least one pair with line of sight exists.
- REQ-12.7: Given a new stage starts, when Add Numbers appears, then it shows the full number of uses for the chosen difficulty.
- REQ-12.8: Given the board holds 10 rows and Add Numbers adds numbers past the last row, when the new rows appear, then they are added below the board and the player can scroll down to reach them.

### REQ-13: Choose a Number Game difficulty and use hints

A player can pick the Easy, Normal, or Hard preset so that the starting board's opening pairs, Add Numbers uses, and hints match how much help they want.

Acceptance criteria:

- REQ-13.1: Given a new Number Game is being set up, when the difficulty choices appear, then the Easy, Normal, and Hard presets are offered.
- REQ-13.2: Given a game on the Easy preset, when a stage starts, then Add Numbers has 8 uses, hints are unlimited, and the starting board has 5 or 6 pairs with line of sight.
- REQ-13.3: Given a game on the Normal preset, when a stage starts, then Add Numbers has 5 uses, hints are 3, and the starting board has 3 or 4 pairs with line of sight.
- REQ-13.4: Given a game on the Hard preset, when a stage starts, then Add Numbers has 3 uses, no hint control is shown, and the starting board has 1 or 2 pairs with line of sight.
- REQ-13.5: Given a game on the Normal preset with 3 hints, when the player asks for a hint, then one pair with line of sight is highlighted and 2 hints remain.
- REQ-13.6: Given a new stage starts, when it appears, then Add Numbers uses and hints are back to the full count for the difficulty.

### REQ-14: Clear Number Game stages and finish a game

A player can clear the board to reach the next stage and can see when a game is stuck or over so that every game ends in a way the player can see.

Acceptance criteria:

- REQ-14.1: Given stage 1 has one pair left, when the player clears it, then the board empties, the game does not end, the stage 1 clear bonus is added, and stage 2 starts with a full board.
- REQ-14.2: Given stage 1 is cleared, when the bonus is awarded, then the score rises by 500 in addition to the match points.
- REQ-14.3: Given stage 4 is cleared, when the bonus is awarded, then the score rises by 2000.
- REQ-14.4: Given a game is in progress, when the player looks at the board, then the current stage and score are visible.
- REQ-14.5: Given Add Numbers has 2 uses left and Reshuffle is unused, when a move leaves numbers on the board with no pair in line of sight, then the game stays open and the message suggests using both Add Numbers and Reshuffle.
- REQ-14.6: Given the board still holds numbers, no pair has line of sight, Add Numbers has no uses left, and Reshuffle has no uses left, when the last move completes, then the game ends, shows the final score and stage, records the result, and offers a new game or the dashboard.
- REQ-14.7: Given a Number Game ends, when the player returns to the save slot list, then its slot is empty.
- REQ-14.8: Given a Number Game is in progress, when the player leaves the page, then the game stays in its slot and can be continued later.
- REQ-14.9: Given stage 7 is cleared, when the clear bonus is awarded, then the score rises by 3500, which is 500 multiplied by the stage number just cleared.
- REQ-14.10: Given stage 12 is cleared, when the next stage begins, then stage 13 starts and the game continues, because the Number Game has no final stage.
- REQ-14.11: Given Add Numbers has no uses left and Reshuffle is unused, when a move leaves numbers on the board with no pair in line of sight, then the game stays open and the message suggests using Reshuffle.
- REQ-14.12: Given Add Numbers has 2 uses left and Reshuffle has no uses left, when a move leaves numbers on the board with no pair in line of sight, then the game stays open and the message suggests using Add Numbers.

### REQ-15: Show Number Game feedback and sounds

A player can see and hear what each move did so that they know which pairs cleared and when a mistake was made.

Acceptance criteria:

- REQ-15.1: Given a pair clears at row 3 columns 2 and 5, when it clears, then both cells show a burst and +10 floats up from the second cell.
- REQ-15.2: Given a pair clear also removes one empty row, when the move completes, then the score rises by 60, which is 10 for the pair and 50 for the removed row, and the floating points show +60.
- REQ-15.3: Given a cheer plays with a score pop-up, when it appears, then the Chinese words of the cheer, such as huat, appear beside the points, larger than the points, and stay for 2 seconds.
- REQ-15.4: Given sound is on, when the player selects a number, clears a pair, makes a wrong match, uses Add Numbers, uses Reshuffle, asks for a hint, clears a stage, or ends a game, then a sound plays for each of these events.
- REQ-15.5: Given sound is on, when a pair clears, then a Chinese cheer plays.
- [x] REQ-15.6: Given sound is on, when the player makes a wrong match, then a sound from the shared bad-sound pool (which combines fan shu and the comic Chinese curses/groans) plays at random, and its Chinese words float up in error colour over the second tapped cell for 2 seconds.
- [x] REQ-15.7: Given sound is on, when a move ends the game, then a sound from the shared bad-sound pool plays alone in place of the move sound, and its Chinese words float up in error colour over the final move for 2 seconds.
- [x] REQ-15.8: Given sound is muted, when a pair clears, a wrong match happens, or a move ends the game, then no sound plays, while the floating Chinese words of the blessing or curse still appear.
- REQ-15.9: Given sound is on, when the player clears a stage, then a Chinese cheer plays over a run of bells.
- REQ-15.10: Given a pair clear also removes two empty rows, when the move completes, then the score rises by 110, which is 10 for the pair and 50 for each removed row, and the floating points show +110.

### REQ-16: Play the Block Game board and receive fair hands

A player can place hands of three shapes on a 10 by 10 board so that they can fill rows and columns and keep playing as long as a hand fits.

Acceptance criteria:

- REQ-16.1: Given a Block Game starts, when the board appears, then it has 10 rows and 10 columns, is empty, keeps that size for the whole game, and has grid lines between every row and column.
- REQ-16.2: Given a new hand is dealt, when it appears, then 3 shapes are shown, one in each of 3 slots, each shape fits within a 5 by 5 area, and each has a fixed colour and a fixed orientation.
- REQ-16.3: Given a hand of 3 shapes, when the player places them, then the shapes can be placed in any order.
- REQ-16.4: Given a hand is dealt, when every order of its 3 shapes is tried, then at least one order places all 3 shapes on the board.
- REQ-16.5: Given all 3 slots become empty after a placement, when the placement and any line clears finish, then a new hand is dealt at once.
- REQ-16.6: Given a shape has a fixed orientation, when the player places it, then it cannot be rotated.
- REQ-16.7: Given a shape is placed from a slot, when the placement completes, then that slot becomes empty and stays empty until the next hand is dealt.

### REQ-17: Place Block Game shapes with a drag or with two selections

A player can place a shape by dragging it or by selecting the shape and then a destination cell so that the game works with touch, a mouse, a keyboard, or assistive technology.

Acceptance criteria:

- REQ-17.1: Given a 2 by 2 square is in slot 1, when the player drags it so its top-left corner lands at row 3 column 4, then its four cells fill row 3 columns 4 and 5 and row 4 columns 4 and 5.
- REQ-17.2: Given a 2 by 2 square is in slot 1, when the player selects slot 1 and then selects row 3 column 4, then the square is placed with its top-left corner at row 3 column 4 without a drag.
- REQ-17.3: Given a shape is in slot 1, when the player selects the shape and then a cell where it cannot fit, then nothing changes, the shape stays in its slot, and the slot shakes.
- REQ-17.4: Given the player drags a shape over the board, when it is over a possible landing place, then the cells it would fill and any rows or columns it would clear are shown before it is dropped.
- REQ-17.5: Given a shape has a fixed colour, when the player places it, then every block keeps that colour.
- [x] REQ-17.6: Given sound is on, when a shape cannot be placed or an empty slot is selected, then a sound from the shared bad-sound pool plays at random, and its Chinese words float up in error colour over the attempted landing cell (or over the slot when an empty slot is selected) for 2 seconds.
- REQ-17.7: Given a big 3 by 3 corner shape is in slot 1 and a filled cell sits in an empty part of its 3 by 3 area, when the player places the corner around that cell, then the placement is allowed and only the corner's own cells are filled.

### REQ-18: Clear Block Game lines and build streaks

A player can clear full rows and columns and keep clearing them on following placements so that a longer run of clears earns more points.

Acceptance criteria:

- REQ-18.1: Given a placement fills the last empty cell of row 4 and the last empty cell of column 7, when the placement completes, then row 4 and column 7 clear together and their crossing cell counts for both.
- REQ-18.2: Given a placement fills row 4 but no column, when it completes, then only row 4 clears, the rest of the placed shape stays, and no block falls or slides.
- REQ-18.3: Given a placement clears 2 lines with a streak of 3, when points are awarded, then the line points are 120.
- REQ-18.4: Given a placement clears a line and the streak is 0, when the placement completes, then the streak becomes 1, and each following placement that clears a line adds 1.
- REQ-18.5: Given a placement clears no line, when it completes, then the streak becomes 0.
- REQ-18.6: Given a Block Game is in progress, when the player looks at the board, then the score and streak are visible.
- REQ-18.7: Given a placement clears lines, when it completes, then the cleared cells show an effect and the points float up from the board.
- REQ-18.8: Given sound is on, when a placement clears lines, then a Chinese cheer plays over a run of bells that grows with the number of lines and the streak.
- REQ-18.9: Given a 2 by 2 square is placed and no line clears, when the placement completes, then the score rises by 4.
- REQ-18.10: Given a hand ends with a streak of 3, when the next hand's first placement clears a line, then the streak becomes 4.

### REQ-19: Finish a Block Game and free its slot

A player can see when no shape fits and have the result recorded so that a finished game leaves its slot and keeps its result.

Acceptance criteria:

- REQ-19.1: Given a hand still has shapes left and none of them fits anywhere on the board, when the last placement completes, then the game ends, shows the final score and lines cleared, records the result, and offers a new game or the dashboard.
- REQ-19.2: Given a Block Game ends, when the player returns to the save slot list, then its slot is empty.
- REQ-19.3: Given a Block Game is in progress, when the player leaves the page, then the game stays in its slot and can be continued later.
- [x] REQ-19.4: Given sound is on, when a placement ends the game, then a sound from the shared bad-sound pool plays alone in place of the placement sound, and its Chinese words float up in error colour over the placed shape for 2 seconds.
- REQ-19.5: Given sound is on, when the player places a shape, then a wooden knock plays.

### REQ-20: Control sound and respect motion settings

A player can mute or unmute all game sounds on the current device and can rely on the game to follow the device's motion setting so that sound and movement do not get in the way.

Acceptance criteria:

- REQ-20.1: Given a device opens the dashboard for the first time, when a game plays a sound, then the sound is heard.
- REQ-20.2: Given any page of the dashboard is open, when it appears, then a mute control is shown on that page.
- REQ-20.3: Given sound is on, when the player uses the mute control, then all game sounds stop and the control shows that sound is off.
- REQ-20.4: Given sound is off, when the player uses the mute control, then game sounds play again and the control shows that sound is on.
- REQ-20.5: Given the mute control, when a player sees it or reads it with assistive technology, then both the current sound state and the action the control performs are stated in words.
- REQ-20.6: Given the player mutes sound on a laptop, when the same player opens the dashboard on a phone, then sound on the phone is still on.
- REQ-20.7: Given the device is set to reduce motion, when a game shows effects, then moving effects are turned off or reduced, and the game stays playable and every result stays visible.
- REQ-20.8: Given the sound clip credits exist, when someone opens them, then each recorded clip lists its source and licence, and the Wikimedia Commons source is named.
- [x] REQ-20.9: Given sound is on across the Number Game, the Block Game, and the Colour Game, when good blessings or bad curses trigger in rapid succession, then each clip plays to completion without cutting off clips already playing.
- [x] REQ-20.10: Given sound is muted in any of the three games, when a move triggers a blessing or a curse, then no sound plays, while the floating Chinese words still appear for 2 seconds (respecting the device's reduce-motion setting).
- [x] REQ-20.11: Given the player uses menu controls outside active board play (such as the dashboard, save slots, player picker, and new-game options), then no menu sound plays, while in-game neutral sounds (tile selection, block pick-up, wooden knocks, Number Game helper actions, and celebration bells) stay active where blessings and curses do not apply.

### REQ-21: Host the dashboard for a household

A host can run the dashboard on one home machine so that players on the same local network can open it from a phone and a laptop without installing anything.

Acceptance criteria:

- REQ-21.1: Given the host follows the documented setup steps on one home machine, when the dashboard starts, then a phone and a laptop on the same local network can open it by the address the host shares.
- REQ-21.2: Given the host changes a documented setting such as the number of save slots, the address players use, or where saved games are kept, when the dashboard restarts, then it uses the new value and no code is edited.
- REQ-21.3: Given the settings documentation exists, when the host reads it, then every setting is listed with its purpose and its default.
- REQ-21.4: Given the host uses the packaged startup, when they run the documented few commands, then the dashboard starts without installing its parts by hand.
- REQ-21.5: Given the project includes a licence, when someone reads it, then the project is released under the MIT licence.
- REQ-21.6: Given the project files are shared, when someone reads them, then no passwords or secret keys are present.

### REQ-22: Rearrange the board with Reshuffle

A player can rearrange the numbers still on the Number Game board so that a board with no pair in line of sight can be made playable again without adding or removing numbers. In this requirement, a round means one whole game from its start to its game over, not one stage.

Acceptance criteria:

- REQ-22.1: Given a Number Game is in progress at stage 2 with 16 numbers on the board, no pair has line of sight, and Reshuffle is unused, when the player uses Reshuffle, then each digit still appears the same number of times, the 16 numbers fill row 1 columns 1 to 10 and row 2 columns 1 to 6, at least 3 pairs have line of sight, the stage stays 2, no pair clears, and Reshuffle shows no uses left.
- REQ-22.2: Given a new Number Game starts on the Easy, Normal, or Hard preset, when its first stage appears, then Reshuffle shows 1 use available for the run.
- REQ-22.3: Given Reshuffle was used during the current game, when the player selects Reshuffle again before the game ends, then it shows no uses left and the board does not change.
- REQ-22.4: Given Reshuffle was used during the current game and the player then clears a stage, when the next stage appears, then Reshuffle still shows no uses left while Add Numbers uses and hints return to the full count for the difficulty.
- REQ-22.5: Given Sam's game in slot 1 on a phone has reached stage 3 with 1200 points and has used Reshuffle, when Sam opens slot 1 on a laptop, then the game continues at stage 3 with 1200 points and Reshuffle shows no uses left.
- REQ-22.6: Given a Number Game is in progress, when its actions appear, then below Add Numbers the text "(resets each stage)" appears, below Reshuffle the text "(once per round)" appears, and below Hint on the Easy and Normal presets the text "(resets each stage)" appears, while the Hard preset shows no Hint and no Hint note.
- REQ-22.7: Given a Number Game is in progress with a pair in line of sight and Reshuffle unused, when the player uses Reshuffle, then the numbers are rearranged as in REQ-22.1, no pair clears, and Reshuffle shows no uses left.

### REQ-23: Play the Colour Game board and choose a difficulty

A player can play a Colour Game on a board of coloured tiles with a difficulty preset they choose so that the challenge matches how much they want to think.

Acceptance criteria:

- REQ-23.1: Given a new Colour Game starts on the Easy, Normal, or Hard preset, when the board appears, then it has 10 columns and 10 rows, every cell holds one tile, grid lines separate every row and column, and the board keeps that size for the whole game.
- REQ-23.2: Given the difficulty choices for a new Colour Game, when they appear, then the Easy, Normal, and Hard presets are offered, using 3, 4, and 5 colours.
- REQ-23.3: Given a new Colour Game starts on any preset, when the board appears, then at least one connected group of 2 or more tiles of the same colour exists.
- REQ-23.4: Given the Easy, Normal, and Hard presets use 3, 4, and 5 colours, when each board appears, then each colour has its own symbol and its own colour name, no two colours share a symbol or a colour name, and every tile of the same colour shows the same symbol and colour name.
- REQ-23.5: Given a Colour Game is in progress, when the player looks for an undo, shuffle, or helper action, then no such action is offered.

### REQ-24: Select and pop connected groups with two selections

A player can select a connected group of matching tiles and pop it with a second selection so that clearing groups stays deliberate and a mistaken selection never costs a move. Two tiles are connected only when they touch on a side, so diagonal tiles do not connect.

Acceptance criteria:

- REQ-24.1: Given row 3 columns 2 and 3 hold red tiles and no other red tile touches either on a side, when the player selects row 3 column 2, then both red tiles are highlighted, the group is shown as 2 tiles worth 10 points, no tile pops, and nothing is saved yet.
- REQ-24.2: Given row 3 columns 2 and 3 hold red tiles highlighted as a group of 2 worth 10 points, when the player selects row 3 column 3, then both tiles pop and the score rises by 10.
- REQ-24.3: Given row 1 columns 1 to 4 hold blue tiles highlighted as a group worth 60 points and row 7 columns 1 to 3 hold green tiles, when the player selects row 7 column 2, then the blue highlight clears, the green group is highlighted as 3 tiles worth 30 points, and no tile pops.
- REQ-24.4: Given row 5 column 5 holds a yellow tile with no yellow tile in the four cells beside it and a green group is highlighted elsewhere, when the player selects the yellow tile, then no tile pops, the green highlight clears, and the yellow tile and board flash or shake.
- REQ-24.5: Given a group is highlighted, when the player selects an empty cell, then the highlight and points preview clear and no tile pops.
- REQ-24.6: Given row 4 column 4 and row 5 column 5 hold red tiles and no other red tile touches either, when the player selects row 4 column 4, then the two diagonal red tiles are not treated as a group, no tile pops, and the tile and board flash or shake.
- REQ-24.7: Given a player using a finger on a phone, a mouse on a laptop, a keyboard, or assistive technology, when the player selects a group of 2 or more tiles and then selects it again, then the group highlights on the first selection and pops on the second.

### REQ-25: Let tiles fall and close empty columns

A player can see the board settle after a pop so that the remaining tiles stay in a predictable order and empty columns do not waste space.

Acceptance criteria:

- REQ-25.1: Given column 2 holds a red tile at row 7, a blue tile at row 8, a blue tile at row 9, and a red tile at row 10, with rows 1 to 6 of column 2 empty, when the two blue tiles pop, then the red tile from row 7 comes to rest at row 9, the red tile from row 10 stays at row 10, and rows 1 to 8 of column 2 are empty.
- REQ-25.2: Given column 3 becomes completely empty after a pop and columns 4 to 10 each hold at least one tile, when the pop completes, then the tiles from column 4 move to column 3, the tiles from columns 5 to 10 each move one column left, and column 10 is empty.
- REQ-25.3: Given columns 3 and 6 become completely empty in the same pop, when the pop completes, then the tiles from columns 4 and 5 move to columns 3 and 4, the tiles from columns 7 to 10 move to columns 5 to 8, and columns 9 and 10 are empty.

### REQ-26: Score pops and finish a Colour Game

A player can earn points for each pop, watch their tiles left, and see a finished game's score and bonus so that every game ends with a result they can compare.

Acceptance criteria:

- REQ-26.1: Given a Colour Game at 0 points, when a group of 2 tiles pops, then the score becomes 10.
- REQ-26.2: Given a Colour Game at 10 points, when a group of 3 tiles pops, then the score becomes 40.
- REQ-26.3: Given a Colour Game at 40 points, when a group of 4 tiles pops, then the score becomes 100.
- REQ-26.4: Given a Colour Game at 100 points, when a group of 5 tiles pops, then the score becomes 200.
- REQ-26.5: Given a Colour Game at 200 points, when a group of 10 tiles pops, then the score becomes 650.
- REQ-26.6: Given a Colour Game is in progress, when the player looks at the screen, then the score, tiles left, and difficulty preset are visible.
- REQ-26.7: Given a pop leaves a board with 0 tiles or with no two tiles of the same colour touching side by side, when the pop completes, then the game ends.
- REQ-26.8: Given a game ends with 4 tiles left on a score of 500, when the bonus is awarded, then 600 is added, the final score is 1100, and the game-over view shows 4 tiles left and a clear bonus of 600.
- REQ-26.9: Given a game ends with 0 tiles left, when the bonus is awarded, then 1000 is added and the game-over view says the board was cleared.
- REQ-26.10: Given a game ends with 12 tiles left on a score of 900, when the result appears, then no clear bonus is added and the final score is 900.
- REQ-26.11: Given a Colour Game ends for Sam on the Normal preset, when the game-over view appears, then it shows the final score and tiles left or board cleared, records exactly one result under the Normal preset, leaves its save slot empty, and offers a new game or the dashboard.
- REQ-26.12: Given a Colour Game is in progress, when the player leaves the page, then the game stays in its slot and can be continued later.

### REQ-27: Show Colour Game feedback and sounds

A player can see and hear what each Colour Game selection and pop did so that they know their points and when a move was refused or a game ended.

Acceptance criteria:

- REQ-27.1: Given a group of 3 tiles pops for 30 points, when the pop completes, then +30 floats up from the popped group.
- REQ-27.2: Given the device is set to reduce motion, when a group of 3 tiles pops, then the popped tiles keep a static highlight, the +30 stays visible, and the game stays playable.
- REQ-27.3: Given sound is on, when the player selects a tile in a valid group, then a selection sound plays.
- [x] REQ-27.4: Given sound is on, when a group of 2 tiles pops without ending the game with a clear bonus, then a wooden knock pop sound plays with no Chinese blessing and no Chinese words.
- [x] REQ-27.5: Given sound is on, when a group of 3 or more tiles pops without ending the game, then a wooden knock and a Chinese blessing from the shared good-sound pool play together, and its Chinese words appear beside the floating points.
- [x] REQ-27.6: Given sound is muted, when a group of 3 or more tiles pops, then no sound plays, while the floating points and the Chinese words of the blessing still appear.
- [x] REQ-27.7: Given sound is on, when the player selects an isolated tile, then a sound from the shared bad-sound pool plays at random, and its Chinese words float up in error colour over that tile for 2 seconds.
- [x] REQ-27.8: Given sound is on, when a pop (including a 2-tile pop) leaves 9 or fewer tiles, ends the game, and earns a clear bonus, then a Chinese blessing plays over a run of bells and its Chinese words appear beside the points and clear bonus.
- [x] REQ-27.9: Given sound is on, when a pop leaves 10 or more tiles and ends the game without a clear bonus, then a sound from the shared bad-sound pool plays alone with no pop sound and no blessing, and its Chinese words float up in error colour over the popped group for 2 seconds.

## BACKLOG

- Adding more games to the dashboard.
- Undo, shuffle, and helper actions in the Colour Game.
- Custom Number Game difficulty presets where the player sets each value.
- Undo for a Number Game match.
- Deleting player IDs.
- Harder Number Game stages, such as fewer Add Numbers uses as the stage number rises.
- Time limits on games.
- Changing how many numbers Add Numbers adds.
- Turning off diagonal or reading-order line of sight in the Number Game.
- Manual playtesting and balance tuning of Number Game difficulty values and Block Game deal values, which stay outside the automated feature scope.
- Manual review of every recorded sound clip, which stays outside the automated feature scope.
