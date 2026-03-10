import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';

export const AppShell = () => {
    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar />

            <main className="flex-1 md:ml-64 pb-20 md:pb-0">
                <Outlet />
            </main>

            <BottomNav />
        </div>
    );
};
