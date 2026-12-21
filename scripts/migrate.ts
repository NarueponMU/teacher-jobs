import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { query, transaction, closeDatabase } from '../src/lib/db.ts';
import { loadEnv } from './env.ts';

loadEnv();
const sqlite = process.env.DATABASE_DRIVER === 'sqlite';
if (!sqlite && process.env.DATABASE_URL_UNPOOLED)
    process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;

try {
    await transaction(async () => {
        // Serialize concurrent build migrations against the same Postgres database.
        if (!sqlite)
            await query('SELECT pg_advisory_xact_lock($1)', [427107891]);
        await query('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT NOT NULL)');
        const migrations = (await readdir('database/migrations')).filter(name => name.endsWith('.sql')).sort();
        for (const name of migrations) {
            const sql = await readFile(`database/migrations/${name}`, 'utf8');
            const checksum = createHash('sha256').update(sql).digest('hex');
            const [applied] = await query<{ checksum: string }>('SELECT checksum FROM schema_migrations WHERE name=$1', [name]);
            if (applied) {
                if (applied.checksum !== checksum)
                    throw new Error(`Migration ${name} changed after application`);
                continue;
            }
            for (const statement of sql.split(';').map(statement => statement.trim()).filter(Boolean))
                await query(statement);
            await query('INSERT INTO schema_migrations(name,checksum,applied_at) VALUES($1,$2,$3)', [name, checksum, new Date().toISOString()]);
            console.log(`Applied ${name}`);
        }
    });
}
finally {
    await closeDatabase();
}
