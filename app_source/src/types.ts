// Core data shapes for the whole app. Every screen reads and writes these.

export type Category = 'general' | 'antibiotic' | 'chronic' | 'restricted' | 'cold-chain';

export interface Pharmacy {
  id: string;
  name: string;
  nameUr: string;
  owner: string;
  village: string;
  villageUr: string;
  /** position on the network map, in km from the map's top-left corner */
  x: number;
  y: number;
  licenseNo: string;
  joined: string; // ISO date
  rating: number; // 1–5 trust rating from completed transfers
  active: boolean;
}

export interface Medicine {
  id: string;
  name: string;
  generic: string;
  strength: string;
  form: string;
  category: Category;
  unitPrice: number; // PKR per unit (strip / bottle)
}

export interface StockItem {
  id: string;
  pharmacyId: string;
  medicineId: string;
  batch: string;
  expiry: string; // ISO date
  qty: number;
  reserved: number; // held for accepted transfers
  reorderLevel: number;
  avgDailySales: number;
}

export type RequestStatus = 'pending' | 'accepted' | 'ready' | 'completed' | 'declined' | 'cancelled';

export interface HistoryEntry {
  status: RequestStatus;
  at: string;
  by: string; // pharmacy id
  note?: string;
}

export interface TransferRequest {
  id: string;
  code: string; // human-friendly e.g. TR-1042
  requesterId: string;
  supplierId: string;
  medicineId: string;
  stockId: string; // supplier batch
  qty: number;
  urgency: 'normal' | 'urgent';
  status: RequestStatus;
  pickupCode: string; // 4 digits, told to the assistant, checked at hand-over
  assistantName: string;
  unitPrice: number;
  createdAt: string;
  updatedAt: string;
  history: HistoryEntry[];
  invoiceNo?: string;
  note?: string;
}

export interface AppNotification {
  id: string;
  pharmacyId: string;
  text: string;
  textUr: string;
  at: string;
  read: boolean;
  page?: Page;
}

export interface AuditEntry {
  id: string;
  at: string;
  pharmacyId: string;
  action: string;
}

export type Page =
  | 'dashboard'
  | 'stock'
  | 'search'
  | 'requests'
  | 'exchange'
  | 'insights'
  | 'impact'
  | 'map'
  | 'invoices'
  | 'members'
  | 'settings';

export interface Settings {
  lang: 'en' | 'ur';
  theme: 'light' | 'dark' | 'system';
  autoLockMinutes: number;
  bigText?: boolean;
  live?: boolean;
  tourDone?: boolean;
}

export interface AppData {
  version: 1;
  pharmacies: Pharmacy[];
  medicines: Medicine[];
  stock: StockItem[];
  requests: TransferRequest[];
  notifications: AppNotification[];
  audit: AuditEntry[];
  settings: Settings;
  seq: number; // running number for request / invoice codes
}
