# Design system

## Visual direction

Professional, calm and welcoming. The brand green is the classroom chalkboard: it anchors navigation, primary actions and the homepage hero. The homepage hero's memorable element is a **laptop** (ประกาศรับสมัครล่าสุด): a CSS-built, MacBook-style notebook whose screen shows the real, newest openings with their closing countdown and starting salary, instead of decorative illustration. Its lid opens when the page loads, the screen lights the board, and the openings arrive one row at a time. Everything around it stays quiet: white surfaces, one type family, borders rather than shadows, and gold only as a small accent.

| Token | Value | Use |
|---|---|---|
| `--green` | `#103C30` | Main actions, brand, links |
| `--green-mid` | `#1E5543` | Icons, hover emphasis |
| `--board-deep` | `#0F3328` | Homepage hero background |
| `--board` | `#19493A` | Raised board surfaces |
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

Radius follows hierarchy rather than one value everywhere: `--r-sm` 10px for controls, `--r-md` 14px for cards and grouped lists, `--r-lg` 20px for feature surfaces (hero search). Pills (999px) are reserved for chip-style links.

Typography uses one self-hosted family, Noto Sans Thai (variable weight), with Apple/system fallbacks for Latin. Hierarchy comes from size and weight: body 16px/1.65, card titles 16–18px, section headings `clamp(23px, 2.8vw, 34px)`, hero `clamp(34px, 3.7vw, 52px)` at line-height 1.3 (two lines beside the laptop) for Thai vowel marks. Thai headings never use all caps or decorative English eyebrow labels; long Thai phrases that must not split use `.nowrap` spans.

Gold is not used as small body text on white. Verified, warning, inactive and error states include text, not color alone. Location meta uses Thai comma order (`อำเภอ, จังหวัด`).

## Components

