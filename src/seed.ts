import type { Asset, InventoryState, Reader, ScanEvent } from './types'

const minute = 60_000
const now = Date.now()

interface Seed {
  epc: string
  name: string
  sku: string
  category: Asset['category']
  zone: Asset['zone']
  qty: number
  min: number
  missing?: boolean
  seenMinsAgo: number
  rssi: number
}

const SEEDS: Seed[] = [
  { epc: 'E280 1160 6000 0209 8E4A 1B3C', name: 'Zebra TC52 Scanner', sku: 'ELC-TC52-01', category: 'Electronics', zone: 'Warehouse A', qty: 14, min: 5, seenMinsAgo: 0.2, rssi: -42 },
  { epc: 'E280 1160 6000 0209 8E4A 2F71', name: 'Handheld RFID Reader R7', sku: 'ELC-RDR-R7', category: 'Electronics', zone: 'Dock 1', qty: 6, min: 3, seenMinsAgo: 0.4, rssi: -51 },
  { epc: 'E280 1160 6000 0209 8E4A 4C09', name: 'Server Blade GB-128', sku: 'ELC-GB128', category: 'Electronics', zone: 'Server Room', qty: 4, min: 2, seenMinsAgo: 1.1, rssi: -58 },
  { epc: 'E280 1160 6000 0209 8E4A 5D32', name: 'Dell Latitude 7440', sku: 'ELC-LAT-7440', category: 'Electronics', zone: 'Office', qty: 22, min: 8, seenMinsAgo: 2.4, rssi: -63 },
  { epc: 'E280 1160 6000 0209 8E4A 6E84', name: 'Barcode Printer ZT411', sku: 'ELC-ZT411', category: 'Electronics', zone: 'Dock 1', qty: 3, min: 2, seenMinsAgo: 3.1, rssi: -55 },
  { epc: 'E280 1160 6000 0209 8E4A 7A15', name: 'Dock Door Controller', sku: 'ELC-DDC-02', category: 'Electronics', zone: 'Dock 1', qty: 2, min: 1, seenMinsAgo: 5.2, rssi: -67 },
  { epc: 'E280 1160 6000 0209 8E4A 8B47', name: 'Ethernet Cable Cat6 10m', sku: 'ELC-CAT6-10', category: 'Electronics', zone: 'Server Room', qty: 35, min: 20, seenMinsAgo: 6.4, rssi: -71 },

  { epc: 'E280 1160 6000 0209 8E4A 9C60', name: 'Pallet Jack PZ-22', sku: 'TL-PJ-22', category: 'Tooling', zone: 'Warehouse A', qty: 3, min: 2, seenMinsAgo: 0.6, rssi: -48 },
  { epc: 'E280 1160 6000 0209 8E4A AD93', name: 'Torque Wrench 1/2"', sku: 'TL-TW-12', category: 'Tooling', zone: 'Warehouse A', qty: 9, min: 4, missing: true, seenMinsAgo: 74, rssi: -82 },
  { epc: 'E280 1160 6000 0209 8E4A BE25', name: 'Hi-Vis Safety Vest', sku: 'TL-VEST-HV', category: 'Tooling', zone: 'Dock 1', qty: 26, min: 10, seenMinsAgo: 4.2, rssi: -57 },
  { epc: 'E280 1160 6000 0209 8E4A CF78', name: 'Hydraulic Floor Press', sku: 'TL-HFP-9', category: 'Tooling', zone: 'Dock 1', qty: 1, min: 1, seenMinsAgo: 7.8, rssi: -69 },

  { epc: 'E280 1160 6000 0209 8E4A D0B1', name: 'Surgical Tray Set', sku: 'MED-TRAY-S', category: 'Medical', zone: 'Lab 2', qty: 7, min: 10, seenMinsAgo: 1.8, rssi: -61 },
  { epc: 'E280 1160 6000 0209 8E4A E2C4', name: 'Nitrile Gloves (M) Box', sku: 'MED-GLV-M', category: 'Medical', zone: 'Dock 1', qty: 64, min: 30, seenMinsAgo: 2.9, rssi: -54 },
  { epc: 'E280 1160 6000 0209 8E4A F3D7', name: 'Sterile Drape Pack', sku: 'MED-DRAPE-4', category: 'Medical', zone: 'Lab 2', qty: 18, min: 8, seenMinsAgo: 8.6, rssi: -72 },

  { epc: 'E280 1160 6000 0209 8E4B 04E9', name: 'Cold Chain Sensor T-9', sku: 'LAB-T9-SENS', category: 'Lab', zone: 'Cold Storage', qty: 12, min: 6, seenMinsAgo: 0.9, rssi: -45 },
  { epc: 'E280 1160 6000 0209 8E4B 15FA', name: 'Reagent Kit A-44', sku: 'LAB-A44-KIT', category: 'Lab', zone: 'Cold Storage', qty: 5, min: 8, missing: true, seenMinsAgo: 52, rssi: -85 },
  { epc: 'E280 1160 6000 0209 8E4B 260B', name: 'Calibration Weights Kit', sku: 'LAB-CAL-WT', category: 'Lab', zone: 'Lab 2', qty: 2, min: 1, seenMinsAgo: 12.3, rssi: -74 },
  { epc: 'E280 1160 6000 0209 8E4B 371C', name: 'Sample Rack 96-Well', sku: 'LAB-RACK-96', category: 'Lab', zone: 'Lab 2', qty: 21, min: 8, seenMinsAgo: 3.7, rssi: -64 },

  { epc: 'E280 1160 6000 0209 8E4B 482D', name: 'A4 Thermal Paper', sku: 'OFF-A4-THM', category: 'Office', zone: 'Office', qty: 18, min: 25, seenMinsAgo: 5.5, rssi: -59 },
  { epc: 'E280 1160 6000 0209 8E4B 593E', name: 'Label Cartridge QL-800', sku: 'OFF-QL800', category: 'Office', zone: 'Office', qty: 11, min: 4, seenMinsAgo: 9.1, rssi: -70 },

  { epc: 'E280 1160 6000 0209 8E4B 6A4F', name: 'RFID Label Roll 4×6', sku: 'PKG-RFID-46', category: 'Packaging', zone: 'Warehouse A', qty: 28, min: 40, seenMinsAgo: 1.3, rssi: -52 },
  { epc: 'E280 1160 6000 0209 8E4B 7B60', name: 'Shipping Carton 60×40', sku: 'PKG-CTN-6040', category: 'Packaging', zone: 'Warehouse A', qty: 120, min: 60, seenMinsAgo: 2.2, rssi: -49 },
  { epc: 'E280 1160 6000 0209 8E4B 8C71', name: 'Shrink Wrap Roll', sku: 'PKG-SHRINK', category: 'Packaging', zone: 'Dock 1', qty: 9, min: 12, seenMinsAgo: 6.8, rssi: -66 },
  { epc: 'E280 1160 6000 0209 8E4B 9D82', name: 'Void Fill Paper Pack', sku: 'PKG-VOID-01', category: 'Packaging', zone: 'Dock 1', qty: 44, min: 15, seenMinsAgo: 11.4, rssi: -73 },
]

