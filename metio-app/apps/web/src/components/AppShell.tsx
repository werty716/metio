import { Outlet } from 'react-router-dom';
import { MobileNav } from './MobileNav';
import { Rail } from './Rail';

export function AppShell() {
  return (
    <div className="app">
      <Rail />
      <main className="main">
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
