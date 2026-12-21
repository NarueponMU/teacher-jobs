import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { query, transaction, closeDatabase } from '../src/lib/db.ts';
import { loadEnv } from './env.ts';
loadEnv();
try {
    await query('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT NOT NULL)');
    for (const name of (await readdir('database/migrations')).filter(n => n.endsWith('.sql')).sort()) {
        const sql = await readFile(`database/migrations/${name}`, 'utf8');
        const checksum = createHash('sha256').update(sql).digest('hex');
        const applied = await query<{
            checksum: string;
        }>('SELECT checksum FROM schema_migrations WHERE name=$1', [name]);
        if (applied.length) {
            if (applied[0].checksum !== checksum)
                throw new Error(`Migration ${name} changed after application`);
            continue;
        }
        await transaction(async () => {
            for (const statement of sql.split(';').map(s => s.trim()).filter(Boolean))
                await query(statement);
            await query('INSERT INTO schema_migrations(name,checksum,applied_at) VALUES($1,$2,$3)', [name, checksum, new Date().toISOString()]);
        });
        console.log(`Applied ${name}`);
    }
}
finally {
    await closeDatabase();
}