function hashString(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function makeAssetId(epc: string): string {
  return `AST-${hashString(epc).toString(16).toUpperCase().padStart(8, '0')}`
}

export const READERS: Reader[] = [
  { id: 'RDR-01', name: 'North Gate', zone: 'Warehouse A', online: true, power: 82, latency: 12, serial: 'FX9600-8A21' },
  { id: 'RDR-02', name: 'Dock Array', zone: 'Dock 1', online: true, power: 76, latency: 9, serial: 'FX9600-8A22' },
  { id: 'RDR-03', name: 'Cold Vault', zone: 'Cold Storage', online: true, power: 68, latency: 21, serial: 'FX9600-8A23' },
  { id: 'RDR-04', name: 'Lab Bench', zone: 'Lab 2', online: false, power: 60, latency: 17, serial: 'FX9600-8A24' },
  { id: 'RDR-05', name: 'Server Aisle', zone: 'Server Room', online: true, power: 71, latency: 14, serial: 'FX9600-8A25' },
  { id: 'RDR-06', name: 'Front Office', zone: 'Office', online: true, power: 55, latency: 18, serial: 'FX9600-8A26' },
]

const HISTORY = [412, 368, 340, 312, 298, 356, 512, 690, 842, 910, 968, 1024, 1102, 1068, 990, 1074, 1188, 1240, 1164, 1030, 880, 746, 612, 508]

const BASELINE_READS = 11_842
const READS_TODAY = 12_486

export function assetsFromSeeds(clock = now): Asset[] {
  return SEEDS.map((seed) => ({
    id: makeAssetId(seed.epc),
    epc: seed.epc,
    name: seed.name,
    sku: seed.sku,
    category: seed.category,
    zone: seed.zone,
    quantity: seed.qty,
    minQty: seed.min,
    status: seed.missing ? 'missing' : 'present',
    rssi: seed.rssi,
    lastSeen: clock - seed.seenMinsAgo * minute,
    createdAt: clock - 30 * 24 * 60 * minute,
  }))
}

export function initialEvents(assets: Asset[], clock = now): ScanEvent[] {
  const missing = assets.filter((asset) => asset.status === 'missing').slice(0, 2)
  const missingEvents: ScanEvent[] = missing.map((asset, index) => ({
    id: `evt-seed-lost-${index}`,
    kind: 'lost',
    assetId: asset.id,
    epc: asset.epc,
    name: asset.name,
    zone: asset.zone,
    rssi: asset.rssi,
    at: clock - (38 + index * 9) * minute,
    message: 'No heartbeat for 38 min · last known zone',
  }))

  const reads = assets
    .filter((asset) => asset.status === 'present')
    .slice(0, 7)
    .map((asset, index) => ({
      id: `evt-seed-read-${index}`,
      kind: 'read' as const,
      assetId: asset.id,
      epc: asset.epc,
      name: asset.name,
      zone: asset.zone,
      rssi: asset.rssi,
      at: clock - (0.4 + index * 0.7) * minute,
    }))

  return [...reads, ...missingEvents].sort((a, b) => b.at - a.at)
}

export function createInitialState(): InventoryState {
  const clock = Date.now()
  const assets = assetsFromSeeds(clock)
  return {
    assets,
    events: initialEvents(assets, clock),
    readers: READERS.map((reader) => ({ ...reader })),
    readsToday: READS_TODAY,
    baselineReads: BASELINE_READS,
    history: [...HISTORY],
    scanning: true,
    scanRate: 1100,
    lastTickAt: clock,
    sessionReads: 0,
  }
}
