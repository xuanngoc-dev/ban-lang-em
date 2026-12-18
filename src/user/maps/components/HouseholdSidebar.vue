<script setup>
import { getLoaiHoColor, getLoaiHoLabel } from '../utils/householdTypes'
import { getHouseholdIconUrl } from '../utils/householdIcons'

defineProps({
  households: { type: Array, required: true },
  totalCount: { type: Number, required: true },
  searchQuery: { type: String, default: '' },
  selectedId: { type: String, default: null },
  collapsed: { type: Boolean, default: false },
  addMode: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:searchQuery',
  'select',
  'toggle-collapse',
  'toggle-add-mode',
])
</script>

<template>
  <aside class="sidebar" :class="{ collapsed }">
    <div class="sidebar-inner sidebar-mirror">
      <div class="sidebar-top">
        <button
          type="button"
          class="collapse-icon"
          :aria-label="collapsed ? 'Mở rộng' : 'Thu gọn'"
          :title="collapsed ? 'Mở rộng' : 'Thu gọn'"
          @click="emit('toggle-collapse')"
        >
          <svg
            class="collapse-icon__svg"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            aria-hidden="true"
          >
            <path
              v-if="collapsed"
              fill="currentColor"
              d="M9.29 6.71a1 1 0 0 0 0 1.41L13.17 12l-3.88 3.88a1 1 0 1 0 1.41 1.41l4.59-4.59a1 1 0 0 0 0-1.41L10.7 6.7a1 1 0 0 0-1.41.01Z"
            />
            <path
              v-else
              fill="currentColor"
              d="M14.71 6.71a1 1 0 0 0-1.41 0L8.71 11.3a1 1 0 0 0 0 1.41l4.59 4.59a1 1 0 0 0 1.41-1.41L11.83 12l3.88-3.88a1 1 0 0 0 0-1.41Z"
            />
          </svg>
        </button>

        <template v-if="!collapsed">
          <div class="sidebar-title">
            <h1>Hộ gia đình</h1>
            <p>{{ households.length }} / {{ totalCount }} hộ</p>
          </div>
        </template>
      </div>

      <template v-if="!collapsed">
        <label class="search-box">
          <span class="sr-only">Tìm kiếm</span>
          <input
            :value="searchQuery"
            type="search"
            placeholder="Tìm chủ hộ hoặc địa chỉ…"
            @input="emit('update:searchQuery', $event.target.value)"
          />
        </label>

        <button
          type="button"
          class="add-btn"
          :class="{ active: addMode }"
          @click="emit('toggle-add-mode')"
        >
          {{ addMode ? 'Đang chọn vị trí trên bản đồ…' : '+ Thêm hộ gia đình' }}
        </button>

        <ul class="hh-list custom-scroll">
          <li v-if="households.length === 0" class="empty">Không tìm thấy hộ phù hợp.</li>
          <li
            v-for="h in households"
            :key="h.id"
            :class="{ selected: h.id === selectedId }"
          >
            <button type="button" class="hh-item" @click="emit('select', h.id)">
              <span class="hh-thumb" :style="{ '--ring': getLoaiHoColor(h.loai_ho) }">
                <img :src="getHouseholdIconUrl(h.icon)" alt="" width="18" height="18" />
              </span>
              <span class="hh-body">
                <span class="hh-name">{{ h.chu_ho }}</span>
                <span class="hh-addr">{{ h.biet_danh ? `${h.biet_danh} · ` : '' }}{{ h.dia_chi }}</span>
                <span class="hh-tags">
                  <span>{{ getLoaiHoLabel(h.loai_ho) }}</span>
                  <span>·</span>
                  <span>{{ h.so_nhan_khau }} NK</span>
                </span>
              </span>
            </button>
          </li>
        </ul>
      </template>

      <div v-else class="collapsed-rail">
        <button
          type="button"
          class="rail-btn"
          title="Thêm hộ"
          :class="{ active: addMode }"
          @click="emit('toggle-add-mode')"
        >
          +
        </button>
        <p class="rail-count">{{ households.length }}</p>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  position: absolute;
  z-index: 6;
  top: 0;
  left: 0;
  bottom: 0;
  width: 336px;
  height: 100%;
  padding: 16px;
  pointer-events: none;
  transition: width var(--duration-med) var(--ease-liquid);
}

