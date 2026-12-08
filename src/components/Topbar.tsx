import { useEffect, useState } from 'react'
import { Pause, Play, Scan } from '@phosphor-icons/react'
import { formatClock, formatDate, timeAgo } from '../lib/format'

interface TopbarProps {
  scanning: boolean
  scanRate: number
  lastReadAt: number | null
  readsToday: number
  onToggleScan: () => void
  onScan: () => void
}

export default function Topbar({
  scanning,
  scanRate,
  lastReadAt,
  readsToday,
  onToggleScan,
  onScan,
}: TopbarProps) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-brand">Nodal</div>

      <div className="scan-state">
        <span className={`pulse ${scanning ? 'is-live' : ''}`} aria-hidden="true" />
        <div className="scan-copy">
          <div className="scan-state-title">
            {scanning ? 'Scan cycle active' : 'Scan cycle paused'}
          </div>
          <div className="scan-state-sub">
            {lastReadAt ? `last read ${timeAgo(lastReadAt)}` : 'awaiting first read'} ·{' '}
            {readsToday.toLocaleString('en-US')} reads today
          </div>
        </div>
      </div>

      <div className="topbar-actions">
        <div className="clock">
          <span className="clock-time">{formatClock(now)}</span>
          <span className="clock-date">{formatDate(now)}</span>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-quiet"
          onClick={onToggleScan}
          aria-label={scanning ? 'Pause scan cycle' : 'Resume scan cycle'}
        >
          {scanning ? <Pause size={14} weight="light" /> : <Play size={14} weight="light" />}
          <span className="btn-label">{scanning ? 'Pause' : 'Resume'}</span>
        </button>
        <button type="button" className="btn btn-primary btn-split" onClick={onScan}>
          <span>Scan now</span>
          <span className="btn-orb">
            <Scan size={15} weight="light" />
          </span>
        </button>
        <span className="topbar-rule" aria-hidden="true" />
        <span className="dwell-badge">{scanRate} ms</span>
      </div>
    </header>
  )
}
