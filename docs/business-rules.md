# Business rules

## Trust and authorization

- Guest access is limited to verified, active schools and their published jobs, within the opening/deadline window.
- A job that was published can retain a closed detail page; draft jobs are visible only to their school's members. The detail page, the application page and saving a job share one rule (`isJobPublic`).
- New school accounts create an organization before posting. Owner/administrator can edit identity, submit evidence, create/edit/publish jobs. Recruiters can read applicants, record internal notes and operate recruitment/interviews.
- School access is checked against the target object's school membership on every protected operation. Removing membership takes effect on the next request. Suspended schools lose internal recruitment and document access; their members read the reason in place of the school's pages.
- Teacher application and document access is checked by owner. Platform admins can review school evidence, but do not receive blanket access to teacher resumes.
- Public registration cannot create admin users, and neither can an administrator. `npm run admin:grant` does it for an account that has signed up, and needs the database's own address. It asks for what it needs without showing secrets, shows the database and the account, and changes nothing without a yes; it refuses a suspended account, one that belongs to a school and one with applications; it signs the account out everywhere and leaves `ADMIN_GRANTED` in the audit log. Seed requires explicit opt-in and refuses production or a non-empty user table.

## Applications

1. A transaction locks the school record (`FOR UPDATE` in PostgreSQL, serialized `BEGIN IMMEDIATE` in SQLite) before checking current job state and changing recruitment data.
2. Current time must fall in `[opens_at, closes_at)`. Job must be PUBLISHED and school active/VERIFIED.
3. Contact number, primary subject, teaching level, institution and degree are required. Required minimum degree and a valid teacher license are enforced when specified. Experience/subject preferences produce score gaps but do not automatically reject.
4. Submitted form version must match the current version; required answers and option values are validated server-side. Unknown answer keys are discarded.
5. No application is accepted after vacancy capacity is filled. The posting closes automatically when the last vacancy is filled. Hires are counted under the same school lock; concurrent hiring cannot exceed capacity through the services.
6. Database unique `(job_id, teacher_id)` prevents duplicate and concurrent submissions. A withdrawn application cannot be resubmitted in this MVP.
7. Profile, job requirements, schema version/fields, answers, consent timestamp and resume reference are frozen. Later edits to the current profile never modify a prior application.
8. Notifications, initial timeline and audit entry are committed with the application. A failed transaction cannot leave partial notifications or applications.

## State transitions

```mermaid
stateDiagram-v2
  [*] --> SUBMITTED
  SUBMITTED --> UNDER_REVIEW
  UNDER_REVIEW --> SHORTLISTED
  SHORTLISTED --> INTERVIEW_SCHEDULED
  INTERVIEW_SCHEDULED --> INTERVIEW_COMPLETED
  INTERVIEW_COMPLETED --> OFFERED
  OFFERED --> HIRED
  OFFERED --> OFFER_DECLINED
```

A school may reject a non-terminal application. A teacher may withdraw any non-terminal application before HIRED and may accept or decline an OFFERED application. Accepting is the hire itself (OFFERED → HIRED): the school has already said yes by offering, so nobody confirms twice, and the school is notified. The school may also record the hire when the two agreed elsewhere. Either way the job must have a place left and the school must not be suspended (`offerProblem`); the school's row is locked, so two teachers answering for the last place get one hire and one refusal, and the job closes when it is full. A school cannot offer a full job at all, since a hire is final and a published job cannot get more places. An offer that can no longer be accepted can still be declined. A teacher may take up more than one offer (part-time work, or a new job years later); before the second, the question that asks for confirmation names the jobs they already have. HIRED, REJECTED, WITHDRAWN and OFFER_DECLINED are terminal for the teacher and the school. Scheduling/completion transitions must use interview services, not arbitrary status updates. Transitions are verified server-side against the latest record.

While an applicant's account is suspended their applications go no further: the school cannot review, shortlist, schedule or complete an interview, offer or hire (`stepProblem`), and is told only that the account cannot be used. It may still reject the applicant or cancel an interview, and everything continues once the account is restored.

A hire recorded by mistake is put right by an administrator (`undo-hire`, from `/admin/hires`), who must give a reason. The application goes back to OFFERED, where every hire comes from, and its place is free again. The reason is in the timeline and is sent to the teacher and the school. A job that closed when it filled stays closed: its place can go to someone who has already applied, and new applicants need a new posting. The administrator's list (`listHires`) says who was hired, where, when and who recorded it, and shows nothing else of the application.

Teacher-visible timeline contains status and public messages only. Internal notes have a separate table and school-only retrieval/rendering. Rejected/withdrawn/declined applications cancel active interviews.

## Jobs and verification

