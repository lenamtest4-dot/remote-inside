# MEMORY.md — Remote Inside (v0.18.7)

- **Mục tiêu:** Gom các cổng nội bộ FPT (`Inside`, `FOX-ERP`/`Partner`, `Port`, `Vật tư`, `Radius`, v.v.) về giao diện 1 tay gọn nhẹ cho **Android (`.apk`)**, **iPhone (`.ipa`/Safari)** và **MacBook/PC**.
- **Đã phát hành ở `v0.18.7` (Đồng bộ cấu trúc TK/BT & mở khóa có kiểm soát 5 thao tác ghi):**
  - **Đồng bộ cấu trúc BT & TK từ bản quét FOX-ERP (`Trợ lý cá nhân` / `4180`):**
    - **BT (`maintenance.js` + `app.js`):** Bổ sung `export-catalog`, lọc đủ chuỗi tổ tiên `InfoBases` (`maintMatchesErrorTreeAncestors`), sắp xếp `LevelId` (`5001..5005`), retry 1x đọc `get-info-errror-complete`, đồng bộ `MAINT_STATUS.ChoXacMinh (96)`, chuyển trạng thái `5` về `backlog`, đủ 8 `MAINT_CONTRACT_STATUS_LABELS` và `clSourceName` (`MaintenanceRequestFrom`); thêm `reception-channels` & `get-replace-mac`.
    - **TK (`deployment.js`):** Đồng bộ đủ 14 trạng thái (`2`, `3`, `4`, `6` + `DEPLOYMENT_TICKET_STATUS_LABELS`), mở rộng `DEPLOYMENT_CATALOG_KEYS`, thêm `get-deployment-records` (`normalizeDeploymentRecords`) & `get-customer-duplicates`.
  - **Mở khóa có kiểm soát 5 thao tác ghi (`2-step + preflight + gửi 1 lần + đọc lại đối chiếu`):**
    1. **Hoàn tất phiếu TK** (`completeDeploymentTicket` → `/api/status/completed`, chặn trạng thái kết thúc `[1, -2, -3, 3, 4, 100]`).
    2. **Lưu nguyên nhân lỗi BT** (`handleMaintSaveErrors`: `update-service-init` + `ticket-update-error-complete`, mặc định `LevelId=5001`).
    3. **Cập nhật / Đóng phiếu BT** (`updateMaintenanceTicketInfoAndStatus` → `ticket-update-and-complete` hỗ trợ `Complete` & đổi `Final_Status`).
    4. **Trả tình trạng phiếu BT** (`returnMaintenanceTicketStatus` → `return-final-status`, đọc lại xác nhận về tồn xử lý).
    5. **Lưu vật tư BT** (`updateMaintenanceEquipments` → `update-equipment`, đối chiếu đọc lại `lstUse`/`lstReturn`; giữ read-only dòng Camera `CheckReplace=2`).
- **Đã phát hành ở `v0.18.6`:** Vật tư tạm ứng (Mới/TSD/HƯ) chỉ đọc trên Partner Portal (`getEmployeeEquipmentDebt`) + nút nhảy `Mới / TSD / HƯ` từ NextGen `Theo KTV`.
- **Đã phát hành ở `v0.18.5`–`v0.18.2`:** Tự cuộn `scrollResultCardIntoView`/`scrollActiveTabIntoView`, gọn modal `TK`/`BT`, nút `Cập nhật ứng dụng` ngoài Auth Gate & thanh đỉnh, WCAG 2.2, sửa SĐT CMR (`TK`), tự tải/cài APK.
- **Khóa an toàn (6 mục tiếp tục khóa vì chưa có endpoint/payload ghi hoặc ngữ nghĩa live đầy đủ):** `PORTALS.camera.locked = true` (`fli-mngt.fcam.vn`), BT `reply-discussion` (Giục tiến độ send), BT `update-assign-manual-gw-v2` (Phân tuyến bảo trì send), đọc slot Tích hẹn live (`fetchMaintenanceAppointmentSlots`), gửi Tích hẹn BT, gửi Ưu tiên BT.
- **Kiểm chứng & Bảo mật:** Bộ test Node mô phỏng/tĩnh (`npm run build`, `npm test` mục 1–29, `T1`, `T2`, `cmp -s`) pass (chưa thử nghiệm trực tiếp trên VPN FOX-ERP thật từ máy dev); 0 PII/cookie/token/mật khẩu trong repo.
