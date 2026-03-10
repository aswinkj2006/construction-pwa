import { Info, LogOut, Download, MapPin, Settings, CodeSquare } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useNavigate } from 'react-router-dom';

export function ProfilePage() {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleInstallPWA = () => {
        // Mock prompt for install since actual deferred event logic takes more effort
        alert('To install this PWA, tap "Add to Home Screen" in your browser menu.');
    };

    if (!user) return null;

    return (
        <div className="min-h-screen bg-slate-50 pb-24">
            <div className="bg-blue-600 px-4 pt-12 pb-24 text-center">
                <h1 className="text-xl font-semibold text-white">Settings & Profile</h1>
            </div>

            <div className="mx-auto max-w-xl px-4 -mt-16 space-y-4">
                {/* Profile Card */}
                <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 text-center">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-3xl font-bold text-blue-600 ring-4 ring-white shadow-sm">
                        {user.avatar ? (
                            <img src={user.avatar} alt={user.name} className="h-full w-full rounded-full object-cover" />
                        ) : (
                            user.name.charAt(0).toUpperCase()
                        )}
                    </div>
                    <h2 className="mt-4 text-xl font-bold text-slate-800">{user.name}</h2>
                    <p className="text-sm text-slate-500">{user.email}</p>

                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                            {user.role}
                        </span>
                        {user.siteId && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-700">
                                <MapPin className="h-3 w-3" />
                                {user.siteId}
                            </span>
                        )}
                    </div>
                </div>

                {/* App Sections */}
                <div className="rounded-2xl bg-white border border-slate-100 overflow-hidden shadow-sm">
                    <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
                        <h3 className="text-xs font-semibold tracking-wider uppercase text-slate-500 flex items-center gap-2">
                            <Settings className="h-4 w-4" /> Preferences
                        </h3>
                    </div>
                    <div className="divide-y divide-slate-100">
                        <button className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition active:bg-slate-100">
                            <div>
                                <p className="text-sm font-semibold text-slate-800">Language</p>
                                <p className="text-xs text-slate-500 mt-0.5">English (system default)</p>
                            </div>
                        </button>
                        <button
                            onClick={handleInstallPWA}
                            className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition active:bg-slate-100"
                        >
                            <div>
                                <p className="text-sm font-semibold text-slate-800">Install App</p>
                                <p className="text-xs text-slate-500 mt-0.5">Add to home screen for offline use</p>
                            </div>
                            <Download className="h-5 w-5 text-slate-400" />
                        </button>
                    </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-100 overflow-hidden shadow-sm">
                    <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
                        <h3 className="text-xs font-semibold tracking-wider uppercase text-slate-500 flex items-center gap-2">
                            <Info className="h-4 w-4" /> About
                        </h3>
                    </div>
                    <div className="px-5 py-4">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-slate-800">Version</p>
                            <p className="text-sm text-slate-500">v1.0.0 (Beta)</p>
                        </div>
                        <div className="flex items-center justify-between mt-3">
                            <p className="text-sm font-semibold text-slate-800">Developed By</p>
                            <a href="#" className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
                                <CodeSquare className="h-4 w-4" /> ConstroTech
                            </a>
                        </div>
                    </div>
                </div>

                <button
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white border border-rose-200 px-5 py-4 text-sm font-bold text-rose-600 shadow-sm hover:bg-rose-50 transition active:bg-rose-100 mt-6"
                >
                    <LogOut className="h-5 w-5" />
                    Log Out
                </button>
            </div>
        </div>
    );
}
