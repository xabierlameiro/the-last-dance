import Sheet from '@/components/Sheet';
import Survey from '@/views/survey';

/** A link to the survey from any window. */
const Page = () => (
    <Sheet app="survey" path="/survey">
        <Survey />
    </Sheet>
);

export default Page;
