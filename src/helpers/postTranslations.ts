/** The path of a post in each of the other languages. */
export type PostTranslations = Partial<Record<string, string>>;

/**
 * What the open posts said of themselves. In the browser only the post knows its translations, and a window
 * keeps nothing but its address. The language is in the key because two translations can share the slug.
 */
const known = new Map<string, PostTranslations>();

const keyOf = (locale: string, path: string): string =>
    `${locale} ${decodeURIComponent(path.split(/[?#]/)[0]?.split('/').at(-1) ?? '')}`;

export const rememberTranslations = (locale: string, slug: string, translations: PostTranslations) => {
    known.set(keyOf(locale, slug), translations);
};

export const translatedPost = (locale: string, path: string, to: string): string | undefined =>
    known.get(keyOf(locale, path))?.[to];
