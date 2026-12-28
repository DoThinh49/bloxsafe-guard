<a id="readme-top"></a>

<div align="center">

  <img alt="BloxSafe Guard" src="icons/icon.svg" width="88" height="88" />

  <h1>BloxSafe Guard</h1>

  <p>
    <strong>Tiện ích trình duyệt PC (Manifest V3) bảo vệ người chơi Roblox &amp; Blox Fruits khỏi link Server VIP giả mạo, che link Markdown và trang đăng nhập nhái — kèm mở thẳng App Roblox không cần VPN.</strong>
  </p>

  <p>
    <a href="https://github.com/DoThinh49/bloxsafe-guard/releases/latest/download/bloxsafe-guard-v1.0.0.zip">
      <img src="https://img.shields.io/badge/T%E1%BA%A3i_ngay-bloxsafe--guard--v1.0.0.zip-5865f2?style=for-the-badge" alt="Tải BloxSafe Guard v1.0.0" />
    </a>
    <a href="https://github.com/DoThinh49/bloxsafe-guard/releases/latest">
      <img src="https://img.shields.io/badge/Phi%C3%AAn_b%E1%BA%A3n-v1.0.0_(PC)-23a55a?style=for-the-badge" alt="Release v1.0.0 (PC)" />
    </a>
  </p>

  <p>
    <a href="https://github.com/DoThinh49/bloxsafe-guard/actions/workflows/test.yml">
      <img src="https://github.com/DoThinh49/bloxsafe-guard/actions/workflows/test.yml/badge.svg" alt="Tests" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-3f4147" alt="MIT License" />
    </a>
  </p>

  <p>
    <a href="#tải-về--cài-đặt-trên-pc">Tải về &amp; Cài đặt</a> ·
    <a href="#tính-năng-chính">Tính năng</a> ·
    <a href="#cách-dùng-hằng-ngày">Cách dùng</a> ·
    <a href="#xử-lý-sự-cố">Xử lý sự cố</a> ·
    <a href="#dành-cho-lập-trình-viên">Dành cho Dev</a>
  </p>

  <br />

  <img alt="Giao diện Popup BloxSafe Guard v1.0" src="docs/popup-preview.png" width="408" />

</div>

---

## Tải về & Cài đặt trên PC

