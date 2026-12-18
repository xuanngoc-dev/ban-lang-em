/**
 * Icon hộ gia đình — SVG từ UXWing (miễn phí dùng thương mại).
 * Nguồn: https://uxwing.com/tag/color-icons/
 * License: https://uxwing.com/uxwing-license/
 */

export const DEFAULT_HOUSEHOLD_ICON = 'house-color'

export const HOUSEHOLD_ICONS = [
  {
    id: 'house-color',
    label: 'Nhà màu đỏ',
    file: '/icons/household/house-color-icon.svg',
    colored: true,
    source: 'https://uxwing.com/house-color-icon/',
  },
  {
    id: 'home-color',
    label: 'Nhà ấm',
    file: '/icons/household/home-color-icon.svg',
    colored: true,
    source: 'https://uxwing.com/home-color-icon/',
  },
  {
    id: 'property-color',
    label: 'Bất động sản',
    file: '/icons/household/property-color-icon.svg',
    colored: true,
    source: 'https://uxwing.com/property-color-icon/',
  },
  {
    id: 'home',
    label: 'Nhà đơn giản',
    file: '/icons/household/home-icon.svg',
    colored: false,
    source: 'https://uxwing.com/home-icon/',
  },
  {
    id: 'house',
    label: 'Ngôi nhà',
    file: '/icons/household/house-icon.svg',
    colored: false,
    source: 'https://uxwing.com/house-icon/',
  },
  {
    id: 'houses',
    label: 'Dãy nhà',
    file: '/icons/household/houses-icon.svg',
    colored: false,
    source: 'https://uxwing.com/houses-icon/',
  },
  {
    id: 'house-window',
    label: 'Nhà có cửa sổ',
    file: '/icons/household/house-window-icon.svg',
    colored: false,
    source: 'https://uxwing.com/house-window-icon/',
  },
  {
    id: 'apartment',
    label: 'Chung cư',
    file: '/icons/household/apartment-icon.svg',
    colored: false,
    source: 'https://uxwing.com/apartment-icon/',
  },
  {
    id: 'building',
    label: 'Tòa nhà',
    file: '/icons/household/building-icon.svg',
    colored: false,
    source: 'https://uxwing.com/building-icon/',
  },
  {
    id: 'homepage',
    label: 'Trang chủ',
    file: '/icons/household/homepage-icon.svg',
    colored: false,
    source: 'https://uxwing.com/homepage-icon/',
  },
]

const HOUSEHOLD_ICON_CHOICE_IDS = [
  'house-color',
  'home-color',
  'property-color',
  'house',
  'houses',
]

export const HOUSEHOLD_ICON_CHOICES = HOUSEHOLD_ICON_CHOICE_IDS.map((id) =>
  HOUSEHOLD_ICONS.find((item) => item.id === id)
)

export function getHouseholdIcon(iconId) {
  return (
    HOUSEHOLD_ICONS.find((item) => item.id === iconId) ||
    HOUSEHOLD_ICONS.find((item) => item.id === DEFAULT_HOUSEHOLD_ICON)
  )
}

export function getHouseholdIconUrl(iconId) {
  return getHouseholdIcon(iconId).file
}
