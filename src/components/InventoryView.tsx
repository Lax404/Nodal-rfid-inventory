import { useMemo, useState } from 'react'
import {
  CaretRight,
  DownloadSimple,
  MagnifyingGlass,
  MapPin,
  Package,
  Plus,
  X,
} from '@phosphor-icons/react'
import type { Asset, Category, Zone } from '../types'
import { CATEGORIES, CATEGORY_COLORS, ZONES } from '../types'
import { formatInt, isLowStock, signalBars, timeAgo, toneForRssi } from '../lib/format'

type StatusFilter = 'all' | 'present' | 'missing' | 'low'

interface InventoryViewProps {
  assets: Asset[]
  onOpenAsset: (asset: Asset) => void
  onAdd: () => void
  onExport: () => void
}

const STATUS_TABS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'present', label: 'Present' },
  { id: 'missing', label: 'Missing' },
  { id: 'low', label: 'Low stock' },
]

export default function InventoryView({
  assets,
  onOpenAsset,
  onAdd,
  onExport,
}: InventoryViewProps) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [zone, setZone] = useState<'all' | Zone>('all')
  const [category, setCategory] = useState<'all' | Category>('all')

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase().replaceAll(' ', '')
    return assets.filter((asset) => {
      const haystack = `${asset.name} ${asset.sku} ${asset.epc}`.toLowerCase().replaceAll(' ', '')
      const matchesQuery = !needle || haystack.includes(needle)
      const matchesStatus =
        status === 'all' ||
        (status === 'present' && asset.status === 'present') ||
        (status === 'missing' && asset.status === 'missing') ||
        (status === 'low' && isLowStock(asset))
      const matchesZone = zone === 'all' || asset.zone === zone
      const matchesCategory = category === 'all' || asset.category === category
      return matchesQuery && matchesStatus && matchesZone && matchesCategory
    })
  }, [assets, query, status, zone, category])

  const hasFilters = query !== '' || status !== 'all' || zone !== 'all' || category !== 'all'
  const totalUnits = assets.reduce((sum, asset) => sum + asset.quantity, 0)
  const missingCount = assets.filter((asset) => asset.status === 'missing').length

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
    setZone('all')
    setCategory('all')
  }

  return (
    <div className="view">
      <section className="page-head" data-reveal>
        <div>
          <div className="eyebrow">Tag registry</div>
          <h1 className="page-title">
            Inventory <span className="head-accent">registry</span>
          </h1>
          <p className="page-sub">
            {assets.length} tagged assets · {formatInt(totalUnits)} units on hand ·{' '}
            <span style={{ color: missingCount ? 'var(--rose)' : 'var(--volt)' }}>
              {missingCount} unaccounted
            </span>
            . Open any row to edit stock, re-zone or ping its tag.
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={onExport}>
            <DownloadSimple size={15} weight="light" />
            Export CSV
          </button>
          <button type="button" className="btn btn-primary btn-split" onClick={onAdd}>
            <span>Add asset</span>
            <span className="btn-orb">
              <Plus size={15} weight="light" />
            </span>
          </button>
        </div>
      </section>

      <section className="panel table-panel" data-reveal>
        <div className="toolbar">
          <label className="search-field">
            <MagnifyingGlass size={15} weight="light" />
            <input
              type="search"
              value={query}
              placeholder="Search name, SKU or EPC…"
              aria-label="Search assets"
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </label>

          <div className="segmented" role="group" aria-label="Filter by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`seg-btn ${status === tab.id ? 'is-active' : ''}`}
                onClick={() => setStatus(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            className="select"
            value={zone}
            aria-label="Filter by zone"
            onChange={(event) => setZone(event.target.value as 'all' | Zone)}
          >
            <option value="all">All zones</option>
            {ZONES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={category}
            aria-label="Filter by category"
            onChange={(event) => setCategory(event.target.value as 'all' | Category)}
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <span className="result-count">
            {filtered.length} / {assets.length} SHOWN
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <MagnifyingGlass size={22} weight="light" />
            </span>
            <h3>No tags match that sweep</h3>
            <p>
              Try a different name, SKU or EPC — or reset the filters to see the full registry.
            </p>
            {hasFilters && (
              <button type="button" className="btn btn-ghost btn-small" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="asset-table">
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>EPC / TID</th>
                  <th>Category</th>
                  <th>Zone</th>
                  <th>On hand</th>
                  <th>Status</th>
                  <th>Last seen</th>
                  <th>Signal</th>
                  <th aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((asset) => {
                  const low = isLowStock(asset)
                  const active = asset.status === 'present' ? signalBars(asset.rssi) : 0
                  const tone = toneForRssi(asset.rssi)
                  const percent = Math.min(
                    100,
                    (asset.quantity / Math.max(asset.minQty * 2, 1)) * 100,
                  )
                  return (
                    <tr
                      key={asset.id}
                      onClick={() => onOpenAsset(asset)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          onOpenAsset(asset)
                        }
                      }}
                      tabIndex={0}
                    >
                      <td>
                        <div className="asset-cell">
                          <span
                            className="asset-icon"
                            style={{
                              color: CATEGORY_COLORS[asset.category],
                              background: `${CATEGORY_COLORS[asset.category]}14`,
                              borderColor: `${CATEGORY_COLORS[asset.category]}2e`,
                            }}
                          >
                            <Package size={17} weight="light" />
                          </span>
                          <div>
                            <div className="asset-name">{asset.name}</div>
                            <div className="asset-sku">{asset.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="epc-code">{asset.epc}</span>
                      </td>
                      <td>
                        <span className="cat-pill">
                          <i style={{ background: CATEGORY_COLORS[asset.category] }} />
                          {asset.category}
                        </span>
                      </td>
                      <td>
                        <span className="zone-cell">
                          <MapPin size={11} />
                          {asset.zone}
                        </span>
                      </td>
                      <td>
                        <div className="qty-cell">
                          <span className={`qty-main ${low ? 'is-low' : ''}`}>
                            {asset.quantity}
                          </span>
                          <div className="qty-mini">
                            <span className="qty-mini-track">
                              <span
                                className={low ? 'is-low' : ''}
                                style={{ width: `${percent}%` }}
                              />
                            </span>
                            <em>min {asset.minQty}</em>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            asset.status === 'missing'
                              ? 'status-missing'
                              : low
                                ? 'status-low'
                                : 'status-present'
                          }`}
                        >
                          {asset.status === 'missing'
                            ? 'Missing'
                            : low
                              ? 'Low stock'
                              : 'Present'}
                        </span>
                      </td>
                      <td>
                        <span className="last-seen">{timeAgo(asset.lastSeen)}</span>
                      </td>
                      <td>
                        <span className="sig-bars" title={`${asset.rssi} dBm`}>
                          {[1, 2, 3, 4].map((level) => (
                            <span
                              key={level}
                              className={`sig-bar ${level <= active ? `on sig-${tone}` : ''}`}
                            />
                          ))}
                        </span>
                      </td>
                      <td>
                        <span className="row-caret">
                          <CaretRight size={15} weight="light" />
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
