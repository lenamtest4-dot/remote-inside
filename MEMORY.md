# MEMORY.md — Remote Inside (v0.18.8)

- **Mục tiêu:** Gom các cổng nội bộ FPT (`Inside`, `FOX-ERP`/`Partner`, `Port`, `Vật tư`, `Radius`, v.v.) về giao diện 1 tay gọn nhẹ cho **Android (`.apk`)**, **iPhone (`.ipa`/Safari)** và **MacBook/PC**.
- **Đã phát hành ở `v0.18.8` (Mở nốt 4 mục BT có kiểm soát & hoàn thiện gợi ý TK/Safari):**
  - **4 mục BT cuối cùng** (trích xuất chỉ đọc từ `/app/tkbt/bt/_nuxt/`: `BPVekUlF.js`, `DJkksv0C.js`, `BluG6JJy.js`, `BkH2eTSM.js`; xác nhận 2 bước, preflight, gửi 1 lần không retry, đọc lại đối chiếu):
    1. **Giục tiến độ BT** (`replyMaintenanceUrgentDiscussion` → `POST /api/assignments/reply-discussion`, đối chiếu lại `Status` & `ReplyInfos.Note` mới nhất).
    2. **Phân tuyến BT** (`reassignMaintenanceTicket` → `POST /api/assignments/update-assign-manual-gw-v2`, 7 keys chuẩn không gửi `Note`, đối chiếu nhân sự/lịch sử).
    3. **Tích hẹn BT** (mở đọc live `optimal-assign-get-sub-teamId-main`, `get-time-zone-abillity-list-gwAsync`, `get-time-zone-abillity-4days-list-gwAsync` với `apiType: 0` cho múi đỏ `Blue2`, và ghi `updateMaintenanceAppointment` → `POST /api/origins/update-appointment-gw`, đối chiếu múi hẹn/lịch sử).
    4. **Ưu tiên BT** (`updateMaintenancePriority` → kiểm tra live `get-info-by-supid` `GroupIdStatus === 1`, gửi `POST /api/assignments/update-priority-assignment-gw` `RequestForm: 9`, đối chiếu `urgentnew === 4`).
  - **3 sửa chữ/gợi ý nhỏ:** `describeDeploymentCompletionState` bỏ `"Tạm khóa..."` ở trạng thái `2`/`null`/khác (`100` là terminal), `evaluateDeploymentCameraPhoneReadiness` làm rõ nút Sửa SĐT CMR tự mở khi đủ điều kiện, menu Safari iPhone đổi thành `Inside (8 lệnh + FOX-ERP)`.
- **Đã phát hành ở `v0.18.7`:** Đồng bộ schema BT/TK (`export-catalog`, `InfoBases`, `LevelId 5001..5005`, BT `96`/`5`, 14 trạng thái TK) + mở khóa có kiểm soát 5 thao tác ghi (`Hoàn tất phiếu TK`, `Lưu nguyên nhân lỗi BT`, `Cập nhật / Đóng phiếu BT`, `Trả tình trạng phiếu BT`, `Lưu vật tư BT` — giữ read-only dòng Camera `CheckReplace=2`).
- **Đã phát hành trước đó (`v0.18.6`–`v0.18.2`):** Vật tư tạm ứng Partner Portal chỉ đọc, tự cuộn kết quả/tab, gọn modal `TK`/`BT`, nút `Cập nhật ứng dụng` ngoài Auth Gate & thanh đỉnh, WCAG 2.2, sửa SĐT CMR (`TK`), tự tải/cài APK.
- **Khóa an toàn còn lại:** Duy nhất cổng Camera (`PORTALS.camera.locked = true` — `fli-mngt.fcam.vn`).
- **Kiểm chứng & Bảo mật:** Bộ test Node mock/tĩnh (`npm run build`, `npm test` mục 1–29, `T1`, `T2`, `cmp -s`) pass; chưa gửi lệnh ghi nào lên FOX-ERP thật từ máy dev; 0 PII/cookie/token/mật khẩu trong repo.
