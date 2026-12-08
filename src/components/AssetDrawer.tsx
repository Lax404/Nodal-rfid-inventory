import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowsClockwise,
  Check,
  Copy,
  Crosshair,
  FloppyDisk,
  Package,
  Printer,
  Tag,
  Trash,
  WifiSlash,
  X,
} from '@phosphor-icons/react'
import type { Asset, Category, Zone } from '../types'
import { CATEGORIES, CATEGORY_COLORS, ZONES } from '../types'
import { signalBars, timeAgo } from '../lib/format'
import TagLabel from './TagLabel'

interface AssetDrawerProps {
  asset: Asset | null
  onClose: () => void
  onSave: (id: string, patch: Partial<Asset>) => void
  onLocate: (id: string) => void
  onDelete: (id: string) => void
}

function healthLabel(rssi: number): string {
  const bars = signalBars(rssi)
  if (bars >= 4) return 'Excellent'
  if (bars === 3) return 'Good'
  if (bars === 2) return 'Fair'
  return 'Weak'
}

export default function AssetDrawer({
  asset,
  onClose,
  onSave,
  onLocate,
  onDelete,
}: AssetDrawerProps) {
  const [cached, setCached] = useState<Asset | null>(asset)
  const [quantity, setQuantity] = useState('0')
  const [minQty, setMinQty] = useState('0')
  const [zone, setZone] = useState<Zone>('Warehouse A')
  const [category, setCategory] = useState<Category>('Electronics')
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [tagState, setTagState] = useState<'locked' | 'encoding' | 'verified'>('locked')
  const open = Boolean(asset)

  useEffect(() => {
    if (asset) setCached(asset)
  }, [asset])

  useEffect(() => {
    if (!cached) return
    setQuantity(String(cached.quantity))
    setMinQty(String(cached.minQty))
    setZone(cached.zone)
    setCategory(cached.category)
    setConfirmDelete(false)
    setCopied(false)
    setSaved(false)
    setTagState('locked')
  }, [cached?.id, open])

  useEffect(() => {
    if (tagState !== 'encoding') return
    const timer = window.setTimeout(() => setTagState('verified'), 1200)
    return () => window.clearTimeout(timer)
  }, [tagState])

  useEffect(() => {
    if (!asset) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [asset, onClose])

  useEffect(() => {
    if (!saved) return
    const timer = window.setTimeout(() => setSaved(false), 1800)
    return () => window.clearTimeout(timer)
  }, [saved])

  if (!cached) {
    return (
      <>
        <div className="backdrop" aria-hidden="true" />
        <aside className="drawer" aria-hidden="true" />
      </>
    )
  }

  const low = cached.status === 'present' && cached.quantity <= cached.minQty
  const badgeClass =
    cached.status === 'missing' ? 'status-missing' : low ? 'status-low' : 'status-present'
  const badgeLabel = cached.status === 'missing' ? 'Missing' : low ? 'Low stock' : 'Present'
  const color = CATEGORY_COLORS[cached.category]

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    onSave(cached.id, {
      quantity: Math.max(0, Math.floor(Number(quantity) || 0)),
      minQty: Math.max(0, Math.floor(Number(minQty) || 0)),
      zone,
      category,
    })
    setSaved(true)
  }

  const printLabel = () => {
    const clear = () => document.body.classList.remove('is-printing-label')
    document.body.classList.add('is-printing-label')
    window.addEventListener('afterprint', clear, { once: true })
    window.print()
    window.setTimeout(clear, 3000)
  }

  const copyEpc = async () => {
    try {
      await navigator.clipboard.writeText(cached.epc)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard can be blocked by the browser; the EPC stays selectable.
    }
  }

  return (
    <>
      <div
        className={`backdrop ${open ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`drawer ${open ? 'is-open' : ''}`}
        role="dialog"
        aria-modal={open ? true : undefined}
        aria-hidden={!open}
        aria-label={`${cached.name} details`}
      >
        <div className="drawer-head">
          <span className={`status-badge ${badgeClass}`}>{badgeLabel}</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close details">
            <X size={16} weight="light" />
          </button>
        </div>

        <div className="drawer-body">
          <div className="drawer-kicker">Asset record · {cached.id}</div>

          <div className="drawer-title-row">
            <span
              className="drawer-avatar"
              style={{ color, background: `${color}12`, borderColor: `${color}30` }}
            >
              <Package size={23} weight="light" />
            </span>
            <div>
              <h2>{cached.name}</h2>
              <p>
                {cached.sku} · {cached.category}
              </p>
            </div>
          </div>

          <div className="epc-box">
            <div className="epc-box-label">
              <Tag size={11} weight="light" />
              EPC / TID
            </div>
            <div className="epc-box-row">
              <code>{cached.epc}</code>
              <button
                type="button"
                className="epc-copy"
                onClick={copyEpc}
                aria-label="Copy EPC"
                title="Copy EPC"
              >
                {copied ? (
                  <Check size={14} weight="light" />
                ) : (
                  <Copy size={14} weight="light" />
                )}
              </button>
            </div>
          </div>

          <div className="details">
            <div className="detail">
              <span className="detail-label">Zone</span>
              <span className="detail-value">{cached.zone}</span>
            </div>
            <div className="detail">
              <span className="detail-label">Signal</span>
              <span className="detail-value is-mono">
                {cached.status === 'missing' ? '—' : `${cached.rssi} dBm`}
              </span>
            </div>
            <div className="detail">
              <span className="detail-label">Last seen</span>
              <span className="detail-value is-mono">{timeAgo(cached.lastSeen)}</span>
            </div>
            <div className="detail">
              <span className="detail-label">Tag health</span>
              <span
                className="detail-value"
                style={{ color: cached.status === 'missing' ? 'var(--rose)' : 'var(--volt)' }}
              >
                {cached.status === 'missing' ? 'Lost contact' : healthLabel(cached.rssi)}
              </span>
            </div>
          </div>

          <div className="tag-studio">
            <div className="drawer-section-label">
              Tag studio
              <span className={`tag-status ${tagState}`}>
                {tagState === 'encoding'
                  ? 'Encoding…'
                  : tagState === 'verified'
                    ? 'Verified · TID locked'
                    : 'TID locked'}
              </span>
            </div>
            <TagLabel asset={cached} />
            <div className="tag-studio-actions">
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => setTagState('encoding')}
                disabled={tagState === 'encoding'}
              >
                <ArrowsClockwise
                  size={13}
                  weight="light"
                  className={tagState === 'encoding' ? 'is-spinning' : ''}
                />
                {tagState === 'encoding' ? 'Encoding tag' : 'Re-encode tag'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={printLabel}
              >
                <Printer size={13} weight="light" />
                Print label
              </button>
            </div>
          </div>

          <div className="drawer-section-label">
            Edit record
            {saved && (
              <span className="saved-flag">
                <Check size={12} weight="light" /> Saved
              </span>
            )}
          </div>

          <form onSubmit={handleSave} style={{ display: 'grid', gap: 12 }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="asset-qty">Quantity on hand</label>
                <input
                  id="asset-qty"
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="asset-min">Min level</label>
                <input
                  id="asset-min"
                  type="number"
                  min={0}
                  value={minQty}
                  onChange={(event) => setMinQty(event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="asset-zone">Zone</label>
                <select
                  id="asset-zone"
                  value={zone}
                  onChange={(event) => setZone(event.target.value as Zone)}
                >
                  {ZONES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="asset-category">Category</label>
                <select
                  id="asset-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value as Category)}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-block">
              <FloppyDisk size={15} weight="light" />
              Save changes
            </button>
          </form>

          <div className="drawer-actions">
            {cached.status === 'missing' ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onLocate(cached.id)}
              >
                <Crosshair size={15} weight="light" />
                Ping tag
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onSave(cached.id, { status: 'missing' })}
              >
                <WifiSlash size={15} weight="light" />
                Mark missing
              </button>
            )}
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (confirmDelete) {
                  onDelete(cached.id)
                  setConfirmDelete(false)
                  return
                }
                setConfirmDelete(true)
              }}
            >
              <Trash size={15} weight="light" />
              {confirmDelete ? 'Confirm delete' : 'Delete'}
            </button>
          </div>

          {confirmDelete && (
            <div className="confirm-row">
              This removes the tag and its history from this workspace.
              <button
                type="button"
                className="btn btn-ghost btn-small"
                style={{ marginLeft: 'auto' }}
                onClick={() => setConfirmDelete(false)}
              >
                Keep
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="print-sheet" aria-hidden="true">
        <TagLabel asset={cached} />
      </div>
    </>
  )
}
