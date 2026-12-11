# C02 / RI-05 — Đặc tả Vật Tư Bảo Trì & Chuyển Cloud FPT Camera (v1)

- **Phiên bản:** `camera-contract-v1`
- **Đội chủ trì:** Đội Remote Inside (`RI-05`, bàn giao cho đội AI cho `AI-05` & `AI-07`)
- **Trạng thái cổng Camera:** Cổng thao tác riêng (`PORTALS.camera`) trong Remote Inside **vẫn giữ `locked: true`**. Tài liệu này chốt phần logic đã quan sát & kiểm chứng trong `src/adapters/maintenance.js` và nêu rõ **3 điểm nghiệp vụ backend thực chưa được kiểm chứng**.

## 1. Dữ liệu vật tư & nhận diện FPT Camera (Đã quan sát trong `src/adapters/maintenance.js`)

- Chuẩn hóa dòng vật tư: `maintNormalizeEquipmentItem(raw, defaultIsReturn)` tạo cấu trúc thống nhất từ response phiếu (`lstUse` mặc định `IsReturn = 2`, `lstReturn` mặc định `IsReturn = 1`).
- **Nhận diện Camera (`maintIsFptCamera`):** Kiểm tra chính xác `String((item && item.ParentName) || '').trim() === 'FPT Camera'`.
- **Các trường chính của mỗi dòng vật tư:**
  - `ID`: ID dòng vật tư hiện có (`0` nếu thêm mới).
  - `CodeID`, `EQType` (`Type`), `Description` (`EQuipmentName`), `Quantity`, `FunctionName`.
  - `IsReturn`: `2` = Vật tư sử dụng (`lstUse`); `1` = Vật tư thu hồi (`lstReturn`).
  - `IsMac`: cờ yêu cầu nhập MAC (`1` = bắt buộc có MAC trên vật tư sử dụng, hoặc MAC / `CauseReturn > 0` trên vật tư thu hồi).
  - `MacAddress`: tối đa 50 ký tự, không phân biệt hoa thường khi kiểm tra trùng trong cả `lstUse` và `lstReturn`.
  - `CauseReturn`: nguyên nhân không thu hồi (chỉ áp dụng khi thu hồi mà không có MAC).
  - `ParentOrder`: số thứ tự ghép cặp Camera (`1, 2, ...`) tăng độc lập trên danh sách Camera `IsReturn = 2` và `IsReturn = 1`; vật tư không phải `FPT Camera` luôn có `ParentOrder = 0`.
  - `CheckReplace`: `2` = đã chuyển Cloud Partner xong (khóa dòng, không được xóa/sửa ngược lại trực tiếp qua web bảo trì).

## 2. Quy tắc Validate & Trạng thái sẵn sàng (`validateMaintenanceMaterials`, `evaluateMaintenanceCameraCloud`)

1. Kiểm tra chung `lstUse` (`IsReturn = 2`) & `lstReturn` (`IsReturn = 1`):
   - `MacAddress.length <= 50`.
   - Mọi dòng `lstUse` phải có `FunctionName`.
   - Dòng `lstUse` có `IsMac === 1` phải có `MacAddress`.
   - Không được có MAC trùng lặp (`case-insensitive`) trong toàn bộ `[...lstUse, ...lstReturn]`.
   - Dòng `lstReturn` có `IsMac === 1` và `Number(CauseReturn || 0) === 0` phải có `MacAddress`.
2. **Quy tắc ghép cặp Camera:**
   - Số dòng `FPT Camera` ở `lstUse` phải bằng chính xác số dòng `FPT Camera` ở `lstReturn` (`useCamCount === retCamCount`).
   - `ParentOrder` gán tuần tự `1..N` cho Camera sử dụng và `1..N` cho Camera thu hồi trong payload gửi `/api/materials/update-equipment`.
