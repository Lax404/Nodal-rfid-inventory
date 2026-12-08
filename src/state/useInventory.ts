import { useEffect, useMemo, useReducer } from 'react'
import { createInitialState } from '../seed'
import type { Asset, InventoryState, ScanEvent, Zone } from '../types'

const STORAGE_KEY = 'nodal.rfid.inventory.v1'

type Action =
  | { type: 'tick'; manual?: boolean }
  | { type: 'setScanning'; value: boolean }
  | { type: 'setRate'; value: number }
  | { type: 'toggleReader'; id: string }
  | { type: 'setReaderPower'; id: string; value: number }
  | { type: 'locate'; id: string }
  | { type: 'addAsset'; asset: Asset }
  | { type: 'updateAsset'; id: string; patch: Partial<Asset> }
  | { type: 'deleteAsset'; id: string }
  | {
      type: 'reconcileAudit'
      zone: Zone | 'all'
      found: { id: string; rssi: number }[]
    }
  | { type: 'reset' }

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function pushEvents(events: ScanEvent[], next: ScanEvent[]): ScanEvent[] {
  return [...next, ...events].slice(0, 90)
}

function tick(state: InventoryState, manual: boolean): InventoryState {
  const onlineReaders = state.readers.filter((reader) => reader.online)
  if (onlineReaders.length === 0) return state

  const present = state.assets.filter((asset) => asset.status === 'present')
  if (present.length === 0) return state

  const clock = Date.now()
  const reader = onlineReaders[Math.floor(Math.random() * onlineReaders.length)]
  const inZone = present.filter((asset) => asset.zone === reader.zone)
  const pool = [...(inZone.length >= 2 ? inZone : present)]
  const count = Math.min(
    manual ? 5 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 3),
    pool.length,
  )

  // Fisher–Yates so each scan samples a believable spread of tags.
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }

  const readPool = pool.slice(0, count)
  const readIds = new Set(readPool.map((asset) => asset.id))
  const freshReads: ScanEvent[] = readPool.map((asset, index) => ({
    id: `evt-${clock}-${asset.id}-${index}`,
    kind: 'read',
    assetId: asset.id,
    epc: asset.epc,
    name: asset.name,
    zone: asset.zone,
    rssi: Math.round(randomBetween(-34, -78)),
    at: clock,
  }))
  const readRssi = new Map(freshReads.map((event) => [event.assetId, event.rssi]))

  let assets = state.assets.map((asset) =>
    readIds.has(asset.id)
      ? {
          ...asset,
          status: 'present' as const,
          lastSeen: clock,
          rssi: readRssi.get(asset.id) ?? asset.rssi,
        }
      : asset,
  )

  const extraEvents: ScanEvent[] = []

  // A tag occasionally leaves the field entirely.
  if (Math.random() < (manual ? 0 : 0.022)) {
    const candidates = assets.filter(
      (asset) => asset.status === 'present' && !readIds.has(asset.id),
    )
    if (candidates.length > 2) {
      const lost = candidates[Math.floor(Math.random() * candidates.length)]
      assets = assets.map((asset) =>
        asset.id === lost.id ? { ...asset, status: 'missing' } : asset,
      )
      extraEvents.push({
        id: `evt-lost-${clock}`,
        kind: 'lost',
        assetId: lost.id,
        epc: lost.epc,
        name: lost.name,
        zone: lost.zone,
        rssi: lost.rssi,
        at: clock,
        message: `No heartbeat · ${reader.name}`,
      })
    }
  }

  // ...and now and then a missing tag re-appears by itself.
  if (Math.random() < (manual ? 0.25 : 0.06)) {
    const missing = assets.filter((asset) => asset.status === 'missing')
    if (missing.length > 0) {
      const found = missing[Math.floor(Math.random() * missing.length)]
      const foundRssi = Math.round(randomBetween(-38, -66))
      assets = assets.map((asset) =>
        asset.id === found.id
          ? {
              ...asset,
              status: 'present',
              lastSeen: clock,
              rssi: foundRssi,
            }
          : asset,
      )
      extraEvents.push({
        id: `evt-found-${clock}`,
        kind: 'found',
        assetId: found.id,
        epc: found.epc,
        name: found.name,
        zone: found.zone,
        rssi: foundRssi,
        at: clock,
        message: 'Reacquired by antenna sweep',
      })
    }
  }

  const history = [...state.history]
  history[history.length - 1] = Math.max(0, history[history.length - 1] + freshReads.length)

  return {
    ...state,
    assets,
    events: pushEvents(state.events, [...extraEvents, ...freshReads]),
    readsToday: state.readsToday + freshReads.length,
    history,
    sessionReads: state.sessionReads + freshReads.length,
    lastTickAt: clock,
  }
}

