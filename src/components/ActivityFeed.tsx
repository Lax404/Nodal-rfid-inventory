import type { ScanEvent } from '../types'
import { shortEpc, timeAgo, toneForRssi } from '../lib/format'

interface ActivityFeedProps {
  events: ScanEvent[]
  sessionReads: number
  scanning: boolean
}

const ROW_CLASS: Record<string, string> = {
  read: '',
  lost: 'is-alert',
  found: 'is-found',
  system: 'is-system',
}

export default function ActivityFeed({ events, sessionReads, scanning }: ActivityFeedProps) {
  return (
    <section className="panel feed-panel" data-reveal>
      <header className="panel-head">
        <div className="panel-heading">
          <span className="panel-eyebrow">Signal log</span>
          <h2>Tag stream</h2>
        </div>
        <div className="panel-side">
          <span className="mono-muted">{sessionReads} this session</span>
        </div>
      </header>

      <div className="feed-list">
        {events.slice(0, 12).map((event) => (
          <div key={event.id} className={`feed-row ${ROW_CLASS[event.kind] ?? ''}`}>
            <span className="feed-dot" />
            <div className="feed-main">
              <div className="feed-name">{event.name}</div>
              <div className="feed-meta">
                <code>{shortEpc(event.epc)}</code>
                <span className="sep">·</span>
                <span>{event.zone}</span>
              </div>
              {event.message && <div className="feed-note">{event.message}</div>}
            </div>
            <div className="feed-right">
              {event.kind === 'read' || event.kind === 'found' ? (
                <span className={`rssi-chip rssi-${toneForRssi(event.rssi)}`}>
                  {event.rssi} dBm
                </span>
              ) : (
                <span className="rssi-chip">{event.kind === 'lost' ? 'LOST' : 'SYS'}</span>
              )}
              <span className="feed-time">{timeAgo(event.at)}</span>
            </div>
          </div>
        ))}
      </div>

      <footer className="feed-foot">
        <span className="live-word">
          <span className={`pulse ${scanning ? 'is-live' : ''}`} />
          {scanning ? 'Streaming reads' : 'Stream paused'}
        </span>
        <span>EPC GEN2 · 865–868 MHz</span>
      </footer>
    </section>
  )
}