3. **Trạng thái `evaluateMaintenanceCameraCloud`:**
   - `none`: không có dòng `FPT Camera` nào (`readyForPartnerCloud = false`).
   - `transferred`: tất cả dòng Camera đều có `CheckReplace === 2` (`allTransferred = true`, `readyForPartnerCloud = false`, khóa nút xóa dòng thu hồi).
   - `ready`: `useCams.length > 0 && useCams.length === retCams.length`, đủ MAC sử dụng và đủ MAC/CauseReturn thu hồi, chưa `allTransferred` -> `readyForPartnerCloud = true`.
   - `incomplete`: thiếu cặp hoặc thiếu MAC/CauseReturn -> `readyForPartnerCloud = false`.

## 3. Trường được phép thay đổi & Trường phải giữ

- **Trường được phép sửa khi hợp lệ (`CheckReplace !== 2`):** Danh sách dòng vật tư mới chọn, `MacAddress` hợp lệ (không trùng), `CauseReturn` (khi mất/hỏng không thu hồi MAC cũ), `FunctionName` / `Quantity` theo danh mục hợp lệ.
- **Trường bắt buộc phải giữ nguyên:**
  - Mọi dòng vật tư không phải `FPT Camera` (ONUs/Modem/Cáp/Box...) đang có trên phiếu phải được giữ nguyên trong mảng `Equipment` gửi lên nếu endpoint thay thế toàn bộ danh sách (xem điểm chưa xác minh #1 bên dưới).
  - Các dòng có `CheckReplace === 2` tuyệt đối không xóa/ghi đè.
  - `ObjId`, `SupId`, `LocationID`, `ParentOrder` của từng cặp tương ứng.

## 4. Ba (3) điểm nghiệp vụ Backend FPT CHƯA ĐƯỢC KIỂM CHỨNG thực tế (Cần xác minh qua API/VPN + C02 sign-off)

Các điểm sau **chưa có bằng chứng API trực tiếp trong môi trường offline này** và là điều kiện chặn mở lại tự động hóa Camera (`AI-05`, `AI-07`, `PORTALS.camera`):

1. **Ngữ nghĩa replace-all hay merge của `/api/materials/update-equipment`:** Payload gửi `{ ObjId, SupId, LogonUser, LocationID, Request: 0, Equipment: [...] }` gồm cả `lstUse` và `lstReturn`. Chưa xác minh backend FOX-ERP thực có xóa mất vật tư không phải Camera nếu client chỉ gửi phần delta hay không; hiện bộ fixture yêu cầu **bảo toàn toàn bộ vật tư không thuộc Camera** trong `Equipment`.
2. **Giao thức Partner Cloud Transfer & bằng chứng hoàn tất thực (`CheckReplace = 2`):** Remote Inside mới liên kết sang trang Partner ticket (`partnerTicketUrl`), chưa tự gọi API nút *Chuyển Cloud / Replace MAC/Cloud* trên Partner và chưa xác minh cấu trúc response thành công cũng như hàm đọc lại (`GetTicketEquipments` / `GetMacHistoryCamera`) để phân biệt *"đã bấm nút"* với *"Cloud đã chuyển xong trên Partner"*.
3. **Mã lỗi & điều kiện biên FPT Fife / Thu hồi đã chuyển Cloud:** Hai ràng buộc từ nghiệp vụ vận hành (*Camera sử dụng phải thêm mới trước trên FPT Fife*, và *xóa dòng thu hồi đã chuyển Cloud báo lỗi phải thao tác trên app Camera*) được ghi nhận từ phản hồi vận hành/ảnh màn hình; chưa thu được raw HTTP status + JSON `Message` từ server thật khi vi phạm hai ràng buộc này.

## 5. Bộ mẫu giả (`fixtures/camera/v1`)

Xem 6 ca kiểm thử sạch không PII/MAC thật tại [`docs/handoff/fixtures/camera/v1/cases.json`](./fixtures/camera/v1/cases.json).