- New job → DRAFT → PUBLISHED → PAUSED or CLOSED. PAUSED can resume publication if still verified, active, not expired and not held by an administrator. Closed/expired/draft jobs can be archived as permitted by the state map. Archiving does not take back an offer: the teacher can still accept it, and a job filled that way stays ARCHIVED instead of becoming CLOSED.
- Expiration is enforced at read/submission time, without requiring a scheduler. The persisted status may remain PUBLISHED while an elapsed deadline is displayed as expired and all applications are blocked. A background expiry job is backlog. The days left are counted on the calendar in Thailand (`daysLeft`), and on the last day the site says at what time the job closes (`closingIn`). A job's own page always gives the time.
- A posting gives its salary as a range between 1 and 500,000 baht (`MAX_SALARY`, also the most a teacher can ask for), or leaves both ends empty, which is shown as “ตามตกลง”. 0 is refused, because it would read as unpaid work.
- Editing a draft produces a new immutable form version. Published requirements/forms are immutable. New requirements need a new posting.
- An administrator who pauses a job (`pause-job`) holds it: the reason is required, stored in `job_posts.admin_hold` and sent to the school. It also works on a job the school paused itself. A held job is hidden from everyone but its school and administrators, its school cannot publish it (`isHeld`, `jobMoves`), and it stays hidden if the school closes it. The school may ask for another look once per reason (`hold_appeal`). Only an administrator lifts the hold (`release-job`); the job is then PAUSED and the school publishes it itself. Holding does not check new jobs: a school that keeps posting the same thing has to be suspended.
- Changing the name, province or school type of a school that is VERIFIED or PENDING sets NEEDS_INFO, because its evidence is for the old identity. Evidence that was still waiting becomes OUTDATED. Jobs cease public visibility until new evidence is approved. Other details can change at any time.
- An approval names the submission the administrator had in view, and is refused (409) once the school has sent another.
- Approval and re-verification decisions are audited and notify the organization.
- For a government school (`school_type` โรงเรียนรัฐบาล) a teacher reads that the official application and examination are still required: on the job's page, above the consent before sending, and on their application until it ends without a job (`OfficialProcessNote`). Demonstration and vocational schools can belong to the state too, but the site does not know which do.

## Inviting teachers

- Any member of a verified, active school can invite a teacher to one of its open jobs. The teacher must be discoverable, open to work and active, and must not have applied for that job.
- A teacher is invited to a job once. The check runs under the school lock, so two members pressing at the same time send one invitation.
- A school sends at most 30 invitations a day (`INVITES_PER_DAY`), for all its jobs and members together; the day starts at midnight in Thailand. They are counted under the school lock (`invitationsToday`), and the search page says how many are left.
- The invitation is a notification that links to the job (`INVITATION` in `src/repositories/index.ts`); there is no table of its own. It gives the school no contact details or documents: those still open only with an application.

## Interview rules

Times are accepted as ISO UTC; browser datetime-local values are converted explicitly from Asia/Bangkok. A teacher may accept, decline or request reschedule before the interview starts, and may change that answer until the school sends a replacement (`interviewAnswers`): someone who asked for another time can still take the first one. The school is notified of every answer. Declining is final, and the same answer twice is refused (409). Scheduling a replacement cancels the old live invitation; one the teacher declined stays DECLINED, so the record shows who said no. A partial unique database index permits only one live interview per application. A school can mark completed only after the start time, with a scheduled/accepted invitation, and while the application is in the interview stage.

## Matching

| Criterion | Weight |
|---|---:|
| Subject | 30 |
| Degree + required valid license | 20 |
| Province preference / residence | 15 |
| Experience (proportional up to minimum) | 15 |
| Expected salary within disclosed maximum | 10 |
| Teaching level | 5 |
| Relevant skills | 5 |

Unknown criteria receive no points and reduce reported data coverage. Weights are not renormalized, so missing information cannot inflate a score. Each criterion displays earned/possible points, rounded to whole ones, with explicit required-qualification gaps; the score is the sum of those, so what is shown adds up. No gender, age, religion, appearance or sensitive personal traits participate. No algorithmic automatic rejection occurs based on score. Explicit prerequisites are validated independently.

The same service ranks jobs for teachers, submitted candidates for a posting, and discoverable teachers against a selected posting. Independent discovery returns only opted-in, open-to-work, active accounts. All of them are scored before the page shows the best 100, and it says how many there are. It excludes contact information and document links.

## Data, security and prototype limits

- Stored passwords use salted Node scrypt. Opaque random sessions are hashed in DB and expire after seven days. Suspended accounts cannot use their existing sessions; admin suspension deletes sessions.
- Suspending a school or an account requires a reason (`suspended_for`), which is removed when it is restored. A school's members are notified of both. A person reads it when signing in with the right password (403); a wrong password gets the same answer as an unknown email (401). Suspending what is suspended, or restoring what is not, is refused (409) and leaves no audit entry. The site has no way to answer a suspension yet.
- Login attempts use persistent per-client (IP) and per-email windows, registration a per-client window, and mutations/uploads per-user rate limits. The client IP comes from `X-Forwarded-For` only with `TRUST_PROXY=true`; otherwise all clients share one bucket with a higher ceiling. CAPTCHA, email verification and an edge rate limiter remain production work.
- Mutations require an allowed Origin; JSON bodies are bounded to 128 KB, multipart bodies to 6 MB, each PDF to 5 MB. Database access uses parameterized SQL.
- Documents are PDF-only, signature-checked, randomly named, kept outside public assets, and sent with attachment/no-store/sandbox headers. MIME/signature checks do not replace malware scanning.
- Retention, deletion/export requests, legal basis documentation and processing agreements require production implementation and legal review. This MVP has no real email service, transactional offer letter or external hiring integration.
