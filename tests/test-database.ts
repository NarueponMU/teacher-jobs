type Settings = Record<string, string | undefined>;

/**
 * Where database tests run: a SQLite file of their own, or the PostgreSQL database in
 * TEST_DATABASE_URL. They fill it with test records, so it must be on this machine, be named
 * `…_test` and be empty. The app's own DATABASE_URL is never used.
 */
export function testDatabase(env: Settings, pid = process.pid): Settings {
    const target = env.TEST_DATABASE_URL;
    if (!target)
        return { DATABASE_DRIVER: 'sqlite', SQLITE_PATH: `.data/test-${pid}.sqlite` };
    const url = URL.canParse(target) ? new URL(target) : null;
    const allowed = url && /^postgres(ql)?:$/.test(url.protocol) && ['localhost', '127.0.0.1'].includes(url.hostname)
        && url.pathname.endsWith('_test') && !url.search;
    if (!allowed)
        throw new Error('TEST_DATABASE_URL must be postgres://user:password@localhost:port/name_test with nothing after the name: the tests write to it.');
    return { DATABASE_DRIVER: 'postgres', DATABASE_URL: target };
}
