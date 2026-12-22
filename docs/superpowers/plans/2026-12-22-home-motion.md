# Homepage Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a hero load sequence, a desktop-only "dive into the laptop" scroll scene, and scroll reveals plus hover on the rest of the homepage.

**Architecture:** CSS only (keyframes, `animation-timeline: view()` and named view timelines, `position: sticky`), with small markup hooks in `src/components/home-view.tsx`. All new CSS lives in one block in `src/app/globals.css` after the existing homepage hero/steps rules, and every selector is scoped to homepage-only classes.

**Tech Stack:** Next.js 16.5 / React 19.2, plain CSS in `globals.css`, Playwright for e2e.

**Spec:** `docs/superpowers/specs/2026-12-22-home-motion-design.md`

## Global Constraints

- No new dependency and no client JavaScript for motion.
- Animate only `transform`, `translate`, `opacity`, and `stroke-dashoffset`.
- The finished state is the resting state; the site-wide `@media(prefers-reduced-motion:reduce) { * { animation: none!important } }` must leave a complete page.
- Scroll-linked rules only inside `@supports (animation-timeline: view())`.
- The dive (sticky + extra scroll) only under `(min-width: 1100px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)`.
- Never scope new rules to shared classes alone (`.job-card`, `.school-card`, `.section-heading`, `.jobs-grid`): prefix with `.home-jobs`, `.home-subjects`, `.schools-section`, `.recruit-banner`.
- Nothing loops; nothing moves on its own for more than 5 s.
- No commit or push until the user says so.

## Review Focus

- Reduced motion on desktop: the hero must not keep its extra ~75svh height (blank pinned scroll). Pinned by test in Task 2.
- Short desktop window (1440×650): no pin. Pinned by test in Task 2.
- Phone width (390×844): no pin, current lid scroll kept. Pinned by test in Task 2.
- Browsers without `animation-timeline` (Firefox, older Safari): every hidden `from` state must sit inside `@supports`, so content is fully visible. Checked by reading the CSS block in Task 3 (Chromium cannot emulate this).
- Empty homepage (no open jobs): the laptop shows `.mb-empty`; the dive must still end on plain paper. Checked manually in the browser in Task 2.

---

### Task 1: Hero load sequence and chalk tick

**Files:**
- Modify: `src/components/home-view.tsx` (hero `<h1>`)
- Modify: `src/app/globals.css` (new block "Homepage motion (2026-12)")
- Create: `tests/e2e/home-motion.spec.ts`

**Interfaces:**
- Produces: classes `.hero-line` (each h1 line, `display: block`), `.hero-verified` (the "ที่ตรวจสอบแล้ว" span, `position: relative`, also `.nowrap`), `.hero-chalk` (decorative `<svg aria-hidden="true">` with one `<path pathLength={1}>`), keyframes `hero-rise`, `hero-chalk`.

- [ ] **Step 1: Write the failing test** `homepage heading reads as one sentence and its chalk tick is decorative`: at `/`, `getByRole('heading', { level: 1 })` has text `หางานสอนที่ใช่ในโรงเรียนที่ตรวจสอบแล้ว`; `.hero-chalk` has `aria-hidden="true"`; immediately after `goto`, `#home-q` is visible and editable.
- [ ] **Step 2: Run it and see it fail** (no `.hero-chalk` yet). Run: `npx playwright test --config <scratch config reusing :3100> -g "chalk tick"`.
- [ ] **Step 3: Implement.** h1 → two `.hero-line` spans; the second ends with `.hero-verified` containing the text and the SVG (viewBox `0 0 300 24`, `preserveAspectRatio="none"`, path: hand-drawn underline that ends in a tick). CSS: lines `hero-rise` (opacity 0 + `translate: 0 .5em` → rest) 700 ms, delays 0 / 90 ms; chalk `stroke-dashoffset 1 → 0`, 900 ms, delay 550 ms, `stroke: var(--gold-on-board)`, `vector-effect: non-scaling-stroke`; paragraph, `.hero-search`, `.hero-popular` rise with delays 180 / 260 / 340 ms. Ease `cubic-bezier(.16, 1, .3, 1)`. Reduced motion: the global rule already removes it.
- [ ] **Step 4: Run the test and see it pass.**

### Task 2: Desktop dive into the laptop

**Files:**
- Modify: `src/app/globals.css` (same block; replaces the `min-width: 1100px` `mb-approach` / `hero-recede` rules)
- Modify: `tests/e2e/home-motion.spec.ts`

