import { useEffect, useMemo, useState } from 'react'
import {
  ArrowClockwise,
  ArrowRight,
  Check,
  CheckCircle,
  Crosshair,
  Pause,
  Play,
  Scan,
  Warning,
} from '@phosphor-icons/react'
import type { Asset, Zone } from '../types'
import { ZONES } from '../types'
import { shortEpc, timeAgo } from '../lib/format'

type Scope = Zone | 'all'
type Phase = 'idle' | 'running' | 'paused' | 'review' | 'applied'
type Read = { rssi: number; at: number }
type RowFilter = 'all' | 'read' | 'unread'

interface AuditViewProps {
  assets: Asset[]
  onOpenAsset: (asset: Asset) => void
  onReconcile: (zone: Scope, found: { id: string; rssi: number }[]) => void
}

function duration(seconds: number) {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0')
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0')
  return `${mins}:${secs}`
}

function pickAbsent(list: Asset[]) {
  if (list.length <= 1) return []
  const missing = list.filter((asset) => asset.status === 'missing').map((asset) => asset.id)
  const cap = Math.min(list.length - 1, list.length > 10 ? 2 : 1)
  const candidates = [...list]
    .filter((asset) => asset.status !== 'missing')
    .sort(() => Math.random() - 0.5)
  return [...new Set([...missing, ...candidates.map((asset) => asset.id)])].slice(0, cap)
}

function readRssi() {
  return Math.round(-38 - Math.random() * 36)
}

