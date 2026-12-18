<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { getLoaiHoColor, getLoaiHoLabel } from '../utils/householdTypes'
import { getHouseholdIconUrl } from '../utils/householdIcons'
import {
  OSM_MAX_ZOOM,
  TILE_SOURCES,
  getMapMaxZoom,
} from '../config/mapTiles'
import {
  DEFAULT_BEARING,
  DEFAULT_CENTER,
  DEFAULT_PITCH,
  DEFAULT_ZOOM,
  createBaseMapStyle,
  getCameraView,
  getMapStyle,
} from '../utils/mapStyles'

const props = defineProps({
  households: { type: Array, required: true },
  selectedId: { type: String, default: null },
  focusNonce: { type: Number, default: 0 },
  addMode: { type: Boolean, default: false },
  theme: { type: String, default: 'light' },
  styleId: { type: String, default: 'osm' },
  viewId: { type: String, default: 'oblique' },
  viewNonce: { type: Number, default: 0 },
  /** URL PMTiles tuỳ chọn (ưu tiên hơn VITE_PMTILES_URL) */
  customPmtilesUrl: { type: String, default: '' },
})

const emit = defineEmits([
  'select',
  'clear-selection',
  'map-pick',
  'layer-notice',
  'update:switching',
  'update:viewAnimating',
  'switch-style',
])

const mapContainer = ref(null)
const detailPanel = ref(null)
const showSatelliteHint = ref(false)

let map = null
let markers = []
let popup = null
let ignorePopupClose = false
let opacityRaf = null
let lastErrorAt = 0
let lastErrorKey = ''
let sourceErrorBound = false
let resizeObserver = null
let resizeTimer = null
let lastMapSize = { width: 0, height: 0 }

const LAYER_OSM = TILE_SOURCES.osm.layerId
const LAYER_SAT = TILE_SOURCES.satellite.layerId
const SOURCE_OSM = TILE_SOURCES.osm.sourceId
const SOURCE_SAT = TILE_SOURCES.satellite.sourceId
const DEEP_ZOOM_HINT = 17

function removePopup() {
  if (!popup) return
  ignorePopupClose = true
  popup.remove()
  popup = null
  ignorePopupClose = false
}

function getFocusOffset() {
  if (typeof window === 'undefined') return [0, 0]
  // Mobile: detail sheet covers bottom — keep pin in the visible center above it.
  if (window.matchMedia('(max-width: 860px)').matches) {
    return [0, -Math.round(window.innerHeight * 0.14)]
  }
  // Desktop: detail card sits bottom-right — nudge slightly toward open map area.
  return [-40, -24]
}

function createMarkerElement(household) {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'hh-marker'
  el.style.setProperty('--marker-color', getLoaiHoColor(household.loai_ho))
  el.setAttribute('aria-label', household.chu_ho)
  if (household.id === props.selectedId) {
    el.classList.add('is-active')
  }

  const iconUrl = getHouseholdIconUrl(household.icon)
  el.innerHTML = `
    <span class="hh-marker__pin">
      <img class="hh-marker__icon" src="${iconUrl}" alt="" width="22" height="22" draggable="false" />
    </span>
    <span class="hh-marker__pulse"></span>
  `
  el.addEventListener('click', (event) => {
    event.stopPropagation()
    emit('select', household.id)
  })
  return el
}

function clearMarkers() {
  markers.forEach((marker) => marker.remove())
  markers = []
}

function renderMarkers() {
  if (!map) return
  clearMarkers()
  props.households.forEach((household) => {
    const marker = new maplibregl.Marker({
      element: createMarkerElement(household),
      anchor: 'bottom',
    })
      .setLngLat([household.kinh_do, household.vi_do])
      .addTo(map)
    markers.push(marker)
  })
}

