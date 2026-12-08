import { useState } from 'react'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Overview from './components/Overview'
import InventoryView from './components/InventoryView'
import ReadersView from './components/ReadersView'
import AuditView from './components/AuditView'
import AssetDrawer from './components/AssetDrawer'
import AddAssetModal from './components/AddAssetModal'
import { useInventory } from './state/useInventory'
import { useReveal } from './hooks/useReveal'
import { downloadAssetsCsv } from './lib/format'
import type { Asset } from './types'

type View = 'overview' | 'inventory' | 'readers' | 'audit'

export default function App() {
  const { state, dispatch, derived } = useInventory()
  const [view, setView] = useState<View>('overview')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  useReveal(view)

  const selected = state.assets.find((asset) => asset.id === selectedId) ?? null
  const lastReadAt = state.events[0]?.at ?? null

  const openAsset = (asset: Asset) => setSelectedId(asset.id)

  const navigate = (next: View) => {
    setView(next)
    setSelectedId(null)
  }

  const resetDemo = () => {
    const confirmed = window.confirm(
      'Reset the demo workspace to its seeded inventory? Local edits will be cleared.',
    )
    if (!confirmed) return
    dispatch({ type: 'reset' })
    setSelectedId(null)
    setAdding(false)
  }

  const handleSave = (id: string, patch: Partial<Asset>) => {
    dispatch({ type: 'updateAsset', id, patch })
  }

  const handleDelete = (id: string) => {
    dispatch({ type: 'deleteAsset', id })
    setSelectedId(null)
  }

  const handleCreate = (asset: Asset) => {
    dispatch({ type: 'addAsset', asset })
    setAdding(false)
    setView('inventory')
    setSelectedId(asset.id)
  }

  const overviewProps = {
    state,
    present: derived.present,
    missing: derived.missing,
    lowStock: derived.lowStock,
    onlineReaders: derived.onlineReaders.length,
    avgRssi: derived.avgRssi,
    signalHealth: derived.signalHealth,
    readsDelta: derived.readsDelta,
    onOpenAsset: openAsset,
    onLocate: (id: string) => dispatch({ type: 'locate', id }),
    onRate: (value: number) => dispatch({ type: 'setRate', value }),
  }

  return (
    <>
      <div className="app">
        <Sidebar
          view={view}
          onNavigate={navigate}
          assetCount={state.assets.length}
          readerOnline={derived.onlineReaders.length}
          readerTotal={state.readers.length}
          onReset={resetDemo}
        />

        <div className="app-main">
          <Topbar
            scanning={state.scanning}
            scanRate={state.scanRate}
            lastReadAt={lastReadAt}
            readsToday={state.readsToday}
            onToggleScan={() => dispatch({ type: 'setScanning', value: !state.scanning })}
            onScan={() => dispatch({ type: 'tick', manual: true })}
          />

          <main className="content">
            {view === 'overview' && <Overview {...overviewProps} />}

            {view === 'inventory' && (
              <InventoryView
                assets={state.assets}
                onOpenAsset={openAsset}
                onAdd={() => setAdding(true)}
                onExport={() => downloadAssetsCsv(state.assets)}
              />
            )}

            {view === 'readers' && (
              <ReadersView
                readers={state.readers}
                assets={state.assets}
                events={state.events}
                scanning={state.scanning}
                readsToday={state.readsToday}
                onToggleScan={() => dispatch({ type: 'setScanning', value: !state.scanning })}
                onScan={() => dispatch({ type: 'tick', manual: true })}
                onToggleReader={(id) => dispatch({ type: 'toggleReader', id })}
                onPower={(id, value) => dispatch({ type: 'setReaderPower', id, value })}
              />
            )}

            {view === 'audit' && (
              <AuditView
                assets={state.assets}
                onOpenAsset={openAsset}
                onReconcile={(zone, found) =>
                  dispatch({ type: 'reconcileAudit', zone, found })
                }
              />
            )}
          </main>
        </div>
      </div>

      <AssetDrawer
        asset={selected}
        onClose={() => setSelectedId(null)}
        onSave={handleSave}
        onLocate={(id) => dispatch({ type: 'locate', id })}
        onDelete={handleDelete}
      />

      <AddAssetModal
        open={adding}
        onClose={() => setAdding(false)}
        onCreate={handleCreate}
      />
    </>
  )
}
