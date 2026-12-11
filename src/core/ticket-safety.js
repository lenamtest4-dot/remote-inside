/**
 * Tiện ích an toàn dùng chung cho thao tác Phiếu triển khai (TK) & Phiếu bảo trì (BT).
 * Lưu ý: scripts/build.mjs gộp toàn bộ src/ thành một IIFE duy nhất, vì vậy mọi định danh
 * top-level trong file này phải giữ tiền tố `ticketSafety` / `TICKET_SAFETY_`.
 */

import { normalizeContractId } from '../config/portals.js';

const TICKET_SAFETY_BENIGN_PHRASES_RE =
  /\b(kh[oô]ng\s+c[oó]\s+l[oỗ]i|kh[oô]ng\s+l[oỗ]i|no\s+errors?)\b/gi;
const TICKET_SAFETY_NEGATED_FAIL_RE =
  /(kh[oô]ng\s+th[aà]nh\s+c[oô]ng|ch[uư]a\s+th[aà]nh\s+c[oô]ng|th[aấ]t\s+b[aạ]i|t[uừ]\s+ch[oố]i|permission\s+denied|kh[oô]ng\s+h[oợ]p\s+l[eệ]|kh[oô]ng\s+c[oó]\s+quy[eề]n|l[eệ]ch\s+h[oợ]p\s+[dđ][oồ]ng)/i;

/**
 * Phân tích số nguyên an toàn theo kiểu nghiêm ngặt (chỉ nhận number nguyên an toàn hoặc chuỗi chữ số nguyên).
 * Từ chối boolean, null, undefined, mảng/object, chuỗi rỗng/khoảng trắng, số thập phân hoặc NaN/Infinity.
 */
export function ticketSafetyParseStrictInt(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^-?\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Kiểm tra giá trị có phải số nguyên dương an toàn (chỉ nhận number hoặc chuỗi chữ số nguyên dương).
 * Từ chối boolean, null, mảng/object, chuỗi rỗng, số thập phân, NaN/Infinity hoặc số vượt SafeInteger.
 */
export function ticketSafetyIsPositiveSafeInt(value) {
  const parsed = ticketSafetyParseStrictInt(value);
  return parsed !== null && parsed > 0;
}

/**
 * Phân loại tham số chọn ID (0, '0', null, undefined, chuỗi rỗng/khoảng trắng = không chọn;
 * giá trị khác chỉ hợp lệ khi là số nguyên dương an toàn).
 */
export function ticketSafetyClassifySelectedId(selectedId) {
  if (selectedId === undefined || selectedId === null || selectedId === 0 || selectedId === '0') {
    return { hasSelection: false, valid: true, value: 0 };
  }
  if (typeof selectedId === 'string' && selectedId.trim() === '') {
    return { hasSelection: false, valid: true, value: 0 };
  }
  if (!ticketSafetyIsPositiveSafeInt(selectedId)) {
    return { hasSelection: true, valid: false, value: null };
  }
  return { hasSelection: true, valid: true, value: ticketSafetyParseStrictInt(selectedId) };
}

/**
 * Loại bỏ cụm từ lành tính như "không có lỗi" trước khi kiểm tra phủ định thất bại.
 */
export function ticketSafetyScrubBenignPhrases(text) {
  return String(text || '').replace(TICKET_SAFETY_BENIGN_PHRASES_RE, ' ').trim();
}

/**
 * Phát hiện thông điệp từ chối / thất bại tường minh từ máy chủ.
 */
export function ticketSafetyIsExplicitNegativeText(text) {
  const scrubbed = ticketSafetyScrubBenignPhrases(text);
  return Boolean(scrubbed && TICKET_SAFETY_NEGATED_FAIL_RE.test(scrubbed));
}

/**
 * Làm sạch sơ bộ chuỗi thông báo lỗi từ máy chủ (gỡ HTML, che mẫu SĐT/email cơ bản).
 * Lưu ý: KHÔNG phải bộ che PII/token toàn diện; ưu tiên thông điệp cố định theo ngữ cảnh cho nhánh lỗi mới.
 */
export function ticketSafetySanitizeServerMessage(rawMessage, fallbackMessage = '') {
  const text = String(rawMessage ?? '').trim();
  if (!text || text.startsWith('<')) {
    return String(fallbackMessage || '').trim();
  }
  const stripped = text
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b0\d{8,10}\b/g, '[SĐT]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL]')
    .trim();
  if (!stripped) return String(fallbackMessage || '').trim();
  return stripped.length > 220 ? `${stripped.slice(0, 217)}…` : stripped;
}

/**
 * Tạo kết quả trạng thái unknown thống nhất sau khi đã phát lệnh ghi mà chưa xác minh được kết quả.
 */
