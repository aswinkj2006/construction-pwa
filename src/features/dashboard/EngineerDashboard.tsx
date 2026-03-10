import { useState, useEffect } from 'react';
import { ClipboardList, Users, Package, FilePlus, Loader2, ArrowRight, Building2, Plus, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getSites, getDPRs } from '../../lib/projectService';
import { useAuthStore } from '../../store/authStore';
import type { Site, DailyProgressReport } from '../../types';
import { CreateProjectModal } from '../projects/CreateProjectModal';

const QuickAction = ({ title, icon: Icon, to, color }: any) => (
    <Link
        to={to}
        className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-transform hover:scale-105"
    >
        <div className={`mb-4 rounded-full p-4 ${color}`}>
            <Icon className="h-8 w-8 text-white" />
        </div>
        <span className="font-medium text-slate-900">{title}</span>
    </Link>
);

export const EngineerDashboard = () => {
    const { user, login, logout } = useAuthStore();
    const navigate = useNavigate();
    const [site, setSite] = useState<Site | null>(null);
    const [allActiveSites, setAllActiveSites] = useState<Site[]>([]);
    const [recentDPR, setRecentDPR] = useState<DailyProgressReport | null>(null);
    const [loading, setLoading] = useState(true);

    // Onboarding modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedSiteId, setSelectedSiteId] = useState('');

    const loadData = async () => {
        setLoading(true);
        const sites = await getSites();
        const active = sites.filter((s) => s.status === 'active');
        setAllActiveSites(active);

        // Engineers are linked to a siteId; fall back to null to trigger onboarding
        const assignedSite = sites.find((s) => s.id === user?.siteId) ?? null;
        setSite(assignedSite);
        if (assignedSite) {
            const dprs = await getDPRs(assignedSite.id);
            setRecentDPR(dprs[0] ?? null);
        }
        setLoading(false);
    };

    useEffect(() => {
        loadData();
    }, [user]);

    const handleAssignSite = () => {
        if (!user || (!selectedSiteId && !showCreateModal)) return;
        // In a real app we'd call an API to update the user. Here we update the global store.
        login({ ...user, siteId: selectedSiteId });
    };

    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

    // --- Onboarding Screen ---
    if (!loading && !site && !user?.siteId) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[80vh] px-6 text-center">
                <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-6 shadow-sm">
                    <Building2 className="w-8 h-8" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name.split(' ')[0]}!</h1>
                <p className="text-slate-500 mt-2 max-w-sm mb-8 leading-relaxed">
                    You haven't been assigned to a project yet. Please select an active site or create a new one to get started.
                </p>

                <div className="w-full max-w-md bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-left">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Select Active Site</label>
                    <select
                        value={selectedSiteId}
                        onChange={e => setSelectedSiteId(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 mb-4 bg-slate-50"
                    >
                        <option value="" disabled>-- Choose a site --</option>
                        {allActiveSites.map(s => (
                            <option key={s.id} value={s.id}>{s.name} ({s.location})</option>
                        ))}
                    </select>

                    <button
                        onClick={handleAssignSite}
                        disabled={!selectedSiteId}
                        className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition shadow-sm disabled:opacity-50"
                    >
                        Join Project
                    </button>

                    <div className="relative my-6 text-center">
                        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
                        <span className="relative bg-white px-4 text-xs font-semibold text-slate-400 uppercase tracking-widest">or</span>
                    </div>

                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-4 py-3 text-sm font-semibold text-slate-600 hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50 transition"
                    >
                        <Plus className="w-4 h-4" /> Create New Project
                    </button>

                    <button
                        onClick={handleLogout}
                        className="mt-6 w-full flex justify-center items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition"
                    >
                        <LogOut className="w-4 h-4" /> Sign out
                    </button>
                </div>

                {showCreateModal && (
                    <CreateProjectModal
                        onClose={() => setShowCreateModal(false)}
                        onCreated={() => {
                            setShowCreateModal(false);
                            loadData(); // Reloads sites, user can then select it from the dropdown
                        }}
                    />
                )}
            </div>
        );
    }

    return (
        <div className="space-y-6 p-4">
            <div className="mb-2">
                <h1 className="text-2xl font-bold text-slate-900">Site Overview</h1>
                {loading ? (
                    <div className="flex items-center gap-2 mt-1">
                        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                        <span className="text-sm text-slate-400">Loading…</span>
                    </div>
                ) : (
                    <p className="text-slate-500">{site ? site.name : 'No site assigned'}</p>
                )}
            </div>

            <div className="grid grid-cols-2 gap-4">
                <QuickAction
                    title="Daily Report"
                    icon={ClipboardList}
                    to={site ? `/dpr/new?siteId=${site.id}` : '/dpr/new'}
                    color="bg-blue-500"
                />
                <QuickAction
                    title="Attendance"
                    icon={Users}
                    to="/labor"
                    color="bg-green-500"
                />
                <QuickAction
                    title="Material Request"
                    icon={Package}
                    to="/materials"
                    color="bg-amber-500"
                />
                <QuickAction
                    title="New Task"
                    icon={FilePlus}
                    to="/tasks/new"
                    color="bg-purple-500"
                />
            </div>

            {/* Today's Summary */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-slate-900">Today's Status</h2>
                    {site && (
                        <Link to={`/projects/${site.id}`} className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                            View Project <ArrowRight className="h-3 w-3" />
                        </Link>
                    )}
                </div>
                {loading ? (
                    <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-slate-300" /></div>
                ) : (
                    <div className="space-y-3">
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-slate-600">Project Completion</span>
                            <span className="font-medium">{recentDPR ? `${recentDPR.completionPercentage}%` : '—'}</span>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                            <span className="text-slate-600">Workers (Last DPR)</span>
                            <span className="font-medium">
                                {recentDPR
                                    ? `${recentDPR.labourEntries.reduce((s, e) => s + e.count, 0)} present`
                                    : '—'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-600">Last DPR</span>
                            <span className="font-medium">{recentDPR
                                ? new Date(recentDPR.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
                                : 'None submitted'}</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
