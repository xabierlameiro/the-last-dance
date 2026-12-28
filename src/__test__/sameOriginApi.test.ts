import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const sourceFiles = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return entry.name.startsWith('__test') ? [] : sourceFiles(path);
        return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
    });

// The build inlines NEXT_PUBLIC_DOMAIN, so a widget fetching `${NEXT_PUBLIC_DOMAIN}/api/...` asks the
// domain from every other host that serves the build, and `connect-src 'self'` blocks it there.
it('fetches the API from the origin that serves the page', () => {
    const offenders = sourceFiles(join(__dirname, '..')).filter((file) =>
        readFileSync(file, 'utf8').includes('NEXT_PUBLIC_DOMAIN}/api/')
    );

    expect(offenders).toEqual([]);
});