export function ticketSafetyBuildUnknownResult(
  actionLabel,
  verification,
  detailMessage,
  targetLabel = '',
  loginUrl = ''
) {
  return {
    status: 'unknown',
    outcome: 'unknown',
    mutationAttempted: true,
    verification,
    title: `Chưa xác nhận kết quả ${actionLabel}${targetLabel ? ` (${targetLabel})` : ''}`,
    message: `${detailMessage} Vui lòng kiểm tra lại trên phiếu gốc trước khi thao tác tiếp.`,
    ...(loginUrl ? { loginUrl } : {}),
  };
}

/**
 * Tạo kết quả bị chặn trước khi phát lệnh (mutationAttempted luôn là false).
 */
export function ticketSafetyBuildBlockedResult({
  status = 'error',
  reason = '',
  message = '',
  outcome = 'failed',
} = {}) {
  return {
    ok: false,
    status,
    outcome,
    mutationAttempted: false,
    reason,
    message,
  };
}

/**
 * Kiểm tra ngữ cảnh ghi tối thiểu ở tầng adapter: ID hợp lệ và hợp đồng gửi đi khớp ngữ cảnh mong đợi.
 */
export function ticketSafetyValidateWriteContext({
  objId = 0,
  supId = 0,
  contract = '',
  expectedContract = '',
  requireObjId = true,
  requireSupId = true,
  actionLabel = 'Cập nhật phiếu',
} = {}) {
  if (requireObjId && !ticketSafetyIsPositiveSafeInt(objId)) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'missing_objid',
      message: `${actionLabel} bị chặn: thiếu ObjId hợp lệ của phiếu.`,
    });
  }
  if (requireSupId && !ticketSafetyIsPositiveSafeInt(supId)) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'missing_supid',
      message: `${actionLabel} bị chặn: thiếu SupId hợp lệ của phiếu.`,
    });
  }
  const normContract = normalizeContractId(String(contract || ''));
  const normExpected = normalizeContractId(String(expectedContract || ''));
  if (!normContract || !normExpected) {
    return ticketSafetyBuildBlockedResult({
      status: 'contract_mismatch',
      reason: 'missing_contract',
      message: `${actionLabel} bị chặn: thiếu mã hợp đồng hoặc ngữ cảnh hợp đồng xác thực.`,
    });
  }
  if (normContract !== normExpected) {
    return ticketSafetyBuildBlockedResult({
      status: 'contract_mismatch',
      reason: 'contract_mismatch',
      message: `${actionLabel} bị chặn: hợp đồng gửi đi (${normContract}) không khớp ngữ cảnh (${normExpected}).`,
    });
  }
  return { ok: true, normContract };
}

/**
 * Chạy callback đồng bộ xác nhận ngữ cảnh ngay trước thời điểm gửi request ghi thực tế.
 * Nếu callback được truyền vào, chỉ cho phép tiếp tục khi giá trị trả về là literal `true`
 * (từ chối false, undefined, Promise hoặc exception; nuốt rejection của Promise thật để tránh crash).
 */
export function ticketSafetyRunBeforeDispatch(beforeDispatch, actionLabel, meta = {}) {
  if (typeof beforeDispatch !== 'function') return { ok: true };
  let result;
  try {
    result = beforeDispatch(meta);
  } catch {
    result = false;
  }
  if (result instanceof Promise) {
    result.catch(() => {});
    result = false;
  }
  if (result === true) return { ok: true };
  return ticketSafetyBuildBlockedResult({
    status: 'cancelled',
    reason: 'context_invalidated_before_dispatch',
    message: `${actionLabel} đã hủy trước khi gửi: ngữ cảnh phiếu hoặc phiên thao tác đã thay đổi.`,
  });
}

/**
 * Đánh giá phong bì phản hồi của lệnh đọc chứng cứ/tiền kiểm:
 * yêu cầu HTTP 2xx JSON hợp lệ và loại bỏ Succeeded:false, error:true, thông điệp phủ định hoặc GraphQL errors.
 * Không ép Succeeded===true đại trà vì GraphQL có thể trả `{ Data/data }` hợp lệ không kèm cờ này.
 */
