import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, CheckCircle2, Clock, ChevronDown } from 'lucide-react';
import type { WeeklyBill, Site } from '../../types';
import { generateWeeklyBill, getWeeklyBills, updateBillStatus } from '../../lib/laborService';
import { getSites } from '../../lib/projectService';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/utils';

// Get Monday of a given date's week
function getMondayOf(date: Date): string {
    const d = new Date(date);
    const day = d.getDay();
    const diff = (day === 0 ? -6 : 1 - day);
    d.setDate(d.getDate() + diff);
    return d.toISOString().split('T')[0];
}

function getSundayOf(monday: string): string {
    const d = new Date(monday);
    d.setDate(d.getDate() + 6);
    return d.toISOString().split('T')[0];
}

function formatDate(d: string) {
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

const BILL_STATUS_STYLE: Record<string, string> = {
    draft: 'bg-slate-100 text-slate-600',
    submitted: 'bg-yellow-100 text-yellow-700',
    approved: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700',
};

export const WeeklyBillPage = () => {
    const [searchParams] = useSearchParams();
    const { user } = useAuthStore();
    const paramSiteId = searchParams.get('siteId') ?? '';

    const [sites, setSites] = useState<Site[]>([]);
    const [siteId, setSiteId] = useState(paramSiteId);
    const [weekStart, setWeekStart] = useState(getMondayOf(new Date()));
    const [bills, setBills] = useState<WeeklyBill[]>([]);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [expandedBill, setExpandedBill] = useState<string | null>(null);

    const canApprove = user?.role === 'ADMIN' || user?.role === 'OVERSEER';
    const canGenerate = user?.role === 'ENGINEER';
    const weekEnd = getSundayOf(weekStart);

    useEffect(() => {
        (async () => {
            const data = await getSites();
            setSites(data);
            if (!siteId && data.length > 0) setSiteId(data[0].id);
        })();
    }, [siteId]);

    useEffect(() => {
        if (!siteId) return;
        (async () => {
            setLoading(true);
            const data = await getWeeklyBills(siteId);
            setBills(data);
            setLoading(false);
        })();
    }, [siteId]);

    const handleGenerate = async () => {
        if (!siteId || !user) return;
        setGenerating(true);
        try {
            const bill = await generateWeeklyBill(siteId, weekStart, weekEnd, user.id, user.name);
            setBills((prev) => [bill, ...prev]);
            setExpandedBill(bill.id);
        } finally {
            setGenerating(false);
        }
    };

    const handleSubmit = async (billId: string) => {
        const updated = await updateBillStatus(billId, 'submitted');
        if (updated) setBills((prev) => prev.map((b) => b.id === billId ? updated : b));
    };

    const handleApprove = async (billId: string) => {
        const updated = await updateBillStatus(billId, 'approved');
        if (updated) setBills((prev) => prev.map((b) => b.id === billId ? updated : b));
    };

    return (
        <div className="mx-auto max-w-3xl space-y-5 px-4 py-4 pb-24">
            <Link to="/labor" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition">
                <ArrowLeft className="h-4 w-4" /> Back to Labor
            </Link>

            <div>
                <h1 className="text-2xl font-bold text-slate-900">Weekly Wage Bills</h1>
                <p className="text-sm text-slate-500 mt-1">Generate and manage weekly wage bills for site workers.</p>
            </div>

            {/* Controls */}
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-end">
                {/* Site selector */}
                {(user?.role === 'ADMIN' || user?.role === 'OVERSEER' || user?.role === 'CEO') && (
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Site</label>
                        <select
                            value={siteId}
                            onChange={(e) => setSiteId(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                        >
                            {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                )}

                {/* Week picker */}
                <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Week Starting (Monday)</label>
                    <input
                        type="date"
                        value={weekStart}
                        onChange={(e) => setWeekStart(getMondayOf(new Date(e.target.value)))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                </div>

                {canGenerate && (
                    <button
                        id="btn-generate-bill"
                        onClick={handleGenerate}
                        disabled={generating || !siteId}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition disabled:opacity-60"
                    >
                        {generating && <Loader2 className="h-4 w-4 animate-spin" />}
                        {generating ? 'Generating…' : 'Generate Bill'}
                    </button>
                )}
            </div>

            {/* Week range display */}
            <p className="text-sm text-slate-500">
                Period: <span className="font-medium text-slate-700">{formatDate(weekStart)}</span> — <span className="font-medium text-slate-700">{formatDate(weekEnd)}</span>
            </p>

            {/* Bills list */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                </div>
            ) : bills.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-slate-400">
                    No bills generated yet. Select a week and click Generate.
                </div>
            ) : (
                <div className="space-y-3">
                    {bills.map((bill) => (
                        <div key={bill.id} className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                            {/* Bill header */}
                            <button
                                type="button"
                                className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition text-left"
                                onClick={() => setExpandedBill(expandedBill === bill.id ? null : bill.id)}
                            >
                                <div>
                                    <p className="text-sm font-semibold text-slate-800">
                                        {formatDate(bill.weekStart)} – {formatDate(bill.weekEnd)}
                                    </p>
                                    <p className="text-xs text-slate-500 mt-0.5">{bill.entries.length} workers · {bill.entries.filter(e => e.daysWorked > 0).length} active</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold capitalize', BILL_STATUS_STYLE[bill.status])}>
                                        {bill.status}
                                    </span>
                                    <span className="text-base font-bold text-slate-900">₹{bill.totalAmount.toLocaleString('en-IN')}</span>
                                    <ChevronDown className={cn('h-4 w-4 text-slate-400 transition-transform', expandedBill === bill.id && 'rotate-180')} />
                                </div>
                            </button>

                            {/* Expanded breakdown */}
                            {expandedBill === bill.id && (
                                <div className="border-t border-slate-100">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead className="bg-slate-50">
                                                <tr>
                                                    <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500">Worker</th>
                                                    <th className="px-4 py-2 text-center text-xs font-semibold text-slate-500">Days</th>
                                                    <th className="px-4 py-2 text-center text-xs font-semibold text-slate-500">OT hrs</th>
                                                    <th className="px-4 py-2 text-right text-xs font-semibold text-slate-500">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {bill.entries.map((entry) => (
                                                    <tr key={entry.laborId} className={entry.daysWorked === 0 ? 'opacity-40' : ''}>
                                                        <td className="px-4 py-2.5">
                                                            <p className="font-medium text-slate-800">{entry.laborName}</p>
                                                            <p className="text-xs text-slate-400">{entry.role} · ₹{entry.dailyRate}/day</p>
                                                        </td>
                                                        <td className="px-4 py-2.5 text-center text-slate-700">{entry.daysWorked}</td>
                                                        <td className="px-4 py-2.5 text-center text-slate-700">{entry.overtime}</td>
                                                        <td className="px-4 py-2.5 text-right font-semibold text-slate-800">₹{entry.amount.toLocaleString('en-IN')}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot className="bg-slate-50">
                                                <tr>
                                                    <td colSpan={3} className="px-4 py-2.5 text-sm font-semibold text-slate-700">Total</td>
                                                    <td className="px-4 py-2.5 text-right text-base font-bold text-slate-900">₹{bill.totalAmount.toLocaleString('en-IN')}</td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>{/* /overflow-x-auto */}

                                    {/* Actions */}
                                    <div className="flex justify-end gap-2 p-3 border-t border-slate-100">
                                        {bill.status === 'draft' && canGenerate && (
                                            <button
                                                onClick={() => handleSubmit(bill.id)}
                                                className="flex items-center gap-1.5 rounded-lg bg-yellow-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-yellow-600 transition"
                                            >
                                                <Clock className="h-3.5 w-3.5" /> Submit for Approval
                                            </button>
                                        )}
                                        {bill.status === 'submitted' && canApprove && (
                                            <button
                                                onClick={() => handleApprove(bill.id)}
                                                className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 transition"
                                            >
                                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve Bill
                                            </button>
                                        )}
                                        {bill.status === 'approved' && (
                                            <span className="flex items-center gap-1.5 text-xs font-semibold text-green-600">
                                                <CheckCircle2 className="h-3.5 w-3.5" /> Approved
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
