# Job search page: subject tabs and folders

Approved by the owner on 2026-12-26 from the mock-up in `.preview/jobs-redesign/` ("ทำตามแบบนี้").

## Intent

On `/jobs` the filter column left room for only two wide white cards in a row, and every card looked the same. Show
more openings at once, let a teacher tell subjects apart at a glance, and make filtering quick on every screen.

## Goals

- **Subject tabs.** The subjects stand on the foot of the green board like the dividers of a teacher's binder, each on
  its own paper with its icon and how many openings it has. Several can be chosen. Once one is, the others step back
  into the board, so colour says what is on the page.
- **Filters above the results.** ระดับชั้น, เงินเดือน, การจ้างงาน and ประเภทโรงเรียน open a small panel; รับครูจบใหม่ and
  ไม่บังคับใบอนุญาต are switched on with one press. Every option says how many openings it would leave, and one that
  leaves none cannot be pressed. Salary is a slider under a bar chart of where the openings start.
- **Up to 1023 px wide** the panels become one sheet that comes up from the foot of the screen.
- **Openings are folders** in their subject's colour: subject on the tab, title on the cover, and on the white page
  inside first the pay, then level, school, place, kind of employment, vacancies and deadline.
- **Columns** follow the room there is: 4 on a computer (3 on a narrow one), 3 on a tablet (2 on a narrow one), 1 on a
  phone.
- 12 openings on a page, so every full row is full.

## Non-goals and anti-goals

- The search console, live results, address in the URL, notes above the results and "nothing found" help stay as they are.
- No new dependency. No change to the data or to permissions.
- Colour never says anything alone: subject name and icon always go with it (WCAG 1.4.1).
- The homepage's notice board and the teacher's overview keep their pinned notes.

## Approaches

1. **Tabs and folders (chosen).** Most openings on a screen and subjects told apart fastest.
2. **White cards with a coloured tab.** Calmer, but subjects are slower to tell apart.
3. **A restyled filter column.** Familiar, but room for three cards at most.

## Consequences the owner agreed to

- The card shows the level always and no longer the school's initials.
- The tabs take the place of the quick searches "เปิดรับมากที่สุด" on this page; the homepage keeps them.
- Saved jobs and a school's page use the same card, so they change too.
- Choosing several values needs the search itself to accept them.

## Builder's calls

- Several values share one parameter, separated by commas (`subject=math,science`); old links keep working, and a form
  sent without JavaScript, which repeats the parameter, is understood too.
- Counts leave out the filter they belong to and keep all the others, so an option's number is what choosing it alone
  would show.
- The filters are real checkboxes and a real slider in `<details>` and `<dialog>`, so the keyboard, screen readers and
  browsers without JavaScript need nothing special.
- A signed-in teacher's score stands under the title, on the cover.
