import type { ReactNode } from 'react';
import Window from '@/components/Window';
import Legal from '@/views/legal';

const LegalLayout = ({ children }: { children: ReactNode }) => (
    <Window app="legal">
        <Legal>{children}</Legal>
    </Window>
);

export default LegalLayout;