function buildPopupHtml(household) {
  return `
    <div class="hh-popup">
      <p class="hh-popup__name">${household.chu_ho}</p>
      <p class="hh-popup__meta">${household.biet_danh ? `${household.biet_danh} · ` : ''}${household.dia_chi}</p>
      <div class="hh-popup__grid">
        <span>Loại hộ</span><strong>${getLoaiHoLabel(household.loai_ho)}</strong>
        <span>Nhân khẩu</span><strong>${household.so_nhan_khau}</strong>
        <span>Số tầng</span><strong>${household.so_tang}</strong>
        <span>SĐT</span><strong>${household.sdt}</strong>
      </div>
    </div>
  `
}

function applyCameraView(viewId, { announce = true } = {}) {
  if (!map) return

  if (!map.isStyleLoaded()) {
    map.once('load', () => applyCameraView(viewId, { announce }))
    return
  }

  const view = getCameraView(viewId)
  const currentZoom = map.getZoom()
  const cap = getMapMaxZoom(props.styleId)
  const nextZoom =
    view.zoom != null
      ? Math.min(cap, view.zoom)
      : Math.min(cap, Math.max(12, currentZoom + (view.zoomDelta || 0)))

  emit('update:viewAnimating', true)

  const options = {
    pitch: view.pitch,
    bearing: view.bearing,
    zoom: nextZoom,
    duration: 900,
    essential: true,
    easing: (t) => 1 - Math.pow(1 - t, 3),
  }

  if (view.resetCenter && view.center) {
    options.center = view.center
  }

  map.easeTo(options)

  map.once('moveend', () => {
    emit('update:viewAnimating', false)
    if (announce) {
      emit('layer-notice', {
        type: 'info',
        message: `Góc nhìn: ${view.label}`,
      })
    }
  })
}

function flyToHousehold(household) {
  if (!map || !household) return

  const view = getCameraView(props.viewId)
  const pitch = view.id === 'top' ? 45 : Math.max(view.pitch, 45)
  const bearing = view.resetCenter ? -20 : view.bearing
  const targetZoom = Math.min(17.2, getMapMaxZoom(props.styleId))
  const center = [Number(household.kinh_do), Number(household.vi_do)]

  removePopup()
  popup = new maplibregl.Popup({
    offset: 28,
    closeButton: true,
    closeOnClick: false,
    maxWidth: '280px',
    className: 'hh-popup-wrap',
  })
    .setLngLat(center)
    .setHTML(buildPopupHtml(household))
    .addTo(map)

  popup.on('close', () => {
    if (ignorePopupClose) return
    popup = null
    emit('clear-selection')
  })

  // Wait for detail panel layout, then fly so resize doesn't cancel the camera.
  nextTick(() => {
    requestAnimationFrame(() => {
      if (!map) return
      map.stop()
      map.resize()
      map.flyTo({
        center,
        zoom: targetZoom,
        pitch,
        bearing,
        offset: getFocusOffset(),
        essential: true,
        duration: 1400,
      })
    })
  })
}

function getRasterOpacity(layerId) {
  if (!map?.getLayer(layerId)) return 0
  const value = map.getPaintProperty(layerId, 'raster-opacity')
  return typeof value === 'number' ? value : 0
}

