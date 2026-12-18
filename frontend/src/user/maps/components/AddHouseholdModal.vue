<script setup>
import { ref, reactive } from 'vue'
import { LOAI_HO_OPTIONS } from '../utils/householdTypes'
import {
  DEFAULT_HOUSEHOLD_ICON,
  HOUSEHOLD_ICON_CHOICES,
} from '../utils/householdIcons'

const props = defineProps({
  coords: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['close', 'submit'])

const showExtra = ref(false)

const form = reactive({
  biet_danh: '',
  chu_ho: '',
  dia_chi_chi_tiet: '',
  loai_ho: 'thuong_tru',
  so_dien_thoai_chinh: '',
  so_dien_thoai_phu: '',
  kenh_lien_he_uu_tien: 'zalo',
  so_nhan_khau_cache: 1,
  so_nguoi_o_thuc_te: 1,
  muc_do_nguy_co_sat_lo: 'thap',
  ghi_chu: '',
  icon: DEFAULT_HOUSEHOLD_ICON,
  thuoc_tinh_mo_rong: {
    so_tang: 1,
    co_ho_kinh_doanh: false,
    dot_khao_sat: '',
  },
})

function onSubmit() {
  const bietDanh = form.biet_danh.trim()
  const chuHo = form.chu_ho.trim()
  const diaChi = form.dia_chi_chi_tiet.trim()
  if (!bietDanh || !chuHo || !diaChi) return

  emit('submit', {
    biet_danh: bietDanh,
    chu_ho: chuHo,
    dia_chi_chi_tiet: diaChi,
    loai_ho: form.loai_ho,
    so_dien_thoai_chinh: form.so_dien_thoai_chinh.trim(),
    so_dien_thoai_phu: form.so_dien_thoai_phu.trim(),
    kenh_lien_he_uu_tien: form.kenh_lien_he_uu_tien,
    so_nhan_khau_cache: Number(form.so_nhan_khau_cache) || 0,
    so_nguoi_o_thuc_te: Number(form.so_nguoi_o_thuc_te) || 0,
    muc_do_nguy_co_sat_lo: form.muc_do_nguy_co_sat_lo,
    ghi_chu: form.ghi_chu.trim(),
    thuoc_tinh_mo_rong: {
      so_tang: Number(form.thuoc_tinh_mo_rong.so_tang) || 1,
      co_ho_kinh_doanh: Boolean(form.thuoc_tinh_mo_rong.co_ho_kinh_doanh),
      dot_khao_sat: form.thuoc_tinh_mo_rong.dot_khao_sat.trim(),
    },
    icon: form.icon || DEFAULT_HOUSEHOLD_ICON,
    kinh_do: props.coords.kinh_do,
    vi_do: props.coords.vi_do,
  })
}

function onBackdrop(event) {
  if (event.target === event.currentTarget) emit('close')
}
</script>

<template>
  <div class="modal-backdrop" @click="onBackdrop">
    <div
      class="modal glass liquid-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-hh-title"
    >
      <div class="modal-head">
        <div>
          <h2 id="add-hh-title">Thêm hộ gia đình</h2>
          <p class="coords">
            {{ coords.vi_do }}, {{ coords.kinh_do }}
          </p>
        </div>
        <button type="button" class="close-btn" aria-label="Đóng" @click="emit('close')">×</button>
      </div>

      <form class="form" @submit.prevent="onSubmit">
        <fieldset class="icon-field">
          <legend>Icon trên bản đồ</legend>
          <div class="icon-grid" role="listbox" aria-label="Chọn icon ngôi nhà">
            <button
              v-for="item in HOUSEHOLD_ICON_CHOICES"
              :key="item.id"
              type="button"
              role="option"
              class="icon-option"
              :class="{ active: form.icon === item.id, mono: !item.colored }"
              :aria-selected="form.icon === item.id"
              :title="item.label"
              @click="form.icon = item.id"
            >
              <span class="icon-preview">
                <img :src="item.file" :alt="item.label" width="28" height="28" />
              </span>
              <span class="icon-name">{{ item.label }}</span>
            </button>
          </div>
          <!-- <p class="icon-credit">
            Icon màu từ
            <a href="https://uxwing.com/tag/color-icons/" target="_blank" rel="noopener noreferrer">
              UXWing Color Icons
            </a>
          </p> -->
        </fieldset>

        <div class="row">
          <label>
            <span>Biệt danh</span>
            <input v-model="form.biet_danh" type="text" required placeholder="Nhà cột điện số 4" autofocus />
          </label>
          <label>
            <span>Chủ hộ</span>
            <input v-model="form.chu_ho" type="text" required placeholder="Nguyễn Văn An" />
          </label>
        </div>

        <label>
          <span>Địa chỉ chi tiết</span>
          <input
            v-model="form.dia_chi_chi_tiet"
            type="text"
            required
            placeholder="Số 12, ngõ 189, gần cột điện số 4"
          />
        </label>

        <div class="row">
          <label>
            <span>Loại hộ</span>
            <select v-model="form.loai_ho">
              <option v-for="opt in LOAI_HO_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </label>
          <label>
            <span>Số điện thoại chính</span>
            <input v-model="form.so_dien_thoai_chinh" type="tel" placeholder="0912345678" />
          </label>
        </div>

        <section class="extra">
          <button
            type="button"
            class="extra-toggle"
            :aria-expanded="showExtra"
            @click="showExtra = !showExtra"
          >
            <span class="extra-copy">
              <strong>Thông tin phụ</strong>
              <small>Liên hệ, nhân khẩu, thuộc tính mở rộng</small>
            </span>
            <span class="chevron" :class="{ open: showExtra }" aria-hidden="true">›</span>
          </button>

          <Transition name="liquid-reveal">
            <div v-show="showExtra" class="extra-body">
              <label>
                <span>Số điện thoại phụ</span>
                <input v-model="form.so_dien_thoai_phu" type="tel" placeholder="0987654321" />
              </label>

              <div class="row">
                <label>
                  <span>Số nhân khẩu</span>
                  <input v-model.number="form.so_nhan_khau_cache" type="number" min="0" max="50" />
                </label>
                <label>
                  <span>Số người ở thực tế</span>
                  <input v-model.number="form.so_nguoi_o_thuc_te" type="number" min="0" max="50" />
                </label>
              </div>

              <label>
                <span>Ghi chú</span>
                <textarea
                  v-model="form.ghi_chu"
                  rows="2"
                  placeholder="Nhà 3 tầng bê tông, có sân để xe."
                />
              </label>

              <p class="subhead">Thuộc tính mở rộng</p>

              <div class="row">
                <label>
                  <span>Số tầng</span>
                  <input
                    v-model.number="form.thuoc_tinh_mo_rong.so_tang"
                    type="number"
                    min="1"
                    max="50"
                  />
                </label>
                <label>
                  <span>Đợt khảo sát</span>
                  <input
                    v-model="form.thuoc_tinh_mo_rong.dot_khao_sat"
                    type="text"
                    placeholder="2026-Q4"
                  />
                </label>
              </div>

              <label class="check-row">
                <input v-model="form.thuoc_tinh_mo_rong.co_ho_kinh_doanh" type="checkbox" />
                <span>Có hộ kinh doanh</span>
              </label>
            </div>
          </Transition>
        </section>

        <div class="actions">
          <button type="button" class="btn ghost" @click="emit('close')">Hủy</button>
          <button type="submit" class="btn primary">Lưu hộ</button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  padding: clamp(12px, 3vw, 28px);
  background: var(--overlay);
  backdrop-filter: blur(8px) saturate(1.1);
  -webkit-backdrop-filter: blur(8px) saturate(1.1);
}