export default function AuditView({ assets, onOpenAsset, onReconcile }: AuditViewProps) {
  const [zone, setZone] = useState<Scope>('all')
  const [phase, setPhase] = useState<Phase>('idle')
  const [found, setFound] = useState<Record<string, Read>>({})
  const [absent, setAbsent] = useState<string[]>([])
  const [strays, setStrays] = useState<Record<string, Read>>({})
  const [scans, setScans] = useState(0)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [filter, setFilter] = useState<RowFilter>('all')

  const expected = useMemo(
    () =>
      assets
        .filter((asset) => zone === 'all' || asset.zone === zone)
        .sort(
          (a, b) =>
            a.zone.localeCompare(b.zone) || a.name.localeCompare(b.name),
        ),
    [assets, zone],
  )

  const readCount = expected.filter((asset) => found[asset.id]).length
  const variance = Math.max(0, expected.length - readCount)
  const accuracy = expected.length ? Math.round((readCount / expected.length) * 100) : 0
  const locked = phase === 'running' || phase === 'paused' || phase === 'review'
  const straysList = assets.filter((asset) => strays[asset.id])
  const lastRead = Object.values(found).sort((a, b) => b.at - a.at)[0]

  const rows = expected.filter((asset) => {
    if (filter === 'read') return Boolean(found[asset.id])
    if (filter === 'unread') return !found[asset.id]
    return true
  })

  const reset = () => {
    setPhase('idle')
    setFound({})
    setAbsent([])
    setStrays({})
    setScans(0)
    setStartedAt(null)
    setElapsed(0)
    setFilter('all')
  }

  const pickZone = (next: Scope) => {
    if (locked) return
    setZone(next)
    reset()
  }

  const start = () => {
    if (expected.length === 0) return
    setFound({})
    setStrays({})
    setScans(0)
    setAbsent(pickAbsent(expected))
    setStartedAt(Date.now())
    setElapsed(0)
    setFilter('all')
    setPhase('running')
  }

  const addRead = (asset: Asset) => {
    const rssi = readRssi()
    setFound((current) => ({ ...current, [asset.id]: { rssi, at: Date.now() } }))
    setScans((current) => current + 1)

    if (zone !== 'all' && Math.random() < 0.16) {
      const foreign = assets.filter(
        (candidate) => candidate.zone !== zone && candidate.status === 'present',
      )
      if (foreign.length > 0) {
        const stray = foreign[Math.floor(Math.random() * foreign.length)]
        setStrays((current) =>
          current[stray.id] ? current : { ...current, [stray.id]: { rssi: readRssi(), at: Date.now() } },
        )
        setScans((current) => current + 1)
      }
    }
  }

  // The sweep reads one fresh tag at a time, pausing naturally when the count
  // is complete. Tags chosen as absent deliberately never appear.
  useEffect(() => {
    if (phase !== 'running') return
    const pool = expected.filter(
      (asset) => !found[asset.id] && !absent.includes(asset.id),
    )
    if (pool.length === 0) {
      const timer = window.setTimeout(() => setPhase('review'), 600)
      return () => window.clearTimeout(timer)
    }
    const timer = window.setTimeout(() => {
      addRead(pool[Math.floor(Math.random() * pool.length)])
    }, 380 + Math.random() * 420)
    return () => window.clearTimeout(timer)
    // addRead is intentionally read from the render that scheduled this sweep.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, found, absent, expected])

  useEffect(() => {
    if (phase !== 'running' || startedAt === null) return
    const timer = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAt) / 1000)),
      1000,
    )
    return () => window.clearInterval(timer)
  }, [phase, startedAt])

  const scanNext = () => {
    if (phase === 'idle' || phase === 'applied' || phase === 'review') return
    const pool = expected.filter(
      (asset) => !found[asset.id] && !absent.includes(asset.id),
    )
    if (pool.length === 0) {
      setPhase('review')
      return
    }
    addRead(pool[Math.floor(Math.random() * pool.length)])
  }

  const applyCount = () => {
    if (readCount === 0) return
    onReconcile(
      zone,
      expected
        .filter((asset) => found[asset.id])
        .map((asset) => ({ id: asset.id, rssi: found[asset.id].rssi })),
    )
    setPhase('applied')
    setFilter('all')
  }

  const ring = 2 * Math.PI * 66

  return (
    <div className="view">
      <section className="page-head" data-reveal>
        <div>
          <div className="eyebrow">RFID audit · expected vs read</div>
          <h1 className="page-title">
            Count the <span className="head-accent">floor.</span>
          </h1>
          <p className="page-sub">
            Sweep a zone tag by tag, watch the manifest reconcile itself, and commit
            only what the antennas actually heard. Absent tags stay absent.
          </p>
        </div>
        <div className="head-actions">
          <span className="chip chip-quiet">ISO 18000-6C</span>
        </div>
      </section>

      <section className="summary-strip audit-summary" data-reveal>
        <div className="summary-cell">
          <span>Expected</span>
          <strong>
            {expected.length}
            <em>tags</em>
          </strong>
        </div>
        <div className="summary-cell">
          <span>Read</span>
          <strong>
            {readCount}
            <em>matched</em>
          </strong>
        </div>
        <div className="summary-cell">
          <span>Variance</span>
          <strong className={variance > 0 && phase !== 'idle' ? 'is-warn' : ''}>
            {phase === 'idle' ? '—' : variance}
            <em>{phase === 'idle' ? 'pending' : 'unread'}</em>
          </strong>
        </div>
        <div className="summary-cell">
          <span>Accuracy</span>
          <strong>
            {phase === 'idle' ? '—' : accuracy}
            <em>{phase === 'idle' ? '' : '%'}</em>
          </strong>
        </div>
      </section>

      <div className="dash-grid audit-grid">
        <section className="panel audit-stage" data-reveal>
          <header className="panel-head">
            <div className="panel-heading">
              <span className="panel-eyebrow">Live count</span>
              <h2>Zone sweep</h2>
            </div>
            <div className="panel-side">
              <span className={`chip audit-phase phase-${phase}`}>
                {phase === 'idle' && 'Ready'}
                {phase === 'running' && 'Sweeping'}
                {phase === 'paused' && 'Paused'}
                {phase === 'review' && 'Review'}
                {phase === 'applied' && 'Reconciled'}
              </span>
            </div>
          </header>

          <div className="audit-stage-body">
            <div className="audit-zones" role="group" aria-label="Audit scope">
              <button
                type="button"
                className={`audit-zone ${zone === 'all' ? 'is-active' : ''}`}
                onClick={() => pickZone('all')}
                disabled={locked}
              >
                All zones
              </button>
              {ZONES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`audit-zone ${zone === item ? 'is-active' : ''}`}
                  onClick={() => pickZone(item)}
                  disabled={locked}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="audit-gauge">
              <svg viewBox="0 0 160 160" aria-hidden="true">
                <circle className="audit-ring-track" cx="80" cy="80" r="66" />
                <circle
                  className="audit-ring-fill"
                  cx="80"
                  cy="80"
                  r="66"
                  strokeDasharray={ring}
                  strokeDashoffset={ring * (1 - accuracy / 100)}
                />
              </svg>
              <div className="audit-gauge-center">
                <strong>{accuracy}%</strong>
                <span>
                  {readCount} of {expected.length} read
                </span>
              </div>
            </div>

            <div className="audit-meta-row">
              <div>
                <span>Elapsed</span>
                <strong>{duration(elapsed)}</strong>
              </div>
              <div>
                <span>Reads</span>
                <strong>{scans}</strong>
              </div>
              <div>
                <span>Out of zone</span>
                <strong>{straysList.length}</strong>
              </div>
            </div>

            <div className="audit-actions">
              {phase === 'idle' && (
                <button
                  type="button"
                  className="btn audit-btn-primary"
                  onClick={start}
                  disabled={expected.length === 0}
                >
                  Start count
                  <span className="btn-orb">
                    <Scan size={15} weight="light" />
                  </span>
                </button>
              )}

              {phase === 'running' && (
                <>
                  <button
                    type="button"
                    className="btn audit-btn-ghost"
                    onClick={() => setPhase('paused')}
                  >
                    <Pause size={13} weight="light" />
                    Pause
                  </button>
                  <button type="button" className="btn audit-btn-ghost" onClick={scanNext}>
                    <Crosshair size={13} weight="light" />
                    Scan tag
                  </button>
                  <button
                    type="button"
                    className="btn audit-btn-primary"
                    onClick={() => setPhase('review')}
                  >
                    Finish
                  </button>
                </>
              )}

              {phase === 'paused' && (
                <>
                  <button
                    type="button"
                    className="btn audit-btn-primary"
                    onClick={() => setPhase('running')}
                  >
                    <Play size={13} weight="light" />
                    Resume
                  </button>
                  <button type="button" className="btn audit-btn-ghost" onClick={scanNext}>
                    <Crosshair size={13} weight="light" />
                    Scan tag
                  </button>
                  <button
                    type="button"
                    className="btn audit-btn-ghost"
                    onClick={() => setPhase('review')}
                  >
                    Finish
                  </button>
                </>
              )}

              {phase === 'review' && (
                <>
                  <button
                    type="button"
                    className="btn audit-btn-primary"
                    onClick={applyCount}
                    disabled={readCount === 0}
                  >
                    Apply count
                    <span className="btn-orb">
                      <Check size={15} weight="light" />
                    </span>
                  </button>
                  <button type="button" className="btn audit-btn-ghost" onClick={start}>
                    <ArrowClockwise size={13} weight="light" />
                    Recount
                  </button>
                </>
              )}

              {phase === 'applied' && (
                <button type="button" className="btn audit-btn-primary" onClick={start}>
                  Start another
                  <span className="btn-orb">
                    <Scan size={15} weight="light" />
                  </span>
                </button>
              )}
            </div>

            {phase === 'review' && variance > 0 && (
              <div className="audit-callout">
                <Warning size={15} weight="light" />
                <span>
                  {variance} tag{variance === 1 ? '' : 's'} never answered. Applying will
                  mark {variance === 1 ? 'it' : 'them'} missing.
                </span>
              </div>
            )}

            {phase === 'applied' && (
              <div className="audit-callout is-ok">
                <CheckCircle size={16} weight="light" />
                <span>
                  Count committed. {readCount} tags verified, {variance} flagged missing.
                </span>
              </div>
            )}

            {straysList.length > 0 && (
              <div className="audit-strays">
                <span className="audit-strays-label">Out of zone</span>
                {straysList.slice(0, 3).map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    className="audit-stray"
                    onClick={() => onOpenAsset(asset)}
                  >
                    <span>{asset.name}</span>
                    <em>{asset.zone}</em>
                  </button>
                ))}
                {straysList.length > 3 && (
                  <span className="audit-strays-more">+{straysList.length - 3} more</span>
                )}
              </div>
            )}

            <div className="audit-stage-foot">
              <span>
                <i className={phase === 'running' ? 'is-live' : ''} />
                {lastRead ? `last read ${timeAgo(lastRead.at)}` : 'awaiting sweep'}
              </span>
              <span>EPC GEN2 · 865–868 MHz</span>
            </div>
          </div>
        </section>

        <section className="panel audit-manifest" data-reveal>
          <header className="panel-head">
            <div className="panel-heading">
              <span className="panel-eyebrow">Expected manifest</span>
              <h2>Tags in scope</h2>
            </div>
            <div className="panel-side">
              <span className="chip chip-quiet">{expected.length} tags</span>
            </div>
          </header>

          <div className="audit-tabs" role="group" aria-label="Filter manifest">
            {(
              [
                ['all', 'All', expected.length],
                ['read', 'Read', readCount],
                ['unread', 'Unread', variance],
              ] as const
            ).map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                className={`audit-tab ${filter === id ? 'is-active' : ''}`}
                onClick={() => setFilter(id)}
              >
                {label}
                <span>{count}</span>
              </button>
            ))}
            <span className="audit-tabs-note" aria-live="polite">
              {phase === 'running' ? 'Listening…' : phase === 'applied' ? 'Committed' : 'Idle'}
            </span>
          </div>

          <div className="audit-list">
            {rows.length === 0 ? (
              <div className="audit-empty">
                <CheckCircle size={18} weight="light" />
                {filter === 'unread'
                  ? 'Every tag in this view answered the sweep.'
                  : 'No tags match this view.'}
              </div>
            ) : (
              rows.map((asset) => {
                const read = found[asset.id]
                const missed = !read && (phase === 'review' || phase === 'applied')
                return (
                  <button
                    key={asset.id}
                    type="button"
                    className={`audit-row ${read ? 'is-read' : ''} ${missed ? 'is-missed' : ''}`}
                    onClick={() => onOpenAsset(asset)}
                  >
                    <span className="audit-row-check">
                      {read ? (
                        <Check size={11} weight="bold" />
                      ) : missed ? (
                        <Warning size={12} weight="light" />
                      ) : (
                        <i />
                      )}
                    </span>
                    <span className="audit-row-main">
                      <strong>{asset.name}</strong>
                      <span>
                        {shortEpc(asset.epc)} · {asset.zone}
                        {asset.status === 'missing' ? ' · prior missing' : ''}
                      </span>
                    </span>
                    <span className="audit-row-state">
                      {read
                        ? `${read.rssi} dBm`
                        : phase === 'applied' && missed
                          ? 'not found'
                          : missed
                            ? 'no response'
                            : phase === 'idle'
                              ? 'in scope'
                              : 'waiting'}
                    </span>
                    <ArrowRight size={13} weight="light" />
                  </button>
                )
              })
            )}
          </div>

          <div className="audit-manifest-foot">
            <span>
              {readCount}/{expected.length} verified
            </span>
            <span>
              {variance === 0
                ? 'clean count'
                : `${variance} variance${variance === 1 ? '' : 's'}`}
            </span>
          </div>
        </section>
      </div>
    </div>
  )
}
