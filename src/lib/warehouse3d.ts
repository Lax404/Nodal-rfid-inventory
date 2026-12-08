/**
 * Nodal — 3D aisle map.
 *
 * Six shelving bays, one per antenna zone, drawn as a small editorial-scale
 * warehouse: warm board materials, a paper floor and a single soft key light.
 * Every carton is an asset from the live inventory state; a carton whose tag is
 * missing leaves a dashed wireframe in its slot, and each zone carries an
 * antenna mast whose beacon only pulses while that zone's reader is online.
 *
 * Built with three.js (loaded on demand so the dashboard's first paint stays
 * light). The S-K-I-L-L route for this scene is custom geometry that adapts the
 * crate kit's construction logic (proud corner posts, a lid batten, a paper
 * label socket) at an overview detail ladder — nails and plank gaps would be
 * sub-pixel at this viewing distance.
 */
import type { Group, Mesh, Object3D, Texture } from 'three'
import type { Asset, Reader, Zone } from '../types'
import { CATEGORY_COLORS, ZONES } from '../types'

type ThreeNamespace = typeof import('three')

export interface SceneHover {
  kind: 'asset' | 'zone'
  id: string
}

export interface WarehouseSceneOptions {
  host: HTMLElement
  readers: Reader[]
  onHover: (hover: SceneHover | null) => void
  onSelectAsset: (assetId: string) => void
  onUnavailable: () => void
}

export interface WarehouseSceneHandle {
  update: (assets: Asset[], readers: Reader[], scanning: boolean) => void
  highlightZone: (zone: Zone | null) => void
  resetView: () => void
  dispose: () => void
}

const BAY_WIDTH = 1.78
const BAY_DEPTH = 0.72
const SHELF_LEVELS = [0.52, 1.0, 1.48, 1.96]
const SHELF_THICKNESS = 0.045
const CRATE_COLUMNS = [-0.69, -0.23, 0.23, 0.69]
export const BAY_CAPACITY = SHELF_LEVELS.length * CRATE_COLUMNS.length

const INK = '#201a14'

function slotFor(index: number) {
  const shelf = Math.floor(index / CRATE_COLUMNS.length)
  const column = index % CRATE_COLUMNS.length
  return {
    x: CRATE_COLUMNS[column],
    y: SHELF_LEVELS[shelf] + SHELF_THICKNESS / 2,
  }
}

function crateHeight(quantity: number) {
  // Log scale keeps a 120-unit pallet from towering over a single unit, while
  // the stack still reads as "more stock" at a glance.
  return 0.2 + Math.min(0.24, Math.log10(quantity + 1) * 0.16)
}

function jitteredColor(THREE: ThreeNamespace, hex: string, seed: string) {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  const color = new THREE.Color(hex)
  const hue = { h: 0, s: 0, l: 0 }
  color.getHSL(hue)
  color.setHSL(
    hue.h + (((hash >>> 4) % 100) / 100 - 0.5) * 0.02,
    Math.min(1, hue.s * 1.02),
    Math.min(0.92, hue.l + ((((hash >>> 12) % 100) / 100 - 0.5) * 0.09)),
  )
  return color
}

function makePlaqueTexture(
  THREE: ThreeNamespace,
  zone: Zone,
  reader: Reader | undefined,
): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const context = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  if (!context) return texture

  const paint = () => {
    context.fillStyle = '#f6efdf'
    context.fillRect(0, 0, 512, 128)
    context.strokeStyle = 'rgba(32,26,20,0.28)'
    context.lineWidth = 3
    context.strokeRect(7, 7, 498, 114)

    context.textBaseline = 'middle'
    context.fillStyle = INK
    context.font = '600 42px "Plus Jakarta Sans", system-ui, sans-serif'
    context.fillText(zone, 28, 48)

    context.fillStyle = 'rgba(32,26,20,0.55)'
    context.font = '400 24px "JetBrains Mono", ui-monospace, monospace'
    const sub = reader ? `${reader.name} · ${reader.serial}` : 'NO READER ASSIGNED'
    context.fillText(sub.toUpperCase(), 28, 92)
    texture.needsUpdate = true
  }

  paint()
  // The webfonts may not be ready on the first paint; redraw once they are so
  // the plaques carry the same type as the rest of the page.
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(paint).catch(() => undefined)
  }
  return texture
}

