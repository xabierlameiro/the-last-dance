import type { StaticImageData } from 'next/image';
import vscode from '../assets/menu/vscode.webp';
import notes from '../assets/menu/notes.webp';
import terminal from '../assets/menu/terminal.webp';
import bitcoin from '../assets/menu/bitcoin.webp';
import books from '../assets/menu/books.webp';
import settings from '../assets/menu/settings.webp';
import toolsIcon from '../assets/menu/tools.webp';
import type { AppId } from './apps';

/**
 * SDD-L08: `alt` was five hardcoded English strings — including the typo 'Got to configuration
 * page' — on a site that ships in three languages. They are message ids now, resolved by `Dock`.
 *
 * The label is not only for assistive tech. These icons carry no text, and their only visible cue
 * was a `title` tooltip plus a CSS hover state behind `@media (hover: hover)` — which never matches
 * on a touch device. So on a phone the Dock is five unlabelled pictures and nothing else, which is
 * why `Dock` now renders the label as text under each icon.
 */
/** An entry inside a Dock folder. Always a real route of its own, never a panel-only destination. */
export type Tool = {
    app: AppId;
    labelId: string;
    link: string;
    testId: string;
};

/**
 * SDD-015: the CLI pages live in a folder rather than in a Dock slot each, so the next tool costs a
 * line here instead of another slot. Bitcoin is the seventh app and the last one that fits: at 320px
 * its icons are 44px wide, the minimum touch target, and the Dock takes 314px.
 */
export const tools: Array<Tool> = [
    {
        app: 'nextLeak',
        labelId: 'dock.nextLeak',
        link: '/next-leak',
        testId: 'next-leak',
    },
    {
        app: 'nextCoverage',
        labelId: 'dock.nextCoverage',
        link: '/next-coverage',
        testId: 'next-coverage',
    },
    {
        app: 'dotenvCodegen',
        labelId: 'dock.dotenvCodegen',
        link: '/dotenv-codegen',
        testId: 'dotenv-codegen',
    },
];

type Item = {
    img: StaticImageData;
    labelId: string;
    /**
     * A shorter label for touch devices, where every label is visible at once. Each slot is 60px and
     * the labels do not wrap, so the full names ran into their neighbours ("Legal documents" is 86px
     * wide at 10px). The full label is still the link's accessible name and its hover label.
     */
    shortLabelId?: string;
    /** Absent on a folder, which opens a panel instead of navigating anywhere itself. */
    link?: { en: string; es: string; gl: string } | string;
    testId: string;
    /** Present only on a folder. Its entries are rendered as anchors in the server HTML. */
    tools?: Array<Tool>;
};

export const menu: Array<Item> = [
    {
        img: vscode,
        labelId: 'dock.home',
        link: '/',
        testId: 'home',
    },
    {
        img: notes,
        labelId: 'dock.blog',
        // /blog redirects to the newest post in the active locale, so the Dock never points at a
        // slug that ages out (or 404s once that post is renamed). Link carries the current locale.
        link: '/blog',
        testId: 'blog',
    },
    {
        img: terminal,
        labelId: 'dock.terminal',
        link: '/comments',
        testId: 'terminal',
    },
    {
        img: bitcoin,
        labelId: 'dock.bitcoin',
        link: '/bitcoin',
        testId: 'bitcoin',
    },
    {
        img: books,
        labelId: 'dock.legal',
        shortLabelId: 'dock.legal.short',
        link: '/legal/cookies-policy',
        testId: 'legal',
    },
    {
        img: settings,
        labelId: 'dock.settings',
        shortLabelId: 'dock.settings.short',
        link: '/settings',
        testId: 'settings',
    },
    {
        img: toolsIcon,
        labelId: 'dock.tools',
        testId: 'tools',
        tools,
    },
];