export function ticketSafetyEvaluateReadEnvelope(
  res,
  {
    fallbackMessage = 'Không đọc được dữ liệu hợp lệ từ máy chủ.',
    requirePositiveFlag = false,
    requireData = false,
    allowArrayJson = false,
  } = {}
) {
  if (!res || res.status !== 'ok') {
    const isConnOrAuth = res && (res.status === 'iam_expired' || res.status === 'offline');
    return {
      ok: false,
      status: (res && res.status) || 'error',
      reason:
        res && res.status === 'iam_expired'
          ? 'iam_expired'
          : res && res.status === 'offline'
          ? res.isTimeout
            ? 'timeout'
            : 'offline'
          : 'http_read_failed',
      message: isConnOrAuth && res.message ? res.message : fallbackMessage,
      ...(res && res.loginUrl ? { loginUrl: res.loginUrl } : {}),
    };
  }
  if (res.httpStatus !== undefined && res.httpStatus !== null) {
    const code = ticketSafetyParseStrictInt(res.httpStatus);
    if (code === null || code < 200 || code >= 300) {
      return {
        ok: false,
        status: 'error',
        reason: 'http_read_failed',
        message: fallbackMessage,
        ...(res.loginUrl ? { loginUrl: res.loginUrl } : {}),
      };
    }
  }
  const j = res.json;
  const validJson = Boolean(j && typeof j === 'object' && (!Array.isArray(j) || allowArrayJson));
  if (!validJson) {
    return {
      ok: false,
      status: 'error',
      reason: 'invalid_json_schema',
      message: fallbackMessage,
      ...(res.loginUrl ? { loginUrl: res.loginUrl } : {}),
    };
  }
  if (!Array.isArray(j)) {
    const rawMsg = ticketSafetySanitizeServerMessage(j.Message ?? j.message ?? j.error ?? '', '');
    if (j.Succeeded === false || j.succeeded === false || j.error === true) {
      return {
        ok: false,
        status: 'error',
        reason: 'envelope_failed',
        message: fallbackMessage,
      };
    }
    if (Array.isArray(j.errors) && j.errors.length > 0) {
      return {
        ok: false,
        status: 'error',
        reason: 'graphql_errors',
        message: fallbackMessage,
      };
    }
    if (ticketSafetyIsExplicitNegativeText(rawMsg)) {
      return {
        ok: false,
        status: 'error',
        reason: 'envelope_negative_message',
        message: fallbackMessage,
      };
    }
    if (requirePositiveFlag && j.Succeeded !== true && j.succeeded !== true) {
      return {
        ok: false,
        status: 'error',
        reason: 'missing_succeeded_flag',
        message: fallbackMessage,
      };
    }
  }
  const dataVal = Array.isArray(j) ? j : j.Data !== undefined ? j.Data : j.data;
  if (requireData && (dataVal === undefined || dataVal === null)) {
    return {
      ok: false,
      status: 'error',
      reason: 'missing_data',
      message: fallbackMessage,
    };
  }
  return { ok: true, json: j, data: dataVal };
}

/**
 * Phân loại kết quả lỗi transport/HTTP sau khi ĐÃ phát lệnh ghi (mutationAttempted luôn là true).
 */
export function ticketSafetyHandleHttpWriteFailure(res, actionLabel, targetLabel = '') {
  if (!res) {
    return ticketSafetyBuildUnknownResult(
      actionLabel,
      'empty_response_recheck_required',
      `Chưa xác nhận kết quả ${actionLabel}: không có phản hồi sau khi gửi lệnh.`,
      targetLabel
    );
  }
  if (res.status === 'iam_expired') {
    return ticketSafetyBuildUnknownResult(
      actionLabel,
      'iam_aftermath_recheck_required',
      `Phiên IAM chuyển hướng hoặc hết hạn ngay sau khi gửi ${actionLabel}; chưa rõ máy chủ đã lưu hay chưa. Vui lòng đăng nhập IAM lại và đối chiếu trên phiếu gốc.`,
      targetLabel,
      res.loginUrl || ''
    );
  }
  if (res.isTimeout) {
    return ticketSafetyBuildUnknownResult(
      actionLabel,
      'timeout_recheck_required',
      `Hết thời gian chờ (TIMEOUT) sau khi gửi ${actionLabel}; chưa rõ máy chủ đã xử lý hay chưa.`,
      targetLabel,
      res.loginUrl || ''
    );
  }
  if (res.status === 'offline') {
    return ticketSafetyBuildUnknownResult(
      actionLabel,
      'network_error_recheck_required',
      `Mất kết nối sau khi gửi ${actionLabel}; chưa rõ máy chủ đã nhận lệnh hay chưa.`,
      targetLabel,
      res.loginUrl || ''
    );
  }
  if (res.isEmptyResponse) {
    return ticketSafetyBuildUnknownResult(
      actionLabel,
      'empty_response_recheck_required',
      `Máy chủ trả về phản hồi rỗng sau khi gửi ${actionLabel} (HTTP ${res.httpStatus || 200}).`,
      targetLabel,
      res.loginUrl || ''
    );
  }
  if (res.isServerUncertain || res.isContradictorySuccess) {
    return ticketSafetyBuildUnknownResult(
      actionLabel,
      'http_error_recheck_required',
      `Máy chủ trả về lỗi HTTP ${res.httpStatus || 500} sau khi gửi ${actionLabel}; chưa rõ dữ liệu đã lưu hay chưa.`,
      targetLabel,
      res.loginUrl || ''
    );
  }
  if (res.isNonJson2xx) {
    if (ticketSafetyIsExplicitNegativeText(res.rawText)) {
      return {
        status: 'error',
        outcome: 'failed',
        mutationAttempted: true,
        message: `Máy chủ từ chối thao tác ${actionLabel} (phản hồi không phải JSON).`,
        ...(res.loginUrl ? { loginUrl: res.loginUrl } : {}),
      };
    }
    return ticketSafetyBuildUnknownResult(
      actionLabel,
      'ambiguous_response_recheck_required',
      `Phản hồi sau khi gửi ${actionLabel} không phải JSON chuẩn.`,
      targetLabel,
      res.loginUrl || ''
    );
  }
  return {
    status: res.status || 'error',
    outcome: 'failed',
    mutationAttempted: true,
    httpStatus: res.httpStatus || 0,
    message: ticketSafetySanitizeServerMessage(
      res.message,
      `Máy chủ từ chối thao tác ${actionLabel} (HTTP ${res.httpStatus || 'lỗi'}).`
    ),
    ...(res.loginUrl ? { loginUrl: res.loginUrl } : {}),
  };
}