> **Link tải chính thức duy nhất:**
> - **Tải trực tiếp (`.zip`):** [bloxsafe-guard-v1.0.0.zip](https://github.com/DoThinh49/bloxsafe-guard/releases/latest/download/bloxsafe-guard-v1.0.0.zip)
> - **Trang phát hành (Releases):** [github.com/DoThinh49/bloxsafe-guard/releases](https://github.com/DoThinh49/bloxsafe-guard/releases/latest)
>
> *(Chỉ tải từ đúng link trên; cẩn thận các file `.zip` trôi nổi trên Discord/YouTube có thể bị kẻ xấu chỉnh sửa.)*

### Hỗ trợ trình duyệt

- **Hỗ trợ trên PC (Windows / macOS / Linux):** **Microsoft Edge**, **Google Chrome**, **Cốc Cốc**, **Brave** (và mọi trình duyệt nhân Chromium hỗ trợ Manifest V3).
- **Chưa hỗ trợ trên điện thoại (Android / iOS):** Các trình duyệt phổ thông trên điện thoại (Chrome, Edge bản thường, Cốc Cốc, Safari) hiện không có chức năng nạp file extension `.zip` bên ngoài.

### Các bước cài đặt (30 giây)

1. Tải file [bloxsafe-guard-v1.0.0.zip](https://github.com/DoThinh49/bloxsafe-guard/releases/latest/download/bloxsafe-guard-v1.0.0.zip) và **giải nén** ra một thư mục (nhấp chuột phải → *Extract All / Giải nén tại đây*).
2. Mở trang quản lý tiện ích của trình duyệt PC bạn đang dùng:
   - **Microsoft Edge:** `edge://extensions`
   - **Google Chrome:** `chrome://extensions`
   - **Cốc Cốc:** `coccoc://extensions`
   - **Brave:** `brave://extensions`
3. Bật **Chế độ dành cho nhà phát triển (Developer mode)**.
4. Bấm **Tải tiện ích đã giải nén (Load unpacked)** → chọn thư mục vừa giải nén (thư mục chứa file `manifest.json`).
5. Ghim biểu tượng **BloxSafe Guard** lên thanh công cụ trình duyệt để mở nhanh Popup soi link bất cứ lúc nào.

---

## Tính năng chính

| Lớp bảo vệ | Cách hoạt động |
| :--- | :--- |
| **Lớp 1 · Gắn nhãn trên web** | Tự động gắn nhãn **Xanh** (`Blox Fruits VIP` / `Roblox chính chủ`) + nút **Vào App** 1 chạm cho link thật; gắn nhãn **Vàng** cho link rút gọn / link lạ trong lời mời Server VIP; gạch ngang **Đỏ** và chặn click với link giả mạo, che link Markdown Discord (`[roblox.com](link-giả)`), ký tự đồng hình Cyrillic/Punycode, IP Logger và link rút gọn giả khung preview như `bl0xps.psce.pw`. |
| **Lớp 2 · Chặn tab & Mở thẳng App Roblox** | Cắt ngang link giả trước khi trang kịp tải (kể cả khi bấm từ **Discord Desktop App / Zalo PC**), tự giải mã link rút gọn ở nền (**không gửi cookie**, không gọi tới IP Logger), và tự chuyển link Server VIP `roblox.com` thật sang giao thức `roblox://` để mở thẳng App Roblox né lỗi web VN (VNG). |
| **Lớp 3 · Chặn trang đăng nhập nhái** | Nếu lỡ mở nhầm một tên miền hoàn toàn mới giả giao diện đăng nhập Roblox, extension tự khóa cứng ô nhập mật khẩu và phủ màn hình cảnh báo đỏ toàn trang. |

- **Tự quyết khi tin tưởng:** Cả 3 lớp chặn đều có nút xác nhận 2 bước **"Tôi tin tưởng link/trang này, vẫn vào"** để bạn chủ động mở khi chắc chắn an toàn, kèm ghi chú hướng dẫn mở biểu tượng trên thanh trình duyệt để gạt tắt nếu thấy phiền.
- **Tự đồng bộ danh sách đen cộng đồng:** Tự cập nhật mỗi 12 tiếng từ 2 nguồn GitHub công khai (`Discord-AntiScam/scam-links` và `nikolaischunk/discord-phishing-links`), kèm cơ chế lọc bỏ tên miền chính chủ và nền tảng tin cậy (Roblox, Discord, YouTube, Facebook, Messenger, Zalo Web, Google...) để chống chặn nhầm.
- **Tự động Tiếng Việt / English:** Tự nhận diện ngôn ngữ theo trình duyệt và cho phép đổi thủ công trong tab **Cài đặt / Settings**.
- **An toàn quyền riêng tư:** Chạy 100% cục bộ trên trình duyệt, không thu thập dữ liệu, không đọc cookie Roblox; font chữ (`Be Vietnam Pro`, `JetBrains Mono`) và icon SVG đều đóng gói sẵn bên trong tiện ích.

---

## Cách dùng hằng ngày

- **Bấm link Server VIP thật trên Discord:** Bấm trực tiếp nút **Vào App** (hoặc bấm vào link để tự chuyển sang màn hình mở ứng dụng). Khi trình duyệt hỏi *"Open Roblox?"*, tick ô **Always allow (Luôn cho phép)** để từ lần sau bấm 1 chạm vào thẳng phòng.
- **Soi link lạ trước khi bấm:** Mở Popup **BloxSafe Guard** → dán thẳng link, cả câu chat hoặc link Markdown vào ô **Soi Link** → bấm **Soi ngay** (hoặc nhấp chuột phải vào link trên web → *Soi link Server VIP bằng BloxSafe Guard*).
- **Vào phòng không cần link:** Dùng ô **Vào phòng bằng Username Roblox** ngay dưới ô Soi Link để mở trang tìm kiếm chính chủ trên `www.roblox.com`.
- **Báo cáo scam cho Admin/Mod:** Khi phát hiện link lừa đảo, bấm **Copy báo cáo gửi Mod** để chép mẫu báo cáo có sẵn link đã vô hiệu hóa dạng `hxxps://...[.]...` (tránh người khác bấm nhầm).

---

## Xử lý sự cố

| Vấn đề | Nguyên nhân | Cách khắc phục |
| :--- | :--- | :--- |
| **Link Server VIP thật vẫn bị kẹt web VNG** | Chưa bật mở thẳng App hoặc trình duyệt chặn `roblox://`. | Vào **Popup → Cài đặt** bật *"Mở thẳng App Roblox cho link Server VIP thật"*; khi hiện hộp thoại *Open Roblox?*, tick **Always allow**. |
| **Trang bạn tin tưởng bị chặn nhầm** | Đường dẫn trùng mẫu nhận diện giả mạo Roblox. | Bấm **"Tôi tin tưởng link/trang này, vẫn vào"** 2 lần để mở 1 lần, hoặc thêm tên miền vào **Cài đặt → Ngoại lệ tin cậy**. |
| **Cập nhật phiên bản mới nhưng chưa thấy đổi giao diện** | Trình duyệt giữ cache Service Worker bản cũ. | Vào `edge://extensions` hoặc `chrome://extensions` bấm **Tải lại (↻)** trên thẻ BloxSafe Guard. |
| **Cập nhật Blacklist báo lỗi mạng** | GitHub đang gián đoạn tạm thời. | Bộ luật phát hiện offline và cache blacklist đã lưu cục bộ vẫn chạy bình thường; thử bấm **Cập nhật** lại sau. |

---

## Dành cho lập trình viên

<details>
  <summary><strong>Cấu trúc mã nguồn, quyền Manifest V3 &amp; lệnh kiểm thử</strong></summary>

### Cấu trúc thư mục

```text
bloxsafe-guard/
├── .github/workflows/test.yml        # GitHub Actions kiểm thử tự động
├── manifest.json                     # Cấu hình Manifest V3 (v1.0.0) & quyền
├── LICENSE                           # Giấy phép mã nguồn mở MIT
├── _locales/{en,vi}/messages.json    # Tên & mô tả tiện ích song ngữ
├── icons/                            # icon.svg (vector gốc) & icon{16,32,48,128}.png
├── docs/popup-preview.png            # Ảnh xem trước giao diện Popup trong README
├── assets/fonts/                     # Font tự lưu: Be Vietnam Pro & JetBrains Mono
├── src/
│   ├── core/detector.js              # Bộ phân tích URL, Punycode, Markdown, DOM clone, roblox://
│   ├── core/i18n.js                  # Tự nhận diện ngôn ngữ vi/en và từ điển UI
│   ├── background/service-worker.js  # Lớp 2 onBeforeNavigate, giải mã redirect, message router
│   ├── background/blacklist-sync.js  # Đồng bộ & lọc chống đầu độc nguồn blacklist GitHub
│   ├── content/content.{js,css}      # Lớp 1 nhãn nội tuyến & Lớp 3 khóa form nhái (Shadow DOM)
│   ├── styles/tokens.css             # Token giao diện Discord Dark Graphite
│   ├── popup/popup.{html,css,js}     # Giao diện Popup (Soi Link, Lịch sử, Cài đặt)
│   ├── blocked/blocked.{html,css,js} # Màn hình chặn toàn trang (Lớp 2)
│   └── launcher/launch.{html,css,js} # Màn hình mở thẳng App Roblox
├── tests/                            # 30 unit tests (detector.test.js + i18n.test.js)
└── demo/                             # Sân test cục bộ an toàn (127.0.0.1:8787)
```

### Quyền trong `manifest.json`

- `storage`: Lưu cài đặt, nhật ký chặn (tối đa 80 mục), danh sách cá nhân và cache blacklist trong `chrome.storage.local`.
- `tabs` &amp; `webNavigation`: Chặn tab giả trước khi tải (`frameId === 0`) và chuyển hướng link Server VIP thật sang `launch.html`.
- `contextMenus`, `notifications`, `alarms`: Menu chuột phải soi link, thông báo kết quả và hẹn giờ cập nhật blacklist mỗi 12 giờ.
- `http://*/*`, `https://*/*`: Gắn nhãn/chặn form nhái trên trang và giải mã link rút gọn với `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`.

### Chạy kiểm thử &amp; Demo cục bộ (Node.js `>= 18`, không cần `npm install`)

```powershell
# Chạy 30 unit tests (Detector + i18n)
node --test tests/detector.test.js tests/i18n.test.js

# Kiểm tra cú pháp toàn bộ file JS
Get-ChildItem -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }

# Mở sân thử nghiệm an toàn tại http://localhost:8787 (dùng tên miền giả định .invalid)
node demo/serve-demo.js
```

</details>

---

## Giấy phép

Phát hành theo giấy phép mã nguồn mở [MIT](LICENSE).

<p align="right">(<a href="#readme-top">↑ Lên đầu trang</a>)</p>