function animateBasemapSwitch(styleId, duration = 420) {
  if (!map) return Promise.resolve()

  if (!map.isStyleLoaded()) {
    map.once('load', () => animateBasemapSwitch(styleId, duration))
    return Promise.resolve()
  }

  const target = getMapStyle(styleId)
  const showOsm = target.id === 'osm'
  const fromOsm = getRasterOpacity(LAYER_OSM)
  const fromSat = getRasterOpacity(LAYER_SAT)
  const toOsm = showOsm ? 1 : 0
  const toSat = showOsm ? 0 : 1

  if (Math.abs(fromOsm - toOsm) < 0.01 && Math.abs(fromSat - toSat) < 0.01) {
    return Promise.resolve()
  }

  emit('update:switching', true)
  if (opacityRaf) cancelAnimationFrame(opacityRaf)

  const start = performance.now()

  return new Promise((resolve) => {
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = t * (2 - t)
      if (map?.getLayer(LAYER_OSM)) {
        map.setPaintProperty(LAYER_OSM, 'raster-opacity', fromOsm + (toOsm - fromOsm) * eased)
      }
      if (map?.getLayer(LAYER_SAT)) {
        map.setPaintProperty(LAYER_SAT, 'raster-opacity', fromSat + (toSat - fromSat) * eased)
      }
      if (t < 1) {
        opacityRaf = requestAnimationFrame(tick)
      } else {
        opacityRaf = null
        emit('update:switching', false)
        emit('layer-notice', {
          type: 'info',
          message: showOsm
            ? 'Đã chuyển sang OpenStreetMap'
            : 'Đã chuyển sang ảnh vệ tinh Esri',
        })
        syncMaxZoom(styleId)
        updateSatelliteHint()
        resolve()
      }
    }
    opacityRaf = requestAnimationFrame(tick)
  })
}

function syncMaxZoom(styleId = props.styleId) {
  if (!map) return
  const nextMax = getMapMaxZoom(styleId)
  map.setMaxZoom(nextMax)
  if (map.getZoom() > nextMax) {
    map.zoomTo(nextMax, { duration: 300 })
  }
}

function classifyTileError(event) {
  const err = event?.error || event
  const status = err?.status || err?.statusCode || 0
  const raw = String(err?.message || err?.statusText || event?.sourceId || '')
  const lower = raw.toLowerCase()

  if (status === 403 || lower.includes('403')) {
    return { code: '403', message: 'Tile bị chặn (403). Thử ảnh vệ tinh hoặc giảm tần suất zoom.' }
  }
  if (status === 429 || lower.includes('429') || lower.includes('rate')) {
    return { code: '429', message: 'Tile bị giới hạn (429). Đợi giây lát hoặc chuyển ảnh vệ tinh.' }
  }
  if (lower.includes('cors') || lower.includes('cross-origin')) {
    return { code: 'cors', message: 'Lỗi CORS khi tải tile. Kiểm tra nguồn tự host / proxy.' }
  }
  if (lower.includes('network') || lower.includes('failed to fetch') || status === 0) {
    return { code: 'network', message: 'Mất mạng hoặc không tải được tile. Giao diện vẫn dùng được.' }
  }
  if (lower.includes('not yet available') || lower.includes('map data')) {
    return {
      code: 'nodata',
      message: 'Tile chưa sẵn ở mức zoom này. MapLibre sẽ overzoom hoặc hãy dùng ảnh vệ tinh.',
    }
  }
  return {
    code: 'tile',
    message: raw.slice(0, 120) || 'Không tải được một số tile. Giao diện vẫn hoạt động.',
  }
}

function reportTileIssue(event, sourceId = '') {
  const info = classifyTileError(event)
  const key = `${info.code}:${sourceId || event?.sourceId || ''}`
  const now = Date.now()
  if (key === lastErrorKey && now - lastErrorAt < 5000) return
  lastErrorKey = key
  lastErrorAt = now

  console.warn('[map-tiles]', info.code, sourceId || event?.sourceId || '', info.message)

  emit('layer-notice', {
    type: 'warn',
    message: info.message,
  })

  if (props.styleId === 'osm' && (map?.getZoom?.() ?? 0) >= DEEP_ZOOM_HINT) {
    showSatelliteHint.value = true
  }
}

function onMapError(event) {
  // Bỏ qua lỗi nội bộ không liên quan tile
  const msg = String(event?.error?.message || '')
  if (msg.includes('already exists') || msg.includes('does not exist')) return
  reportTileIssue(event, event?.sourceId)
}

