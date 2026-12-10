import { useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
    Boxes,
    GraduationCap,
    LayoutDashboard,
    LogOut,
    Menu,
    PackageOpen,
    ShieldCheck,
    Tags,
    X,
    type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { initials } from '../lib/format';

interface NavItem {
    to: string;
    label: string;
    icon: LucideIcon;
}

const navItems: NavItem[] = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/loans', label: 'Loans', icon: PackageOpen },
    { to: '/materials', label: 'Materials', icon: Boxes },
    { to: '/tags', label: 'Tags', icon: Tags },
];

const adminNavItem: NavItem = {
    to: '/admin',
    label: 'Admin',
    icon: ShieldCheck,
};

const pageTitles: Record<string, string> = {
    '/dashboard': 'Dashboard',
    '/loans': 'Loans',
    '/materials': 'Materials',
    '/tags': 'Tags',
    '/admin': 'Admin',
};

export function AppShell({ children }: { children: ReactNode }) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const { user, logout } = useAuth();
    const { showToast } = useToast();
    const location = useLocation();
    const navigate = useNavigate();

    const title = location.pathname.startsWith('/loans')
        ? 'Loans'
        : pageTitles[location.pathname] ?? 'Atelier';

    const handleLogout = async () => {
        try {
            await logout();
            showToast('You have been signed out.', 'info');
        } catch {
            showToast('Signed out locally.', 'info');
        } finally {
            navigate('/login', { replace: true });
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-slate-950 text-slate-300 transition-transform duration-200 lg:translate-x-0 ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
                    <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-400 text-white shadow-lg shadow-indigo-900/40">
                            <PackageOpen className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold tracking-tight text-white">
                                Atelier Stock
                            </p>
                            <p className="text-[11px] text-slate-500">Inventory control</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"
                        onClick={() => setMobileOpen(false)}
                        aria-label="Close menu"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <nav className="flex-1 space-y-1 px-4 py-6">
                    <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-widest text-slate-600">
                        Workspace
                    </p>
                    {[...navItems, ...(user?.is_admin ? [adminNavItem] : [])].map(
                        ({ to, label, icon: Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                onClick={() => setMobileOpen(false)}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                                        isActive
                                            ? 'bg-indigo-500/15 text-white shadow-inner ring-1 ring-indigo-400/20'
                                            : 'text-slate-400 hover:bg-white/5 hover:text-white'
                                    }`
                                }
                            >
                                <Icon className="h-5 w-5" />
                                {label}
                            </NavLink>
                        ),
                    )}
                </nav>

                <div className="border-t border-white/10 p-4">
                    <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
                        <div className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-500/20 text-xs font-bold text-indigo-200">
                            {initials(user?.name ?? 'User')}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-white">
                                {user?.name}
                            </p>
                            <p className="flex items-center gap-1 text-[11px] text-slate-500">
                                <GraduationCap className="h-3 w-3" />
                                {user?.class ? `Class ${user.class}` : 'Signed in'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
                    >
                        <LogOut className="h-5 w-5" />
                        Sign out
                    </button>
                </div>
            </aside>

            <div className="lg:pl-72">
                <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
                    <button
                        type="button"
                        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                        onClick={() => setMobileOpen(true)}
                        aria-label="Open menu"
                    >
                        <Menu className="h-5 w-5" />
                    </button>
                    <div>
                        <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                            {title}
                        </h1>
                        <p className="hidden text-xs text-slate-500 sm:block">
                            Browse materials, borrow equipment and track returns
                        </p>
                    </div>
                    <div className="ml-auto flex items-center gap-3">
                        <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 sm:inline-flex">
                            API connected
                        </span>
                        <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-900 text-xs font-bold text-white">
                            {initials(user?.name ?? 'User')}
                        </div>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