/**
 * Đánh giá JSON ack sau một HTTP 2xx write request.
 * Lưu ý: ack === 'positive' CHỈ cho phép tiếp tục đọc lại xác minh, KHÔNG tự kết luận succeeded.
 */
export function ticketSafetyEvaluateWriteAck(
  json,
  actionLabel,
  fallbackErr,
  { allowPositiveData = false, targetLabel = '' } = {}
) {
  const j = json && typeof json === 'object' && !Array.isArray(json) ? json : null;
  if (!j) {
    return {
      ack: 'unknown',
      result: ticketSafetyBuildUnknownResult(
        actionLabel,
        'ambiguous_response_recheck_required',
        `Phản hồi JSON sau khi gửi ${actionLabel} không có cấu trúc xác nhận chuẩn.`,
        targetLabel
      ),
    };
  }

  const rawMsg = ticketSafetySanitizeServerMessage(j.Message ?? j.message ?? j.error ?? '', '');
  const hasExplicitNegFlag = j.Succeeded === false || j.succeeded === false || j.error === true;
  if (hasExplicitNegFlag || ticketSafetyIsExplicitNegativeText(rawMsg)) {
    return {
      ack: 'failed',
      result: {
        status: 'error',
        outcome: 'failed',
        mutationAttempted: true,
        message: rawMsg || fallbackErr,
      },
    };
  }

  const rawData = j.Data !== undefined ? j.Data : j.data;
  const isStrictNumericData =
    (typeof rawData === 'number' && Number.isFinite(rawData)) ||
    (typeof rawData === 'string' &&
      /^-?\d+(?:\.\d+)?$/.test(rawData.trim()) &&
      Number.isFinite(Number(rawData.trim())));
  const numData = isStrictNumericData ? Number(rawData) : NaN;

  if (rawData === false || (isStrictNumericData && numData <= 0)) {
    return {
      ack: 'failed',
      result: {
        status: 'error',
        outcome: 'failed',
        mutationAttempted: true,
        message: rawMsg || fallbackErr,
      },
    };
  }

  if (j.Succeeded === true || j.succeeded === true || (allowPositiveData && isStrictNumericData && numData > 0)) {
    return { ack: 'positive', message: rawMsg };
  }

  return {
    ack: 'unknown',
    result: ticketSafetyBuildUnknownResult(
      actionLabel,
      'ambiguous_response_recheck_required',
      `Máy chủ trả về phản hồi mơ hồ sau khi gửi ${actionLabel} (thiếu cờ xác nhận chuẩn).`,
      targetLabel
    ),
  };
}

/**
 * Chuẩn hóa đối tượng 4 trường Đội trưởng / Điều hành (chỉ nhận chuỗi hoặc null/undefined).
 */
export function ticketSafetyNormalizeOperatingInfo(raw, errLabel = 'Đội trưởng') {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      reason: 'invalid_operating_info_schema',
      message: `Dữ liệu ${errLabel} trả về không đúng cấu trúc đối tượng.`,
    };
  }
  for (const key of ['Name', 'InsideAccount', 'InsideEmail', 'EmpPhone']) {
    const val = raw[key];
    if (val !== undefined && val !== null && typeof val !== 'string') {
      return {
        ok: false,
        reason: 'invalid_operating_info_schema',
        message: `Thông tin ${errLabel} có trường ${key} sai định dạng.`,
      };
    }
  }
  const insideAccount = String(raw.InsideAccount || '').trim();
  if (!insideAccount) {
    return { ok: true, rows: [] };
  }
  return {
    ok: true,
    rows: [
      {
        name: String(raw.Name || '').trim(),
        insideAccount,
        insideEmail: String(raw.InsideEmail || '').trim(),
        empPhone: String(raw.EmpPhone || '').trim(),
      },
    ],
  };
}
