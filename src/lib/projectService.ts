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
    serverTimestamp,
    Timestamp
} from "firebase/firestore";
import { db } from "./firebase";
import type { Site, DailyProgressReport, WorkerType, ProjectStage } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function delay(ms = 100): Promise<void> {
    return new Promise((res) => setTimeout(res, ms));
}

// Helper to convert Firestore dates to ISO strings if needed, or handle Timestamps
const mapDoc = <T>(doc: any): T => ({
    id: doc.id,
    ...doc.data()
} as T);

// ─── Site Service ─────────────────────────────────────────────────────────────

export async function getSites(): Promise<Site[]> {
    await delay();
    const q = query(collection(db, "sites"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<Site>);
}

export async function getSite(id: string): Promise<Site | null> {
    await delay();
    const docRef = doc(db, "sites", id);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) return null;
    return mapDoc<Site>(docSnap);
}

export async function createSite(
    data: Omit<Site, 'id' | 'createdAt' | 'updatedAt'>,
    stageInputs: { name: string; weight: number }[] = []
): Promise<Site> {
    await delay();
    const now = new Date().toISOString();

    // 1. Create the Site
    const docRef = await addDoc(collection(db, "sites"), {
        ...data,
        createdAt: now,
        updatedAt: now,
    });

    const newSiteId = docRef.id;

    // 2. Create the Stages if provided
    if (stageInputs.length > 0) {
        const stagePromises = stageInputs.map((s, i) => {
            return addDoc(collection(db, "stages"), {
                siteId: newSiteId,
                name: s.name,
                weight: s.weight,
                order: i + 1,
                status: i === 0 ? 'in-progress' : 'pending',
                createdAt: now
            });
        });
        await Promise.all(stagePromises);
    }

    return { ...data, id: newSiteId, createdAt: now, updatedAt: now };
}

export async function updateSite(id: string, data: Partial<Omit<Site, 'id' | 'createdAt'>>): Promise<Site | null> {
    await delay();
    const docRef = doc(db, "sites", id);
    const updateData = {
        ...data,
        updatedAt: new Date().toISOString()
    };
    await updateDoc(docRef, updateData);

    const updatedSnap = await getDoc(docRef);
    return mapDoc<Site>(updatedSnap);
}

// ─── Stage Service ───────────────────────────────────────────────────────────

export async function getStages(siteId: string): Promise<ProjectStage[]> {
    await delay();
    const q = query(
        collection(db, "stages"),
        where("siteId", "==", siteId),
        orderBy("order", "asc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<ProjectStage>);
}

export async function advanceStage(
    siteId: string,
    completedStageId: string,
    dprId: string
): Promise<void> {
    await delay();

    // 1. Mark current stage as completed
    const stageRef = doc(db, "stages", completedStageId);
    await updateDoc(stageRef, {
        status: 'completed',
        completedAt: new Date().toISOString().split('T')[0],
        completedInDPRId: dprId
    });

    // 2. Find and advance the next stage
    const stages = await getStages(siteId);
    const currentIdx = stages.findIndex(s => s.id === completedStageId);
    const nextStage = stages[currentIdx + 1];

    if (nextStage) {
        const nextStageRef = doc(db, "stages", nextStage.id);
        await updateDoc(nextStageRef, {
            status: 'in-progress'
        });
    }
}

// ─── Worker Types ─────────────────────────────────────────────────────────────

export async function getWorkerTypes(siteId: string): Promise<WorkerType[]> {
    await delay();
    const q = query(
        collection(db, "workerTypes"),
        where("siteId", "==", siteId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<WorkerType>);
}

export async function addWorkerType(siteId: string, name: string): Promise<WorkerType> {
    await delay();
    const docRef = await addDoc(collection(db, "workerTypes"), {
        siteId,
        name
    });
    return { id: docRef.id, siteId, name };
}

// ─── DPR Service ──────────────────────────────────────────────────────────────

export async function getDPRs(siteId: string): Promise<DailyProgressReport[]> {
    await delay();
    const q = query(
        collection(db, "dprs"),
        where("siteId", "==", siteId),
        orderBy("date", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc<DailyProgressReport>);
}

export async function getDPR(id: string): Promise<DailyProgressReport | null> {
    await delay();
    const docRef = doc(db, "dprs", id);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) return null;
    return mapDoc<DailyProgressReport>(docSnap);
}

export async function createDPR(
    data: Omit<DailyProgressReport, 'id' | 'createdAt' | 'updatedAt'>
): Promise<DailyProgressReport> {
    await delay();
    const now = new Date().toISOString();
    const docRef = await addDoc(collection(db, "dprs"), {
        ...data,
        createdAt: now,
        updatedAt: now
    });
    return { ...data, id: docRef.id, createdAt: now, updatedAt: now };
}

export async function updateDPRStatus(
    id: string,
    status: DailyProgressReport['status'],
    reviewer: { id: string; name: string },
    remarks: string
): Promise<DailyProgressReport | null> {
    await delay();
    const docRef = doc(db, "dprs", id);
    const updateData = {
        status,
        reviewedBy: reviewer.id,
        reviewedByName: reviewer.name,
        reviewedAt: new Date().toISOString(),
        remarks,
        updatedAt: new Date().toISOString()
    };
    await updateDoc(docRef, updateData);

    const updatedSnap = await getDoc(docRef);
    return mapDoc<DailyProgressReport>(updatedSnap);
}
