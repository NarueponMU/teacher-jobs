# REST API

All routes live under `/api`. JSON responses use `{message?, redirect?, id?}` on success and `{error: string}` on failure. Errors do not expose SQL or stack traces.

Every mutation requires an `Origin` matching `APP_URL` (plus `http://127.0.0.1:3100` in development), and JSON content is bounded to 128 KB. Authentication uses the HttpOnly `tm_session` cookie. Cookies are Secure in production. No user or school role from the request body can grant authorization.

| Method | Endpoint | Access / behavior |
|---|---|---|
| GET | `/health` | Public; checks database readiness, returns 503 on failure |
| GET | `/me` | Authenticated; sanitized current user |
| POST | `/auth/register` | Public; name/email/password, role TEACHER or SCHOOL, consent=true, per-client rate limit; 409 while signed in |
| POST | `/auth/login` | Public; email/password, persistent per-client and per-email rate limits; 403 with the reason for a suspended account, only with its right password |
| POST | `/auth/logout` | Authenticated; deletes session and clears cookie |
| POST | `/profile` | Teacher; validated profile fields and own resume reference |
| POST | `/schools` | School; create organization, or update own school via `id`; owner/administrator only. `redirect` leads to verification while evidence is still to be sent |
| POST | `/schools/verification` | Owner/administrator; `school_id`, own `evidence_id`, `note` |
| POST | `/jobs` | Owner/administrator; create draft or edit draft via `id`; data per Zod schema. `salary_min` and `salary_max` are 1 to 500,000, or both `null` |
| POST | `/jobs/status` | Owner/administrator; `id`, `status`, validated transition |
| POST | `/applications` | Teacher; `job_id`, current `form_version_id`, answer map, consent=true |
| POST | `/jobs/review` | School owner/administrator; `id` of an own job that an administrator holds, `note` with the school's answer; 409 if it is not held or a request is waiting |
| POST | `/applications/status` | Teacher owner or authorized school; `id`, allowed `status`. A teacher may send `HIRED` (accept) or `OFFER_DECLINED` for an offer, or `WITHDRAWN`; `HIRED` answers 409 when the job is full or the school is suspended. For a school, `OFFERED` and `HIRED` answer 409 when the job is full, and every step but `REJECTED` while the applicant's account is suspended |
| POST | `/applications/notes` | School member of application's school; `id`, `body`; never public |
| POST | `/candidates/invite` | School member; `job_id` of an own open job, `teacher_id` of a discoverable teacher; notifies the teacher once per job, 409 if already invited or applied, 429 once the school has sent 30 that day |
| POST | `/interviews` | School member; application_id, starts_at (UTC), mode, location, details; 409 while the applicant's account is suspended |
| POST | `/interviews/respond` | Teacher owner / school member; `id`, permitted status. A teacher may change an answer until the interview starts, is declined or is replaced; after that, or for the same answer twice, 409. `COMPLETED` answers 409 while the applicant's account is suspended |
| POST | `/saved` | Teacher; toggles own saved job by `id`; with `saved: true` it only saves |
| POST | `/notifications/read` | Authenticated; own notification `id`, or all own notifications if omitted |
| POST | `/documents` | Authenticated; multipart `file`, PDF ≤5 MB, bounded request body |
| GET | `/documents/:id` | Owner, authorized applicant's school, or admin for school evidence only |
| POST | `/admin` | Platform admin; `action`, entity `id`, `note` (required for `needs-info`, `pause-job`, `suspend-school`, `suspend-user` and `undo-hire`), optional `submission` for `verify` and `needs-info`: 409 if the school has sent another since |

Admin actions: `verify`, `needs-info`, `suspend-school`, `restore-school`, `suspend-user`, `restore-user`, `pause-job`, `release-job`, `undo-hire`. `undo-hire` takes the `id` of an application and answers 409 unless it is HIRED. Suspending what is suspended, or restoring what is not, answers 409. An admin cannot suspend themselves or another admin through this endpoint.

## Example application request

```json
{
  "job_id": "job-2",
  "form_version_id": "the-current-database-version-id",
  "answers": {
    "motivation": "อยากสร้างห้องเรียนที่นักเรียนมีความสุข",
    "start": "ภายใน 30 วัน"
  },
  "consent": true
}
```

Field IDs/version IDs are obtained by the server-rendered application form; they must not be guessed by clients. Profile snapshots and organization IDs are derived server-side. The response returns the new application ID and teacher detail URL.

## Status codes

| Code | Meaning |
|---|---|
| 400 | Invalid data or unmet prerequisite |
| 401 | Missing/invalid session or invalid login |
| 403 | Role/organization status/Origin does not allow action |
| 404 | Missing object or object outside permitted organization/ownership |
| 409 | Duplicate submission, stale version, closed posting or conflicting state |
| 413 | Request body exceeds limit |
| 429 | Rate limit exceeded |
| 503 | Unavailable database/storage or unexpected internal error |

Search and dashboard reads are server-rendered route queries rather than separate JSON read endpoints. A future mobile/API client can add paginated read handlers over the same repositories and authorization boundary.
