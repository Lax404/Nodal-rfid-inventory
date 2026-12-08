import {
  ArrowDownRight,
  ArrowUpRight,
  CaretRight,
  CheckCircle,
  Crosshair,
  Package,
  Radio,
  TrendDown,
  Warning,
  Waveform,
  WifiSlash,
} from '@phosphor-icons/react'
import type { CSSProperties, KeyboardEvent } from 'react'
import type { Asset, InventoryState } from '../types'
import { ZONES } from '../types'
import { formatInt, shortEpc, timeAgo } from '../lib/format'
import RadarPanel from './RadarPanel'
import ActivityFeed from './ActivityFeed'
import WarehouseScene from './WarehouseScene'
import { CategoryDonut, ReadVolumeChart, Sparkline } from './Charts'

interface OverviewProps {
  state: InventoryState
  present: Asset[]
  missing: Asset[]
  lowStock: Asset[]
  onlineReaders: number
  avgRssi: number
  signalHealth: number
  readsDelta: number
  onOpenAsset: (asset: Asset) => void
  onLocate: (id: string) => void
  onRate: (value: number) => void
}

export default function Overview({
  state,
  present,
  missing,
  lowStock,
  onlineReaders,
  avgRssi,
  signalHealth,
  readsDelta,
  onOpenAsset,
  onLocate,
  onRate,
}: OverviewProps) {
  const attentionCount = missing.length + lowStock.length
  const up = readsDelta >= 0
  const totalUnits = state.assets.reduce((sum, asset) => sum + asset.quantity, 0)
  const rows = [
    ...missing.map((asset) => ({ asset, kind: 'missing' as const })),
    ...lowStock.map((asset) => ({ asset, kind: 'low' as const })),
  ].slice(0, 4)

  const onKeyActivate = (asset: Asset) => (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpenAsset(asset)
    }
  }

  return (
    <div className="view">
      <section className="page-head" data-reveal>
        <div>
          <div className="eyebrow">Live inventory · reader mesh</div>
          <h1 className="page-title">
            Warehouse 04 <span className="head-accent">command.</span>
          </h1>
          <p className="page-sub">
            A living register of {state.assets.length} tagged assets across{' '}
            {ZONES.length} antenna zones — read, reconciled and kept quietly in view.
          </p>
        </div>
        <div className="head-stats">
          <div className="head-stat">
            <span>Signal health</span>
            <strong>
              {signalHealth.toFixed(1)}
              <em>%</em>
            </strong>
          </div>
          <div className="head-stat">
            <span>Online readers</span>
            <strong>
              {onlineReaders}
              <em>/{state.readers.length}</em>
            </strong>
          </div>
          <div className="head-stat">
            <span>Session reads</span>
            <strong>{formatInt(state.sessionReads)}</strong>
          </div>
        </div>
      </section>

      <section className="kpi-grid">
        <article className="kpi" data-reveal>
          <div className="kpi-top">
            <span className="kpi-label">Assets tracked</span>
            <span className="kpi-icon">
              <Package size={17} weight="light" />
            </span>
          </div>
          <div className="kpi-value">
            {state.assets.length}
            <small>assets</small>
          </div>
          <div className="kpi-foot">
            <span className="kpi-note">
              <strong>{formatInt(totalUnits)}</strong> units on hand
              <br />
              across {ZONES.length} zones
            </span>
            <Sparkline data={state.history.slice(-10)} />
          </div>
        </article>

        <article className="kpi" data-reveal>
          <div className="kpi-top">
            <span className="kpi-label">Tags in field</span>
            <span className="kpi-icon">
              <Radio size={17} weight="light" />
            </span>
          </div>
          <div className="kpi-value">
            {present.length}
            <small>/ {state.assets.length}</small>
          </div>
          <div className="kpi-foot">
            <span className="kpi-note">
              <span className="warn">{missing.length} unaccounted</span>
              <br />
              re-verified in real time
            </span>
            <Sparkline data={state.history.slice(-8)} color="var(--cyan)" />
          </div>
        </article>

        <article className="kpi kpi--ink" data-reveal>
          <div className="kpi-top">
            <span className="kpi-label">Reads today</span>
            <span className="kpi-icon">
              <Waveform size={17} weight="light" />
            </span>
          </div>
          <div className="kpi-value">{formatInt(state.readsToday)}</div>
          <div className="kpi-foot">
            <span className="kpi-note">
              <span className={`kpi-delta ${up ? 'up' : 'down'}`}>
                {up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                {up ? '+' : ''}
                {readsDelta.toFixed(1)}%
              </span>
              <br />
              vs. previous 6 h
            </span>
            <Sparkline data={state.history.slice(-11)} color="var(--butter)" />
          </div>
        </article>

        <article className="kpi" data-reveal>
          <div className="kpi-top">
            <span className="kpi-label">Needs attention</span>
            <span className="kpi-icon">
              <Warning size={17} weight="light" />
            </span>
          </div>
          <div className="kpi-value">
            {attentionCount}
            <small>open</small>
          </div>
          <div className="kpi-foot">
            <span className="kpi-note">
              <span className="warn">{missing.length} missing</span> · {lowStock.length} low
              stock
              <br />
              across the reader mesh
            </span>
            <span className="chip chip-quiet">{attentionCount > 0 ? 'review' : 'clear'}</span>
          </div>
        </article>
      </section>

      <div className="dash-grid dash-scene">
        <WarehouseScene
          assets={state.assets}
          readers={state.readers}
          scanning={state.scanning}
          onOpenAsset={onOpenAsset}
        />
      </div>

      <div className="dash-grid dash-main">
        <RadarPanel
          present={present}
          total={state.assets.length}
          scanning={state.scanning}
          onlineReaders={onlineReaders}
          totalReaders={state.readers.length}
          avgRssi={avgRssi}
          scanRate={state.scanRate}
          onRate={onRate}
        />
        <ActivityFeed
          events={state.events}
          sessionReads={state.sessionReads}
          scanning={state.scanning}
        />
      </div>

      <div className="dash-grid dash-charts">
        <ReadVolumeChart
          history={state.history}
          readsToday={state.readsToday}
          readsDelta={readsDelta}
        />
        <CategoryDonut assets={state.assets} />
      </div>

      <div className="dash-grid dash-bottom">
        <section className="panel attention" data-reveal>
          <header className="panel-head">
            <div className="panel-heading">
              <span className="panel-eyebrow">Risk queue</span>
              <h2>Needs attention</h2>
            </div>
            <div className="panel-side">
              <span className="chip chip-quiet">{attentionCount} open</span>
            </div>
          </header>

          {rows.length === 0 ? (
            <div className="attention-empty">
              <CheckCircle size={18} weight="light" color="var(--sage-deep)" />
              Every tag is accounted for. The mesh is clean.
            </div>
          ) : (
            <div className="attention-list">
              {rows.map(({ asset, kind }) => (
                <div
                  key={`${kind}-${asset.id}`}
                  className="attention-row"
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenAsset(asset)}
                  onKeyDown={onKeyActivate(asset)}
                >
                  <span className={`attn-icon ${kind === 'low' ? 'is-low' : ''}`}>
                    {kind === 'missing' ? (
                      <WifiSlash size={17} weight="light" />
                    ) : (
                      <TrendDown size={17} weight="light" />
                    )}
                  </span>
                  <div className="attn-main">
                    <div className="attn-name">{asset.name}</div>
                    <div className="attn-meta">
                      {kind === 'missing'
                        ? `lost ${timeAgo(asset.lastSeen)} · ${asset.zone} · ${shortEpc(asset.epc)}`
                        : `${asset.quantity} on hand · min ${asset.minQty} · ${asset.zone}`}
                    </div>
                  </div>
                  <div className="attn-actions">
                    {kind === 'missing' ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-small"
                        onClick={(event) => {
                          event.stopPropagation()
                          onLocate(asset.id)
                        }}
                      >
                        <Crosshair size={12} weight="light" />
                        Ping
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-ghost btn-small"
                        onClick={(event) => {
                          event.stopPropagation()
                          onOpenAsset(asset)
                        }}
                      >
                        Review
                      </button>
                    )}
                    <span className="row-caret">
                      <CaretRight size={14} weight="light" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel" data-reveal>
          <header className="panel-head">
            <div className="panel-heading">
              <span className="panel-eyebrow">Coverage</span>
              <h2>Zone presence</h2>
            </div>
            <div className="panel-side">
              <span className="chip chip-quiet">{ZONES.length} zones</span>
            </div>
          </header>

          <div className="zone-list">
            {ZONES.map((zone) => {
              const zoneAssets = state.assets.filter((asset) => asset.zone === zone)
              const zonePresent = zoneAssets.filter((asset) => asset.status === 'present').length
              const zoneMissing = zoneAssets.length - zonePresent
              const hasReader = state.readers.some(
                (reader) => reader.zone === zone && reader.online,
              )
              const percent = zoneAssets.length
                ? Math.round((zonePresent / zoneAssets.length) * 100)
                : 0
              return (
                <div className="zone-row" key={zone}>
                  <div className="zone-top">
                    <span className={`zone-dot ${hasReader ? 'is-online' : ''}`} />
                    <span className="zone-name">{zone}</span>
                    <span className="zone-count">
                      {zonePresent}/{zoneAssets.length}
                      {zoneMissing > 0 ? ' present' : ' secured'}
                    </span>
                  </div>
                  <div className="zone-bar">
                    <span
                      className={percent < 60 ? 'is-low' : ''}
                      style={
                        {
                          '--level':
                            Math.max(percent, zoneAssets.length ? 4 : 0) / 100,
                        } as CSSProperties
                      }
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
