import { useState, useEffect } from 'react';
import { Users, Building, DollarSign, AlertCircle, Loader2, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSites } from '../../lib/projectService';
import type { Site, WeeklyBill, PurchaseOrder } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { getAllBills, updateBillStatus } from '../../lib/laborService';
import { getPOs, updatePOStatus } from '../../lib/poService';
import { format } from 'date-fns';
import { downloadCSV } from '../../lib/utils';

const StatsCard = ({ title, value, icon: Icon, color, loading }: any) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1 mr-2">
                <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
                {loading ? (
                    <Loader2 className="mt-1 h-5 w-5 animate-spin text-slate-300" />
                ) : (
                    <p className="mt-1 text-2xl font-bold text-slate-900 truncate">{value}</p>
                )}
            </div>
            <div className={`shrink-0 rounded-full p-2.5 ${color}`}>
                <Icon className="h-5 w-5 text-white" />
            </div>
        </div>
    </div>
);

export const AdminDashboard = () => {
    const { user } = useAuthStore();
    const [sites, setSites] = useState<Site[]>([]);
    const [bills, setBills] = useState<WeeklyBill[]>([]);
    const [pos, setPos] = useState<PurchaseOrder[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        setLoading(true);
        const [sitesData, billsData, posData] = await Promise.all([
            getSites(),
            getAllBills(),
            getPOs()
        ]);
        setSites(sitesData);
        setBills(billsData);
        setPos(posData);
        setLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    const isCeo = user?.role === 'CEO';
    const escalatedBills = bills.filter(b => b.forwardedToCeo && b.status !== 'approved');
    const escalatedPOs = pos.filter(p => p.forwardedToCeo && p.status !== 'delivered');
    const pendingTotal = escalatedBills.length + escalatedPOs.length;

    const handleApproveEscalatedBill = async (id: string) => {
        await updateBillStatus(id, 'approved', { remarks: 'Approved by CEO' });
        loadData();
    };

    const handleApproveEscalatedPO = (id: string) => {
        updatePOStatus(id, 'issued', { forwardedToCeo: false }); // Drop flag so finance can pay
        loadData();
    };

    const globalTransactions = [
        ...bills.filter(b => b.status === 'paid' || b.status === 'approved').map(b => ({
            id: b.id, type: 'Labor Bill', context: `Site: ${b.siteId}`, amount: b.totalAmount, date: b.approvedAt || b.createdAt
        })),
        ...pos.filter(p => p.status === 'paid' || p.status === 'delivered').map(p => ({
            id: p.id, type: 'Purchase Order', context: `Vendor: ${p.vendorName}`, amount: p.totalAmount, date: p.createdAt
        }))
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const handleDownloadCSV = () => {
        const data = globalTransactions.map(tx => ({
            Type: tx.type,
            ID: tx.id,
            Context: tx.context,
            Date: format(new Date(tx.date), 'yyyy-MM-dd'),
            Amount: tx.amount,
            Status: 'Cleared'
        }));

        if (data.length > 0) {
            downloadCSV(data, `global_audit_${format(new Date(), 'yyyy-MM-dd')}.csv`);
        } else {
            alert('No transactions to export.');
        }
    };

    const activeSites = sites.filter((s) => s.status === 'active').length;
    const totalBudget = sites.reduce((sum, s) => sum + s.budget, 0);
    const formattedBudget = new Intl.NumberFormat('en-IN', {
        style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1,
    }).format(totalBudget);

    return (
        <div className="space-y-5 p-4 pb-24">
            <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold text-slate-900">Dashboard Overview</h1>
                <p className="text-sm text-slate-500">
                    {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatsCard
                    title="Active Projects"
                    value={activeSites}
                    icon={Building}
                    color="bg-blue-500"
                    loading={loading}
                />
                <StatsCard
                    title="Total Projects"
                    value={sites.length}
                    icon={Users}
                    color="bg-green-500"
                    loading={loading}
                />
                <StatsCard
                    title="Total Budget"
                    value={formattedBudget}
                    icon={DollarSign}
                    color="bg-purple-500"
                    loading={loading}
                />
                <StatsCard
                    title={isCeo ? "Escalated Approvals" : "Pending Approvals"}
                    value={isCeo ? pendingTotal.toString() : "—"}
                    icon={AlertCircle}
                    color={isCeo && pendingTotal > 0 ? "bg-rose-500" : "bg-amber-500"}
                    loading={loading}
                />
            </div>

            {/* CEO Escalations */}
            {isCeo && pendingTotal > 0 && (
                <div className="rounded-xl border border-rose-200 bg-white shadow-sm overflow-hidden mb-6">
                    <div className="bg-rose-50 px-6 py-4 border-b border-rose-100 flex items-center justify-between">
                        <h2 className="font-bold text-rose-800 flex items-center gap-2">
                            <AlertCircle className="h-5 w-5" />
                            Requires CEO Approval
                        </h2>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {escalatedBills.map(b => (
                            <div key={b.id} className="p-5 flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600">Labor Bill</span>
                                        <span className="text-xs font-medium text-rose-600">Insufficient Funds Escalation</span>
                                    </div>
                                    <p className="font-semibold text-slate-800 mt-1">₹{b.totalAmount.toLocaleString('en-IN')}</p>
                                    <p className="text-sm text-slate-500">Site: {b.siteId} · {b.entries.length} workers</p>
                                </div>
                                <button
                                    onClick={() => handleApproveEscalatedBill(b.id)}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                                >
                                    Approve Release
                                </button>
                            </div>
                        ))}
                        {escalatedPOs.map(p => (
                            <div key={p.id} className="p-5 flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600">PO Payment</span>
                                        <span className="text-xs font-medium text-rose-600">Insufficient Funds Escalation</span>
                                    </div>
                                    <p className="font-semibold text-slate-800 mt-1">₹{p.totalAmount.toLocaleString('en-IN')}</p>
                                    <p className="text-sm text-slate-500">Vendor: {p.vendorName} · {p.itemName}</p>
                                </div>
                                <button
                                    onClick={() => handleApproveEscalatedPO(p.id)}
                                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                                >
                                    Approve Release
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* CEO Global Transaction History (Audit View) */}
            {isCeo && (
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm mb-6">
                    <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                        <h2 className="font-semibold text-slate-900">Global Transaction History (Audit)</h2>
                        <button onClick={handleDownloadCSV} className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 transition outline-none">
                            <Download className="h-4 w-4" />
                            Download CSV
                        </button>
                    </div>
                    <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                        {!loading && globalTransactions.length === 0 && (
                            <p className="px-6 py-8 text-center text-sm text-slate-500">No completed transactions found.</p>
                        )}
                        {globalTransactions.map(tx => (
                            <div key={tx.id} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${tx.type === 'Labor Bill' ? 'bg-indigo-100 text-indigo-700' : 'bg-sky-100 text-sky-700'}`}>
                                            {tx.type}
                                        </span>
                                        <p className="text-xs text-slate-500">{format(new Date(tx.date), 'MMM dd, yyyy')}</p>
                                    </div>
                                    <p className="text-sm font-medium text-slate-800 mt-1">{tx.context}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold text-slate-800">₹{tx.amount.toLocaleString('en-IN')}</p>
                                    <p className="text-xs text-emerald-600 font-medium">Cleared</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Projects Quick List */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <h2 className="font-semibold text-slate-900">All Projects</h2>
                    <Link to="/projects" className="text-sm font-medium text-blue-600 hover:underline">View all →</Link>
                </div>
                <div className="divide-y divide-slate-100">
                    {loading && (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
                        </div>
                    )}
                    {!loading && sites.length === 0 && (
                        <p className="px-6 py-4 text-sm text-slate-500">No projects yet.</p>
                    )}
                    {!loading && sites.map((site) => (
                        <Link key={site.id} to={`/projects/${site.id}`} className="flex items-center justify-between px-6 py-3 hover:bg-slate-50 transition">
                            <div>
                                <p className="text-sm font-medium text-slate-800">{site.name}</p>
                                <p className="text-xs text-slate-500">{site.location}</p>
                            </div>
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${site.status === 'active' ? 'bg-green-100 text-green-700' :
                                site.status === 'planning' ? 'bg-blue-100 text-blue-700' :
                                    site.status === 'on-hold' ? 'bg-amber-100 text-amber-700' :
                                        'bg-slate-100 text-slate-600'
                                }`}>
                                {site.status.charAt(0).toUpperCase() + site.status.slice(1)}
                            </span>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
};
