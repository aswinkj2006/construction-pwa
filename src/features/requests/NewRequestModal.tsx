import { useState } from 'react';
import { X, Package, Truck, AlertTriangle, ChevronDown } from 'lucide-react';
import type { MaterialRequest, RequestType, RequestUrgency } from '../../types';
import { addRequest } from '../../lib/requestService';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/utils';

interface Props {
    onClose: () => void;
    onCreated: (req: MaterialRequest) => void;
    siteId: string;
}

const UNITS = {
    material: ['bags', 'tons', 'kg', 'litres', 'pieces', 'loads', 'cubic m', 'sq ft'],
    machinery: ['unit', 'days', 'hours'],
};

const URGENCY_OPTS: { value: RequestUrgency; label: string; color: string }[] = [
    { value: 'low', label: 'Low', color: 'text-slate-600 bg-slate-100' },
    { value: 'medium', label: 'Medium', color: 'text-amber-700 bg-amber-100' },
    { value: 'high', label: 'High', color: 'text-red-700 bg-red-100' },
];

export function NewRequestModal({ onClose, onCreated, siteId }: Props) {
    const { user } = useAuthStore();
    const [type, setType] = useState<RequestType>('material');
    const [itemName, setItemName] = useState('');
    const [quantity, setQuantity] = useState('');
    const [unit, setUnit] = useState(UNITS.material[0]);
    const [urgency, setUrgency] = useState<RequestUrgency>('medium');
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    function handleTypeChange(t: RequestType) {
        setType(t);
        setUnit(UNITS[t][0]);
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!user) return;
        setSubmitting(true);
        try {
            const created = await addRequest({
                siteId,
                type,
                itemName: itemName.trim(),
                quantity: parseFloat(quantity),
                unit,
                urgency,
                notes: notes.trim() || undefined,
                requestedBy: user.id,
                requestedByName: user.name,
            });
            onCreated(created);
            onClose();
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
            <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white shadow-xl overflow-y-auto max-h-[95vh]">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <h2 className="text-lg font-semibold text-slate-800">New Request</h2>
                    <button onClick={onClose} className="rounded-lg p-2 hover:bg-slate-100 transition-colors">
                        <X className="h-5 w-5 text-slate-500" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Type Toggle */}
                    <div>
                        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2 block">
                            Request Type
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                { value: 'material' as RequestType, label: 'Material', Icon: Package },
                                { value: 'machinery' as RequestType, label: 'Machinery', Icon: Truck },
                            ].map(({ value, label, Icon }) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => handleTypeChange(value)}
                                    className={cn(
                                        'flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium transition-all border-2',
                                        type === value
                                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                                    )}
                                >
                                    <Icon className="h-4 w-4" />
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Item Name */}
                    <div>
                        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
                            {type === 'material' ? 'Material Name' : 'Equipment / Machine'}
                        </label>
                        <input
                            type="text"
                            required
                            value={itemName}
                            onChange={(e) => setItemName(e.target.value)}
                            placeholder={type === 'material' ? 'e.g. Portland Cement' : 'e.g. Concrete Mixer 350L'}
                            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition"
                        />
                    </div>

                    {/* Quantity + Unit */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-3">
                        <div>
                            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
                                Quantity
                            </label>
                            <input
                                type="number"
                                required
                                min="1"
                                step="any"
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                placeholder="0"
                                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
                                Unit
                            </label>
                            <div className="relative">
                                <select
                                    value={unit}
                                    onChange={(e) => setUnit(e.target.value)}
                                    className="w-full appearance-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition bg-white"
                                >
                                    {UNITS[type].map((u) => (
                                        <option key={u} value={u}>{u}</option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-slate-400" />
                            </div>
                        </div>
                    </div>

                    {/* Urgency */}
                    <div>
                        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2 block">
                            Urgency
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {URGENCY_OPTS.map(({ value, label, color }) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => setUrgency(value)}
                                    className={cn(
                                        'flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-medium transition-all border-2',
                                        urgency === value
                                            ? `border-current ${color}`
                                            : 'border-slate-200 text-slate-500 hover:border-slate-300'
                                    )}
                                >
                                    {value === 'high' && <AlertTriangle className="h-3.5 w-3.5" />}
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
                            Notes (optional)
                        </label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={2}
                            placeholder="Any additional details..."
                            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition resize-none"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-1">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition shadow-md shadow-blue-200"
                        >
                            {submitting ? 'Submitting…' : 'Submit Request'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
