export const LOAI_HO_OPTIONS = [
  { value: 'thuong_tru', label: 'Thường trú', color: '#2a9d6e' },
  { value: 'tam_tru', label: 'Tạm trú', color: '#3b82f6' },
  { value: 'kinh_doanh', label: 'Kinh doanh', color: '#e8913a' },
  { value: 'chua_khao_sat', label: 'Chưa khảo sát', color: '#94a3b8' },
]

export function getLoaiHoMeta(loaiHo) {
  return LOAI_HO_OPTIONS.find((item) => item.value === loaiHo) || LOAI_HO_OPTIONS[3]
}

export function getLoaiHoLabel(loaiHo) {
  return getLoaiHoMeta(loaiHo).label
}

export function getLoaiHoColor(loaiHo) {
  return getLoaiHoMeta(loaiHo).color
}
