declare module 'pg' {
  export class Pool {
    constructor(config: { connectionString: string; max?: number; connectionTimeoutMillis?: number });
    query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
    connect(): Promise<{ query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>; release(): void }>;
    end(): Promise<void>;
  }
}
declare module 'node:sqlite' {
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): { all(...values: unknown[]): Record<string, unknown>[]; run(...values: unknown[]): unknown };
    close(): void;
  }
}
