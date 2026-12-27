<a id="readme-top"></a>

<div align="center">

  <img alt="BloxSafe Guard Logo" src="icons/icon.svg" width="96" height="96" />

  <h1>BloxSafe Guard</h1>

  <p>
    <strong>Extension trình duyệt Manifest V3 bảo vệ người chơi Roblox &amp; Blox Fruits khỏi link Server VIP giả mạo, che link Markdown và trang đăng nhập nhái, kèm mở thẳng App Roblox bằng giao thức <code>roblox://</code>.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Manifest-V3-5865f2?style=flat-square" alt="Manifest V3" />
    <img src="https://img.shields.io/badge/Version-1.0.0-23a55a?style=flat-square" alt="Version 1.0.0" />
    <img src="https://img.shields.io/badge/Stack-Vanilla_HTML%2FCSS%2FJS-2b2d31?style=flat-square" alt="Zero-build Vanilla HTML/CSS/JS" />
    <img src="https://img.shields.io/badge/i18n-Ti%E1%BA%BFng_Vi%E1%BB%87t_%7C_English-2b2d31?style=flat-square" alt="Bilingual Vietnamese and English" />
  </p>

  <p>
    <a href="#tổng-quan">Tổng quan</a> ·
    <a href="#cài-đặt">Cài đặt (PC &amp; Android)</a> ·
    <a href="#cách-sử-dụng">Cách sử dụng</a> ·
    <a href="#kiến-trúc--cấu-trúc-mã-nguồn">Kiến trúc</a> ·
    <a href="#kiểm-thử--demo-cục-bộ">Kiểm thử</a> ·
    <a href="#xử-lý-sự-cố">Xử lý sự cố</a>
  </p>

</div>

---

## Mục lục