.sidebar.collapsed {
  width: 88px;
}

.sidebar-inner {
  pointer-events: auto;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border-radius: 24px;
  overflow: hidden;
}

.sidebar.collapsed .sidebar-inner {
  padding: 12px 10px;
  align-items: center;
}

.sidebar-mirror {
  position: relative;
  background:
    linear-gradient(
      155deg,
      rgba(255, 255, 255, 0.62) 0%,
      rgba(255, 255, 255, 0.22) 42%,
      rgba(255, 255, 255, 0.34) 100%
    );
  backdrop-filter: blur(28px) saturate(1.65);
  -webkit-backdrop-filter: blur(28px) saturate(1.65);
  border: 1px solid rgba(255, 255, 255, 0.55);
  box-shadow:
    0 18px 48px rgba(20, 35, 28, 0.18),
    0 1px 0 rgba(255, 255, 255, 0.72) inset,
    -1px -1px 0 rgba(255, 255, 255, 0.28) inset,
    0 0 0 1px rgba(26, 92, 69, 0.06);
}

.sidebar-mirror::before {
  content: '';
  position: absolute;
  inset: 1px;
  border-radius: inherit;
  pointer-events: none;
  z-index: 0;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.38) 0%,
    rgba(255, 255, 255, 0.04) 28%,
    transparent 55%
  );
}

.sidebar-mirror > * {
  position: relative;
  z-index: 1;
}

.sidebar-top {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
}

.sidebar.collapsed .sidebar-top {
  justify-content: center;
}

.collapse-icon {
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text-muted);
  flex-shrink: 0;
  display: grid;
  place-items: center;
  transition:
    color var(--duration-fast) var(--ease-liquid-out),
    background var(--duration-fast) var(--ease-liquid-out);
}

.collapse-icon:hover {
  color: var(--brand);
  background: rgba(255, 255, 255, 0.28);
}

.collapse-icon:active {
  transform: scale(0.94);
}

.collapse-icon__svg {
  display: block;
}

.sidebar-title h1 {
  margin: 0;
  font-family: var(--font-brand);
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--brand);
}

.sidebar-title p {
  margin: 2px 0 0;
  font-size: 0.78rem;
  color: var(--text-muted);
}

.search-box input {
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.42);
  background: rgba(255, 255, 255, 0.32);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 14px;
  padding: 10px 12px;
  outline: none;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.45) inset;
  transition:
    border-color var(--duration-fast) var(--ease-liquid-out),
    box-shadow var(--duration-fast) var(--ease-liquid-out),
    background var(--duration-fast) var(--ease-liquid-out);
}

.search-box input:focus {
  border-color: color-mix(in srgb, var(--brand) 45%, #fff);
  background: rgba(255, 255, 255, 0.48);
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--brand) 16%, transparent),
    0 1px 0 rgba(255, 255, 255, 0.55) inset;
}

.add-btn {
  width: 100%;
  border: 1px solid color-mix(in srgb, var(--brand) 35%, rgba(255, 255, 255, 0.5));
  background: color-mix(in srgb, var(--brand) 12%, rgba(255, 255, 255, 0.28));
  color: var(--brand);
  border-radius: 14px;
  padding: 10px 12px;
  font-size: 0.875rem;
  font-weight: 600;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.4) inset;
}

.add-btn.active {
  border-color: var(--brand);
  background: var(--brand);
  color: #fff;
  box-shadow: none;
}

