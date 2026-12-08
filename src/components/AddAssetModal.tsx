import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowsClockwise, Barcode, Plus, X } from '@phosphor-icons/react'
import type { Asset, Category, Zone } from '../types'
import { CATEGORIES, ZONES } from '../types'
import { makeAssetId } from '../seed'
import { randomEpc } from '../lib/format'

interface AddAssetModalProps {
  open: boolean
  onClose: () => void
  onCreate: (asset: Asset) => void
}

export default function AddAssetModal({ open, onClose, onCreate }: AddAssetModalProps) {
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [category, setCategory] = useState<Category>('Electronics')
  const [zone, setZone] = useState<Zone>('Warehouse A')
  const [quantity, setQuantity] = useState('10')
  const [minQty, setMinQty] = useState('4')
  const [epc, setEpc] = useState(randomEpc)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setName('')
    setSku('')
    setCategory('Electronics')
    setZone('Warehouse A')
    setQuantity('10')
    setMinQty('4')
    setEpc(randomEpc())
    setError('')
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('Give the asset a name before commissioning it.')
      return
    }
    const clock = Date.now()
    const id = makeAssetId(epc)
    onCreate({
      id,
      epc,
      name: name.trim(),
      sku: sku.trim() || `GEN-${id.slice(-4)}`,
      category,
      zone,
      quantity: Math.max(0, Math.floor(Number(quantity) || 0)),
      minQty: Math.max(0, Math.floor(Number(minQty) || 0)),
      status: 'present',
      rssi: -52,
      lastSeen: clock,
      createdAt: clock,
    })
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label="Add asset">
        <div className="modal-head">
          <div>
            <span className="panel-eyebrow">Commission tag</span>
            <h2>Add an asset</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} weight="light" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="modal-epc">
              <Barcode size={16} weight="light" />
              <code>{epc}</code>
              <button
                type="button"
                className="icon-btn"
                style={{ marginLeft: 'auto', width: 26, height: 26 }}
                onClick={() => setEpc(randomEpc())}
                aria-label="Generate a new EPC"
                title="Generate a new EPC"
              >
                <ArrowsClockwise size={13} weight="light" />
              </button>
            </div>

            <div className="form-grid">
              <div className="field form-span">
                <label htmlFor="new-name">Asset name</label>
                <input
                  id="new-name"
                  value={name}
                  placeholder="e.g. Thermal Transfer Labels"
                  aria-invalid={Boolean(error)}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (error) setError('')
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="new-sku">SKU</label>
                <input
                  id="new-sku"
                  value={sku}
                  placeholder="auto-generated"
                  onChange={(event) => setSku(event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="new-category">Category</label>
                <select
                  id="new-category"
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
              <div className="field">
                <label htmlFor="new-zone">Zone</label>
                <select
                  id="new-zone"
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
                <label htmlFor="new-qty">Quantity</label>
                <input
                  id="new-qty"
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="new-min">Min level</label>
                <input
                  id="new-min"
                  type="number"
                  min={0}
                  value={minQty}
                  onChange={(event) => setMinQty(event.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="confirm-row" style={{ borderColor: 'rgba(251,113,133,.35)' }}>
                {error}
              </div>
            )}
          </div>

          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-split">
              <span>Commission asset</span>
              <span className="btn-orb">
                <Plus size={15} weight="light" />
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
