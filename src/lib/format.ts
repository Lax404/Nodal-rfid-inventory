import type { Asset } from '../types'

export function formatInt(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value)
}

export function formatClock(date: Date): string {
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })
}

export function timeAgo(timestamp: number): string {
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (seconds < 5) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function signalBars(rssi: number): number {
  if (rssi >= -50) return 4
  if (rssi >= -62) return 3
  if (rssi >= -72) return 2
  return 1
}

export function toneForRssi(rssi: number): 'volt' | 'cyan' | 'amber' | 'rose' {
  if (rssi >= -50) return 'volt'
  if (rssi >= -62) return 'cyan'
  if (rssi >= -72) return 'amber'
  return 'rose'
}

export function shortEpc(epc: string): string {
  return epc.replaceAll(' ', '').slice(-8)
}

export function isLowStock(asset: Asset): boolean {
  return asset.status === 'present' && asset.quantity <= asset.minQty
}

export function downloadAssetsCsv(assets: Asset[]): void {
  const header = [
    'EPC',
    'Name',
    'SKU',
    'Category',
    'Zone',
    'Quantity',
    'Min Quantity',
    'Status',
    'RSSI',
    'Last Seen',
  ]
  const rows = assets.map((asset) => [
    asset.epc,
    asset.name,
    asset.sku,
    asset.category,
    asset.zone,
    String(asset.quantity),
    String(asset.minQty),
    asset.status,
    String(asset.rssi),
    new Date(asset.lastSeen).toISOString(),
  ])
  const escape = (value: string) => `"${value.replaceAll('"', '""')}"`
  const csv = [header, ...rows]
    .map((row) => row.map(escape).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `nodal-inventory-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function randomEpc(): string {
  const hex = (length: number) =>
    Array.from({ length }, () =>
      Math.floor(Math.random() * 16).toString(16).toUpperCase(),
    ).join('')
  return `E280 1160 6000 0209 ${hex(4)} ${hex(4)}`
}