.hh-list {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hh-item {
  width: 100%;
  display: flex;
  gap: 10px;
  align-items: flex-start;
  text-align: left;
  border: 1px solid transparent;
  background: transparent;
  border-radius: 14px;
  padding: 10px;
  transition:
    background var(--duration-fast) var(--ease-liquid-out),
    border-color var(--duration-fast) var(--ease-liquid-out),
    box-shadow var(--duration-fast) var(--ease-liquid-out);
}

.hh-item:hover {
  background: rgba(255, 255, 255, 0.28);
  border-color: rgba(255, 255, 255, 0.35);
}

.hh-list li.selected .hh-item {
  background: rgba(255, 255, 255, 0.42);
  border-color: rgba(255, 255, 255, 0.55);
  box-shadow:
    0 8px 20px rgba(20, 35, 28, 0.08),
    0 1px 0 rgba(255, 255, 255, 0.55) inset;
}

.hh-thumb {
  width: 30px;
  height: 30px;
  border-radius: 10px;
  margin-top: 1px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.55);
  border: 1.5px solid var(--ring);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.5) inset;
}

.hh-thumb img {
  width: 18px;
  height: 18px;
  object-fit: contain;
}

.hh-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.hh-name {
  font-weight: 600;
  font-size: 0.92rem;
}

.hh-addr,
.hh-tags {
  font-size: 0.78rem;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hh-tags {
  display: flex;
  gap: 4px;
}

.empty {
  padding: 24px 8px;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.875rem;
}

.collapsed-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding-top: 4px;
  width: 100%;
}

.rail-btn {
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: rgba(255, 255, 255, 0.28);
  color: var(--brand);
  font-size: 1.2rem;
  font-weight: 600;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.45) inset;
  display: grid;
  place-items: center;
  line-height: 1;
}

.rail-btn.active {
  background: var(--brand);
  color: #fff;
  border-color: var(--brand);
  box-shadow: none;
}

.rail-count {
  margin: 0;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  font-size: 0.75rem;
  color: var(--text-muted);
  letter-spacing: 0.08em;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

[data-theme='dark'] .sidebar-mirror {
  background:
    linear-gradient(
      155deg,
      rgba(255, 255, 255, 0.16) 0%,
      rgba(22, 32, 28, 0.42) 42%,
      rgba(28, 40, 35, 0.55) 100%
    );
  border-color: rgba(255, 255, 255, 0.16);
  box-shadow:
    0 18px 48px rgba(0, 0, 0, 0.45),
    0 1px 0 rgba(255, 255, 255, 0.14) inset,
    -1px -1px 0 rgba(255, 255, 255, 0.06) inset;
}

[data-theme='dark'] .sidebar-mirror::before {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.16) 0%,
    rgba(255, 255, 255, 0.02) 28%,
    transparent 55%
  );
}

[data-theme='dark'] .search-box input,
[data-theme='dark'] .rail-btn {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.12);
}

[data-theme='dark'] .collapse-icon:hover {
  background: rgba(255, 255, 255, 0.1);
}

[data-theme='dark'] .hh-item:hover,
[data-theme='dark'] .hh-list li.selected .hh-item {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.16);
}

[data-theme='dark'] .hh-thumb {
  background: rgba(255, 255, 255, 0.08);
}

@media (max-width: 860px) {
  .sidebar {
    left: 0;
    right: 0;
    top: auto;
    bottom: 0;
    width: auto;
    height: min(38vh, 320px);
    max-height: calc(100dvh - 120px);
    padding: 0 12px max(12px, env(safe-area-inset-bottom));
    z-index: 8;
  }

  .sidebar.collapsed {
    width: auto;
    height: auto;
  }

  .sidebar.collapsed .sidebar-inner {
    flex-direction: row;
    align-items: center;
    padding: 8px 10px;
    border-radius: 16px;
  }

  .collapsed-rail {
    flex-direction: row;
    padding-top: 0;
  }

  .rail-count {
    writing-mode: horizontal-tb;
    transform: none;
  }
}
</style>
