export type Category =
  | 'Electronics'
  | 'Tooling'
  | 'Medical'
  | 'Lab'
  | 'Office'
  | 'Packaging'

export type Zone =
  | 'Warehouse A'
  | 'Dock 1'
  | 'Cold Storage'
  | 'Lab 2'
  | 'Server Room'
  | 'Office'

export type AssetStatus = 'present' | 'missing'

export interface Asset {
  id: string
  epc: string
  name: string
  sku: string
  category: Category
  zone: Zone
  quantity: number
  minQty: number
  status: AssetStatus
  rssi: number
  lastSeen: number
  createdAt: number
}

export type EventKind = 'read' | 'lost' | 'found' | 'system'

export interface ScanEvent {
  id: string
  kind: EventKind
  assetId: string
  epc: string
  name: string
  zone: Zone
  rssi: number
  at: number
  message?: string
}

export interface Reader {
  id: string
  name: string
  zone: Zone
  online: boolean
  power: number
  latency: number
  serial: string
}

export interface InventoryState {
  assets: Asset[]
  events: ScanEvent[]
  readers: Reader[]
  readsToday: number
  baselineReads: number
  history: number[]
  scanning: boolean
  scanRate: number
  lastTickAt: number
  sessionReads: number
}

export const CATEGORIES: Category[] = [
  'Electronics',
  'Tooling',
  'Medical',
  'Lab',
  'Office',
  'Packaging',
]

export const ZONES: Zone[] = [
  'Warehouse A',
  'Dock 1',
  'Cold Storage',
  'Lab 2',
  'Server Room',
  'Office',
]

export const CATEGORY_COLORS: Record<Category, string> = {
  Electronics: '#5f7058',
  Tooling: '#c25e3a',
  Medical: '#8a99a8',
  Lab: '#a8896a',
  Office: '#b99655',
  Packaging: '#7b6a5a',
}
