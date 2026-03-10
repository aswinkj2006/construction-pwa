import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    query,
    orderBy
} from "firebase/firestore";
import { db } from "./firebase";
import type { PurchaseOrder, POStatus } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const mapDoc = <T>(doc: any): T => ({
    id: doc.id,
    ...doc.data()
} as T);

// ─── Public API ───────────────────────────────────────────────────────────────

export async function getPOs(): Promise<PurchaseOrder[]> {
    const q = query(collection(db, "purchaseOrders"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<PurchaseOrder>);
}

export async function createPO(po: Omit<PurchaseOrder, 'id' | 'status' | 'createdAt'>): Promise<PurchaseOrder> {
    const now = new Date().toISOString();
    const newPOData: Omit<PurchaseOrder, 'id'> = {
        ...po,
        status: 'issued',
        createdAt: now
    };
    const docRef = await addDoc(collection(db, "purchaseOrders"), newPOData);
    return { ...newPOData, id: docRef.id };
}

export async function updatePOStatus(
    id: string,
    status: POStatus,
    extras?: { forwardedToCeo?: boolean }
): Promise<PurchaseOrder | null> {
    const docRef = doc(db, "purchaseOrders", id);
    const updateData: any = { status };
    if (extras?.forwardedToCeo !== undefined) updateData.forwardedToCeo = extras.forwardedToCeo;

    await updateDoc(docRef, updateData);
    const snap = await getDoc(docRef);
    return mapDoc<PurchaseOrder>(snap);
}
