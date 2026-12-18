<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import HouseholdMap from './components/HouseholdMap.vue'
import HouseholdSidebar from './components/HouseholdSidebar.vue'
import AddHouseholdModal from './components/AddHouseholdModal.vue'
import MapLayerPanel from './components/MapLayerPanel.vue'
import MapViewPanel from './components/MapViewPanel.vue'
import initialHouseholds from './data/households.json'
import { getCameraView, getMapStyle } from './utils/mapStyles'

const THEME_KEY = 'ban-lang-em-theme'
const STYLE_KEY = 'ban-lang-em-map-style'
const VIEW_KEY = 'ban-lang-em-camera-view'

const households = ref([...initialHouseholds])
const searchQuery = ref('')
const selectedId = ref(null)
const focusNonce = ref(0)
const sidebarCollapsed = ref(false)
const addMode = ref(false)
const pendingCoords = ref(null)
const showAddModal = ref(false)
const theme = ref('light')
const mapStyleId = ref('osm')
const cameraViewId = ref('oblique')
const cameraViewNonce = ref(0)
const layerSwitching = ref(false)
const viewAnimating = ref(false)
const toast = ref(null)

let toastTimer = null

const filteredHouseholds = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return households.value
  return households.value.filter((h) => {
    return (
      (h.chu_ho || '').toLowerCase().includes(q) ||
      (h.biet_danh || '').toLowerCase().includes(q) ||
      (h.dia_chi || '').toLowerCase().includes(q) ||
      (h.id || '').toLowerCase().includes(q) ||
      (h.dia_chi_chi_tiet || '').toLowerCase().includes(q)
    )
  })
})

onMounted(() => {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'dark' || saved === 'light') {
    theme.value = saved
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    theme.value = 'dark'
  }

  const savedStyle = localStorage.getItem(STYLE_KEY)
  if (savedStyle && getMapStyle(savedStyle).id === savedStyle) {
    mapStyleId.value = savedStyle
  } else {
    mapStyleId.value = 'osm'
    localStorage.setItem(STYLE_KEY, 'osm')
  }

  const savedView = localStorage.getItem(VIEW_KEY)
  if (savedView && getCameraView(savedView).id === savedView && savedView !== 'reset') {
    cameraViewId.value = savedView
    if (savedView !== 'oblique') cameraViewNonce.value += 1
  }

  if (window.matchMedia('(max-width: 860px)').matches) {
    sidebarCollapsed.value = true
  }
})

onBeforeUnmount(() => {
  if (toastTimer) clearTimeout(toastTimer)
})

watch(mapStyleId, (id) => {
  localStorage.setItem(STYLE_KEY, id)
})

watch(cameraViewId, (id) => {
  if (id !== 'reset') localStorage.setItem(VIEW_KEY, id)
})

function setCameraView(id) {
  cameraViewId.value = id
  cameraViewNonce.value += 1
}

watch(
  theme,
  (value) => {
    document.documentElement.setAttribute('data-theme', value)
    localStorage.setItem(THEME_KEY, value)
  },
  { immediate: true }
)

function showToast(payload) {
  if (!payload?.message) return
  toast.value = {
    type: payload.type || 'info',
    message: payload.message,
  }
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = null
  }, 2800)
}

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}

function selectHousehold(id) {
  selectedId.value = id
  focusNonce.value += 1
}

function clearSelection() {
  selectedId.value = null
}

function toggleAddMode() {
  addMode.value = !addMode.value
  if (!addMode.value) {
    pendingCoords.value = null
    showAddModal.value = false
  }
}

function onMapPick(coords) {
  if (!addMode.value) return
  pendingCoords.value = coords
  showAddModal.value = true
}

function closeAddModal() {
  showAddModal.value = false
  pendingCoords.value = null
}

function addHousehold(payload) {
  const nextIndex = households.value.length + 1
  const id = `HH${String(nextIndex).padStart(3, '0')}`
  const phone = payload.so_dien_thoai_chinh?.trim()
  households.value = [
    {
      ...payload,
      id,
      biet_danh: payload.biet_danh?.trim() || '',
      chu_ho: payload.chu_ho?.trim() || payload.biet_danh?.trim() || id,
      dia_chi: payload.dia_chi_chi_tiet?.trim() || '',
      so_nhan_khau: Number(payload.so_nhan_khau_cache) || 0,
      so_tang: Number(payload.thuoc_tinh_mo_rong?.so_tang) || 1,
      sdt: phone || 'Chưa cập nhật',
    },
    ...households.value,
  ]
  selectedId.value = id
  focusNonce.value += 1
  addMode.value = false
  closeAddModal()
}
</script>

