import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    query,
    where,
    orderBy,
    deleteDoc,
    writeBatch
} from "firebase/firestore";
import { db } from "./firebase";
import type { LaborRecord, DailyAttendance, WeeklyBill, WeeklyBillEntry, BillStatus } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function delay(ms = 100): Promise<void> {
    return new Promise((res) => setTimeout(res, ms));
}

const mapDoc = <T>(doc: any): T => ({
    id: doc.id,
    ...doc.data()
} as T);

// ─── Labor CRUD ───────────────────────────────────────────────────────────────

export async function getLabor(siteId: string): Promise<LaborRecord[]> {
    await delay();
    const q = query(
        collection(db, "labor"),
        where("siteId", "==", siteId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<LaborRecord>);
}

export async function getAllLabor(): Promise<LaborRecord[]> {
    await delay();
    const snapshot = await getDocs(collection(db, "labor"));
    return snapshot.docs.map(mapDoc<LaborRecord>);
}

export async function addLabor(data: Omit<LaborRecord, 'id'>): Promise<LaborRecord> {
    await delay();
    const docRef = await addDoc(collection(db, "labor"), data);
    return { ...data, id: docRef.id };
}

export async function updateLabor(
    id: string,
    data: Partial<Omit<LaborRecord, 'id'>>
): Promise<LaborRecord | null> {
    await delay();
    const docRef = doc(db, "labor", id);
    await updateDoc(docRef, data);
    const snap = await getDoc(docRef);
    return mapDoc<LaborRecord>(snap);
}

// ─── Attendance ───────────────────────────────────────────────────────────────

export async function getAttendance(
    siteId: string,
    dateStr?: string
): Promise<DailyAttendance[]> {
    await delay();
    let q = query(collection(db, "attendance"), where("siteId", "==", siteId));
    if (dateStr) {
        q = query(q, where("date", "==", dateStr));
    }
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<DailyAttendance>);
}

export async function saveAttendance(
    siteId: string,
    date: string,
    entries: { laborId: string; present: boolean; overtime: number }[]
): Promise<void> {
    await delay();

    // 1. Delete existing for this site + date
    const q = query(
        collection(db, "attendance"),
        where("siteId", "==", siteId),
        where("date", "==", date)
    );
    const existing = await getDocs(q);
    const batch = writeBatch(db);
    existing.docs.forEach((d) => batch.delete(d.ref));

    // 2. Add new
    entries.forEach((e) => {
        const newRef = doc(collection(db, "attendance"));
        batch.set(newRef, {
            siteId,
            date,
            ...e,
            createdAt: new Date().toISOString()
        });
    });

    await batch.commit();
}

export async function getAttendanceRange(
    siteId: string,
    weekStart: string,
    weekEnd: string
): Promise<DailyAttendance[]> {
    await delay();
    // Firestore range queries on date fields require careful indexing
    // For now, we'll fetch site attendance and filter in memory if needed,
    // but better to fetch by site + date range.
    const q = query(
        collection(db, "attendance"),
        where("siteId", "==", siteId),
        where("date", ">=", weekStart),
        where("date", "<=", weekEnd)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<DailyAttendance>);
}

// ─── Weekly Bills ─────────────────────────────────────────────────────────────

export async function generateWeeklyBill(
    siteId: string,
    weekStart: string,
    weekEnd: string,
    submittedBy: string,
    submittedByName: string
): Promise<WeeklyBill> {
    await delay();

    const [laborList, attendanceList] = await Promise.all([
        getLabor(siteId),
        getAttendanceRange(siteId, weekStart, weekEnd),
    ]);

    const activeLabor = laborList.filter((l) => l.status === 'active');

    const entries: WeeklyBillEntry[] = activeLabor.map((worker) => {
        const workerAtt = attendanceList.filter(
            (a) => a.laborId === worker.id && a.present
        );
        const daysWorked = workerAtt.length;
        const overtime = workerAtt.reduce((sum, a) => sum + (a.overtime ?? 0), 0);
        const amount = daysWorked * worker.dailyRate + overtime * (worker.dailyRate / 8);
        return {
            laborId: worker.id,
            laborName: worker.name,
            role: worker.role,
            dailyRate: worker.dailyRate,
            daysWorked,
            overtime,
            amount: Math.round(amount),
        };
    });

    const totalAmount = entries.reduce((sum, e) => sum + e.amount, 0);

    const now = new Date().toISOString();
    const newBillData: Omit<WeeklyBill, 'id'> = {
        siteId,
        weekStart,
        weekEnd,
        entries,
        totalAmount,
        status: 'draft',
        createdAt: now,
        submittedBy,
        submittedByName,
    };

    const docRef = await addDoc(collection(db, "weeklyBills"), newBillData);
    return { ...newBillData, id: docRef.id };
}

export async function getWeeklyBills(siteId: string): Promise<WeeklyBill[]> {
    await delay();
    const q = query(
        collection(db, "weeklyBills"),
        where("siteId", "==", siteId),
        orderBy("weekStart", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<WeeklyBill>);
}

export async function getAllBills(): Promise<WeeklyBill[]> {
    await delay();
    const q = query(collection(db, "weeklyBills"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<WeeklyBill>);
}

export async function updateBillStatus(
    billId: string,
    status: BillStatus,
    extras?: { remarks?: string; approvedBy?: string; approvedByName?: string; forwardedToCeo?: boolean }
): Promise<WeeklyBill | null> {
    await delay();
    const docRef = doc(db, "weeklyBills", billId);

    const updateData: any = {
        status,
        approvedAt: new Date().toISOString()
    };

    if (extras?.remarks) updateData.remarks = extras.remarks;
    if (extras?.approvedBy) updateData.approvedBy = extras.approvedBy;
    if (extras?.approvedByName) updateData.approvedByName = extras.approvedByName;
    if (extras?.forwardedToCeo !== undefined) updateData.forwardedToCeo = extras.forwardedToCeo;

    await updateDoc(docRef, updateData);
    const snap = await getDoc(docRef);
    return mapDoc<WeeklyBill>(snap);
}
