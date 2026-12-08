import { Broadcast, MapPin, Pause, Play, Scan } from '@phosphor-icons/react'
import type { Asset, Reader, ScanEvent } from '../types'
import { ZONES } from '../types'
import { formatClock, formatInt, shortEpc } from '../lib/format'

interface ReadersViewProps {
  readers: Reader[]
  assets: Asset[]
  events: ScanEvent[]
  scanning: boolean
  readsToday: number
  onToggleScan: () => void
  onScan: () => void
  onToggleReader: (id: string) => void
  onPower: (id: string, value: number) => void
}

const KIND_LABEL: Record<ScanEvent['kind'], string> = {
  read: 'READ',
  lost: 'LOST',
  found: 'FOUND',
  system: 'SYS',
}

export default function ReadersView({
  readers,
  assets,
  events,
  scanning,
  readsToday,
  onToggleScan,
  onScan,
  onToggleReader,
  onPower,
}: ReadersViewProps) {
  const online = readers.filter((reader) => reader.online)
  const avgLatency = online.length
    ? Math.round(online.reduce((sum, reader) => sum + reader.latency, 0) / online.length)
    : 0
  const tagsInField = assets.filter((asset) => asset.status === 'present').length

  return (
    <div className="view">
      <section className="page-head" data-reveal>
        <div>
          <div className="eyebrow">Fixed infrastructure</div>
          <h1 className="page-title">
            Reader <span className="head-accent">mesh</span>
          </h1>
          <p className="page-sub">
            {readers.length} fixed antennas cover {ZONES.length} zones on a 2.4 GHz FHSS mesh.
            Tune power, take an array offline or force a sweep.
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={onToggleScan}>
            {scanning ? <Pause size={15} weight="light" /> : <Play size={15} weight="light" />}
            {scanning ? 'Pause sweep' : 'Resume sweep'}
          </button>
          <button type="button" className="btn btn-primary btn-split" onClick={onScan}>
            <span>Force sweep</span>
            <span className="btn-orb">
              <Scan size={15} weight="light" />
            </span>
          </button>
        </div>
      </section>

      <section className="summary-strip" data-reveal>
        <div className="summary-cell">
          <span>Online readers</span>
          <strong>
            {online.length}
            <em> / {readers.length}</em>
          </strong>
        </div>
        <div className="summary-cell">
          <span>Avg latency</span>
          <strong>
            {avgLatency}
            <em> ms</em>
          </strong>
        </div>
        <div className="summary-cell">
          <span>Tags in field</span>
          <strong>
            {tagsInField}
            <em> / {assets.length}</em>
          </strong>
        </div>
        <div className="summary-cell">
          <span>Mesh uptime</span>
          <strong>
            99.98
            <em>%</em>
          </strong>
        </div>
      </section>

      <div className="reader-grid">
        {readers.map((reader) => {
          const zoneAssets = assets.filter((asset) => asset.zone === reader.zone)
          const zonePresent = zoneAssets.filter((asset) => asset.status === 'present').length
          return (
            <article
              key={reader.id}
              className={`panel reader-card ${reader.online ? '' : 'is-offline'}`}
              data-reveal
            >
              <div className="reader-head">
                <span className="reader-id">{reader.id}</span>
                <label className="switch" title={reader.online ? 'Take offline' : 'Bring online'}>
                  <input
                    type="checkbox"
                    checked={reader.online}
                    onChange={() => onToggleReader(reader.id)}
                    aria-label={`Toggle ${reader.name}`}
                  />
                  <span />
                </label>
              </div>
              <h3 className="reader-name">{reader.name}</h3>
              <p className="reader-zone">
                <MapPin size={11} weight="light" />
                {reader.zone}
              </p>

              <div className="reader-metrics">
                <div className="reader-metric">
                  <span>Tags</span>
                  <strong>{zonePresent}</strong>
                </div>
                <div className="reader-metric">
                  <span>Latency</span>
                  <strong>{reader.online ? `${reader.latency}ms` : '—'}</strong>
                </div>
                <div className="reader-metric">
                  <span>Power</span>
                  <strong>{reader.power}%</strong>
                </div>
              </div>

              <div className="power-row">
                <span>Antenna</span>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={1}
                  value={reader.power}
                  disabled={!reader.online}
                  aria-label={`${reader.name} antenna power`}
                  onChange={(event) => onPower(reader.id, Number(event.target.value))}
                />
                <span className="power-val">{reader.power}%</span>
              </div>

              <div className="reader-foot">
                <span className={`status-dot ${reader.online ? 'is-online' : ''}`} />
                {reader.online ? 'Streaming' : 'Offline'}
                <span className="mono-muted">{reader.serial}</span>
              </div>
            </article>
          )
        })}
      </div>

      <section className="panel console-panel" data-reveal>
        <div className="console-bar">
          <span className="console-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="console-title">tagstream.log — live antenna feed</span>
          <span className={`chip ${scanning ? 'chip-live' : ''}`}>
            {scanning && <span className="pulse is-live" />}
            {scanning ? 'Live' : 'Paused'}
          </span>
        </div>
        <div className="console-body">
          {events.slice(0, 20).map((event) => (
            <div className="console-line" key={event.id}>
              <span className="console-time">{formatClock(new Date(event.at))}</span>
              <span className={`console-kind k-${event.kind}`}>
                {KIND_LABEL[event.kind]}
              </span>
              <span className="console-text">
                <b>{event.name}</b> · {shortEpc(event.epc)}
              </span>
              <span className="console-zone">{event.zone}</span>
              <span className="console-rssi">
                {event.kind === 'read' || event.kind === 'found' ? `${event.rssi} dBm` : '—'}
              </span>
            </div>
          ))}
          <div className="console-cursor">
            <span>$ tail -f /dev/antenna0</span>
            <i />
          </div>
        </div>
        <div className="console-foot">
          <span>{formatInt(readsToday)} reads today</span>
          <span>RSSI filter −80 dBm</span>
          <span>EPC GEN2 v2</span>
          <span style={{ marginLeft: 'auto' }}>2.4 GHz FHSS</span>
        </div>
      </section>

      <div className="reader-card-note">
        <Broadcast size={14} weight="light" />
        Readers mirror the live scan engine — power changes and offline arrays take effect on the
        next sweep.
      </div>
    </div>
  )
}
