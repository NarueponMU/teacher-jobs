import { AsyncLocalStorage } from 'node:async_hooks';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { postgresPoolConfig } from './db-config.ts';
type Query = <T = Record<string, unknown>>(sql: string, values?: unknown[]) => Promise<T[]>;
const context = new AsyncLocalStorage<Query>();
const globalDb = globalThis as unknown as {
    teachmatchDb?: {
        query: Query;
        transaction: <T>(fn: () => Promise<T>) => Promise<T>;
        close: () => Promise<void>;
    };
};
async function createDatabase() {
    if (process.env.DATABASE_DRIVER === 'sqlite') {
        const { DatabaseSync } = await import('node:sqlite');
        const filename = path.resolve(process.env.SQLITE_PATH || '.data/teachmatch.sqlite');
        await mkdir(path.dirname(filename), { recursive: true });
        const db = new DatabaseSync(filename);
        db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
        let tail = Promise.resolve();
        async function exclusive<T>(fn: () => Promise<T>): Promise<T> {
            const previous = tail;
            let release!: () => void;
            tail = new Promise<void>(resolve => { release = resolve; });
            await previous;
            try {
                return await fn();
            }
            finally {
                release();
            }
        }
        const raw: Query = async <T>(sql: string, values: unknown[] = []) => {
            const ordered: unknown[] = [];
            const statement = db.prepare(sql.replace(/\$(\d+)/g, (_, index) => { ordered.push(values[Number(index) - 1]); return '?'; }));
            // SQLite returns rows with a null prototype. React requires plain objects for client props.
            return statement.all(...ordered).map(row => ({ ...row })) as T[];
        };
        const query: Query = (sql, values) => context.getStore()?.(sql, values) ?? exclusive(() => raw(sql, values));
        return { query, transaction: async <T>(fn: () => Promise<T>) => exclusive(async () => {
                db.exec('BEGIN IMMEDIATE');
                try {
                    const result = await context.run(raw, fn);
                    db.exec('COMMIT');
                    return result;
                }
                catch (error) {
                    db.exec('ROLLBACK');
                    throw error;
                }
            }), close: async () => { db.close(); } };
    }
    const target = postgresPoolConfig();
    // Left visible to the bundler: serverExternalPackages keeps pg external, and Next ships it with
    // each route only when it sees this import (checked after every build by check-server-files.ts).
    const { Pool } = await import('pg');
    const pool = new Pool({ ...target, max: 10, connectionTimeoutMillis: 5000 });
    const query: Query = async <T>(sql: string, values: unknown[] = []) => {
        const scoped = context.getStore();
        if (scoped)
            return scoped<T>(sql, values);
        return (await pool.query(sql, values)).rows as T[];
    };
    return { query, transaction: async <T>(fn: () => Promise<T>) => {
            const client = await pool.connect();
            try {
                await client.query('BEGIN');
                const raw: Query = async <R>(sql: string, values: unknown[] = []) => (await client.query(sql, values)).rows as R[];
                const result = await context.run(raw, fn);
                await client.query('COMMIT');
                return result;
            }
            catch (error) {
                await client.query('ROLLBACK');
                throw error;
            }
            finally {
                client.release();
            }
        }, close: () => pool.end() };
}
let creating: ReturnType<typeof createDatabase> | undefined;
async function database() {
    if (globalDb.teachmatchDb)
        return globalDb.teachmatchDb;
    creating ??= createDatabase();
    globalDb.teachmatchDb = await creating;
    return globalDb.teachmatchDb;
}
export const query: Query = async (sql, values) => (await database()).query(sql, values);
export async function transaction<T>(fn: () => Promise<T>): Promise<T> { return (await database()).transaction(fn); }
export async function closeDatabase() {
    if (globalDb.teachmatchDb) {
        await globalDb.teachmatchDb.close();
        delete globalDb.teachmatchDb;
        creating = undefined;
    }
}
export const id = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
