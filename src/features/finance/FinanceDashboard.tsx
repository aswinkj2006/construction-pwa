import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, CheckCircle2, AlertCircle, TrendingUp, RefreshCw, HandCoins, Download, Loader2 } from 'lucide-react';
import type { WeeklyBill, PurchaseOrder } from '../../types';
import { getAllBills, updateBillStatus } from '../../lib/laborService';
import { getPOs, updatePOStatus } from '../../lib/poService';
import { format } from 'date-fns';
import { downloadCSV } from '../../lib/utils';

export function FinanceDashboard() {
    const [bills, setBills] = useState<WeeklyBill[]>([]);
    const [pos, setPos] = useState<PurchaseOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [searchParams] = useSearchParams();
    const view = searchParams.get('view') || 'all';
    const [tab, setTab] = useState<'pending' | 'history'>('pending');

    const loadData = async () => {
        setLoading(true);
        const [billsData, posData] = await Promise.all([
            getAllBills(),
            getPOs()
        ]);
        setBills(billsData);
        setPos(posData);
        setLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    const refresh = () => loadData();

    // Pending approvals in Finance queue
    const pendingBills = bills.filter(b => b.status === 'forwarded');
    const pendingPOs = pos.filter(p => p.status === 'issued' && !p.forwardedToCeo);

    // Financial History
    const historyBills = bills.filter(b => b.status === 'paid' || b.status === 'approved');
    const historyPOs = pos.filter(p => p.status === 'paid' || p.status === 'delivered');

    const displayBills = tab === 'pending' ? pendingBills : historyBills;
    const displayPOs = tab === 'pending' ? pendingPOs : historyPOs;

    const totalPayables =
        pendingBills.reduce((acc, b) => acc + b.totalAmount, 0) +
        pendingPOs.reduce((acc, p) => acc + p.totalAmount, 0);

    const handlePayBill = async (id: string) => {
        setProcessingId(id);
        const updated = await updateBillStatus(id, 'paid');
        if (updated) {
            alert('Payment released successfully for Labor Bill.');
            await loadData();
        }
        setProcessingId(null);
    };

    const handleForwardBill = async (id: string) => {
        setProcessingId(id);
        const updated = await updateBillStatus(id, 'forwarded', { forwardedToCeo: true });
        if (updated) {
            alert('Labor Bill forwarded to CEO for approval due to insufficient funds.');
            await loadData();
        }
        setProcessingId(null);
    };

    const handlePayPO = async (id: string) => {
        setProcessingId(id);
        const updated = await updatePOStatus(id, 'paid');
        if (updated) {
            alert('Payment released successfully to Vendor.');
            await loadData();
        }
        setProcessingId(null);
    };

    const handleForwardPO = async (id: string) => {
        setProcessingId(id);
        const updated = await updatePOStatus(id, 'issued', { forwardedToCeo: true });
        if (updated) {
            alert('Purchase Order forwarded to CEO for approval due to insufficient funds.');
            await loadData();
        }
        setProcessingId(null);
    };

    const handleDownloadCSV = () => {
        const data: any[] = [];

        if (view === 'all' || view === 'labour') {
            historyBills.forEach(b => {
                data.push({
                    Type: 'Labor Bill',
                    ID: b.id,
                    SiteID: b.siteId,
                    Date: format(new Date(b.weekStart), 'yyyy-MM-dd'),
                    Amount: b.totalAmount,
                    VendorOrWorkers: `${b.entries.length} workers`,
                    Status: b.status
                });
            });
        }

        if (view === 'all' || view === 'inventory') {
            historyPOs.forEach(p => {
                data.push({
                    Type: 'Purchase Order',
                    ID: p.id,
                    SiteID: p.siteId,
                    Date: format(new Date(p.createdAt), 'yyyy-MM-dd'),
                    Amount: p.totalAmount,
                    VendorOrWorkers: p.vendorName,
                    Status: p.status
                });
            });
        }

        if (data.length > 0) {
            downloadCSV(data, `finance_history_${format(new Date(), 'yyyy-MM-dd')}.csv`);
        } else {
            alert('No completed transactions to export.');
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-24">
            {/* Header */}
            <div className="bg-white border-b border-slate-100 px-4 py-6">
                <div className="mx-auto max-w-4xl">
                    <h1 className="text-2xl font-bold text-slate-900">Finance & Payments</h1>
                    <p className="text-sm text-slate-500 mt-1">Manage budget, cash outflow, and release payments</p>
                </div>
            </div>

            <div className="mx-auto max-w-4xl px-4 py-4 space-y-5">

                {/* Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-rose-600 mb-2">
                            <AlertCircle className="h-4 w-4" />
                            <h3 className="text-xs font-semibold uppercase tracking-wide">Total Payables</h3>
                        </div>
                        <p className="text-2xl font-bold text-slate-800">₹{totalPayables.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-indigo-600 mb-2">
                            <TrendingUp className="h-4 w-4" />
                            <h3 className="text-xs font-semibold uppercase tracking-wide">Weekly Burn</h3>
                        </div>
                        <p className="text-2xl font-bold text-slate-800">₹1,45,000</p>
                    </div>
                    <div className="rounded-2xl hidden md:block bg-gradient-to-br from-emerald-500 to-emerald-600 p-5 shadow-sm text-white">
                        <h3 className="text-sm font-medium text-emerald-100 mb-1">Estimated Budget Remaining</h3>
                        <p className="text-2xl font-bold">₹12.5 Cr</p>
                        <div className="w-full bg-emerald-700/50 h-1.5 rounded-full mt-3 overflow-hidden">
                            <div className="bg-white h-full" style={{ width: '45%' }} />
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 border-b border-slate-200">
                    <button
                        onClick={() => setTab('pending')}
                        className={`px-4 py-2 text-sm font-semibold border-b-2 transition ${tab === 'pending' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                        Pending Actions
                        {(pendingBills.length + pendingPOs.length) > 0 && (
                            <span className="ml-2 rounded-full bg-blue-100 text-blue-700 px-2 py-0.5 text-xs">
                                {pendingBills.length + pendingPOs.length}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={() => setTab('history')}
                        className={`px-4 py-2 text-sm font-semibold border-b-2 transition ${tab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                    >
                        Transaction History
                    </button>
                </div>

                {/* Queue / History */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between bg-slate-50/50">
                        <h2 className="text-lg font-bold text-slate-800">
                            {tab === 'pending' ? 'Payment Processing Queue' : 'Completed Transactions'}
                        </h2>
                        <div className="flex items-center gap-3">
                            {tab === 'history' && (
                                <button onClick={handleDownloadCSV} className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 transition outline-none">
                                    <Download className="h-4 w-4" />
                                    Download CSV
                                </button>
                            )}
                            <button onClick={refresh} className="text-slate-400 hover:text-blue-600 transition">
                                <RefreshCw className="h-5 w-5" />
                            </button>
                        </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                        {loading ? (
                            <div className="py-12 text-center">
                                <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin text-blue-500" />
                                <p className="text-sm text-slate-500 font-medium">Syncing with Cloud Storage...</p>
                            </div>
                        ) : ((view === 'all' && displayBills.length === 0 && displayPOs.length === 0) ||
                            (view === 'labour' && displayBills.length === 0) ||
                            (view === 'inventory' && displayPOs.length === 0)) && (
                            <div className="py-12 text-center text-slate-400">
                                <CheckCircle2 className="h-8 w-8 mx-auto mb-2 opacity-50 text-emerald-500" />
                                <p className="font-medium text-sm text-slate-600">
                                    {tab === 'pending' ? 'All payments cleared!' : 'No transaction history found.'}
                                </p>
                            </div>
                        )}

                        {/* Labor Bills */}
                        {!loading && (view === 'all' || view === 'labour') && displayBills.filter(b => !b.forwardedToCeo).map(bill => (
                            <div key={bill.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div className="flex items-start gap-4">
                                    <div className="h-10 w-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                                        <HandCoins className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600">Labor Bill</span>
                                            {tab === 'pending' ? (
                                                <span className="text-xs font-medium text-slate-500">Forwarded by {bill.approvedByName}</span>
                                            ) : (
                                                <span className="text-xs font-medium text-emerald-600">Paid / Completed</span>
                                            )}
                                        </div>
                                        <h3 className="font-bold text-slate-800 mt-1">
                                            Weekly Wages ({format(new Date(bill.weekStart), 'MMM dd')} - {format(new Date(bill.weekEnd), 'MMM dd')})
                                        </h3>
                                        <p className="text-sm text-slate-500 mt-0.5">{bill.entries.length} workers · Site: {bill.siteId}</p>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-3 border-t md:border-0 pt-4 md:pt-0 border-slate-100">
                                    <div className="text-right">
                                        <p className="text-xs text-slate-500 uppercase font-semibold">{tab === 'pending' ? 'Amount Due' : 'Amount Paid'}</p>
                                        <p className="text-lg font-bold text-slate-800">₹{bill.totalAmount.toLocaleString('en-IN')}</p>
                                    </div>
                                    {tab === 'pending' && (
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => handleForwardBill(bill.id)}
                                                disabled={!!processingId}
                                                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 shadow-sm hover:bg-rose-100 transition disabled:opacity-50"
                                            >
                                                No Funds? Fwd to CEO
                                            </button>
                                            <button
                                                onClick={() => handlePayBill(bill.id)}
                                                disabled={!!processingId}
                                                className="rounded-xl bg-emerald-600 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition disabled:opacity-50"
                                            >
                                                {processingId === bill.id ? 'Processing...' : 'Pay Now'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}

                        {/* Purchase Orders */}
                        {(view === 'all' || view === 'inventory') && displayPOs.filter(p => !p.forwardedToCeo).map(po => (
                            <div key={po.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-slate-100">
                                <div className="flex items-start gap-4">
                                    <div className="h-10 w-10 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                                        <FileText className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600">Purchase Order</span>
                                            {tab === 'pending' ? (
                                                <span className="text-xs font-medium text-slate-500">Issued by {po.createdByName}</span>
                                            ) : (
                                                <span className="text-xs font-medium text-emerald-600">Paid / Completed</span>
                                            )}
                                        </div>
                                        <h3 className="font-bold text-slate-800 mt-1">
                                            {po.itemName} ({po.quantity} {po.unit})
                                        </h3>
                                        <p className="text-sm text-slate-500 mt-0.5">Vendor: {po.vendorName}</p>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-3 border-t md:border-0 pt-4 md:pt-0 border-slate-100">
                                    <div className="text-right">
                                        <p className="text-xs text-slate-500 uppercase font-semibold">{tab === 'pending' ? 'Amount Due' : 'Amount Paid'}</p>
                                        <p className="text-lg font-bold text-slate-800">₹{po.totalAmount.toLocaleString('en-IN')}</p>
                                    </div>
                                    {tab === 'pending' && (
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => handleForwardPO(po.id)}
                                                disabled={!!processingId}
                                                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 shadow-sm hover:bg-rose-100 transition disabled:opacity-50"
                                            >
                                                No Funds? Fwd to CEO
                                            </button>
                                            <button
                                                onClick={() => handlePayPO(po.id)}
                                                disabled={!!processingId}
                                                className="rounded-xl bg-emerald-600 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition disabled:opacity-50"
                                            >
                                                {processingId === po.id ? 'Processing...' : 'Pay Now'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

            </div >
        </div >
    );
}
