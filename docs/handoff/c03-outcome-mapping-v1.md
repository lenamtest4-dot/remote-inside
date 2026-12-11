# C03 — Hợp Đồng Ánh Xạ Kết Quả & Ngữ Nghĩa Thành Công / Chưa Xác Nhận (v1)

- **Phiên bản:** `c03-outcome-mapping-v1`
- **Áp dụng cho:** `port.js`, `radius.js`, `inside.js`, `deployment.js`, `maintenance.js`, `src/ui/app.js` (liên kết `RI-02` & hợp đồng `C03` của đội AI)
- **Nguyên tắc cốt lõi:** Không bao giờ mặc định `status: 'ok'` chỉ vì HTTP 200 hoặc không tìm thấy từ `"lỗi"`. Phản hồi phủ định (`Không thành công`, `Chưa thành công`, `Permission denied`), phản hồi rỗng, JSON thiếu cờ xác nhận, hoặc `TIMEOUT` sau khi đã gửi lệnh ghi đều phải phân loại rõ.

## 1. Bảng ánh xạ `status` Remote Inside <-> `outcome` chuẩn hóa C03

| `status` trong Remote Inside | `outcome` chuẩn C03 | `mutationAttempted` | Điều kiện kích hoạt | Hiển thị UI (`tone`) & hành vi |
|---|---|---|---|---|
| `ok` (khi `mode === 'live'` trên lệnh ghi) | `succeeded` | `true` | Có bằng chứng xác nhận dương tính rõ theo giao thức endpoint (vd. Port `["1", ...]`, Radius `error_code === 0` / `status === 'Success'`, Inside `status === true` / `'1'` / `ClearSerial` có `thành công`, ReplaceMACBox `status === 9`, FOX-ERP `Succeeded === true`) và **không** chứa từ phủ định. | Thẻ xanh (`ok`), log `ok`. |
| `ok` (khi `mode === 'demo'`) | *(không gộp vào live `succeeded`; tương ứng ngữ cảnh xem thử)* | `false` | Chạy ngoài môi trường userscript/VPN hoặc `forceDemo: true`. | Thẻ `ok` có nhãn `(Mô phỏng)`. Tuyệt đối không coi ngang `dry_run` thành ghi thật. |
| `unknown` | `unknown` | `true` | Hết thời gian chờ (`TIMEOUT`) khi đang gửi POST/GET ghi (`verification: 'timeout_recheck_required'`), phản hồi rỗng sau khi gửi lệnh (`empty_response_recheck_required`), hoặc HTTP 200 trả nội dung mơ hồ thiếu cờ xác nhận (`ambiguous_response_recheck_required`, vd. `"OK"`, `{}` không `status`/`error_code`). | Thẻ cảnh báo (`warn`), tiêu đề `"Chưa xác nhận kết quả"`, log `warn`. Bắt buộc kiểm tra / đối chiếu lại trước khi gửi lại lệnh. |
| `partial` *(dành cho quy trình nhiều bước phía AI/orchestrator)* | `partial` | `true` | Bước trước đã ghi nhận thay đổi thành công, bước sau lỗi/dừng; báo rõ bước đã ghi trước đó. | Cảnh báo (`warn`), không tự chạy lại toàn chuỗi mù quáng. |
| `error`, `contract_mismatch`, `iam_expired`, `offline` | `failed` | `false` nếu bị chặn trước khi gửi (vd. `contract_mismatch`, `missing_objid`); `true` nếu server từ chối | Có bằng chứng từ chối rõ (`code !== '1'`, `Succeeded === false`, `status: false`, HTTP >= 400, phủ định `Không thành công`, `Chưa thành công`, `Permission denied`, hoặc chặn sai HĐ). | Thẻ đỏ (`error`) hoặc `warn` riêng cho `iam_expired`. |
| `validation_error`, `warn` (`not_found`), `needs_scan` | `needs_info` | `false` | Thiếu Mã HĐ, sai định dạng, thiếu lựa chọn dropdown bắt buộc, hoặc chưa quét xong cấu trúc. | Không bắt đầu lệnh ghi mới. |
| *(phía điều phối AI)* | `cancelled` / `dry_run` / `duplicate` | `false` | Dừng theo thao tác người dùng, chạy thử AI, hoặc chặn trùng `operationId` ở điều phối. | Không bao giờ gộp vào `succeeded`. |

## 2. Thứ tự ưu tiên phân tích phản hồi ghi (`RI-02`)

1. **HTTP Error (`< 200` hoặc `>= 400`) & Session Expiry (401/403/IAM login HTML):** Không bao giờ kết luận thành công; trả `iam_expired` hoặc `error` (`outcome: 'failed'`).
2. **Timeout khi gửi lệnh ghi (`TIMEOUT`):** Do server có thể đã nhận và xử lý trước khi client đứt chờ, trả `status: 'unknown'`, `outcome: 'unknown'`, `mutationAttempted: true`, `verification: 'timeout_recheck_required'`.
3. **Phủ định / Từ chối trước Khẳng định:** Kiểm tra `PORT_EXPLICIT_NEGATED_FAIL_RE` / `MUTATION_ERROR_RE` / `RADIUS_NEGATED_OR_ERROR_RE` **trước** khi kiểm tra từ `"thành công"` (khắc phục lỗi `"Cập nhật không thành công"` hoặc `"Không thành công"` chứa chữ `"thành công"`). Vẫn cho phép ngoại lệ an toàn `"không có lỗi"` kèm cờ thành công tường minh (`["1", "Cập nhật thành công (không có lỗi)"]`).
4. **Phản hồi rỗng / Mơ hồ thiếu cờ:** Trả `status: 'unknown'`, `outcome: 'unknown'`, `mutationAttempted: true`.

## 3. Trường kết quả khuyến nghị giữa hai đội (`C03`)

Các adapter Remote Inside giữ nguyên `status` hiện có để tương thích UI (`'ok' | 'error' | 'unknown' | 'contract_mismatch' | 'validation_error' | 'warn' | 'iam_expired' | 'offline'`) và bổ sung trực tiếp `outcome` (`'succeeded' | 'failed' | 'unknown'`), `mutationAttempted`, và `verification` ở các nhánh ghi / chưa xác nhận; ở tầng gói lõi (`RI-08` tương lai) sẽ chuẩn hóa đủ envelope `{ operationId, action, requestedTarget, resolvedTarget, outcome, mutationAttempted, verification, steps }`.
