# Design system

## Visual direction

Professional, calm and welcoming. The brand green is the classroom chalkboard: it anchors navigation, primary actions and the homepage hero. The homepage hero's memorable element is a **notice board** (ประกาศรับสมัครล่าสุด) that lists real, newest openings with their closing countdown and starting salary, instead of decorative illustration. Everything around it stays quiet: white surfaces, one type family, borders rather than shadows, and gold only as a small accent.

| Token | Value | Use |
|---|---|---|
| `--green` | `#103C30` | Main actions, brand, links |
| `--green-mid` | `#1E5543` | Icons, hover emphasis |
| `--board-deep` | `#0F3328` | Homepage hero background |
| `--board` | `#19493A` | Notice board surface on the hero |
| `--on-board-muted` | `#C3D4CA` | Secondary text on board surfaces (≥ 7:1) |
| `--gold-on-board` | `#E0C58F` | Accent text on board surfaces (≥ 5:1); deadlines ≤ 14 days |
| `--gold` | `#C4A367` | Gold button fill with dark text only |
| `--gold-ink` | `#735524` | Gold-toned text on light surfaces |
| `--paper` | `#F7F8F5` | Page canvas |
| `--surface` | `#FFFFFF` | Cards and forms |
| `--ink` | `#192D26` | Main content |
| `--muted` | `#51645A` | Supporting text (≥ 6:1 on white) |
| `--border` / `--line` | `#DCE5DF` | Card/form separators |
| `--line-strong` | `#81968C` | Form control borders |

Radius follows hierarchy rather than one value everywhere: `--r-sm` 10px for controls, `--r-md` 14px for cards and grouped lists, `--r-lg` 20px for feature surfaces (hero search, notice board). Pills (999px) are reserved for chip-style links.

Typography uses one self-hosted family, Noto Sans Thai (variable weight), with Apple/system fallbacks for Latin. Hierarchy comes from size and weight: body 16px/1.65, card titles 16–18px, section headings `clamp(23px, 2.8vw, 34px)`, hero `clamp(34px, 4.2vw, 54px)` at line-height 1.3 for Thai vowel marks. Thai headings never use all caps or decorative English eyebrow labels; long Thai phrases that must not split use `.nowrap` spans.

Gold is not used as small body text on white. Verified, warning, inactive and error states include text, not color alone. Location meta uses Thai comma order (`อำเภอ, จังหวัด`).

## Components

- Brand, button/link variants, badges, school monogram, verified label.
- Job card shows school, location, salary, employment type, subject, vacancies/deadline and optional explainable matching score. The whole card is one link target (stretched title link); the save button sits above it and is reached first by keyboard. Keyboard focus outlines the full card.
- Homepage: notice board hero, chip-style quick filters (links, never styled as a selected tab), a single-frame subject index, and a three-step stepper with connecting line (vertical on mobile).
- School monogram is initials only on a tinted square; stat cards lead with the number, then the label.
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
