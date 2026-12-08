import {
  ArrowClockwise,
  Broadcast,
  Cube,
  ListChecks,
  SquaresFour,
} from '@phosphor-icons/react'
import type { CSSProperties } from 'react'

type View = 'overview' | 'inventory' | 'readers' | 'audit'

interface SidebarProps {
  view: View
  onNavigate: (view: View) => void
  assetCount: number
  readerOnline: number
  readerTotal: number
  onReset: () => void
}

const NAV: { id: View; label: string; icon: typeof SquaresFour }[] = [
  { id: 'overview', label: 'Overview', icon: SquaresFour },
  { id: 'inventory', label: 'Inventory', icon: Cube },
  { id: 'readers', label: 'Readers', icon: Broadcast },
  { id: 'audit', label: 'Audit', icon: ListChecks },
]

export default function Sidebar({
  view,
  onNavigate,
  assetCount,
  readerOnline,
  readerTotal,
  onReset,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="2.2" fill="currentColor" />
            <path
              d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="round"
              opacity="0.4"
            />
          </svg>
        </span>
        <div className="brand-text">
          <div className="brand-name">Nodal</div>
          <div className="brand-sub">RFID INVENTORY</div>
        </div>
      </div>

      <div className="nav-group">
        <span className="sidebar-label">The floor</span>
        <nav className="nav" aria-label="Primary">
          {NAV.map((item) => {
            const Icon = item.icon
            const count =
              item.id === 'inventory'
                ? assetCount
                : item.id === 'readers'
                  ? `${readerOnline}/${readerTotal}`
                  : null
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${view === item.id ? 'is-active' : ''}`}
                onClick={() => onNavigate(item.id)}
                aria-current={view === item.id ? 'page' : undefined}
                aria-label={item.label}
                title={item.label}
              >
                <span className="nav-icon">
                  <Icon size={17} weight="light" />
                </span>
                <span className="nav-label">{item.label}</span>
                {count !== null && <span className="nav-count">{count}</span>}
              </button>
            )
          })}
        </nav>
      </div>

      <div className="mesh-card">
        <span className="mesh-kicker">Antenna mesh</span>
        <div className="mesh-head">
          <span className={`zone-dot ${readerOnline > 0 ? 'is-online' : ''}`} />
          <span className="mesh-title">Signal</span>
          <span className="mesh-count">
            {readerOnline}/{readerTotal}
          </span>
        </div>
        <div className="mesh-meter">
          <span
            className="mesh-meter-fill"
            style={
              { '--level': readerOnline / Math.max(1, readerTotal) } as CSSProperties
            }
          />
        </div>
        <div className="mesh-meta">
          EPC GEN2 · 2.4 GHz FHSS
          <br />
          SYNC 12 ms · UPTIME 99.98%
        </div>
        <button type="button" className="mesh-reset" onClick={onReset}>
          <ArrowClockwise size={12} weight="light" />
          Reset demo data
        </button>
      </div>

      <div className="sidebar-foot">
        <span className="avatar">OP</span>
        <div className="foot-copy">
          <div className="foot-name">Ops · Warehouse 04</div>
          <div className="foot-sub">local demo workspace</div>
        </div>
      </div>
    </aside>
  )
}
