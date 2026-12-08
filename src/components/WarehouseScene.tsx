import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowsClockwise, Cube } from '@phosphor-icons/react'
import type { CSSProperties } from 'react'
import type { Asset, Reader, Zone } from '../types'
import { CATEGORIES, CATEGORY_COLORS, ZONES } from '../types'
import { formatInt } from '../lib/format'
import type { SceneHover, WarehouseSceneHandle } from '../lib/warehouse3d'
import { BAY_CAPACITY, createWarehouseScene } from '../lib/warehouse3d'

interface WarehouseSceneProps {
  assets: Asset[]
  readers: Reader[]
  scanning: boolean
  onOpenAsset: (asset: Asset) => void
}

export default function WarehouseScene({
  assets,
  readers,
  scanning,
  onOpenAsset,
}: WarehouseSceneProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const handleRef = useRef<WarehouseSceneHandle | null>(null)
  const [hover, setHover] = useState<SceneHover | null>(null)
  const [failed, setFailed] = useState(false)

  // Latest props for callbacks that outlive a render (three owns the pointer).
  const assetsRef = useRef(assets)
  assetsRef.current = assets
  const onOpenAssetRef = useRef(onOpenAsset)
  onOpenAssetRef.current = onOpenAsset
  const readersRef = useRef(readers)
  readersRef.current = readers
  const scanningRef = useRef(scanning)
  scanningRef.current = scanning

  useEffect(() => {
    let cancelled = false

    const boot = async () => {
      const host = hostRef.current
      if (!host) return
      const handle = await createWarehouseScene({
        host,
        readers: readersRef.current,
        onHover: setHover,
        onSelectAsset: (assetId) => {
          const asset = assetsRef.current.find((item) => item.id === assetId)
          if (asset) onOpenAssetRef.current(asset)
        },
        onUnavailable: () => {
          if (!cancelled) setFailed(true)
        },
      })
      if (cancelled) {
        handle?.dispose()
        return
      }
      handleRef.current = handle
      handle?.update(assetsRef.current, readersRef.current, scanningRef.current)
    }

    void boot()

    return () => {
      cancelled = true
      handleRef.current?.dispose()
      handleRef.current = null
    }
  }, [])

  useEffect(() => {
    handleRef.current?.update(assets, readers, scanning)
  }, [assets, readers, scanning])

  const zones = useMemo(
    () =>
      ZONES.map((zone) => {
        const inZone = assets.filter((asset) => asset.zone === zone)
        const present = inZone.filter((asset) => asset.status === 'present').length
        const online = readers.some((reader) => reader.zone === zone && reader.online)
        return {
          zone,
          total: inZone.length,
          present,
          online,
          offShelf: Math.max(0, inZone.length - BAY_CAPACITY),
        }
      }),
    [assets, readers],
  )

  const hoveredAsset =
    hover?.kind === 'asset' ? assets.find((asset) => asset.id === hover.id) : undefined
  const activeZone: Zone | null =
    hover?.kind === 'zone' ? (hover.id as Zone) : (hoveredAsset?.zone ?? null)

  return (
    <section className="panel scene-panel" data-reveal>
      <header className="panel-head">
        <div className="panel-heading">
          <span className="panel-eyebrow">Spatial register</span>
          <h2>Aisle map</h2>
        </div>
        <div className="panel-side">
          <span className="chip chip-quiet">
            <Cube size={11} weight="light" />
            {ZONES.length} zones
          </span>
          <span className={`chip ${scanning ? 'chip-live' : ''}`}>
            {scanning && <span className="pulse is-live" />}
            {scanning ? 'Sweeping' : 'Paused'}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => handleRef.current?.resetView()}
            aria-label="Reset the 3D view"
            title="Reset view"
          >
            <ArrowsClockwise size={14} weight="light" />
          </button>
        </div>
      </header>

      <div className="scene-body">
        <div
          className="scene-stage"
          ref={hostRef}
          role="img"
          aria-label={`3D aisle map of ${ZONES.length} warehouse zones. Each bay holds cartons coloured by category; empty wireframes mark tags that have not been read.`}
        >
          {failed && (
            <div className="scene-fallback">
              <span className="panel-eyebrow">Renderer unavailable</span>
              <p>
                This browser could not start a WebGL context, so the aisle map is resting.
                The zone register beside it carries the same readings.
              </p>
            </div>
          )}

          <p className="scene-readout" aria-live="polite">
            {hoveredAsset ? (
              <>
                <strong>{hoveredAsset.name}</strong>
                <span>
                  {hoveredAsset.zone} · {formatInt(hoveredAsset.quantity)} units ·{' '}
                  {hoveredAsset.rssi} dBm
                  {hoveredAsset.status === 'missing' ? ' · unread' : ''}
                </span>
              </>
            ) : activeZone ? (
              (() => {
                const zone = zones.find((item) => item.zone === activeZone)
                return (
                  <>
                    <strong>{activeZone}</strong>
                    <span>
                      {zone ? `${zone.present}/${zone.total} present` : 'no tags'} ·{' '}
                      {zone?.online ? 'antenna online' : 'antenna offline'}
                    </span>
                  </>
                )
              })()
            ) : (
              <span>Hover a bay or carton to inspect it</span>
            )}
          </p>

          <span className="scene-hint">Drag to orbit · scroll to zoom · click a carton to open</span>
        </div>

        <aside className="scene-side">
          <div className="scene-side-block">
            <div className="scene-side-head">
              <span>Zone presence</span>
              <span>
                {zones.reduce((sum, zone) => sum + zone.present, 0)}/
                {zones.reduce((sum, zone) => sum + zone.total, 0)}
              </span>
            </div>
            {zones.map((zone) => {
              const percent = zone.total
                ? Math.round((zone.present / zone.total) * 100)
                : 0
              return (
                <div
                  key={zone.zone}
                  className={`scene-zone ${activeZone === zone.zone ? 'is-active' : ''}`}
                  onMouseEnter={() => handleRef.current?.highlightZone(zone.zone)}
                  onMouseLeave={() => handleRef.current?.highlightZone(null)}
                >
                  <div className="scene-zone-top">
                    <span className={`zone-dot ${zone.online ? 'is-online' : ''}`} />
                    <span className="scene-zone-name">{zone.zone}</span>
                    <span className="scene-zone-count">
                      {zone.present}/{zone.total}
                      {zone.offShelf > 0 ? ` · +${zone.offShelf}` : ''}
                    </span>
                  </div>
                  <div className="scene-zone-bar">
                    <span
                      className={percent < 60 ? 'is-low' : ''}
                      style={
                        {
                          '--level': Math.max(zone.total ? percent : 0, zone.total ? 4 : 0) / 100,
                        } as CSSProperties
                      }
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="scene-key">
            {CATEGORIES.map((category) => (
              <div className="scene-key-row" key={category}>
                <span
                  className="scene-key-dot"
                  style={{ background: CATEGORY_COLORS[category] }}
                />
                <span className="scene-key-name">{category}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </section>
  )
}
