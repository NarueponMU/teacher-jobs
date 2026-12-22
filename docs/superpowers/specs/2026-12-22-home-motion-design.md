# Homepage motion: a dive into the laptop, and the page arriving around it

Approved in conversation on 2026-12-22. Short design (small change: homepage only).

## Intent

Make the homepage feel alive and crafted, in the spirit of award-style motion sites, so a first-time
visitor trusts it. Everything is our own work: nothing is taken from motionsites.ai or any template.

## Goals

- On load, the hero copy arrives line by line and a gold chalk stroke draws under "ที่ตรวจสอบแล้ว",
  ending in a tick (the gold of the sign-in board).
- Desktop: scrolling past the hero dives into the laptop. The copy recedes, the laptop comes to the
  middle and grows until its screen fills the view, the rows fade, and the screen's paper colour becomes
  the paper of the "ตำแหน่งงานที่เปิดรับ" section below.
- Below the hero, each section arrives as it scrolls in: job cards rise column by column, subject icons
  pop in one by one, the verified shield on school cards stamps down, and a gold light crosses the
  schools banner once.
- Hover (fine pointers): homepage cards lift slightly and "ดู…ทั้งหมด" arrows nudge right.

## Non-goals and anti-goals

- No new dependency, no JavaScript for motion: CSS only, as the existing hero and steps already are.
- The search box is never delayed or hidden; a teacher can type at once.
- No morphing of the laptop rows into the real cards (it would need JS and risks jank).
- Failure even if it works: scroll that feels hijacked, layout shift, blank space under reduced motion,
  anything that loops.

## Constraints

- Animate only `transform`, `translate`, `opacity` (and stroke dash for the chalk line).
- Resting state of every animation is the finished state; the site-wide reduced-motion rule
  (`animation: none !important`) must leave a complete, normal-length page.
- Scroll-linked effects only inside `@supports (animation-timeline: view())`; elsewhere the page is static.
- The dive (sticky hero + ~75svh extra scroll) only at `min-width: 1100px` and enough height, and only
  with `prefers-reduced-motion: no-preference`. Phones and tablets keep the current lid-opening scroll.
- `JobCard`, `SchoolCard`, `SectionHeading` are shared: scope every new rule to homepage sections.
- WCAG 2.3.3 (motion can be turned off via OS setting), 2.2.2 (nothing moves on its own for >5 s).

## Approaches

1. **Polish across the page + one signature moment (A).** Low risk, less wow.
2. **Cinematic hero (B).** Most wow; costs 1–2 screens of scroll before listings, hard on mobile.
3. **Mix (chosen).** A everywhere, plus a short desktop-only version of B that starts after the search
   and adds about ¾ of a screen. Picked by the user for the wow of B without blocking search.
   An unpinned variant (laptop only grows while the hero scrolls away) was offered and not chosen.

## Builder's calls

- Reveals below the hero are scroll-linked (`view()`), like the existing steps line, rather than
  one-shot JS observers: no client JS, consistent with the codebase.
- Subject tiles: animate the icon and text, never the tile (the grid's 1px gap shows a grey fill
  through a transparent tile).
- Docs: update the homepage motion line in `docs/design-system.md`.