function bindSourceErrors() {
  if (!map || sourceErrorBound) return
  ;[SOURCE_OSM, SOURCE_SAT].forEach((sourceId) => {
    const source = map.getSource(sourceId)
    if (!source || typeof source.on !== 'function') return
    source.on('error', (event) => reportTileIssue(event, sourceId))
  })
  sourceErrorBound = true
}

function updateSatelliteHint() {
  if (!map) {
    showSatelliteHint.value = false
    return
  }
  const deep = map.getZoom() >= DEEP_ZOOM_HINT
  showSatelliteHint.value = props.styleId === 'osm' && deep
}

function onZoomEnd() {
  updateSatelliteHint()
}

function switchToSatellite() {
  showSatelliteHint.value = false
  emit('switch-style', 'satellite')
}

function onMapClick(event) {
  if (props.addMode) {
    emit('map-pick', {
      kinh_do: Number(event.lngLat.lng.toFixed(6)),
      vi_do: Number(event.lngLat.lat.toFixed(6)),
    })
    return
  }
}

onMounted(async () => {
  await nextTick()

  if (maplibregl.setWorkerUrl) {
    maplibregl.setWorkerUrl(
      new URL('maplibre-gl/dist/maplibre-gl-csp-worker.js', import.meta.url).href
    )
  }

  // Log slot PMTiles (cấu hình sẵn; gắn protocol khi tự host)
  const pmtilesUrl = (props.customPmtilesUrl || TILE_SOURCES.customPmtilesUrl || '').trim()
  if (pmtilesUrl) {
    console.info('[map-tiles] PMTiles slot sẵn sàng:', pmtilesUrl)
  }

  map = new maplibregl.Map({
    container: mapContainer.value,
    style: createBaseMapStyle(),
    center: DEFAULT_CENTER,
    zoom: Math.min(DEFAULT_ZOOM, OSM_MAX_ZOOM),
    maxZoom: getMapMaxZoom(props.styleId),
    minZoom: 2,
    pitch: DEFAULT_PITCH,
    bearing: DEFAULT_BEARING,
    antialias: true,
    attributionControl: true,
    renderWorldCopies: false,
    // Resize handled by debounced ResizeObserver to avoid flicker while dragging the window.
    trackResize: false,
  })

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right')
  map.addControl(new maplibregl.ScaleControl({ maxWidth: 120 }), 'bottom-left')

  map.on('error', onMapError)
  map.on('zoomend', onZoomEnd)

  map.on('load', () => {
    const showOsm = props.styleId !== 'satellite'
    map.setPaintProperty(LAYER_OSM, 'raster-opacity', showOsm ? 1 : 0)
    map.setPaintProperty(LAYER_SAT, 'raster-opacity', showOsm ? 0 : 1)

    bindSourceErrors()
    syncMaxZoom(props.styleId)
    renderMarkers()
    updateSatelliteHint()
  })

  map.on('click', onMapClick)

  if (typeof ResizeObserver !== 'undefined' && mapContainer.value) {
    resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry || !map) return

      const width = Math.round(entry.contentRect.width)
      const height = Math.round(entry.contentRect.height)
      if (
        Math.abs(width - lastMapSize.width) < 1 &&
        Math.abs(height - lastMapSize.height) < 1
      ) {
        return
      }

      if (resizeTimer) clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        resizeTimer = null
        if (!map) return
        lastMapSize = { width, height }
        map.resize()
      }, 140)
    })
    resizeObserver.observe(mapContainer.value)
  }
})

watch(
  () => props.households,
  () => {
    renderMarkers()
  },
  { deep: true }
)

watch(
  () => [props.selectedId, props.focusNonce],
  ([id, nonce], previous) => {
    renderMarkers()
    if (!id) {
      removePopup()
      return
    }
    const prevId = previous?.[0]
    const prevNonce = previous?.[1] ?? 0
    // Fly when selecting a household, or when the same pin is clicked again.
    if (id !== prevId || nonce !== prevNonce) {
      const household = props.households.find((h) => h.id === id)
      if (household) flyToHousehold(household)
    }
  }
)

