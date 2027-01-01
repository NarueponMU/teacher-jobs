# System architecture and decisions

## Scope

A modular monolith with one Next.js deployment, a PostgreSQL database, and private document storage. The first delivery covers the core teacher → school → administrator recruitment loop. SQLite is an explicitly selected local demonstration/test adapter, not a production substitute or automatic database-failure fallback.

## Architecture

```mermaid
flowchart TD
  Browser["Responsive browser UI"] --> Pages["Next.js server pages"]
  Browser --> API["Route handlers"]
  Pages --> Auth["Session and role checks"]
  API --> Auth
  Auth --> Services["Recruitment services"]
  Services --> Repositories["Parameterized SQL and transactions"]
  Repositories --> DB["PostgreSQL / explicit SQLite demo"]
  Services --> Files["Private document storage"]
```

Mutations reside in services and receive the authenticated database user, never an actor ID accepted from the request body. HTTP handlers validate Origin, bound request size, resolve sessions, rate limit, and return sanitized errors. Forms perform browser validation and services perform Zod and business validation. Server pages use repositories for reads after role/ownership authorization.

## Decisions

| Decision | Rationale / consequence |
|---|---|
| Next.js 16.4.1, React 19.2.8, Tailwind 4.3.3 | Versions available in the local package cache, compiled together successfully on Node 22.20.0. Exact versions are pinned. |
| Typed SQL + `pg`, not Prisma | No cached Prisma runtime was available. Direct SQL makes both adapters share transaction/services and transparent migrations. A future ORM can replace the repository boundary. |
| Optional `pg` install | SQLite demo can run offline without `pg`. PostgreSQL requires explicit driver installation; absence never triggers a fallback. The runtime import is deliberately external to the webpack bundle. |
| Webpack for dev/build | Consistent handling of optional PostgreSQL driver and Node SQLite, verified production compilation. |
| Native forms + Zod | React Hook Form was not available offline. Uses standard HTML labels/validation, controlled state only for multi-step forms, shared submit feedback, and server validation. |
| UUID values stored as TEXT | Application-created UUIDs; deterministic identifiers only in demo seeds. Portable relational schema, no database-specific extension needed. |
| UTC ISO timestamps stored as TEXT | Strict ISO UTC values are comparable in both engines and rendered in Asia/Bangkok. Could migrate to TIMESTAMPTZ for PostgreSQL-specific analytics later. |
| JSON snapshots stored as TEXT | Immutable serialized profile, job requirements, form schema and answers. Domain arrays are JSON text. No PostgreSQL-specific JSON operator is required. |
| One active organization in current UI | Membership table supports multiple organizations; UI selects one. Organization switcher/invitations are backlog. Every mutation still authorizes the specific target organization. |
| Published requirements are immutable | Prevents changing qualifications under existing applicants. Editing a draft creates a new immutable form version; post-publication changes require a new posting. |
| Node scrypt + opaque server sessions | Uses established Node primitives. Random session tokens are hashed in DB; HttpOnly/SameSite cookies, Secure in production. No authorization claims trusted from client cookies. |
| Private PDF files | Download is authorized per request, attachment only; not under `public/`. Local storage is MVP-only; object storage, scanning and quotas are required before production. |
| System font stack | No remote font dependency. Uses Noto Sans Thai when present, then macOS/OS Thai fonts. Self-host licensed font files as a later refinement. |

## Entity relationships

```mermaid
erDiagram
  users ||--o| teacher_profiles : owns
  users ||--o{ sessions : authenticates
  users ||--o{ school_members : joins
  schools ||--o{ school_members : includes
  schools ||--o{ school_verifications : submits
  schools ||--o{ job_posts : publishes
  subjects ||--o{ job_posts : classifies
  subjects ||--o{ teacher_profiles : specializes
  job_posts ||--o{ form_versions : versions
  job_posts ||--o{ applications : receives
  users ||--o{ applications : applies
  form_versions ||--o{ applications : freezes
  applications ||--o{ application_history : tracks
  applications ||--o{ interviews : schedules
  applications ||--o{ candidate_notes : records
```

Users and schools have a many-to-many relationship through membership roles. A user has at most one teacher profile. A school owns many jobs; a job has many application-form versions and applications. An application fixes the version ID and copies both field schema and profile data into its snapshot. `(job_id, teacher_id)` is unique. Foreign keys protect referenced users, jobs, schools, documents and forms. School ID on applications is derived from the job by the service, never accepted as input.

Other tables: `documents`, `saved_jobs`, `notifications`, `audit_logs`, `login_limits`, and migration bookkeeping. Repeating education/experience records are intentionally represented by a highest-degree record and free-form experience in the initial MVP; normalization into child collections is a planned extension.

## User flow

```mermaid
flowchart TD
  Browse["Browse jobs as guest"] --> Account["Register teacher"]
  Account --> Profile["Complete minimum profile"]
  Profile --> Review["Review profile and questions"]
  Review --> Submit["Submit snapshot"]
  Submit --> Track["Track status and interview"]
```

```mermaid
flowchart TD
  Org["Create school profile"] --> Evidence["Submit private evidence"]
  Evidence --> Decision{"Admin review"}
  Decision -->|More information| Evidence
  Decision -->|Verified| Draft["Create job and form"]
  Draft --> Publish["Publish posting"]
  Publish --> Candidates["Screen applicants"]
  Candidates --> Interview["Schedule interview"]
  Interview --> Offer["Offer and hire"]
```

## Sitemap

| Area | Routes |
|---|---|
| Public | `/`, `/jobs`, `/jobs/:id`, `/schools`, `/schools/:id`, `/about`, `/for-schools`, `/privacy`, `/terms` |
| Authentication | `/login`, `/register` |
| Apply | `/jobs/:id/apply` (teacher session required) |
| Teacher | `/teacher`, `/teacher/profile`, `/teacher/saved`, `/teacher/applications`, `/teacher/applications/:id`, `/teacher/interviews`, `/teacher/notifications` |
| School | `/school`, `/school/profile`, `/school/verification`, `/school/jobs`, `/school/jobs/new`, `/school/jobs/:id/edit`, `/school/applicants`, `/school/applicants/:id`, `/school/candidates`, `/school/interviews`, `/school/notifications` |
| Admin | `/admin`, `/admin/schools`, `/admin/users`, `/admin/jobs`, `/admin/hires`, `/admin/audit`, `/admin/notifications` |

Every area except Authentication lives in the `(site)` route group, whose layout holds the menu bar. `/teacher/recommended` redirects to `/jobs?sort=recommended`. `/login` and `/register` are for visitors: whoever is signed in goes on to `next`, or to their own first page (`requireVisitor`). Every page of a school or a teacher, and the application form, checks the session itself and passes its address to `requireUser(role, from)`, so signing in leads back to it; the layouts above cannot know that address.

All application pages are dynamic server-rendered pages; dashboard numbers are derived from database queries, not marketing constants. External services and public hosting were not provisioned.
