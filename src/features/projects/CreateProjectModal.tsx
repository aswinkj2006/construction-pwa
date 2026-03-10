import { useState } from 'react';
import { X, Loader2, Plus, Trash2, AlertCircle } from 'lucide-react';
import type { SiteStatus } from '../../types';
import { createSite } from '../../lib/projectService';

interface Props {
    onClose: () => void;
    onCreated: () => void;
}

interface FormData {
    name: string;
    location: string;
    budget: string;
    startDate: string;
    endDate: string;
    clientName: string;
    description: string;
    status: SiteStatus;
}

interface StageInput {
    name: string;
    weight: string;
}

const INITIAL: FormData = {
    name: '',
    location: '',
    budget: '',
    startDate: '',
    endDate: '',
    clientName: '',
    description: '',
    status: 'planning',
};

export const CreateProjectModal = ({ onClose, onCreated }: Props) => {
    const [form, setForm] = useState<FormData>(INITIAL);
    const [errors, setErrors] = useState<Partial<Record<keyof FormData | 'stages', string>>>({});
    const [saving, setSaving] = useState(false);

    // Stages state
    const [stages, setStages] = useState<StageInput[]>([]);

    const set = (field: keyof FormData, value: string) =>
        setForm((prev) => ({ ...prev, [field]: value }));

    // ── Stage helpers ─────────────────────────────────────────────────────────
    const addStage = () =>
        setStages((prev) => [...prev, { name: '', weight: '' }]);

    const updateStage = (idx: number, field: keyof StageInput, value: string) =>
        setStages((prev) => {
            const next = [...prev];
            next[idx] = { ...next[idx], [field]: value };
            return next;
        });

    const removeStage = (idx: number) =>
        setStages((prev) => prev.filter((_, i) => i !== idx));

    const totalWeight = stages.reduce((sum, s) => sum + (Number(s.weight) || 0), 0);
    const weightOk = stages.length === 0 || totalWeight === 100;

    // ── Validation ────────────────────────────────────────────────────────────
    const validate = (): boolean => {
        const e: typeof errors = {};
        if (!form.name.trim()) e.name = 'Project name is required';
        if (!form.location.trim()) e.location = 'Location is required';
        if (!form.budget || isNaN(Number(form.budget)) || Number(form.budget) <= 0)
            e.budget = 'Enter a valid budget';
        if (!form.startDate) e.startDate = 'Start date is required';
        if (stages.length > 0) {
            if (totalWeight !== 100) e.stages = `Total weight is ${totalWeight}% — must be exactly 100%`;
            const hasBlank = stages.some((s) => !s.name.trim() || !s.weight);
            if (hasBlank) e.stages = e.stages ?? 'All stages must have a name and weight';
        }
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    // ── Submit ────────────────────────────────────────────────────────────────
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        setSaving(true);
        try {
            await createSite(
                {
                    name: form.name.trim(),
                    location: form.location.trim(),
                    budget: Number(form.budget),
                    startDate: form.startDate,
                    endDate: form.endDate || undefined,
                    clientName: form.clientName.trim() || undefined,
                    description: form.description.trim() || undefined,
                    status: form.status,
                },
                stages.map((s) => ({ name: s.name.trim(), weight: Number(s.weight) }))
            );
            onCreated();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl p-6 overflow-y-auto max-h-[92vh]">
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                    <h2 className="text-lg font-bold text-slate-900">New Project</h2>
                    <button
                        onClick={onClose}
                        className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Name */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Project Name *</label>
                        <input
                            id="input-project-name"
                            type="text"
                            value={form.name}
                            onChange={(e) => set('name', e.target.value)}
                            placeholder="e.g. Villa Construction – Phase 2"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                        {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
                    </div>

                    {/* Client & Location */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Location *</label>
                            <input
                                id="input-project-location"
                                type="text"
                                value={form.location}
                                onChange={(e) => set('location', e.target.value)}
                                placeholder="City, State"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                            {errors.location && <p className="mt-1 text-xs text-red-500">{errors.location}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Client Name</label>
                            <input
                                id="input-client-name"
                                type="text"
                                value={form.clientName}
                                onChange={(e) => set('clientName', e.target.value)}
                                placeholder="Optional"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    {/* Budget & Status */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Budget (₹) *</label>
                            <input
                                id="input-project-budget"
                                type="number"
                                min="0"
                                value={form.budget}
                                onChange={(e) => set('budget', e.target.value)}
                                placeholder="e.g. 5000000"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                            {errors.budget && <p className="mt-1 text-xs text-red-500">{errors.budget}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                            <select
                                id="select-project-status"
                                value={form.status}
                                onChange={(e) => set('status', e.target.value as SiteStatus)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="planning">Planning</option>
                                <option value="active">Active</option>
                                <option value="on-hold">On Hold</option>
                                <option value="completed">Completed</option>
                            </select>
                        </div>
                    </div>

                    {/* Dates */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Start Date *</label>
                            <input
                                id="input-start-date"
                                type="date"
                                value={form.startDate}
                                onChange={(e) => set('startDate', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                            {errors.startDate && <p className="mt-1 text-xs text-red-500">{errors.startDate}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
                            <input
                                id="input-end-date"
                                type="date"
                                value={form.endDate}
                                onChange={(e) => set('endDate', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                        <textarea
                            id="textarea-description"
                            rows={2}
                            value={form.description}
                            onChange={(e) => set('description', e.target.value)}
                            placeholder="Brief project description..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none"
                        />
                    </div>

                    {/* ── Construction Stages ─────────────────────────────────── */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-700">Construction Stages</h3>
                                <p className="text-xs text-slate-400">Optional — define stages with weightage summing to 100%</p>
                            </div>
                            {/* Live weight counter */}
                            {stages.length > 0 && (
                                <span className={`text-sm font-bold tabular-nums ${weightOk ? 'text-green-600' : 'text-red-500'}`}>
                                    {totalWeight}/100%
                                </span>
                            )}
                        </div>

                        <div className="space-y-3">
                            {stages.map((stage, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                    <span className="w-4 shrink-0 text-center text-xs font-medium text-slate-400">{idx + 1}</span>
                                    <input
                                        type="text"
                                        value={stage.name}
                                        onChange={(e) => updateStage(idx, 'name', e.target.value)}
                                        placeholder="Stage name (e.g. Foundation)"
                                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />
                                    <div className="relative w-24 shrink-0">
                                        <input
                                            type="number"
                                            min="1"
                                            max="100"
                                            value={stage.weight}
                                            onChange={(e) => updateStage(idx, 'weight', e.target.value)}
                                            placeholder="Weight"
                                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 pr-6 text-sm text-center outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                        />
                                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">%</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeStage(idx)}
                                        className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                        </div>

                        <button
                            id="btn-add-stage"
                            type="button"
                            onClick={addStage}
                            className="mt-3 flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 transition w-full justify-center"
                        >
                            <Plus className="h-3.5 w-3.5" /> Add Stage
                        </button>

                        {errors.stages && (
                            <div className="mt-2 flex items-center gap-1.5 text-xs text-red-500">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                {errors.stages}
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-1">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                        >
                            Cancel
                        </button>
                        <button
                            id="btn-submit-project"
                            type="submit"
                            disabled={saving || (stages.length > 0 && !weightOk)}
                            className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition disabled:opacity-50"
                        >
                            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                            {saving ? 'Creating…' : 'Create Project'}
                        </button>
                    </div>
                </form>
            </div >
        </div >
    );
};