<template>
  <div
    class="app-shell"
    :class="{ 'sidebar-collapsed': sidebarCollapsed }"
    :style="{
      '--mobile-sheet-offset': sidebarCollapsed ? '72px' : 'min(38vh, 320px)',
      '--sidebar-inset': sidebarCollapsed ? '104px' : '352px',
    }"
  >
    <HouseholdSidebar
      :households="filteredHouseholds"
      :total-count="households.length"
      :search-query="searchQuery"
      :selected-id="selectedId"
      :collapsed="sidebarCollapsed"
      :add-mode="addMode"
      @update:search-query="searchQuery = $event"
      @select="selectHousehold"
      @toggle-collapse="sidebarCollapsed = !sidebarCollapsed"
      @toggle-add-mode="toggleAddMode"
    />

    <main class="map-stage">
      <header class="top-bar glass">
        <div class="brand-block">
          <p class="brand-name">Bản Làng Em</p>
          <p class="brand-sub">OSM · hộ gia đình</p>
        </div>

        <div class="top-actions">
          <button
            class="btn"
            :class="{ 'btn-accent': addMode }"
            type="button"
            @click="toggleAddMode"
          >
            {{ addMode ? 'Hủy thêm hộ' : 'Thêm hộ' }}
          </button>
          <button
            class="btn btn-ghost icon-btn"
            type="button"
            :title="theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng'"
            @click="toggleTheme"
          >
            <span aria-hidden="true">{{ theme === 'light' ? '☾' : '☀' }}</span>
          </button>
        </div>
      </header>

      <Transition name="liquid-float">
        <p v-if="addMode" class="add-hint glass">
          Click lên bản đồ để chọn vị trí hộ mới
        </p>
      </Transition>

      <MapViewPanel
        :view-id="cameraViewId"
        :animating="viewAnimating"
        @update:view-id="setCameraView"
      />

      <MapLayerPanel
        :style-id="mapStyleId"
        :switching="layerSwitching"
        @update:style-id="mapStyleId = $event"
      />

      <Transition name="liquid-float">
        <div
          v-if="toast"
          class="layer-toast glass"
          :class="toast.type"
          role="status"
        >
          {{ toast.message }}
        </div>
      </Transition>

      <HouseholdMap
        :households="filteredHouseholds"
        :selected-id="selectedId"
        :focus-nonce="focusNonce"
        :add-mode="addMode"
        :theme="theme"
        :style-id="mapStyleId"
        :view-id="cameraViewId"
        :view-nonce="cameraViewNonce"
        @select="selectHousehold"
        @clear-selection="clearSelection"
        @map-pick="onMapPick"
        @layer-notice="showToast"
        @switch-style="mapStyleId = $event"
        @update:switching="layerSwitching = $event"
        @update:view-animating="viewAnimating = $event"
      />
    </main>

    <Transition name="liquid-overlay">
      <AddHouseholdModal
        v-if="showAddModal && pendingCoords"
        :coords="pendingCoords"
        @close="closeAddModal"
        @submit="addHousehold"
      />
    </Transition>
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  display: grid;
  grid-template-columns: 1fr;
  width: 100%;
  height: 100%;
}

.map-stage {
  position: relative;
  grid-column: 1;
  grid-row: 1;
  min-width: 0;
  height: 100%;
}


.top-bar {
  position: absolute;
  z-index: 5;
  top: 16px;
  left: var(--sidebar-inset, 352px);
  right: 16px;
  transition: left var(--duration-med) var(--ease-liquid);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 16px;
  border-radius: 16px;
}

.brand-name {
  margin: 0;
  font-family: var(--font-brand);
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--brand);
  line-height: 1.1;
}

.brand-sub {
  margin: 2px 0 0;
  font-size: 0.78rem;
  color: var(--text-muted);
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.btn {
  border: 1px solid var(--border);
  background: var(--surface-strong);
  color: var(--text);
  border-radius: 10px;
  padding: 8px 14px;
  font-size: 0.875rem;
  font-weight: 500;
  transition: background 0.15s ease, transform 0.15s ease, border-color 0.15s ease;
}

.btn:hover {
  background: var(--hover);
}

.btn:active {
  transform: scale(0.98);
}

.btn-accent {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.btn-accent:hover {
  background: var(--brand-soft);
  border-color: var(--brand-soft);
  color: #fff;
}

.btn-ghost {
  background: transparent;
}

.icon-btn {
  width: 38px;
  height: 38px;
  padding: 0;
  display: grid;
  place-items: center;
  font-size: 1.1rem;
}

.add-hint {
  position: absolute;
  z-index: 5;
  top: 84px;
  left: 50%;
  translate: -50% 0;
  padding: 8px 16px;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--brand);
  white-space: nowrap;
}

.layer-toast {
  position: absolute;
  z-index: 8;
  left: 50%;
  bottom: 28px;
  translate: -50% 0;
  max-width: min(420px, calc(100% - 32px));
  padding: 10px 16px;
  border-radius: 999px;
  font-size: 0.84rem;
  font-weight: 500;
  text-align: center;
  pointer-events: none;
}

.layer-toast.warn {
  border-color: color-mix(in srgb, var(--danger) 35%, var(--border));
  color: var(--danger);
}


@media (max-width: 860px) {
  .app-shell,
  .app-shell.sidebar-collapsed {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr;
  }

  .map-stage {
    grid-column: 1;
    grid-row: 1;
    min-height: 0;
    height: 100%;
  }

  .top-bar {
    top: max(12px, env(safe-area-inset-top));
    bottom: auto;
    left: 12px;
    right: 12px;
    padding: 10px 12px;
  }

  .brand-name {
    font-size: 1.15rem;
  }

  .brand-sub {
    display: none;
  }

  .add-hint {
    top: calc(max(12px, env(safe-area-inset-top)) + 62px);
    bottom: auto;
    left: 12px;
    right: 12px;
    translate: none;
    text-align: center;
    white-space: normal;
  }

  .layer-toast {
    bottom: calc(var(--mobile-sheet-offset, 72px) + 12px);
  }
}
</style>
