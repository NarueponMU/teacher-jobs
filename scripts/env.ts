import { existsSync, readFileSync } from 'node:fs';
// Small env reader for CLI scripts. Next.js loads .env itself.
export function loadEnv() {
    for (const file of ['.env.local', '.env'])
        if (existsSync(file))
            for (const line of readFileSync(file, 'utf8').split('\n')) {
                const match = line.match(/^([A-Z_]+)=(.*)$/);
                if (match && process.env[match[1]] === undefined)
                    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
            }
}
