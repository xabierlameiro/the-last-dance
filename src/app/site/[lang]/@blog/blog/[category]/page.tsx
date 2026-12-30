import { notFound, redirect } from 'next/navigation';
import { getLang } from '@/helpers';
import { getLatestPostPath } from '@/helpers/fileReader';

export const dynamic = 'force-dynamic';

/**
 * @description Category hubs (/blog/nextjs, /blog/error, …) were the same white panel as /blog
 * and are gone for the same reason: the blog window's own sidebar is how you browse a category.
 * The URL stays as an entry point, landing on the newest post of that category in the active
 * locale — or on the newest post overall when the category holds none, so a stale inbound link
 * still arrives somewhere useful instead of 404ing. See ../page.tsx for the rest.
 */
const Page = async ({ params }: { params: Promise<{ lang: string; category: string }> }) => {
    const { lang, category } = await params;
    const path = getLatestPostPath(lang, category);
    if (!path) notFound();

    // Temporary, because the newest post changes with every publication.
    redirect(`${getLang(lang)}${path}`);
};

export default Page;