- Brand, button/link variants, badges, school monogram, verified label.
- Job card shows school, location, salary, employment type, subject, vacancies/deadline and optional explainable matching score. The whole card is one link target (stretched title link); the save button sits above it and is reached first by keyboard. Keyboard focus outlines the full card.
- Homepage hero laptop: every size is a multiple of `--u` (one design pixel, registered with `@property` and derived from the stage width), so the device scales as one object. The screen is a fixed 16:10 (600 x 375 design pixels) whatever the number of openings; text inside never drops below 12px, and a smaller screen shows fewer rows (container queries) instead. It holds up to 4 rows, an empty state when nothing is open, and a link to all openings.
- Homepage motion: on load the headline rises line by line, a gold chalk stroke draws under “ที่ตรวจสอบแล้ว” and ends in a tick, and the description, search and quick searches follow within about a third of a second (the search is usable throughout). In the side-by-side layout the lid opens, the screen wallpaper lights, the app window opens and rows arrive in sequence (about 2 s in all); in stacked layouts the same sequence follows the scroll as the laptop comes into view. On a window at least 1100 px wide and 700 px tall, with motion allowed, scrolling past the hero dives into the laptop: the frame holds for three quarters of a screen while the copy recedes, the laptop comes to the middle and grows until its screen fills the view, the rows fade and a paper wash finishes the edges; the openings section waits under the hero and is simply there when the hero fades and hides. On shorter desktop windows, scrolling past the hero brings the laptop toward the reader while the copy recedes. Below the hero each section arrives with the scroll: job and school cards rise column by column, subject icons pop in one after another (the tiles themselves never fade, since the lines between them are the grid's background), the verified shield stamps down on each school card, a gold light crosses the schools banner once, and the three-step line draws itself. With a mouse, homepage cards lift 3 px and the “ดู…ทั้งหมด” arrows lean right. Scroll-linked effects need `animation-timeline` support and are skipped elsewhere; the resting state of every animation is the finished state, so reduced motion shows the open laptop, the full line and every card, in a hero of normal length.
- Homepage: chip-style quick filters (links, never styled as a selected tab), a single-frame subject index, and a three-step stepper with connecting line (vertical on mobile).
- For schools (`/for-schools`): the product shown at work instead of described. One window on the board plays a sample opening from draft to hire in five parts (draft, school check, applicants, score, decisions) beside a short line of copy, then three steps on paper close the page. Its memorable element is the score: seven criteria join end to end, each as wide as its real weight, and points not earned stay as a dashed gap with the reason in the list. Scores come from `matchJob` over the fictional records in `src/lib/for-schools-sample.ts`, every window is labelled “ข้อมูลตัวอย่าง”, and no number is typed by hand. On a window at least 1100 px wide and 700 px tall, with motion allowed, the stage holds for five screens of scroll and one “ลงทะเบียนโรงเรียน” button stays in place throughout; everywhere else the parts follow each other in normal flow and each plays as it scrolls in. CSS only; reduced motion, or no `animation-timeline` support, shows every part finished.
- About (`/about`): short on purpose, one picture and two answers. The screen opens as two halves, teachers above in green and schools below in gold, with “รู้จักกัน” cut along the seam; the halves slide together, the screen tips back into an open book, its leaf turns and a paper school stands up where a teacher and a school meet (4.5 s, once; the copy and button are up after about 2 s). Below, two papers stand on a line as they are reached: the seven criteria the score uses with the four it never uses crossed out, and a sample opening stamped as checked. The criteria names are typed against `weights`, so a new criterion must be named on the page. The opening is CSS only, in book units (`--u`, one hundredth of the open book's width), and needs `tan(atan2())` for lengths; without it, or with reduced motion, the page is simply finished. `Reveal` marks a paper only when it starts below the fold.
- Job search (`/jobs`) is a live search: there is no search button. Results update about 250 ms after typing stops (Enter searches at once, Escape clears), and filters, province and sort apply as soon as they change. Each change replaces the URL inside a transition, so links stay shareable and the server renders the results; the previous results stay on screen, dimmed and `aria-busy`, until the new ones arrive, and a screen-reader status line announces the new count. Without JavaScript the forms show their submit buttons (`<noscript>`) and keep the other parameters.
- Job search header: the board surface again, with a faint graph-paper grid. The search console is one white surface holding two labelled fields (search text, province); each control fills its field, so a click anywhere in it focuses or opens it. While a search runs, the search icon turns into a spinner and a light runs along the foot of the console. `/` focuses the search box on desktop. Quick searches (`popularSearches`, shared with the homepage) are toggle buttons with `aria-pressed`.
- Job search results: the matched text is marked in each card's title, school and subject (a highlighter stroke, not a color change alone). Results that arrive from a search rise into place one after another; the first render does not animate, and the count ticks when it changes. A filter that is on shows a green border and tint. The empty state says whether nothing is open yet or nothing matches, and offers "ล้างคำค้น" / "ล้างตัวกรองทั้งหมด" for the latter.
- School directory (`/schools`) uses the same board header, live console and results behavior as job search: the console searches school names, quick chips filter by school type (`aria-pressed`, tap again to clear), and the empty state says whether no school is verified yet or nothing matches.
- School card leads with the monogram and school type, then the name (the link that covers the card, with the matched text marked), the verified label and `อำเภอ, จังหวัด`, two lines of the school's own description, and what it is hiring for: the open position count and up to three subjects. A school with nothing open says so in text.
- School monogram is initials only on a tinted square; stat cards lead with the number, then the label.
- Sign-in and sign-up share one board beside the form: a school drawn in gold hairlines on dark glass (Thai gable with finials, the flag pole out front, a faint reflection under the ground line) and a network of teachers a match travels across to reach it. On load the school and network draw themselves, the windows light one after another and the headline is wiped in line by line (about 1.6 s); afterwards only a match travelling to the school every 7 s, the flag moving and a little chalk dust remain. The form never waits for any of it. Under 851 px the board is a short band above the form with the drawing at its top right; reduced motion shows the finished drawing and only fades the copy in.
- Sign-up asks what the chosen account needs. The account switch is the board in miniature: a dark-glass thumb with a gold hairline slides between “ฉันเป็นคุณครู” and “ฉันเป็นโรงเรียน”, and the title, the field labels and the submit button all change with it. A school registers itself on this form (name, province, type, then the person who runs the account), so it starts with its school created; the profile and verification evidence come after. Field groups cross-fade in on a switch, and a gold meter fills as the password reaches its 10 characters. The board keeps to one screen: its frame stays in place while a longer form scrolls past it, so the picture never stretches and the headline stays in view; on a short screen (under 820px tall) the list of three promises steps aside. The form's rhythm runs on a 4px scale, tight within a group and wider between groups, so a teacher's form fits a laptop screen without scrolling. Province and school type are comboboxes (`Combobox`): type to narrow the list (names that start with the text come first, the matched part tinted gold, and nicknames such as กทม or โคราช count), or open it with the chevron, a click or ↓ and pick. Only an option from the list can be kept: on leaving the field an exact name or the single match left is taken, anything else falls back. Rows are 44px, the chosen one carries a check, and a search with no match says so and how to widen it. There is no step path under the title: the form is one step, and what comes next is shown on the dashboard after sign-up.
- Native labeled inputs/selects, textarea, upload feedback, submit pending/error/success.
- Three-step application and five-step job wizard, with review before commit.
- Teacher, school and admin layouts share a portal shell but have distinct navigation and server permissions.
- Native dialog for mobile search filters and confirmations; browser focus trapping and Escape behavior. The mobile filter dialog applies each change at once; its main button shows the live count ("ดู N ตำแหน่ง") and closes it.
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
