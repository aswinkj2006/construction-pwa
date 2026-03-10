import { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import type { LaborRecord } from '../../types';
import { getAttendance, saveAttendance } from '../../lib/laborService';

interface Props {
    siteId: string;
    workers: LaborRecord[];
    onClose: () => void;
    onSaved: () => void;
}

interface AttendanceRow {
    laborId: string;
    present: boolean;
    overtime: number;
}

export const AttendanceSheet = ({ siteId, workers, onClose, onSaved }: Props) => {
    const activeWorkers = workers.filter((w) => w.status === 'active');
    const todayStr = new Date().toISOString().split('T')[0];
    const [date, setDate] = useState(todayStr);
    const [rows, setRows] = useState<AttendanceRow[]>([]);
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(false);

    // Load existing attendance for selected date
    useEffect(() => {
        (async () => {
            setLoading(true);
            const existing = await getAttendance(siteId, date);
            const existingMap = new Map(existing.map((a) => [a.laborId, a]));
            setRows(
                activeWorkers.map((w) => ({
                    laborId: w.id,
                    present: existingMap.get(w.id)?.present ?? true,
                    overtime: existingMap.get(w.id)?.overtime ?? 0,
                }))
            );
            setLoading(false);
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [date, siteId]);

    const toggle = (idx: number) =>
        setRows((prev) =>
            prev.map((r, i) => (i === idx ? { ...r, present: !r.present, overtime: !r.present ? 0 : r.overtime } : r))
        );

    const setOvertime = (idx: number, val: string) =>
        setRows((prev) =>
            prev.map((r, i) => (i === idx ? { ...r, overtime: Number(val) || 0 } : r))
        );

    const presentCount = rows.filter((r) => r.present).length;

    const handleSave = async () => {
        setSaving(true);
        try {
            await saveAttendance(siteId, date, rows);
            onSaved();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-slate-100">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">Daily Attendance</h2>
                        <p className="text-xs text-slate-500 mt-0.5">{presentCount}/{activeWorkers.length} present</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <input
                            type="date"
                            value={date}
                            max={todayStr}
                            onChange={(e) => setDate(e.target.value)}
                            className="rounded-lg border border-slate-300 px-2 py-1 text-sm outline-none focus:border-blue-500"
                        />
                        <button onClick={onClose} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 transition">
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-y-auto flex-1">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
                        </div>
                    ) : (
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 sticky top-0">
                                <tr>
                                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase">#</th>
                                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase">Worker</th>
                                    <th className="px-4 py-2.5 text-center text-xs font-semibold text-slate-500 uppercase">Present</th>
                                    <th className="px-4 py-2.5 text-center text-xs font-semibold text-slate-500 uppercase">OT (hrs)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {activeWorkers.map((worker, idx) => {
                                    const row = rows[idx];
                                    return (
                                        <tr key={worker.id} className={row?.present ? '' : 'bg-red-50/40'}>
                                            <td className="px-4 py-3 text-slate-400 text-xs">{idx + 1}</td>
                                            <td className="px-4 py-3">
                                                <p className="font-medium text-slate-800">{worker.name}</p>
                                                <p className="text-xs text-slate-400">{worker.role} · ₹{worker.dailyRate}/day</p>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => toggle(idx)}
                                                    className="inline-flex items-center justify-center h-8 w-8 rounded-full transition hover:scale-110"
                                                >
                                                    {row?.present
                                                        ? <CheckCircle2 className="h-6 w-6 text-green-500" />
                                                        : <XCircle className="h-6 w-6 text-red-400" />
                                                    }
                                                </button>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <input
                                                    type="number"
                                                    min={0}
                                                    max={8}
                                                    value={row?.overtime ?? 0}
                                                    disabled={!row?.present}
                                                    onChange={(e) => setOvertime(idx, e.target.value)}
                                                    className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-center text-sm outline-none focus:border-blue-500 disabled:opacity-30"
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center gap-3 p-4 border-t border-slate-100 bg-white">
                    <button onClick={onClose}
                        className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
                        Cancel
                    </button>
                    <button
                        id="btn-save-attendance"
                        onClick={handleSave}
                        disabled={saving}
                        className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition disabled:opacity-60"
                    >
                        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                        {saving ? 'Saving…' : 'Save Attendance'}
                    </button>
                </div>
            </div>
        </div>
    );
};