watch(
  () => props.addMode,
  (enabled) => {
    if (!map) return
    map.getCanvas().style.cursor = enabled ? 'crosshair' : ''
  }
)

watch(
  () => props.styleId,
  (styleId) => {
    animateBasemapSwitch(styleId)
    syncMaxZoom(styleId)
    if (styleId === 'satellite') showSatelliteHint.value = false
    else updateSatelliteHint()
  }
)

watch(
  () => [props.viewId, props.viewNonce],
  ([viewId, nonce], previous) => {
    // Bỏ qua lần mount đầu (nonce 0) — map đã khởi tạo đúng góc mặc định
    if (!previous || nonce === 0) return
    applyCameraView(viewId)
  }
)

onBeforeUnmount(() => {
  if (opacityRaf) cancelAnimationFrame(opacityRaf)
  if (resizeTimer) {
    clearTimeout(resizeTimer)
    resizeTimer = null
  }
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  clearMarkers()
  if (popup) popup.remove()
  if (map) {
    map.off('click', onMapClick)
    map.off('error', onMapError)
    map.off('zoomend', onZoomEnd)
    map.remove()
    map = null
  }
})
</script>

<template>
  <div class="map-wrap" :class="{ 'is-add-mode': addMode }">
    <div ref="mapContainer" class="map-canvas" />

    <Transition name="liquid-float">
      <div v-if="showSatelliteHint" class="sat-hint glass" role="status">
        <p>Zoom sâu trên OSM có thể thiếu chi tiết. Chuyển ảnh vệ tinh để xem mái nhà / ngõ.</p>
        <button type="button" class="sat-hint__btn" @click="switchToSatellite">
          Dùng ảnh vệ tinh
        </button>
        <button
          type="button"
          class="sat-hint__dismiss"
          aria-label="Đóng"
          @click="showSatelliteHint = false"
        >
          ×
        </button>
      </div>
    </Transition>

    <Transition name="liquid-sheet">
      <aside v-if="selectedId" key="hh-detail" ref="detailPanel" class="detail-card glass">
      <template v-for="h in households.filter((item) => item.id === selectedId)" :key="h.id">
        <div class="detail-head">
          <div class="detail-title">
            <img
              class="detail-icon"
              :src="getHouseholdIconUrl(h.icon)"
              alt=""
              width="28"
              height="28"
            />
            <div>
              <p class="detail-id">{{ h.biet_danh || h.id }}</p>
              <h2>{{ h.chu_ho }}</h2>
            </div>
          </div>
          <button type="button" class="close-btn" aria-label="Đóng" @click="emit('clear-selection')">×</button>
        </div>
        <p class="detail-address">{{ h.dia_chi }}</p>
        <dl class="detail-list">
          <div>
            <dt>Loại hộ</dt>
            <dd>
              <span class="badge" :style="{ '--badge': getLoaiHoColor(h.loai_ho) }">
                {{ getLoaiHoLabel(h.loai_ho) }}
              </span>
            </dd>
          </div>
          <div>
            <dt>Nhân khẩu</dt>
            <dd>{{ h.so_nhan_khau }} người</dd>
          </div>
          <div>
            <dt>Số tầng</dt>
            <dd>{{ h.so_tang }}</dd>
          </div>
          <div>
            <dt>Điện thoại</dt>
            <dd>{{ h.sdt }}</dd>
          </div>
          <div>
            <dt>Tọa độ</dt>
            <dd>{{ h.vi_do.toFixed(5) }}, {{ h.kinh_do.toFixed(5) }}</dd>
          </div>
        </dl>
      </template>
    </aside>
    </Transition>
  </div>
</template>

<style scoped>
.map-wrap {
  position: relative;
  width: 100%;
  height: 100%;
}

.map-canvas {
  width: 100%;
  height: 100%;
}

.map-wrap.is-add-mode :deep(.maplibregl-canvas) {
  cursor: crosshair;
}