function reducer(state: InventoryState, action: Action): InventoryState {
  switch (action.type) {
    case 'tick':
      return tick(state, Boolean(action.manual))

    case 'setScanning':
      return { ...state, scanning: action.value }

    case 'setRate':
      return { ...state, scanRate: action.value }

    case 'toggleReader': {
      const reader = state.readers.find((item) => item.id === action.id)
      if (!reader) return state
      const online = !reader.online
      const event: ScanEvent = {
        id: `evt-reader-${Date.now()}`,
        kind: 'system',
        assetId: reader.id,
        epc: reader.serial,
        name: reader.name,
        zone: reader.zone,
        rssi: 0,
        at: Date.now(),
        message: online ? 'Antenna array back online' : 'Antenna array taken offline',
      }
      return {
        ...state,
        readers: state.readers.map((item) =>
          item.id === action.id ? { ...item, online } : item,
        ),
        events: pushEvents(state.events, [event]),
      }
    }

    case 'setReaderPower':
      return {
        ...state,
        readers: state.readers.map((item) =>
          item.id === action.id
            ? { ...item, power: Math.min(100, Math.max(20, action.value)) }
            : item,
        ),
      }

    case 'locate': {
      const asset = state.assets.find((item) => item.id === action.id)
      if (!asset) return state
      const clock = Date.now()
      const event: ScanEvent = {
        id: `evt-locate-${clock}`,
        kind: 'found',
        assetId: asset.id,
        epc: asset.epc,
        name: asset.name,
        zone: asset.zone,
        rssi: -39,
        at: clock,
        message: 'Located by targeted ping',
      }
      return {
        ...state,
        assets: state.assets.map((item) =>
          item.id === asset.id
            ? { ...item, status: 'present', lastSeen: clock, rssi: -39 }
            : item,
        ),
        events: pushEvents(state.events, [event]),
        readsToday: state.readsToday + 1,
        sessionReads: state.sessionReads + 1,
      }
    }

    case 'addAsset': {
      const clock = Date.now()
      const event: ScanEvent = {
        id: `evt-add-${clock}`,
        kind: 'system',
        assetId: action.asset.id,
        epc: action.asset.epc,
        name: action.asset.name,
        zone: action.asset.zone,
        rssi: 0,
        at: clock,
        message: 'Asset commissioned and encoded',
      }
      return {
        ...state,
        assets: [action.asset, ...state.assets],
        events: pushEvents(state.events, [event]),
      }
    }

    case 'updateAsset': {
      const target = state.assets.find((item) => item.id === action.id)
      if (!target) return state
      return {
        ...state,
        assets: state.assets.map((item) =>
          item.id === action.id ? { ...item, ...action.patch } : item,
        ),
      }
    }

    case 'deleteAsset':
      return {
        ...state,
        assets: state.assets.filter((item) => item.id !== action.id),
        events: state.events.filter((event) => event.assetId !== action.id),
      }

    case 'reconcileAudit': {
      const clock = Date.now()
      const scoped = state.assets.filter(
        (asset) => action.zone === 'all' || asset.zone === action.zone,
      )
      const readings = new Map(action.found.map((item) => [item.id, item.rssi]))
      const assets = state.assets.map((asset) => {
        if (action.zone !== 'all' && asset.zone !== action.zone) return asset
        const rssi = readings.get(asset.id)
        return rssi !== undefined
          ? { ...asset, status: 'present' as const, lastSeen: clock, rssi }
          : { ...asset, status: 'missing' as const }
      })
      const auditedZones = [...new Set(scoped.map((asset) => asset.zone))]
      const events: ScanEvent[] = auditedZones.map((zone, index) => {
        const zoneAssets = scoped.filter((asset) => asset.zone === zone)
        const readCount = zoneAssets.filter((asset) => readings.has(asset.id)).length
        return {
          id: `evt-audit-${clock}-${index}`,
          kind: 'system' as const,
          assetId: `audit-${zone}`,
          epc: 'CYCLE-COUNT',
          name: action.zone === 'all' ? 'All-zone cycle count' : `${zone} cycle count`,
          zone,
          rssi: 0,
          at: clock,
          message: `${readCount}/${zoneAssets.length} tags verified · ${zoneAssets.length - readCount} variance`,
        }
      })
      return {
        ...state,
        assets,
        events: pushEvents(state.events, events),
        readsToday: state.readsToday + action.found.length,
        sessionReads: state.sessionReads + action.found.length,
      }
    }

    case 'reset':
      return createInitialState()

    default:
      return state
  }
}

