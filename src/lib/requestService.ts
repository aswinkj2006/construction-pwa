import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    query,
    where,
    orderBy
} from "firebase/firestore";
import { db } from "./firebase";
import type { MaterialRequest, RequestStatus } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const mapDoc = <T>(doc: any): T => ({
    id: doc.id,
    ...doc.data()
} as T);

// ─── Public API ───────────────────────────────────────────────────────────────

export async function getRequests(): Promise<MaterialRequest[]> {
    const q = query(collection(db, "requests"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<MaterialRequest>);
}

export async function getRequestsBySite(siteId: string): Promise<MaterialRequest[]> {
    const q = query(
        collection(db, "requests"),
        where("siteId", "==", siteId),
        orderBy("createdAt", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<MaterialRequest>);
}

export async function getRequestsByUser(userId: string): Promise<MaterialRequest[]> {
    const q = query(
        collection(db, "requests"),
        where("requestedBy", "==", userId),
        orderBy("createdAt", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<MaterialRequest>);
}

export async function addRequest(
    req: Omit<MaterialRequest, 'id' | 'createdAt' | 'status'>
): Promise<MaterialRequest> {
    const now = new Date().toISOString();
    const newReqData: Omit<MaterialRequest, 'id'> = {
        ...req,
        status: 'pending',
        createdAt: now,
    };
    const docRef = await addDoc(collection(db, "requests"), newReqData);
    return { ...newReqData, id: docRef.id };
}

export async function updateRequestStatus(
    id: string,
    status: RequestStatus,
    approver: { id: string; name: string },
    remarks?: string
): Promise<MaterialRequest | null> {
    const docRef = doc(db, "requests", id);
    const updateData: any = {
        status,
        approvedBy: approver.id,
        approvedByName: approver.name,
        approvedAt: new Date().toISOString()
    };
    if (remarks) updateData.remarks = remarks;

    await updateDoc(docRef, updateData);
    const snap = await getDoc(docRef);
    return mapDoc<MaterialRequest>(snap);
}
