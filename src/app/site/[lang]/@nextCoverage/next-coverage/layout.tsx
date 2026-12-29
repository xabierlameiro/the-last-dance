import type { ReactNode } from 'react';
import Window from '@/components/Window';

const Layout = ({ children }: { children: ReactNode }) => <Window app="nextCoverage">{children}</Window>;

export default Layout;
