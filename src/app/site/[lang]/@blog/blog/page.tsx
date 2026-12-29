import { notFound, redirect } from 'next/navigation';
import { getLang } from '@/helpers';
import { getLatestPostPath } from '@/helpers/fileReader';

export const dynamic = 'force-dynamic';

/**
 * @description /blog used to be a hub page listing every post inside a plain white panel — an
 * app the desktop does not have. The blog is the full-screen Notes window, so this URL survives
 * only as the blog's entry point: it redirects to the newest post in the active locale.
 *
 * That is also what the Dock links to. Pointing the Dock here instead of at a post means the
 * entry point follows publishing on its own, and its `<Link>` already carries the
 * current locale, so the visitor stays in their language.
 *
 * Rendered on every request, so the target follows publishing between deploys.
 */
const Page = async ({ params }: { params: Promise<{ lang: string }> }) => {
    const { lang } = await params;
    const path = getLatestPostPath(lang);
    if (!path) notFound();

    // Temporary, because the newest post changes with every publication.
    redirect(`${getLang(lang)}${path}`);
};

export default Page;