**Interfaces:**
- Consumes: existing `.home-hero` (`view-timeline: --home-hero`), `.home-hero-inner`, `.mb-float`, `.mb-app`, `.mb-glare`.
- Produces: keyframes `hero-dive` (on `.mb-float`), `hero-dive-copy` (on `.home-hero-copy`), `hero-dive-fade` (on `.mb-app > *` and `.mb-glare`).

- [ ] **Step 1: Write the failing tests.**
  - `desktop hero pins for the dive`: 1440×900, `/`: `.home-hero` height − `.home-hero-inner` height ≥ 600 px.
  - `reduced motion keeps the hero at its normal length`: same viewport with `page.emulateMedia({ reducedMotion: 'reduce' })`: difference ≤ 1 px.
  - `phones and short windows keep the hero at its normal length`: 390×844 and 1440×650: difference ≤ 1 px.
  - `the dive ends with the screen filling the view`: 1440×900, scroll to the end of the pin, `.mb-float` computed transform matrix scale (`a`) ≥ 2.5.
- [ ] **Step 2: Run them and see the pin and scale tests fail.**
- [ ] **Step 3: Implement.** Under the dive media + `@supports`: `.home-hero::after { content: ''; display: block; height: 75svh }`, `.home-hero-inner { position: sticky; top: 0 }`. Timeline `--home-hero`, range `contain 0%` → `contain 100%`. `.mb-float`: `transform-origin` at the screen centre; to `translate(-18%, 4%) scale(4)`. Copy: to `opacity: 0; translate: -6% 0`, over the first 45%. App rows/head/more link and glare: to `opacity: 0` between 55% and 85%. Keep the existing stacked-layout (`max-width: 1099px`) rules untouched. Remove the old desktop `mb-approach` / `hero-recede` rules and keyframes.
- [ ] **Step 4: Run the tests and see them pass.** Then check in the browser at 1440×900 that the end of the pin shows only paper and that it joins the jobs section without a seam, with and without open jobs.

### Task 3: Reveals below the hero, hover, docs

**Files:**
- Modify: `src/components/home-view.tsx` (section classes `home-jobs`, `home-subjects`; `style={{ '--i': index }}` on subject `<li>`)
- Modify: `src/app/globals.css` (same block)
- Modify: `docs/design-system.md` (homepage motion line)
- Modify: `tests/e2e/home-motion.spec.ts`

**Interfaces:**
- Produces: keyframes `home-rise`, `home-pop`, `home-stamp`, `home-sweep`; named timeline `--subjects` on `.home-subjects .subject-index`.

- [ ] **Step 1: Write the failing test** `every homepage section is fully visible once scrolled past`: 1440×900, scroll to the bottom in steps, then the first `.home-jobs .job-card`, the first `.home-subjects .subject-index-icon`, the first `.schools-section .verified svg` all have computed `opacity` `1`; and `.home-jobs` exists (fails until the class is added).
- [ ] **Step 2: Run it and see it fail.**
- [ ] **Step 3: Implement**, all inside `@supports`:
  - `.home-jobs .section-heading`, `.schools-section .section-heading`: `home-rise`, `view()` range `entry 10%` → `entry 90%`.
  - `.home-jobs .jobs-grid > .job-card`: `home-rise` (`translate: 0 24px`, opacity 0), range `entry 0%` → `cover 30%`; columns offset by +8% per column for 3 columns (>1000 px) and 2 columns (651–1000 px).
  - Subjects: `.subject-index-icon` `home-pop` (scale .4, rotate −12deg, opacity 0) and `.subject-index-name`, `.subject-index-count` `home-rise`, on `--subjects`, range `cover calc(10% + var(--i) * 4%)` → `cover calc(24% + var(--i) * 4%)`. Never animate the tile itself.
  - `.schools-section .school-card`: `home-rise`; `.verified svg`: `home-stamp` (scale 2.2, rotate −15deg, opacity 0) on the card's `view()`, range `cover 20%` → `cover 34%`.
  - `.recruit-banner::before`: a gold band (`linear-gradient(105deg, transparent 35%, #e0c58f33 50%, transparent 65%)`) `translate: -100% 0` → `100% 0`, range `entry 60%` → `cover 60%`; banner content stays above it.
  - Hover, `@media (hover: hover) and (pointer: fine)`: `.home-jobs .job-card`, `.schools-section .school-card` `transform: translateY(-3px)` on hover, transition 200 ms; `.home-jobs .text-link svg`, `.schools-section .text-link svg` `translateX(3px)`.
  - Update `docs/design-system.md` line "Homepage motion" to describe load sequence, dive (desktop, ≥700 px tall, motion allowed), reveals and hover.
- [ ] **Step 4: Run the test and see it pass.** Then: `npm run lint`, `npm run typecheck`, `npm test`, all clean.
