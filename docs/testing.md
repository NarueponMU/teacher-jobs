# Test report and release checks

Tested locally on macOS arm64 with Node 22.20.0 and npm 10.9.3. The delivery contains automated unit, database integration and browser test source.

## Executed

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed (no warnings) |
| `npm test` | Passed: 45 tests, 0 failures (23 unit tests, 21 database integration subtests, 1 parent suite test) |
| `npm run build` | Production webpack build passed; all public and protected route modules compiled |
| SQLite migrations and seed | Executed; 10 fictional schools, 30 jobs, 20 teachers, applications/interviews/notifications |
| SQL migration re-run | Applied missing versions only; existing data preserved |
| CSS syntax | Parsed with PostCSS; responsive grid values checked for balanced syntax |
| Static homepage render | Server components rendered from SQLite records to a labeled, read-only HTML design preview |

SQLite results do not prove PostgreSQL behavior: in a descending sort, for one, PostgreSQL puts empty values first and SQLite puts them last. CI therefore runs the database tests on both, SQLite in “Typecheck, lint, test, build” and PostgreSQL 17 in “Migrations on PostgreSQL”.

## Unit coverage

Matching weight total and bounds, missing-data coverage, salary nondisclosure, proportional experience, expired/optional license, required degree, case-insensitive skills, absence of sensitive ranking inputs; profile completeness vs minimum eligibility; Bangkok end-of-day license validity; state transitions and terminal states; opening/deadline boundaries; suspended/unverified schools; salary/date/custom-form validation; role escalation/consent validation; unsafe portfolio protocols; salted password verification.

## Database integration coverage

An isolated, temporary SQLite database is created and removed by the test process. Production `.env` data and demo database are not used. Test-only document storage is separate and removed afterwards.

To run the same tests on PostgreSQL, start the local one with `docker compose up -d db` and give them an empty database of their own. They only accept one on this machine whose name ends in `_test`:

```bash
docker compose exec db dropdb -U teachmatch --if-exists teachmatch_test
docker compose exec db createdb -U teachmatch teachmatch_test
TEST_DATABASE_URL=postgres://teachmatch:teachmatch_local_only@127.0.0.1:55432/teachmatch_test npm test
```

- Registration, normalized login, opaque session lookup, suspended-user access and duplicate email.
- Draft before verification; publication denial; private evidence submission and admin approval.
- Immutable published requirements and versioned schemas; an archived private draft never acquires a publication timestamp.
- Required answers, stale version and incomplete profile checks.
- Concurrent duplicate submission: exactly one application, initial history and teacher success notification.
- Profile/resume snapshot consistency after editing current profile.
- Organization isolation for applicant reads, jobs, internal notes and private documents.
- Internal notes remain separate from public timeline.
- Cannot skip recruitment stages or operate school actions as a teacher.
- Invitation, acceptance, reschedule replacement and one-live-interview invariant.
- Interview completion time gate, offer and hire transitions.
- Capacity guard for new applications and concurrent hires.
- Submission-time minimum degree, valid license and elapsed deadline checks.
- Candidate discovery opt-in/open-to-work and contact/document redaction.
- Inviting a teacher: only to an own open job, only a teacher who can be found and has not applied, once even when two members press together, and no more than the day's limit.
- A hire recorded by mistake: only an administrator takes it back, once and with a reason; both sides are told, and the place can be filled again.
- Recruiter permission restrictions and immediate revocation on membership removal.
- Suspended school visibility/access; re-verification after identity changes.
- Persistent rate limit and audit records.
- PDF signature/type/size validation.

## Prepared but not executed here

`npm run test:e2e` also covers the site menu for every role and width (`menu.spec.ts`) and the teacher's profile and application (`application-form.spec.ts`: the way back to a job, drafts kept through a failed save, the numbers and the picture, optional questions, keyboard only, five screen sizes, layout and target size, reduced motion) and the teacher's overview (`teacher-overview.spec.ts`: a new teacher and a busy one, where every stop leads, keyboard order, five screen sizes, reduced motion; its rules are in `tests/journey.test.ts`) and the school's side (`school-overview.spec.ts`: from sign-up to an open post and an invitation, a way on from every page, the way back after signing in, five screen sizes, reduced motion; its rules are in `tests/school-journey.test.ts`) and the school's profile (`school-profile.spec.ts`: a new school and an account without one, dropping changes and taking them back, a failed save, the question before a change that needs new papers, a recruiter's view, five screen sizes, reduced motion; its rules are in `tests/school-form.test.ts`) and a teacher's answer to an offer (`offer.spec.ts`: accepting on a phone until the school hears of it, declining, five screen sizes) and the way back after signing in for every teacher page and the application form (`signed-in.spec.ts`) and the job filters (`job-filters.spec.ts`: several subjects, old links, what each option says it leaves, the salary slider, the sheet on a phone, twelve widths from 320 to 1920 px, what the sticky line may cover, keyboard, reduced motion, no JavaScript). Its journeys are four Playwright scenarios: guest search/details, teacher registration/profile/application/duplicate handling, school onboarding/admin approval/publication, and responsive navigation/filtering at 390/768/1440 px.

Browser tests open pages with `open()` from `tests/e2e/open.ts`, not `page.goto()`: the browser reports a page as loaded while `loading.tsx` is still shown and before React answers clicks. After a link inside the site, `arrived()` waits for the page in the same way. `npm run test:e2e` starts the dev server; CI runs the same tests on a production build (“Browser tests”), and so does `npm run build && CI=1 npm run test:e2e`.

The execution sandbox rejected listening on `127.0.0.1:3100` with `EPERM`, so the actual Next.js server and browser journeys could not run. Docker access was denied at the Docker socket; network DNS to npm was unavailable. Dependencies used for compilation came from the pre-existing package cache. PostgreSQL `pg` was not cached and must be installed when running the PostgreSQL configuration.

A browser preview request for the local HTML file was also rejected by browser URL policy. No workaround or public deployment was used. The HTML preview is a standalone read-only deliverable; its buttons explicitly explain that the live server is required.

## Required release validation

1. On an unrestricted machine, start the dedicated PostgreSQL service, install `pg`, migrate, seed and verify `/api/health` returns `postgresql`.
2. Confirm that the database tests passed on PostgreSQL in CI (see “Database integration coverage”). They cover simultaneous duplicate applications and hires, and school suspension; check membership removal by hand.
3. Run Playwright, inspect browser console/network responses, and visually check actual pages on desktop/tablet/mobile. Browser test source has not been represented as passed.
4. Run keyboard/screen-reader/contrast checks across forms, dialog focus and portal navigation; verify private file downloads do not become public/cached.
5. Test expired cookies, denied Origin, missing/oversized bodies, invalid status actions, disabled users, storage errors and database unavailability through HTTP.
6. Finish production security, legal/privacy, storage scanning and account recovery work in roadmap before accepting real data.
