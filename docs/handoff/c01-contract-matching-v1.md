# C01 — Đặc tả Khớp Hợp Đồng & ID Nội Bộ (v1)

- **Phiên bản:** `c01-contract-matching-v1`
- **Đội chủ trì:** Đội Remote Inside (khớp cho `AI-01`, `AI-04`, `RI-01`)
- **Trạng thái kiểm chứng:** Đã kiểm chứng qua adapter + mock HTTP (`src/adapters/*.js`, `tai-hien-loi.mjs`); chờ đối chiếu chéo với đội AI và API FPT thực qua VPN.

## 1. Chuẩn hóa Mã hợp đồng (`normalizeContractId` / `validateContractId`)

Tham chiếu: `src/config/portals.js` (`CONTRACT_REGEX = /^[A-Z0-9._-]{3,32}$/`).

1. Loại bỏ ký tự điều khiển (`[\u0000-\u001F\u007F]`), xóa toàn bộ khoảng trắng (`\s+`), `trim()`, viết hoa toàn bộ (`toUpperCase()`).
2. Chỉ chấp nhận chuỗi khớp `^[A-Z0-9._-]{3,32}$`. Chuỗi rỗng hoặc sai định dạng -> trả `status: 'validation_error'` (`outcome: 'needs_info'`), tuyệt đối không gửi request ghi.

## 2. Quy tắc khớp theo từng cổng (Read -> Resolve Context -> Pre-Write Guard)

Mọi thao tác đọc/tải context và ghi đều **tuyệt đối không** dùng fallback lấy phần tử đầu tiên (`rows[0]`, `normalizedRows[0]`, `pickFirstRow`) khi số bản ghi là 1 hay nhiều mà mã hợp đồng không khớp chính xác.

| Cổng / Adapter | Nguồn tìm kiếm & ID nội bộ | Quy tắc khớp bắt buộc | Khi sai / thiếu / nhiều kết quả |
|---|---|---|---|
| **Port** (`src/adapters/port.js`) | `POST /FTTH_NewPort/Contract/Index_Search` (`ContractName`, `ID`) -> `GET /FTTH_NewPort/Contract/Insert/<ID>` (`#txtContact`, `#h_id`) | 1. Lọc các dòng có `normalizeContractId(r.ContractName) === expectedContract`.<br>2. Nếu không khớp nhưng `rows.length > 0` -> **chặn ngay**, **không** rơi xuống `POST /LoadData`.<br>3. Nếu có >1 `ID` khác nhau cùng `ContractName` -> **chặn** (`ambiguous_multiple_records`).<br>4. Sau khi tải `Insert/<ID>`, đối chiếu lại `detail.contractName === expectedContract` và `detail.id === row.ID`.<br>5. Trước `Insert_UpdateContact` / `InsertContract`: `validatePortWriteContext` kiểm tra lại `ctx.expectedContract`, `ctx.contextStatus === 'ok'`, `detail.contractName === expectedContract` và `detail.id` (khi `release_port` hoặc `recordMode === 'existing'`). | `status: 'contract_mismatch'` (`outcome: 'failed'`), không gửi POST ghi. |
| **Radius** (`src/adapters/radius.js`) | `POST /api/v2/NetworkConnection/GetbyObjID` (`contract`, `objID`) -> `POST /api/v2/NetworkConnection/Change` | 1. `parseRadiusLookupResponse` lọc `normalizeContractId(r.contract) === expectedContract` (không dùng `\|\| normalizedRows[0]`).<br>2. Nếu không có dòng nào khớp -> `contractMismatch: true` -> `status: 'contract_mismatch'`.<br>3. Nếu nhiều dòng có >1 `objID > 0` khác nhau -> `contract_mismatch` (`ambiguous_multiple_records`).<br>4. Trước `POST /Change`: `validateRadiusWriteContext` buộc `objID > 0`, `rec.contract` không rỗng và bằng `expectedContract`. | `status: 'contract_mismatch'` hoặc `'error'`, không gửi POST `/Change`. |
| **Inside** (`src/adapters/inside.js`) | `ViewReportDetail` (`Contract`, `ID`) -> `KillSession` / `ChangeMAC` / `ReplaceMAC/UpdateMAC` | 1. `pickExactInsideDetailRow(detailJson, expectedContract)` lọc theo `Contract` / `ContractName` / `SoHopDong` (chặn sai HĐ dù chỉ có 1 dòng; chặn nhiều dòng/nhiều `ID` khác nhau).<br>2. `killSessionLive` và `resetMacBoxLive` kiểm tra thêm `ctx.expectedContract` / `ctx.contract` / `ctx.recordContract` khớp `contractId` trước khi gọi API ghi. | `status: 'contract_mismatch'` (`outcome: 'failed'`). |
| **Triển khai & Bảo trì** (`deployment.js`, `maintenance.js`) | `ObjId`, `SupId`, `Contract` | `validateFoxWriteContext` / `validateMaintWriteContext` kiểm tra `objId > 0`, `supId > 0` (riêng `updateMaintenanceServiceInit` kiểm tra `supId > 0`), và nếu cả `contract` lẫn `expectedContract` đều có mặt thì bắt buộc bằng nhau sau chuẩn hóa. | `status: 'contract_mismatch'` hoặc `'error'` (`missing_objid`/`missing_supid`). |

## 3. Trường được phép thay đổi & Trường phải giữ khi tạo Context / Ghi

- **Trường bất biến phải giữ nguyên từ nguồn chính thức (read-only context):** `contract` / `ContractName`, `id` / `ObjId` / `objID`, `SupId`, `mac` cũ thu hồi trên thiết bị đã chốt, thông tin định danh bản ghi đang gắn kết.
- **Trường được phép thay đổi (theo lệnh nghiệp vụ):** tham số thao tác của lệnh (`portID`, `port`, `deviceName`, `statusPort`, `natStatus`, `natDescription`, `ipv6Status`, `ipv6Description`, `isKillSession`, `newMac`, `description`), **tuyệt đối không** cho tham số từ chat/UI ghi đè làm lệch `ObjId`/`ID`/`ContractName` so với hợp đồng đang yêu cầu.
- **Nguyên tắc UI + Adapter (RI-01 + RI-06):** Nút xác nhận trên UI khóa khi hợp đồng context chưa khớp, **nhưng adapter tự kiểm tra độc lập** (`validatePortWriteContext`, `validateRadiusWriteContext`, `validateFoxWriteContext`, `validateMaintWriteContext`) để bảo vệ cả khi gọi trực tiếp từ script/agent.

## 4. Bộ mẫu kiểm thử chuẩn hóa

Xem bộ fixture giả sạch tại [`docs/handoff/fixtures/c01/v1/cases.json`](./fixtures/c01/v1/cases.json).
