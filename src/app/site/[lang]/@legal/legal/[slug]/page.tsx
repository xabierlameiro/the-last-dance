import { notFound, permanentRedirect } from 'next/navigation';
import Mdx from '@/components/Mdx';
import SEO from '@/components/SEO';
import { legalSlugs, readLegalDoc } from '@/helpers/legalDocs';
import { withLocale } from '@/helpers/locale';
import styles from '@/styles/legal.module.css';

export const generateStaticParams = () => legalSlugs().map((slug) => ({ slug }));

const Page = async ({ params }: { params: Promise<{ lang: string; slug: string }> }) => {
    const { lang, slug } = await params;
    const doc = readLegalDoc(slug.toLowerCase());

    if (!doc) notFound();
    // The rewrites match a slug in any case.
    if (slug !== slug.toLowerCase()) permanentRedirect(withLocale(doc.meta.url, lang));

    return (
        <>
            <SEO meta={doc.meta} />
            <article className={styles.content}>
                <Mdx source={doc.content} />
            </article>
        </>
    );
};

export default Page;
