# MEMORY.md — Remote Inside (v0.18.5)

- **Mục tiêu:** Gom các cổng nội bộ FPT (`Inside`, `FOX-ERP`/`Partner`, `Port`, `Vật tư`, `Radius`, v.v.) về giao diện 1 tay gọn nhẹ cho **Android (`.apk`)**, **iPhone (`.ipa`/Safari)** và **MacBook/PC**.
- **Đã phát hành ở `v0.18.5` (tối ưu UX sau giả lập 9 màn hình `v0.18.4`):**
  - **Tự cuộn thông minh:** `scrollResultCardIntoView()` tự đo chiều cao `.ri-topbar` (`scrollMarginTop = height + 12px`) và cuộn xuống `.ri-result-card` sau khi tra cứu/chạy lệnh; `scrollActiveTabIntoView()` căn tab đang chọn trên `.ri-tabs` và `.ri-sheet-tabs`.
  - **Gọn modal `TK` / `BT`:** Đổi tab con sang 1 hàng ngang `.ri-sheet-tabs` (6 tab `TK`, 5 tab `BT`), biến nút phụ header (`Mở phiếu gốc`, `Mở Chuyển Cloud (Partner)`, `Mở FOX-ERP`, `Tải lại`) thành `.ri-sheet-mini-btn`, cập nhật mô tả `TK` (sửa SĐT CMR có kiểm soát), và dùng `.ri-sheet-buttons.is-static` cho thanh `Đóng` 1 nút khỏi che nội dung; thêm test `T2.31`.
- **Đã phát hành ở `v0.18.4` (kế thừa `v0.18.3` & `v0.18.2`):**
  - **Đưa nút cập nhật ra ngoài:** Thêm `Cập nhật ứng dụng` ngay trên màn hình khóa đăng nhập `renderAuthGatePanel` (kể cả khi `checking`/`syncing`) và nút `Cập nhật` trên thanh đỉnh `renderTopBar` ở app Android/iOS (`triggerNativeAppUpdate()` zero-arg `checkForAppUpdate()`, fallback link release), giữ nguyên menu trong `Tiện ích`.
  - **Tối ưu UX/UI & WCAG 2.2:** Thẻ Auth Gate gọn, ghost-danger reset phiên, `.ri-icon-btn.ri-wide-btn` giữ thanh đỉnh 1 hàng `< 640px`, `.ri-tabs` segmented rail, nút `Dán` nổi bật, cam `#CA4800` (>= 4.7:1), `:focus-visible`, `scroll-margin-top: 64px` & test `T2.30`.
- **Đã phát hành từ `v0.18.3`:** Mở lại sửa SĐT CMR (`TK`, `Type=96` + `StatusContract=1` + `BBĐT Signed`, gửi 1 lần, chờ 15s đối chiếu `reveal-phone`); hiển thị chỉ đọc BT (`AccountReplace`, `CheckReplace=1/2`, phụ độc lập) & TK.
- **Khóa an toàn (giữ nguyên):** Khóa ghi vật tư/Camera BT, đóng/hoàn tất/trả tình trạng (`TK`/`BT`), live `save_errors`, `reply-discussion`, `update-assign-manual-gw-v2`, gửi Tích hẹn/Ưu tiên BT, tải Tích hẹn live, `PORTALS.camera.locked = true`.
- **Kiểm chứng & Bảo mật:** Bộ test Node (`npm run build`, `npm test`, `T1`, `T2` gồm `T2.31`) + giả lập Chrome headless 390×844; không ghi PII, cookie, token, mật khẩu hay mã HĐ vào repo.
