import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { locales } from '../../src/constants/site';
import { CAPTURE_TARGETS, LOCALES, NON_RENDERING_ROUTES } from './targets';

/**
 * @description Coverage is derived, not transcribed.
 *
 * A hand-written target list cannot detect its own omissions: add a page and the suite stays green
 * while the new screen has no baseline. These checks compare the list against the page tree and
 * against the languages of the site, and fail in either direction — a target for a page that no longer
 * exists is as wrong as a page with no target.
 */

// Playwright loads these specs as ES modules, where `__dirname` does not exist.
const REPO_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const PAGES_DIR = path.join(REPO_ROOT, 'src', 'app', 'site', '[lang]');

/** The same URL as a folder of a slot, whose window is the one to capture. */
const isMirror = (name: string) => name.startsWith('[...') || /^\(\.+\)/.test(name);

/** Routes with a page, relative to `src/app/site/[lang]`. The home is the empty one. */
function routes(dir: string, prefix = ''): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        if (entry.isDirectory()) {
            if (isMirror(entry.name)) return [];
            // Neither a slot nor a route group is in the URL.
            const name = /^[@(]/.test(entry.name) ? '' : entry.name;
            return routes(path.join(dir, entry.name), [prefix, name].filter(Boolean).join('/'));
        }

        return entry.name === 'page.tsx' ? [prefix] : [];
    });
}

test.describe('visual coverage', () => {
    test('every route file is either captured or declared non-rendering', () => {
        const onDisk = new Set(routes(PAGES_DIR));
        const accounted = new Set<string>([
            ...CAPTURE_TARGETS.map((target) => target.route),
            ...NON_RENDERING_ROUTES,
        ]);

        const missing = [...onDisk].filter((route) => !accounted.has(route)).sort();
        const stale = [...accounted].filter((route) => !onDisk.has(route)).sort();

        expect(
            missing,
            'Route files with no capture target. A screen with no baseline is a screen no change ' +
                'can be measured against — add it to CAPTURE_TARGETS, or to NON_RENDERING_ROUTES ' +
                'if it renders nothing.'
        ).toEqual([]);

        expect(
            stale,
            'Targets naming route files that no longer exist. Left alone these fail as a 404 ' +
                'mid-capture, which reads as a rendering bug rather than a stale list.'
        ).toEqual([]);
    });

    test('the locale list matches the languages of the site', () => {
        expect(
            [...LOCALES].sort(),
            'A locale was added or removed without updating LOCALES, so the suite would capture a ' +
                'set of languages the site no longer serves.'
        ).toEqual([...locales].sort());
    });
});
