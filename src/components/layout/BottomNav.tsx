import { Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    FolderKanban,
    Users,
    Package,
    Settings,
    CheckSquare,
    ClipboardList,
    Banknote,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/utils';

export const BottomNav = () => {
    const location = useLocation();
    const { user } = useAuthStore();
    const role = user?.role;

    // Build role-specific nav items — max 5 for mobile bottom bar
    const getNavItems = () => {
        if (role === 'FINANCE') {
            return [
                { label: 'Home', icon: LayoutDashboard, href: '/dashboard' },
                { label: 'Finance', icon: Banknote, href: '/finance' },
                { label: 'Settings', icon: Settings, href: '/settings' },
            ];
        }
        if (role === 'INVENTORY') {
            return [
                { label: 'Home', icon: LayoutDashboard, href: '/dashboard' },
                { label: 'Inventory', icon: ClipboardList, href: '/inventory' },
                { label: 'Settings', icon: Settings, href: '/settings' },
            ];
        }
        if (role === 'ENGINEER') {
            return [
                { label: 'Home', icon: LayoutDashboard, href: '/dashboard' },
                { label: 'Projects', icon: FolderKanban, href: '/projects' },
                { label: 'Labor', icon: Users, href: '/labor' },
                { label: 'Requests', icon: Package, href: '/requests' },
                { label: 'More', icon: Settings, href: '/settings' },
            ];
        }
        if (role === 'OVERSEER') {
            return [
                { label: 'Home', icon: LayoutDashboard, href: '/dashboard' },
                { label: 'Projects', icon: FolderKanban, href: '/projects' },
                { label: 'Labor', icon: Users, href: '/labor' },
                { label: 'Bills', icon: CheckSquare, href: '/labor/bills/approval' },
                { label: 'More', icon: Settings, href: '/settings' },
            ];
        }
        if (role === 'ADMIN' || role === 'CEO') {
            return [
                { label: 'Home', icon: LayoutDashboard, href: '/dashboard' },
                { label: 'Projects', icon: FolderKanban, href: '/projects' },
                { label: 'Inventory', icon: ClipboardList, href: '/inventory' },
                { label: 'Finance', icon: Banknote, href: '/finance' },
                { label: 'More', icon: Settings, href: '/settings' },
            ];
        }
        return [
            { label: 'Home', icon: LayoutDashboard, href: '/dashboard' },
            { label: 'Settings', icon: Settings, href: '/settings' },
        ];
    };

    const navItems = getNavItems();

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white safe-area-inset-bottom md:hidden">
            <div className="flex h-16 items-stretch justify-around">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.href ||
                        (item.href !== '/dashboard' && location.pathname.startsWith(item.href));
                    return (
                        <Link
                            key={item.href}
                            to={item.href}
                            className={cn(
                                'flex flex-1 flex-col items-center justify-center gap-0.5 pt-1 pb-2 text-center transition-colors',
                                isActive ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600',
                            )}
                        >
                            <item.icon className={cn('h-5 w-5 shrink-0', isActive && 'stroke-[2.5]')} />
                            <span className="text-[10px] font-medium leading-none mt-0.5 truncate">{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
};
