<script setup>
import { CAMERA_VIEWS } from '../utils/mapStyles'

defineProps({
  viewId: { type: String, default: 'oblique' },
  animating: { type: Boolean, default: false },
})

defineEmits(['update:viewId'])
</script>

<template>
  <div class="view-panel glass">
    <p class="panel-title">Góc nhìn</p>
    <div class="view-grid">
      <button
        v-for="view in CAMERA_VIEWS"
        :key="view.id"
        type="button"
        class="view-btn"
        :class="{ active: view.id === viewId, wide: view.id === 'reset' }"
        :disabled="animating"
        :title="view.description"
        @click="$emit('update:viewId', view.id)"
      >
        <span class="view-icon" :data-view="view.id" aria-hidden="true" />
        <span class="view-label">{{ view.label }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.view-panel {
  position: absolute;
  z-index: 5;
  top: 84px;
  left: var(--sidebar-inset, 352px);
  width: min(220px, calc(100% - 32px));
  padding: 12px;
  border-radius: 18px;
  transition: left var(--duration-med) var(--ease-liquid);
}

.panel-title {
  margin: 0 0 10px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.view-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.view-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 8px 6px;
  border-radius: 12px;
  border: 1px solid var(--border-soft);
  background: var(--input-bg);
  transition:
    border-color var(--duration-fast) var(--ease-liquid-out),
    background var(--duration-fast) var(--ease-liquid-out),
    opacity var(--duration-fast) var(--ease-liquid-out);
}

.view-btn.wide {
  grid-column: 1 / -1;
  flex-direction: row;
  justify-content: center;
  gap: 8px;
  padding: 9px 10px;
}

.view-btn:disabled {
  opacity: 0.65;
  cursor: wait;
}

.view-btn:hover:not(:disabled) {
  background: var(--hover);
}

.view-btn.active {
  border-color: var(--brand);
  background: color-mix(in srgb, var(--brand) 12%, transparent);
}

.view-icon {
  width: 28px;
  height: 22px;
  border-radius: 4px;
  border: 1.5px solid var(--brand);
  position: relative;
  background: color-mix(in srgb, var(--brand) 10%, transparent);
}

.view-icon::after {
  content: '';
  position: absolute;
  inset: 3px;
  border: 1.5px solid var(--brand);
  border-radius: 2px;
  opacity: 0.55;
}

.view-icon[data-view='top'] {
  transform: none;
}

.view-icon[data-view='oblique'] {
  transform: perspective(40px) rotateX(28deg);
}

.view-icon[data-view='steep'] {
  transform: perspective(36px) rotateX(48deg) rotateZ(-8deg);
}

.view-icon[data-view='east'] {
  transform: perspective(40px) rotateX(24deg) rotateZ(-18deg);
}

.view-icon[data-view='west'] {
  transform: perspective(40px) rotateX(24deg) rotateZ(18deg);
}

.view-icon[data-view='reset'] {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border-style: dashed;
}

.view-icon[data-view='reset']::after {
  inset: 4px;
  border-radius: 50%;
  border-style: solid;
}

.view-label {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--text);
  text-align: center;
  line-height: 1.2;
}

@media (max-width: 860px) {
  .view-panel {
    top: calc(max(12px, env(safe-area-inset-top)) + 64px);
    bottom: auto;
    left: 12px;
    width: auto;
    max-width: calc(100% - 24px);
    padding: 6px;
  }

  .panel-title {
    display: none;
  }

  .view-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .view-btn {
    width: 36px;
    height: 36px;
    padding: 0;
    gap: 0;
    justify-content: center;
  }

  .view-btn.wide {
    grid-column: auto;
    width: 36px;
    flex-direction: column;
    padding: 0;
  }

  .view-label {
    display: none;
  }

  .view-icon {
    width: 20px;
    height: 16px;
  }

  .view-icon[data-view='reset'] {
    width: 14px;
    height: 14px;
  }
}
</style>
