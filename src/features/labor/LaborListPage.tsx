import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    Users,
    Plus,
    ClipboardCheck,
    FileText,
    Phone,
    Search,
    Loader2,
    UserCheck,
    UserX,
} from 'lucide-react';
import type { LaborRecord, Site } from '../../types';
import { getLabor, updateLabor } from '../../lib/laborService';
import { getSites } from '../../lib/projectService';
import { useAuthStore } from '../../store/authStore';
import { AddLaborModal } from './AddLaborModal';
import { AttendanceSheet } from './AttendanceSheet';
import { cn } from '../../lib/utils';

const STATUS_STYLE = {
    active: 'bg-green-100 text-green-700',
    inactive: 'bg-slate-100 text-slate-500',
};

export const LaborListPage = () => {
    const { user } = useAuthStore();

    const [sites, setSites] = useState<Site[]>([]);
    const [selectedSiteId, setSelectedSiteId] = useState(user?.siteId ?? '');
    const [labor, setLabor] = useState<LaborRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [showAttendance, setShowAttendance] = useState(false);

    const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'OVERSEER';

    // Load sites for admin/manager
    useEffect(() => {
        if (isAdminOrManager) {
            (async () => {
                const data = await getSites();
                setSites(data);
                if (!selectedSiteId && data.length > 0) setSelectedSiteId(data[0].id);
            })();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Load labor for selected site
    useEffect(() => {
        if (!selectedSiteId) return;
        (async () => {
            setLoading(true);
            const data = await getLabor(selectedSiteId);
            setLabor(data);
            setLoading(false);
        })();
    }, [selectedSiteId]);

    const handleToggleStatus = async (worker: LaborRecord) => {
        const newStatus = worker.status === 'active' ? 'inactive' : 'active';
        const updated = await updateLabor(worker.id, { status: newStatus });
        if (updated) setLabor((prev) => prev.map((l) => l.id === worker.id ? updated : l));
    };

    const filtered = labor.filter(
        (l) =>
            l.name.toLowerCase().includes(search.toLowerCase()) ||
            l.role.toLowerCase().includes(search.toLowerCase())
    );

    const activeCount = labor.filter((l) => l.status === 'active').length;

    return (
        <div className="space-y-5 p-4 pb-24">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Labor Register</h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        {activeCount} active · {labor.length} total workers
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {/* Attendance */}
                    <button
                        id="btn-mark-attendance"
                        onClick={() => setShowAttendance(true)}
                        disabled={!selectedSiteId}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition shadow-sm disabled:opacity-40"
                    >
                        <ClipboardCheck className="h-4 w-4 text-green-600" /> Attendance
                    </button>

                    {/* Weekly Bill */}
                    <Link
                        to={`/labor/bill${selectedSiteId ? `?siteId=${selectedSiteId}` : ''}`}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition shadow-sm"
                    >
                        <FileText className="h-4 w-4 text-blue-600" /> Weekly Bill
                    </Link>

                    {/* Add Worker */}
                    {(isAdminOrManager || user?.role === 'ENGINEER') && (
                        <button
                            id="btn-add-worker"
                            onClick={() => setShowAddModal(true)}
                            disabled={!selectedSiteId}
                            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 transition shadow-sm disabled:opacity-40"
                        >
                            <Plus className="h-4 w-4" /> Add Worker
                        </button>
                    )}
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-3">
                {/* Site selector for admin/manager */}
                {isAdminOrManager && sites.length > 0 && (
                    <select
                        value={selectedSiteId}
                        onChange={(e) => setSelectedSiteId(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                        {sites.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </select>
                )}

                {/* Search */}
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by name or role…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                </div>
            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <SummaryCard icon={<Users className="h-5 w-5 text-blue-600" />} label="Total Workers" value={labor.length} color="blue" />
                <SummaryCard icon={<UserCheck className="h-5 w-5 text-green-600" />} label="Active" value={activeCount} color="green" />
                <SummaryCard icon={<UserX className="h-5 w-5 text-slate-500" />} label="Inactive" value={labor.length - activeCount} color="slate" />
            </div>

            {/* Worker List */}
            {loading ? (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 py-16 text-center text-slate-400">
                    {search ? 'No workers match your search.' : 'No workers added yet. Click "Add Worker" to begin.'}
                </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filtered.map((worker) => (
                        <div
                            key={worker.id}
                            className={cn(
                                'relative rounded-xl border bg-white p-4 shadow-sm transition hover:shadow-md',
                                worker.status === 'inactive' ? 'border-slate-100 opacity-70' : 'border-slate-200'
                            )}
                        >
                            {/* Status badge */}
                            <span className={cn('absolute top-3 right-3 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide', STATUS_STYLE[worker.status])}>
                                {worker.status}
                            </span>

                            {/* Avatar + Name */}
                            <div className="flex items-center gap-3 mb-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-sm">
                                    {worker.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                    <p className="font-semibold text-slate-900 text-sm">{worker.name}</p>
                                    <p className="text-xs text-slate-500">{worker.role}</p>
                                </div>
                            </div>

                            {/* Details */}
                            <div className="space-y-1 text-xs text-slate-500">
                                <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-slate-700">₹{worker.dailyRate.toLocaleString('en-IN')}/day</span>
                                </div>
                                {worker.phone && (
                                    <div className="flex items-center gap-1.5">
                                        <Phone className="h-3 w-3" />
                                        <a href={`tel:${worker.phone}`} className="hover:text-blue-600 transition">{worker.phone}</a>
                                    </div>
                                )}
                                <div>Joined: {new Date(worker.joinedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                            </div>

                            {/* Toggle active  */}
                            {isAdminOrManager && (
                                <button
                                    onClick={() => handleToggleStatus(worker)}
                                    className={cn(
                                        'mt-3 w-full rounded-lg border px-3 py-1.5 text-xs font-medium transition',
                                        worker.status === 'active'
                                            ? 'border-red-200 text-red-500 hover:bg-red-50'
                                            : 'border-green-200 text-green-600 hover:bg-green-50'
                                    )}
                                >
                                    {worker.status === 'active' ? 'Deactivate' : 'Reactivate'}
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Modals */}
            {showAddModal && selectedSiteId && (
                <AddLaborModal
                    siteId={selectedSiteId}
                    onClose={() => setShowAddModal(false)}
                    onAdded={(record) => {
                        setLabor((prev) => [...prev, record]);
                        setShowAddModal(false);
                    }}
                />
            )}

            {showAttendance && selectedSiteId && (
                <AttendanceSheet
                    siteId={selectedSiteId}
                    workers={labor}
                    onClose={() => setShowAttendance(false)}
                    onSaved={() => setShowAttendance(false)}
                />
            )}
        </div>
    );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const SummaryCard = ({
    icon,
    label,
    value,
    color,
}: {
    icon: React.ReactNode;
    label: string;
    value: number;
    color: 'blue' | 'green' | 'slate';
}) => {
    const bg = { blue: 'bg-blue-50', green: 'bg-green-50', slate: 'bg-slate-50' }[color];
    return (
        <div className={cn('rounded-xl border border-slate-200 p-4 shadow-sm', bg)}>
            <div className="flex items-center gap-3">
                <div className="shrink-0">{icon}</div>
                <div>
                    <p className="text-2xl font-bold text-slate-900">{value}</p>
                    <p className="text-xs text-slate-500">{label}</p>
                </div>
            </div>
        </div>
    );
};
