/**
 * Cấu hình tile sources — dễ đổi sang self-host / PMTiles.
 *
 * Env (tuỳ chọn):
 * - VITE_MAP_TILE_URL: URL template raster thay OSM, ví dụ
 *   `https://tiles.example.com/{z}/{x}/{y}.png`
 * - VITE_PMTILES_URL: URL file `.pmtiles` (slot sẵn; cần đăng ký protocol PMTiles khi dùng)
 * - VITE_SATELLITE_TILE_URL: override ảnh vệ tinh
 * - VITE_OSM_MAX_ZOOM: zoom tối đa lớp OSM (mặc định 18)
 * - VITE_SATELLITE_MAX_ZOOM: zoom tối đa lớp vệ tinh (mặc định 20)
 * - VITE_MAP_MAX_ZOOM: trần chung cho mọi lớp (tuỳ chọn)
 */

const customRasterUrl = (import.meta.env.VITE_MAP_TILE_URL || '').trim()
const customPmtilesUrl = (import.meta.env.VITE_PMTILES_URL || '').trim()
const customSatelliteUrl = (import.meta.env.VITE_SATELLITE_TILE_URL || '').trim()

function parseZoom(value, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(24, Math.max(1, Math.round(n)))
}

/** Zoom tối đa khi đang xem lớp OSM — vùng nông thôn hay thiếu tile ở z19+ */
export const OSM_MAX_ZOOM = parseZoom(import.meta.env.VITE_OSM_MAX_ZOOM, 18)

/** Zoom tối đa khi xem vệ tinh Esri */
export const SATELLITE_MAX_ZOOM = parseZoom(import.meta.env.VITE_SATELLITE_MAX_ZOOM, 20)

/** Trần chung (nếu set) — áp dụng cho mọi style */
const MAP_MAX_ZOOM_CAP = (() => {
  const raw = (import.meta.env.VITE_MAP_MAX_ZOOM || '').trim()
  if (!raw) return null
  return parseZoom(raw, null)
})()

export const TILE_SOURCES = {
  osm: {
    sourceId: 'osm',
    layerId: 'basemap-osm',
    type: 'raster',
    tiles: [
      customRasterUrl || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    ],
    tileSize: 256,
    maxzoom: OSM_MAX_ZOOM,
    attribution: '© OpenStreetMap contributors',
  },
  satellite: {
    sourceId: 'esri',
    layerId: 'basemap-satellite',
    type: 'raster',
    tiles: [
      customSatelliteUrl ||
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    ],
    tileSize: 256,
    maxzoom: SATELLITE_MAX_ZOOM,
    attribution: '© Esri, Maxar, Earthstar Geographics',
  },
  /** Slot tự host / PMTiles — gắn vào style khi có URL */
  customPmtilesUrl,
}

export function getMapMaxZoom(styleId) {
  const byStyle = styleId === 'satellite' ? SATELLITE_MAX_ZOOM : OSM_MAX_ZOOM
  if (MAP_MAX_ZOOM_CAP == null) return byStyle
  return Math.min(byStyle, MAP_MAX_ZOOM_CAP)
}

export function toRasterSourceSpec(entry) {
  return {
    type: 'raster',
    tiles: entry.tiles,
    tileSize: entry.tileSize,
    maxzoom: entry.maxzoom,
    attribution: entry.attribution,
  }
}