.sat-hint {
  position: absolute;
  z-index: 6;
  left: 50%;
  bottom: 72px;
  translate: -50% 0;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(520px, calc(100% - 32px));
  padding: 10px 12px 10px 14px;
  border-radius: 16px;
}

.sat-hint p {
  margin: 0;
  flex: 1;
  font-size: 0.8rem;
  line-height: 1.35;
  color: var(--text);
}

.sat-hint__btn {
  flex-shrink: 0;
  border: none;
  border-radius: 10px;
  padding: 7px 12px;
  background: var(--brand);
  color: #fff;
  font-size: 0.78rem;
  font-weight: 600;
}

.sat-hint__dismiss {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 8px;
  background: var(--hover);
  color: var(--text-muted);
  font-size: 1.1rem;
  line-height: 1;
}

.detail-card {
  position: absolute;
  z-index: 4;
  right: 16px;
  bottom: 24px;
  width: min(320px, calc(100% - 32px));
  padding: 16px;
  border-radius: 20px;
  will-change: transform, opacity;
}

.detail-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.detail-title {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  min-width: 0;
}

.detail-icon {
  width: 32px;
  height: 32px;
  object-fit: contain;
  flex-shrink: 0;
  margin-top: 2px;
}

.detail-id {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.detail-head h2 {
  margin: 4px 0 0;
  font-family: var(--font-brand);
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.2;
}

.close-btn {
  border: none;
  background: var(--hover);
  width: 28px;
  height: 28px;
  border-radius: 8px;
  font-size: 1.2rem;
  line-height: 1;
  color: var(--text-muted);
}

.detail-address {
  margin: 8px 0 14px;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.detail-list {
  margin: 0;
  display: grid;
  gap: 10px;
}

.detail-list > div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.detail-list dt {
  margin: 0;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.detail-list dd {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 500;
  text-align: right;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--badge) 16%, transparent);
  color: var(--badge);
  font-size: 0.78rem;
  font-weight: 600;
}

.badge::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--badge);
}

@media (max-width: 860px) {
  .sat-hint {
    left: 12px;
    right: 12px;
    bottom: calc(var(--mobile-sheet-offset, 72px) + 12px);
    translate: none;
    max-width: none;
  }

  .detail-card {
    right: 12px;
    left: 12px;
    bottom: calc(var(--mobile-sheet-offset, 72px) + 12px);
    width: auto;
    max-height: min(46vh, 360px);
    overflow-y: auto;
  }
}
</style>

<style>
.hh-marker {
  position: relative;
  width: 40px;
  height: 46px;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
}

.hh-marker__pin {
  position: absolute;
  left: 50%;
  bottom: 6px;
  width: 34px;
  height: 34px;
  margin-left: -17px;
  border-radius: 50% 50% 50% 0;
  transform: rotate(-45deg);
  background:
    linear-gradient(
      155deg,
      rgba(255, 255, 255, 0.78) 0%,
      rgba(255, 255, 255, 0.22) 42%,
      color-mix(in srgb, var(--marker-color) 18%, rgba(255, 255, 255, 0.12)) 100%
    ),
    color-mix(in srgb, var(--surface) 42%, transparent);
  backdrop-filter: blur(14px) saturate(1.55);
  -webkit-backdrop-filter: blur(14px) saturate(1.55);
  border: 1.5px solid color-mix(in srgb, var(--marker-color) 55%, rgba(255, 255, 255, 0.65));
  box-shadow:
    0 8px 18px color-mix(in srgb, var(--marker-color) 22%, rgba(0, 0, 0, 0.2)),
    0 1px 0 rgba(255, 255, 255, 0.75) inset,
    -1px -1px 0 rgba(255, 255, 255, 0.35) inset,
    0 0 0 1px color-mix(in srgb, var(--marker-color) 14%, transparent);
  display: grid;
  place-items: center;
  overflow: hidden;
  transition:
    transform var(--duration-fast, 0.22s) var(--ease-liquid-out, ease),
    box-shadow var(--duration-fast, 0.22s) var(--ease-liquid-out, ease),
    border-color var(--duration-fast, 0.22s) var(--ease-liquid-out, ease),
    background var(--duration-fast, 0.22s) var(--ease-liquid-out, ease);
}

