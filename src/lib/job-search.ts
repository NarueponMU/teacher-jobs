/** Every job search parameter "ล้างตัวกรอง" removes. The search text and the sort order stay. */
export const filterKeys = ['province', 'subject', 'level', 'type', 'schoolType', 'salary', 'experience', 'license'] as const;
export const clearedFilters: Record<string, undefined> = Object.fromEntries(filterKeys.map(key => [key, undefined]));
