import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import type { LaborRecord } from '../../types';
import { addLabor, getLabor } from '../../lib/laborService';

interface Props {
    siteId: string;
    onClose: () => void;
    onAdded: (record: LaborRecord) => void;
}

interface FormData {
    name: string;
    role: string;
    dailyRate: string;
    phone: string;
    joinedAt: string;
}

export const AddLaborModal = ({ siteId, onClose, onAdded }: Props) => {
    const [form, setForm] = useState<FormData>({
        name: '',
        role: '',
        dailyRate: '',
        phone: '',
        joinedAt: new Date().toISOString().split('T')[0],
    });
    const [errors, setErrors] = useState<Partial<FormData>>({});
    const [saving, setSaving] = useState(false);
    const [existingRoles, setExistingRoles] = useState<string[]>([]);

    useEffect(() => {
        getLabor(siteId).then((labor) => {
            const roles = [...new Set(labor.map((l) => l.role))];
            setExistingRoles(roles);
        });
    }, [siteId]);

    const set = (field: keyof FormData, value: string) =>
        setForm((prev) => ({ ...prev, [field]: value }));

    const validate = () => {
        const e: Partial<FormData> = {};
        if (!form.name.trim()) e.name = 'Name is required';
        if (!form.role.trim()) e.role = 'Role is required';
        if (!form.dailyRate || isNaN(Number(form.dailyRate)) || Number(form.dailyRate) <= 0)
            e.dailyRate = 'Enter valid daily rate';
        if (!form.joinedAt) e.joinedAt = 'Joining date is required';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        setSaving(true);
        try {
            const newRecord = await addLabor({
                siteId,
                name: form.name.trim(),
                role: form.role.trim(),
                dailyRate: Number(form.dailyRate),
                phone: form.phone.trim() || undefined,
                joinedAt: form.joinedAt,
                status: 'active',
            });
            onAdded(newRecord);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                    <h2 className="text-lg font-bold text-slate-900">Add Worker</h2>
                    <button onClick={onClose} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 transition">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Name */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
                        <input
                            id="input-labor-name"
                            type="text"
                            value={form.name}
                            onChange={(e) => set('name', e.target.value)}
                            placeholder="e.g. Rajan Pillai"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                        {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
                    </div>

                    {/* Role */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Role *</label>
                        <input
                            id="input-labor-role"
                            type="text"
                            list="role-suggestions"
                            value={form.role}
                            onChange={(e) => set('role', e.target.value)}
                            placeholder="e.g. Mason, Helper, Carpenter"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                        <datalist id="role-suggestions">
                            {existingRoles.map((r) => <option key={r} value={r} />)}
                        </datalist>
                        {errors.role && <p className="mt-1 text-xs text-red-500">{errors.role}</p>}
                    </div>

                    {/* Daily Rate & Phone */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Daily Rate (₹) *</label>
                            <input
                                id="input-daily-rate"
                                type="number"
                                min="0"
                                value={form.dailyRate}
                                onChange={(e) => set('dailyRate', e.target.value)}
                                placeholder="e.g. 800"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                            {errors.dailyRate && <p className="mt-1 text-xs text-red-500">{errors.dailyRate}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                            <input
                                id="input-labor-phone"
                                type="tel"
                                value={form.phone}
                                onChange={(e) => set('phone', e.target.value)}
                                placeholder="Optional"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    {/* Joined Date */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Joining Date *</label>
                        <input
                            id="input-joined-date"
                            type="date"
                            value={form.joinedAt}
                            onChange={(e) => set('joinedAt', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                        {errors.joinedAt && <p className="mt-1 text-xs text-red-500">{errors.joinedAt}</p>}
                    </div>

                    <div className="flex gap-3 pt-1">
                        <button type="button" onClick={onClose}
                            className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
                            Cancel
                        </button>
                        <button id="btn-add-labor" type="submit" disabled={saving}
                            className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition disabled:opacity-60">
                            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                            {saving ? 'Adding…' : 'Add Worker'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
