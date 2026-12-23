# Homepage search and notice board

## Intent

The homepage search was a box inside a box with a button, and the openings section was plain white; with no
openings it was an empty dashed box. Make the search behave like the one on /jobs, and make the openings
inviting and colourful both when there are jobs and when there are none.

## Goals

- **One search in two places.** The homepage uses the /jobs console itself: two labelled fields on one white
  surface, no search button, results as you type. The laptop beside it is the results screen.
- **A way on without a button.** Enter opens /jobs with both fields. A line under the console says how many
  openings match and links to them, so mouse and touch have a visible path too.
- **Notice board.** The openings are notes pinned to the brand's chalkboard. Each note's paper, icon and
  heading carry its subject's colour; the subject tiles below use the same colours.
- **Nothing open is still useful.** One wide note invites the teacher to make a profile that verified schools
  can find, which the product already supports.

## Non-goals and anti-goals

- No job alerts are promised: the product has none.
- No page change while someone is typing or choosing a province (WCAG 3.2.2).
- No new dependency; no change to the search query, permissions or data.
- Colour never carries the subject alone: the name and icon are always there (1.4.1).

## Approaches

1. **Board with subject colours (chosen).** B, the notice board, as the frame, with A's subject colours.
2. **Subject first (A alone).** Colourful, but without openings it leads with tiles that lead nowhere.
3. **Old layout with a little colour (C).** Dropped by the owner.

## Builder's calls

- The homepage reads `q` and `province` from its own address, so counts come from the same query as /jobs and
  Back restores the search.
- Quick filters hide when nothing is open, and tiles stop repeating "ยังไม่มีตำแหน่ง".
- A note swings from its pin as it arrives and straightens under the pointer. Subject names never fade: they
  used to stay invisible until the grid was halfway up the window.
- The hero's copy starts on the same line as the menu bar and every section below.
- Subject colours are CSS custom properties chosen by `data-subject`; every text pair is at least 4.8:1.
- Generated pictures come later: the icon area of a tile and of the empty note is where they will go.
