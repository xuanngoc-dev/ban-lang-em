import {
  TILE_SOURCES,
  toRasterSourceSpec,
} from '../config/mapTiles'

/** Tâm mặc định: lng, lat */
export const DEFAULT_CENTER = [104.9965632411181, 21.389770693807115]
export const DEFAULT_ZOOM = 16.5
export const DEFAULT_PITCH = 55
export const DEFAULT_BEARING = -15

/** Các góc nhìn camera preset */
export const CAMERA_VIEWS = [
  {
    id: 'top',
    label: 'Nhìn từ trên',
    description: '2D phẳng, hướng Bắc',
    pitch: 0,
    bearing: 0,
    zoomDelta: 0,
  },
  {
    id: 'oblique',
    label: '3D nghiêng',
    description: 'Góc mặc định, có chiều sâu',
    pitch: 55,
    bearing: -15,
    zoomDelta: 0,
  },
  {
    id: 'steep',
    label: '3D thấp',
    description: 'Nghiêng mạnh, nhìn ngang khối nhà',
    pitch: 70,
    bearing: -35,
    zoomDelta: 0.2,
  },
  {
    id: 'east',
    label: 'Hướng Đông',
    description: 'Xoay nhìn về phía Đông',
    pitch: 50,
    bearing: -90,
    zoomDelta: 0,
  },
  {
    id: 'west',
    label: 'Hướng Tây',
    description: 'Xoay nhìn về phía Tây',
    pitch: 50,
    bearing: 90,
    zoomDelta: 0,
  },
  {
    id: 'reset',
    label: 'Về tổng quan',
    description: 'Trở lại tâm khu vực mặc định',
    pitch: DEFAULT_PITCH,
    bearing: DEFAULT_BEARING,
    zoom: DEFAULT_ZOOM,
    center: DEFAULT_CENTER,
    resetCenter: true,
  },
]

export function getCameraView(id) {
  return CAMERA_VIEWS.find((item) => item.id === id) || CAMERA_VIEWS[1]
}

export const MAP_STYLES = [
  {
    id: 'osm',
    label: 'OpenStreetMap',
    description: 'Bản đồ đường phố OSM chuẩn',
    basemapLayer: 'basemap-osm',
  },
  {
    id: 'satellite',
    label: 'Vệ tinh',
    description: 'Ảnh Esri — zoom sát mái nhà, ngõ hẻm',
    basemapLayer: 'basemap-satellite',
  },
]

/**
 * Style MapLibre gồm cả OSM + Esri; chuyển lớp bằng đổi opacity (mượt, không mất marker).
 * maxzoom từng source khai báo rõ để MapLibre overzoom thay vì báo "Map data not yet available".
 */
export function createBaseMapStyle() {
  const { osm, satellite } = TILE_SOURCES

  return {
    version: 8,
    name: 'Ban Lang Em Base',
    sources: {
      [osm.sourceId]: toRasterSourceSpec(osm),
      [satellite.sourceId]: toRasterSourceSpec(satellite),
    },
    layers: [
      {
        id: osm.layerId,
        type: 'raster',
        source: osm.sourceId,
        paint: {
          'raster-opacity': 1,
          'raster-fade-duration': 0,
          'raster-resampling': 'linear',
        },
      },
      {
        id: satellite.layerId,
        type: 'raster',
        source: satellite.sourceId,
        paint: {
          'raster-opacity': 0,
          'raster-fade-duration': 0,
          'raster-resampling': 'linear',
        },
      },
    ],
  }
}

export function getMapStyle(id) {
  return MAP_STYLES.find((item) => item.id === id) || MAP_STYLES[0]
}
