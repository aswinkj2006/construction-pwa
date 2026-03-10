import { Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    FolderKanban,
    Users,
    Package,
    Settings,
    LogOut,
    CheckSquare,
    ClipboardList,
    Banknote
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuthStore } from '../../store/authStore';

export const Sidebar = () => {
    const location = useLocation();
    const { logout, user } = useAuthStore();

    const getNavItems = (role?: string) => {
        const base = [{ label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' }];
        const settings = { label: 'Settings', icon: Settings, href: '/settings' };

        if (role === 'FINANCE') {
            return [
                ...base,
                { label: 'Transactions', icon: Banknote, href: '/finance' },
                { label: 'Labour Bills', icon: Users, href: '/finance?view=labour' },
                { label: 'Inventory Requests', icon: Package, href: '/finance?view=inventory' },
                settings
            ];
        }

        if (role === 'INVENTORY') {
            return [
                ...base,
                { label: 'Procurement', icon: ClipboardList, href: '/inventory' },
                settings
            ];
        }

        const engineerNav = [
            ...base,
            { label: 'Projects', icon: FolderKanban, href: '/projects' },
            { label: 'Labor', icon: Users, href: '/labor' },
            { label: 'Requests', icon: Package, href: '/requests' },
        ];

        if (role === 'OVERSEER') {
            return [
                ...engineerNav,
                { label: 'Bill Approvals', icon: CheckSquare, href: '/labor/bills/approval' },
                settings
            ];
        }

        if (role === 'ADMIN' || role === 'CEO') {
            return [
                ...engineerNav,
                { label: 'Bill Approvals', icon: CheckSquare, href: '/labor/bills/approval' },
                { label: 'Procurement', icon: ClipboardList, href: '/inventory' },
                { label: 'Finance', icon: Banknote, href: '/finance' },
                settings
            ];
        }

        // Fallback or ENGINEER
        return [...engineerNav, settings];
    };

    const navItems = getNavItems(user?.role);

    return (
        <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-slate-200 bg-white shadow-sm hidden md:flex md:flex-col">
            <div className="flex h-16 items-center border-b border-slate-200 px-6">
                <span className="text-xl font-bold text-blue-600">sitesphere</span>
            </div>

            <div className="flex-1 overflow-y-auto py-4">
                <nav className="space-y-1 px-3">
                    {navItems.map((item) => {
                        // For exact matches like /finance vs /finance?view=labour
                        // we can do a simple check. If href has '?', compare full string, else startsWith.
                        const hasQuery = item.href.includes('?');
                        const isActive = hasQuery
                            ? location.pathname + location.search === item.href
                            : location.pathname.startsWith(item.href) && (item.href !== '/finance' || !location.search);

                        return (
                            <Link
                                key={item.label + item.href}
                                to={item.href}
                                className={cn(
                                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                                    isActive
                                        ? 'bg-blue-50 text-blue-600'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                )}
                            >
                                <item.icon className="h-5 w-5" />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>
            </div>

            <div className="border-t border-slate-200 p-4">
                <div className="flex items-center gap-3">
                    {user?.avatar && (
                        <img src={user.avatar} alt={user.name} className="h-9 w-9 rounded-full" />
                    )}
                    <div className="flex-1 max-w-[100px]">
                        <p className="text-sm font-medium text-slate-700 truncate">{user?.name}</p>
                        <p className="text-xs text-slate-500 truncate">{user?.role}</p>
                    </div>
                    <button
                        onClick={logout}
                        className="ml-auto rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-red-600"
                        title="Logout"
                    >
                        <LogOut className="h-5 w-5" />
                    </button>
                </div>
            </div>
        </aside>
    );
};
