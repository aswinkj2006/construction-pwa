import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, DollarSign, Calendar, Plus, Loader2 } from 'lucide-react';
import type { Site, SiteStatus } from '../../types';
import { getSites } from '../../lib/projectService';
import { useAuthStore } from '../../store/authStore';
import { CreateProjectModal } from './CreateProjectModal';
import { cn } from '../../lib/utils';

const STATUS_STYLES: Record<SiteStatus, string> = {
    active: 'bg-green-100 text-green-700',
    completed: 'bg-slate-100 text-slate-600',
    'on-hold': 'bg-amber-100 text-amber-700',
    planning: 'bg-blue-100 text-blue-700',
};

const STATUS_LABEL: Record<SiteStatus, string> = {
    active: 'Active',
    completed: 'Completed',
    'on-hold': 'On Hold',
    planning: 'Planning',
};

const formatCurrency = (n: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const ProjectListPage = () => {
    const { user } = useAuthStore();
    const [sites, setSites] = useState<Site[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const canCreate = user?.role === 'ADMIN' || user?.role === 'OVERSEER' || user?.role === 'CEO';

    const loadSites = async () => {
        setLoading(true);
        const data = await getSites();
        setSites(data);
        setLoading(false);
    };

    useEffect(() => {
        loadSites();
    }, []);

    return (
        <div className="space-y-5 p-4 pb-24">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
                    <p className="text-sm text-slate-500">{sites.length} project{sites.length !== 1 ? 's' : ''} total</p>
                </div>
                {canCreate && (
                    <button
                        id="btn-new-project"
                        onClick={() => setShowModal(true)}
                        className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 active:scale-95"
                    >
                        <Plus className="h-4 w-4" />
                        <span className="hidden sm:inline">New Project</span>
                    </button>
                )}
            </div>

            {/* Loading */}
            {loading && (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                </div>
            )}

            {/* Empty */}
            {!loading && sites.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 py-16 text-center">
                    <Building2 className="h-12 w-12 text-slate-300 mb-4" />
                    <p className="text-slate-500">No projects yet.</p>
                    {canCreate && (
                        <button
                            onClick={() => setShowModal(true)}
                            className="mt-3 text-sm font-medium text-blue-600 hover:underline"
                        >
                            Create your first project →
                        </button>
                    )}
                </div>
            )}

            {/* Project Cards Grid */}
            {!loading && sites.length > 0 && (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {sites.map((site) => (
                        <Link
                            key={site.id}
                            to={`/projects/${site.id}`}
                            className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
                        >
                            {/* Top row */}
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                                    <Building2 className="h-5 w-5 text-blue-600" />
                                </div>
                                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_STYLES[site.status])}>
                                    {STATUS_LABEL[site.status]}
                                </span>
                            </div>

                            {/* Name & Client */}
                            <div className="mt-3 flex-1">
                                <h2 className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
                                    {site.name}
                                </h2>
                                {site.clientName && (
                                    <p className="mt-0.5 text-xs text-slate-500">Client: {site.clientName}</p>
                                )}
                            </div>

                            {/* Meta */}
                            <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4">
                                <div className="flex items-center gap-1.5 text-sm text-slate-600">
                                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                    <span className="truncate">{site.location}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-sm text-slate-600">
                                    <DollarSign className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                    <span>{formatCurrency(site.budget)}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-sm text-slate-600">
                                    <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                    <span>{formatDate(site.startDate)}{site.endDate ? ` – ${formatDate(site.endDate)}` : ''}</span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}

            {/* Create Modal */}
            {showModal && (
                <CreateProjectModal
                    onClose={() => setShowModal(false)}
                    onCreated={() => {
                        setShowModal(false);
                        loadSites();
                    }}
                />
            )}
        </div>
    );
};
