import { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, Clock, ChevronDown, FileText, IndianRupee, Loader2 } from 'lucide-react';
import type { WeeklyBill, BillStatus } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/utils';
import { format } from 'date-fns';
import { getAllBills, updateBillStatus } from '../../lib/laborService';

const STATUS_CONFIG: Record<BillStatus, { label: string; icon: React.ElementType; classes: string }> = {
    draft: { label: 'Draft', icon: Clock, classes: 'text-slate-600 bg-slate-100 border-slate-200' },
    submitted: { label: 'Submitted', icon: Clock, classes: 'text-amber-700 bg-amber-50 border-amber-200' },
    approved: { label: 'Approved', icon: CheckCircle2, classes: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    forwarded: { label: 'Forwarded to Finance', icon: CheckCircle2, classes: 'text-blue-700 bg-blue-50 border-blue-200' },
    rejected: { label: 'Rejected', icon: XCircle, classes: 'text-red-700 bg-red-50 border-red-200' },
    paid: { label: 'Paid', icon: CheckCircle2, classes: 'text-green-700 bg-green-50 border-green-200' }
};

// ─── Bill Card ─────────────────────────────────────────────────────────────────

interface BillCardProps {
    bill: WeeklyBill;
    onApprove: (remarks: string) => void;
    onReject: (remarks: string) => void;
    isCeoView?: boolean;
}

function BillCard({ bill, onApprove, onReject, isCeoView }: BillCardProps) {
    const [expanded, setExpanded] = useState(false);
    const [actionMode, setActionMode] = useState<'approve' | 'reject' | null>(null);
    const [remarks, setRemarks] = useState('');
    const cfg = STATUS_CONFIG[bill.status];
    const Icon = cfg.icon;

    return (
        <div className="rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden">
            <button onClick={() => setExpanded((v) => !v)} className="w-full text-left px-5 py-4">
                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 border border-blue-100">
                        <FileText className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-slate-800">
                                {format(new Date(bill.weekStart), 'dd MMM')} – {format(new Date(bill.weekEnd), 'dd MMM yyyy')}
                            </p>
                            <span className={cn('flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', cfg.classes)}>
                                <Icon className="h-3 w-3" />
                                {cfg.label}
                            </span>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                            <span className="flex items-center gap-0.5 font-semibold text-slate-700">
                                <IndianRupee className="h-3 w-3" />
                                {bill.totalAmount.toLocaleString('en-IN')}
                            </span>
                            <span>{bill.entries.length} workers</span>
                            <span>by {bill.submittedByName}</span>
                        </div>
                    </div>
                    <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400 mt-1 transition-transform', expanded && 'rotate-180')} />
                </div>
            </button>

            {expanded && (
                <div className="border-t border-slate-100 bg-slate-50/50">
                    {/* Entries table */}
                    <div className="overflow-x-auto px-4 py-3">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="text-slate-400">
                                    <th className="pb-2 text-left font-medium">Worker</th>
                                    <th className="pb-2 text-left font-medium">Role</th>
                                    <th className="pb-2 text-right font-medium">Days</th>
                                    <th className="pb-2 text-right font-medium">Rate</th>
                                    <th className="pb-2 text-right font-medium">OT hrs</th>
                                    <th className="pb-2 text-right font-medium">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {bill.entries.map((e) => (
                                    <tr key={e.laborId}>
                                        <td className="py-1.5 font-medium text-slate-700">{e.laborName}</td>
                                        <td className="py-1.5 text-slate-500">{e.role}</td>
                                        <td className="py-1.5 text-right text-slate-600">{e.daysWorked}</td>
                                        <td className="py-1.5 text-right text-slate-600">₹{e.dailyRate}</td>
                                        <td className="py-1.5 text-right text-slate-600">{e.overtime}h</td>
                                        <td className="py-1.5 text-right font-semibold text-slate-800">₹{e.amount.toLocaleString('en-IN')}</td>
                                    </tr>
                                ))}
                                <tr className="border-t-2 border-slate-200">
                                    <td colSpan={5} className="pt-2 font-semibold text-slate-700">Total</td>
                                    <td className="pt-2 text-right font-bold text-blue-700">₹{bill.totalAmount.toLocaleString('en-IN')}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {bill.remarks && (
                        <div className="px-4 pb-3 text-xs text-slate-500">
                            <span className="font-medium text-slate-600">Remarks: </span>{bill.remarks}
                        </div>
                    )}

                    {/* Approve / Reject actions for pending bills */}
                    {bill.status === 'submitted' && (
                        <div className="px-4 pb-4 space-y-3">
                            {!actionMode ? (
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => { setActionMode('approve'); setRemarks(''); }}
                                        className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                                    >
                                        ✅ {isCeoView ? 'Approve' : 'Forward to Finance'}
                                    </button>
                                    <button
                                        onClick={() => { setActionMode('reject'); setRemarks(''); }}
                                        className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition"
                                    >
                                        ❌ Reject
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 block">
                                        {actionMode === 'approve' ? 'Remarks (optional)' : 'Reason for rejection *'}
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={remarks}
                                        onChange={(e) => setRemarks(e.target.value)}
                                        placeholder={actionMode === 'approve' ? 'e.g. Payment released' : 'e.g. Overtime hours mismatch'}
                                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400 resize-none"
                                    />
                                    <div className="flex gap-2">
                                        <button onClick={() => setActionMode(null)} className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
                                            Back
                                        </button>
                                        <button
                                            disabled={actionMode === 'reject' && !remarks.trim()}
                                            onClick={() => {
                                                if (actionMode === 'approve') onApprove(remarks);
                                                else onReject(remarks);
                                                setActionMode(null);
                                            }}
                                            className={cn(
                                                'flex-1 rounded-xl py-2 text-xs font-semibold text-white transition disabled:opacity-50',
                                                actionMode === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
                                            )}
                                        >
                                            Confirm {actionMode === 'approve' ? 'Approval' : 'Rejection'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function BillApprovalPage() {
    const { user } = useAuthStore();
    const [bills, setBills] = useState<WeeklyBill[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<BillStatus | 'all'>('all');

    const loadBills = async () => {
        setLoading(true);
        try {
            const data = await getAllBills();
            setBills(data);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadBills();
    }, []);

    async function handleApprove(id: string, remarks: string) {
        if (!user) return;
        const newStatus = user.role === 'CEO' ? 'approved' : 'forwarded';
        await updateBillStatus(id, newStatus, {
            remarks,
            approvedBy: user.id,
            approvedByName: user.name,
            forwardedToCeo: user.role !== 'CEO'
        });
        await loadBills();
    }

    async function handleReject(id: string, remarks: string) {
        if (!user) return;
        await updateBillStatus(id, 'rejected', {
            remarks,
            approvedBy: user.id,
            approvedByName: user.name
        });
        await loadBills();
    }

    const BILL_TABS: { value: BillStatus | 'all'; label: string }[] = [
        { value: 'all', label: 'All' },
        { value: 'submitted', label: 'Pending' },
        { value: 'forwarded', label: 'Forwarded' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' },
    ];

    const filtered = bills.filter((b) => tab === 'all' || b.status === tab);
    const pendingCount = bills.filter((b) => b.status === 'submitted').length;

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <div className="bg-white border-b border-slate-100 px-4 py-5">
                <div className="mx-auto max-w-2xl">
                    <div className="flex items-center gap-3">
                        <h1 className="text-xl font-bold text-slate-800">Bill Approvals</h1>
                        {pendingCount > 0 && (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
                                {pendingCount}
                            </span>
                        )}
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">Review and approve weekly labour bills</p>

                    <div className="mt-4 flex gap-1">
                        {BILL_TABS.map((t) => (
                            <button
                                key={t.value}
                                onClick={() => setTab(t.value)}
                                className={cn(
                                    'shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                                    tab === t.value ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'
                                )}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mx-auto max-w-2xl px-4 py-4 space-y-3 pb-24">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-24">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-3" />
                        <p className="text-sm text-slate-500">Loading bills...</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl bg-white border border-slate-100 py-16 text-slate-400">
                        <FileText className="h-12 w-12 mb-3 stroke-[1.5]" />
                        <p className="font-medium">No bills found</p>
                    </div>
                ) : (
                    filtered.map((b) => (
                        <BillCard
                            key={b.id}
                            bill={b}
                            isCeoView={user?.role === 'CEO'}
                            onApprove={(remarks) => handleApprove(b.id, remarks)}
                            onReject={(remarks) => handleReject(b.id, remarks)}
                        />
                    ))
                )}
            </div>
        </div>
    );
}
