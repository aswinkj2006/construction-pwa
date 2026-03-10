import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
    ArrowLeft,
    Plus,
    Trash2,
    ImagePlus,
    Loader2,
    X,
    CheckCircle2,
} from 'lucide-react';
import type { WorkerType, WorkerEntry, ProjectStage } from '../../types';
import { getWorkerTypes, addWorkerType, createDPR, getStages, advanceStage } from '../../lib/projectService';
import { getAttendance, getLabor, saveAttendance } from '../../lib/laborService';
import { useAuthStore } from '../../store/authStore';

export const DPRFormPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const siteId = searchParams.get('siteId') ?? '';
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Form state
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [workCompleted, setWorkCompleted] = useState('');
    const [workPlanned, setWorkPlanned] = useState('');
    const [completionPct, setCompletionPct] = useState(0);
    const [photos, setPhotos] = useState<string[]>([]);
    const [workerEntries, setWorkerEntries] = useState<WorkerEntry[]>([]);
    const [workerTypes, setWorkerTypes] = useState<WorkerType[]>([]);
    const [newTypeName, setNewTypeName] = useState('');
    const [addingType, setAddingType] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Stage state
    const [currentStage, setCurrentStage] = useState<ProjectStage | null>(null);
    const [markStageComplete, setMarkStageComplete] = useState(false);

    useEffect(() => {
        if (!siteId) return;
        (async () => {
            const [wTypes, stages] = await Promise.all([getWorkerTypes(siteId), getStages(siteId)]);
            setWorkerTypes(wTypes);
            const inProgress = stages.find((s) => s.status === 'in-progress') ?? null;
            setCurrentStage(inProgress);
        })();
    }, [siteId]);

    // Load attendance for the selected date
    useEffect(() => {
        if (!siteId || !date) return;
        (async () => {
            const [attendance, allLabor] = await Promise.all([
                getAttendance(siteId, date),
                getLabor(siteId),
            ]);

            if (attendance.length > 0) {
                // Group by role string, mapping role string to count
                const countsByRole: Record<string, number> = {};
                attendance.forEach(att => {
                    if (att.present) {
                        const worker = allLabor.find(l => l.id === att.laborId);
                        if (worker) {
                            countsByRole[worker.role] = (countsByRole[worker.role] || 0) + 1;
                        }
                    }
                });

                // We need to fetch workerTypes if not already loaded, but we have them in state.
                // Alternatively, we can just fetch them here to be safe
                const wTypes = await getWorkerTypes(siteId);

                const prefilledEntries: WorkerEntry[] = [];
                for (const [role, count] of Object.entries(countsByRole)) {
                    const wt = wTypes.find(w => w.name.toLowerCase() === role.toLowerCase());
                    if (wt) {
                        prefilledEntries.push({ workerTypeId: wt.id, workerTypeName: wt.name, count });
                    }
                }

                if (prefilledEntries.length > 0) {
                    setWorkerEntries(prefilledEntries);
                }
            } else {
                // If there's no attendance, clear the prefill or leave whatever the user typed
                // setWorkerEntries([]);
            }
        })();
    }, [siteId, date]);

    // ─── Labour Entries ───────────────────────────────────────────────────────
    const addEntry = () => {
        if (workerTypes.length === 0) return;
        const first = workerTypes[0];
        setWorkerEntries((prev) => [
            ...prev,
            { workerTypeId: first.id, workerTypeName: first.name, count: 1 },
        ]);
    };

    const updateEntry = (idx: number, field: keyof WorkerEntry, value: string | number) => {
        setWorkerEntries((prev) => {
            const updated = [...prev];
            if (field === 'workerTypeId') {
                const wt = workerTypes.find((w) => w.id === value);
                updated[idx] = {
                    ...updated[idx],
                    workerTypeId: value as string,
                    workerTypeName: wt?.name ?? '',
                };
            } else {
                updated[idx] = { ...updated[idx], [field]: value };
            }
            return updated;
        });
    };

    const removeEntry = (idx: number) => setWorkerEntries((prev) => prev.filter((_, i) => i !== idx));

    const handleAddWorkerType = async () => {
        if (!newTypeName.trim()) return;
        setAddingType(true);
        const wt = await addWorkerType(siteId, newTypeName.trim());
        setWorkerTypes((prev) => [...prev, wt]);
        setNewTypeName('');
        setAddingType(false);
    };

    // ─── Photos ───────────────────────────────────────────────────────────────
    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);

        // Cap at 5 photos
        const currentCount = photos.length;
        if (currentCount >= 5) {
            alert('A maximum of 5 photos can be uploaded.');
            e.target.value = '';
            return;
        }

        const filesToAdd = files.slice(0, 5 - currentCount);

        if (files.length > filesToAdd.length) {
            alert(`Only ${filesToAdd.length} more photo(s) can be added (Maximum 5).`);
        }

        filesToAdd.forEach((file) => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                if (ev.target?.result) {
                    setPhotos((prev) => [...prev, ev.target!.result as string]);
                }
            };
            reader.readAsDataURL(file);
        });
        // reset input so same file can be re-added
        e.target.value = '';
    };

    const removePhoto = (idx: number) => setPhotos((prev) => prev.filter((_, i) => i !== idx));

    // ─── Submit ───────────────────────────────────────────────────────────────
    const validate = () => {
        const e: Record<string, string> = {};
        if (!date) e.date = 'Date is required';
        if (!workCompleted.trim()) e.workCompleted = 'Work completed is required';
        if (!workPlanned.trim()) e.workPlanned = 'Work planned is required';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        setSaving(true);
        try {
            // Check if we need to auto-save attendance (if they manually added it here but didn't use the roster)
            // We'll simulate finding random workers of that type to mark present for the demonstration.
            const existingAtt = await getAttendance(siteId, date);
            if (existingAtt.length === 0 && workerEntries.length > 0) {
                const allLabor = await getLabor(siteId);
                const attToSave: { laborId: string; present: boolean; overtime: number }[] = [];

                workerEntries.forEach(entry => {
                    // Find workers matching this type
                    const matchingLabor = allLabor.filter(l => l.role.toLowerCase() === entry.workerTypeName.toLowerCase());
                    // Mark up to `count` of them as present
                    const toMark = matchingLabor.slice(0, entry.count);
                    toMark.forEach(l => {
                        attToSave.push({ laborId: l.id, present: true, overtime: 0 });
                    });
                });

                if (attToSave.length > 0) {
                    await saveAttendance(siteId, date, attToSave);
                }
            }

            const newDPR = await createDPR({
                siteId,
                date,
                workCompleted: workCompleted.trim(),
                workPlanned: workPlanned.trim(),
                completionPercentage: completionPct,
                labourEntries: workerEntries,
                photoUrls: photos,
                status: 'submitted',
                submittedBy: user?.id ?? 'unknown',
                submittedByName: user?.name ?? 'Unknown',
            });
            // Advance stage if marked complete
            if (markStageComplete && currentStage) {
                await advanceStage(siteId, currentStage.id, newDPR.id);
            }
            navigate(`/projects/${siteId}`);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mx-auto max-w-2xl space-y-5 px-4 py-4 pb-24">
            {/* Back */}
            <Link
                to={siteId ? `/projects/${siteId}` : '/projects'}
                className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition"
            >
                <ArrowLeft className="h-4 w-4" />
                Back to Project
            </Link>

            <div>
                <h1 className="text-2xl font-bold text-slate-900">Submit Daily Progress Report</h1>
                <p className="text-sm text-slate-500 mt-1">Fill in today's site activities and labour details.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* ── Date ── */}
                <Section title="Report Date">
                    <input
                        id="dpr-date"
                        type="date"
                        value={date}
                        max={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                    {errors.date && <p className="text-xs text-red-500 mt-1">{errors.date}</p>}
                </Section>

                {/* ── Work Notes ── */}
                <Section title="Work Completed *">
                    <textarea
                        id="dpr-work-completed"
                        rows={4}
                        value={workCompleted}
                        onChange={(e) => setWorkCompleted(e.target.value)}
                        placeholder="Describe all work done today..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none"
                    />
                    {errors.workCompleted && <p className="text-xs text-red-500 mt-1">{errors.workCompleted}</p>}
                </Section>

                <Section title="Work Planned for Tomorrow *">
                    <textarea
                        id="dpr-work-planned"
                        rows={3}
                        value={workPlanned}
                        onChange={(e) => setWorkPlanned(e.target.value)}
                        placeholder="Describe work planned for tomorrow..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none"
                    />
                    {errors.workPlanned && <p className="text-xs text-red-500 mt-1">{errors.workPlanned}</p>}
                </Section>

                {/* ── Completion % ── */}
                <Section title={`Overall Completion: ${completionPct}%`}>
                    <input
                        id="dpr-completion"
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={completionPct}
                        onChange={(e) => setCompletionPct(Number(e.target.value))}
                        className="w-full accent-blue-600"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-1">
                        <span>0%</span><span>50%</span><span>100%</span>
                    </div>
                </Section>

                {/* ── Labour Attendance ── */}
                <Section title="Labour Attendance">
                    <div className="space-y-2">
                        {workerEntries.map((entry, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                                <select
                                    value={entry.workerTypeId}
                                    onChange={(e) => updateEntry(idx, 'workerTypeId', e.target.value)}
                                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                >
                                    {workerTypes.map((wt) => (
                                        <option key={wt.id} value={wt.id}>{wt.name}</option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    min={0}
                                    value={entry.count}
                                    onChange={(e) => updateEntry(idx, 'count', Number(e.target.value))}
                                    className="w-20 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 text-center"
                                    placeholder="Count"
                                />
                                <button
                                    type="button"
                                    onClick={() => removeEntry(idx)}
                                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 transition"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                        ))}

                        <button
                            id="btn-add-labour-row"
                            type="button"
                            onClick={addEntry}
                            disabled={workerTypes.length === 0}
                            className="flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 transition disabled:opacity-40"
                        >
                            <Plus className="h-4 w-4" /> Add Labour Row
                        </button>
                    </div>

                    {/* Add new worker type inline */}
                    <div className="mt-3 flex items-center gap-2">
                        <input
                            type="text"
                            value={newTypeName}
                            onChange={(e) => setNewTypeName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddWorkerType())}
                            placeholder="Add new worker type..."
                            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                        <button
                            type="button"
                            onClick={handleAddWorkerType}
                            disabled={addingType || !newTypeName.trim()}
                            className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 transition disabled:opacity-50"
                        >
                            {addingType ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                            Add Type
                        </button>
                    </div>
                </Section>

                {/* ── Stage Update ── */}
                {currentStage && (
                    <Section title="Stage Update">
                        <div className="flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50 p-4">
                            <div className="flex-1">
                                <p className="text-sm font-medium text-blue-800">Current Stage</p>
                                <p className="text-base font-semibold text-slate-900 mt-0.5">{currentStage.name}</p>
                                <p className="text-xs text-slate-500 mt-1">Weight: {currentStage.weight}% of total project</p>
                            </div>
                            <div className="shrink-0">
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                    In Progress
                                </span>
                            </div>
                        </div>
                        <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 transition">
                            <input
                                id="checkbox-stage-complete"
                                type="checkbox"
                                checked={markStageComplete}
                                onChange={(e) => setMarkStageComplete(e.target.checked)}
                                className="h-4 w-4 accent-green-600"
                            />
                            <div>
                                <p className="text-sm font-medium text-slate-800">Mark this stage as completed today</p>
                                <p className="text-xs text-slate-500">The next stage will automatically become active.</p>
                            </div>
                            {markStageComplete && <CheckCircle2 className="ml-auto h-5 w-5 text-green-500 shrink-0" />}
                        </label>
                    </Section>
                )}

                {/* ── Photos ── */}
                <Section title="Site Photos">
                    <div className="flex flex-wrap gap-3">
                        {photos.map((src, idx) => (
                            <div key={idx} className="relative h-24 w-24 rounded-lg overflow-hidden border border-slate-200">
                                <img src={src} alt={`photo-${idx}`} className="h-full w-full object-cover" />
                                <button
                                    type="button"
                                    onClick={() => removePhoto(idx)}
                                    className="absolute top-0.5 right-0.5 rounded-full bg-black/60 p-0.5 text-white hover:bg-black transition"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </div>
                        ))}
                        {photos.length < 5 && (
                            <button
                                id="btn-add-photo"
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="flex h-24 w-24 flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-slate-400 hover:border-blue-400 hover:text-blue-500 transition px-2 text-center"
                            >
                                <ImagePlus className="h-6 w-6" />
                                <span className="text-[10px] mt-1 font-medium text-slate-500">{5 - photos.length} remaining</span>
                            </button>
                        )}
                    </div>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        multiple
                        className="hidden"
                        onChange={handlePhotoChange}
                    />
                </Section>

                {/* ── Actions ── */}
                <div className="flex gap-3 pt-2">
                    <Link
                        to={siteId ? `/projects/${siteId}` : '/projects'}
                        className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                    >
                        Cancel
                    </Link>
                    <button
                        id="btn-submit-dpr-form"
                        type="submit"
                        disabled={saving}
                        className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition disabled:opacity-60"
                    >
                        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                        {saving ? 'Submitting…' : 'Submit DPR'}
                    </button>
                </div>
            </form>
        </div>
    );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-slate-700">{title}</h3>
        {children}
    </div>
);
