# Design system

## Visual direction

Professional, calm and welcoming. British green anchors navigation, primary actions and the hero. Ivory surfaces, generous spacing and restrained gold accents distinguish the education focus from a generic admin template. The campus illustration is a local SVG; no external image/font request is needed for the primary layout.

| Token | Value | Use |
|---|---|---|
| Primary | `#103C30` | Main actions, hero, brand |
| Secondary | `#1E5543` | Hover/emphasis |
| Gold | `#C4A367` | Accent surfaces with dark text |
| Background | `#F7F8F5` | Page canvas |
| Surface | `#FFFFFF` | Cards and forms |
| Primary text | `#18251F` | Main content |
| Muted text | `#6B756E` | Supporting text |
| Border | `#E0E5E0` | Card/form separators |

Gold is not used as a small white-background body-text color. Verified, warning, inactive and error states include text, not color alone. Font stack: Noto Sans Thai if installed, Apple/system sans-serif, Thonburi, Tahoma. Headings use weight/size rather than all-uppercase Thai. English eyebrow labels are secondary to Thai headings.

## Components

- Brand, button/link variants, badges, school monogram, verified label.
- Job card shows school, location, salary, employment type, subject, vacancies/deadline and optional explainable matching score.
- Native labeled inputs/selects, textarea, upload feedback, submit pending/error/success.
- Three-step application and five-step job wizard, with review before commit.
- Teacher, school and admin layouts share a portal shell but have distinct navigation and server permissions.
- Native dialog for mobile search filters and confirmations; browser focus trapping and Escape behavior.
- Application timeline, private notes, interview card, notifications, empty/loading/error states.
- ATS table/Kanban toggle, keyword/job/status filters and score sorting. Status changes happen in the candidate detail view, not unvalidated drag-and-drop.

## Responsive rules

| Width | Behavior |
|---|---|
| >1100 px | Public cards in three columns; full portal sidebar |
| 851–1100 px | Compact spacing/sidebar; forms remain readable |
| 651–850 px | Two-column or reduced layouts; dashboard side panels stack |
| ≤650 px | Single-column cards/forms, horizontal portal navigation, public mobile menu, filter dialog |

Search parameters are retained in query strings and pagination links. Tables scroll within their own container. Native form controls are at least 44 px; small icon actions retain visible focus. Mobile form inputs use 16 px text to avoid forced zoom. Reduced-motion preferences disable animation. Print CSS removes navigation/actions for readable records.

## Accessibility and honest states

Semantic landmarks, a skip link, explicit labels, required markers, alert/status feedback, visible focus, aria-pressed save/view buttons and expanded menu states are implemented. Server states are not inferred from colors. All supplied seed data is marked fictional, statistics query the database, and there are no fabricated testimonials or partner counts.

A complete browser/device/screen-reader and WCAG contrast audit remains a release check. The restricted execution environment did not permit opening a browser preview; see testing.md for exactly what was verified.
