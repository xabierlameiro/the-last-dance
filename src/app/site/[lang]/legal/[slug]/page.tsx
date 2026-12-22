import { notFound } from 'next/navigation';
import { legalSlugs, readLegalDoc } from '@/helpers/legalDocs';
import Mdx from '@/components/Mdx';
import Legal from '@/views/legal';

export const generateStaticParams = () => legalSlugs().map((slug) => ({ slug }));

const Page = async ({ params }: { params: Promise<{ slug: string }> }) => {
    const doc = readLegalDoc((await params).slug);
    if (!doc) notFound();

    return (
        <Legal meta={doc.meta}>
            <Mdx source={doc.content} />
        </Legal>
    );
};

export default Page;
