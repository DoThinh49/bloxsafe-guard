# BloxSafe Guard (`v1.0.0`)

Extension trình duyệt **Manifest V3** (thuần HTML/CSS/JS, không cần build) bảo vệ 3 lớp cho người chơi **Roblox / Blox Fruits** khỏi link Server VIP giả mạo, che link Markdown, link rút gọn độc hại và trang đăng nhập Roblox nhái. Hỗ trợ **tự động nhận diện ngôn ngữ Tiếng Việt / English**, **tối ưu giao diện cảm ứng cho Android**, và cho phép người dùng **xác nhận 2 bước để mở link/trang tin tưởng** trên cả 3 lớp bảo vệ.

---

## Tính năng chính

- **Tự động nhận diện ngôn ngữ (Tiếng Việt / English):** Trình duyệt tiếng Việt tự hiển thị Tiếng Việt; người dùng quốc tế tự động hiển thị English; có thể đổi thủ công bất cứ lúc nào trong tab **Cài đặt / Settings**.
- **Bảo vệ 3 lớp:**
  1. **Gắn nhãn trên web:** Xác thực link `roblox.com` thật, bắt che link Markdown, tên miền giả, ký tự Nga (Punycode), IP Logger, link rút gọn PicSee (`bl0xps.psce.pw`...) và nút **Vào App** 1 chạm.
  2. **Chặn mở tab & Mở thẳng App Roblox:** Cắt ngang link giả trước khi tải (kể cả bấm từ **Discord Desktop App / Zalo**), giải mã link rút gọn an toàn ở nền (không gửi cookie) và tự động mở link Server VIP thật bằng `roblox://` né lỗi web VNG.
  3. **Chặn web đăng nhập nhái:** Tự khóa ô mật khẩu và phủ màn hình cảnh báo đỏ khi trang lạ nhái giao diện đăng nhập Roblox.
- **Blacklist Cộng Đồng (GitHub):** Tự đồng bộ hàng chục nghìn tên miền scam Discord/Roblox định kỳ mỗi 12 tiếng + hỗ trợ dán thêm nguồn danh sách riêng.

---

## Cách cài đặt

### Trên PC (Chrome / Edge / Cốc Cốc / Brave)
1. Vào `chrome://extensions` (hoặc `edge://extensions` / `coccoc://extensions`).
2. Bật **Chế độ dành cho nhà phát triển (Developer mode)**.
3. Chọn **Tải tiện ích đã giải nén (Load unpacked)** -> chọn thư mục `bloxsafe-guard`.

### Trên điện thoại Android (Mises Browser / Kiwi Browser)
1. Tải **Mises Browser** hoặc **Kiwi Browser** từ CH Play.
2. Chép file `bloxsafe-guard-mobile.zip` (ở thư mục `TOOL`) sang điện thoại.
3. Mở **Mises / Kiwi** -> vào mục **Extensions** -> bật **Developer mode** -> chọn **`+ (from .zip)`** -> chọn file `bloxsafe-guard-mobile.zip`.
4. Đặt Mises / Kiwi làm **trình duyệt mặc định** trên Android để bảo vệ cả khi bấm link từ app Discord Mobile / Zalo.

*(Lưu ý: iOS/iPhone hiện không cho cài trực tiếp Chrome Extension).*

---

## Kiểm thử

```powershell
# Chạy toàn bộ unit tests (Detector + i18n)
node --test tests/detector.test.js tests/i18n.test.js

# Mở sân demo cục bộ an toàn tại http://localhost:8787
node demo/serve-demo.js
```
