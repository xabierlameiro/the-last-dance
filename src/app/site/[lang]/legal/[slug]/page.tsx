import { MDXRemote } from 'next-mdx-remote/rsc';
import { notFound } from 'next/navigation';
import { legalSlugs, readLegalDoc } from '@/helpers/legalDocs';
import { mdxOptions } from '@/helpers/mdx';
import Legal from '@/views/legal';

export const generateStaticParams = () => legalSlugs().map((slug) => ({ slug }));

const Page = async ({ params }: { params: Promise<{ slug: string }> }) => {
    const doc = readLegalDoc((await params).slug);
    if (!doc) notFound();

    return (
        <Legal meta={doc.meta}>
            <MDXRemote source={doc.content} options={mdxOptions} />
        </Legal>
    );
};

export default Page;