function loadState(): InventoryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw) as Partial<InventoryState>
    if (!Array.isArray(parsed.assets) || !Array.isArray(parsed.readers)) {
      return createInitialState()
    }
    const base = createInitialState()
    return {
      ...base,
      ...parsed,
      assets: parsed.assets,
      readers: parsed.readers,
      events: Array.isArray(parsed.events) ? parsed.events : base.events,
      history:
        Array.isArray(parsed.history) && parsed.history.length === 24
          ? parsed.history
          : base.history,
      lastTickAt: Date.now(),
    }
  } catch {
    return createInitialState()
  }
}

export function useInventory() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  useEffect(() => {
    if (!state.scanning) return
    const timer = window.setInterval(
      () => dispatch({ type: 'tick' }),
      state.scanRate,
    )
    return () => window.clearInterval(timer)
  }, [state.scanning, state.scanRate])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Persistence is a convenience; scanning keeps working without it.
    }
  }, [state])

  const derived = useMemo(() => {
    const totalUnits = state.assets.reduce((sum, asset) => sum + asset.quantity, 0)
    const present = state.assets.filter((asset) => asset.status === 'present')
    const missing = state.assets.filter((asset) => asset.status === 'missing')
    const lowStock = state.assets
      .filter((asset) => asset.status === 'present' && asset.quantity <= asset.minQty)
      .sort((a, b) => a.quantity / Math.max(1, a.minQty) - b.quantity / Math.max(1, b.minQty))
    const onlineReaders = state.readers.filter((reader) => reader.online)
    const trendingReads = state.history.slice(-6).reduce((sum, value) => sum + value, 0)
    const priorReads = state.history.slice(-12, -6).reduce((sum, value) => sum + value, 0)
    const readsDelta =
      priorReads > 0 ? ((trendingReads - priorReads) / priorReads) * 100 : 0
    const avgRssi = present.length
      ? present.reduce((sum, asset) => sum + asset.rssi, 0) / present.length
      : 0
    const signalHealth = Math.min(
      99.9,
      Math.max(0, 100 + avgRssi * 0.8 + (onlineReaders.length / state.readers.length) * 8),
    )

    return {
      totalUnits,
      present,
      missing,
      lowStock,
      onlineReaders,
      readsDelta,
      avgRssi,
      signalHealth,
    }
  }, [state])

  return { state, dispatch, derived }
}

export type InventoryApi = ReturnType<typeof useInventory>
