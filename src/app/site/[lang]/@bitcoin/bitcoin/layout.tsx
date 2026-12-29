import type { ReactNode } from 'react';
import Window from '@/components/Window';

const Layout = ({ children }: { children: ReactNode }) => <Window app="bitcoin">{children}</Window>;

export default Layout;