- [Tổng quan](#tổng-quan)
  - [Khả năng cốt lõi](#khả-năng-cốt-lõi)
  - [Quyền trình duyệt & Quyền riêng tư](#quyền-trình-duyệt--quyền-riêng-tư)
- [Yêu cầu & Tương thích trình duyệt](#yêu-cầu--tương-thích-trình-duyệt)
- [Cài đặt](#cài-đặt)
  - [Trên PC (Chrome / Microsoft Edge / Cốc Cốc / Brave)](#trên-pc-chrome--microsoft-edge--cốc-cốc--brave)
  - [Trên Android (Mises Browser / Microsoft Edge Canary)](#trên-android-mises-browser--microsoft-edge-canary)
- [Cách sử dụng](#cách-sử-dụng)
- [Kiến trúc & Cấu trúc mã nguồn](#kiến-trúc--cấu-trúc-mã-nguồn)
- [Kiểm thử & Demo cục bộ](#kiểm-thử--demo-cục-bộ)
- [Xử lý sự cố](#xử-lý-sự-cố)

---

## Tổng quan

Khi tìm đồng đội săn Leviathan hoặc vào Server VIP Blox Fruits qua Discord, YouTube, Facebook và Zalo, người chơi thường gặp hai vấn đề thực tế: link giả mạo tên miền `roblox.com` (che link Markdown, ký tự đồng hình Cyrillic/Punycode, link rút gọn làm giả khung preview như `bl0xps.psce.pw`) dùng để đánh cắp mật khẩu hoặc cookie phiên đăng nhập, và tình trạng trang web `roblox.com` khó truy cập trên mạng Việt Nam (VNG) khiến người chơi phải bật/tắt VPN liên tục chỉ để bấm link Server VIP.

**BloxSafe Guard** chạy thuần HTML, CSS và JavaScript theo chuẩn **Manifest V3** (không cần bước build hay cài gói `npm`), kiểm tra đường dẫn qua 3 lớp độc lập ngay tại trình duyệt của người dùng và chuyển trực tiếp các link Server VIP đã xác thực chính chủ sang ứng dụng Roblox cục bộ.

```text
Link trên web / bấm từ Discord Desktop, Zalo
        │
        ▼
[ Lớp 1 · content.js ]      Gắn nhãn Xanh / Vàng / Đỏ + bắt che link Markdown + nút Vào App
        │ (khi mở tab)
        ▼
[ Lớp 2 · service-worker.js ]
        ├── Link giả / IP logger / Blacklist ──► Chặn trước khi tải (blocked.html)
        ├── Link rút gọn ──► Giải mã nền (không gửi cookie) ──► Kiểm tra lại đích cuối
        └── Link VIP roblox.com chính chủ ──► Chuyển thẳng App Roblox (launch.html → roblox://)
        │ (nếu trang lạ lọt vào & giả mạo giao diện đăng nhập Roblox)
        ▼
[ Lớp 3 · content.js ]      Khóa ô mật khẩu + phủ màn hình cảnh báo đỏ (Shadow DOM)
```

### Khả năng cốt lõi

- **Xác thực tên miền chính chủ (`src/core/detector.js`):** Chỉ gắn nhãn an toàn cho tên miền gốc chính thức `roblox.com`, `ro.blox.com`, `rbxcdn.com`; nhận diện riêng Place ID của Blox Fruits Sea 1 (`2753915549`), Sea 2 (`4442272183`), Sea 3 (`7449423635`).
- **Phát hiện lừa đảo không phụ thuộc blacklist:** Bắt tên miền nhái bằng khoảng cách Damerau-Levenshtein (`r0blox`, `robiox`, `rolbox`), giải mã RFC 3492 Punycode phát hiện tấn công đồng hình Cyrillic/Greek (`xn--rblx-55dc.com`), chặn giả mạo `@` userinfo, che link Markdown Discord (`[visible](actual)`), IP logger, bookmarklet `javascript:`/`data:`, link rút gọn hệ PicSee giả khung embed (`psce.pw`, `pse.is`, `psee.io`, `picsee.io`), và đường dẫn giả `/share`, `/share-links`, `privateServerLinkCode=` trên tên miền lạ hoặc host miễn phí (`vercel.app`, `pages.dev`, `netlify.app`...).
- **Mở thẳng App Roblox né lỗi web VNG (`src/launcher/launch.js`):** Chuyển các link Server VIP chính chủ đã xác thực sang `roblox://navigation/share_links?code=...&type=Server` hoặc `roblox://experiences/start?placeId=...&linkCode=...` (từ chối tạo URI nếu mã chứa ký tự bất thường).
- **Đồng bộ danh sách đen cộng đồng (`src/background/blacklist-sync.js`):** Tải và gộp định kỳ mỗi 12 giờ (`chrome.alarms`) từ 2 nguồn GitHub công khai (`Discord-AntiScam/scam-links` và `nikolaischunk/discord-phishing-links`) lưu trong `chrome.storage.local` dưới dạng `Set` tra cứu `O(1)`; hỗ trợ dán thêm URL nguồn JSON/TXT/hosts/Adblock tùy chỉnh và luôn tự lọc bỏ tên miền Roblox chính chủ cùng danh sách trang tin cậy (Discord, YouTube, Facebook, Messenger, Zalo Web, Google...) để chống đầu độc blacklist.
- **Xác nhận 2 bước cho link tin cậy:** Cả 3 lớp chặn đều có nút *"Tôi tin tưởng link/trang này, vẫn mở/vào"* yêu cầu bấm xác nhận lần 2 (`ALLOW_ONCE` hiệu lực 2 phút cho tên miền đó; không mở các URI `javascript:`/`data:`), kèm ghi chú cách tắt tiện ích trên thanh trình duyệt nếu thấy phiền.
- **Tự động nhận diện song ngữ Việt / Anh (`src/core/i18n.js`):** Tự chọn Tiếng Việt khi trình duyệt dùng locale `vi*`, chọn English với các locale khác, hoặc đổi thủ công (`Tự động` / `Tiếng Việt` / `English`) trong tab Cài đặt.
- **Tài nguyên tự lưu & giao diện đồng bộ Discord:** Font `Be Vietnam Pro` và `JetBrains Mono` lưu cục bộ trong `assets/fonts/`, toàn bộ icon vẽ bằng SVG nội tuyến theo bảng màu `src/styles/tokens.css`, không gọi font hay CDN bên ngoài lúc chạy.

### Quyền trình duyệt & Quyền riêng tư

Các quyền khai báo trong `manifest.json` và lý do sử dụng thực tế:

| Quyền (`manifest.json`) | Mục đích sử dụng trong mã nguồn |
| :--- | :--- |
| `storage` | Lưu cài đặt, lịch sử chặn (tối đa 80 mục), danh sách cá nhân và cache blacklist cộng đồng cục bộ (`chrome.storage.local`). |
| `tabs` | Chuyển hướng tab nguy hiểm sang `src/blocked/blocked.html` và link Server VIP thật sang `src/launcher/launch.html`. |
| `webNavigation` | Lắng nghe `onBeforeNavigate` (chỉ `frameId === 0`) để cắt ngang trang giả trước khi tải. |
| `contextMenus` | Thêm mục chuột phải *"Soi link Server VIP bằng BloxSafe Guard"* (có kiểm tra khả dụng an toàn cho trình duyệt Android). |
| `notifications` | Hiển thị kết quả khi soi link bằng menu chuột phải (nếu trình duyệt hỗ trợ). |
| `alarms` | Lên lịch đồng bộ blacklist cộng đồng mỗi 720 phút (12 tiếng). |
| `http://*/*`, `https://*/*` | Chạy `src/content/content.js` quét link/form giả và giải mã chuyển hướng link rút gọn bằng `fetch(..., { redirect: 'manual', credentials: 'omit', referrerPolicy: 'no-referrer' })`. |

> [!NOTE]
> BloxSafe Guard không gửi dữ liệu người dùng về máy chủ riêng, không đọc cookie Roblox, không gửi cookie khi giải mã link rút gọn và không gọi mạng tới các tên miền thuộc danh sách IP logger.

---

## Yêu cầu & Tương thích trình duyệt

| Nền tảng | Trình duyệt hỗ trợ | Ghi chú |
| :--- | :--- | :--- |
| **PC (Windows / macOS / Linux)** | Google Chrome, Microsoft Edge, Cốc Cốc, Brave (Chromium hỗ trợ MV3) | Cài trực tiếp qua `Load unpacked`, không cần build. |
| **Android** | **Mises Browser** (nạp `.zip`), **Microsoft Edge Canary** (nạp `.crx`) | Giao diện tự đổi sang chế độ cảm ứng (`44px`) qua `@media (pointer: coarse)`. **Google Chrome Mobile** và **Cốc Cốc Mobile** hiện chưa hỗ trợ cài extension. *(Kiwi Browser đã ngừng cập nhật).* |
| **iOS (iPhone / iPad)** | Chưa hỗ trợ trực tiếp | iOS không cho nạp trực tiếp gói `.zip` Chrome Extension. |
| **Chạy test & demo cục bộ** | Node.js `>= 18` (dùng sẵn `node:test` và `node:http`, không cần `npm install`) | Kiểm chứng trên Node.js v22. |

---

## Cài đặt

### Trên PC (Chrome / Microsoft Edge / Cốc Cốc / Brave)

1. Tải mã nguồn về máy:
   ```powershell
   git clone https://github.com/DoThinh49/bloxsafe-guard.git
   ```
2. Mở trang quản lý tiện ích:
   - Chrome: `chrome://extensions`
   - Microsoft Edge: `edge://extensions`
   - Cốc Cốc: `coccoc://extensions`
   - Brave: `brave://extensions`
3. Bật **Chế độ dành cho nhà phát triển (Developer mode)**.
4. Chọn **Tải tiện ích đã giải nén (Load unpacked)** và trỏ tới thư mục `bloxsafe-guard` (chứa `manifest.json`).

### Trên Android (Mises Browser / Microsoft Edge Canary)

#### Cách 1: Mises Browser *(cài trực tiếp từ file `.zip`)*

1. Cài **Mises Browser** từ CH Play.
2. Nén thư mục chứa `manifest.json`, `_locales/`, `assets/`, `icons/`, `src/` thành file `.zip` (hoặc dùng gói `bloxsafe-guard-mobile.zip`) rồi chép sang điện thoại — **giữ nguyên file `.zip`, không giải nén**.
3. Mở **Mises Browser** → chạm biểu tượng **Extensions (mảnh ghép)** → bật **Developer mode** → chọn **`+ (from .zip/.crx/.user.js)`** → chọn file `.zip`.

#### Cách 2: Microsoft Edge Canary *(cài từ file `.crx`)*

1. Trên **Microsoft Edge PC**, vào `edge://extensions` → bật **Developer mode** → bấm **Pack extension** → chọn thư mục `bloxsafe-guard` để tạo file `.crx`, sau đó chép file `.crx` sang điện thoại.
2. Trên điện thoại Android, cài **Microsoft Edge Canary** từ CH Play.
3. Mở **Settings → About Microsoft Edge** → chạm **5–7 lần** vào dòng số phiên bản (*Build version*) để mở **Developer options**.
4. Vào **Settings → Developer options → Extension install by crx** → chọn file `.crx`.

#### Cấu hình bắt buộc trên Android để chặn link bấm từ Discord / Facebook / Zalo

> [!IMPORTANT]
> Mặc định Discord, Facebook/Messenger và Zalo mở link bằng trình duyệt mini tích hợp bên trong ứng dụng nên extension không thể can thiệp cho tới khi bạn bật mở bằng trình duyệt ngoài.

1. **Cài đặt Android → Ứng dụng → Ứng dụng mặc định → Trình duyệt:** chọn **Mises Browser** (hoặc **Edge Canary**).
2. **Discord Mobile:** **Cài đặt (⚙️) → Trình duyệt web (Web Browser)** → chọn **Mở bằng trình duyệt ngoài (External Browser)**.
3. **Facebook / Messenger:** **Cài đặt → File phương tiện (Media)** → bật **Mở liên kết bằng trình duyệt ngoài**.
4. **Zalo:** Nếu link mở trong Zalo, bấm `⋮` chọn **Mở bằng trình duyệt** hoặc copy câu chat dán vào ô **Soi Link** trong Popup.
5. Mở Popup **BloxSafe Guard → Cài đặt → Cập nhật** lần đầu để tải cache danh sách đen cộng đồng về máy.

---

## Cách sử dụng

- **Tự động trên trang web (Lớp 1):** Khi lướt Discord Web, link `roblox.com` chính chủ sẽ có nhãn xanh kèm nút **Vào App** 1 chạm; link rút gọn hoặc link lạ trong lời mời Server VIP có nhãn vàng; link giả mạo / che link Markdown bị gạch ngang đỏ và chặn click.
- **Soi Link thủ công & Tìm Username (Popup → Tab `Soi Link`):**
  - Dán trực tiếp 1 URL, cả đoạn chat có chứa link, hoặc chuỗi Markdown Discord `[https://www.roblox.com/...](https://...)` rồi bấm **Soi ngay** (`Enter`).
  - Dùng ô **Vào phòng bằng Username Roblox** để mở thẳng trang tìm kiếm chính chủ `https://www.roblox.com/search/users?keyword=...` mà không cần bấm link của người lạ.
  - Khi phát hiện link lừa đảo, bấm **Copy báo cáo gửi Mod** để chép mẫu báo cáo có sẵn link đã vô hiệu hóa dạng `hxxps://...[.]...`.
- **Nhật ký & Cài đặt (Tab `Lịch sử` & `Cài đặt`):**
  - Xem lại tối đa 80 lần chặn gần nhất và xóa lịch sử bằng thao tác xác nhận 2 lần.
  - Đổi ngôn ngữ (`Tự động` / `Tiếng Việt` / `English`), cập nhật hoặc thêm nguồn blacklist JSON/TXT cá nhân, quản lý danh sách **Chặn vĩnh viễn** / **Ngoại lệ tin cậy**, và bật/tắt từng lớp bảo vệ hoặc chế độ mở thẳng App Roblox.

---

## Kiến trúc & Cấu trúc mã nguồn

```text
bloxsafe-guard/
├── manifest.json                  # Cấu hình Manifest V3, quyền và content script
├── _locales/
│   ├── en/messages.json           # Chuỗi tên/mô tả extension (English)
│   └── vi/messages.json           # Chuỗi tên/mô tả extension (Tiếng Việt)
├── icons/
│   ├── icon.svg                   # Biểu tượng vector gốc (Carved Shield, 32×32)
│   └── icon{16,32,48,128}.png     # Icon RGBA nền trong suốt cho Chrome/Edge/Android
├── assets/fonts/                  # Font tự lưu: Be Vietnam Pro (400–700) & JetBrains Mono
├── src/
│   ├── core/
│   │   ├── detector.js            # Bộ luật phát hiện lừa đảo, Punycode, Markdown, DOM clone, roblox://
│   │   └── i18n.js                # Tự động nhận diện ngôn ngữ vi/en và từ điển giao diện
│   ├── background/
│   │   ├── service-worker.js      # Lớp 2 onBeforeNavigate, giải mã redirect an toàn, message router
│   │   └── blacklist-sync.js      # Tải, chuẩn hóa và lọc chống đầu độc nguồn blacklist GitHub
│   ├── content/
│   │   ├── content.js             # Lớp 1 gắn nhãn + Lớp 3 khóa form đăng nhập nhái (Shadow DOM)
│   │   └── content.css            # Kiểu nhãn nội tuyến trên trang web
│   ├── styles/tokens.css          # Token màu, font và trạng thái dùng chung (Discord Dark Graphite)
│   ├── popup/popup.{html,css,js}  # Giao diện Popup (Soi Link, Lịch sử, Cài đặt)
│   ├── blocked/blocked.{html,css,js}   # Màn hình chặn toàn trang (Lớp 2)
│   └── launcher/launch.{html,css,js}   # Màn hình gọi thẳng App Roblox (roblox://)
├── tests/
│   ├── detector.test.js           # 24 bài kiểm thử bộ luật phát hiện & đồng bộ blacklist
│   └── i18n.test.js               # 6 bài kiểm thử song ngữ, khớp 100% key và manifest v1.0.0
└── demo/
    ├── serve-demo.js              # Máy chủ HTTP cục bộ (127.0.0.1:8787) không phụ thuộc ngoài
    ├── test-discord.html          # Trang giả lập kênh chat Discord với link thật & link mẫu .invalid
    └── fake-roblox-login.html     # Trang giả lập form đăng nhập Roblox để kiểm thử Lớp 3
```

<details>
  <summary><strong>Xem chi tiết vòng đời xử lý của 3 lớp bảo vệ</strong></summary>

1. **Lớp 1 (`src/content/content.js`):** Khởi chạy `MutationObserver` trên trang web (bỏ qua khi đang ở chính `roblox.com`), gọi `Detector.analyzeUrl()` cho từng thẻ `a[href]`, gom batch kiểm tra `CHECK_URL_BATCH` tới `service-worker.js` cho tên miền lạ chưa nhận diện cục bộ, và chặn sự kiện `click` ở pha capture cho link `danger`/`warning`.
2. **Lớp 2 (`src/background/service-worker.js`):** Bắt `chrome.webNavigation.onBeforeNavigate` ở main frame; bỏ qua tên miền đang nằm trong `allowOnceMap` (2 phút); chuyển link Server VIP thật sang `src/launcher/launch.html`; chặn link `danger` sang `src/blocked/blocked.html`; và tự giải mã tối đa 6 bước chuyển hướng (`MAX_REDIRECT_HOPS = 6`, timeout `5000ms`, `credentials: 'omit'`) cho link rút gọn không phải IP logger.
3. **Lớp 3 (`src/content/content.js`):** Quét DOM lúc tải xong và sau `1300ms` (bỏ qua `roblox.com`, trang tin cậy và `customWhitelist`), chấm điểm qua `Detector.evaluateDomCloneSignals()`. Khi đạt `score >= 70`, vô hiệu hóa toàn bộ `input[type="password"]` và dựng lớp phủ cảnh báo trong Shadow DOM cô lập.

</details>

---

## Kiểm thử & Demo cục bộ

Chạy toàn bộ **30 unit tests** bằng trình chạy test có sẵn của Node.js (không cần cài thêm thư viện):

```powershell
node --test tests/detector.test.js tests/i18n.test.js
```

Kiểm tra cú pháp toàn bộ file JavaScript:

```powershell
Get-ChildItem -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }
```

Mở sân thử nghiệm cục bộ an toàn (toàn bộ link scam mẫu dùng tên miền giả định `.invalid` theo RFC 2606):

```powershell
node demo/serve-demo.js
```

Sau khi chạy lệnh trên, mở `http://localhost:8787/test-discord.html` để thử Lớp 1 & Lớp 2, và `http://localhost:8787/fake-roblox-login.html` để thử Lớp 3.

---

## Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
| :--- | :--- | :--- |
| **Bấm link trên Discord / Facebook Mobile không thấy chặn** | Ứng dụng đang mở link bằng trình duyệt mini tích hợp thay vì Mises / Edge Canary. | Đặt Mises / Edge Canary làm trình duyệt mặc định và bật *External Browser* trong cài đặt Discord / Facebook. |
| **Link Server VIP thật vẫn bị xoay vòng trên web VN (VNG)** | Chưa bật mở thẳng App hoặc trình duyệt chặn giao thức `roblox://`. | Vào **Popup → Cài đặt** bật *"Mở thẳng App Roblox cho link Server VIP thật"*; khi trình duyệt hỏi *Open Roblox?*, tick **Always allow** rồi bấm mở. |
| **Một trang bạn tin tưởng bị chặn nhầm** | Tên miền hoặc cấu trúc đường dẫn trùng dấu hiệu giả mạo Roblox. | Bấm nút **"Tôi tin tưởng link/trang này, vẫn vào"** 2 lần để mở 1 lần, hoặc thêm tên miền vào **Cài đặt → Ngoại lệ tin cậy**. |
| **Đã cập nhật code mới trên PC nhưng Popup vẫn hiện bản cũ** | Chrome vẫn giữ cache Service Worker cũ. | Vào `chrome://extensions` bấm nút **Tải lại (↻)** trên thẻ **BloxSafe Guard**. |
| **Bấm Cập nhật Blacklist cộng đồng báo lỗi mạng** | GitHub đang bị gián đoạn kết nối tạm thời. | Bộ luật phân tích tên miền, Markdown, Punycode, Lớp 3 và cache blacklist tải trước đó trong `chrome.storage.local` vẫn hoạt động bình thường; thử bấm **Cập nhật** lại sau. |

<p align="right">(<a href="#readme-top">↑ Lên đầu trang</a>)</p>
