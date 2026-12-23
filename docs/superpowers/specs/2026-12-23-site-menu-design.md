# One menu bar for the whole site, by role

Approved in conversation on 2026-12-23 (approach 1, after trying a clickable mock-up).

## Intent

The menu confused people. Everyone saw the same three links whoever they were, signing in swapped the
bar for a sidebar that vanished again on `/jobs`, and several destinations had two or three entries.
A visitor, a teacher, a school and an administrator should each see their own few tasks, always in the
same place.

## Goals

- One bar on every page except sign-in and sign-up. It stays mounted between pages.
- At most five main entries per role, one entry per destination:

| Who | Main menu | Right side |
|---|---|---|
| Visitor | ค้นหางาน, ค้นหาโรงเรียน | สำหรับโรงเรียน, เข้าสู่ระบบ, สร้างบัญชี |
| Teacher | ภาพรวม, ค้นหางาน, ค้นหาโรงเรียน, งานที่บันทึก, ใบสมัคร | bell, account |
| School | ภาพรวม, ประกาศงาน, ผู้สมัคร, นัดสัมภาษณ์, ค้นหาครู | bell, account |
| Administrator | ภาพรวม, โรงเรียน, ผู้ใช้งาน, ประกาศงาน, ประวัติ | bell, account |

- Merged: "งานที่เหมาะกับฉัน" is the "ตรงกับฉันมากที่สุด" order of `/jobs`; a teacher's interviews are a tab
  beside the applications; a school's details and verification are two tabs under one account entry.
- Moved: profile and sign-out into the account menu; "รู้จัก TeachMatch" to the footer only.
- Removed: the sidebar and the duplicate links. Every old address still opens.
- Up to 850 px: signed-in users get a dock of the same five entries at the bottom; visitors get a
  full-screen menu.
- Motion: a gold chalk stroke (the homepage's) runs to the chosen entry and stretches on the way; a soft
  highlight follows the pointer; past the top the bar becomes a floating capsule that leaves on the way
  down and returns on the way up; the account and phone menus unfold from the button that opened them.

## Non-goals and anti-goals

- No new dependency, no change to permissions, data or any page's own content.
- Not a menu that covers the homepage dive or the for-schools stage, moves its neighbours when an entry
  becomes current, or makes anyone wait for an animation.

## Constraints

- WCAG 2.2: disclosure pattern with `aria-expanded`, Escape and focus return (2.1.1), current page in
  `aria-current`, weight and colour, not the gold line alone (1.4.1, 1.4.11), focus never under the bar or
  dock (2.4.11), targets of 44 px, reduced motion shows every state at once and never hides the bar (2.3.3).
- Animate `clip-path`, `translate`, `opacity` only; the current state is visible before hydration.

## Approaches

1. **One bar everywhere (chosen).** One place to learn; touches the layout of every signed-in page.
2. **Keep the sidebar, trim and group it.** Less work, but the menu still moves between pages.

## Builder's calls

- The bar lives in the layout of a route group, `src/app/(site)`; `/login` and `/register` stay outside.
  Addresses do not change. A layout is what lets the stroke travel from page to page and keeps the bar on
  screen while a page loads. `loading`, `error` and `not-found` inside the group appear under the bar.
- Menus are data in `src/lib/navigation.ts`, tested without a browser.
- The stroke moves on click, before the page arrives (`onNavigate`); `aria-current` waits for the page.
- The dock shortens ค้นหาโรงเรียน to โรงเรียน to fit five entries at 320 px.
- `/teacher/recommended` redirects with 307, so it can be taken back.
