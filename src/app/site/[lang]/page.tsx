import fs from 'fs';
import path from 'path';
import { HomeMdx } from '@/components/Mdx';
import { fillHome } from '@/helpers/homeText';
import Home from '@/views/home';

const HOME_PATH = path.join(process.cwd(), 'data/home');

// The layout regenerates it once a day: the years of experience grow every month without a deploy.
const Page = async ({ params }: { params: Promise<{ lang: string }> }) => {
    const { lang } = await params;
    const read = (window: string) =>
        fillHome(fs.readFileSync(path.join(HOME_PATH, `${window}.${lang}.mdx`), 'utf8'), lang);

    return <Home desktop={<HomeMdx source={read('desktop')} />} mobile={<HomeMdx source={read('mobile')} />} />;
};

export default Page;
