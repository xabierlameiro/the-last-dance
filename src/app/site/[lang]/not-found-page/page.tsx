import Window from '@/components/Window';
import ErrorPage from '@/views/error';

const Page = () => (
    <Window app="error">
        <ErrorPage status="404" />
    </Window>
);

export default Page;
