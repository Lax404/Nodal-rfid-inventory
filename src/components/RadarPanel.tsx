import { useMemo } from 'react'
import type { Asset } from '../types'
import { toneForRssi } from '../lib/format'

interface RadarPanelProps {
  present: Asset[]
  total: number
  scanning: boolean
  onlineReaders: number
  totalReaders: number
  avgRssi: number
  scanRate: number
  onRate: (value: number) => void
}

const TONE_CLASS: Record<string, string> = {
  volt: '',
  cyan: 'blip-cyan',
  amber: 'blip-amber',
  rose: 'blip-rose',
}

function hashEpc(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export default function RadarPanel({
  present,
  total,
  scanning,
  onlineReaders,
  totalReaders,
  avgRssi,
  scanRate,
  onRate,
}: RadarPanelProps) {
  const blips = useMemo(
    () =>
      present.slice(0, 34).map((asset) => {
        const hash = hashEpc(asset.epc)
        const angle = ((hash % 360) * Math.PI) / 180
        const radius = 7 + Math.sqrt(((hash >>> 8) % 1000) / 1000) * 37
        return {
          id: asset.id,
          name: asset.name,
          rssi: asset.rssi,
          left: 50 + Math.cos(angle) * radius,
          top: 50 + Math.sin(angle) * radius,
          className: TONE_CLASS[toneForRssi(asset.rssi)],
          delay: `${(hash % 9) * 0.37}s`,
        }
      }),
    [present],
  )

  const readsPerMinute = Math.round((60_000 / scanRate) * 2.4)

  return (
    <section className={`panel radar-panel ${scanning ? 'is-scanning' : ''}`} data-reveal>
      <header className="panel-head">
        <div className="panel-heading">
          <span className="panel-eyebrow">Live field</span>
          <h2>Antenna sweep</h2>
        </div>
        <div className="panel-side">
          <span className="chip chip-quiet">All zones</span>
          <span className={`chip ${scanning ? 'chip-live' : ''}`}>
            {scanning && <span className="pulse is-live" />}
            {scanning ? 'Sweeping' : 'Paused'}
          </span>
        </div>
      </header>

      <div className="radar-stage">
        <div className={`radar ${scanning ? 'is-live' : ''}`}>
          <svg className="radar-svg" viewBox="0 0 200 200" aria-hidden="true">
            <circle
              cx="100"
              cy="100"
              r="94"
              fill="none"
              stroke="rgba(240,232,216,0.2)"
              strokeWidth="0.8"
            />
            <circle
              cx="100"
              cy="100"
              r="94"
              fill="none"
              stroke="rgba(240,232,216,0.28)"
              strokeWidth="0.8"
              strokeDasharray="1 7"
            />
            <circle
              cx="100"
              cy="100"
              r="67"
              fill="none"
              stroke="rgba(240,232,216,0.14)"
              strokeWidth="0.7"
              strokeDasharray="1 5"
            />
            <circle
              cx="100"
              cy="100"
              r="40"
              fill="none"
              stroke="rgba(240,232,216,0.11)"
              strokeWidth="0.7"
            />
            <circle
              cx="100"
              cy="100"
              r="15"
              fill="none"
              stroke="rgba(240,232,216,0.16)"
              strokeWidth="0.7"
            />
            <line
              x1="6"
              y1="100"
              x2="194"
              y2="100"
              stroke="rgba(240,232,216,0.1)"
              strokeWidth="0.7"
            />
            <line
              x1="100"
              y1="6"
              x2="100"
              y2="194"
              stroke="rgba(240,232,216,0.1)"
              strokeWidth="0.7"
            />
            <text x="100" y="13" textAnchor="middle" fill="rgba(240,232,216,0.45)" fontSize="6">
              N
            </text>
            <text x="188" y="103" textAnchor="middle" fill="rgba(240,232,216,0.3)" fontSize="6">
              E
            </text>
          </svg>

          <div className="radar-sweep" />

          {blips.map((blip) => (
            <span
              key={blip.id}
              className={`blip ${blip.className}`}
              style={{
                left: `${blip.left}%`,
                top: `${blip.top}%`,
                animationDelay: blip.delay,
              }}
              title={`${blip.name} · ${blip.rssi} dBm`}
            />
          ))}

          <div className="radar-hub">
            <strong>{present.length}</strong>
            <span>of {total} tags</span>
          </div>
        </div>
      </div>

      <div className="radar-foot">
        <div className="radar-stat">
          <span>Reads / min</span>
          <strong>{readsPerMinute}</strong>
        </div>
        <div className="radar-stat">
          <span>Avg signal</span>
          <strong>{Math.round(avgRssi)} dBm</strong>
        </div>
        <div className="radar-stat">
          <span>Antennas</span>
          <strong>
            {onlineReaders}/{totalReaders} online
          </strong>
        </div>
      </div>

      <div className="radar-rate">
        <label htmlFor="sweep-dwell">Sweep dwell</label>
        <input
          id="sweep-dwell"
          type="range"
          min={400}
          max={2400}
          step={100}
          value={scanRate}
          onChange={(event) => onRate(Number(event.target.value))}
        />
        <span className="rate-value">{scanRate} ms</span>
      </div>
    </section>
  )
}