function makeLabelTexture(THREE: ThreeNamespace): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 48
  const context = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  if (!context) return texture
  context.fillStyle = '#f7f1e3'
  context.fillRect(0, 0, 128, 48)
  context.fillStyle = 'rgba(32,26,20,0.86)'
  const widths = [3, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 2]
  widths.forEach((weight, index) => {
    context.fillRect(9 + index * 6, 10, weight, 20)
  })
  context.fillStyle = 'rgba(194,94,58,0.9)'
  context.fillRect(9, 36, 34, 3)
  texture.needsUpdate = true
  return texture
}

function makeSweepTexture(THREE: ThreeNamespace): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 256
  const context = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  if (!context) return texture
  const gradient = context.createLinearGradient(0, 0, 0, 256)
  gradient.addColorStop(0, 'rgba(216,184,126,0)')
  gradient.addColorStop(0.42, 'rgba(216,184,126,0.42)')
  gradient.addColorStop(0.5, 'rgba(246,239,223,0.9)')
  gradient.addColorStop(0.58, 'rgba(216,184,126,0.42)')
  gradient.addColorStop(1, 'rgba(216,184,126,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 256)
  // Soften the two ends so the sweep reads as light, not as a glowing plank.
  const fade = context.createLinearGradient(0, 0, 64, 0)
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(0.2, 'rgba(0,0,0,1)')
  fade.addColorStop(0.8, 'rgba(0,0,0,1)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  context.globalCompositeOperation = 'destination-in'
  context.fillStyle = fade
  context.fillRect(0, 0, 64, 256)
  context.globalCompositeOperation = 'source-over'
  texture.needsUpdate = true
  return texture
}

function makeFloorAlpha(THREE: ThreeNamespace): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  if (!context) return texture
  const gradient = context.createRadialGradient(128, 128, 10, 128, 128, 126)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(0.62, '#ffffff')
  gradient.addColorStop(1, '#000000')
  context.fillStyle = gradient
  context.fillRect(0, 0, 256, 256)
  texture.needsUpdate = true
  return texture
}

const easeOut = (t: number) => 1 - (1 - t) ** 3