.modal {
  width: min(780px, 100%);
  max-height: min(92vh, 92dvh);
  overflow-y: auto;
  border-radius: 24px;
  padding: clamp(16px, 2.4vw, 24px);
  background: var(--surface-strong);
  will-change: transform, opacity;
}

.modal-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.modal-head h2 {
  margin: 0;
  font-family: var(--font-brand);
  font-size: 1.3rem;
  color: var(--brand);
}

.coords {
  margin: 4px 0 0;
  font-size: 0.78rem;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.close-btn {
  border: none;
  background: var(--hover);
  width: 30px;
  height: 30px;
  border-radius: 8px;
  font-size: 1.25rem;
  color: var(--text-muted);
}

.form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.form input,
.form select,
.form textarea {
  border: 1px solid var(--border-soft);
  background: var(--input-bg);
  border-radius: 12px;
  padding: 10px 12px;
  color: var(--text);
  outline: none;
  font: inherit;
  transition:
    border-color var(--duration-fast) var(--ease-liquid-out),
    box-shadow var(--duration-fast) var(--ease-liquid-out);
}

.form textarea {
  resize: vertical;
  min-height: 68px;
}

.form input:focus,
.form select:focus,
.form textarea:focus {
  border-color: var(--brand);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand) 18%, transparent);
}

