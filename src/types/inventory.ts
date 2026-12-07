export type ExpiryStatus = "OK" | "EXPIRING_SOON" | "EXPIRED";
export type CabinetRotation = 0 | 90 | 180 | 270;

// ── Tree nodes (from GET /inventory/tree) ─────────────────────────────────────

export interface InventoryBinNode {
  uuid: string;
  name: string;
  code: string;
  status: string;
  /** Batches in stock in this bin. */
  itemCount: number;
  expiringCount: number;
  expiredCount: number;
}

export interface InventoryShelfNode {
  uuid: string;
  name: string;
  code: string;
  level: number | null;
  status: string;
  bins: InventoryBinNode[];
}

export interface InventoryCabinetNode {
  uuid: string;
  name: string;
  code: string;
  status: string;
  posX: number | null;
  posY: number | null;
  width: number | null;
  height: number | null;
  rotation: CabinetRotation | null;
  shelves: InventoryShelfNode[];
}

// ── Bin items (from GET /inventory/bins/:uuid/items) ──────────────────────────

export interface InventoryBinItemMedicine {
  uuid: string;
  name: string;
  unit: string;
}

export interface InventoryBinItemDistributor {
  uuid: string;
  name: string;
}

/** One batch of a medicine in one place (a batch received twice is merged). */
export interface InventoryBinItem {
  uuid: string;
  /** Every stock detail of this batch; moving the batch moves them all. */
  stockDetailUuids: string[];
  batchNumber: string;
  barcode: string;
  expiryDate: string;
  expiryStatus: ExpiryStatus;
  remainingPieces: number;
  quantityPerBox: number;
  medicine: InventoryBinItemMedicine;
  distributors: InventoryBinItemDistributor[];
}

// ── Locate (from GET /inventory/locate) ───────────────────────────────────────

export interface InventoryLocationRef {
  uuid: string;
  name: string;
  code: string;
}

export interface InventoryMedicineLocation {
  cabinet: InventoryLocationRef;
  shelf: InventoryLocationRef;
  bin: InventoryLocationRef;
  pieces: number;
  nearestExpiry: string;
  expiryStatus: ExpiryStatus;
}

export interface InventoryLocateResult {
  medicine: InventoryBinItemMedicine;
  totalPieces: number;
  /** Stock with no bin yet. */
  unplacedPieces: number;
  locations: InventoryMedicineLocation[];
}

// ── Canvas local state ────────────────────────────────────────────────────────

export interface CanvasPosition {
  posX: number;
  posY: number;
  width: number;
  height: number;
  rotation: CabinetRotation;
}

// ── API payloads ──────────────────────────────────────────────────────────────

export interface UpdateCabinetPositionPayload {
  posX: number;
  posY: number;
  width?: number;
  height?: number;
  rotation?: CabinetRotation;
}

export interface RelocateStockPayload {
  stockDetailUuids: string[];
  /** null takes the batches off any bin. */
  binUuid: string | null;
}