export async function createWarehouseScene(
  options: WarehouseSceneOptions,
): Promise<WarehouseSceneHandle | null> {
  let THREE: ThreeNamespace
  let OrbitControls: typeof import('three/examples/jsm/controls/OrbitControls.js').OrbitControls
  try {
    THREE = await import('three')
    ;({ OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js'))
  } catch {
    options.onUnavailable()
    return null
  }

  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const host = options.host
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  host.appendChild(canvas)

  let renderer: import('three').WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
  } catch {
    canvas.remove()
    options.onUnavailable()
    return null
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.075
  controls.enablePan = false
  controls.rotateSpeed = 0.62
  controls.zoomSpeed = 0.7
  controls.minDistance = 4.5
  controls.maxDistance = 22
  controls.minPolarAngle = 0.22
  controls.maxPolarAngle = 1.34
  controls.target.set(0, 1.05, 0)

  /* ---------- light ---------- */

  const hemi = new THREE.HemisphereLight(0xfaf2e1, 0xa4917a, 1.7)
  scene.add(hemi)

  const key = new THREE.DirectionalLight(0xfff3e0, 1.62)
  key.position.set(5.4, 8.6, 6.4)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.left = -8
  key.shadow.camera.right = 8
  key.shadow.camera.top = 7.5
  key.shadow.camera.bottom = -6.5
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 26
  key.shadow.bias = -0.0007
  key.shadow.normalBias = 0.022
  key.shadow.camera.updateProjectionMatrix()
  scene.add(key)

  const fill = new THREE.DirectionalLight(0xd6e0d8, 0.52)
  fill.position.set(-6.2, 3.6, -4.4)
  scene.add(fill)

  const warmth = new THREE.PointLight(0xe0c48b, 4.5, 16, 2)
  warmth.position.set(-1.4, 4.2, 4.2)
  scene.add(warmth)

  /* ---------- floor ---------- */

  const floorAlpha = makeFloorAlpha(THREE)
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(9.4, 72),
    new THREE.MeshStandardMaterial({
      color: '#f5ecdc',
      roughness: 1,
      metalness: 0,
      transparent: true,
      alphaMap: floorAlpha,
    }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const gridPositions: number[] = []
  for (let i = -6; i <= 6; i += 0.75) {
    gridPositions.push(i, 0, -6, i, 0, 6)
    gridPositions.push(-6, 0, i, 6, 0, i)
  }
  const gridGeometry = new THREE.BufferGeometry()
  gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(gridPositions, 3))
  const grid = new THREE.LineSegments(
    gridGeometry,
    new THREE.LineBasicMaterial({ color: new THREE.Color(INK), transparent: true, opacity: 0.055 }),
  )
  grid.position.y = 0.004
  scene.add(grid)

  /* ---------- shared materials ---------- */

  const materials = {
    frame: new THREE.MeshStandardMaterial({ color: '#5d4c3a', roughness: 0.7, metalness: 0.06 }),
    shelf: new THREE.MeshStandardMaterial({ color: '#e7dcc7', roughness: 0.92 }),
    slab: new THREE.MeshStandardMaterial({ color: '#d9cbb1', roughness: 0.96 }),
    back: new THREE.MeshStandardMaterial({
      color: '#f7f0e1',
      roughness: 1,
      side: THREE.DoubleSide,
    }),
    rail: new THREE.MeshStandardMaterial({ color: '#37302a', roughness: 0.62 }),
    mast: new THREE.MeshStandardMaterial({ color: '#40382e', roughness: 0.58, metalness: 0.14 }),
    edge: new THREE.LineBasicMaterial({ color: new THREE.Color(INK), transparent: true, opacity: 0.16 }),
    ghostEdge: new THREE.LineBasicMaterial({
      color: new THREE.Color('#c25e3a'),
      transparent: true,
      opacity: 0.62,
    }),
    ghostFill: new THREE.MeshBasicMaterial({
      color: new THREE.Color('#c25e3a'),
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
    }),
    outline: new THREE.LineBasicMaterial({
      color: new THREE.Color('#5f7058'),
      transparent: true,
      opacity: 0.55,
    }),
    beaconOn: new THREE.MeshStandardMaterial({
      color: '#e6c489',
      emissive: new THREE.Color('#d8b87e'),
      emissiveIntensity: 1.4,
      roughness: 0.4,
    }),
    halo: new THREE.MeshBasicMaterial({
      color: new THREE.Color('#d8b87e'),
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  }

  const labelTexture = makeLabelTexture(THREE)
  const labelMaterial = new THREE.MeshBasicMaterial({ map: labelTexture, toneMapped: false })

  /* ---------- bays ---------- */

  interface BayRecord {
    zone: Zone
    group: Group
    hitbox: Mesh
    outline: import('three').LineSegments
    beacon: Mesh
    halo: Mesh
    online: boolean
    phase: number
  }

  const bays: BayRecord[] = []
  const root = new THREE.Group()
  scene.add(root)

  const postGeometry = new THREE.BoxGeometry(0.055, 2.5, 0.055)
  const shelfGeometry = new THREE.BoxGeometry(BAY_WIDTH, SHELF_THICKNESS, BAY_DEPTH)
  const backGeometry = new THREE.BoxGeometry(BAY_WIDTH - 0.06, 2.36, 0.02)
  const slabGeometry = new THREE.BoxGeometry(BAY_WIDTH + 0.2, 0.07, BAY_DEPTH + 0.1)
  const railGeometry = new THREE.BoxGeometry(BAY_WIDTH + 0.08, 0.1, 0.07)
  const mastGeometry = new THREE.CylinderGeometry(0.028, 0.028, 2.92, 10)
  const beaconGeometry = new THREE.SphereGeometry(0.078, 18, 12)
  const haloGeometry = new THREE.RingGeometry(0.17, 0.235, 40)
  const plaqueGeometry = new THREE.PlaneGeometry(1.18, 0.295)
  const hitboxGeometry = new THREE.BoxGeometry(BAY_WIDTH + 0.24, 2.9, BAY_DEPTH + 0.26)
  const outlineGeometry = new THREE.EdgesGeometry(
    new THREE.BoxGeometry(BAY_WIDTH + 0.26, 2.78, BAY_DEPTH + 0.3),
  )

  ZONES.forEach((zone, index) => {
    const column = (index % 3) - 1
    const row = Math.floor(index / 3)
    const x = column * 3.4
    const z = row === 0 ? 2.25 : -2.25
    const yaw = -column * 0.08

    const group = new THREE.Group()
    group.position.set(x, 0, z)
    group.rotation.y = yaw
    root.add(group)

    const slab = new THREE.Mesh(slabGeometry, materials.slab)
    slab.position.y = 0.035
    slab.receiveShadow = true
    group.add(slab)

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeometry, materials.frame)
        post.position.set(
          sx * (BAY_WIDTH / 2 - 0.035),
          1.25,
          sz * (BAY_DEPTH / 2 - 0.035),
        )
        post.castShadow = true
        post.receiveShadow = true
        group.add(post)
      }
    }

    for (const level of SHELF_LEVELS) {
      const shelf = new THREE.Mesh(shelfGeometry, materials.shelf)
      shelf.position.set(0, level, 0)
      shelf.castShadow = true
      shelf.receiveShadow = true
      group.add(shelf)
    }

    const back = new THREE.Mesh(backGeometry, materials.back)
    back.position.set(0, 1.2, -BAY_DEPTH / 2 + 0.02)
    back.receiveShadow = true
    group.add(back)

    const rail = new THREE.Mesh(railGeometry, materials.rail)
    rail.position.set(0, 2.56, BAY_DEPTH / 2 - 0.02)
    rail.castShadow = true
    group.add(rail)

    const plaque = new THREE.Mesh(
      plaqueGeometry,
      new THREE.MeshBasicMaterial({
        map: makePlaqueTexture(
          THREE,
          zone,
          options.readers.find((reader) => reader.zone === zone),
        ),
        toneMapped: false,
      }),
    )
    plaque.position.set(0, 2.56, BAY_DEPTH / 2 + 0.02)
    group.add(plaque)

    const mast = new THREE.Mesh(mastGeometry, materials.mast)
    mast.position.set(BAY_WIDTH / 2 + 0.02, 1.46, -BAY_DEPTH / 2 + 0.06)
    mast.castShadow = true
    group.add(mast)

    const beacon = new THREE.Mesh(beaconGeometry, materials.beaconOn.clone())
    beacon.position.set(BAY_WIDTH / 2 + 0.02, 2.96, -BAY_DEPTH / 2 + 0.06)
    group.add(beacon)

    const halo = new THREE.Mesh(haloGeometry, materials.halo.clone())
    halo.rotation.x = -Math.PI / 2
    halo.position.set(BAY_WIDTH / 2 + 0.02, 0.08, -BAY_DEPTH / 2 + 0.06)
    group.add(halo)

    const hitbox = new THREE.Mesh(
      hitboxGeometry,
      new THREE.MeshBasicMaterial({ visible: false, depthWrite: false }),
    )
    hitbox.position.y = 1.45
    hitbox.userData.zone = zone
    group.add(hitbox)

    const outline = new THREE.LineSegments(outlineGeometry, materials.outline.clone())
    outline.position.y = 1.39
    outline.visible = false
    group.add(outline)

    bays.push({ zone, group, hitbox, outline, beacon, halo, online: false, phase: index * 0.7 })
  })

  /* ---------- cartons ---------- */

  interface CrateRecord {
    group: Group
    body: Mesh
    lid: Mesh
    edges: import('three').LineSegments
    label: Mesh
    zone: Zone
  }

  const crateGeometry = new THREE.BoxGeometry(0.36, 1, 0.36)
  const lidGeometry = new THREE.BoxGeometry(0.375, 0.035, 0.375)
  const crateEdges = new THREE.EdgesGeometry(crateGeometry)
  const labelPlane = new THREE.PlaneGeometry(0.24, 0.09)
  const crates = new Map<string, CrateRecord>()

  function createCrate(asset: Asset): CrateRecord {
    const group = new THREE.Group()
    const tint = jitteredColor(THREE, CATEGORY_COLORS[asset.category], asset.id)
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: tint,
      roughness: 0.78,
      metalness: 0.02,
    })
    const lidMaterial = new THREE.MeshStandardMaterial({
      color: tint.clone().offsetHSL(0, -0.02, 0.07),
      roughness: 0.86,
    })

    const body = new THREE.Mesh(crateGeometry, bodyMaterial)
    body.position.y = 0.5
    body.castShadow = true
    body.receiveShadow = true
    body.userData.assetId = asset.id
    group.add(body)

    const lid = new THREE.Mesh(lidGeometry, lidMaterial)
    lid.position.y = 1.008
    lid.castShadow = true
    lid.userData.assetId = asset.id
    group.add(lid)

    const edges = new THREE.LineSegments(crateEdges, materials.edge)
    edges.position.y = 0.5
    group.add(edges)

    // Missing tag: the slot keeps a wireframe and a faint clay wash so the gap
    // reads as "not read", not as "never stocked".
    const ghostEdge = new THREE.LineSegments(crateEdges, materials.ghostEdge)
    ghostEdge.position.y = 0.5
    ghostEdge.visible = false
    ghostEdge.userData.assetId = asset.id
    group.add(ghostEdge)

    const ghostFill = new THREE.Mesh(crateGeometry, materials.ghostFill)
    ghostFill.position.y = 0.5
    ghostFill.visible = false
    ghostFill.userData.assetId = asset.id
    group.add(ghostFill)

    group.userData.ghost = [ghostEdge, ghostFill]

    // The label is parented to the bay, not to this group: the group is scaled
    // in Y to stack stock, and a scaled child would stretch its type.
    const label = new THREE.Mesh(labelPlane, labelMaterial)
    label.position.set(0, 0, 0.186)

    group.userData.assetId = asset.id

    return { group, body, lid, edges, label, zone: asset.zone }
  }

  /* ---------- scanning sweep ---------- */

  const sweepTexture = makeSweepTexture(THREE)
  const sweep = new THREE.Group()
  sweep.visible = false
  scene.add(sweep)

  const sweepFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 1.15),
    new THREE.MeshBasicMaterial({
      map: sweepTexture,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  sweepFloor.rotation.x = -Math.PI / 2
  sweepFloor.position.y = 0.02
  sweep.add(sweepFloor)

  const sweepCurtain = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 1.9),
    new THREE.MeshBasicMaterial({
      map: sweepTexture,
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  sweepCurtain.position.y = 0.95
  sweep.add(sweepCurtain)

  /* ---------- camera framing ---------- */

  let interacted = false
  controls.addEventListener('start', () => {
    interacted = true
  })

  const homePosition = new THREE.Vector3()
  const homeTarget = new THREE.Vector3()
  const direction = new THREE.Vector3(0.52, 0.66, 1).normalize()

  function frameScene() {
    // Fit by projecting the layout's corners into the intended camera basis:
    // a bounding-sphere fit either crops the raised rows or strands the scene
    // in the middle of a wide panel.
    // Fit the layout's own footprint, not the hitboxes and outline helpers that
    // also live in the group, and not a bounding sphere that would strand the
    // scene in the middle of a wide panel.
    const box = new THREE.Box3(
      new THREE.Vector3(-4.45, 0, -2.85),
      new THREE.Vector3(4.45, 2.85, 2.85),
    )
    const center = box.getCenter(new THREE.Vector3())
    const forward = direction.clone().normalize().negate()
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize()
    const up = new THREE.Vector3().crossVectors(forward, right).normalize()
    const tanVertical = Math.tan((camera.fov * Math.PI) / 360)
    const tanHorizontal = tanVertical * camera.aspect

    const corners: import('three').Vector3[] = []
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          corners.push(new THREE.Vector3(x, y, z))
        }
      }
    }

    let distance = 0
    for (const corner of corners) {
      const offset = corner.sub(center)
      const depth = offset.dot(forward)
      distance = Math.max(
        distance,
        Math.abs(offset.dot(right)) / tanHorizontal - depth,
        Math.abs(offset.dot(up)) / tanVertical - depth,
      )
    }
    distance *= 1.03

    homeTarget.copy(center)
    homeTarget.y = 1.05
    homePosition.copy(direction).multiplyScalar(distance).add(center)
    camera.position.copy(homePosition)
    controls.target.copy(homeTarget)
    controls.update()
  }

  let tween:
    | { from: import('three').Vector3; to: import('three').Vector3; t: number }
    | null = null

  function resetView() {
    tween = {
      from: camera.position.clone(),
      to: homePosition.clone(),
      t: 0,
    }
  }

  /* ---------- sizing ---------- */

  function resize() {
    const width = host.clientWidth || 1
    const height = host.clientHeight || 1
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (!interacted) frameScene()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  frameScene()

  /* ---------- pointer ---------- */

  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  let hover: SceneHover | null = null
  let pickCrates: Mesh[] = []
  let down: { x: number; y: number } | null = null

  function setHover(next: SceneHover | null) {
    const same =
      (hover === null && next === null) ||
      (hover && next && hover.kind === next.kind && hover.id === next.id)
    if (same) return
    hover = next
    if (next?.kind === 'zone') {
      bays.forEach((bay) => {
        bay.outline.visible = bay.zone === next.id
      })
    } else {
      bays.forEach((bay) => {
        bay.outline.visible = false
      })
    }
    host.classList.toggle('is-over-crate', next?.kind === 'asset')
    options.onHover(next)
  }

  function parsePointer(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(pointer, camera)
  }

  // The bay hitbox encloses its cartons, so its front face is always nearer
  // than the cartons it contains. Crate hits therefore win unless they belong
  // to a bay further down the ray (a back-row crate seen between two bays).
  function resolveHit(): SceneHover | null {
    const crate = raycaster.intersectObjects(pickCrates, false)[0]
    const zone = raycaster.intersectObjects(
      bays.map((bay) => bay.hitbox),
      false,
    )[0]

    if (crate && (!zone || crate.distance < zone.distance + 1.1)) {
      const assetId = crate.object.userData.assetId as string | undefined
      if (assetId) return { kind: 'asset', id: assetId }
    }
    if (zone) {
      const zoneId = zone.object.userData.zone as Zone | undefined
      if (zoneId) return { kind: 'zone', id: zoneId }
    }
    return null
  }

  function onPointerMove(event: PointerEvent) {
    if (event.buttons !== 0) return
    parsePointer(event)
    setHover(resolveHit())
  }

  function onPointerDown(event: PointerEvent) {
    down = { x: event.clientX, y: event.clientY }
  }

  function onPointerUp(event: PointerEvent) {
    if (!down) return
    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y)
    down = null
    if (moved > 5) return
    parsePointer(event)
    const hit = resolveHit()
    if (hit?.kind === 'asset') options.onSelectAsset(hit.id)
  }

  function onPointerLeave() {
    setHover(null)
  }

  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointerleave', onPointerLeave)

  /* ---------- live state ---------- */

  let scanning = false

  function update(assets: Asset[], readers: Reader[], nextScanning: boolean) {
    scanning = nextScanning
    sweep.visible = scanning && !reduceMotion

    for (const bay of bays) {
      const reader = readers.find((item) => item.zone === bay.zone)
      const online = Boolean(reader?.online)
      bay.online = online
      const beaconMaterial = bay.beacon.material as import('three').MeshStandardMaterial
      beaconMaterial.color.set(online ? '#e6c489' : '#9c8f7c')
      beaconMaterial.emissive.set(online ? '#d8b87e' : '#4a4034')
      beaconMaterial.emissiveIntensity = online ? 1.4 : 0.22
      bay.beacon.scale.setScalar(1)
      bay.halo.visible = online
    }

    const grouped = new Map<Zone, Asset[]>()
    for (const asset of assets) {
      const list = grouped.get(asset.zone)
      if (list) list.push(asset)
      else grouped.set(asset.zone, [asset])
    }

    const nextPickCrates: Mesh[] = []
    const live = new Set<string>()

    for (const bay of bays) {
      const list = (grouped.get(bay.zone) ?? [])
        .slice()
        .sort((a, b) => a.id.localeCompare(b.id))
        .slice(0, BAY_CAPACITY)

      list.forEach((asset, index) => {
        let crate = crates.get(asset.id)
        if (!crate) {
          crate = createCrate(asset)
          crates.set(asset.id, crate)
        }
        if (crate.group.parent !== bay.group) bay.group.add(crate.group)
        crate.zone = bay.zone
        if (crate.label.parent !== bay.group) bay.group.add(crate.label)
        live.add(asset.id)

        const slot = slotFor(index)
        const height = crateHeight(asset.quantity)
        const present = asset.status === 'present'

        crate.group.position.set(slot.x, slot.y, 0.015)
        crate.group.scale.set(1, height, 1)
        crate.label.position.set(slot.x, slot.y + height * 0.52, 0.186)
        crate.label.visible = present

        const ghost = crate.group.userData.ghost as Object3D[]
        ghost.forEach((part) => {
          part.visible = !present
        })
        // A missing tag leaves only its wireframe: the carton, its lid and its
        // silhouette lines all go, so nothing floats in a cleared slot.
        crate.body.visible = present
        crate.lid.visible = present
        crate.edges.visible = present

        if (present) nextPickCrates.push(crate.body)
      })
    }

    // Park cartons that are deleted, or pushed past a bay's capacity.
    crates.forEach((crate, assetId) => {
      const active = live.has(assetId)
      crate.group.visible = active
      crate.label.visible = active && crate.body.visible
    })

    pickCrates = nextPickCrates
  }

  function highlightZone(zone: Zone | null) {
    bays.forEach((bay) => {
      bay.outline.visible = zone === bay.zone
    })
  }

  /* ---------- loop ---------- */

  const clock = new THREE.Clock()
  let frame = 0
  let disposed = false

  function tick() {
    if (disposed) return
    frame = requestAnimationFrame(tick)
    const delta = Math.min(clock.getDelta(), 0.06)
    const elapsed = clock.elapsedTime

    if (tween) {
      tween.t = Math.min(1, tween.t + delta / 0.7)
      camera.position.lerpVectors(tween.from, tween.to, easeOut(tween.t))
      controls.target.lerp(homeTarget, 0.12)
      if (tween.t >= 1) tween = null
    }

    if (!reduceMotion) {
      for (const bay of bays) {
        const material = bay.beacon.material as import('three').MeshStandardMaterial
        if (bay.online) {
          material.emissiveIntensity = 1.15 + Math.sin(elapsed * 2.2 + bay.phase) * 0.45
          const haloMaterial = bay.halo.material as import('three').MeshBasicMaterial
          haloMaterial.opacity = 0.2 + (Math.sin(elapsed * 2.2 + bay.phase) + 1) * 0.06
          bay.beacon.scale.setScalar(1 + Math.sin(elapsed * 2.2 + bay.phase) * 0.05)
        }
      }

      if (scanning) {
        const loop = (elapsed % 7) / 7
        const z = -4.4 + loop * 8.8
        sweep.position.z = z
      }
    }

    controls.update()
    renderer.render(scene, camera)
  }

  tick()

  /* ---------- teardown ---------- */

  function dispose() {
    disposed = true
    cancelAnimationFrame(frame)
    observer.disconnect()
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('pointerleave', onPointerLeave)
    controls.dispose()
    scene.traverse((object) => {
      const asMesh = object as Mesh
      if (asMesh.geometry) asMesh.geometry.dispose()
      const material = asMesh.material as
        | import('three').Material
        | import('three').Material[]
        | undefined
      if (!material) return
      const list = Array.isArray(material) ? material : [material]
      list.forEach((item) => {
        const mapped = item as import('three').MeshStandardMaterial
        mapped.map?.dispose()
        item.dispose()
      })
    })
    labelTexture.dispose()
    sweepTexture.dispose()
    floorAlpha.dispose()
    renderer.dispose()
    canvas.remove()
  }

  return { update, highlightZone, resetView, dispose }
}
