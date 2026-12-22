import path from 'path';
import { fillHome } from '@/helpers/homeText';
import { serializePath } from '@/helpers/mdx';
import Home from '@/views/home';

const HOME_PATH = path.join(process.cwd(), 'data/home');

// The layout regenerates it once a day: the years of experience grow every month without a deploy.
const Page = async ({ params }: { params: Promise<{ lang: string }> }) => {
    const { lang } = await params;
    const read = (window: string) => serializePath(HOME_PATH, `${window}.${lang}.mdx`, (mdx) => fillHome(mdx, lang));

    return <Home content={{ desktop: await read('desktop'), mobile: await read('mobile') }} />;
};

export default Page;
