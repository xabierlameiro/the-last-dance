import fs from 'fs';
import path from 'path';
import config from '../../next-leak.config.json';

const APP = path.join(process.cwd(), 'src/app');

/** Pages the memory job does not measure, each with its reason. */
const LEFT_OUT: Record<string, string> = {
    '/site/[lang]/blog': 'only redirects',
    '/site/[lang]/blog/[category]': 'only redirects',
};

const pageRoutes = (dir = APP): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        // The mirror of the address draws nothing, and an intercepted page is one of the others in a sheet.
        if (entry.name === '[...route]' || /^\(\.+\)/.test(entry.name)) return [];
        if (entry.isDirectory()) return pageRoutes(full);
        // Neither a slot nor a route group is in the URL.
        return entry.name === 'page.tsx' ? [`/${path.relative(APP, dir)}`.replace(/\/(?:@\w+|\([^)]+\))/g, '')] : [];
    });

// A route without params in the config is asked for with made up ones, and it is not measured.
it('gives the memory job the params of every page, or says why not', () => {
    const listed = [...Object.keys(config.routes), ...Object.keys(LEFT_OUT)];

    expect(listed.sort((a, b) => a.localeCompare(b))).toEqual([...new Set(pageRoutes())].sort((a, b) => a.localeCompare(b)));
});
