# MVP boundary and roadmap

## Delivered core

Public search and school pages; teacher registration/profile/resume/privacy preferences; server-side weighted matching; school onboarding/verification; draft job and four-type custom form builder; publication guards; immutable application/form snapshots; duplicate/capacity/deadline prevention; ATS filters/table/Kanban; interview scheduling/responses; offer/hire/withdraw/decline statuses; notifications; private downloads; organization isolation; account/school/job moderation and audit logs.

## Next implementation phases

| Priority | Work | Acceptance criterion |
|---|---|---|
| P0 before real users | PostgreSQL runtime integration and browser E2E on an unrestricted machine | Migrations, seed, teacher/school/admin flows and concurrency checks pass against dedicated PostgreSQL. |
| P0 before real users | Legal/privacy and deletion/export workflows | Named controller/contact, lawful bases, retention schedule, rights process and employment-platform legal review. |
| P0 before real users | File security/storage | Private object storage, antivirus/quarantine, quotas, retention cleanup and authorized short-lived downloads. |
| P0 before real users | Account recovery and verified email | Email verification, secure expiring reset tokens, delivery retry/outbox and production mail provider. |
| P1 | Organization invitations, member removal and organization switcher | Owner/admin/recruiter permission matrix tested with multiple schools and revoked memberships. |
| P1 | Rich normalized teacher profile | Multiple educations/experiences/licenses, skills and subjects, qualification checks against structured masters. |
| P1 | Full custom forms and templates | Number/email/date/radio/multiple-choice/file/URL, templates, immutable schemas and answer migrations. |
| P1 | Application drafts and saved searches | Resume drafts safely across sessions and notify only on explicit opt-in. |
| P1 | Formal job offers | Offer terms/version, candidate acceptance and traceable contractual workflow after legal review. |
| P1 | Deeper job editing/versioning | New versions of already published jobs with explicit applicant handling and no silent changed requirements. |
| P1 | Moderation and masters UI | Complaint/report workflow, editable subject/position/level/region data and audit. Current subject records already come from database. |
| P2 | Resume preview/PDF export | Thai font embedding and print fidelity with consent-aware personal data access. |
| P2 | Search/analytics scaling | Uncapped DB pagination, full-text/trigram indexing, background expiration/outbox jobs and aggregated reports. Current search caps fetched matching rows at 500. |
| P2 | English localization | Move remaining single-use Thai strings into message catalogs, translate validation and add language routing. No decorative nonfunctional language switcher. |
| P2 | Supabase migration | Test database-only move first, then independently decide Auth/Storage/RLS work. |

## Deliberate MVP simplifications

No real-time chat, bulk email, public deployment, paid service, production legal claims or fabricated statistics. No external message is sent when using the seeded accounts. Offers are tracked as recruitment states, not signed legal documents. Experience/preferences guide scores; only explicit minimum degree/license prerequisites block submission. Expiration is evaluated on access without a background job. SQLite validates business behavior but does not prove PostgreSQL locking or operational compatibility.
