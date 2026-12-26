# School directory: a street of school buildings

Approved by the owner on 2026-12-26 from the mock-up in `.preview/schools-redesign/` ("ทำตามแบบนี้").

## Intent

`/schools` still looked like the page `/jobs` was before its redesign: identical white cards, one school type at a time
and no numbers. A teacher could not ask the question they come with: which schools want someone who teaches my subject?

## Goals

- **One picture per thing.** An opening is a folder, a school is a building. The roof's colour is the kind of school,
  the same as its tab on the board; a room is a subject it is hiring for, on that subject's paper from `/jobs`; the flag
  is up while it is hiring.
- **Type tabs** on the foot of the board, several at once, each with its number of schools.
- **Filters:** วิชาที่เปิดรับ, ระดับชั้น, กำลังเปิดรับ. Every option says how many schools it would leave. Up to 1023 px wide
  they are in the sheet `/jobs` has. Rooms that were not asked for turn grey, and those that were come first.
- **However many openings, a card stays short.** One room for each subject, with the number of openings when there are
  several. Up to four subjects are all shown; from five on, three and a row that names how many more, with their icons.
  Pressing it opens the card: over the row below where cards stand side by side, so nothing moves, and simply longer
  where they stand in one column.
- **Columns:** 4 on a computer, 2 or 3 on a tablet, 1 on a phone.

## Non-goals

- The homepage keeps its three white school cards, and a school's own page stays as it is.
- No new dependency and no change to the data.
- Colour never says anything alone: kind and subject are always written out (WCAG 1.4.1).

## Approaches

1. **Buildings (chosen).** Same system as `/jobs`, but the two pages cannot be mistaken for each other.
2. **The folder card again.** Less to build, but a school would look like an opening.
3. **Every subject open from the start.** Nothing hidden, but one school with ten openings makes its whole row tall.

## Builder's calls

- `type`, `subject` and `level` hold several values separated by commas, as on `/jobs`; old links keep working.
- With a subject and a level both chosen, one opening has to match both.
- A room with one opening leads to it; with several, to `/jobs` with the school and the subject filled in.
- A school that signed up has no initials of its own (all share the column's default, "TM"), so its emblem is made from
  its name.
- In one column an open card folds only when asked to: folding it on a press elsewhere would move what was pressed.
