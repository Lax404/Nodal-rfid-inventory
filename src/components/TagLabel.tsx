import { useMemo } from 'react'
import type { Asset } from '../types'

interface TagLabelProps {
  asset: Asset
}

/**
 * A deterministic, print-ready asset label. The bar pattern is derived from
 * the EPC so each tag keeps a stable visual identity across renders.
 */
function barPattern(epc: string) {
  let hash = 2166136261
  for (let index = 0; index < epc.length; index += 1) {
    hash ^= epc.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }

  const bars: { x: number; width: number }[] = []
  let x = 4
  for (let index = 0; index < 58; index += 1) {
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177)
    const width = 1 + ((hash >>> (index % 17)) % 3)
    bars.push({ x, width })
    x += width + 1 + ((hash >>> 9) % 4)
  }
  return { bars, width: x + 4 }
}

export default function TagLabel({ asset }: TagLabelProps) {
  const barcode = useMemo(() => barPattern(asset.epc), [asset.epc])

  return (
    <div className="tag-label">
      <div className="tag-label-head">
        <span className="tag-label-brand">
          <i aria-hidden="true" />
          Nodal
        </span>
        <span>UHF · GEN2</span>
        <span className="tag-label-chip">TID</span>
      </div>

      <div className="tag-label-main">
        <div>
          <strong>{asset.name}</strong>
          <span>
            {asset.sku} · {asset.zone}
          </span>
        </div>
        <span className="tag-label-live">
          <i />
          LIVE
        </span>
      </div>

      <svg
        className="tag-barcode"
        viewBox={`0 0 ${barcode.width} 30`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {barcode.bars.map((bar, index) => (
          <rect key={index} x={bar.x} y="0" width={bar.width} height="30" />
        ))}
      </svg>

      <div className="tag-label-foot">
        <code>{asset.epc}</code>
        <span>{asset.category.toUpperCase()}</span>
      </div>
    </div>
  )
}
