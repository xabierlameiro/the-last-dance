import Sheet from '@/components/Sheet';
import Survey from '@/views/survey';

/** A link to the survey from any window. */
const Page = () => (
    <Sheet app="survey" path="/survey">
        <Survey />
    </Sheet>
);

// The Amplify adapter cannot write the rule of an intercepting route that is a file.
export const revalidate = 604800;

export default Page;
