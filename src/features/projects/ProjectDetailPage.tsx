import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    MapPin,
    DollarSign,
    Calendar,
    Building2,
    User2,
    FilePlus,
    ClipboardList,
    Loader2,
    CheckCircle2,
    Clock,
    FileEdit,
} from 'lucide-react';
import type { Site, DailyProgressReport, SiteStatus, DPRStatus, ProjectStage } from '../../types';
import { getSite, getDPRs, getStages } from '../../lib/projectService';
import { useAuthStore } from '../../store/authStore';
import { StageProgressBar } from './StageProgressBar';
import { cn } from '../../lib/utils';
import { updateDPRStatus } from '../../lib/projectService';

const STATUS_STYLES: Record<SiteStatus, string> = {
    active: 'bg-green-100 text-green-700',
    completed: 'bg-slate-100 text-slate-600',
    'on-hold': 'bg-amber-100 text-amber-700',
    planning: 'bg-blue-100 text-blue-700',
};

const DPR_STATUS_ICON: Record<DPRStatus, React.ReactNode> = {
    draft: <FileEdit className="h-4 w-4 text-slate-400" />,
    submitted: <Clock className="h-4 w-4 text-amber-500" />,
    approved: <CheckCircle2 className="h-4 w-4 text-green-500" />,
};

const DPR_STATUS_LABEL: Record<DPRStatus, string> = {
    draft: 'Draft',
    submitted: 'Submitted',
    approved: 'Approved',
};

