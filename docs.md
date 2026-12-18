Hãy giúp tôi xây dựng một ứng dụng web bản đồ 3D tương tác để đánh dấu và quản lý vị trí các hộ gia đình trong một khu vực địa lý.

### 1. Công nghệ & Kiến trúc
- **Frontend:** Vue 3 (Composition API, `<script setup>`, JavaScript thuần - không dùng TypeScript), build bằng Vite.
- **Thư viện bản đồ:** `maplibre-gl` (v6+, nhớ cấu hình `setWorkerUrl` chuẩn cho Vite nếu cần).
- **Bản đồ nền (Miễn phí, không cần API key):** Sử dụng OpenFreeMap style `https://tiles.openfreemap.org/styles/liberty` (có sẵn dữ liệu tòa nhà 3D).
- **Dữ liệu giả lập:** Lưu trong file `src/data/households.json`.

### 2. Cấu trúc dữ liệu giả lập (`src/data/households.json`)
Tạo sẵn khoảng 15–20 hộ gia đình giả lập nằm gần nhau quanh một khu vực trung tâm tại Hà Nội (ví dụ quanh tọa độ `[105.79, 21.02]`). Mỗi hộ gia đình có cấu trúc:
- `id`: Mã định danh
- `chu_ho`: Họ tên chủ hộ
- `dia_chi`: Số nhà, ngõ, phố
- `so_nhan_khau`: Số thành viên
- `loai_ho`: Phân loại (`"thuong_tru"`, `"tam_tru"`, `"kinh_doanh"`, `"chua_khao_sat"`)
- `so_tang`: Số tầng (dùng để hiển thị thông tin hoặc độ cao)
- `sdt`: Số điện thoại liên hệ (giả lập)
- `kinh_do` (lng) & `vi_do` (lat): Tọa độ GPS thực tế gần nhau

### 3. Tính năng bản đồ 3D & Tương tác
1. **Góc nhìn 3D:** Khởi tạo bản đồ với góc nghiêng `pitch: 55`, góc xoay `bearing: -15`, `zoom: 16.5`, và thêm bộ điều khiển xoay/nghiêng/phóng to (`NavigationControl`). Bật hiệu ứng khối nhà 3D (`fill-extrusion`) cho các tòa nhà có sẵn trên bản đồ.
2. **Đánh dấu hộ gia đình:**
   - Hiển thị vị trí các hộ gia đình bằng Marker tùy chỉnh (màu sắc phân biệt theo `loai_ho`).
   - Khi click vào một Marker, camera bay mượt (`map.flyTo`) về vị trí hộ đó và mở bảng/popup hiển thị đầy đủ thông tin chi tiết.
3. **Giao diện điều khiển (UI/UX):**
   - Thiết kế hiện đại, gọn gàng kiểu kính mờ (glassmorphism) nổi trên bản đồ, hỗ trợ chuyển đổi sáng/tối (Light/Dark mode).
   - **Sidebar bên trái (có thể thu gọn):**
     - Ô tìm kiếm nhanh theo tên chủ hộ hoặc địa chỉ.
     - Bộ lọc theo `loai_ho`.
     - Danh sách các hộ gia đình (click vào item sẽ tự động `flyTo` tới đúng vị trí trên bản đồ 3D).
   - **Chế độ "Thêm hộ gia đình" (Demo):** Có nút bật chế độ click trực tiếp lên bản đồ để lấy tọa độ (`e.lngLat`), mở form nhập nhanh và thêm tạm vào danh sách trên state (chưa cần gọi API backend).

### 4. Cấu trúc thư mục mong muốn
Tách component rõ ràng, dễ mở rộng để sau này ghép API backend:
- `src/data/households.json`
- `src/components/HouseholdMap.vue` (Xử lý khởi tạo MapLibre, marker, popup, flyTo, click lấy tọa độ)
- `src/components/HouseholdSidebar.vue` (Tìm kiếm, lọc, danh sách hộ)
- `src/components/AddHouseholdModal.vue` (Form thêm hộ mới)
- `src/App.vue` (Quản lý state chung và kết nối các component)

Hãy hướng dẫn các lệnh `npm install` cần thiết và cung cấp đầy đủ code của từng file để tôi có thể chạy ngay bằng `npm run dev`.
