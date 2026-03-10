// ─── Auth & Users ──────────────────────────────────────────────────────────────
export type UserRole = 'ADMIN' | 'ENGINEER' | 'OVERSEER' | 'INVENTORY' | 'FINANCE' | 'CEO';

export interface User {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    avatar?: string;
    siteId?: string; // for site engineers
}

export interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    login: (user: User) => void;
    logout: () => void;
}

// ─── Sites / Projects ──────────────────────────────────────────────────────────
export type SiteStatus = 'active' | 'completed' | 'on-hold' | 'planning';

export interface Site {
    id: string;
    name: string;
    location: string;
    budget: number;
    startDate: string; // ISO date string
    endDate?: string;
    status: SiteStatus;
    description?: string;
    clientName?: string;
    createdAt: string;
    updatedAt: string;
}

// ─── Labor / Workers ──────────────────────────────────────────────────────────
export interface WorkerType {
    id: string;
    siteId: string;
    name: string; // e.g. "Mason", "Helper", "Carpenter"
}

export interface WorkerEntry {
    workerTypeId: string;
    workerTypeName: string;
    count: number;
}

// ─── Construction Stages ──────────────────────────────────────────────────────
export type StageStatus = 'pending' | 'in-progress' | 'completed';

export interface ProjectStage {
    id: string;
    siteId: string;
    name: string;
    weight: number;           // percentage weight (all stages sum to 100)
    order: number;            // sequential position (1-based)
    status: StageStatus;
    completedAt?: string;     // ISO date string
    completedInDPRId?: string;
}

// ─── Daily Progress Report ────────────────────────────────────────────────────
export type DPRStatus = 'draft' | 'submitted' | 'approved';

export interface DailyProgressReport {
    id: string;
    siteId: string;
    date: string; // ISO date string
    workCompleted: string;
    workPlanned: string;
    completionPercentage: number; // 0-100
    labourEntries: WorkerEntry[];
    photoUrls: string[]; // base64 data URIs for MVP
    status: DPRStatus;
    submittedBy: string; // user id
    submittedByName: string;
    reviewedBy?: string;
    reviewedByName?: string;
    reviewedAt?: string;
    remarks?: string;
    createdAt: string;
    updatedAt: string;
}
// ─── Labor Management ─────────────────────────────────────────────────────────
export type LaborStatus = 'active' | 'inactive';

export interface LaborRecord {
    id: string;
    siteId: string;
    name: string;
    role: string;           // e.g. "Mason", "Helper", "Carpenter"
    dailyRate: number;      // in ₹
    status: LaborStatus;
    phone?: string;
    joinedAt: string;       // ISO date string
}

export interface DailyAttendance {
    id: string;
    siteId: string;
    laborId: string;
    date: string;           // ISO date string
    present: boolean;
    overtime: number;       // extra hours (0 by default)
}

export type BillStatus = 'draft' | 'submitted' | 'approved' | 'forwarded' | 'rejected' | 'paid';

export interface WeeklyBillEntry {
    laborId: string;
    laborName: string;
    role: string;
    dailyRate: number;
    daysWorked: number;
    overtime: number;       // total overtime hours for the week
    amount: number;         // daysWorked * dailyRate + overtime * (dailyRate / 8)
}

export interface WeeklyBill {
    id: string;
    siteId: string;
    weekStart: string;      // ISO date (Monday)
    weekEnd: string;        // ISO date (Sunday)
    entries: WeeklyBillEntry[];
    totalAmount: number;
    status: BillStatus;
    createdAt: string;
    submittedBy?: string;
    submittedByName?: string;
    approvedBy?: string;
    approvedByName?: string;
    approvedAt?: string;
    remarks?: string;
    forwardedToCeo?: boolean;
}

// ─── Material & Machinery Requests ────────────────────────────────────────────
export type RequestType = 'material' | 'machinery';
export type RequestStatus = 'pending' | 'approved' | 'rejected';
export type RequestUrgency = 'low' | 'medium' | 'high';

export interface MaterialRequest {
    id: string;
    siteId: string;
    type: RequestType;
    itemName: string;
    quantity: number;
    unit: string;           // e.g. bags, tons, pieces
    urgency: RequestUrgency;
    notes?: string;
    status: RequestStatus;
    requestedBy: string;    // user id
    requestedByName: string;
    approvedBy?: string;
    approvedByName?: string;
    approvedAt?: string;
    remarks?: string;       // admin remarks on approval/rejection
    createdAt: string;
}

// ─── Procurement & Inventory ──────────────────────────────────────────────────
export type POStatus = 'draft' | 'issued' | 'forwarded' | 'delivered' | 'paid';

export interface PurchaseOrder {
    id: string;
    siteId: string;
    requestId: string;      // The approved request this PO fulfills
    vendorName: string;
    itemName: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    totalAmount: number;    // qty * unitPrice
    expectedDelivery: string; // ISO date
    status: POStatus;
    createdBy: string;
    createdByName: string;
    createdAt: string;
    forwardedToCeo?: boolean;
}