const formatCurrency = (n: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const ProjectDetailPage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [site, setSite] = useState<Site | null>(null);
    const [dprs, setDprs] = useState<DailyProgressReport[]>([]);
    const [stages, setStages] = useState<ProjectStage[]>([]);
    const [loading, setLoading] = useState(true);

    const canSubmitDPR = user?.role === 'ENGINEER' || user?.role === 'ADMIN' || user?.role === 'OVERSEER';
    const canReviewDPR = user?.role === 'ADMIN' || user?.role === 'OVERSEER' || user?.role === 'CEO';

    // Modal state
    const [selectedDpr, setSelectedDpr] = useState<DailyProgressReport | null>(null);
    const [reviewRemarks, setReviewRemarks] = useState('');
    const [reviewing, setReviewing] = useState(false);

    useEffect(() => {
        if (!id) return;
        (async () => {
            setLoading(true);
            const [siteData, dprData, stageData] = await Promise.all([getSite(id), getDPRs(id), getStages(id)]);
            if (!siteData) {
                navigate('/projects', { replace: true });
                return;
            }
            setSite(siteData);
            setDprs(dprData);
            setStages(stageData);
            setLoading(false);
        })();
    }, [id, navigate]);

    // Completion from stages (fallback to latest DPR %)
    const stageCompletion = stages.length > 0
        ? stages.filter((s) => s.status === 'completed').reduce((sum, s) => sum + s.weight, 0)
        : null;

    if (loading) {
        return (
            <div className="flex items-center justify-center py-24">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            </div>
        );
    }

    const handleReviewDPR = async (status: DPRStatus) => {
        if (!selectedDpr || !user) return;
        setReviewing(true);
        try {
            await updateDPRStatus(
                selectedDpr.id,
                status,
                { id: user.id, name: user.name },
                reviewRemarks.trim()
            );
            // Refresh
            const fresh = await getDPRs(site!.id);
            setDprs(fresh);
            setSelectedDpr(null);
            setReviewRemarks('');
        } finally {
            setReviewing(false);
        }
    };

    if (!site) return null;

    const totalLabour = dprs[0]?.labourEntries.reduce((sum, e) => sum + e.count, 0) ?? 0;
    const displayCompletion = stageCompletion ?? (dprs[0]?.completionPercentage ?? 0);

    return (
        <div className="space-y-5 p-4 pb-24">
            {/* Back */}
            <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition">
                <ArrowLeft className="h-4 w-4" />
                All Projects
            </Link>

            {/* Header Card */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                            <Building2 className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-xl font-bold text-slate-900">{site.name}</h1>
                                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_STYLES[site.status])}>
                                    {site.status.charAt(0).toUpperCase() + site.status.slice(1)}
                                </span>
                            </div>
                            {site.description && (
                                <p className="mt-1 text-sm text-slate-500 max-w-xl">{site.description}</p>
                            )}
                        </div>
                    </div>
                    {canSubmitDPR && (
                        <Link
                            to={`/dpr/new?siteId=${site.id}`}
                            id="btn-submit-dpr"
                            className="flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition active:scale-95"
                        >
                            <FilePlus className="h-4 w-4" />
                            Submit DPR
                        </Link>
                    )}
                </div>

                {/* Info Grid */}
                <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
                    <InfoItem icon={<MapPin className="h-4 w-4 text-slate-400" />} label="Location" value={site.location} />
                    <InfoItem icon={<DollarSign className="h-4 w-4 text-slate-400" />} label="Budget" value={formatCurrency(site.budget)} />
                    <InfoItem icon={<Calendar className="h-4 w-4 text-slate-400" />} label="Start Date" value={formatDate(site.startDate)} />
                    {site.endDate && (
                        <InfoItem icon={<Calendar className="h-4 w-4 text-slate-400" />} label="End Date" value={formatDate(site.endDate)} />
                    )}
                    {site.clientName && (
                        <InfoItem icon={<User2 className="h-4 w-4 text-slate-400" />} label="Client" value={site.clientName} />
                    )}
                </div>
            </div>

            {/* Stage Progress */}
            {stages.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-6">
                    <h2 className="mb-4 font-semibold text-slate-900">Construction Stages</h2>
                    <StageProgressBar stages={stages} />
                </div>
            )}

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-3">
                <StatCard label="Total DPRs" value={dprs.length} />
                <StatCard label="Approved" value={dprs.filter((d) => d.status === 'approved').length} />
                <StatCard label={stages.length > 0 ? 'Stage %' : "Labour"} value={stages.length > 0 ? `${displayCompletion}%` : totalLabour} />
            </div>

            {/* DPR History */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
                    <ClipboardList className="h-5 w-5 text-blue-500" />
                    <h2 className="font-semibold text-slate-900">Daily Progress Reports</h2>
                    <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {dprs.length}
                    </span>
                </div>

                {dprs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <ClipboardList className="h-10 w-10 text-slate-200 mb-3" />
                        <p className="text-sm text-slate-500">No DPRs submitted yet.</p>
                        {canSubmitDPR && (
                            <Link to={`/dpr/new?siteId=${site.id}`} className="mt-2 text-sm font-medium text-blue-600 hover:underline">
                                Submit the first DPR →
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {dprs.map((dpr) => (
                            <button
                                key={dpr.id}
                                onClick={() => setSelectedDpr(dpr)}
                                className="w-full flex items-center gap-4 px-6 py-4 text-left hover:bg-slate-50 transition"
                            >
                                <div className="text-center w-14 shrink-0">
                                    <p className="text-xs text-slate-500">
                                        {new Date(dpr.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                    </p>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-slate-800 truncate">{dpr.workCompleted}</p>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        {dpr.labourEntries.reduce((s, e) => s + e.count, 0)} workers · {dpr.completionPercentage}% complete
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5 text-xs text-slate-600">
                                    {DPR_STATUS_ICON[dpr.status]}
                                    {DPR_STATUS_LABEL[dpr.status]}
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>
            {/* Settings & Modals */}
            {selectedDpr && (
                <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
                    <div className="w-full max-w-2xl rounded-t-2xl sm:rounded-2xl bg-white shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Daily Progress Report</h3>
                                <p className="text-sm text-slate-500">
                                    {new Date(selectedDpr.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedDpr(null)}
                                className="rounded-full p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
                            >
                                <ArrowLeft className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 space-y-6">
                            {/* Status Banner */}
                            <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4 bg-slate-50">
                                <div className="flex items-center gap-3">
                                    <div className="rounded-full bg-white p-2 border border-slate-200 shadow-sm">
                                        {DPR_STATUS_ICON[selectedDpr.status]}
                                    </div>
                                    <div>
                                        <p className="font-semibold text-slate-800">Status: {DPR_STATUS_LABEL[selectedDpr.status]}</p>
                                        <p className="text-xs text-slate-500">Submitted by {selectedDpr.submittedByName}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-2xl font-bold text-slate-800">{selectedDpr.completionPercentage}%</p>
                                    <p className="text-xs text-slate-500">Project Completion</p>
                                </div>
                            </div>

                            {/* Work Details */}
                            <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Work Completed</p>
                                    <p className="text-sm text-slate-800 whitespace-pre-wrap rounded-lg bg-emerald-50/50 border border-emerald-100 p-3">{selectedDpr.workCompleted}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Work Planned</p>
                                    <p className="text-sm text-slate-800 whitespace-pre-wrap rounded-lg bg-blue-50/50 border border-blue-100 p-3">{selectedDpr.workPlanned}</p>
                                </div>
                            </div>

                            {/* Labour */}
                            <div>
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Labour Attendance ({selectedDpr.labourEntries.reduce((s, e) => s + e.count, 0)} Total)</p>
                                <div className="flex flex-wrap gap-2">
                                    {selectedDpr.labourEntries.map(l => (
                                        <div key={l.workerTypeId} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm flex items-center gap-2">
                                            <span className="font-medium text-slate-700">{l.workerTypeName}</span>
                                            <span className="text-slate-400">|</span>
                                            <span className="font-bold text-slate-900">{l.count}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Photos */}
                            {selectedDpr.photoUrls.length > 0 && (
                                <div>
                                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Site Photos</p>
                                    <div className="flex gap-3 overflow-x-auto pb-2">
                                        {selectedDpr.photoUrls.map((url, i) => (
                                            <img key={i} src={url} alt={`Site photo ${i + 1}`} className="h-24 w-24 object-cover rounded-xl border border-slate-200 shrink-0" />
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Existing Remarks */}
                            {selectedDpr.remarks && (
                                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                                    <p className="text-xs font-semibold text-amber-800 uppercase tracking-widest mb-1.5">Reviewer Remarks ({selectedDpr.reviewedByName})</p>
                                    <p className="text-sm text-amber-900 whitespace-pre-wrap">{selectedDpr.remarks}</p>
                                </div>
                            )}

                            {/* Review Actions (Only for Overseer/Admin/CEO on non-approved DPRs) */}
                            {canReviewDPR && selectedDpr.status !== 'approved' && (
                                <div className="border-t border-slate-100 pt-6 mt-6 space-y-4">
                                    <h4 className="font-semibold text-slate-800">DPR Review</h4>
                                    <div>
                                        <label className="text-xs font-semibold text-slate-500 mb-1.5 block">Add Remarks</label>
                                        <textarea
                                            rows={2}
                                            value={reviewRemarks}
                                            onChange={e => setReviewRemarks(e.target.value)}
                                            placeholder="Optional comments for the site engineer..."
                                            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none"
                                        />
                                    </div>
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <button
                                            disabled={reviewing}
                                            onClick={() => handleReviewDPR('draft')}
                                            className="flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
                                        >
                                            Request Changes (Draft)
                                        </button>
                                        <button
                                            disabled={reviewing}
                                            onClick={() => handleReviewDPR('approved')}
                                            className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-50 shadow-sm"
                                        >
                                            {reviewing ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Approve DPR'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const InfoItem = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
    <div className="flex items-start gap-2">
        <span className="mt-0.5">{icon}</span>
        <div>
            <p className="text-xs text-slate-500">{label}</p>
            <p className="text-sm font-medium text-slate-800">{value}</p>
        </div>
    </div>
);

const StatCard = ({ label, value }: { label: string; value: number | string }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-center">
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        <p className="text-xs text-slate-500 mt-1">{label}</p>
    </div>
);
