export class AppError extends Error {
    status: number;
    constructor(message: string, status = 400) { super(message); this.status = status; }
}
export function assert(condition: unknown, message: string, status = 400): asserts condition {
    if (!condition)
        throw new AppError(message, status);
}
export function isUniqueError(error: unknown) {
    const e = error as {
        code?: string;
        message?: string;
    };
    return e.code === '23505' || e.message?.includes('UNIQUE constraint failed');
}
