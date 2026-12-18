<script setup>
import { MAP_STYLES } from '../utils/mapStyles'

defineProps({
  styleId: { type: String, required: true },
  switching: { type: Boolean, default: false },
})

defineEmits(['update:styleId'])
</script>

<template>
  <div class="layer-panel glass">
    <p class="panel-title">Lớp bản đồ</p>

    <div class="style-list">
      <button
        v-for="style in MAP_STYLES"
        :key="style.id"
        type="button"
        class="style-btn"
        :class="{ active: style.id === styleId }"
        :disabled="switching"
        :title="style.description"
        @click="$emit('update:styleId', style.id)"
      >
        <span class="style-swatch" :data-style="style.id" />
        <span class="style-text">
          <span class="style-label">{{ style.label }}</span>
          <span class="style-desc">{{ style.description }}</span>
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.layer-panel {
  position: absolute;
  z-index: 5;
  top: 84px;
  right: 16px;
  width: min(260px, calc(100% - 32px));
  padding: 12px;
  border-radius: 18px;
}

.panel-title {
  margin: 0 0 10px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.style-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.style-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px;
  border-radius: 12px;
  border: 1px solid var(--border-soft);
  background: var(--input-bg);
  text-align: left;
  transition:
    border-color var(--duration-fast) var(--ease-liquid-out),
    background var(--duration-fast) var(--ease-liquid-out),
    opacity var(--duration-fast) var(--ease-liquid-out);
}

.style-btn:disabled {
  opacity: 0.7;
  cursor: wait;
}

.style-btn:hover:not(:disabled) {
  background: var(--hover);
}

.style-btn.active {
  border-color: var(--brand);
  background: color-mix(in srgb, var(--brand) 12%, transparent);
}

.style-swatch {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  border: 1px solid var(--border);
}

.style-swatch[data-style='osm'] {
  background:
    linear-gradient(135deg, #f8f4e8 0%, #aad3df 45%, #c8e6c9 100%);
}

.style-swatch[data-style='satellite'] {
  background:
    linear-gradient(135deg, #1e3a2f 0%, #4a7c59 40%, #8b7355 100%);
}

.style-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.style-label {
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--text);
}

.style-desc {
  font-size: 0.7rem;
  color: var(--text-muted);
  line-height: 1.3;
}

@media (max-width: 860px) {
  .layer-panel {
    top: calc(max(12px, env(safe-area-inset-top)) + 64px);
    bottom: auto;
    right: 12px;
    width: auto;
    padding: 6px;
  }

  .panel-title {
    display: none;
  }

  .style-list {
    flex-direction: row;
    gap: 4px;
  }

  .style-btn {
    width: 40px;
    height: 40px;
    padding: 4px;
    justify-content: center;
  }

  .style-swatch {
    width: 100%;
    height: 100%;
  }

  .style-text {
    display: none;
  }
}
</style>
