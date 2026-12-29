import Window from '@/components/Window';
import ErrorPage from '@/views/error';

const Page = () => (
    <Window app="error">
        <ErrorPage status="500" />
    </Window>
);

export default Page;
