import { useState, useEffect } from 'react';
import { Plus, Package, Truck, Clock, CheckCircle2, XCircle, ChevronDown, Search, Loader2 } from 'lucide-react';
import type { MaterialRequest, RequestStatus } from '../../types';
import { getRequests, updateRequestStatus } from '../../lib/requestService';
import { useAuthStore } from '../../store/authStore';
import { NewRequestModal } from './NewRequestModal';
import { cn } from '../../lib/utils';
import { format } from 'date-fns';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<RequestStatus, { label: string; icon: React.ElementType; classes: string }> = {
    pending: { label: 'Pending', icon: Clock, classes: 'text-amber-700 bg-amber-50 border-amber-200' },
    approved: { label: 'Approved', icon: CheckCircle2, classes: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    rejected: { label: 'Rejected', icon: XCircle, classes: 'text-red-700 bg-red-50 border-red-200' },
};

const URGENCY_DOT: Record<string, string> = {
    low: 'bg-slate-400',
    medium: 'bg-amber-400',
    high: 'bg-red-500',
};

type FilterTab = 'all' | RequestStatus;
const TABS: { value: FilterTab; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
];

// ─── ApprovalModal ────────────────────────────────────────────────────────────

interface ApprovalModalProps {
    request: MaterialRequest;
    action: 'approve' | 'reject';
    onConfirm: (remarks: string) => void;
    onClose: () => void;
}

function ApprovalModal({ request, action, onConfirm, onClose }: ApprovalModalProps) {
    const [remarks, setRemarks] = useState('');
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-xl p-6 space-y-4">
                <h3 className="text-lg font-semibold text-slate-800">
                    {action === 'approve' ? '✅ Approve Request' : '❌ Reject Request'}
                </h3>
                <p className="text-sm text-slate-600">
                    <span className="font-medium">{request.itemName}</span> — {request.quantity} {request.unit}
                </p>
                <div>
                    <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
                        Remarks {action === 'reject' && <span className="text-red-500">*</span>}
                    </label>
                    <textarea
                        rows={3}
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder={action === 'approve' ? 'Optional remarks…' : 'Reason for rejection…'}
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition resize-none"
                    />
                </div>
                <div className="flex gap-3">
                    <button onClick={onClose} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
                        Cancel
                    </button>
                    <button
                        disabled={action === 'reject' && !remarks.trim()}
                        onClick={() => onConfirm(remarks)}
                        className={cn(
                            'flex-1 rounded-xl py-2.5 text-sm font-semibold text-white transition shadow-md',
                            action === 'approve'
                                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200 disabled:opacity-50'
                                : 'bg-red-600 hover:bg-red-700 shadow-red-200 disabled:opacity-50'
                        )}
                    >
                        {action === 'approve' ? 'Approve' : 'Reject'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── RequestCard ──────────────────────────────────────────────────────────────

interface CardProps {
    request: MaterialRequest;
    isAdmin: boolean;
    onApprove: () => void;
    onReject: () => void;
}

function RequestCard({ request, isAdmin, onApprove, onReject }: CardProps) {
    const [expanded, setExpanded] = useState(false);
    const cfg = STATUS_CONFIG[request.status];
    const Icon = cfg.icon;
    const typeIcon = request.type === 'material' ? Package : Truck;
    const TypeIcon = typeIcon;

    return (
        <div className="rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden">
            <button
                onClick={() => setExpanded((v) => !v)}
                className="w-full text-left px-4 py-4"
            >
                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 border border-slate-100">
                        <TypeIcon className="h-5 w-5 text-slate-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-slate-800 truncate">{request.itemName}</p>
                            <span className={cn('flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', cfg.classes)}>
                                <Icon className="h-3 w-3" />
                                {cfg.label}
                            </span>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                            <span>{request.quantity} {request.unit}</span>
                            <span className="flex items-center gap-1">
                                <span className={cn('h-1.5 w-1.5 rounded-full', URGENCY_DOT[request.urgency])} />
                                {request.urgency} urgency
                            </span>
                            <span>{format(new Date(request.createdAt), 'dd MMM, h:mm a')}</span>
                        </div>
                        {!expanded && <p className="mt-0.5 text-xs text-slate-400">by {request.requestedByName}</p>}
                    </div>
                    <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400 mt-1 transition-transform', expanded && 'rotate-180')} />
                </div>
            </button>

            {expanded && (
                <div className="border-t border-slate-100 px-4 py-3 bg-slate-50/50 space-y-2">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                        <div><span className="text-slate-400">Requested by</span><p className="font-medium text-slate-700">{request.requestedByName}</p></div>
                        <div><span className="text-slate-400">Type</span><p className="font-medium text-slate-700 capitalize">{request.type}</p></div>
                    </div>
                    {request.notes && (
                        <div className="text-xs"><span className="text-slate-400">Notes</span><p className="font-medium text-slate-700">{request.notes}</p></div>
                    )}
                    {request.remarks && (
                        <div className="text-xs"><span className="text-slate-400">Remarks</span><p className="font-medium text-slate-700">{request.remarks}</p></div>
                    )}
                    {isAdmin && request.status === 'pending' && (
                        <div className="flex gap-2 pt-1">
                            <button
                                onClick={(e) => { e.stopPropagation(); onApprove(); }}
                                className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                            >
                                Approve
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); onReject(); }}
                                className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
                            >
                                Reject
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function RequestListPage() {
    const { user } = useAuthStore();
    const canApprove = user?.role === 'ADMIN' || user?.role === 'OVERSEER' || user?.role === 'CEO';
    const canCreate = user?.role === 'ENGINEER' || user?.role === 'ADMIN';

    const [requests, setRequests] = useState<MaterialRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<FilterTab>('all');
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [approving, setApproving] = useState<{ req: MaterialRequest; action: 'approve' | 'reject' } | null>(null);

    const loadRequests = async () => {
        setLoading(true);
        const data = await getRequests();
        setRequests(data);
        setLoading(false);
    };

    useEffect(() => {
        loadRequests();
    }, []);

    const filtered = requests.filter((r) => {
        const tabOk = tab === 'all' || r.status === tab;
        const searchOk = !search || r.itemName.toLowerCase().includes(search.toLowerCase());
        const scopeOk = canApprove ? true : r.requestedBy === user?.id;
        return tabOk && searchOk && scopeOk;
    });

    async function handleApprovalConfirm(remarks: string) {
        if (!approving || !user) return;
        const status: RequestStatus = approving.action === 'approve' ? 'approved' : 'rejected';
        await updateRequestStatus(approving.req.id, status, { id: user.id, name: user.name }, remarks);
        await loadRequests();
        setApproving(null);
    }

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <div className="bg-white border-b border-slate-100 px-4 py-5">
                <div className="mx-auto max-w-2xl">
                    <h1 className="text-xl font-bold text-slate-800">
                        {canApprove ? 'All Requests' : 'My Requests'}
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        {canApprove ? 'Review and approve material & machinery requests' : 'Track your material and machinery requests'}
                    </p>

                    {/* Search */}
                    <div className="relative mt-4">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search requests…"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition"
                        />
                    </div>

                    {/* Tabs */}
                    <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
                        {TABS.map((t) => (
                            <button
                                key={t.value}
                                onClick={() => setTab(t.value)}
                                className={cn(
                                    'shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                                    tab === t.value
                                        ? 'bg-blue-600 text-white'
                                        : 'text-slate-500 hover:bg-slate-100'
                                )}
                            >
                                {t.label}
                                <span className="ml-1.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
                                    {requests.filter((r) => (t.value === 'all' ? true : r.status === t.value) && (canApprove ? true : r.requestedBy === user?.id)).length}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="mx-auto max-w-2xl px-4 py-4 space-y-3 pb-24">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-2" />
                        <p className="text-sm text-slate-500">Syncing requests...</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl bg-white border border-slate-100 py-16 text-slate-400">
                        <Package className="h-12 w-12 mb-3 stroke-[1.5]" />
                        <p className="font-medium">No requests found</p>
                        <p className="text-sm mt-1">
                            {tab !== 'all' ? 'Try switching tabs' : 'Submit your first request below'}
                        </p>
                    </div>
                ) : (
                    filtered.map((r) => (
                        <RequestCard
                            key={r.id}
                            request={r}
                            isAdmin={canApprove}
                            onApprove={() => setApproving({ req: r, action: 'approve' })}
                            onReject={() => setApproving({ req: r, action: 'reject' })}
                        />
                    ))
                )}
            </div>

            {/* FAB — creators only */}
            {canCreate && (
                <button
                    onClick={() => setShowModal(true)}
                    className="fixed bottom-24 right-4 md:bottom-6 md:right-6 flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-300 hover:bg-blue-700 transition-transform active:scale-95"
                >
                    <Plus className="h-5 w-5" />
                    New Request
                </button>
            )}

            {showModal && (
                <NewRequestModal
                    siteId={user?.siteId ?? 'site-001'}
                    onClose={() => setShowModal(false)}
                    onCreated={() => loadRequests()}
                />
            )}

            {approving && (
                <ApprovalModal
                    request={approving.req}
                    action={approving.action}
                    onConfirm={handleApprovalConfirm}
                    onClose={() => setApproving(null)}
                />
            )}
        </div>
    );
}