.hh-marker__pin::before {
  content: '';
  position: absolute;
  inset: 2px 6px 55% 2px;
  border-radius: inherit;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.7) 0%,
    rgba(255, 255, 255, 0.05) 100%
  );
  pointer-events: none;
  z-index: 0;
}

.hh-marker__icon {
  position: relative;
  z-index: 1;
  width: 20px;
  height: 20px;
  object-fit: contain;
  transform: rotate(45deg);
  pointer-events: none;
  user-select: none;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.18));
}

.hh-marker__pulse {
  position: absolute;
  left: 50%;
  bottom: 2px;
  width: 10px;
  height: 10px;
  margin-left: -5px;
  border-radius: 50%;
  background: var(--marker-color);
  opacity: 0;
}

.hh-marker.is-active .hh-marker__pin,
.hh-marker:hover .hh-marker__pin {
  transform: rotate(-45deg) scale(1.12);
  background:
    linear-gradient(
      155deg,
      rgba(255, 255, 255, 0.88) 0%,
      rgba(255, 255, 255, 0.28) 40%,
      color-mix(in srgb, var(--marker-color) 26%, rgba(255, 255, 255, 0.16)) 100%
    ),
    color-mix(in srgb, var(--surface) 52%, transparent);
  box-shadow:
    0 10px 22px color-mix(in srgb, var(--marker-color) 32%, rgba(0, 0, 0, 0.24)),
    0 1px 0 rgba(255, 255, 255, 0.85) inset,
    -1px -1px 0 rgba(255, 255, 255, 0.4) inset,
    0 0 0 2px color-mix(in srgb, var(--marker-color) 38%, transparent);
}

[data-theme='dark'] .hh-marker__pin {
  background:
    linear-gradient(
      155deg,
      rgba(255, 255, 255, 0.28) 0%,
      rgba(255, 255, 255, 0.06) 40%,
      color-mix(in srgb, var(--marker-color) 22%, rgba(20, 28, 24, 0.35)) 100%
    ),
    color-mix(in srgb, var(--surface) 55%, transparent);
  border-color: color-mix(in srgb, var(--marker-color) 55%, rgba(255, 255, 255, 0.4));
  box-shadow:
    0 8px 20px rgba(0, 0, 0, 0.5),
    0 1px 0 rgba(255, 255, 255, 0.22) inset,
    -1px -1px 0 rgba(255, 255, 255, 0.1) inset,
    0 0 0 1px color-mix(in srgb, var(--marker-color) 20%, transparent);
}

[data-theme='dark'] .hh-marker__pin::before {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.35) 0%,
    rgba(255, 255, 255, 0.02) 100%
  );
}

.hh-marker.is-active .hh-marker__pulse {
  animation: marker-pulse 1.4s ease-out infinite;
}

@keyframes marker-pulse {
  0% {
    opacity: 0.45;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(3.2);
  }
}

.hh-popup-wrap .maplibregl-popup-content {
  background: var(--surface-strong) !important;
  backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: var(--shadow) !important;
  padding: 12px 14px !important;
  color: var(--text);
}

.hh-popup__name {
  margin: 0;
  font-family: var(--font-brand);
  font-size: 1rem;
  font-weight: 700;
}

.hh-popup__meta {
  margin: 4px 0 10px;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.hh-popup__grid {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  font-size: 0.8rem;
}

.hh-popup__grid span {
  color: var(--text-muted);
}

.hh-popup__grid strong {
  font-weight: 600;
  text-align: right;
}
</style>