.extra {
  border: 1px solid var(--border-soft);
  border-radius: 16px;
  background: color-mix(in srgb, var(--surface) 70%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  overflow: hidden;
}

.extra-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: none;
  background: transparent;
  text-align: left;
  color: var(--text);
  transition: background var(--duration-fast) var(--ease-liquid-out);
}

.extra-toggle:hover {
  background: var(--hover);
}

.extra-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.extra-copy strong {
  font-size: 0.875rem;
}

.extra-copy small {
  font-size: 0.72rem;
  color: var(--text-muted);
}

.chevron {
  color: var(--text-muted);
  font-size: 1.25rem;
  line-height: 1;
  transition: transform var(--duration-med) var(--ease-liquid);
}

.chevron.open {
  transform: rotate(90deg);
}

.extra-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 12px 12px;
}

.subhead {
  margin: 2px 0 0;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.form label.check-row {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  color: var(--text);
  font-size: 0.875rem;
}

.form label.check-row input {
  width: 16px;
  height: 16px;
  padding: 0;
  accent-color: var(--brand);
}

.icon-field {
  margin: 0;
  padding: 0;
  border: none;
}

.icon-field legend {
  padding: 0;
  margin-bottom: 8px;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.icon-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}

.icon-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  border-radius: 12px;
  border: 1px solid var(--border-soft);
  background: var(--input-bg);
  transition:
    border-color var(--duration-fast) var(--ease-liquid-out),
    background var(--duration-fast) var(--ease-liquid-out),
    box-shadow var(--duration-fast) var(--ease-liquid-out);
}

.icon-option:hover {
  background: var(--hover);
}

.icon-option.active {
  border-color: var(--brand);
  background: color-mix(in srgb, var(--brand) 12%, transparent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--brand) 18%, transparent);
}

.icon-preview {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: #fff;
}

.icon-option.mono .icon-preview img {
  filter: none;
  opacity: 0.85;
}

[data-theme='dark'] .icon-preview {
  background: rgba(255, 255, 255, 0.92);
}

.icon-preview img {
  width: 26px;
  height: 26px;
  object-fit: contain;
  display: block;
}

.icon-name {
  font-size: 0.62rem;
  font-weight: 500;
  color: var(--text-muted);
  text-align: center;
  line-height: 1.2;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icon-option.active .icon-name {
  color: var(--brand);
  font-weight: 600;
}

.icon-credit {
  margin: 8px 0 0;
  font-size: 0.7rem;
  color: var(--text-muted);
}

.icon-credit a {
  color: var(--brand);
}

.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.btn {
  border-radius: 10px;
  padding: 9px 16px;
  font-size: 0.875rem;
  font-weight: 600;
  border: 1px solid var(--border);
}

.btn.ghost {
  background: transparent;
  color: var(--text-muted);
}

.btn.primary {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.btn.primary:hover {
  background: var(--brand-soft);
  border-color: var(--brand-soft);
}

@media (max-width: 720px) {
  .modal {
    border-radius: 16px;
  }

  .row {
    grid-template-columns: 1fr;
  }

  .icon-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .actions {
    flex-wrap: wrap;
  }

  .actions .btn {
    flex: 1 1 8rem;
  }
}

@media (max-width: 420px) {
  .icon-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .actions {
    flex-direction: column-reverse;
  }

  .actions .btn {
    width: 100%;
  }
}
</style>
