import { useState, useEffect } from 'react';
import { Truck, AlertTriangle, FileText, CheckCircle2, ChevronRight, RefreshCw, X, Download, Loader2 } from 'lucide-react';
import type { MaterialRequest, PurchaseOrder } from '../../types';
import { getRequests, updateRequestStatus } from '../../lib/requestService';
import { getPOs, createPO, updatePOStatus } from '../../lib/poService';
import { useAuthStore } from '../../store/authStore';
import { cn, downloadCSV } from '../../lib/utils';
import { format } from 'date-fns';

// ─── PO Creation Modal ────────────────────────────────────────────────────────

interface POModalProps {
    request: MaterialRequest;
    onClose: () => void;
    onCreated: () => void;
}

function CreatePOModal({ request, onClose, onCreated }: POModalProps) {
    const { user } = useAuthStore();
    const [vendor, setVendor] = useState('');
    const [price, setPrice] = useState('');
    const [delivery, setDelivery] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!user) return;
        setSubmitting(true);
        try {
            await createPO({
                siteId: request.siteId,
                requestId: request.id,
                vendorName: vendor,
                itemName: request.itemName,
                quantity: request.quantity,
                unit: request.unit,
                unitPrice: parseFloat(price),
                totalAmount: request.quantity * parseFloat(price),
                expectedDelivery: new Date(delivery).toISOString(),
                createdBy: user.id,
                createdByName: user.name,
            });
            onCreated();
            onClose();
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <h2 className="text-lg font-semibold text-slate-800">Create Purchase Order</h2>
                    <button onClick={onClose} className="rounded-lg p-2 hover:bg-slate-100">
                        <X className="h-5 w-5 text-slate-500" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                        <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Fulfilling Request</p>
                        <p className="mt-1 font-medium text-slate-800">{request.itemName}</p>
                        <p className="text-sm text-slate-600">{request.quantity} {request.unit}</p>
                    </div>

                    <div>
                        <label className="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Vendor Name</label>
                        <input
                            type="text" required value={vendor} onChange={(e) => setVendor(e.target.value)}
                            placeholder="e.g. Apex Suppliers Ltd."
                            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Unit Price (₹)</label>
                            <input
                                type="number" required min="1" step="any" value={price} onChange={(e) => setPrice(e.target.value)}
                                placeholder="0.00"
                                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold uppercase text-slate-500 mb-1.5 block">Expected Delivery</label>
                            <input
                                type="date" required value={delivery} onChange={(e) => setDelivery(e.target.value)}
                                min={new Date().toISOString().split('T')[0]}
                                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50">
                            Cancel
                        </button>
                        <button type="submit" disabled={submitting} className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                            {submitting ? 'Processing...' : 'Issue PO'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ─── Main Dashboard ──────────────────────────────────────────────────────────

export function InventoryDashboard() {
    const { user } = useAuthStore();
    const [requests, setRequests] = useState<MaterialRequest[]>([]);
    const [pos, setPos] = useState<PurchaseOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeReqModal, setActiveReqModal] = useState<MaterialRequest | null>(null);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [tab, setTab] = useState<'active' | 'history'>('active');

    const loadData = async () => {
        setLoading(true);
        try {
            const [reqData, poData] = await Promise.all([getRequests(), getPOs()]);
            setRequests(reqData);
            setPos(poData);
        } catch (error) {
            console.error("Failed to load inventory data:", error);
            // Optionally, handle error state for UI
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Filter out requests that have already been dispatched from stock
    const isDispatched = (r: MaterialRequest) => r.remarks === 'Dispatched from stock.';

    // Only look at approved requests that do not yet have a PO
    const actionableRequests = requests.filter(r =>
        r.status === 'approved' && !pos.some(p => p.requestId === r.id)
    );

    const handleMarkReceived = async (id: string) => {
        setProcessingId(id);
        try {
            await updatePOStatus(id, 'delivered');
            await loadData();
        } finally {
            setProcessingId(null);
        }
    };

    const handleDispatch = async (request: MaterialRequest) => {
        if (!user) return;
        setProcessingId(request.id);
        try {
            // we'll update the request status to 'approved' but set remarks to indicate it was dispatched from inventory
            await updateRequestStatus(request.id, 'approved', { id: user.id, name: user.name }, 'Dispatched from stock.');
            await loadData();
        } finally {
            setProcessingId(null);
        }
    };

    const handleDownloadCSV = () => {
        const data: any[] = [];

        historyPOs.forEach(p => {
            data.push({
                Type: 'Purchase Order',
                ID: p.id,
                Item: p.itemName,
                Quantity: `${p.quantity} ${p.unit}`,
                Amount: p.totalAmount,
                Vendor: p.vendorName,
                Date: format(new Date(), 'yyyy-MM-dd'),
                Status: p.status
            });
        });

        dispatchedRequests.forEach(r => {
            data.push({
                Type: 'Material Request (Direct Dispatch)',
                ID: r.id,
                Item: r.itemName,
                Quantity: `${r.quantity} ${r.unit}`,
                Amount: 0,
                Vendor: 'Internal Stock',
                Date: format(new Date(r.approvedAt || r.createdAt), 'yyyy-MM-dd'),
                Status: 'Fulfilled'
            });
        });

        if (data.length > 0) {
            downloadCSV(data, `procurement_history_${format(new Date(), 'yyyy-MM-dd')}.csv`);
        } else {
            alert('No history to export.');
        }
    };

    const pendingRequests = actionableRequests.filter(r => !isDispatched(r));
    const dispatchedRequests = requests.filter(isDispatched);
    const historyPOs = pos.filter(p => p.status === 'delivered');
    const activePOs = pos.filter(p => p.status !== 'delivered');

    return (
        <div className="min-h-screen bg-slate-50 pb-24">
            {/* Header */}
            <div className="bg-white border-b border-slate-100 px-4 py-6">
                <div className="mx-auto max-w-4xl">
                    <h1 className="text-2xl font-bold text-slate-900">Inventory & Procurement</h1>
                    <p className="text-sm text-slate-500 mt-1">Manage stock flows and process approved requests</p>
                </div>
            </div>

            <div className="mx-auto max-w-4xl px-4 py-6 space-y-8">

                {/* Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-amber-600 mb-2">
                            <AlertTriangle className="h-4 w-4" />
                            <h3 className="text-xs font-semibold uppercase tracking-wide">Low Stock</h3>
                        </div>
                        <p className="text-2xl font-bold text-slate-800">12<span className="text-sm font-medium text-slate-400 ml-1">items</span></p>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-blue-600 mb-2">
                            <FileText className="h-4 w-4" />
                            <h3 className="text-xs font-semibold uppercase tracking-wide">Actionable</h3>
                        </div>
                        <p className="text-2xl font-bold text-slate-800">{pendingRequests.length}<span className="text-sm font-medium text-slate-400 ml-1">requests</span></p>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-emerald-600 mb-2">
                            <Truck className="h-4 w-4" />
                            <h3 className="text-xs font-semibold uppercase tracking-wide">In Transit</h3>
                        </div>
                        <p className="text-2xl font-bold text-slate-800">{activePOs.filter(p => p.status === 'issued' || p.status === 'paid').length}<span className="text-sm font-medium text-slate-400 ml-1">orders</span></p>
                    </div>
                </div>

                <div className="flex gap-2 border-b border-slate-200">
                    <button
                        onClick={() => setTab('active')}
                        className={cn(
                            'px-4 py-2 text-sm font-medium border-b-2 transition-colors',
                            tab === 'active' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
                        )}
                    >
                        Active Operations
                    </button>
                    <button
                        onClick={() => setTab('history')}
                        className={cn(
                            'px-4 py-2 text-sm font-medium border-b-2 transition-colors',
                            tab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
                        )}
                    >
                        Procurement History
                    </button>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-24">
                        <Loader2 className="h-10 w-10 animate-spin text-blue-500 mb-4" />
                        <p className="text-slate-500 font-medium">Syncing inventory data...</p>
                    </div>
                ) : tab === 'active' ? (
                    <>
                        {/* Processing Queue */}
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-bold text-slate-800">Approved Requests (To Process)</h2>
                                <button onClick={loadData} className="rounded-lg p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition">
                                    <RefreshCw className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="space-y-3">
                                {pendingRequests.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-slate-300 py-12 text-center text-slate-400">
                                        <CheckCircle2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                        <p className="font-medium text-sm">All caught up!</p>
                                        <p className="text-xs mt-1">No pending approved requests.</p>
                                    </div>
                                ) : (
                                    pendingRequests.map(req => (
                                        <div key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className={cn('px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider', req.type === 'material' ? 'bg-indigo-100 text-indigo-700' : 'bg-orange-100 text-orange-700')}>
                                                        {req.type}
                                                    </span>
                                                    <span className={cn('h-2 w-2 rounded-full', req.urgency === 'high' ? 'bg-red-500' : req.urgency === 'medium' ? 'bg-amber-400' : 'bg-slate-300')} />
                                                </div>
                                                <h3 className="text-base font-semibold text-slate-800 mt-2">{req.itemName}</h3>
                                                <p className="text-sm text-slate-500 mt-0.5">{req.quantity} {req.unit} · Requested by {req.requestedByName}</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    disabled={processingId === req.id}
                                                    onClick={() => handleDispatch(req)}
                                                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition shadow-sm whitespace-nowrap disabled:opacity-50"
                                                >
                                                    {processingId === req.id ? 'Dispatching...' : 'Dispatch'}
                                                </button>
                                                <button
                                                    disabled={processingId === req.id}
                                                    onClick={() => setActiveReqModal(req)}
                                                    className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition shadow-md whitespace-nowrap disabled:opacity-50"
                                                >
                                                    Create PO <ChevronRight className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Recent POs */}
                        <div>
                            <h2 className="text-lg font-bold text-slate-800 mb-4">Active Purchase Orders</h2>
                            <div className="rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-slate-50 border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                                            <tr>
                                                <th className="px-6 py-4">Item & Vendor</th>
                                                <th className="px-6 py-4">Qty</th>
                                                <th className="px-6 py-4">Amount</th>
                                                <th className="px-6 py-4">Expected By</th>
                                                <th className="px-6 py-4">Status</th>
                                                <th className="px-6 py-4 text-right">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {activePOs.length === 0 && (
                                                <tr>
                                                    <td colSpan={6} className="px-6 py-8 text-center text-slate-400 text-sm">No active purchase orders</td>
                                                </tr>
                                            )}
                                            {activePOs.map(p => (
                                                <tr key={p.id} className="hover:bg-slate-50/50 transition">
                                                    <td className="px-6 py-4">
                                                        <p className="font-semibold text-slate-800">{p.itemName}</p>
                                                        <p className="text-xs text-slate-500 mt-0.5">{p.vendorName}</p>
                                                    </td>
                                                    <td className="px-6 py-4 text-slate-600">{p.quantity} {p.unit}</td>
                                                    <td className="px-6 py-4 font-medium text-slate-800">₹{p.totalAmount.toLocaleString('en-IN')}</td>
                                                    <td className="px-6 py-4 text-slate-600">{format(new Date(p.expectedDelivery), 'MMM dd, yyyy')}</td>
                                                    <td className="px-6 py-4">
                                                        <span className={cn('px-2.5 py-1 rounded-full text-xs font-semibold capitalize whitespace-nowrap',
                                                            p.status === 'issued' ? 'bg-blue-100 text-blue-700' :
                                                                p.status === 'paid' ? 'bg-indigo-100 text-indigo-700' :
                                                                    p.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                                                        )}>
                                                            {p.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        {(p.status === 'issued' || p.status === 'paid') && (
                                                            <button
                                                                onClick={() => handleMarkReceived(p.id)}
                                                                disabled={processingId === p.id}
                                                                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-slate-800 transition disabled:opacity-50 whitespace-nowrap"
                                                            >
                                                                {processingId === p.id ? 'Saving...' : 'Mark Received'}
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="space-y-6">
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-bold text-slate-800">Completed Purchase Orders</h2>
                                <button onClick={handleDownloadCSV} className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 transition outline-none">
                                    <Download className="h-4 w-4" />
                                    Download CSV
                                </button>
                            </div>
                            <div className="rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-slate-50 border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                                            <tr>
                                                <th className="px-6 py-4">Item & Vendor</th>
                                                <th className="px-6 py-4">Qty</th>
                                                <th className="px-6 py-4">Amount</th>
                                                <th className="px-6 py-4">Delivered</th>
                                                <th className="px-6 py-4 text-right">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {historyPOs.length === 0 && (
                                                <tr>
                                                    <td colSpan={5} className="px-6 py-8 text-center text-slate-400 text-sm">No completed purchase orders</td>
                                                </tr>
                                            )}
                                            {historyPOs.map(p => (
                                                <tr key={p.id} className="hover:bg-slate-50/50 transition">
                                                    <td className="px-6 py-4">
                                                        <p className="font-semibold text-slate-800">{p.itemName}</p>
                                                        <p className="text-xs text-slate-500 mt-0.5">{p.vendorName}</p>
                                                    </td>
                                                    <td className="px-6 py-4 text-slate-600">{p.quantity} {p.unit}</td>
                                                    <td className="px-6 py-4 font-medium text-slate-800">₹{p.totalAmount.toLocaleString('en-IN')}</td>
                                                    <td className="px-6 py-4 text-slate-600">{format(new Date(), 'MMM dd, yyyy')}</td>
                                                    <td className="px-6 py-4 text-right">
                                                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize whitespace-nowrap bg-emerald-100 text-emerald-700">
                                                            {p.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {dispatchedRequests.length > 0 && (
                            <div>
                                <h2 className="text-lg font-bold text-slate-800 mb-4">Items Dispatched from Stock</h2>
                                <div className="space-y-3">
                                    {dispatchedRequests.map(req => (
                                        <div key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className={cn('px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider', req.type === 'material' ? 'bg-indigo-100 text-indigo-700' : 'bg-orange-100 text-orange-700')}>
                                                        {req.type}
                                                    </span>
                                                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase tracking-wider rounded-md">
                                                        Fulfilled
                                                    </span>
                                                </div>
                                                <h3 className="text-base font-semibold text-slate-800 mt-2">{req.itemName}</h3>
                                                <p className="text-sm text-slate-500 mt-0.5">{req.quantity} {req.unit} · Requested by {req.requestedByName}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-slate-500 mb-1">Approved by {req.approvedByName}</p>
                                                <p className="text-sm font-medium text-slate-700">{format(new Date(req.approvedAt || req.createdAt), 'MMM dd, yyyy HH:mm')}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

            </div>

            {activeReqModal && (
                <CreatePOModal
                    request={activeReqModal}
                    onClose={() => setActiveReqModal(null)}
                    onCreated={loadData}
                />
            )}
        </div>
    );
}
