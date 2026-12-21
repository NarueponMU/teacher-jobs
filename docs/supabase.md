# Moving PostgreSQL to Supabase

Supabase is a future database/storage destination. No Supabase project, credentials, cloud schema or public deployment was created for this MVP.

## Database-only move

1. Choose a destination project and confirm its PostgreSQL version, encoding, available extensions and connection requirements.
2. Back up the current database and private document directory. Test migration/restore on a staging database before changing the application connection.
3. Use the destination's current dashboard-provided connection strings. Keep credentials exclusively in server environment variables.
4. Use an appropriate pooled runtime connection for the deployment's concurrency and a direct/session-compatible connection for schema migrations and administrative operations. Unnamed parameterized SQL is used; the app does not require named prepared statements.
5. Require TLS with certificate verification according to the provider's current certificate/connection instructions. Do not disable certificate validation or set NODE_TLS_REJECT_UNAUTHORIZED=0.
6. Apply versioned migrations to an empty destination, or restore schema+data from a backup while preserving the `schema_migrations` ledger. Do not blindly do both if the restore already includes tables.
7. Validate row counts, constraints, timestamps, unique application rules, snapshots, organization isolation, search and all three role journeys.
8. Switch `DATABASE_URL`, keep `DATABASE_DRIVER=postgres`, restart and verify `/api/health`. Retain the source backup for a controlled rollback.

The application uses a server database connection, not public browser access to Supabase tables. Merely changing the URL does not implement Supabase Auth or an `auth.uid()`-based RLS policy.

## Separate changes still needed

| Area | Required work |
|---|---|
| Auth | Decide whether to keep existing opaque sessions or migrate to Supabase Auth. If migrating, map users, sessions, password/reset flows and authorization without treating school membership as a client claim. |
| Storage | Introduce a document storage interface, migrate private bytes, preserve document IDs/snapshot references, and use private buckets with authorized short-lived downloads. |
| RLS | Define and test policies if introducing direct Supabase API access. Keep service credentials out of client bundles; RLS does not replace current service-level checks. |
| Operations | Connection limits, backups/restore drills, error monitoring, migration concurrency and deployment secrets. |
| Privacy | Retention/deletion/export workflows, processing agreements and legal review before actual personal data is accepted. |

Consult current provider documentation when executing: https://supabase.com/docs/guides/database/connecting-to-postgres and https://supabase.com/docs/guides/storage/security/access-control . These links are future execution references, not a claim that a cloud migration has been tested.
