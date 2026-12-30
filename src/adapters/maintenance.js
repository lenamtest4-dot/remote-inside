/**
 * Adapter thao tac Phieu bao tri & Chuyen Cloud Camera FOX-ERP / Partner.
 * Chay truc tiep qua VPN & phien IAM hien tai, khong luu mat khau xuong bo nho.
 */

import { normalizeContractId } from '../config/portals.js';
import {
  ticketSafetyBuildBlockedResult,
  ticketSafetyBuildUnknownResult,
  ticketSafetyClassifySelectedId,
  ticketSafetyEvaluateReadEnvelope,
  ticketSafetyEvaluateWriteAck,
  ticketSafetyHandleHttpWriteFailure,
  ticketSafetyIsExplicitNegativeText,
  ticketSafetyIsPositiveSafeInt,
  ticketSafetyNormalizeOperatingInfo,
  ticketSafetyParseStrictInt,
  ticketSafetyRunBeforeDispatch,
  ticketSafetySanitizeServerMessage,
  ticketSafetyValidateWriteContext,
} from '../core/ticket-safety.js';
import {
  canWarmPortalSession,
  detectIamRedirect,
  isUserscriptEnv,
  requestPortal,
  warmPortalSession,
} from '../core/transport.js';

export const MAINT_ENDPOINTS = {
  partnerMonitor: 'http://partner.fpt.net/pt-portal/monitor',
  partnerGetContract: 'http://partner.fpt.net/pt-portal/api/portals/configs/getContract',
  partnerTicketPage: 'http://partner.fpt.net/tkbt/bt/ticket',
  foxBase: 'https://fox-erp.fpt.net/app/tkbt/bt',
  foxTicketPage: 'https://fox-erp.fpt.net/app/tkbt/bt/ticket',
  userInfo: 'https://fox-erp.fpt.net/app/tkbt/bt/api/user/info',
  loadComboConfig: 'https://fox-erp.fpt.net/app/tkbt/bt/api/configs/load-combo-config',
  getTicketStatus: 'https://fox-erp.fpt.net/app/tkbt/bt/api/tickets/get-ticket-status',
  decryptRequest: 'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/decrypt-request',
  encryptGeneral: 'https://fox-erp.fpt.net/app/tkbt/bt/api/generals/encrypt',
  getContractFromMicro:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/get-contract-from-micro',
  getContractInfo: 'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/get-contract-info',
  getListContractInfo: 'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/get-list-contract-info',
  getContractProduct: 'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/get-contract-product',
  checkOnlineSession:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/check-online-session-by-objid',
  getTicketEquipments:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/materials/get-ticket-equipments',
  getEquipmentInfos: 'https://fox-erp.fpt.net/app/tkbt/bt/api/materials/get-equipment-infos',
  getEquipmentExport: 'https://fox-erp.fpt.net/app/tkbt/bt/api/materials/get-equipment-export',
  getEquipmentMac: 'https://fox-erp.fpt.net/app/tkbt/bt/api/materials/get-equipment-mac',
  updateEquipment: 'https://fox-erp.fpt.net/app/tkbt/bt/api/materials/update-equipment',
  getMacHistoryCameraOtt:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/materials/get-mac-history-camera-ott',
  getMacHistoryCameraCombo:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/materials/get-mac-history-camera-combo',
  getInitAndErrorByTicket:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/origins/get-init-status-and-error-complete-by-ticket',
  catalogGetInfoInit: 'https://fox-erp.fpt.net/app/tkbt/bt/api/origins/catalog-get-info-init',
  updateServiceInit: 'https://fox-erp.fpt.net/app/tkbt/bt/api/origins/update-service-init',
  getInfoErrorComplete:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/get-info-errror-complete',
  exportCatalog: 'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/export-catalog',
  receptionChannels: 'https://fox-erp.fpt.net/app/tkbt/bt/api/sr/reception-channels',
  getReplaceMac: 'https://fox-erp.fpt.net/app/tkbt/bt/api/materials/get-replace-mac',
  ticketUpdateErrorComplete:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/ticket-update-error-complete',
  getDiscussionByCode:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/get-discussion-by-code',
  updateDiscussion: 'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/update-discussion',
  ticketUpdateAndComplete:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/ticket-update-and-complete',
  returnFinalStatus:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/maintenances/return-final-status',
  getReimbursementStatusNextGen:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/maintenances/get-reimbursement-status-nextgen',
  getReimbursementStatus:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/maintenances/get-reimbursement-status',
  getListRecordTicket:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/maintenances/get-list-record-ticket',
  updateFlag: 'https://fox-erp.fpt.net/app/tkbt/bt/api/implementfunctions/update-flag',
  getEsChecklistBacklog:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/tickets/get-es-checklist-backlog',
  getAppointmentHistory:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/origins/get-appointment-history',
  getHistoryReleaseOnline:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/get-history-release-online',
  getExtends: 'https://fox-erp.fpt.net/app/tkbt/bt/api/tickets/get-extends',
  getErrorEquipments: 'https://fox-erp.fpt.net/app/tkbt/bt/api/tickets/get-error-equipments',
  scanInstantMetrics:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/infra-metrics/scan-instant-metrics',
  getActiveHiFptV2: 'https://fox-erp.fpt.net/app/tkbt/bt/api/contracts/get-active-hiFpt-v2',
  getInfoEmployee: 'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/get-info-employee',
  getOperatingInfo: 'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/get-operating-info',
  getInfoAssignCco: 'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/get-info-assign-cco',
  getPriorityAssignsGw: 'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/get-priority-assigns-gw',
  getCustomerUrgentDetail:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/get-customer-urgent-detail',
  optimalAssignGetSubTeamIdMain:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/origins/optimal-assign-get-sub-teamId-main',
  getTimeZoneAbillityListGwAsync:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/origins/get-time-zone-abillity-list-gwAsync',
  getTimeZoneAbillity4DaysListGwAsync:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/origins/get-time-zone-abillity-4days-list-gwAsync',
  updateAppointmentGw: 'https://fox-erp.fpt.net/app/tkbt/bt/api/origins/update-appointment-gw',
  replyDiscussion: 'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/reply-discussion',
  updateAssignManualGwV2:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/update-assign-manual-gw-v2',
  getInfoBySupId: 'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/get-info-by-supid',
  updatePriorityAssignmentGw:
    'https://fox-erp.fpt.net/app/tkbt/bt/api/assignments/update-priority-assignment-gw',
  bbntPage: 'https://fox-erp.fpt.net/app/tkbt/bt/bbnt',
};

export const MAINT_LOOKUP_REQUEST_FROM = 9;
export const MAINT_HISTORY_RELEASE_TYPE_ID = 2;

export const MAINT_STATUS = {
  DaPhanCong: 0,
  DaXuLy: 1,
  ChuaPhanCong: 2,
  DaXuLyHoanTatQuaPhone: 3,
  DaXuLyVaDangTheoDoi: 5,
  DaNhanCa: 6,
  DangDiChuyen: 7,
  DangXuLy: 10,
  ChoXacMinh: 96,
  DongCheckList: 97,
  HuyCheckList: 100,
};

export const MAINT_CONTRACT_STATUS_LABELS = Object.freeze({
  0: 'Chờ kích hoạt',
  1: 'Bình thường',
  2: 'Ngưng vì lý do thanh toán',
  3: 'Ngưng vì tranh chấp cước',
  4: 'Ngưng vì lý do khác',
  5: 'Chủ thuê bao đi vắng',
  6: 'Đã chấm dứt hợp đồng',
  7: 'KH đang chuyển địa điểm',
  99: 'Chờ thanh lý',
});

export const MAINT_CATALOG_KEYS = {
  TICKET_STATUS: 'MaintenanceTicketStatus',
  URGENT: 'MaintenanceTicketUrgent',
  NON_SET_HIFPT: 'MaintenanceReasonNonSetHiFPT',
  REASON_IN_CABLE: 'MaintenanceReasonUseCapbleJoinR',
  REASON_MY_BAO: 'MaintenanceReasonMyBaoUnAcceptance',
  EQUIP_RETURN_CAUSE: 'MaintenanceEquipReturnCause',
  SERVICES: 'MaintenanceServices',
  WEB_NAVIGATE: 'MaintenanceWebNavigate',
  URGENT_PROGRESS_STATUS: 'TicketUrgentProgressStatus',
  REASON_ASSIGN_MANUAL: 'MaintenanceReasonAssignManual',
  REASON_TRANSFER_APPOINTMENT: 'MaintenanceReasonTransferAppointment',
  REQUEST_FROM: 'MaintenanceRequestFrom',
  CONTRACT_STATUS: 'MaintenanceContractStatus',
  EQUIP_NOT_REVOKE: 'ParentNameEquipmentNotRevoke',
  REASON_CLOSE: 'TicketReasonClose',
  RELEASE_OUT_CAUSE: 'TicketReleaseOutCause',
  RELEASE_OUT_ONSITE: 'ReasonReleaseOutOnsite',
  CHECKIN_LATE_CAUSE: 'TicketCheckInLateCause',
  INIT_STATUS: 'MaintenanceInitStatus',
  EQUIP_FUNCTION_TYPE: 'Equipment_FunctionType',
  CHECKLIST_ES_STATUS: 'ChecklistESStatus',
};

export const MAINT_DEMARCATION_LOCK_REASON = 'unverified_maint_reassign_write';
export const MAINT_APPOINTMENT_LOCK_REASON = 'unverified_maint_appointment_write';
export const MAINT_PRIORITY_LOCK_REASON = 'unverified_maint_priority_write';

export const MAINT_DISCUSSION_CODES = {
  TICKET_NOTE: 'TICKET_NOTE',
  ERROR_REASON_DESC: 'ERROR_REASON_DESC',
  CUSTOMER_URGENT: 'CUSTOMER_URGENT',
};

const MAINT_CONTRACT_FIELDS = [
  'objid',
  'contract',
  'status',
  'name',
  'fullname',
  'fullnamevn',
  'createdate',
  'firstaccess',
  'localtype',
  'localtypedesc',
  'branchcode',
  'locationid',
  'location',
  'locationl3',
  'locationname',
  'locationnumber',
  'locationstreet',
  'locationward',
  'locationdistrict',
  'macstb',
  'grouppoints',
  'odccabletype',
  'locationphone',
  'type',
  'email',
  'macaddress',
  'idclength',
  'odclength',
  'isvip',
];

function maintDecodeSafeQueryParam(rawVal) {
  if (!rawVal) return '';
  try {
    return decodeURIComponent(String(rawVal));
  } catch {
    return String(rawVal);
  }
}

function maintExtractQueryQ(rawUrl) {
  const m = String(rawUrl || '').match(/[?&]q=([^&#]+)/i);
  return m && m[1] ? maintDecodeSafeQueryParam(m[1]).trim() : '';
}

function maintFoldText(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

function maintSafeJsonParse(rawText) {
  if (typeof rawText !== 'string') return rawText;
  const trimmed = rawText.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

/**
 * Tao cap URL mo Phieu bao tri tren FOX-ERP va Partner Blazor tu cung ma hash q.
 */
export function buildMaintenanceTicketUrls(hash) {
  const clean = String(hash || '').trim();
  if (!clean) {
    return { foxUrl: '', partnerUrl: '' };
  }
  const encoded = encodeURIComponent(clean);
  return {
    foxUrl: `${MAINT_ENDPOINTS.foxTicketPage}?q=${encoded}`,
    partnerUrl: `${MAINT_ENDPOINTS.partnerTicketPage}?q=${encoded}`,
  };
}

/**
 * Tim lien ket phieu bao tri (/tkbt/bt/ticket) trong phan hoi getContract cua Partner.
 */
export function extractMaintenanceTicketLink(partnerData) {
  const list = Array.isArray(partnerData) ? partnerData : [];
  if (list.length === 0) {
    return {
      found: false,
      reason: 'not_found',
      message: 'Partner không trả về phiếu đang mở cho hợp đồng này.',
    };
  }

  for (const item of list) {
    if (!item || typeof item.url !== 'string') continue;
    const rawUrl = item.url.trim();
    if (/\/(?:app\/)?tkbt\/bt\/ticket/i.test(rawUrl)) {
      const hash = maintExtractQueryQ(rawUrl);
      if (hash) {
        const urls = buildMaintenanceTicketUrls(hash);
        const foxUrl = /\/app\/tkbt\/bt\/ticket/i.test(rawUrl) && /^https?:\/\//i.test(rawUrl)
          ? rawUrl
          : urls.foxUrl;
        return {
          found: true,
          url: foxUrl,
          partnerUrl: urls.partnerUrl,
          hash,
          isBackLog: Boolean(item.isBackLog),
          type: String(item.type || ''),
        };
      }
    }
  }

  return {
    found: false,
    reason: 'not_found',
    message: 'Hợp đồng này chưa có phiếu Bảo trì (/bt/ticket) trong kết quả Partner.',
  };
}

/**
 * Trich tham so q khi nguoi dung dang mo san trang bao tri tren fox-erp.fpt.net hoac partner.fpt.net.
 */
export function extractMaintenanceHashFromLocation(loc) {
  if (!loc) return '';
  try {
    const hostname = String(loc.hostname || '').toLowerCase();
    const pathname = String(loc.pathname || '').toLowerCase();
    const isFoxBt =
      hostname === 'fox-erp.fpt.net' &&
      (pathname.startsWith('/app/tkbt/bt/ticket') ||
        pathname.startsWith('/app/tkbt/bt/temp/ticket'));
    const isPartnerBt =
      hostname === 'partner.fpt.net' && pathname.startsWith('/tkbt/bt/ticket');
    if (!isFoxBt && !isPartnerBt) {
      return '';
    }
    return maintExtractQueryQ(String(loc.search || loc.href || ''));
  } catch {
    return '';
  }
}

/**
 * Doc danh sach lua chon tu mang load-combo-config theo ParentName.
 */
export function parseMaintenanceComboOptions(comboConfig, parentName) {
  if (!Array.isArray(comboConfig) || !parentName) {
    return [];
  }
  const group = comboConfig.find((g) => g && g.ParentName === parentName);
  const datas = group && Array.isArray(group.Datas) ? group.Datas : [];
  return datas
    .filter((d) => d && (d.Code !== undefined || d.Value !== undefined))
    .map((d) => ({
      code: d.Code !== undefined && d.Code !== null ? String(d.Code) : '',
      value: d.Value !== undefined && d.Value !== null ? Number(d.Value) : null,
      title: String(d.Tittle ?? d.Title ?? d.Desc ?? '').trim(),
      enabled: d.Enabled !== false,
      position: Number(d.Position ?? 0),
      content: String(d.Content ?? ''),
    }))
    .sort((a, b) => a.position - b.position);
}

/**
 * Sinh ma phieu chuan theo cong thuc ae(contract, createdate, index) cua FOX-ERP BT.
 */
export function buildMaintenanceTicketNo(contract, createDate, index1Based = 1, isOld = false) {
  const cleanContract = String(contract || '').trim();
  let stamp = '';
  if (createDate) {
    const d = createDate instanceof Date ? createDate : new Date(createDate);
    if (!Number.isNaN(d.getTime())) {
      const yy = String(d.getFullYear()).slice(-2);
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      stamp = `${yy}${mm}${dd}${hh}${mi}`;
    }
  }
  return `BT.${cleanContract}.${stamp}${isOld ? ' [cũ]' : `-${index1Based}`}`;
}

function maintResolveTicketStatusBucket(finalStatus, ticketStatusCfg) {
  const num = Number(finalStatus);
  const cfg = ticketStatusCfg && typeof ticketStatusCfg === 'object' ? ticketStatusCfg : {};
  const checkIn = (arr) =>
    Array.isArray(arr) &&
    arr.some((x) => {
      if (typeof x === 'number' || typeof x === 'string') return Number(x) === num;
      return x && Number(x.Value ?? x.Code ?? x.Id) === num;
    });
  if (checkIn(cfg.Backlogs)) return 'backlog';
  if (checkIn(cfg.Completes)) return 'complete';
  if (checkIn(cfg.Closes)) return 'close';
  if (checkIn(cfg.Others)) return 'other';
  if ([0, 2, 5, 6, 7, 10].includes(num)) return 'backlog';
  if ([1, 3].includes(num)) return 'complete';
  if ([97, 100].includes(num)) return 'close';
  if (num === 96) return 'other';
  return 'other';
}

function maintResolveStatusTitle(comboConfig, finalStatus) {
  const opts = parseMaintenanceComboOptions(comboConfig, MAINT_CATALOG_KEYS.TICKET_STATUS);
  const hit = opts.find((o) => Number(o.value) === Number(finalStatus));
  if (hit && hit.title) return hit.title;
  const fallback = {
    0: 'Đã phân công',
    1: 'Đã xử lý',
    2: 'Chưa phân công',
    3: 'Đã xử lý hoàn tất qua Phone',
    5: 'Đã xử lý và đang theo dõi',
    6: 'Đã nhận ca',
    7: 'Đang di chuyển',
    10: 'Đang xử lý',
    96: 'Chờ xác minh',
    97: 'Đóng CheckList',
    100: 'Hủy CheckList',
  };
  return fallback[Number(finalStatus)] || `Mã ${finalStatus}`;
}

/**
 * Lập bảng tra nhãn từ /api/contracts/export-catalog (ErrorElement / ErrorReason / ProcessingDirection5001..5005).
 */
export function buildMaintenanceExportCatalogLookup(rawRows) {
  const byCatCode = new Map();
  const procFallback = new Map();
  for (const row of Array.isArray(rawRows) ? rawRows : []) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const cat = String(row.CategoryCode ?? '').trim();
    const code = String(row.Code ?? '').trim();
    const desc = String(row.Desc ?? '').replace(/\s+/g, ' ').trim();
    if (!cat || !code || !desc) continue;
    const key = `${cat}::${code}`;
    if (!byCatCode.has(key) || row.Enabled === true) {
      byCatCode.set(key, desc);
    }
    if (
      /^ProcessingDirection/i.test(cat) &&
      (!procFallback.has(code) || (!/_BK$/i.test(cat) && row.Enabled === true))
    ) {
      procFallback.set(code, desc);
    }
  }
  const pick = (categories, code) => {
    const cleanCode = String(code ?? '').trim();
    if (!cleanCode) return '';
    for (const cat of categories) {
      const hit = byCatCode.get(`${cat}::${cleanCode}`);
      if (hit) return hit;
    }
    return '';
  };
  return {
    elementDesc: (row) => pick(['ErrorElement', 'ErrorElement_BK'], row && row.Code),
    reasonDesc: (row) => pick(['ErrorReason', 'ErrorReason_BK'], row && row.Code),
    directionDesc: (row) => {
      const cleanCode = String((row && row.Code) ?? '').trim();
      if (!cleanCode) return '';
      const rawLvl = row && row.LevelId !== undefined && row.LevelId !== null ? Number(row.LevelId) : NaN;
      if (Number.isSafeInteger(rawLvl) && rawLvl > 0) {
        const exact = pick([`ProcessingDirection${rawLvl}`, `ProcessingDirection${rawLvl}_BK`], cleanCode);
        if (exact) return exact;
      }
      return procFallback.get(cleanCode) || '';
    },
  };
}

/**
 * Bổ sung nhãn tiếng Việt còn thiếu từ export-catalog và sắp xếp hướng xử lý theo LevelId 5001..5005.
 */
export function enrichMaintenanceErrorCatalog(rawCatalog = {}, exportCatalogRows = []) {
  const src = rawCatalog && typeof rawCatalog === 'object' && !Array.isArray(rawCatalog) ? rawCatalog : {};
  const lookup = buildMaintenanceExportCatalogLookup(exportCatalogRows);

  const enrichInfos = (section, descResolver, sortByLevel = false) => {
    const infos = Array.isArray(section && section.Infos) ? section.Infos : [];
    const mapped = infos
      .filter((r) => r && typeof r === 'object' && !Array.isArray(r))
      .map((r) => {
        const curDesc = String(r.Desc ?? r.Tittle ?? '').replace(/\s+/g, ' ').trim();
        const fallbackDesc = typeof descResolver === 'function' ? descResolver(r) : '';
        return {
          ...r,
          Code: String(r.Code ?? ''),
          Desc: curDesc || fallbackDesc || String(r.Code ?? ''),
        };
      });
    if (sortByLevel) {
      mapped.sort((a, b) => {
        const la = Number(a.LevelId ?? 5001);
        const lb = Number(b.LevelId ?? 5001);
        if (la !== lb) return la - lb;
        return String(a.Code).localeCompare(String(b.Code));
      });
    }
    return {
      ...(section && typeof section === 'object' && !Array.isArray(section) ? section : {}),
      Infos: mapped,
    };
  };

  return {
    ...src,
    ErrorElement: enrichInfos(src.ErrorElement, lookup.elementDesc, false),
    ErrorReason: enrichInfos(src.ErrorReason, lookup.reasonDesc, false),
    ProcessingDiretions: enrichInfos(src.ProcessingDiretions, lookup.directionDesc, true),
  };
}

/**
 * Kiểm tra InfoBases theo đúng quy tắc tổ tiên FOX-ERP:
 * khớp cha trực tiếp (LevelId === directLevel) và toàn bộ cấp tổ tiên phía trên nếu item có khai báo LevelId đó.
 */
export function maintMatchesErrorTreeAncestors(infoBases, directLevel, selectedAncestors = []) {
  if (!Array.isArray(infoBases) || infoBases.length === 0) return true;
  const directCode = String(selectedAncestors[directLevel - 1] ?? '').trim();
  if (directCode) {
    const hasDirect = infoBases.some(
      (b) => b && Number(b.LevelId) === directLevel && String(b.Code ?? '').trim() === directCode
    );
    if (!hasDirect) return false;
  }
  for (let lvl = 1; lvl < directLevel; lvl += 1) {
    const expected = String(selectedAncestors[lvl - 1] ?? '').trim();
    if (!expected) continue;
    const basesForLvl = infoBases.filter((b) => b && Number(b.LevelId) === lvl);
    if (
      basesForLvl.length > 0 &&
      !basesForLvl.some((b) => String(b.Code ?? '').trim() === expected)
    ) {
      return false;
    }
  }
  return true;
}

function maintFormatAppointmentSummary(appt) {
  if (!appt || typeof appt !== 'object') return '';
  const pairs = [
    [appt.timezonered, appt.appointmentdatered],
    [appt.timezoneblue, appt.appointmentdateblue],
  ];
  for (const [tz, dt] of pairs) {
    const parts = [String(tz || '').trim(), String(dt || '').trim()].filter(Boolean);
    if (parts.length) {
      const count =
        Number(appt.appointmenttimes || 0) + Number(appt.appointmenttimestinpn || 0);
      return count > 0 ? `${parts.join(' • ')} (${count} lần)` : parts.join(' • ');
    }
  }
  return '';
}

function maintCalcBacklogHours(dateRef) {
  if (!dateRef) return 0;
  const d = new Date(dateRef);
  if (Number.isNaN(d.getTime())) return 0;
  const start = new Date(d);
  start.setMinutes(0, 0, 0);
  const now = new Date();
  now.setMinutes(0, 0, 0);
  return Math.max(0, Math.floor((now.getTime() - start.getTime()) / 3600000));
}

/**
 * Chuan hoa du lieu hop dong tu get-contract-from-micro hoac get-contract-info.
 */
export function normalizeMaintenanceContract(contractData, queryInfo = {}) {
  const microList =
    contractData &&
    contractData.ContractFromMicro &&
    Array.isArray(contractData.ContractFromMicro.maintenancecontract)
      ? contractData.ContractFromMicro.maintenancecontract
      : Array.isArray(contractData && contractData.maintenancecontract)
      ? contractData.maintenancecontract
      : null;

  const row = (microList && microList[0]) || (contractData && contractData.Contract) || contractData || {};
  const objPhones = Array.isArray(row.objphone)
    ? row.objphone
    : Array.isArray(contractData && contractData.Objphone)
    ? contractData.Objphone
    : [];
  const mainPhoneObj = objPhones.find((p) => p && Number(p.type) === 5) || objPhones[0] || null;
  const statusNum = Number(row.status ?? 0);

  const authObjIdRaw = row.objid ?? row.id;
  const authoritativeObjId = ticketSafetyIsPositiveSafeInt(authObjIdRaw)
    ? ticketSafetyParseStrictInt(authObjIdRaw)
    : 0;
  const authoritativeContract = normalizeContractId(String(row.contract || ''));

  const fallbackObjId = ticketSafetyIsPositiveSafeInt(queryInfo.ObjId)
    ? ticketSafetyParseStrictInt(queryInfo.ObjId)
    : 0;

  return {
    objId: authoritativeObjId || fallbackObjId,
    authoritativeObjId,
    contract: authoritativeContract || normalizeContractId(String(queryInfo.Contract || '')),
    authoritativeContract,
    fullName: String(row.fullnamevn || row.fullname || row.name || '').trim(),
    address: String(row.location || row.address || row.locationl3 || '').trim(),
    status: statusNum,
    statusName: MAINT_CONTRACT_STATUS_LABELS[statusNum] || `Mã ${statusNum}`,
    localType: Number(row.localtype ?? 0),
    localTypeDesc: String(row.localtypedesc || row.detailservice || '').trim(),
    phone: String(row.locationphone || (mainPhoneObj && mainPhoneObj.phone) || '').trim(),
    accessName: String(row.name || '').trim(),
    firstAccess: String(row.firstaccess || '').trim(),
    locationId: Number(row.locationid ?? 0),
    locationDistrict: String(row.locationdistrict || '').trim(),
    locationWard: String(row.locationward || '').trim(),
    branchCode: Number(row.branchcode ?? 0),
    groupPoints: String(row.grouppoints || '').trim(),
    odcCableType: String(row.odccabletype || '').trim(),
    macAddress: String(row.macaddress || '').trim(),
    isVip: Number(row.isvip ?? row.typeVip ?? 0),
    typeVip: Number(row.typeVip ?? row.isvip ?? 0),
    idclength: Number(row.idclength ?? 0),
    odclength: Number(row.odclength ?? 0),
  };
}

/**
 * Chuan hoa danh sach phieu bao tri tu /api/contracts/get-list-contract-info.
 */
export function normalizeMaintenanceTicketList(
  rawListData,
  contract,
  comboConfig = [],
  ticketStatusCfg = null
) {
  const src = rawListData && typeof rawListData === 'object' ? rawListData : {};
  const splists = Array.isArray(src.splist) ? src.splist : [];
  const details = Array.isArray(src.splistdetail) ? src.splistdetail : [];
  const appts = Array.isArray(src.maintenance_appointment) ? src.maintenance_appointment : [];
  const assigns = Array.isArray(src.maintenance_assignment) ? src.maintenance_assignment : [];

  const filtered = splists
    .filter((t) => t && (t.lladdressid == null || Number(t.lladdressid) === 0))
    .slice()
    .sort((a, b) => {
      const ta = a.createdate ? new Date(a.createdate).getTime() : 0;
      const tb = b.createdate ? new Date(b.createdate).getTime() : 0;
      return ta - tb;
    });

  const mapped = filtered.map((t, idx) => {
    const supId = Number(t.id ?? 0);
    const matchedDetails = details.filter(
      (d) => d && ticketSafetyParseStrictInt(d.supportlistid) === supId
    );
    const det = matchedDetails[0] || {};
    const srCode =
      matchedDetails.length === 1 && typeof matchedDetails[0].srcode === 'string'
        ? matchedDetails[0].srcode.trim()
        : '';
    const appt = appts.find((a) => a && Number(a.supid) === supId) || {};
    const ticketAssigns = assigns.filter((a) => a && Number(a.supid) === supId);
    const mainAssign = ticketAssigns.find((a) => Number(a.empstatus) === 1) || {};
    const extraAssigns = ticketAssigns.filter((a) => Number(a.empstatus) === 2);

    const finalStatus = Number(t.finalstatus ?? MAINT_STATUS.DaXuLy);
    const no = buildMaintenanceTicketNo(contract, t.createdate, idx + 1, false);
    const flag = Number(t.flag ?? 0);
    const statusBucket = maintResolveTicketStatusBucket(finalStatus, ticketStatusCfg);
    const requestFromOpts = parseMaintenanceComboOptions(comboConfig, MAINT_CATALOG_KEYS.REQUEST_FROM);
    const clSourceNum = Number(t.requestfrom ?? 0);
    const clSourceOpt = requestFromOpts.find(
      (o) =>
        (Number.isFinite(o.value) && o.value === clSourceNum) ||
        String(o.code) === String(t.requestfrom ?? '')
    );

    return {
      objId: Number(t.objid ?? 0),
      supId,
      srCode,
      no,
      flag,
      isActive: flag === 1,
      finalStatus,
      statusName: maintResolveStatusTitle(comboConfig, finalStatus),
      statusBucket,
      createDate: String(t.createdate || '').trim(),
      finishDate: String(t.finishdate || '').trim(),
      createBy: String(t.createby || '').trim(),
      addressUse: String(t.supportlocation || '').trim(),
      supportWard: String(t.supportward || '').trim(),
      supportDistrict: String(t.supportdistrict || '').trim(),
      clSource: clSourceNum,
      clSourceName: clSourceOpt ? clSourceOpt.title : '',
      locationId: Number(det.locationid ?? 0),
      deptId: Number(t.deptid ?? 0),
      partnerId: Number(det.partnerid ?? 0),
      supporter: String(t.supporter || '').trim(),
      description: String(t.description || '').trim(),
      initDesc: String(t.initdesc || '').trim(),
      initStatus: Number(t.initstatus ?? 0),
      urgentNew: t.urgentnew ?? null,
      nonSetHiFpt: t.nonsethifpt ?? null,
      reasonInCable: det.reasonincable ?? null,
      reasonMyBaoUnAcceptance: det.reasonmybaounacceptance ?? null,
      link1: String(t.link1 || '').trim(),
      link2: String(t.link2 || '').trim(),
      lengthLink: Number(t.lengthlink ?? 0),
      repreName: String(det.reprename || '').trim(),
      repreRelation: String(det.reprerelation || '').trim(),
      reprePhone: String(det.reprephone || '').trim(),
      supportPhone: String(t.supportphone || '').trim(),
      popCode: String(t.popcode || '').trim(),
      groupPoints: String(t.grouppoints || det.grouppointcore || '').trim(),
      odcCableType: String(t.odccabletype || '').trim(),
      thirtyCount: Number(det.thirtycount ?? t.thirtycount ?? 0),
      sixtyCount: Number(det.sixtycount ?? t.sixtycount ?? 0),
      thirtyRepeat: Math.max(0, Number(t.thirtyrepeat ?? 0) - 1),
      sixtyRepeat: Math.max(0, Number(det.sixtyrepeat ?? t.sixtyrepeat ?? 0)),
      phatSinh7NgayBt: String(det.phatsinh7ngaybt ?? t.phatsinh7ngaybt ?? '').trim(),
      phatSinh7NgayTk: String(det.phatsinh7ngaytk ?? t.phatsinh7ngaytk ?? '').trim(),
      backlogHours: maintCalcBacklogHours(appt.appointmentdateblue || t.createdate),
      mainEmp: {
        account: String(mainAssign.accountemp || '').trim(),
        code: String(mainAssign.codeemployee ?? mainAssign.codeemp ?? '').trim(),
        phone: String(mainAssign.empphone || '').trim(),
        email: String(mainAssign.empemail || '').trim(),
        blockId: Number(mainAssign.blockidemp ?? 0),
        blockName: String(mainAssign.blocknameemp || det.blockname || '').trim(),
        partnerName: String(mainAssign.partnername || '').trim(),
        plotsName: String(mainAssign.plotsname || det.plotsname || '').trim(),
        deptId: Number(mainAssign.deptid ?? t.deptid ?? 0),
        accountSO: Boolean(mainAssign.accountso),
      },
      extraEmps: extraAssigns.map((e) => ({
        account: String(e.accountemp || '').trim(),
        code: String(e.codeemployee ?? e.codeemp ?? '').trim(),
        phone: String(e.empphone || '').trim(),
      })),
      appointmentSummary: maintFormatAppointmentSummary(appt),
      raw: {
        ObjId: Number(t.objid ?? 0),
        SupportListId: supId,
        SrCode: srCode,
        Flag: flag,
        CheckListFinalStatus: finalStatus,
        FinishDate: t.finishdate || null,
        SupportListUrgentNew: t.urgentnew ?? null,
        NonSetHiFPT: t.nonsethifpt ?? null,
        SupportLIstDetail_ReasonInCable: det.reasonincable ?? null,
        SupportListDetail_ReasonMyBaoUnAcceptance: det.reasonmybaounacceptance ?? null,
        Link1: t.link1 ?? '',
        Link2: t.link2 ?? '',
        SupportListLengthLink: Number(t.lengthlink ?? 0),
        Partner: String(t.supporter || '').trim(),
        PartnerId: Number(det.partnerid ?? 0),
        AssignmentMainDeptId: Number(mainAssign.deptid ?? t.deptid ?? 0),
        AssignmentAccountEmp: String(mainAssign.accountemp || '').trim(),
        AssignmentBlockIdEmp: Number(mainAssign.blockidemp ?? 0),
        AssignmentCodeEmp: String(mainAssign.codeemployee ?? mainAssign.codeemp ?? '').trim(),
        SpListLocationId: Number(det.locationid ?? 0),
        DeptId: Number(t.deptid ?? 0),
        InitStatus: Number(t.initstatus ?? 0),
        CLSource: Number(t.requestfrom ?? 0),
        SupportWard: String(t.supportward || '').trim(),
        SupportDistrict: String(t.supportdistrict || '').trim(),
        SupportListSupportLocation: String(t.supportlocation || '').trim(),
        PopCode: String(t.popcode || '').trim(),
      },
    };
  });

  return mapped.sort((a, b) => {
    const ta = a.createDate ? new Date(a.createDate).getTime() : 0;
    const tb = b.createDate ? new Date(b.createDate).getTime() : 0;
    return tb - ta;
  });
}

/**
 * Chon phieu dang thao tac uu tien: selectedSupId -> Flag=1 -> dang xu ly (backlog) -> moi nhat.
 */
export function selectActiveMaintenanceTicket(tickets, selectedSupId = 0) {
  const list = Array.isArray(tickets) ? tickets : [];
  const sel = ticketSafetyClassifySelectedId(selectedSupId);
  if (sel.hasSelection) {
    if (!sel.valid) return null;
    const matches = list.filter((t) => t && ticketSafetyParseStrictInt(t.supId) === sel.value);
    return matches.length === 1 ? matches[0] : null;
  }
  return (
    list.find((t) => t && Number(t.flag) === 1) ||
    list.find((t) => t && t.statusBucket === 'backlog') ||
    list[0] ||
    null
  );
}

function maintNormalizeEquipmentItem(raw, defaultIsReturn) {
  const item = raw && typeof raw === 'object' ? raw : {};
  return {
    ID: Number(item.ID ?? 0),
    CodeID: Number(item.CodeID ?? 0),
    EQuipmentName: String(item.EQuipmentName ?? item.Description ?? '').trim(),
    DBName: String(item.DBName ?? item.Name ?? '').trim(),
    FunctionName: String(item.FunctionName ?? '').trim(),
    Quantity: Number(item.Quantity ?? 1),
    MacAddress: String(item.MacAddress ?? '').trim(),
    Type: Number(item.Type ?? item.EQType ?? 0),
    ParentName: String(item.ParentName ?? '').trim(),
    Orderby: Number(item.Orderby ?? 0),
    ParentOrder: Number(item.ParentOrder ?? 0),
    AccountReplace: String(item.AccountReplace ?? '').trim(),
    CheckReplace: Number(item.CheckReplace ?? 0),
    IsMac: Number(item.IsMac ?? 0),
    CauseReturn: Number(item.CauseReturn ?? 0),
    IsReturn: Number(item.IsReturn ?? defaultIsReturn),
  };
}

function maintIsFptCamera(item) {
  return String((item && item.ParentName) || '').trim() === 'FPT Camera';
}

/**
 * Danh gia trang thai san sang Chuyen Cloud Camera tren Partner dua tren lstUse & lstReturn.
 */
export function evaluateMaintenanceCameraCloud(lstUse = [], lstReturn = []) {
  const useList = Array.isArray(lstUse) ? lstUse : [];
  const retList = Array.isArray(lstReturn) ? lstReturn : [];
  const useCams = useList.filter(maintIsFptCamera);
  const retCams = retList.filter(maintIsFptCamera);
  const hasCameras = useCams.length > 0 || retCams.length > 0;

  if (!hasCameras) {
    return {
      hasCameras: false,
      useCameraCount: 0,
      returnCameraCount: 0,
      countsMatch: true,
      allMacsFilled: false,
      transferredCount: 0,
      pendingReplaceCount: 0,
      hasPartialTransfer: false,
      allTransferred: false,
      replacedAccounts: [],
      readyForPartnerCloud: false,
      statusCode: 'none',
      statusLabel: 'Chưa gắn thiết bị FPT Camera trên phiếu',
      hint: 'Thêm đủ Camera sử dụng (đã gắn mới trên FPT Fife) và Camera thu hồi để mở Chuyển Cloud trên Partner.',
    };
  }

  const countsMatch = useCams.length > 0 && useCams.length === retCams.length;
  const allUseMacs = useCams.every((c) => Boolean(String(c.MacAddress || '').trim()));
  const allRetMacs = retCams.every(
    (c) => Boolean(String(c.MacAddress || '').trim()) || Number(c.CauseReturn || 0) > 0
  );
  const allMacsFilled = countsMatch && allUseMacs && allRetMacs;
  const allCamRows = [...useCams, ...retCams];
  const transferredRows = allCamRows.filter((c) => Number(c.CheckReplace || 0) === 2);
  const transferredCount = transferredRows.length;
  const pendingReplaceCount = allCamRows.filter((c) => Number(c.CheckReplace || 0) === 1).length;
  const allTransferred = allCamRows.length > 0 && transferredCount === allCamRows.length;
  const hasPartialTransfer = transferredCount > 0 && !allTransferred;
  const replacedAccounts = [
    ...new Set(transferredRows.map((c) => String(c.AccountReplace || '').trim()).filter(Boolean)),
  ];

  if (transferredCount > 0 && allTransferred) {
    const accountPrefix =
      replacedAccounts.length > 0 ? `AccountReplace: ${replacedAccounts.join(', ')}. ` : '';
    return {
      hasCameras: true,
      useCameraCount: useCams.length,
      returnCameraCount: retCams.length,
      countsMatch,
      allMacsFilled,
      transferredCount,
      pendingReplaceCount,
      hasPartialTransfer: false,
      allTransferred: true,
      replacedAccounts,
      readyForPartnerCloud: false,
      statusCode: 'transferred',
      statusLabel: 'Đã chuyển Cloud (MAC Camera đã khóa)',
      hint: `${accountPrefix}Hệ thống đánh dấu CheckReplace=2 (đã chuyển Cloud xong). Trên mẫu đã khảo sát, Partner khóa chỉnh sửa cặp Camera và hiện icon dấu gạch (−) ở dòng thu hồi (người dùng nhận diện là hoàn tác, chưa bấm xác minh); thao tác hoàn tác và xóa dòng vẫn đang khóa trong app.`,
    };
  }

  if (hasPartialTransfer) {
    return {
      hasCameras: true,
      useCameraCount: useCams.length,
      returnCameraCount: retCams.length,
      countsMatch,
      allMacsFilled,
      transferredCount,
      pendingReplaceCount,
      hasPartialTransfer: true,
      allTransferred: false,
      replacedAccounts,
      readyForPartnerCloud: false,
      statusCode: 'incomplete',
      statusLabel: 'Một số dòng có CheckReplace=2 (cần kiểm tra Partner)',
      hint: 'Một số dòng Camera có CheckReplace=2 nhưng các dòng còn lại chưa ở CheckReplace=2. Cần kiểm tra trực tiếp trên Partner trước khi thao tác tiếp.',
    };
  }

  if (allMacsFilled) {
    return {
      hasCameras: true,
      useCameraCount: useCams.length,
      returnCameraCount: retCams.length,
      countsMatch: true,
      allMacsFilled: true,
      transferredCount,
      pendingReplaceCount,
      hasPartialTransfer: false,
      allTransferred: false,
      replacedAccounts,
      readyForPartnerCloud: true,
      statusCode: 'ready',
      statusLabel: `Sẵn sàng Chuyển Cloud (${useCams.length} giao / ${retCams.length} thu hồi)`,
      hint: 'Đã có đủ Camera giao và Camera thu hồi. Lưu vật tư trên phiếu rồi bấm "Mở Chuyển Cloud (Partner)" để bấm nút chuyển Cloud 1 chạm.',
    };
  }

  let reason = `Camera sử dụng: ${useCams.length} • Camera thu hồi: ${retCams.length}.`;
  if (!countsMatch) {
    reason = `Số lượng Camera sử dụng (${useCams.length}) chưa bằng Camera thu hồi (${retCams.length}).`;
  } else if (!allUseMacs || !allRetMacs) {
    reason = 'Vui lòng chọn đủ MAC Camera sử dụng và MAC Camera thu hồi (hoặc nguyên nhân không thu hồi).';
  }

  return {
    hasCameras: true,
    useCameraCount: useCams.length,
    returnCameraCount: retCams.length,
    countsMatch,
    allMacsFilled,
    transferredCount,
    pendingReplaceCount,
    hasPartialTransfer: false,
    allTransferred: false,
    replacedAccounts,
    readyForPartnerCloud: false,
    statusCode: 'incomplete',
    statusLabel: 'Chưa đủ điều kiện Chuyển Cloud',
    hint: `${reason} Lưu ý: Camera sử dụng phải đã thêm mới trên ứng dụng FPT Fife.`,
  };
}

/**
 * Chuan hoa danh sach vat tu bao tri (lstUse & lstReturn) + danh gia trang thai Camera Cloud.
 */
export function normalizeMaintenanceMaterials(rawData) {
  const src = rawData && typeof rawData === 'object' ? rawData : {};
  const lstUse = (Array.isArray(src.lstUse) ? src.lstUse : []).map((r) =>
    maintNormalizeEquipmentItem(r, 2)
  );
  const lstReturn = (Array.isArray(src.lstReturn) ? src.lstReturn : []).map((r) =>
    maintNormalizeEquipmentItem(r, 1)
  );
  return {
    lstUse,
    lstReturn,
    cameraCloudSummary: evaluateMaintenanceCameraCloud(lstUse, lstReturn),
  };
}

/**
 * Kiem tra quy tac nghiep vu vat tu bao tri truoc khi goi /api/materials/update-equipment.
 */
export function validateMaintenanceMaterials({
  objId = 0,
  supId = 0,
  locationId = 0,
  logonUser = '',
  lstUse = [],
  lstReturn = [],
} = {}) {
  const useRows = Array.isArray(lstUse) ? lstUse.map((r) => maintNormalizeEquipmentItem(r, 2)) : [];
  const retRows = Array.isArray(lstReturn)
    ? lstReturn.map((r) => maintNormalizeEquipmentItem(r, 1))
    : [];

  if (
    useRows.some((e) => e.MacAddress.length > 50) ||
    retRows.some((e) => e.MacAddress.length > 50)
  ) {
    return { valid: false, error: 'MAC thiết bị không được vượt quá 50 ký tự!' };
  }
  if (useRows.some((e) => !e.FunctionName)) {
    return { valid: false, error: 'Vui lòng chọn chức năng thiết bị sử dụng!' };
  }
  if (useRows.some((e) => Number(e.IsMac) === 1 && !e.MacAddress)) {
    return { valid: false, error: 'Vui lòng chọn MAC thiết bị sử dụng!' };
  }

  const macCounts = new Map();
  for (const row of [...useRows, ...retRows]) {
    const key = row.MacAddress.toUpperCase();
    if (!key) continue;
    macCounts.set(key, (macCounts.get(key) || 0) + 1);
  }
  for (const [, count] of macCounts.entries()) {
    if (count > 1) {
      return { valid: false, error: 'MAC thiết bị không được trùng!' };
    }
  }

  if (retRows.some((e) => Number(e.IsMac) === 1 && Number(e.CauseReturn || 0) === 0 && !e.MacAddress)) {
    return {
      valid: false,
      error: 'Vui lòng chọn MAC thu hồi, nếu không thu hồi vui lòng chọn nguyên nhân!',
    };
  }

  const useCamCount = useRows.filter(maintIsFptCamera).length;
  const retCamCount = retRows.filter(maintIsFptCamera).length;
  if (useCamCount !== retCamCount) {
    return {
      valid: false,
      error: 'Vui lòng chọn số lượng camera sử dụng = số lượng camera thu hồi!',
    };
  }

  let useCamIdx = 0;
  let retCamIdx = 0;
  const mapRow = (e, isRetFlag) => {
    const isCam = maintIsFptCamera(e);
    let parentOrder = 0;
    if (isCam) {
      parentOrder = isRetFlag === 2 ? ++useCamIdx : ++retCamIdx;
    }
    return {
      ID: Number(e.ID || 0),
      CauseReturn: Number(e.CauseReturn || 0),
      CodeID: Number(e.CodeID || 0),
      EQType: Number(e.Type || 0),
      FunctionName: String(e.FunctionName || ''),
      IsReturn: isRetFlag,
      MacAddress: String(e.MacAddress || '').trim(),
      ParentOrder: parentOrder,
      Quantity: Number(e.Quantity ?? 1),
      Description: String(e.EQuipmentName || ''),
    };
  };

  return {
    valid: true,
    error: '',
    payload: {
      ObjId: Number(objId || 0),
      SupId: Number(supId || 0),
      LogonUser: String(logonUser || '').trim(),
      LocationID: Number(locationId || 0),
      Request: 0,
      Equipment: [...useRows.map((r) => mapRow(r, 2)), ...retRows.map((r) => mapRow(r, 1))],
    },
  };
}

/**
 * Loc danh sach trang thai ket qua xu ly cho phep chuyen doi theo trang thai hien tai & quyen user.
 */
export function filterAllowedMaintenanceStatuses(
  comboConfig,
  currentFinalStatus,
  canCompleteAndFollowing = false
) {
  const cur = Number(currentFinalStatus ?? MAINT_STATUS.DaXuLy);
  const all = parseMaintenanceComboOptions(comboConfig, MAINT_CATALOG_KEYS.TICKET_STATUS);

  let filtered =
    cur === MAINT_STATUS.ChuaPhanCong
      ? all.filter((s) => Number(s.value) === MAINT_STATUS.ChuaPhanCong)
      : all.filter((s) => {
          const v = Number(s.value);
          if (v === MAINT_STATUS.ChuaPhanCong) return false;
          if (v === MAINT_STATUS.DaNhanCa && cur !== MAINT_STATUS.DaNhanCa) return false;
          if (v === MAINT_STATUS.DangDiChuyen && cur !== MAINT_STATUS.DangDiChuyen) return false;
          if (v === MAINT_STATUS.DangXuLy && cur !== MAINT_STATUS.DangXuLy) return false;
          if (
            v === MAINT_STATUS.DaXuLyVaDangTheoDoi &&
            !canCompleteAndFollowing &&
            cur !== MAINT_STATUS.DaXuLyVaDangTheoDoi
          ) {
            return false;
          }
          return v === cur || Boolean(s.enabled);
        });

  if (!filtered.some((s) => Number(s.value) === cur)) {
    const curOpt = all.find((s) => Number(s.value) === cur);
    if (curOpt) {
      filtered = [...filtered, curOpt];
    }
  }

  return filtered.slice().sort((a, b) => a.position - b.position);
}

/**
 * Kiem tra dinh dang So dien thoai nguoi dai dien (bo trong duoc phep).
 */
export function validateMaintenanceRepPhone(phone) {
  const cleaned = String(phone || '')
    .trim()
    .replace(/[\s.-]/g, '');
  if (!cleaned) {
    return { valid: true, cleaned: '', error: '' };
  }
  if (!/^(0[35789]\d{8}|84[35789]\d{8})$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: 'Số điện thoại người đại diện không hợp lệ (cần 10 số 03/05/07/08/09 hoặc 84...).',
    };
  }
  return { valid: true, cleaned, error: '' };
}

/**
 * Tao payload cho POST /api/contracts/ticket-update-and-complete.
 */
export function buildMaintenanceUpdateAndCompletePayload({
  contract = '',
  objId = 0,
  supId = 0,
  accountModify = '',
  urgentType = null,
  nonSetHiFpt = null,
  reasonInCable = null,
  reasonMyBao = null,
  link1 = '',
  link2 = '',
  lengthLink = 0,
  finalStatus = 0,
  statusCode = '',
  errorCompletes = [],
  repreName,
  repreRelation,
  reprePhone,
} = {}) {
  const payload = {
    Contract: String(contract || '').trim(),
    ObjId: Number(objId || 0),
    SupId: Number(supId || 0),
    Request: 5,
    AccountModify: String(accountModify || '').trim(),
    Final_Status: Number(finalStatus ?? 0),
  };

  if (repreName !== undefined || repreRelation !== undefined || reprePhone !== undefined) {
    payload.RepreName = String(repreName || '').trim();
    payload.RepreRelation = String(repreRelation || '').trim();
    payload.ReprePhone = String(reprePhone || '').trim();
  } else {
    payload.UrgentType = urgentType !== undefined && urgentType !== '' ? urgentType : null;
    payload.NonSetHiFPT = nonSetHiFpt !== undefined && nonSetHiFpt !== '' ? nonSetHiFpt : null;
    payload.ReasonInCable =
      reasonInCable !== undefined && reasonInCable !== '' ? reasonInCable : null;
    payload.Link1 = String(link1 || '');
    payload.Link2 = String(link2 || '');
    payload.LengthLink = Number(lengthLink) || 0;
    payload.ReasonMyBaoUnAcceptance =
      reasonMyBao !== undefined && reasonMyBao !== '' ? reasonMyBao : null;
    if (String(statusCode || '') === 'Complete') {
      payload.ErrrorCompletes = Array.isArray(errorCompletes) ? errorCompletes : [];
    }
  }

  return payload;
}

function maintYearMonthKey(dateVal) {
  if (!dateVal) return '';
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Kiem tra dieu kien hien nut "Tra tinh trang" tren phieu da hoan tat.
 */
export function canReturnMaintenanceTicketStatus({
  ticket,
  permissions,
  reimbursementStatus = 0,
  nowDate = new Date(),
} = {}) {
  if (!ticket) return false;
  const isFinished = ticket.statusBucket === 'complete' || ticket.statusBucket === 'close';
  if (!isFinished) return false;
  if (Number(reimbursementStatus ?? 0) > 0) return false;
  if (Number(ticket.flag ?? 0) !== 1) return false;
  if (!(permissions && permissions.IsReturnStatus)) return false;
  const finYm = maintYearMonthKey(ticket.finishDate);
  const nowYm = maintYearMonthKey(nowDate);
  return Boolean(finYm && nowYm && finYm === nowYm);
}

// --- Du lieu mau cho che do Preview / Demo (100% gia lap, 0 PII) ---

const DEMO_MAINT_USER_INFO = {
  Info: {
    UserName: 'demo.ktv',
    Email: 'demo@example.invalid',
    LocationId: 4,
    SubParentDesc: 'Vùng Demo',
  },
  Permissions: {
    Permission: {
      Maintenance: {
        IsUpdateTicket: 1,
        IsReturnStatus: 1,
        IsUpdateCompleteAndFollowing: true,
        IsTINPNC: false,
      },
    },
  },
};

const DEMO_MAINT_COMBO_CONFIG = [
  {
    ParentName: MAINT_CATALOG_KEYS.TICKET_STATUS,
    Datas: [
      { Code: 'Backlog', Value: 10, Tittle: 'Đang xử lý', Position: 1, Enabled: true },
      { Code: 'Complete', Value: 1, Tittle: 'Đã xử lý', Position: 2, Enabled: true },
      {
        Code: 'CompletePhone',
        Value: 3,
        Tittle: 'Đã xử lý hoàn tất qua Phone',
        Position: 3,
        Enabled: true,
      },
      {
        Code: 'Complete',
        Value: 5,
        Tittle: 'Đã xử lý và đang theo dõi',
        Position: 4,
        Enabled: true,
      },
    ],
  },
  {
    ParentName: MAINT_CATALOG_KEYS.URGENT,
    Datas: [
      { Code: '0', Tittle: 'Bình thường', Position: 1 },
      { Code: '1', Tittle: 'Gấp / KH hối', Position: 2 },
    ],
  },
  {
    ParentName: MAINT_CATALOG_KEYS.NON_SET_HIFPT,
    Datas: [
      { Code: '0', Tittle: 'Không chọn', Position: 1 },
      { Code: '1', Tittle: 'KH không dùng smartphone', Position: 2 },
    ],
  },
  {
    ParentName: MAINT_CATALOG_KEYS.REASON_IN_CABLE,
    Datas: [
      { Code: '0', Tittle: 'Không chọn', Position: 1 },
      { Code: '1', Tittle: 'Đứt cáp ngang đường không kéo mới được', Position: 2 },
    ],
  },
  {
    ParentName: MAINT_CATALOG_KEYS.REASON_MY_BAO,
    Datas: [
      { Code: '0', Tittle: 'Không chọn', Position: 1 },
      { Code: '2', Tittle: 'Mặc định', Position: 2 },
    ],
  },
  {
    ParentName: MAINT_CATALOG_KEYS.EQUIP_RETURN_CAUSE,
    Datas: [
      { Code: '0', Value: 0, Tittle: 'Thu hồi bình thường (nhập MAC)', Position: 1 },
      { Code: '1', Value: 1, Tittle: 'KH giữ thiết bị / không thu hồi được', Position: 2 },
    ],
  },
  {
    ParentName: MAINT_CATALOG_KEYS.SERVICES,
    Datas: [
      { Code: '1', Tittle: 'Internet', Position: 1 },
      { Code: '96', Tittle: 'FPT Camera', Position: 2 },
    ],
  },
  {
    ParentName: MAINT_CATALOG_KEYS.URGENT_PROGRESS_STATUS,
    Datas: [
      { Value: 2, Tittle: 'Đang xử lý', Position: 1 },
      { Value: 1, Tittle: 'Đã xử lý', Position: 2 },
    ],
  },
  {
    ParentName: MAINT_CATALOG_KEYS.REASON_ASSIGN_MANUAL,
    Datas: [
      { Value: 1, Tittle: 'Điều phối KTV xử lý bảo trì (Mẫu)', Position: 1 },
      { Value: 2, Tittle: 'KTV bận / chuyển ca hỗ trợ (Mẫu)', Position: 2 },
    ],
  },
  {
    ParentName: MAINT_CATALOG_KEYS.REASON_TRANSFER_APPOINTMENT,
    Datas: [
      { Value: 1, Tittle: 'Khách hàng bận đột xuất (Mẫu)', Position: 1 },
      { Value: 2, Tittle: 'Chuyển ca xử lý theo yêu cầu KH (Mẫu)', Position: 2 },
    ],
  },
];

const DEMO_MAINT_TICKET_STATUS_CFG = {
  Backlogs: [2, 0, 6, 7, 10, 5],
  Completes: [1, 3],
  Closes: [97, 100],
  Others: [96],
};

const DEMO_MAINT_EQUIP_INFOS = [
  {
    IdCode: 4906,
    Name: 'FCAM-IQ 3S',
    Description: 'FCAM-IQ 3S [1]',
    Type: 96,
    ParentName: 'FPT Camera',
    ReturnType: 1,
    IsMac: 1,
    UnitName: 'Cái',
    Enabled: true,
  },
  {
    IdCode: 4907,
    Name: 'FCAM-IQ 4S',
    Description: 'FCAM-IQ 4S [1]',
    Type: 96,
    ParentName: 'FPT Camera',
    ReturnType: 1,
    IsMac: 1,
    UnitName: 'Cái',
    Enabled: true,
  },
  {
    IdCode: 101,
    Name: 'AX1800GZ',
    Description: 'Modem Wi-Fi 6 AX1800GZ',
    Type: 1,
    ParentName: 'Modem',
    ReturnType: 1,
    IsMac: 1,
    UnitName: 'Cái',
    Enabled: true,
  },
  {
    IdCode: 5001,
    Name: 'Dây thuê bao quang 1 core',
    Description: 'Cáp thuê bao quang 1 core',
    Type: 3,
    ParentName: 'Cáp',
    ReturnType: 0,
    IsMac: 0,
    UnitName: 'Mét',
    Enabled: true,
  },
];

const DEMO_MAINT_CATALOG_INIT = {
  Service: {
    Infos: [
      { Code: '96', Desc: 'FPT Camera', Enabled: true, Position: 1 },
      { Code: '1', Desc: 'Internet', Enabled: true, Position: 2 },
    ],
  },
  InitStatus: {
    Infos: [
      {
        Code: '9601',
        Desc: 'Camera mất kết nối / ngoại tuyến',
        Enabled: true,
        Position: 1,
        InfoBases: [{ LevelId: 1, Code: '96' }],
      },
      {
        Code: '1001',
        Desc: 'Modem mất tín hiệu LOS đỏ',
        Enabled: true,
        Position: 2,
        InfoBases: [{ LevelId: 1, Code: '1' }],
      },
    ],
  },
};

const DEMO_MAINT_EXPORT_CATALOG = [
  { CategoryCode: 'ErrorElement', Code: 'EL_CAM', Desc: 'Thiết bị Camera hư hỏng', Enabled: true },
  { CategoryCode: 'ErrorElement', Code: 'EL_ONT', Desc: 'Cáp quang đứt / suy hao cao', Enabled: true },
  { CategoryCode: 'ErrorReason', Code: 'RS_CAM_HW', Desc: 'Lỗi phần cứng Camera — cần đổi mới & chuyển Cloud', Enabled: true },
  { CategoryCode: 'ErrorReason', Code: 'RS_FIBER', Desc: 'Đứt dây thuê bao ngoài trời', Enabled: true },
  { CategoryCode: 'ProcessingDirection5001', Code: 'DIR_SWAP_CAM', Desc: 'Đổi Camera mới & Chuyển Cloud trên Partner', Enabled: true },
  { CategoryCode: 'ProcessingDirection5001', Code: 'DIR_SPLICE', Desc: 'Hàn nối lại cáp thuê bao', Enabled: true },
];

const DEMO_MAINT_ERROR_CATALOG = {
  ErrorElement: {
    Infos: [
      {
        Code: 'EL_CAM',
        Desc: 'Thiết bị Camera hư hỏng',
        Enabled: true,
        InfoBases: [
          { LevelId: 1, Code: '96' },
          { LevelId: 2, Code: '9601' },
        ],
      },
      {
        Code: 'EL_ONT',
        Desc: 'Cáp quang đứt / suy hao cao',
        Enabled: true,
        InfoBases: [
          { LevelId: 1, Code: '1' },
          { LevelId: 2, Code: '1001' },
        ],
      },
    ],
  },
  ErrorReason: {
    Infos: [
      {
        Code: 'RS_CAM_HW',
        Desc: 'Lỗi phần cứng Camera — cần đổi mới & chuyển Cloud',
        Enabled: true,
        InfoBases: [
          { LevelId: 1, Code: '96' },
          { LevelId: 2, Code: '9601' },
          { LevelId: 3, Code: 'EL_CAM' },
        ],
      },
      {
        Code: 'RS_FIBER',
        Desc: 'Đứt dây thuê bao ngoài trời',
        Enabled: true,
        InfoBases: [
          { LevelId: 1, Code: '1' },
          { LevelId: 2, Code: '1001' },
          { LevelId: 3, Code: 'EL_ONT' },
        ],
      },
    ],
  },
  ProcessingDiretions: {
    Infos: [
      {
        Code: 'DIR_SWAP_CAM',
        Desc: 'Đổi Camera mới & Chuyển Cloud trên Partner',
        Enabled: true,
        LevelId: 5001,
        InfoBases: [
          { LevelId: 1, Code: '96' },
          { LevelId: 2, Code: '9601' },
          { LevelId: 3, Code: 'EL_CAM' },
          { LevelId: 4, Code: 'RS_CAM_HW' },
        ],
      },
      {
        Code: 'DIR_SPLICE',
        Desc: 'Hàn nối lại cáp thuê bao',
        Enabled: true,
        LevelId: 5001,
        InfoBases: [
          { LevelId: 1, Code: '1' },
          { LevelId: 2, Code: '1001' },
          { LevelId: 3, Code: 'EL_ONT' },
          { LevelId: 4, Code: 'RS_FIBER' },
        ],
      },
    ],
  },
};

function buildDemoMaintenanceState(contractId = 'SGN123456', selectedSupId = 0) {
  const cleanContract = normalizeContractId(contractId) || 'SGN123456';
  const objId = 2000001;
  const rawList = {
    splist: [
      {
        id: 880101,
        objid: objId,
        createby: 'demo.cskh',
        createdate: '2026-06-14T09:00:00',
        finishdate: '2026-06-14T14:30:00',
        finalstatus: 1,
        flag: 0,
        description: 'Kiểm tra suy hao quang định kỳ',
        initdesc: 'Mất kết nối Internet',
        supportlocation: '100 Đường Mẫu A, Phường Bến Nghé, TP.HCM',
        popcode: 'POP-DEMO-01',
        grouppoints: 'GP-DEMO-01',
        odccabletype: 'GP-DEMO-01/1',
        deptid: 10,
      },
      {
        id: 880202,
        objid: objId,
        createby: 'demo.cskh',
        createdate: '2026-11-26T08:15:00',
        finishdate: null,
        finalstatus: 10,
        flag: 1,
        description: 'Khách hàng báo Camera ngoại tuyến, yêu cầu kiểm tra đổi thiết bị',
        initdesc: 'Camera ngoại tuyến',
        supportlocation: '100 Đường Mẫu A, Phường Bến Nghé, TP.HCM',
        popcode: 'POP-DEMO-01',
        grouppoints: 'GP-DEMO-01',
        odccabletype: 'GP-DEMO-01/1',
        deptid: 10,
        urgentnew: 0,
        nonsethifpt: 0,
        link1: '',
        link2: '',
        lengthlink: 0,
        supporter: 'TIN (Mẫu)',
      },
    ],
    splistdetail: [
      {
        supportlistid: 880101,
        srcode: 'SR-DEMO-880101',
        locationid: 4,
        partnerid: 10,
        blockname: 'Block Demo 1',
      },
      {
        supportlistid: 880202,
        srcode: 'SR-DEMO-880202',
        locationid: 4,
        partnerid: 10,
        blockname: 'Block Demo 1',
        reprename: 'Nguyễn Văn Mẫu',
        reprerelation: 'Chính chủ',
        reprephone: '0901234567',
        reasonincable: 0,
        reasonmybaounacceptance: 2,
      },
    ],
    maintenance_appointment: [
      {
        supid: 880202,
        timezoneblue: '08:00 - 10:00',
        appointmentdateblue: '2026-11-26T10:00:00',
        appointmenttimes: 1,
        appointmenttimestinpn: 0,
      },
    ],
    maintenance_assignment: [
      {
        supid: 880101,
        empstatus: 1,
        accountemp: 'demo.ktv1',
        codeemp: 'KTV001',
        empphone: '0900000001',
        blocknameemp: 'Block Demo 1',
        deptid: 10,
      },
      {
        supid: 880202,
        empstatus: 1,
        accountemp: 'demo.ktv',
        codeemp: 'KTV002',
        codeemployee: 'KTV002',
        empphone: '0900000002',
        blockidemp: 101,
        blocknameemp: 'Block Demo 1',
        partnername: 'TIN (Mẫu)',
        deptid: 10,
      },
    ],
  };

  const contract = normalizeMaintenanceContract({
    objid: objId,
    contract: cleanContract,
    fullname: 'Khách hàng Bảo Trì Mẫu',
    location: '100 Đường Mẫu A, Phường Bến Nghé, TP.HCM',
    status: 1,
    localtypedesc: 'Internet + FPT Camera (Mẫu)',
    locationphone: '0901234567',
    locationid: 4,
    grouppoints: 'GP-DEMO-01',
    odccabletype: 'GP-DEMO-01/1',
  });

  const tickets = normalizeMaintenanceTicketList(
    rawList,
    cleanContract,
    DEMO_MAINT_COMBO_CONFIG,
    DEMO_MAINT_TICKET_STATUS_CFG
  );
  const ticket = selectActiveMaintenanceTicket(tickets, selectedSupId);
  const materials = normalizeMaintenanceMaterials({
    lstUse: [
      {
        ID: 1,
        CodeID: 4906,
        EQuipmentName: 'FCAM-IQ 3S [1]',
        DBName: 'FCAM-IQ 3S',
        FunctionName: 'FPT Camera',
        Quantity: 1,
        MacAddress: 'DEMO-CAM-NEW-0001',
        Type: 96,
        ParentName: 'FPT Camera',
        ParentOrder: 1,
        CheckReplace: 0,
        IsMac: 1,
        CauseReturn: 0,
        IsReturn: 2,
      },
    ],
    lstReturn: [
      {
        ID: 2,
        CodeID: 4907,
        EQuipmentName: 'FCAM-IQ 4S [1]',
        DBName: 'FCAM-IQ 4S',
        FunctionName: '',
        Quantity: 1,
        MacAddress: 'DEMO-CAM-OLD-0001',
        Type: 96,
        ParentName: 'FPT Camera',
        ParentOrder: 1,
        CheckReplace: 0,
        IsMac: 1,
        CauseReturn: 0,
        IsReturn: 1,
      },
    ],
  });

  return {
    contract,
    tickets,
    ticket,
    materials,
    urls: buildMaintenanceTicketUrls('demo_bt_token'),
  };
}

// --- Tang giao tiep HTTP JSON cho FOX-ERP /app/tkbt/bt ---

async function maintRequestJson(
  url,
  bodyObj = null,
  { method = 'POST', timeout = 15000, loginUrl = MAINT_ENDPOINTS.foxTicketPage } = {}
) {
  const headers = { Accept: 'application/json' };
  let data = null;
  if (method !== 'GET' && bodyObj !== null && bodyObj !== undefined) {
    headers['Content-Type'] = 'application/json';
    data = typeof bodyObj === 'string' ? bodyObj : JSON.stringify(bodyObj);
  }

  const res = await requestPortal({
    url,
    method,
    headers,
    data,
    timeout,
  });

  if (res.error === 'NETWORK_ERROR' || res.error === 'TIMEOUT' || res.status === 0) {
    return {
      status: 'offline',
      isTimeout: res.error === 'TIMEOUT',
      errorCode: res.error || '',
      message: 'Không kết nối được tới FOX-ERP / Partner. Hãy kiểm tra lại VPN công ty.',
      loginUrl,
    };
  }

  const iamCheck = detectIamRedirect({
    status: res.status,
    finalUrl: res.finalUrl,
    responseText: res.responseText,
    requestedUrl: url,
  });
  if (iamCheck.expired) {
    return {
      status: 'iam_expired',
      httpStatus: Number(res.status || 0),
      message: iamCheck.reason || 'Phiên đăng nhập IAM chưa sẵn sàng hoặc đã hết hạn.',
      loginUrl,
    };
  }

  const rawText = String(res.responseText || '').trim();
  if (rawText.startsWith('<')) {
    return {
      status: 'iam_expired',
      httpStatus: Number(res.status || 0),
      message: 'Máy chủ trả về trang đăng nhập thay vì JSON. Vui lòng đăng nhập IAM lại.',
      loginUrl,
    };
  }

  const httpStatus = Number(res.status || 0);
  const isHttp2xx = httpStatus >= 200 && httpStatus < 300;
  const json = maintSafeJsonParse(rawText);
  const hasJsonObj = json !== null && (typeof json === 'object' || Array.isArray(json));

  if (!isHttp2xx) {
    const isContradictorySuccess =
      hasJsonObj && !Array.isArray(json) && (json.Succeeded === true || json.succeeded === true);
    const serverMsg =
      !isContradictorySuccess && hasJsonObj && !Array.isArray(json)
        ? ticketSafetySanitizeServerMessage(json.Message || json.message || json.error || '', '')
        : '';
    return {
      status: 'error',
      httpStatus,
      json: hasJsonObj ? json : null,
      rawText,
      isEmptyResponse: !rawText,
      isServerUncertain: httpStatus >= 500,
      isContradictorySuccess,
      message: serverMsg || `Máy chủ trả về lỗi HTTP ${httpStatus}.`,
      loginUrl,
    };
  }

  if (!rawText) {
    return {
      status: 'error',
      httpStatus,
      json: null,
      rawText: '',
      isEmptyResponse: true,
      message: `Phản hồi rỗng từ máy chủ (HTTP ${httpStatus}).`,
      loginUrl,
    };
  }

  if (!hasJsonObj) {
    return {
      status: 'error',
      httpStatus,
      json: null,
      rawText,
      isEmptyResponse: false,
      isNonJson2xx: true,
      message: `Phản hồi không đúng định dạng JSON (HTTP ${httpStatus}).`,
      loginUrl,
    };
  }

  return { status: 'ok', httpStatus, json, rawText, loginUrl };
}

async function maintWarmupAndRetryJson(url, bodyObj, warmupUrl, opts = {}) {
  const first = await maintRequestJson(url, bodyObj, opts);
  if (first.status !== 'iam_expired' || !warmupUrl) {
    return first;
  }
  if (canWarmPortalSession()) {
    await warmPortalSession(warmupUrl, { timeout: 12000 });
  } else {
    await requestPortal({ url: warmupUrl, method: 'GET', timeout: 10000 });
  }
  return maintRequestJson(url, bodyObj, opts);
}

function maintBuildContractMicroQuery(contractId) {
  const escaped = String(contractId || '').replace(/"/g, '\\"');
  return `{ maintenancecontract ( contract:"${escaped}" ){ ${MAINT_CONTRACT_FIELDS.join(',')} } }`;
}

function maintBuildCoreContractQuery(contractId) {
  const escaped = String(contractId || '').replace(/"/g, '\\"');
  return `query{contractInfo(contractNo:"${escaped}"){contractId,contractNo,status,createBy,name,fullName,fullNameVn,startDate,firstAccess,localType,localTypeDesc,branchCode,locationId,location,locationName,locationNumber,locationStreet,locationWard,locationDistrict,macstb,groupPoints,odccableType,locationPhone,email,type,macaddress,idclength,odclength},objPhones(contractNo:"${escaped}"){contractNo,contractId,type,phone},customerVips(contractNo:"${escaped}"){contractNo,contractId,typeVip,status}}`;
}

function maintNormalizeCoreFallbackContract(coreData, contractId) {
  const ci = (coreData && coreData.contractInfo) || null;
  if (!ci) return null;
  const vips = Array.isArray(coreData.customerVips) ? coreData.customerVips : [];
  const activeVips = vips.filter((v) => v && Number(v.status) === 1).map((v) => Number(v.typeVip ?? 0));
  return normalizeMaintenanceContract({
    objid: ci.contractId ?? 0,
    contract: ci.contractNo || contractId,
    fullname: ci.fullName || '',
    fullnamevn: ci.fullNameVn || '',
    name: ci.name || '',
    status: ci.status ?? 0,
    firstaccess: ci.firstAccess || '',
    localtype: ci.localType ?? 0,
    localtypedesc: ci.localTypeDesc || '',
    branchcode: ci.branchCode ?? 0,
    locationid: ci.locationId ?? 0,
    location: ci.location || '',
    locationphone: ci.locationPhone || '',
    grouppoints: ci.groupPoints || '',
    odccabletype: ci.odccableType || '',
    macaddress: ci.macaddress || '',
    idclength: ci.idclength ?? 0,
    odclength: ci.odclength ?? 0,
    isvip: activeVips.length ? Math.max(...activeVips) : 0,
    objphone: coreData.objPhones || [],
  });
}

/**
 * Tai thong tin chi tiet (vat tu, loi ban dau, ghi chu, BBNT, hoan ung) cho 1 phieu bao tri cu the.
 */
export async function fetchMaintenanceTicketDetail({
  objId = 0,
  supId = 0,
  ticket = null,
  forceDemo = false,
} = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    const demo = buildDemoMaintenanceState(
      (ticket && ticket.raw && ticket.raw.Contract) || 'SGN123456',
      supId
    );
    return {
      status: 'ok',
      mode: 'demo',
      materials: demo.materials,
      initAndErrors: [
        {
          ServiceCode: '96',
          InitStatusCode: '9601',
          ErrorElementCode: 'EL_CAM',
          ErrorReasonCode: 'RS_CAM_HW',
          ProcessingDiretions: [{ ProcessingDiretionCode: 'DIR_SWAP_CAM', LevelId: 5001 }],
        },
      ],
      discussions: [
        {
          Code: MAINT_DISCUSSION_CODES.TICKET_NOTE,
          CreateBy: 'demo.cskh',
          CreateAt: '2026-11-26 08:20:00',
          Note: 'Khách hàng báo Camera ngoại tuyến (Mẫu)',
        },
      ],
      reimbursementStatus: 0,
      bbntRecords: [
        {
          SupId: Number(supId || 880202),
          Code: 'BT-BBNT-DEMO-01',
          Name: 'Biên bản nghiệm thu Bảo trì',
          CreateDate: '26/11/2026 08:30:00',
          StatusRender: 1,
          Confirm: false,
        },
      ],
    };
  }

  const numObjId = ticketSafetyIsPositiveSafeInt(objId)
    ? ticketSafetyParseStrictInt(objId)
    : ticketSafetyIsPositiveSafeInt(ticket && ticket.objId)
    ? ticketSafetyParseStrictInt(ticket.objId)
    : 0;
  const numSupId = ticketSafetyIsPositiveSafeInt(supId)
    ? ticketSafetyParseStrictInt(supId)
    : ticketSafetyIsPositiveSafeInt(ticket && ticket.supId)
    ? ticketSafetyParseStrictInt(ticket.supId)
    : 0;
  if (!numObjId || !numSupId) {
    return {
      status: 'ok',
      mode: 'live',
      hasVerifiedEvidence: false,
      materials: normalizeMaintenanceMaterials({}),
      initAndErrors: [],
      discussions: [],
      reimbursementStatus: 0,
      bbntRecords: [],
    };
  }

  const [eqRes, initErrRes, discRes, reimbRes, bbntRes] = await Promise.allSettled([
    maintRequestJson(MAINT_ENDPOINTS.getTicketEquipments, { ObjId: numObjId, SupId: numSupId }),
    maintRequestJson(MAINT_ENDPOINTS.getInitAndErrorByTicket, {
      ObjId: numObjId,
      SupId: numSupId,
      Request: 1,
    }),
    maintRequestJson(MAINT_ENDPOINTS.getDiscussionByCode, {
      objId: numObjId,
      supId: numSupId,
      Codes: [
        MAINT_DISCUSSION_CODES.TICKET_NOTE,
        MAINT_DISCUSSION_CODES.ERROR_REASON_DESC,
        MAINT_DISCUSSION_CODES.CUSTOMER_URGENT,
      ],
    }),
    maintRequestJson(MAINT_ENDPOINTS.getReimbursementStatusNextGen, {
      supId: numSupId,
      objId: numObjId,
    }),
    maintRequestJson(MAINT_ENDPOINTS.getListRecordTicket, { ObjId: numObjId }),
  ]);

  const reimbEnv =
    reimbRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(reimbRes.value, { requireData: false })
      : { ok: false };
  let reimbVal =
    reimbEnv.ok && reimbEnv.data !== undefined && reimbEnv.data !== null
      ? Number(reimbEnv.data)
      : NaN;
  if (!Number.isFinite(reimbVal)) {
    const fb = await maintRequestJson(MAINT_ENDPOINTS.getReimbursementStatus, {
      supId: numSupId,
      objId: numObjId,
    });
    const fbEnv = ticketSafetyEvaluateReadEnvelope(fb, { requireData: false });
    reimbVal = fbEnv.ok ? Number(fbEnv.data ?? 0) || 0 : 0;
  }

  const eqEnv =
    eqRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(eqRes.value, { requireData: true })
      : { ok: false };
  const eqData =
    eqEnv.ok && eqEnv.data && typeof eqEnv.data === 'object' && !Array.isArray(eqEnv.data)
      ? eqEnv.data
      : {};
  const initEnv =
    initErrRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(initErrRes.value, { requireData: true })
      : { ok: false };
  const initData = initEnv.ok && Array.isArray(initEnv.data) ? initEnv.data : [];
  const discEnv =
    discRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(discRes.value, { requireData: true })
      : { ok: false };
  const discData = discEnv.ok && Array.isArray(discEnv.data) ? discEnv.data : [];
  const bbntEnv =
    bbntRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(bbntRes.value, { requireData: true })
      : { ok: false };
  const bbntAll = bbntEnv.ok && Array.isArray(bbntEnv.data) ? bbntEnv.data : [];

  return {
    status: 'ok',
    mode: 'live',
    hasVerifiedEvidence: false,
    materials: normalizeMaintenanceMaterials(eqData),
    initAndErrors: initData,
    discussions: discData,
    reimbursementStatus: reimbVal,
    bbntRecords: bbntAll.filter((r) => r && ticketSafetyParseStrictInt(r.SupId) === numSupId),
  };
}

/**
 * Giải quyết cặp Hợp đồng <-> ObjId xác thực từ Micro và chỉ fallback Core khi Micro thành công hợp lệ nhưng không có bản ghi.
 */
const MAINT_MICRO_GENERIC_ERROR_MSG = 'có lỗi phát sinh, vui lòng liên hệ isc-osu04 để được hỗ trợ';

function maintIsObservedGenericMicroError(microRes) {
  if (!microRes || microRes.status !== 'ok') return false;
  if (microRes.httpStatus !== undefined && microRes.httpStatus !== null) {
    const code = ticketSafetyParseStrictInt(microRes.httpStatus);
    if (code === null || code < 200 || code >= 300) return false;
  }
  const j = microRes.json;
  if (!j || typeof j !== 'object' || Array.isArray(j)) return false;
  if (j.error === true || (Array.isArray(j.errors) && j.errors.length > 0)) return false;
  if (j.Succeeded !== false || j.Data !== null) return false;
  if (typeof j.Message !== 'string') return false;
  const cleanMsg = j.Message.replace(/\s+/g, ' ').trim().replace(/\.+$/, '').toLowerCase();
  if (!cleanMsg || ticketSafetyIsExplicitNegativeText(cleanMsg)) return false;
  return cleanMsg === MAINT_MICRO_GENERIC_ERROR_MSG;
}

function maintParseDecryptedObjId(rawObjId) {
  if (typeof rawObjId === 'string' && rawObjId.trim().startsWith('-')) {
    return { ok: false, isZero: false, value: null };
  }
  const parsedInt = ticketSafetyParseStrictInt(rawObjId);
  if (parsedInt === null || parsedInt < 0 || Object.is(parsedInt, -0)) {
    return { ok: false, isZero: false, value: null };
  }
  if (parsedInt === 0) {
    return { ok: true, isZero: true, value: 0 };
  }
  return { ok: true, isZero: false, value: parsedInt };
}

async function maintResolveContractFromMicroOrCore(
  cleanContract,
  expectedObjId = 0,
  { allowWarmup = false, allowCoreFallbackOnGenericMicroError = false } = {}
) {
  const microRes = allowWarmup
    ? await maintWarmupAndRetryJson(
        MAINT_ENDPOINTS.getContractFromMicro,
        { query: maintBuildContractMicroQuery(cleanContract) },
        MAINT_ENDPOINTS.foxTicketPage,
        { loginUrl: MAINT_ENDPOINTS.foxTicketPage }
      )
    : await maintRequestJson(MAINT_ENDPOINTS.getContractFromMicro, {
        query: maintBuildContractMicroQuery(cleanContract),
      });

  const genericMicroErr =
    allowCoreFallbackOnGenericMicroError && maintIsObservedGenericMicroError(microRes);

  if (!genericMicroErr) {
    const microEnv = ticketSafetyEvaluateReadEnvelope(microRes, {
      fallbackMessage: `Không đọc được thông tin hợp đồng Micro cho ${cleanContract}.`,
    });
    if (!microEnv.ok) {
      return {
        ok: false,
        status: microEnv.status,
        reason: microEnv.reason || 'contract_lookup_failed',
        message: microEnv.message,
        ...(microEnv.loginUrl ? { loginUrl: microEnv.loginUrl } : {}),
      };
    }

    const microData =
      microEnv.data && typeof microEnv.data === 'object' && !Array.isArray(microEnv.data)
        ? microEnv.data
        : null;
    const microRows =
      microData && Object.prototype.hasOwnProperty.call(microData, 'maintenancecontract')
        ? microData.maintenancecontract
        : null;
    if (!Array.isArray(microRows)) {
      return {
        ok: false,
        status: 'error',
        reason: 'invalid_micro_schema',
        message: `Dữ liệu Micro maintenancecontract cho ${cleanContract} thiếu hoặc không đúng định dạng mảng.`,
      };
    }

    if (microRows.length > 0) {
    if (microRows.some((r) => !r || typeof r !== 'object' || Array.isArray(r))) {
      return {
        ok: false,
        status: 'error',
        reason: 'invalid_micro_schema',
        message: `Dữ liệu hợp đồng Micro chứa bản ghi không hợp lệ cho ${cleanContract}.`,
      };
    }
    const mismatched = microRows.find(
      (r) => typeof r.contract !== 'string' || normalizeContractId(r.contract) !== cleanContract
    );
    if (mismatched) {
      return {
        ok: false,
        status: 'contract_mismatch',
        reason: 'contract_mismatch',
        message: `Dữ liệu hợp đồng Micro trả về không khớp ${cleanContract}.`,
      };
    }
    if (microRows.length > 1) {
      return {
        ok: false,
        status: 'contract_mismatch',
        reason: 'ambiguous_multiple_records',
        message: `Phát hiện nhiều bản ghi hợp đồng Micro cho ${cleanContract}.`,
      };
    }
    const rawObjId = microRows[0].objid ?? microRows[0].id;
    if (!ticketSafetyIsPositiveSafeInt(rawObjId)) {
      return {
        ok: false,
        status: 'error',
        reason: 'missing_objid',
        message: `Bản ghi Micro của ${cleanContract} thiếu ObjId hợp lệ.`,
      };
    }
    const authObjId = ticketSafetyParseStrictInt(rawObjId);
    if (
      expectedObjId !== undefined &&
      expectedObjId !== null &&
      expectedObjId !== 0 &&
      (!ticketSafetyIsPositiveSafeInt(expectedObjId) ||
        authObjId !== ticketSafetyParseStrictInt(expectedObjId))
    ) {
      return {
        ok: false,
        status: 'contract_mismatch',
        reason: 'objid_mismatch',
        message: `ObjId Micro (${authObjId}) không khớp ObjId đang chọn (${expectedObjId}).`,
      };
    }
    return {
      ok: true,
      source: 'micro',
      authContract: cleanContract,
      authObjId,
      contractObj: normalizeMaintenanceContract(
        { ContractFromMicro: { ...microData, maintenancecontract: [microRows[0]] } },
        { Contract: cleanContract, ObjId: authObjId }
      ),
    };
    }
  }

  const coreRes = await maintRequestJson(MAINT_ENDPOINTS.getContractInfo, {
    query: maintBuildCoreContractQuery(cleanContract),
  });
  const coreEnv = ticketSafetyEvaluateReadEnvelope(coreRes, {
    fallbackMessage: `Không đọc được thông tin hợp đồng Core cho ${cleanContract}.`,
  });
  if (!coreEnv.ok) {
    return {
      ok: false,
      status: coreEnv.status,
      reason: coreEnv.reason || 'contract_lookup_failed',
      message: coreEnv.message,
      ...(coreEnv.loginUrl ? { loginUrl: coreEnv.loginUrl } : {}),
    };
  }
  const coreData = coreEnv.data && typeof coreEnv.data === 'object' ? coreEnv.data : null;
  const ci = coreData && coreData.contractInfo && typeof coreData.contractInfo === 'object' ? coreData.contractInfo : null;
  if (!ci || Array.isArray(ci)) {
    return {
      ok: false,
      status: 'contract_mismatch',
      reason: 'missing_authoritative_contract',
      message: `Không xác minh được cặp hợp đồng / ObjId xác thực cho ${cleanContract}.`,
    };
  }
  const coreContract = typeof ci.contractNo === 'string' ? normalizeContractId(ci.contractNo) : '';
  if (!coreContract || coreContract !== cleanContract) {
    return {
      ok: false,
      status: 'contract_mismatch',
      reason: 'contract_mismatch',
      message: `Hợp đồng Core (${coreContract || 'trống'}) không khớp ${cleanContract}.`,
    };
  }
  if (!ticketSafetyIsPositiveSafeInt(ci.contractId)) {
    return {
      ok: false,
      status: 'error',
      reason: 'missing_objid',
      message: `Hợp đồng Core của ${cleanContract} thiếu contractId hợp lệ.`,
    };
  }
  const authObjId = ticketSafetyParseStrictInt(ci.contractId);
  if (
    expectedObjId !== undefined &&
    expectedObjId !== null &&
    expectedObjId !== 0 &&
    (!ticketSafetyIsPositiveSafeInt(expectedObjId) ||
      authObjId !== ticketSafetyParseStrictInt(expectedObjId))
  ) {
    return {
      ok: false,
      status: 'contract_mismatch',
      reason: 'objid_mismatch',
      message: `ObjId Core (${authObjId}) không khớp liên kết (${expectedObjId}).`,
    };
  }
  return {
    ok: true,
    source: 'core',
    authContract: cleanContract,
    authObjId,
    contractObj: maintNormalizeCoreFallbackContract(coreData, cleanContract),
  };
}

/**
 * Kiểm tra cấu trúc thô của danh sách phiếu bảo trì (splist / splistdetail) và tìm duy nhất SupId được chọn.
 */
function maintValidateRawTicketList(
  listRes,
  cleanContract,
  numObjId,
  selectedSupId = 0,
  { requireSelected = false, requireDetail = false } = {}
) {
  const listEnv = ticketSafetyEvaluateReadEnvelope(listRes, {
    requireData: true,
    fallbackMessage: 'Không tải được danh sách phiếu bảo trì.',
  });
  if (!listEnv.ok) {
    return {
      ok: false,
      status: listEnv.status,
      reason: listEnv.reason || 'ticket_list_read_failed',
      message: listEnv.message,
      ...(listEnv.loginUrl ? { loginUrl: listEnv.loginUrl } : {}),
    };
  }
  const listData = listEnv.data;
  if (!listData || typeof listData !== 'object' || Array.isArray(listData) || !Array.isArray(listData.splist)) {
    return {
      ok: false,
      status: 'error',
      reason: 'invalid_splist_schema',
      message: 'Danh sách phiếu bảo trì (splist) trả về không hợp lệ.',
    };
  }
  for (const row of listData.splist) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      return {
        ok: false,
        status: 'error',
        reason: 'invalid_splist_schema',
        message: 'Danh sách phiếu bảo trì chứa bản ghi không hợp lệ.',
      };
    }
    if (!ticketSafetyIsPositiveSafeInt(row.id)) {
      return {
        ok: false,
        status: 'error',
        reason: 'invalid_splist_schema',
        message: 'Bản ghi phiếu bảo trì thiếu SupId (id) hợp lệ.',
      };
    }
    if (maintHasRawField(row, 'lladdressid') && row.lladdressid !== null) {
      const parsedLl = ticketSafetyParseStrictInt(row.lladdressid);
      if (parsedLl === null || parsedLl < 0) {
        return {
          ok: false,
          status: 'error',
          reason: 'invalid_splist_schema',
          message: 'Bản ghi phiếu bảo trì có trường lladdressid không hợp lệ.',
        };
      }
    }
    if (maintHasRawField(row, 'objid')) {
      const rowObjId = ticketSafetyParseStrictInt(row.objid);
      if (rowObjId === null || rowObjId <= 0 || rowObjId !== numObjId) {
        return {
          ok: false,
          status: 'contract_mismatch',
          reason: 'ticket_objid_mismatch',
          message: `Danh sách phiếu chứa bản ghi có ObjId không khớp ${numObjId}.`,
        };
      }
    }
    for (const cField of ['contract', 'Contract']) {
      if (maintHasRawField(row, cField) && row[cField] !== null && row[cField] !== undefined) {
        if (typeof row[cField] !== 'string' || normalizeContractId(row[cField]) !== cleanContract) {
          return {
            ok: false,
            status: 'contract_mismatch',
            reason: 'contract_mismatch',
            message: `Danh sách phiếu chứa bản ghi có hợp đồng không khớp ${cleanContract}.`,
          };
        }
      }
    }
  }

  const activeRows = listData.splist.filter(
    (t) =>
      !maintHasRawField(t, 'lladdressid') ||
      t.lladdressid === null ||
      ticketSafetyParseStrictInt(t.lladdressid) === 0
  );
  const seenActiveSupIds = new Set();
  for (const t of activeRows) {
    const sid = ticketSafetyParseStrictInt(t.id);
    if (seenActiveSupIds.has(sid)) {
      return {
        ok: false,
        status: 'contract_mismatch',
        reason: 'ambiguous_multiple_records',
        message: `Phát hiện nhiều phiếu bảo trì trùng SupId ${sid}.`,
      };
    }
    seenActiveSupIds.add(sid);
  }

  const sel = ticketSafetyClassifySelectedId(selectedSupId);
  let rawTicket = null;
  let rawDetail = null;
  if (sel.hasSelection || requireSelected) {
    if (!sel.valid || !ticketSafetyIsPositiveSafeInt(sel.value)) {
      return {
        ok: false,
        status: 'error',
        reason: 'invalid_supid',
        message: 'SupId phiếu bảo trì không hợp lệ.',
      };
    }
    const numSupId = sel.value;
    const matchedRawTickets = activeRows.filter((t) => ticketSafetyParseStrictInt(t.id) === numSupId);
    if (matchedRawTickets.length === 0) {
      return {
        ok: false,
        status: 'error',
        reason: requireSelected ? 'ticket_not_found_on_readback' : 'ticket_not_found',
        message: `Không tìm thấy phiếu SupId ${numSupId} trên hợp đồng ${cleanContract}.`,
      };
    }
    if (matchedRawTickets.length > 1) {
      return {
        ok: false,
        status: 'contract_mismatch',
        reason: 'ambiguous_multiple_records',
        message: `Phát hiện nhiều phiếu bảo trì trùng SupId ${numSupId}.`,
      };
    }
    rawTicket = matchedRawTickets[0];
    if (
      !maintHasRawField(rawTicket, 'objid') ||
      !ticketSafetyIsPositiveSafeInt(rawTicket.objid) ||
      ticketSafetyParseStrictInt(rawTicket.objid) !== numObjId
    ) {
      return {
        ok: false,
        status: 'contract_mismatch',
        reason: 'ticket_objid_mismatch',
        message: `Bản ghi phiếu SupId ${numSupId} thiếu hoặc lệch ObjId xác thực (${numObjId}).`,
      };
    }
    if (requireDetail) {
      if (!Array.isArray(listData.splistdetail)) {
        return {
          ok: false,
          status: 'error',
          reason: 'invalid_splistdetail_schema',
          message: 'Dữ liệu chi tiết phiếu (splistdetail) trả về không hợp lệ.',
        };
      }
      if (listData.splistdetail.some((d) => !d || typeof d !== 'object' || Array.isArray(d))) {
        return {
          ok: false,
          status: 'error',
          reason: 'invalid_splistdetail_schema',
          message: 'Danh sách splistdetail chứa bản ghi không hợp lệ.',
        };
      }
      const matchedDetails = listData.splistdetail.filter(
        (d) => ticketSafetyParseStrictInt(d.supportlistid) === numSupId
      );
      if (matchedDetails.length !== 1) {
        return {
          ok: false,
          status: matchedDetails.length > 1 ? 'contract_mismatch' : 'error',
          reason:
            matchedDetails.length > 1 ? 'ambiguous_multiple_details' : 'splistdetail_not_found',
          message:
            matchedDetails.length > 1
              ? `Phát hiện nhiều bản ghi splistdetail trùng SupId ${numSupId}.`
              : `Không tìm thấy bản ghi splistdetail cho SupId ${numSupId}.`,
        };
      }
      rawDetail = matchedDetails[0];
      if (maintHasRawField(rawDetail, 'objid')) {
        const detObjId = ticketSafetyParseStrictInt(rawDetail.objid);
        if (detObjId === null || detObjId <= 0 || detObjId !== numObjId) {
          return {
            ok: false,
            status: 'contract_mismatch',
            reason: 'ticket_objid_mismatch',
            message: `Chi tiết phiếu SupId ${numSupId} có ObjId không khớp ${numObjId}.`,
          };
        }
      }
      for (const cField of ['contract', 'Contract']) {
        if (maintHasRawField(rawDetail, cField) && rawDetail[cField] !== null && rawDetail[cField] !== undefined) {
          if (typeof rawDetail[cField] !== 'string' || normalizeContractId(rawDetail[cField]) !== cleanContract) {
            return {
              ok: false,
              status: 'contract_mismatch',
              reason: 'contract_mismatch',
              message: `Chi tiết phiếu SupId ${numSupId} có hợp đồng không khớp ${cleanContract}.`,
            };
          }
        }
      }
    }
  }
  return { ok: true, listData, activeRows, rawTicket, rawDetail };
}

/**
 * Tai day du thong tin Phieu bao tri tu Partner & FOX-ERP (tu fallback sang Micro/Core + Encrypt neu Partner khong co /bt/ticket).
 */
export async function fetchMaintenanceTicket(
  contractId = '',
  { pageLocation = null, selectedSupId = 0, cachedObjId = 0, forceDemo = false } = {}
) {
  const cleanContract = normalizeContractId(contractId);

  if (!isUserscriptEnv() || forceDemo) {
    const demo = buildDemoMaintenanceState(cleanContract || 'SGN123456', selectedSupId);
    const detail = await fetchMaintenanceTicketDetail({
      objId: demo.contract.objId,
      supId: demo.ticket ? demo.ticket.supId : 0,
      ticket: demo.ticket,
      forceDemo: true,
    });
    return {
      status: 'ok',
      mode: 'demo',
      hash: 'demo_bt_token',
      foxTicketUrl: demo.urls.foxUrl,
      partnerTicketUrl: demo.urls.partnerUrl,
      contract: demo.contract,
      userInfo: DEMO_MAINT_USER_INFO.Info,
      permissions: DEMO_MAINT_USER_INFO.Permissions.Permission.Maintenance,
      comboConfig: DEMO_MAINT_COMBO_CONFIG,
      ticketStatusCfg: DEMO_MAINT_TICKET_STATUS_CFG,
      catalogInit: DEMO_MAINT_CATALOG_INIT,
      exportCatalog: DEMO_MAINT_EXPORT_CATALOG,
      contractProducts: [
        { ServiceId: 1, ServiceName: 'Internet' },
        { ServiceId: 96, ServiceName: 'FPT Camera' },
      ],
      tickets: demo.tickets,
      ticket: demo.ticket,
      materials: detail.materials,
      initAndErrors: detail.initAndErrors,
      discussions: detail.discussions,
      reimbursementStatus: detail.reimbursementStatus,
      bbntRecords: detail.bbntRecords,
    };
  }

  let hash = '';
  let resolvedContract = cleanContract;
  const cachedObjCheck = ticketSafetyClassifySelectedId(cachedObjId);
  if (!cachedObjCheck.valid) {
    return {
      status: 'error',
      outcome: 'failed',
      reason: 'invalid_objid',
      message: `Bị chặn: ObjId lưu tạm không hợp lệ cho hợp đồng ${cleanContract || 'đang mở'}.`,
    };
  }
  let objId = cachedObjCheck.value || 0;
  let contract = null;

  if (!cleanContract) {
    hash = extractMaintenanceHashFromLocation(pageLocation);
    if (!hash) {
      return {
        status: 'error',
        message: 'Vui lòng nhập Mã hợp đồng trước khi mở Phiếu bảo trì.',
      };
    }
    const decRes = await maintWarmupAndRetryJson(
      MAINT_ENDPOINTS.decryptRequest,
      { Q: hash },
      MAINT_ENDPOINTS.foxTicketPage,
      { loginUrl: MAINT_ENDPOINTS.foxTicketPage }
    );
    const decEnv = ticketSafetyEvaluateReadEnvelope(decRes, {
      requireData: true,
      fallbackMessage: 'Không giải mã được hợp đồng / ObjId xác thực từ liên kết phiếu bảo trì.',
    });
    if (!decEnv.ok) {
      return {
        status: decEnv.status,
        outcome: 'failed',
        message: decEnv.message,
        ...(decEnv.loginUrl ? { loginUrl: decEnv.loginUrl, loginLabel: 'Đăng nhập FOX-ERP' } : {}),
      };
    }
    const parsed = maintSafeJsonParse(decEnv.data);
    const isPlainObj = Boolean(parsed && typeof parsed === 'object' && !Array.isArray(parsed));
    const parsedContract =
      isPlainObj && typeof parsed.Contract === 'string' ? normalizeContractId(parsed.Contract) : '';
    const decObjCheck = isPlainObj ? maintParseDecryptedObjId(parsed.ObjId) : { ok: false };
    if (!isPlainObj || !parsedContract || !decObjCheck.ok) {
      return {
        status: 'error',
        outcome: 'failed',
        message: 'Không giải mã được hợp đồng / ObjId xác thực từ liên kết phiếu bảo trì.',
      };
    }
    resolvedContract = parsedContract;
    if (!decObjCheck.isZero) {
      if (objId > 0 && decObjCheck.value !== objId) {
        return {
          status: 'contract_mismatch',
          outcome: 'failed',
          reason: 'objid_mismatch',
          message: `Bị chặn: ObjId giải mã (${decObjCheck.value}) không khớp ObjId lưu tạm (${objId}).`,
        };
      }
      objId = decObjCheck.value;
    }
  } else {
    const partnerRes = await maintWarmupAndRetryJson(
      MAINT_ENDPOINTS.partnerGetContract,
      { Contract: cleanContract },
      MAINT_ENDPOINTS.partnerMonitor,
      { loginUrl: MAINT_ENDPOINTS.partnerMonitor }
    );
    if (partnerRes.status !== 'ok') {
      return {
        status: partnerRes.status,
        message: partnerRes.message,
        loginUrl: MAINT_ENDPOINTS.partnerMonitor,
        loginLabel: 'Đăng nhập Partner',
      };
    }
    const partnerEnv = ticketSafetyEvaluateReadEnvelope(partnerRes, { requireData: false });
    const linkInfo = partnerEnv.ok ? extractMaintenanceTicketLink(partnerEnv.data) : { found: false };
    if (linkInfo.found) {
      hash = linkInfo.hash;
      const decRes = await maintWarmupAndRetryJson(
        MAINT_ENDPOINTS.decryptRequest,
        { Q: hash },
        linkInfo.url || MAINT_ENDPOINTS.foxTicketPage,
        { loginUrl: MAINT_ENDPOINTS.foxTicketPage }
      );
      const decEnv = ticketSafetyEvaluateReadEnvelope(decRes, {
        requireData: true,
        fallbackMessage: 'Không giải mã được liên kết phiếu bảo trì trên FOX-ERP.',
      });
      if (!decEnv.ok) {
        return {
          status: decEnv.status,
          outcome: 'failed',
          message: decEnv.message,
          ...(decEnv.loginUrl ? { loginUrl: decEnv.loginUrl, loginLabel: 'Đăng nhập FOX-ERP' } : {}),
        };
      }
      const parsed = maintSafeJsonParse(decEnv.data);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          status: 'error',
          outcome: 'failed',
          reason: 'invalid_decrypt_payload',
          message: 'Không giải mã được liên kết phiếu bảo trì trên FOX-ERP.',
        };
      }
      const hasDecContract =
        maintHasRawField(parsed, 'Contract') && parsed.Contract !== null && parsed.Contract !== undefined;
      const parsedContract =
        typeof parsed.Contract === 'string' ? normalizeContractId(parsed.Contract) : '';
      if (hasDecContract && (!parsedContract || parsedContract !== cleanContract)) {
        return {
          status: 'contract_mismatch',
          outcome: 'failed',
          reason: 'contract_mismatch',
          message: parsedContract
            ? `Bị chặn: liên kết phiếu giải mã ra hợp đồng ${parsedContract}, không khớp ${cleanContract}.`
            : `Bị chặn: liên kết phiếu giải mã có hợp đồng không hợp lệ cho ${cleanContract}.`,
        };
      }
      if (maintHasRawField(parsed, 'ObjId')) {
        const decObjCheck = maintParseDecryptedObjId(parsed.ObjId);
        if (!decObjCheck.ok) {
          return {
            status: 'error',
            outcome: 'failed',
            reason: 'invalid_objid',
            message: `Bị chặn: ObjId giải mã không hợp lệ cho hợp đồng ${cleanContract}.`,
          };
        }
        if (decObjCheck.isZero) {
          if (!parsedContract || parsedContract !== cleanContract) {
            return {
              status: 'contract_mismatch',
              outcome: 'failed',
              reason: 'contract_mismatch',
              message: `Bị chặn: liên kết phiếu có ObjId = 0 nhưng thiếu hợp đồng khớp ${cleanContract}.`,
            };
          }
        } else {
          if (objId > 0 && decObjCheck.value !== objId) {
            return {
              status: 'contract_mismatch',
              outcome: 'failed',
              reason: 'objid_mismatch',
              message: `Bị chặn: ObjId giải mã (${decObjCheck.value}) không khớp ObjId lưu tạm (${objId}) cho ${cleanContract}.`,
            };
          }
          objId = decObjCheck.value;
        }
      }
    }
  }

  const contractCheck = await maintResolveContractFromMicroOrCore(resolvedContract, objId, {
    allowWarmup: true,
    allowCoreFallbackOnGenericMicroError: true,
  });
  if (!contractCheck.ok) {
    return {
      status: contractCheck.status || 'contract_mismatch',
      outcome: 'failed',
      reason: contractCheck.reason || 'missing_authoritative_contract',
      message: contractCheck.message,
      ...(contractCheck.loginUrl ? { loginUrl: contractCheck.loginUrl, loginLabel: 'Đăng nhập FOX-ERP' } : {}),
    };
  }
  contract = contractCheck.contractObj;
  objId = contractCheck.authObjId;

  // Neu Partner khong tra ve ?q= (vi du phieu da hoan tat), goi /api/generals/encrypt de tao q dung chuan
  if (!hash) {
    const encRes = await maintRequestJson(
      MAINT_ENDPOINTS.encryptGeneral,
      JSON.stringify({ Id: 0, ObjId: objId, Contract: resolvedContract })
    );
    if (encRes.status === 'ok' && encRes.json?.Data) {
      hash = String(encRes.json.Data).trim();
    }
  }

  const [userRes, comboRes, statusCfgRes, listRes, catInitRes, prodRes, expCatRes] =
    await Promise.allSettled([
      maintRequestJson(MAINT_ENDPOINTS.userInfo, null, { method: 'POST' }),
      maintRequestJson(MAINT_ENDPOINTS.loadComboConfig, {}),
      maintRequestJson(MAINT_ENDPOINTS.getTicketStatus, {}),
      maintRequestJson(MAINT_ENDPOINTS.getListContractInfo, {
        objId,
        contract: resolvedContract,
        supId: objId,
      }),
      maintRequestJson(MAINT_ENDPOINTS.catalogGetInfoInit, { ObjId: 0, IsGetAll: true }),
      maintRequestJson(MAINT_ENDPOINTS.getContractProduct, {
        query: `query { contractProducts(contractId: ${objId}) { contractId, contractNo, productId, productName } }`,
      }),
      maintRequestJson(MAINT_ENDPOINTS.exportCatalog, null, { method: 'GET' }),
    ]);

  const userJson =
    userRes.status === 'fulfilled' && userRes.value?.status === 'ok' ? userRes.value.json : null;
  const comboEnv =
    comboRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(comboRes.value, { requireData: false })
      : { ok: false };
  const comboConfig = comboEnv.ok ? comboEnv.data || comboEnv.json || [] : [];
  const statusCfgEnv =
    statusCfgRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(statusCfgRes.value, { requireData: false })
      : { ok: false };
  const ticketStatusCfg = statusCfgEnv.ok ? statusCfgEnv.data || {} : {};
  const listRawCheck = maintValidateRawTicketList(
    listRes.status === 'fulfilled' ? listRes.value : null,
    resolvedContract,
    objId,
    selectedSupId,
    { requireSelected: false, requireDetail: false }
  );
  if (!listRawCheck.ok) {
    return {
      status: listRawCheck.status || 'error',
      outcome: 'failed',
      reason: listRawCheck.reason,
      message: listRawCheck.message,
      ...(listRawCheck.loginUrl ? { loginUrl: listRawCheck.loginUrl } : {}),
    };
  }
  const listRaw = listRawCheck.listData;
  const catInitEnv =
    catInitRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(catInitRes.value, { requireData: false })
      : { ok: false };
  const catalogInit = catInitEnv.ok ? catInitEnv.data || {} : {};
  const prodEnv =
    prodRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(prodRes.value, { requireData: false })
      : { ok: false };
  const prodRaw = prodEnv.ok ? prodEnv.data?.contractProducts || [] : [];
  const expCatEnv =
    expCatRes.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(expCatRes.value, { requireData: false, allowArrayJson: true })
      : { ok: false };
  const exportCatalog = expCatEnv.ok && Array.isArray(expCatEnv.data) ? expCatEnv.data : [];

  const tickets = normalizeMaintenanceTicketList(
    listRaw,
    resolvedContract,
    Array.isArray(comboConfig) ? comboConfig : [],
    ticketStatusCfg
  );
  const ticket = selectActiveMaintenanceTicket(tickets, selectedSupId);

  const detail = ticket
    ? await fetchMaintenanceTicketDetail({
        objId: ticket.objId || objId,
        supId: ticket.supId,
        ticket,
        forceDemo: false,
      })
    : {
        materials: normalizeMaintenanceMaterials({}),
        initAndErrors: [],
        discussions: [],
        reimbursementStatus: 0,
        bbntRecords: [],
      };

  const urls = buildMaintenanceTicketUrls(hash);

  return {
    status: 'ok',
    mode: 'live',
    hash,
    foxTicketUrl: urls.foxUrl || MAINT_ENDPOINTS.foxTicketPage,
    partnerTicketUrl: urls.partnerUrl || MAINT_ENDPOINTS.partnerTicketPage,
    contract,
    userInfo: (userJson && userJson.Info) || null,
    permissions: (userJson && userJson.Permissions && userJson.Permissions.Permission && userJson.Permissions.Permission.Maintenance) || {},
    comboConfig: Array.isArray(comboConfig) ? comboConfig : [],
    ticketStatusCfg,
    catalogInit,
    exportCatalog,
    contractProducts: Array.isArray(prodRaw)
      ? prodRaw.map((p) => ({ ServiceId: p.productId, ServiceName: p.productName }))
      : [],
    tickets,
    ticket,
    materials: detail.materials,
    initAndErrors: detail.initAndErrors,
    discussions: detail.discussions,
    reimbursementStatus: detail.reimbursementStatus,
    bbntRecords: detail.bbntRecords,
  };
}

/**
 * Tai danh muc vat tu, kho MAC KTV (macPartners / macUseds), lich su MAC Camera & phien online Modem.
 */
export async function fetchMaintenanceMaterialCatalogs({
  objId = 0,
  supId = 0,
  locationId = 0,
  accountEmp = '',
  forceDemo = false,
} = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      equipInfos: DEMO_MAINT_EQUIP_INFOS.slice(),
      macPartners: [
        { id: 4906, mac: 'DEMO-CAM-NEW-0001' },
        { id: 4906, mac: 'DEMO-CAM-NEW-0002' },
        { id: 101, mac: '00:11:22:33:44:66' },
      ],
      macUseds: [
        { id: 4907, mac: 'DEMO-CAM-OLD-0001' },
        { id: 4907, mac: 'DEMO-CAM-OLD-0002' },
      ],
      camHistoryMacs: ['DEMO-CAM-OLD-0001', 'DEMO-CAM-OLD-0002'],
      modemCallerId: '00:11:22:33:44:55',
    };
  }

  const numObjId = Number(objId || 0);
  const numSupId = Number(supId || 0);
  const numLoc = Number(locationId || 0);
  const emp = String(accountEmp || '').trim();

  async function fetchCamHistory(baseUrl) {
    const qUrl = `${baseUrl}?ObjId=${encodeURIComponent(numObjId)}`;
    const g = await maintRequestJson(qUrl, null, { method: 'GET' });
    if (g.status === 'ok') {
      const arr = Array.isArray(g.json?.data) ? g.json.data : Array.isArray(g.json?.Data) ? g.json.Data : Array.isArray(g.json) ? g.json : [];
      if (arr.length > 0) return arr;
    }
    const p = await maintRequestJson(baseUrl, { ObjId: numObjId }, { method: 'POST' });
    if (p.status === 'ok') {
      return Array.isArray(p.json?.data) ? p.json.data : Array.isArray(p.json?.Data) ? p.json.Data : [];
    }
    return [];
  }

  const [infosRes, exportRes, ottRes, comboRes, onlineRes] = await Promise.allSettled([
    maintRequestJson(MAINT_ENDPOINTS.getEquipmentInfos, {
      ParentName: '',
      IsReturn: -1,
      IsMac: -1,
      SaleClub: 0,
    }),
    maintRequestJson(MAINT_ENDPOINTS.getEquipmentExport, {
      LocationId: numLoc,
      ObjId: numObjId,
      SupId: numSupId,
      AccountEmp: emp,
      TypeId: 2,
    }),
    fetchCamHistory(MAINT_ENDPOINTS.getMacHistoryCameraOtt),
    fetchCamHistory(MAINT_ENDPOINTS.getMacHistoryCameraCombo),
    maintRequestJson(MAINT_ENDPOINTS.checkOnlineSession, { objId: numObjId }),
  ]);

  const rawInfos =
    infosRes.status === 'fulfilled' && infosRes.value?.status === 'ok'
      ? infosRes.value.json?.data || infosRes.value.json?.Data || []
      : [];
  const equipInfos = Array.isArray(rawInfos)
    ? rawInfos.map((e) => ({
        IdCode: Number(e.id ?? e.IdCode ?? 0),
        Name: String(e.name ?? e.Name ?? '').trim(),
        Description: String(e.description ?? e.Description ?? '').trim(),
        Type: Number(e.type ?? e.Type ?? 0),
        ParentName: String(e.parentName ?? e.ParentName ?? '').trim(),
        ReturnType: Number(e.returnType ?? e.ReturnType ?? 0),
        IsMac: Number(e.isMac ?? e.IsMac ?? 0),
        UnitName: String(e.unitName ?? e.UnitName ?? '').trim(),
        Enabled: (e.enabled ?? e.Enabled) == 1 || e.enabled === true,
      }))
    : [];

  let macExportData =
    exportRes.status === 'fulfilled' && exportRes.value?.status === 'ok'
      ? exportRes.value.json?.data || exportRes.value.json?.Data || {}
      : {};
  let macPartners = Array.isArray(macExportData.macPartners) ? macExportData.macPartners : [];
  let macUseds = Array.isArray(macExportData.macUseds) ? macExportData.macUseds : [];

  if (macPartners.length === 0 && macUseds.length === 0) {
    const fbMac = await maintRequestJson(MAINT_ENDPOINTS.getEquipmentMac, {
      LocationId: numLoc,
      AccountEmp: emp,
      ObjId: numObjId,
      SupListId: numSupId,
    });
    if (fbMac.status === 'ok') {
      const fbData = fbMac.json?.data || fbMac.json?.Data || {};
      macPartners = Array.isArray(fbData.macPartners) ? fbData.macPartners : [];
      macUseds = Array.isArray(fbData.macUseds) ? fbData.macUseds : [];
    }
  }

  const ottList = ottRes.status === 'fulfilled' && Array.isArray(ottRes.value) ? ottRes.value : [];
  const comboList =
    comboRes.status === 'fulfilled' && Array.isArray(comboRes.value)
      ? comboRes.value.map((c) => (typeof c === 'string' ? c : c && (c.SerialNumber || c.mac || ''))).filter(Boolean)
      : [];
  const camIdCodes = new Set(equipInfos.filter((e) => e.ParentName === 'FPT Camera').map((e) => e.IdCode));
  const usedCamMacs = macUseds.filter((u) => u && camIdCodes.has(Number(u.id))).map((u) => u.mac || '').filter(Boolean);
  const camHistoryMacs = [...new Set([...ottList, ...comboList, ...usedCamMacs].map((s) => String(s || '').trim()).filter(Boolean))];

  const onlineData =
    onlineRes.status === 'fulfilled' && onlineRes.value?.status === 'ok'
      ? onlineRes.value.json?.Data?.[0] || null
      : null;

  return {
    status: 'ok',
    mode: 'live',
    equipInfos,
    macPartners,
    macUseds,
    camHistoryMacs,
    modemCallerId: String((onlineData && onlineData.CallerID) || '').trim(),
  };
}

/**
 * Kiểm tra dòng vật tư có phải FPT Camera hoặc đã chuyển Cloud (CheckReplace=2) hay không.
 */
function maintHasCameraOrLockedRow(rows = []) {
  return (Array.isArray(rows) ? rows : []).some(
    (r) =>
      Boolean(r) &&
      (maintIsFptCamera(r) || Number(r.Type ?? r.EQType ?? 0) === 96 || Number(r.CheckReplace ?? 0) === 2)
  );
}

/**
 * Đọc lại thông tin hợp đồng <-> ObjId <-> phiếu duy nhất (raw splist & splistdetail) từ FOX-ERP.
 */
async function maintReadAuthoritativeTarget({
  contract = '',
  objId = 0,
  supId = 0,
  requireDetail = false,
} = {}) {
  const cleanContract = normalizeContractId(contract);
  if (!cleanContract || !ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      ok: false,
      status: 'error',
      reason: 'invalid_target_params',
      message: 'Thiếu hợp đồng, ObjId hoặc SupId hợp lệ.',
    };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);

  const contractCheck = await maintResolveContractFromMicroOrCore(cleanContract, numObjId, {
    allowWarmup: false,
  });
  if (!contractCheck.ok) {
    return {
      ok: false,
      status: contractCheck.status || 'contract_mismatch',
      reason: contractCheck.reason || 'contract_lookup_failed',
      message: contractCheck.message,
      ...(contractCheck.loginUrl ? { loginUrl: contractCheck.loginUrl } : {}),
    };
  }

  const listRes = await maintRequestJson(MAINT_ENDPOINTS.getListContractInfo, {
    objId: numObjId,
    contract: cleanContract,
    supId: numObjId,
  });
  const listCheck = maintValidateRawTicketList(listRes, cleanContract, numObjId, numSupId, {
    requireSelected: true,
    requireDetail,
  });
  if (!listCheck.ok) {
    return {
      ok: false,
      status: listCheck.status || 'error',
      reason: listCheck.reason || 'ticket_list_read_failed',
      message: listCheck.message,
      ...(listCheck.loginUrl ? { loginUrl: listCheck.loginUrl } : {}),
    };
  }

  const [comboRes, statusCfgRes] = await Promise.all([
    maintRequestJson(MAINT_ENDPOINTS.loadComboConfig, {}),
    maintRequestJson(MAINT_ENDPOINTS.getTicketStatus, {}),
  ]);
  const comboEnv = ticketSafetyEvaluateReadEnvelope(comboRes, { requireData: false });
  const comboConfig = comboEnv.ok ? comboEnv.data || comboEnv.json || [] : [];
  const statusEnv = ticketSafetyEvaluateReadEnvelope(statusCfgRes, { requireData: false });
  const statusCfg = statusEnv.ok ? statusEnv.data || {} : {};
  const tickets = normalizeMaintenanceTicketList(
    listCheck.listData,
    cleanContract,
    Array.isArray(comboConfig) ? comboConfig : [],
    statusCfg
  );
  const matchedTickets = tickets.filter((t) => t && ticketSafetyParseStrictInt(t.supId) === numSupId);
  const ticket = matchedTickets.length === 1 ? matchedTickets[0] : null;
  if (!ticket) {
    return {
      ok: false,
      status: 'error',
      reason: 'ticket_not_found_on_readback',
      message: `Không chuẩn hóa được phiếu bảo trì SupId ${numSupId}.`,
    };
  }

  return {
    ok: true,
    rawListData: listCheck.listData,
    activeRawRows: listCheck.activeRows,
    rawTicket: listCheck.rawTicket,
    rawDetail: listCheck.rawDetail,
    ticket,
    tickets,
  };
}

/**
 * Tiền kiểm ngữ cảnh ghi và đối chiếu bản ghi phiếu bảo trì xác thực trên máy chủ.
 */
async function maintPreflightAuthoritativeWrite({
  objId = 0,
  supId = 0,
  contract = '',
  expectedContract = '',
  actionLabel = 'Cập nhật phiếu bảo trì',
  requireDetail = false,
} = {}) {
  const guard = ticketSafetyValidateWriteContext({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel,
  });
  if (!guard.ok) return guard;

  const targetRead = await maintReadAuthoritativeTarget({
    contract: guard.normContract,
    objId: ticketSafetyParseStrictInt(objId),
    supId: ticketSafetyParseStrictInt(supId),
    requireDetail,
  });
  if (!targetRead.ok) {
    return {
      ...ticketSafetyBuildBlockedResult({
        status: targetRead.status || 'error',
        reason: targetRead.reason || 'preflight_failed',
        message: targetRead.message
          ? `${actionLabel} bị chặn trước khi gửi: ${targetRead.message}`
          : `${actionLabel} bị chặn: không xác minh được thông tin phiếu bảo trì xác thực.`,
      }),
      ...(targetRead.loginUrl ? { loginUrl: targetRead.loginUrl } : {}),
    };
  }

  return { ok: true, normContract: guard.normContract, targetRead };
}

/**
 * Kiểm tra bản ghi JSON thô có thực sự sở hữu trường `key` (object thuần, không phải mảng).
 */
function maintHasRawField(obj, key) {
  return Boolean(
    obj && typeof obj === 'object' && !Array.isArray(obj) && Object.prototype.hasOwnProperty.call(obj, key)
  );
}

/**
 * Đối chiếu trường mã có thể null trên JSON thô (không coi thuộc tính bị thiếu hoặc `undefined` là hợp lệ).
 */
function maintNullableCodeMatches(rawObj, key, sentVal) {
  if (!maintHasRawField(rawObj, key)) return false;
  const srvVal = rawObj[key];
  if (srvVal === undefined || typeof srvVal === 'boolean' || (typeof srvVal === 'object' && srvVal !== null)) {
    return false;
  }
  if (sentVal === null || sentVal === undefined || String(sentVal).trim() === '') {
    return srvVal === null || String(srvVal).trim() === '';
  }
  if (srvVal === null) return false;
  return String(srvVal).trim() === String(sentVal).trim();
}

/**
 * Đối chiếu trường chuỗi trên JSON thô (yêu cầu có khóa tường minh, không chấp nhận thiếu trường hay `undefined`).
 */
function maintRawStringMatches(rawObj, key, sentVal) {
  if (!maintHasRawField(rawObj, key)) return false;
  const expected = String(sentVal ?? '').trim();
  const srvVal = rawObj[key];
  if (srvVal === undefined || typeof srvVal === 'boolean' || (typeof srvVal === 'object' && srvVal !== null)) {
    return false;
  }
  if (expected === '') {
    return srvVal === null || String(srvVal).trim() === '';
  }
  if (srvVal === null) return false;
  return String(srvVal).trim() === expected;
}

/**
 * Đối chiếu trường số nguyên nghiêm ngặt trên JSON thô (chuỗi rỗng/mảng/boolean/null không bị ép thành 0).
 */
function maintRawIntMatches(rawObj, key, expectedInt) {
  if (!maintHasRawField(rawObj, key)) return false;
  const srvNum = ticketSafetyParseStrictInt(rawObj[key]);
  const expNum = ticketSafetyParseStrictInt(expectedInt);
  return srvNum !== null && expNum !== null && srvNum === expNum;
}

/**
 * Phân tích mã trường dạng chuỗi hoặc số nguyên an toàn; từ chối boolean, object, mảng hoặc NaN/số thập phân.
 */
function maintParseCodeScalar(value, { allowEmpty = false } = {}) {
  if (value === undefined || value === null) {
    return allowEmpty ? { ok: true, value: '' } : { ok: false, value: '' };
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!allowEmpty && !trimmed) return { ok: false, value: '' };
    return { ok: true, value: trimmed };
  }
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) return { ok: false, value: '' };
    return { ok: true, value: String(value) };
  }
  return { ok: false, value: '' };
}

/**
 * Trích xuất khóa chuẩn hóa [Code, Note/Description] từ một bản ghi ghi chú thô trên máy chủ;
 * trả về null nếu thiếu trường bắt buộc hoặc sai kiểu dữ liệu (không tự mặc định TICKET_NOTE hay chuỗi rỗng).
 */
function maintDiscussionKey(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  if (!maintHasRawField(d, 'Code')) return null;
  const codeCheck = maintParseCodeScalar(d.Code, { allowEmpty: false });
  if (!codeCheck.ok) return null;
  let rawText = null;
  if (maintHasRawField(d, 'Note') && d.Note !== undefined && d.Note !== null) {
    if (typeof d.Note !== 'string') return null;
    rawText = d.Note;
  } else if (
    maintHasRawField(d, 'Description') &&
    d.Description !== undefined &&
    d.Description !== null
  ) {
    if (typeof d.Description !== 'string') return null;
    rawText = d.Description;
  } else {
    return null;
  }
  return JSON.stringify([codeCheck.value, rawText.trim()]);
}

/**
 * Đối chiếu 1-1 bản ghi lỗi / hướng xử lý đọc lại từ máy chủ với yêu cầu có đủ trường thô và LevelId nghiêm ngặt.
 */
function maintErrorRowMatches(sent, srv) {
  if (!sent || !srv || typeof srv !== 'object' || Array.isArray(srv)) return false;
  if (!maintRawStringMatches(srv, 'ServiceCode', sent.ServiceCode)) return false;
  if (!maintRawStringMatches(srv, 'InitStatusCode', sent.InitStatusCode)) return false;
  if (!maintRawStringMatches(srv, 'ErrorElementCode', sent.ErrorElementCode)) return false;
  if (!maintRawStringMatches(srv, 'ErrorReasonCode', sent.ErrorReasonCode)) return false;
  if (!maintHasRawField(srv, 'ProcessingDiretions')) return false;
  const sentDirsRaw = Array.isArray(sent.ProcessingDiretions) ? sent.ProcessingDiretions : [];
  if (sentDirsRaw.length > 0 && !Array.isArray(srv.ProcessingDiretions)) return false;
  if (
    sentDirsRaw.length === 0 &&
    srv.ProcessingDiretions !== null &&
    !Array.isArray(srv.ProcessingDiretions)
  ) {
    return false;
  }
  const sDirs = [];
  for (const d of sentDirsRaw) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return false;
    const codeCheck = maintParseCodeScalar(d.ProcessingDiretionCode ?? d.Code, { allowEmpty: false });
    const lvl = ticketSafetyParseStrictInt(d.LevelId);
    if (!codeCheck.ok || lvl === null || lvl <= 0) return false;
    sDirs.push({ code: codeCheck.value, levelId: lvl });
  }
  const rDirsRaw = Array.isArray(srv.ProcessingDiretions) ? srv.ProcessingDiretions : [];
  const rDirs = [];
  for (const d of rDirsRaw) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return false;
    const rawCode = maintHasRawField(d, 'ProcessingDiretionCode')
      ? d.ProcessingDiretionCode
      : maintHasRawField(d, 'Code')
      ? d.Code
      : undefined;
    const codeCheck = maintParseCodeScalar(rawCode, { allowEmpty: false });
    if (!codeCheck.ok || !maintHasRawField(d, 'LevelId')) return false;
    const lvl = ticketSafetyParseStrictInt(d.LevelId);
    if (lvl === null || lvl <= 0) return false;
    rDirs.push({ code: codeCheck.value, levelId: lvl });
  }
  if (sDirs.length !== rDirs.length) return false;
  const usedDirIndices = new Set();
  for (const sDir of sDirs) {
    const idx = rDirs.findIndex(
      (rDir, i) => !usedDirIndices.has(i) && rDir.code === sDir.code && rDir.levelId === sDir.levelId
    );
    if (idx < 0) return false;
    usedDirIndices.add(idx);
  }
  return true;
}

/**
 * Luu dieu chinh vat tu su dung & vat tu thu hoi len /api/materials/update-equipment (preflight + 1 lan + doc lai).
 */
export async function updateMaintenanceEquipments({
  objId = 0,
  supId = 0,
  contract = '',
  expectedContract = '',
  locationId = 0,
  logonUser = '',
  lstUse = [],
  lstReturn = [],
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  const check = validateMaintenanceMaterials({
    objId,
    supId,
    locationId,
    logonUser,
    lstUse,
    lstReturn,
  });
  if (!check.valid) {
    return { status: 'validation_error', outcome: 'needs_info', mutationAttempted: false, message: check.error };
  }

  if (!isUserscriptEnv() || forceDemo) {
    const normalized = normalizeMaintenanceMaterials({ lstUse, lstReturn });
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Cập nhật vật tư thành công! (Mô phỏng)',
      materials: normalized,
      payload: check.payload,
    };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Cập nhật vật tư bảo trì',
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Cập nhật vật tư bảo trì', {
    action: 'save_materials',
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.updateEquipment, {
    ...check.payload,
    ObjId: numObjId,
    SupId: numSupId,
  });
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(
      res,
      'Cập nhật vật tư bảo trì',
      preflight.normContract
    );
  }

  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Cập nhật vật tư bảo trì',
    'Cập nhật vật tư bảo trì thất bại.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const [targetRead, eqRes] = await Promise.all([
    maintReadAuthoritativeTarget({
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }),
    maintRequestJson(MAINT_ENDPOINTS.getTicketEquipments, { ObjId: numObjId, SupId: numSupId }),
  ]);
  const eqEnv = ticketSafetyEvaluateReadEnvelope(eqRes, {
    requireData: true,
    fallbackMessage: 'Không đọc lại được danh sách vật tư phiếu bảo trì.',
  });
  if (
    !targetRead.ok ||
    !eqEnv.ok ||
    !eqEnv.data ||
    typeof eqEnv.data !== 'object' ||
    Array.isArray(eqEnv.data)
  ) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật vật tư bảo trì',
      'readback_failed',
      'Máy chủ đã nhận lệnh cập nhật vật tư bảo trì, nhưng không đọc lại được ngữ cảnh phiếu và vật tư để xác minh.',
      preflight.normContract
    );
  }

  const readbackMaterials = normalizeMaintenanceMaterials(eqEnv.data);
  const rowSig = (row) =>
    `${Number(row?.CodeID || 0)}|${Number(row?.Quantity ?? 1)}|${String(row?.MacAddress || '').trim().toUpperCase()}|${Number(row?.CauseReturn || 0)}`;
  const expectedUse = check.payload.Equipment.filter((r) => Number(r.IsReturn) === 2)
    .map(rowSig)
    .sort();
  const expectedReturn = check.payload.Equipment.filter((r) => Number(r.IsReturn) === 1)
    .map(rowSig)
    .sort();
  const actualUse = (readbackMaterials.lstUse || []).map(rowSig).sort();
  const actualReturn = (readbackMaterials.lstReturn || []).map(rowSig).sort();
  const listMatches = (a, b) => a.length === b.length && a.every((v, idx) => v === b[idx]);
  if (!listMatches(expectedUse, actualUse) || !listMatches(expectedReturn, actualReturn)) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật vật tư bảo trì',
      'readback_mismatch',
      'Máy chủ đã nhận lệnh cập nhật vật tư bảo trì, nhưng danh sách vật tư đọc lại chưa khớp số lượng/mã/MAC vừa gửi.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: targetRead.ticket,
    materials: readbackMaterials,
    message: ack.message || 'Cập nhật vật tư bảo trì thành công!',
  };
}

/**
 * Tai danh muc Phan tu loi / Nguyen nhan loi / Huong xu ly cho ma dich vu (1x retry doc, tu ghep export-catalog).
 */
export async function fetchMaintenanceErrorCatalog({
  objId = 0,
  supId = 0,
  serviceCodes = [],
  exportCatalogRows = null,
  forceDemo = false,
} = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      data: enrichMaintenanceErrorCatalog(
        DEMO_MAINT_ERROR_CATALOG,
        Array.isArray(exportCatalogRows) ? exportCatalogRows : DEMO_MAINT_EXPORT_CATALOG
      ),
    };
  }

  const codes = (Array.isArray(serviceCodes) ? serviceCodes : [serviceCodes])
    .map((c) => ticketSafetyParseStrictInt(c))
    .filter((n) => n !== null && n > 0);
  const body = {
    ObjId: ticketSafetyParseStrictInt(objId) || 0,
    SupId: ticketSafetyParseStrictInt(supId) || 0,
    Request: 1,
    IsGetAll: true,
    ServiceCodes: codes,
  };
  let res = await maintRequestJson(MAINT_ENDPOINTS.getInfoErrorComplete, body);
  let env = ticketSafetyEvaluateReadEnvelope(res, {
    requireData: false,
    fallbackMessage: 'Không tải được danh mục nguyên nhân lỗi.',
  });
  if (!env.ok && res.status !== 'iam_expired') {
    await new Promise((r) => setTimeout(r, 150));
    res = await maintRequestJson(MAINT_ENDPOINTS.getInfoErrorComplete, body);
    env = ticketSafetyEvaluateReadEnvelope(res, {
      requireData: false,
      fallbackMessage: 'Không tải được danh mục nguyên nhân lỗi.',
    });
  }
  if (!env.ok) {
    return {
      status: env.status,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  let resolvedExportRows = Array.isArray(exportCatalogRows) ? exportCatalogRows : null;
  if (!resolvedExportRows) {
    try {
      const expRes = await maintRequestJson(MAINT_ENDPOINTS.exportCatalog, null, { method: 'GET' });
      const expEnv = ticketSafetyEvaluateReadEnvelope(expRes, {
        requireData: false,
        allowArrayJson: true,
      });
      resolvedExportRows = expEnv.ok && Array.isArray(expEnv.data) ? expEnv.data : [];
    } catch {
      resolvedExportRows = [];
    }
  }
  return {
    status: 'ok',
    mode: 'live',
    data: enrichMaintenanceErrorCatalog(env.data || {}, resolvedExportRows),
  };
}

/**
 * Cap nhat ghi nhan ban dau (/api/origins/update-service-init).
 */
export async function updateMaintenanceServiceInit({
  objId = 0,
  supId = 0,
  contract = '',
  expectedContract = '',
  accountModify = '',
  dataUpdates = [],
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  const uniquePairs = [];
  const seen = new Set();
  for (const row of Array.isArray(dataUpdates) ? dataUpdates : []) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      return {
        status: 'validation_error',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: 'Dòng ghi nhận ban đầu chứa dữ liệu không hợp lệ.',
      };
    }
    const svcCheck = maintParseCodeScalar(row.ServiceCode, { allowEmpty: true });
    const initCheck = maintParseCodeScalar(row.InitStatusCode, { allowEmpty: true });
    if (!svcCheck.ok || !initCheck.ok) {
      return {
        status: 'validation_error',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: 'Mã dịch vụ hoặc tình trạng ban đầu không đúng kiểu hợp lệ.',
      };
    }
    if (!svcCheck.value || !initCheck.value) continue;
    const key = `${svcCheck.value},${initCheck.value}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniquePairs.push({ ServiceCode: svcCheck.value, InitStatusCode: initCheck.value });
    }
  }
  if (uniquePairs.length === 0) {
    return {
      status: 'validation_error',
      outcome: 'needs_info',
      mutationAttempted: false,
      message: 'Vui lòng chọn ít nhất 1 Dịch vụ & Tình trạng ban đầu.',
    };
  }

  const body = {
    Request: 1,
    SupId: Number(supId || 0),
    AccountModify: String(accountModify || '').trim(),
    Dataupdates: uniquePairs,
  };

  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', message: 'Cập nhật ghi nhận ban đầu thành công! (Mô phỏng)', body };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Cập nhật ghi nhận ban đầu',
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Cập nhật ghi nhận ban đầu', {
    action: 'save_service_init',
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.updateServiceInit, {
    ...body,
    SupId: numSupId,
  });
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(res, 'Cập nhật ghi nhận ban đầu', preflight.normContract);
  }

  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Cập nhật ghi nhận ban đầu',
    'Cập nhật ghi nhận ban đầu thất bại.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const [targetRead, initReadRes] = await Promise.all([
    maintReadAuthoritativeTarget({
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }),
    maintRequestJson(MAINT_ENDPOINTS.getInitAndErrorByTicket, {
      ObjId: numObjId,
      SupId: numSupId,
      Request: 1,
    }),
  ]);
  const initEnv = ticketSafetyEvaluateReadEnvelope(initReadRes, {
    requireData: true,
    fallbackMessage: 'Không đọc lại được ghi nhận ban đầu hợp lệ.',
  });
  if (!targetRead.ok || !initEnv.ok || !Array.isArray(initEnv.data)) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật ghi nhận ban đầu',
      'readback_failed',
      'Máy chủ đã nhận lệnh ghi nhận ban đầu, nhưng không đọc lại được ngữ cảnh phiếu và dữ liệu hợp lệ để xác minh.',
      preflight.normContract
    );
  }
  const serverPairs = initEnv.data;
  const usedIndices = new Set();
  const allFound = uniquePairs.every((p) => {
    const idx = serverPairs.findIndex(
      (s, i) =>
        !usedIndices.has(i) &&
        maintRawStringMatches(s, 'ServiceCode', p.ServiceCode) &&
        maintRawStringMatches(s, 'InitStatusCode', p.InitStatusCode)
    );
    if (idx < 0) return false;
    usedIndices.add(idx);
    return true;
  });
  if (!allFound) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật ghi nhận ban đầu',
      'readback_mismatch',
      'Máy chủ đã nhận lệnh ghi nhận ban đầu, nhưng dữ liệu đọc lại chưa khớp dịch vụ/tình trạng vừa chọn.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: targetRead.ticket,
    initAndErrors: serverPairs,
    message: 'Cập nhật ghi nhận ban đầu thành công!',
  };
}

/**
 * Cap nhat Phan tu loi / Nguyen nhan loi / Huong xu ly (/api/contracts/ticket-update-error-complete).
 */
export async function updateMaintenanceErrorComplete({
  objId = 0,
  supId = 0,
  contract = '',
  expectedContract = '',
  updateBy = '',
  dataUpdates = [],
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  if (!Array.isArray(dataUpdates) || dataUpdates.length === 0) {
    return {
      status: 'validation_error',
      outcome: 'needs_info',
      mutationAttempted: false,
      message: 'Chưa có dòng dịch vụ / nguyên nhân lỗi nào để cập nhật.',
    };
  }

  const normalizedUpdates = [];
  for (const r of dataUpdates) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) {
      return {
        status: 'validation_error',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: 'Dữ liệu nguyên nhân lỗi chứa bản ghi không hợp lệ.',
      };
    }
    const svc = maintParseCodeScalar(r.ServiceCode, { allowEmpty: false });
    const init = maintParseCodeScalar(r.InitStatusCode, { allowEmpty: true });
    const elem = maintParseCodeScalar(r.ErrorElementCode, { allowEmpty: true });
    const reason = maintParseCodeScalar(r.ErrorReasonCode, { allowEmpty: true });
    if (!svc.ok || !init.ok || !elem.ok || !reason.ok) {
      return {
        status: 'validation_error',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: 'Mã dịch vụ, phần tử hoặc nguyên nhân lỗi không đúng kiểu dữ liệu hợp lệ.',
      };
    }
    const hasDirsProp = maintHasRawField(r, 'ProcessingDiretions');
    if (hasDirsProp && !Array.isArray(r.ProcessingDiretions)) {
      return {
        status: 'validation_error',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: 'Danh sách hướng xử lý (ProcessingDiretions) phải là mảng hợp lệ.',
      };
    }
    const dirs = [];
    for (const d of hasDirsProp ? r.ProcessingDiretions : []) {
      if (!d || typeof d !== 'object' || Array.isArray(d)) {
        return {
          status: 'validation_error',
          outcome: 'needs_info',
          mutationAttempted: false,
          message: 'Hướng xử lý chứa bản ghi không hợp lệ.',
        };
      }
      const hasPCode = maintHasRawField(d, 'ProcessingDiretionCode');
      const hasCode = maintHasRawField(d, 'Code');
      const pCodeCheck = hasPCode ? maintParseCodeScalar(d.ProcessingDiretionCode, { allowEmpty: false }) : null;
      const codeCheck = hasCode ? maintParseCodeScalar(d.Code, { allowEmpty: false }) : null;
      if (
        (!hasPCode && !hasCode) ||
        (hasPCode && !pCodeCheck.ok) ||
        (hasCode && !codeCheck.ok) ||
        (hasPCode && hasCode && pCodeCheck.value !== codeCheck.value)
      ) {
        return {
          status: 'validation_error',
          outcome: 'needs_info',
          mutationAttempted: false,
          message: 'Hướng xử lý thiếu, sai định dạng hoặc mâu thuẫn mã (Code).',
        };
      }
      const resolvedDirCode = hasPCode ? pCodeCheck.value : codeCheck.value;
      let levelId = 5001; // Mặc định LevelId 5001 chuẩn cây lỗi FOX-ERP khi thiếu cả LevelId lẫn Value
      const hasLvl = maintHasRawField(d, 'LevelId');
      const hasVal = maintHasRawField(d, 'Value');
      if (hasLvl || hasVal) {
        const parsedLvl = hasLvl ? ticketSafetyParseStrictInt(d.LevelId) : null;
        const parsedVal = hasVal ? ticketSafetyParseStrictInt(d.Value) : null;
        if (
          (hasLvl && (parsedLvl === null || parsedLvl <= 0)) ||
          (hasVal && (parsedVal === null || parsedVal <= 0)) ||
          (hasLvl && hasVal && parsedLvl !== parsedVal)
        ) {
          return {
            status: 'validation_error',
            outcome: 'needs_info',
            mutationAttempted: false,
            message: 'LevelId hướng xử lý phải là số nguyên dương hợp lệ và đồng nhất với Value.',
          };
        }
        levelId = hasLvl ? parsedLvl : parsedVal;
      }
      dirs.push({ ProcessingDiretionCode: resolvedDirCode, LevelId: levelId });
    }
    normalizedUpdates.push({
      ServiceCode: svc.value,
      InitStatusCode: init.value,
      ErrorElementCode: elem.value,
      ErrorReasonCode: reason.value,
      ProcessingDiretions: dirs,
    });
  }

  const parsedDemoObjId = ticketSafetyParseStrictInt(objId);
  const parsedDemoSupId = ticketSafetyParseStrictInt(supId);
  const body = {
    ObjId: parsedDemoObjId !== null ? parsedDemoObjId : 0,
    SupId: parsedDemoSupId !== null ? parsedDemoSupId : 0,
    Request: 5,
    UpdateBy: String(updateBy || '').trim(),
    DataUpdates: normalizedUpdates,
  };

  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', message: 'Cập nhật nguyên nhân lỗi thành công! (Mô phỏng)', body };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Cập nhật nguyên nhân lỗi',
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Cập nhật nguyên nhân lỗi', {
    action: 'save_error_complete',
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.ticketUpdateErrorComplete, {
    ...body,
    ObjId: numObjId,
    SupId: numSupId,
  });
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(res, 'Cập nhật nguyên nhân lỗi', preflight.normContract);
  }

  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Cập nhật nguyên nhân lỗi',
    'Cập nhật nguyên nhân lỗi thất bại.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const [targetRead, readRes] = await Promise.all([
    maintReadAuthoritativeTarget({
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }),
    maintRequestJson(MAINT_ENDPOINTS.getInitAndErrorByTicket, {
      ObjId: numObjId,
      SupId: numSupId,
      Request: 1,
    }),
  ]);
  const readEnv = ticketSafetyEvaluateReadEnvelope(readRes, {
    requireData: true,
    fallbackMessage: 'Không đọc lại được danh sách nguyên nhân lỗi hợp lệ.',
  });
  if (!targetRead.ok || !readEnv.ok || !Array.isArray(readEnv.data)) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật nguyên nhân lỗi',
      'readback_failed',
      'Máy chủ đã nhận lệnh cập nhật nguyên nhân lỗi, nhưng không đọc lại được ngữ cảnh phiếu và dữ liệu hợp lệ để xác minh.',
      preflight.normContract
    );
  }
  const serverRows = readEnv.data;
  const usedRowIndices = new Set();
  const allMatched = normalizedUpdates.every((u) => {
    const idx = serverRows.findIndex((s, i) => !usedRowIndices.has(i) && maintErrorRowMatches(u, s));
    if (idx < 0) return false;
    usedRowIndices.add(idx);
    return true;
  });
  if (!allMatched) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật nguyên nhân lỗi',
      'readback_mismatch',
      'Máy chủ đã nhận lệnh nguyên nhân lỗi, nhưng dữ liệu đọc lại thiếu trường hoặc chưa khớp danh sách vừa gửi.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: targetRead.ticket,
    initAndErrors: serverRows,
    message: 'Cập nhật nguyên nhân lỗi thành công!',
  };
}

/**
 * Gui ghi chu moi len phieu bao tri (/api/contracts/update-discussion).
 */
export async function addMaintenanceDiscussion({
  objId = 0,
  supId = 0,
  contract = '',
  expectedContract = '',
  logonUser = '',
  newDescription = '',
  code = MAINT_DISCUSSION_CODES.TICKET_NOTE,
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  const cleanNote = typeof newDescription === 'string' ? newDescription.trim() : '';
  if (!cleanNote) {
    return {
      status: 'validation_error',
      outcome: 'needs_info',
      mutationAttempted: false,
      message: 'Vui lòng nhập nội dung ghi chú.',
    };
  }
  const codeCheck = maintParseCodeScalar(code, { allowEmpty: false });
  if (!codeCheck.ok) {
    return {
      status: 'validation_error',
      outcome: 'needs_info',
      mutationAttempted: false,
      message: 'Mã loại ghi chú không hợp lệ.',
    };
  }

  const parsedDemoSupId = ticketSafetyParseStrictInt(supId);
  const parsedDemoObjId = ticketSafetyParseStrictInt(objId);
  const body = {
    SupId: parsedDemoSupId !== null ? parsedDemoSupId : 0,
    ObjId: parsedDemoObjId !== null ? parsedDemoObjId : 0,
    LogonUser: String(logonUser || '').trim(),
    NewDescription: cleanNote,
    Code: codeCheck.value,
  };

  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Đã thêm ghi chú (Mô phỏng).',
      item: {
        Code: body.Code,
        CreateBy: body.LogonUser || 'demo.ktv',
        CreateAt: 'Vừa xong',
        Note: body.NewDescription,
      },
    };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Thêm ghi chú phiếu bảo trì',
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const targetKey = JSON.stringify([body.Code, body.NewDescription]);
  const codesQuery = [
    MAINT_DISCUSSION_CODES.TICKET_NOTE,
    MAINT_DISCUSSION_CODES.ERROR_REASON_DESC,
    MAINT_DISCUSSION_CODES.CUSTOMER_URGENT,
  ];
  const preDiscRes = await maintRequestJson(MAINT_ENDPOINTS.getDiscussionByCode, {
    objId: numObjId,
    supId: numSupId,
    Codes: codesQuery,
  });
  const preDiscEnv = ticketSafetyEvaluateReadEnvelope(preDiscRes, {
    requireData: true,
    fallbackMessage: 'Không đọc được danh sách ghi chú hiện tại từ máy chủ.',
  });
  if (!preDiscEnv.ok) {
    return {
      ...ticketSafetyBuildBlockedResult({
        status: preDiscEnv.status || 'error',
        reason: preDiscEnv.reason || 'preflight_discussion_failed',
        message: `Bị chặn trước khi gửi ghi chú: ${preDiscEnv.message}`,
      }),
      ...(preDiscEnv.loginUrl ? { loginUrl: preDiscEnv.loginUrl } : {}),
    };
  }
  if (!Array.isArray(preDiscEnv.data) || preDiscEnv.data.some((d) => maintDiscussionKey(d) === null)) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'invalid_discussion_schema',
      message: 'Bị chặn trước khi gửi ghi chú: danh sách ghi chú trả về không đúng cấu trúc chuẩn.',
    });
  }
  const preCount = preDiscEnv.data.filter((d) => maintDiscussionKey(d) === targetKey).length;

  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Thêm ghi chú phiếu bảo trì', {
    action: 'add_note',
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.updateDiscussion, {
    ...body,
    SupId: numSupId,
    ObjId: numObjId,
  });
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(res, 'Thêm ghi chú phiếu bảo trì', preflight.normContract);
  }

  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Thêm ghi chú phiếu bảo trì',
    'Không gửi được ghi chú.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const [targetRead, postDiscRes] = await Promise.all([
    maintReadAuthoritativeTarget({
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }),
    maintRequestJson(MAINT_ENDPOINTS.getDiscussionByCode, {
      objId: numObjId,
      supId: numSupId,
      Codes: codesQuery,
    }),
  ]);
  const postDiscEnv = ticketSafetyEvaluateReadEnvelope(postDiscRes, {
    requireData: true,
    fallbackMessage: 'Không đọc lại được danh sách ghi chú hợp lệ.',
  });
  if (
    !targetRead.ok ||
    !postDiscEnv.ok ||
    !Array.isArray(postDiscEnv.data) ||
    postDiscEnv.data.some((d) => maintDiscussionKey(d) === null)
  ) {
    return ticketSafetyBuildUnknownResult(
      'Thêm ghi chú phiếu bảo trì',
      'readback_failed',
      'Máy chủ đã nhận ghi chú, nhưng không đọc lại được ngữ cảnh phiếu và danh sách ghi chú hợp lệ để xác minh.',
      preflight.normContract
    );
  }
  const postCount = postDiscEnv.data.filter((d) => maintDiscussionKey(d) === targetKey).length;
  if (postCount !== preCount + 1) {
    return ticketSafetyBuildUnknownResult(
      'Thêm ghi chú phiếu bảo trì',
      'readback_mismatch',
      'Máy chủ đã nhận lệnh ghi chú, nhưng số lượng ghi chú khớp khi đọc lại chưa tăng đúng +1.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: targetRead.ticket,
    discussions: postDiscEnv.data,
    message: 'Đã thêm ghi chú lên phiếu!',
  };
}

/**
 * Cap nhat Thong tin bao tri, Dai dien, hoac Dong / Cap nhat ket qua xu ly (/api/contracts/ticket-update-and-complete).
 */
export async function updateMaintenanceTicketInfoAndStatus(params = {}) {
  if (params.finalStatus !== undefined) {
    const parsedStatus = ticketSafetyParseStrictInt(params.finalStatus);
    if (parsedStatus === null || parsedStatus < 0) {
      return {
        status: 'validation_error',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: 'Mã tình trạng phiếu (finalStatus) không hợp lệ.',
      };
    }
    params = { ...params, finalStatus: parsedStatus };
  }
  if (maintHasRawField(params, 'lengthLink')) {
    const parsedLen = ticketSafetyParseStrictInt(params.lengthLink);
    if (parsedLen === null || parsedLen < 0) {
      return {
        status: 'validation_error',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: 'Chiều dài nối cáp (lengthLink) phải là số nguyên không âm hợp lệ.',
      };
    }
    params = { ...params, lengthLink: parsedLen };
  }
  for (const [k, v] of [
    ['urgentType', params.urgentType],
    ['nonSetHiFpt', params.nonSetHiFpt],
    ['reasonInCable', params.reasonInCable],
    ['reasonMyBao', params.reasonMyBao],
  ]) {
    if (v !== undefined && v !== null && !maintParseCodeScalar(v, { allowEmpty: true }).ok) {
      return {
        status: 'validation_error',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: `Tham số ${k} không đúng kiểu dữ liệu hợp lệ.`,
      };
    }
  }
  if (params.reprePhone !== undefined) {
    const phoneCheck = validateMaintenanceRepPhone(params.reprePhone);
    if (!phoneCheck.valid) {
      return { status: 'validation_error', outcome: 'needs_info', mutationAttempted: false, message: phoneCheck.error };
    }
    params = { ...params, reprePhone: phoneCheck.cleaned };
  }

  const payload = buildMaintenanceUpdateAndCompletePayload(params);

  if (!isUserscriptEnv() || params.forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Cập nhật phiếu bảo trì thành công! (Mô phỏng)',
      payload,
    };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId: params.objId,
    supId: params.supId,
    contract: params.contract || '',
    expectedContract: params.expectedContract || '',
    actionLabel: 'Cập nhật thông tin phiếu bảo trì',
    requireDetail: true,
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(params.objId);
  const numSupId = ticketSafetyParseStrictInt(params.supId);
  payload.ObjId = numObjId;
  payload.SupId = numSupId;
  payload.Contract = preflight.normContract;

  const preRawTicket = preflight.targetRead.rawTicket;
  const currentFinalStatus = maintHasRawField(preRawTicket, 'finalstatus')
    ? ticketSafetyParseStrictInt(preRawTicket.finalstatus)
    : null;
  if (currentFinalStatus === null) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'missing_finalstatus_schema',
      message: 'Bị chặn: máy chủ thiếu trường finalstatus hợp lệ trên phiếu bảo trì.',
    });
  }
  const requestedStatusCode = String(params.statusCode || '').trim();
  const payloadFinalStatus = ticketSafetyParseStrictInt(payload.Final_Status);
  if (payloadFinalStatus === null || payloadFinalStatus < 0) {
    return {
      status: 'validation_error',
      outcome: 'needs_info',
      mutationAttempted: false,
      message: 'Mã tình trạng phiếu bảo trì (Final_Status) không hợp lệ.',
    };
  }
  const isStatusTransition =
    requestedStatusCode === 'Complete' || payloadFinalStatus !== currentFinalStatus;
  const actionLabel = isStatusTransition
    ? 'Cập nhật / Đóng phiếu bảo trì'
    : 'Cập nhật thông tin phiếu bảo trì';

  const dispatchCheck = ticketSafetyRunBeforeDispatch(
    params.beforeDispatch,
    actionLabel,
    {
      action:
        payload.RepreName !== undefined
          ? 'save_rep'
          : isStatusTransition
          ? 'update_status'
          : 'save_info',
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }
  );
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.ticketUpdateAndComplete, payload);
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(
      res,
      actionLabel,
      preflight.normContract
    );
  }
  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    actionLabel,
    isStatusTransition ? 'Cập nhật / đóng phiếu bảo trì không thành công.' : 'Cập nhật không thành công.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const readRes = await maintReadAuthoritativeTarget({
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
    requireDetail: true,
  });
  if (!readRes.ok || !readRes.rawTicket || !readRes.rawDetail || !readRes.ticket) {
    return ticketSafetyBuildUnknownResult(
      actionLabel,
      'readback_failed',
      'Máy chủ đã nhận lệnh cập nhật, nhưng không đọc lại được bản ghi phiếu hợp lệ để đối chiếu.',
      preflight.normContract
    );
  }
  const rt = readRes.rawTicket;
  const rd = readRes.rawDetail;
  let matched = false;
  if (payload.RepreName !== undefined) {
    matched =
      maintRawIntMatches(rt, 'finalstatus', payloadFinalStatus) &&
      maintRawStringMatches(rd, 'reprename', payload.RepreName) &&
      maintRawStringMatches(rd, 'reprerelation', payload.RepreRelation) &&
      maintRawStringMatches(rd, 'reprephone', payload.ReprePhone);
  } else {
    matched =
      maintRawIntMatches(rt, 'finalstatus', payloadFinalStatus) &&
      maintNullableCodeMatches(rt, 'urgentnew', payload.UrgentType) &&
      maintNullableCodeMatches(rt, 'nonsethifpt', payload.NonSetHiFPT) &&
      maintNullableCodeMatches(rd, 'reasonincable', payload.ReasonInCable) &&
      maintNullableCodeMatches(rd, 'reasonmybaounacceptance', payload.ReasonMyBaoUnAcceptance) &&
      maintRawStringMatches(rt, 'link1', payload.Link1) &&
      maintRawStringMatches(rt, 'link2', payload.Link2) &&
      maintRawIntMatches(rt, 'lengthlink', payload.LengthLink);
  }
  if (!matched) {
    return ticketSafetyBuildUnknownResult(
      actionLabel,
      'readback_mismatch',
      'Máy chủ báo đã nhận lệnh, nhưng dữ liệu thô đọc lại thiếu trường hoặc chưa khớp thông tin/trạng thái vừa gửi.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: readRes.ticket,
    message: ack.message || (isStatusTransition ? 'Cập nhật / đóng phiếu bảo trì thành công!' : 'Cập nhật thành công!'),
  };
}

/**
 * Tra tinh trang phieu bao tri da hoan tat (/api/maintenances/return-final-status) kem doc lai kiem chung.
 */
export async function returnMaintenanceTicketStatus({
  objId = 0,
  supId = 0,
  contract = '',
  expectedContract = '',
  updateBy = '',
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  const body = {
    SupId: Number(supId || 0),
    ObjId: Number(objId || 0),
    Final_Status: 0,
    UpdateBy: String(updateBy || '').trim(),
  };

  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', message: 'Trả tình trạng phiếu thành công! (Mô phỏng)', body };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Trả tình trạng phiếu bảo trì',
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const dispatchCheck = ticketSafetyRunBeforeDispatch(
    beforeDispatch,
    'Trả tình trạng phiếu bảo trì',
    {
      action: 'return_status',
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }
  );
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.returnFinalStatus, {
    ...body,
    ObjId: numObjId,
    SupId: numSupId,
  });
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(
      res,
      'Trả tình trạng phiếu bảo trì',
      preflight.normContract
    );
  }

  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Trả tình trạng phiếu bảo trì',
    'Trả tình trạng phiếu bảo trì thất bại.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const readRes = await maintReadAuthoritativeTarget({
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
  });
  const afterStatus =
    readRes.ok && readRes.rawTicket
      ? ticketSafetyParseStrictInt(readRes.rawTicket.finalstatus)
      : null;
  const returnedToBacklog =
    afterStatus !== null && [0, 2, 5, 6, 7, 10].includes(afterStatus);
  if (!readRes.ok || !readRes.rawTicket || !readRes.ticket || !returnedToBacklog) {
    return ticketSafetyBuildUnknownResult(
      'Trả tình trạng phiếu bảo trì',
      afterStatus === null ? 'readback_failed' : 'readback_mismatch',
      'Máy chủ đã nhận lệnh trả tình trạng phiếu, nhưng chưa xác nhận phiếu quay về trạng thái tồn xử lý. Không tự gửi lại.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: readRes.ticket,
    message: ack.message || 'Đã trả tình trạng phiếu về Đang xử lý!',
  };
}

/**
 * Dat phieu hien tai lam phieu cuoi (/api/implementfunctions/update-flag).
 */
export async function swapMaintenanceLastTicket({
  objId = 0,
  supId = 0,
  contract = '',
  expectedContract = '',
  updateBy = '',
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  const body = {
    ObjId: Number(objId || 0),
    SupId: Number(supId || 0),
    UpdateBy: String(updateBy || '').trim(),
  };

  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', message: 'Đổi phiếu cuối thành công! (Mô phỏng)', body };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Đổi phiếu cuối',
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Đổi phiếu cuối', {
    action: 'swap_last',
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.updateFlag, {
    ...body,
    ObjId: numObjId,
    SupId: numSupId,
  });
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(res, 'Đổi phiếu cuối', preflight.normContract);
  }

  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Đổi phiếu cuối',
    'Đổi phiếu cuối không thành công.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const readRes = await maintReadAuthoritativeTarget({
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
  });
  if (!readRes.ok || !readRes.rawTicket || !readRes.ticket) {
    return ticketSafetyBuildUnknownResult(
      'Đổi phiếu cuối',
      'readback_failed',
      'Máy chủ đã nhận lệnh đổi phiếu cuối, nhưng không đọc lại được để xác minh.',
      preflight.normContract
    );
  }
  const activeRows = Array.isArray(readRes.activeRawRows) ? readRes.activeRawRows : [];
  const allFlagsValid =
    activeRows.length > 0 &&
    activeRows.every((r) => {
      if (!maintHasRawField(r, 'flag')) return false;
      const f = ticketSafetyParseStrictInt(r.flag);
      return f === 0 || f === 1;
    });
  if (!allFlagsValid) {
    return ticketSafetyBuildUnknownResult(
      'Đổi phiếu cuối',
      'readback_mismatch',
      'Máy chủ báo đã nhận lệnh, nhưng dữ liệu đọc lại thiếu hoặc sai trường Flag (0/1) trên danh sách phiếu.',
      preflight.normContract
    );
  }
  const hasOtherFlagged = activeRows.some(
    (r) =>
      ticketSafetyParseStrictInt(r.id) !== numSupId &&
      ticketSafetyParseStrictInt(r.flag) === 1
  );
  if (!maintRawIntMatches(readRes.rawTicket, 'flag', 1) || hasOtherFlagged) {
    return ticketSafetyBuildUnknownResult(
      'Đổi phiếu cuối',
      'readback_mismatch',
      hasOtherFlagged
        ? 'Máy chủ báo đã nhận lệnh, nhưng vẫn còn phiếu khác mang cờ phiếu cuối (Flag=1).'
        : 'Máy chủ báo đã nhận lệnh, nhưng đọc lại chưa thấy phiếu này được đánh dấu phiếu cuối (Flag=1).',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: readRes.ticket,
    tickets: readRes.tickets,
    message: 'Đã đặt làm phiếu cuối!',
  };
}

function maintLookupCatalogTitle(comboConfig, parentName, codeVal, fallback = '') {
  const list = Array.isArray(comboConfig) ? comboConfig : [];
  const group = list.find((g) => g && (g.ParentName === parentName || g.Name === parentName));
  const datas = group && Array.isArray(group.Datas || group.Infos) ? group.Datas || group.Infos : [];
  const target = String(codeVal ?? '').trim();
  const hit = datas.find(
    (d) =>
      d &&
      (String(d.Value ?? '').trim() === target ||
        String(d.Code ?? '').trim() === target ||
        String(d.Id ?? '').trim() === target)
  );
  return hit ? String(hit.Tittle || hit.Title || hit.Name || fallback).trim() : fallback;
}

async function maintReadLookup({
  endpoint,
  body,
  fallbackErr,
  demoData,
  mapData,
  requirePositiveFlag = false,
  requireData = false,
}) {
  if (!isUserscriptEnv()) {
    return {
      status: 'ok',
      mode: 'demo',
      data: mapData(demoData),
    };
  }
  const res = await maintRequestJson(endpoint, body, { method: 'POST' });
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requirePositiveFlag,
    requireData,
    fallbackMessage: fallbackErr,
  });
  if (!env.ok) {
    return {
      status: env.status,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  return {
    status: 'ok',
    mode: 'live',
    data: mapData(env.data),
  };
}

/**
 * Đọc Checklist ES tồn của hợp đồng (5 cột, sắp xếp giảm dần theo CreateDate).
 */
export async function fetchMaintenanceChecklistEs({ objId, comboConfig = [] } = {}) {
  if (!ticketSafetyIsPositiveSafeInt(objId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hợp lệ để tải Checklist ES.',
    };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  return maintReadLookup({
    endpoint: MAINT_ENDPOINTS.getEsChecklistBacklog,
    body: { objID: numObjId },
    fallbackErr: 'Không tải được Checklist ES.',
    demoData: [
      {
        CreateDate: '2026-12-11T08:00:00',
        CreateBy: 'cskh.demo',
        Status: 1,
        Init_Desc: 'Checklist ES mô phỏng.',
      },
    ],
    mapData: (raw) =>
      (Array.isArray(raw) ? raw : [])
        .filter((it) => it && typeof it === 'object')
        .slice()
        .sort((a, b) => {
          const ta = a.CreateDate ? new Date(a.CreateDate).getTime() : 0;
          const tb = b.CreateDate ? new Date(b.CreateDate).getTime() : 0;
          return tb - ta;
        })
        .map((it) => ({
          createDate: String(it.CreateDate || '').trim(),
          createBy: String(it.CreateBy || '').trim(),
          status: it.Status ?? null,
          statusTitle: maintLookupCatalogTitle(
            comboConfig,
            'ChecklistESStatus',
            it.Status,
            'Không xác định'
          ),
          initDesc: String(it.Init_Desc || '').trim(),
        })),
  });
}

/**
 * Đọc lịch sử hẹn bảo trì (10 cột, đúng quy tắc IsDesire / IsBlue của FOX-ERP).
 */
export async function fetchMaintenanceAppointmentHistory({
  contract = '',
  objId,
  supId,
  userLogin = '',
} = {}) {
  const cleanContract = normalizeContractId(contract || '');
  if (!cleanContract) {
    return { status: 'error', reason: 'invalid_contract', message: 'Thiếu mã hợp đồng hợp lệ.' };
  }
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để tải Lịch sử hẹn.',
    };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return maintReadLookup({
    endpoint: MAINT_ENDPOINTS.getAppointmentHistory,
    body: {
      contract: cleanContract,
      objId: numObjId,
      supId: numSupId,
      userLogin: String(userLogin || '').trim(),
      requestFrom: MAINT_LOOKUP_REQUEST_FROM,
    },
    fallbackErr: 'Không tải được lịch sử hẹn bảo trì.',
    demoData: [
      {
        AppointSTT: 1,
        Contract: cleanContract,
        Date: '2026-12-11 08:15',
        IsDesire: 1,
        IsBlue: 0,
        AppointmentDate: '2026-12-11 10:00',
        AppointmentDateBlue: '',
        Account: 'ktv.demo',
        AppointmentDep: 'Đúng hẹn',
        Supporter: 'Đối tác BT',
        FormNotification: 'SMS',
      },
    ],
    mapData: (raw) =>
      (Array.isArray(raw) ? raw : [])
        .filter((it) => it && typeof it === 'object')
        .map((it) => {
          const isDesire = Number(it.IsDesire);
          const isBlue = Number(it.IsBlue);
          const apptBlue = String(it.AppointmentDateBlue || '').trim();
          const accRaw = String(it.Account || '').trim();
          return {
            appointStt: Number(it.AppointSTT ?? 0),
            contract: String(it.Contract || cleanContract).trim(),
            date: String(it.Date || '').trim(),
            redDate: isDesire === 0 ? String(it.AppointmentDate || '').trim() : '',
            redAccount: isDesire === 0 ? accRaw : '',
            blueDate: isDesire === 1 ? String(it.AppointmentDate || '').trim() : apptBlue,
            blueAccount:
              isDesire !== 1 && !apptBlue
                ? ''
                : isBlue === 0 || isBlue === 2
                ? 'System'
                : accRaw,
            appointmentDep: String(it.AppointmentDep || '').trim(),
            supporter: String(it.Supporter || '').trim(),
            formNotification: String(it.FormNotification || '').trim(),
          };
        }),
  });
}

/**
 * Đọc lịch sử phân công bảo trì (11 cột).
 */
export async function fetchMaintenanceAssignHistory({
  contract = '',
  objId,
  supId,
  userLogin = '',
  comboConfig = [],
} = {}) {
  const cleanContract = normalizeContractId(contract || '');
  if (!cleanContract) {
    return { status: 'error', reason: 'invalid_contract', message: 'Thiếu mã hợp đồng hợp lệ.' };
  }
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để tải Lịch sử phân công.',
    };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return maintReadLookup({
    endpoint: MAINT_ENDPOINTS.getHistoryReleaseOnline,
    body: {
      objId: numObjId,
      supId: numSupId,
      contract: cleanContract,
      requestFrom: MAINT_LOOKUP_REQUEST_FROM,
      typeId: MAINT_HISTORY_RELEASE_TYPE_ID,
      userLogin: String(userLogin || '').trim(),
    },
    fallbackErr: 'Không tải được lịch sử phân công bảo trì.',
    demoData: [
      {
        Contract: cleanContract,
        AccountEMP: 'ktv.demo',
        EmpPhone: '0900000002',
        AssignDate: '2026-12-11 08:10',
        ReleaseInDate: '2026-12-11 08:15',
        ReleaseInDateNo: '',
        ReleaseOutDate: '',
        CheckInDateReal: '2026-12-11 08:40',
        ReleaseOutCause: '',
        CauseCheckIn: '',
      },
    ],
    mapData: (raw) =>
      (Array.isArray(raw) ? raw : [])
        .filter((it) => it && typeof it === 'object')
        .map((it) => ({
          contract: String(it.Contract || cleanContract).trim(),
          accountEmp: String(it.AccountEMP || '').trim(),
          empPhone: String(it.EmpPhone || '').trim(),
          assignDate: String(it.AssignDate || '').trim(),
          releaseInDate: String(it.ReleaseInDate || '').trim(),
          releaseInDateNo: String(it.ReleaseInDateNo || '').trim(),
          releaseOutDate: String(it.ReleaseOutDate || '').trim(),
          checkInDateReal: String(it.CheckInDateReal || '').trim(),
          releaseOutCauseTitle: it.ReleaseOutCause
            ? maintLookupCatalogTitle(
                comboConfig,
                'TicketReleaseOutCause',
                it.ReleaseOutCause,
                String(it.ReleaseOutCause)
              )
            : '',
          causeCheckInTitle: it.CauseCheckIn
            ? maintLookupCatalogTitle(
                comboConfig,
                'TicketCheckInLateCause',
                it.CauseCheckIn,
                String(it.CauseCheckIn)
              )
            : '',
        })),
  });
}

/**
 * Đọc thuộc tính mở rộng phiếu bảo trì (đơn vị tạo, tồn PTC, swap 7N, loại nhà).
 */
export async function fetchMaintenanceTicketExtends({ objId, supId } = {}) {
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để tải thông tin mở rộng.',
    };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return maintReadLookup({
    endpoint: MAINT_ENDPOINTS.getExtends,
    body: { objId: numObjId, supId: numSupId },
    fallbackErr: 'Không tải được thông tin mở rộng của phiếu.',
    demoData: [
      {
        ExtCode: 'user_create_department',
        ExtEnabled: true,
        ExtDetails: [{ Key: 'ExtValue', Value: 'CSKH' }],
      },
    ],
    mapData: (raw) => {
      const items = (Array.isArray(raw) ? raw : []).filter((it) => it && typeof it === 'object');
      const findDetail = (item, keyName) => {
        const details = item && Array.isArray(item.ExtDetails) ? item.ExtDetails : [];
        const hit = details.find((d) => d && d.Key === keyName);
        return hit ? String(hit.Value ?? '').trim() : '';
      };
      const deptItem = items.find((x) => x.ExtCode === 'user_create_department');
      const backlogsItem = items.find((x) => x.ExtCode === 'TICKET_OTHER_BACKLOGS');
      const swapItem = items.find((x) => x.ExtCode === 'DEP_BACKLOG_SWAP_7D');
      const resItem = items.find((x) => x.ExtCode === 'contract_residencetype');
      return {
        creatorDepartment: deptItem ? findDetail(deptItem, 'ExtValue') : '',
        hasOtherBacklogs: Boolean(backlogsItem && Number(findDetail(backlogsItem, 'ExtValue')) === 1),
        isSwap7d: Boolean(swapItem && Number(findDetail(swapItem, 'ExtValue')) === 1),
        residenceVerifiedDesc:
          resItem && resItem.ExtEnabled === true ? findDetail(resItem, 'Description') : '',
        items,
      };
    },
  });
}

/**
 * Đọc danh sách thiết bị lỗi trên phiếu bảo trì.
 */
export async function fetchMaintenanceErrorEquipments({ objId, supId, comboConfig = [] } = {}) {
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để tải thiết bị lỗi.',
    };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return maintReadLookup({
    endpoint: MAINT_ENDPOINTS.getErrorEquipments,
    body: { ObjId: numObjId, SupId: numSupId },
    fallbackErr: 'Không tải được danh sách thiết bị lỗi.',
    demoData: [
      {
        ServiceId: 1,
        EquipmentName: 'Modem Demo',
        MacAddress: 'AA:BB:CC:11:22:33',
        ErrorReason: 'Mất tín hiệu quang (mô phỏng)',
      },
    ],
    mapData: (raw) =>
      (Array.isArray(raw) ? raw : [])
        .filter((it) => it && typeof it === 'object')
        .map((it) => ({
          serviceId: it.ServiceId ?? null,
          serviceName: maintLookupCatalogTitle(
            comboConfig,
            'MaintenanceServices',
            it.ServiceId,
            it.ServiceId != null ? `DV #${it.ServiceId}` : ''
          ),
          equipmentName: String(it.EquipmentName || '').trim(),
          macAddress: String(it.MacAddress || '').trim(),
          errorReason: String(it.ErrorReason || '').trim(),
        })),
  });
}

/**
 * Đọc song song phiên online và thông số hạ tầng (TX / RX / Temp / LastMile) trên phiếu bảo trì.
 */
export async function fetchMaintenanceConnectionInfo({ contract = '', objId } = {}) {
  const cleanContract = normalizeContractId(contract || '');
  if (!cleanContract) {
    return { status: 'error', reason: 'invalid_contract', message: 'Thiếu mã hợp đồng hợp lệ.' };
  }
  if (!ticketSafetyIsPositiveSafeInt(objId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hợp lệ để tải thông số kết nối.',
    };
  }
  if (!isUserscriptEnv()) {
    return {
      status: 'ok',
      mode: 'demo',
      data: {
        lastConnectDate: '2026-12-11 08:30:00',
        ipAddress: '100.64.0.10',
        callerId: 'AA:BB:CC:11:22:33',
        onuTx: '2.10',
        onuRx: '-19.50',
        onuTemp: '42.00',
        lastMile: '18.20',
        partialWarning: '',
      },
    };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const [sessRes, metricsRes] = await Promise.all([
    maintRequestJson(MAINT_ENDPOINTS.checkOnlineSession, { objId: numObjId }, { method: 'POST' }),
    maintRequestJson(
      MAINT_ENDPOINTS.scanInstantMetrics,
      { contractId: cleanContract, properties: ['TX', 'RX', 'Temperature'] },
      { method: 'POST' }
    ),
  ]);
  const sessEnv = ticketSafetyEvaluateReadEnvelope(sessRes, {
    fallbackMessage: 'Không tải được phiên online.',
  });
  const metricsEnv = ticketSafetyEvaluateReadEnvelope(metricsRes, {
    fallbackMessage: 'Không quét được thông số ONU.',
  });
  if (!sessEnv.ok && !metricsEnv.ok) {
    if (sessEnv.status === 'iam_expired' || metricsEnv.status === 'iam_expired') {
      return {
        status: 'iam_expired',
        message: sessEnv.status === 'iam_expired' ? sessEnv.message : metricsEnv.message,
        loginUrl: MAINT_ENDPOINTS.foxTicketPage,
      };
    }
    return {
      status: 'error',
      message: sessEnv.message || metricsEnv.message || 'Không tải được thông số kết nối.',
    };
  }

  const sessRow = sessEnv.ok && Array.isArray(sessEnv.data) ? sessEnv.data[0] || null : null;
  const metricsObj =
    metricsEnv.ok && metricsEnv.data && typeof metricsEnv.data === 'object' ? metricsEnv.data : null;
  const props = metricsObj && Array.isArray(metricsObj.properties) ? metricsObj.properties : [];
  const readMetricVal = (name) => {
    const hit = props.find(
      (p) => p && p.name === name && String(p.status || '').toUpperCase() === 'SUCCESS'
    );
    if (!hit || hit.value === null || hit.value === undefined || hit.value === '') return '';
    const num = Number(hit.value);
    return Number.isFinite(num) ? num.toFixed(2) : String(hit.value);
  };
  const lmRaw = metricsObj && metricsObj.meta ? metricsObj.meta.lastMile : null;
  const lmNum = lmRaw !== null && lmRaw !== undefined && lmRaw !== '' ? Number(lmRaw) : NaN;
  const warnings = [];
  if (!sessEnv.ok) warnings.push(`Phiên online: ${sessEnv.message || 'lỗi'}`);
  if (!metricsEnv.ok) warnings.push(`Thông số ONU: ${metricsEnv.message || 'lỗi'}`);

  return {
    status: 'ok',
    mode: 'live',
    data: {
      lastConnectDate: sessRow ? String(sessRow.Date || '').trim() : '',
      ipAddress: sessRow ? String(sessRow.IPAddress || '').trim() : '',
      callerId: sessRow ? String(sessRow.CallerID || '').trim() : '',
      onuTx: readMetricVal('TX'),
      onuRx: readMetricVal('RX'),
      onuTemp: readMetricVal('Temperature'),
      lastMile: Number.isFinite(lmNum) ? lmNum.toFixed(2) : lmRaw ? String(lmRaw) : '',
      partialWarning: warnings.join(' • '),
    },
  };
}

/**
 * Đọc lịch sử cài đặt HiFPT trên hợp đồng.
 */
export async function fetchMaintenanceHiFptHistory({ contract = '' } = {}) {
  const cleanContract = normalizeContractId(contract || '');
  if (!cleanContract) {
    return { status: 'error', reason: 'invalid_contract', message: 'Thiếu mã hợp đồng hợp lệ.' };
  }
  return maintReadLookup({
    endpoint: MAINT_ENDPOINTS.getActiveHiFptV2,
    body: { contractNo: cleanContract },
    fallbackErr: 'Không tải được lịch sử cài đặt HiFPT.',
    demoData: { dateCreated: '2026-12-01 09:00:00', contractPhone: '0900000000' },
    mapData: (raw) => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
      return {
        dateCreated: String(raw.dateCreated || '').trim(),
        contractPhone: String(raw.contractPhone || '').trim(),
      };
    },
  });
}

/**
 * Đọc chi tiết nhân sự KTV chính theo mã nhân viên.
 */
export async function fetchMaintenanceEmployeeInfo({ employeeCode = '' } = {}) {
  const cleanCode = String(employeeCode || '').trim();
  if (!cleanCode) {
    return {
      status: 'error',
      reason: 'invalid_employee_code',
      message: 'Thiếu mã nhân viên KTV để xem chi tiết.',
    };
  }
  return maintReadLookup({
    endpoint: MAINT_ENDPOINTS.getInfoEmployee,
    body: { EmployeeCode: cleanCode },
    fallbackErr: 'Không tải được chi tiết nhân viên KTV.',
    demoData: [
      {
        EmployeeCode: cleanCode,
        MobilePhone: '0900000002',
        Name: 'KTV Demo',
        SeniorityYears: 3,
        InsideEmail: 'ktv.demo@example.invalid',
      },
    ],
    mapData: (raw) => {
      const row = Array.isArray(raw) ? raw[0] || null : raw && typeof raw === 'object' ? raw : null;
      if (!row) return null;
      return {
        employeeCode: String(row.EmployeeCode || cleanCode).trim(),
        mobilePhone: String(row.MobilePhone || '').trim(),
        name: String(row.Name || '').trim(),
        seniorityYears: row.SeniorityYears != null ? String(row.SeniorityYears) : '',
        email: String(row.InsideEmail || row.PrivateEmail || '').trim(),
      };
    },
  });
}

/**
 * Tạo URL xem Biên bản nghiệm thu (BBNT) trên FOX-ERP từ mã hóa tham số phiếu (chỉ đọc).
 */
export async function buildMaintenanceBbntViewUrl({ contract = '', objId, supId } = {}) {
  const cleanContract = normalizeContractId(contract || '');
  if (!cleanContract) {
    return { status: 'error', reason: 'invalid_contract', message: 'Thiếu mã hợp đồng hợp lệ.' };
  }
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để mở BBNT.',
    };
  }
  if (!isUserscriptEnv()) {
    return { status: 'ok', mode: 'demo', url: `${MAINT_ENDPOINTS.bbntPage}?q=demo` };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const res = await maintRequestJson(
    MAINT_ENDPOINTS.encryptGeneral,
    { Id: numSupId, ObjId: numObjId, Contract: cleanContract },
    { method: 'POST' }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requireData: true,
    fallbackMessage: 'Không tạo được liên kết xem BBNT trên FOX-ERP.',
  });
  if (!env.ok) {
    return {
      status: env.status,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  const token = typeof env.data === 'string' ? env.data.trim() : '';
  if (!token) {
    return { status: 'error', message: 'Máy chủ không trả về mã tham chiếu xem BBNT.' };
  }
  return {
    status: 'ok',
    mode: 'live',
    url: `${MAINT_ENDPOINTS.bbntPage}?q=${encodeURIComponent(token)}`,
  };
}

/**
 * Chuyển văn bản HTML ngắn từ phản hồi server sang văn bản thuần gọn khoảng trắng (chỉ dùng cho dữ liệu đọc lại).
 */
function maintStripHtmlToPlain(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (typeof DOMParser === 'function') {
    try {
      const doc = new DOMParser().parseFromString(trimmed, 'text/html');
      const txt = doc && doc.body ? doc.body.textContent || '' : '';
      return txt.replace(/\s+/g, ' ').trim();
    } catch {
      // fallback below
    }
  }
  return trimmed
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tạo phản hồi lỗi chuẩn cho bộ dựng xem trước cục bộ (luôn chưa ghi).
 */
function maintBuildPreviewFail(reason, message, status = 'error', outcome = 'failed') {
  return { status, reason, outcome, mutationAttempted: false, message };
}

/**
 * Kiểm tra chuỗi nhập liệu thuần (không chứa thẻ HTML) cho các bộ xem trước cục bộ.
 */
function maintValidatePlainPreviewText(rawText, { required = false, fieldLabel = 'Nội dung', emptyReason = 'empty_text', invalidReason = 'invalid_text' } = {}) {
  if (typeof rawText !== 'string') {
    return {
      ok: false,
      response: maintBuildPreviewFail(invalidReason, `${fieldLabel} phải là văn bản.`, 'validation_error', 'needs_info'),
    };
  }
  if (/<\/?[a-z!][^>]*>|<!--[\s\S]*?-->/i.test(rawText)) {
    return {
      ok: false,
      response: maintBuildPreviewFail(
        'html_markup_not_allowed',
        `${fieldLabel} phải là văn bản thuần, không chứa thẻ HTML.`,
        'validation_error',
        'needs_info'
      ),
    };
  }
  const clean = rawText.replace(/\s+/g, ' ').trim();
  if (required && !clean) {
    return {
      ok: false,
      response: maintBuildPreviewFail(emptyReason, `Vui lòng nhập ${fieldLabel.toLowerCase()}.`, 'validation_error', 'needs_info'),
    };
  }
  return { ok: true, value: clean };
}

/**
 * Phân tích nghiêm ngặt một danh mục Value/Tittle từ load-combo-config (giữ nguyên thứ tự Datas).
 */
function maintParseStrictComboCatalog(
  comboConfig = [],
  { parentName, reasonPrefix = 'catalog', markUrgentDone = false } = {}
) {
  const missingCode = `missing_${reasonPrefix}`;
  const ambiguousCode = `ambiguous_${reasonPrefix}`;
  const invalidCode = `invalid_${reasonPrefix}`;
  const fail = (reason, message) => ({ ok: false, reason, message, options: [] });
  if (!Array.isArray(comboConfig)) {
    return fail(missingCode, `Thiếu danh mục ${parentName} từ load-combo-config.`);
  }
  const groups = comboConfig.filter(
    (g) => g && typeof g === 'object' && !Array.isArray(g) && g.ParentName === parentName
  );
  if (groups.length === 0) {
    return fail(missingCode, `Chưa có danh mục ${parentName} trong load-combo-config.`);
  }
  if (groups.length > 1) {
    return fail(ambiguousCode, `Danh mục ${parentName} bị trùng nhóm nên không xác định được lựa chọn.`);
  }
  const datas = groups[0].Datas;
  if (!Array.isArray(datas) || datas.length === 0) {
    return fail(missingCode, `Danh mục ${parentName} đang rỗng hoặc sai định dạng.`);
  }
  const seen = new Set();
  const options = [];
  for (const item of datas) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return fail(invalidCode, `Danh mục ${parentName} chứa dòng không hợp lệ.`);
    }
    const val = ticketSafetyParseStrictInt(item.Value);
    const title = typeof item.Tittle === 'string' ? item.Tittle.trim() : '';
    if (val === null || !title) {
      return fail(invalidCode, `Danh mục ${parentName} thiếu Value số nguyên hoặc Tittle hợp lệ.`);
    }
    if (seen.has(val)) {
      return fail(ambiguousCode, `Danh mục ${parentName} bị trùng giá trị ${val}.`);
    }
    seen.add(val);
    const opt = { value: val, title };
    if (markUrgentDone) {
      opt.isDone = title.toLowerCase() === 'đã xử lý';
    }
    options.push(opt);
  }
  return { ok: true, reason: '', message: '', options };
}

/**
 * Phân tích nghiêm ngặt danh mục TicketUrgentProgressStatus từ load-combo-config (giữ nguyên thứ tự Datas).
 */
function maintParseUrgentCatalog(comboConfig = []) {
  return maintParseStrictComboCatalog(comboConfig, {
    parentName: MAINT_CATALOG_KEYS.URGENT_PROGRESS_STATUS,
    reasonPrefix: 'urgent_catalog',
    markUrgentDone: true,
  });
}

/**
 * Phân tích nghiêm ngặt danh mục MaintenanceReasonAssignManual từ load-combo-config.
 */
function maintParseAssignManualCatalog(comboConfig = []) {
  return maintParseStrictComboCatalog(comboConfig, {
    parentName: MAINT_CATALOG_KEYS.REASON_ASSIGN_MANUAL,
    reasonPrefix: 'assign_reason_catalog',
    markUrgentDone: false,
  });
}

/**
 * Kiểm tra trạng thái finalStatus có nằm trong mảng Backlogs số nguyên thuần từ get-ticket-status hay không.
 */
export function maintIsFinalStatusInBacklogs(finalStatus, backlogs) {
  const numStatus = ticketSafetyParseStrictInt(finalStatus);
  if (numStatus === null || !Array.isArray(backlogs) || backlogs.length === 0) {
    return false;
  }
  const normalized = [];
  for (const entry of backlogs) {
    const val = ticketSafetyParseStrictInt(entry);
    if (val === null) return false;
    normalized.push(val);
  }
  return normalized.includes(numStatus);
}

/**
 * Quy đổi mã UrgentType số nguyên sang nhãn hiển thị đọc hiểu.
 */
function maintFormatUrgentTypeLabel(urgentType) {
  const num = ticketSafetyParseStrictInt(urgentType);
  if (num === 2) return 'Khẩn cấp';
  if (num === 3) return 'Cao';
  if (num !== null) return 'Thường';
  return '—';
}

/**
 * Đọc trường văn bản tùy chọn (cho phép thiếu/null/chuỗi, từ chối kiểu sai).
 */
function maintReadOptionalTextField(obj, key) {
  if (!maintHasRawField(obj, key) || obj[key] === null || obj[key] === undefined) {
    return { ok: true, value: '' };
  }
  if (typeof obj[key] !== 'string') {
    return { ok: false, value: '' };
  }
  return { ok: true, value: obj[key].trim() };
}

/**
 * Phân tích danh sách ReplyInfos con để lấy duy nhất Note phản hồi có UrgentNumber cao nhất.
 */
function maintParseUrgentReplies(rawReplies) {
  if (rawReplies === undefined || rawReplies === null) {
    return { ok: true, latestReplyNote: '', replyCount: 0, reason: '' };
  }
  if (!Array.isArray(rawReplies)) {
    return {
      ok: false,
      latestReplyNote: '',
      replyCount: 0,
      reason: 'Danh sách ReplyInfos trên bản ghi giục tiến độ không đúng cấu trúc mảng.',
    };
  }
  const parsed = [];
  for (const child of rawReplies) {
    if (!child || typeof child !== 'object' || Array.isArray(child)) {
      return {
        ok: false,
        latestReplyNote: '',
        replyCount: rawReplies.length,
        reason: 'Bản ghi con ReplyInfos chứa phần tử không hợp lệ.',
      };
    }
    const cNum = ticketSafetyParseStrictInt(child.UrgentNumber);
    if (cNum === null || cNum <= 0) {
      return {
        ok: false,
        latestReplyNote: '',
        replyCount: rawReplies.length,
        reason: 'Bản ghi con ReplyInfos thiếu UrgentNumber nguyên dương hợp lệ.',
      };
    }
    if (child.Note !== undefined && child.Note !== null && typeof child.Note !== 'string') {
      return {
        ok: false,
        latestReplyNote: '',
        replyCount: rawReplies.length,
        reason: 'Bản ghi con ReplyInfos có trường Note sai định dạng chuỗi.',
      };
    }
    parsed.push({
      urgentNumber: cNum,
      note: maintStripHtmlToPlain(child.Note || ''),
    });
  }
  if (parsed.length === 0) {
    return { ok: true, latestReplyNote: '', replyCount: 0, reason: '' };
  }
  let maxNum = parsed[0].urgentNumber;
  for (const item of parsed) {
    if (item.urgentNumber > maxNum) maxNum = item.urgentNumber;
  }
  const topReplies = parsed.filter((item) => item.urgentNumber === maxNum);
  if (topReplies.length !== 1) {
    return {
      ok: false,
      latestReplyNote: '',
      replyCount: parsed.length,
      reason: `Phát hiện ${topReplies.length} bản ghi ReplyInfos trùng UrgentNumber cao nhất (${maxNum}).`,
    };
  }
  return {
    ok: true,
    latestReplyNote: topReplies[0].note,
    replyCount: parsed.length,
    reason: '',
  };
}

/**
 * Chuẩn hóa danh sách dòng giục tiến độ từ API và khóa soạn nếu dữ liệu/danh mục không nhất quán.
 */
function maintParseUrgentDetailRows(rawData, numObjId, numSupId, catalogResult) {
  if (!Array.isArray(rawData)) {
    return {
      ok: false,
      reason: 'invalid_urgent_detail_schema',
      message: 'Dữ liệu giục tiến độ trả về không đúng cấu trúc mảng.',
    };
  }
  if (rawData.length === 0) {
    return {
      ok: true,
      data: {
        items: [],
        latest: null,
        statusOptions: catalogResult.options,
        composerError: '',
        catalogReason: catalogResult.ok ? '' : catalogResult.reason,
      },
    };
  }

  const parsedItems = [];
  const seenParentIds = new Set();
  let hasMalformedRow = false;
  let hasDuplicateId = false;
  for (const r of rawData) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) {
      hasMalformedRow = true;
      continue;
    }
    for (const k of ['ObjId', 'objId']) {
      if (maintHasRawField(r, k) && r[k] !== null && r[k] !== undefined) {
        const echoed = ticketSafetyParseStrictInt(r[k]);
        if (echoed === null || echoed !== numObjId) {
          return {
            ok: false,
            reason: 'conflicting_target_ids',
            message: `Dữ liệu giục tiến độ có ObjId không khớp phiếu ${numObjId}.`,
          };
        }
      }
    }
    for (const k of ['SupId', 'supId']) {
      if (maintHasRawField(r, k) && r[k] !== null && r[k] !== undefined) {
        const echoed = ticketSafetyParseStrictInt(r[k]);
        if (echoed === null || echoed !== numSupId) {
          return {
            ok: false,
            reason: 'conflicting_target_ids',
            message: `Dữ liệu giục tiến độ có SupId không khớp phiếu ${numSupId}.`,
          };
        }
      }
    }
    if (maintHasRawField(r, 'Code') && r.Code !== null && r.Code !== undefined && r.Code !== MAINT_DISCUSSION_CODES.CUSTOMER_URGENT) {
      return {
        ok: false,
        reason: 'invalid_urgent_detail_schema',
        message: 'Dữ liệu giục tiến độ chứa bản ghi sai mã CUSTOMER_URGENT.',
      };
    }

    const id = ticketSafetyParseStrictInt(r.Id);
    const urgentNumber = ticketSafetyParseStrictInt(r.UrgentNumber);
    const status = ticketSafetyParseStrictInt(r.Status);
    const noteCheck = maintReadOptionalTextField(r, 'Note');
    const deptCheck = maintReadOptionalTextField(r, 'Department');
    const createAtCheck = maintReadOptionalTextField(r, 'CreateAt');
    const createByCheck = maintReadOptionalTextField(r, 'CreateBy');
    const parsedUrgentType =
      !maintHasRawField(r, 'UrgentType') || r.UrgentType === null || r.UrgentType === undefined
        ? null
        : ticketSafetyParseStrictInt(r.UrgentType);
    const urgentTypeValid =
      !maintHasRawField(r, 'UrgentType') ||
      r.UrgentType === null ||
      r.UrgentType === undefined ||
      parsedUrgentType !== null;

    if (
      id === null ||
      id <= 0 ||
      urgentNumber === null ||
      urgentNumber <= 0 ||
      status === null ||
      !noteCheck.ok ||
      !deptCheck.ok ||
      !createAtCheck.ok ||
      !createByCheck.ok ||
      !urgentTypeValid
    ) {
      hasMalformedRow = true;
      continue;
    }

    if (seenParentIds.has(id)) {
      hasDuplicateId = true;
    } else {
      seenParentIds.add(id);
    }

    const replyCheck = maintParseUrgentReplies(r.ReplyInfos);
    const matchedOpt = catalogResult.options.find((o) => o.value === status) || null;
    parsedItems.push({
      id,
      urgentNumber,
      status,
      statusTitle: matchedOpt ? matchedOpt.title : String(status),
      isDone: matchedOpt ? matchedOpt.isDone : false,
      note: noteCheck.value,
      urgentType: parsedUrgentType,
      urgentTypeLabel: maintFormatUrgentTypeLabel(parsedUrgentType),
      department: deptCheck.value,
      createAt: createAtCheck.value,
      createBy: createByCheck.value,
      latestReplyNote: replyCheck.ok ? replyCheck.latestReplyNote : '',
      replyCount: replyCheck.replyCount,
      replyValid: replyCheck.ok,
      replyError: replyCheck.reason,
    });
  }

  if (parsedItems.length === 0) {
    return {
      ok: false,
      reason: 'invalid_urgent_detail_schema',
      message: 'Dữ liệu giục tiến độ trả về sai cấu trúc chuẩn (Id/UrgentNumber/Status).',
    };
  }

  parsedItems.sort((a, b) => b.urgentNumber - a.urgentNumber || b.id - a.id);
  const maxUrgentNum = parsedItems[0].urgentNumber;
  const maxMatches = parsedItems.filter((it) => it.urgentNumber === maxUrgentNum);

  let latest = null;
  let composerError = '';
  if (hasMalformedRow) {
    composerError = 'Danh sách giục tiến độ chứa bản ghi sai cấu trúc; tạm khóa soạn phản hồi.';
  } else if (hasDuplicateId) {
    composerError = 'Danh sách giục tiến độ bị trùng Id bản ghi; tạm khóa soạn phản hồi.';
  } else if (maxMatches.length !== 1) {
    composerError = `Phát hiện ${maxMatches.length} lần giục trùng UrgentNumber cao nhất (${maxUrgentNum}); tạm khóa soạn phản hồi.`;
  } else {
    latest = maxMatches[0];
    if (!latest.replyValid) {
      composerError = `${latest.replyError} Tạm khóa soạn phản hồi.`;
    } else if (!catalogResult.ok) {
      composerError = catalogResult.message;
    } else if (!catalogResult.options.some((o) => o.value === latest.status)) {
      composerError = `Trạng thái hiện tại (${latest.status}) không có trong danh mục TicketUrgentProgressStatus; tạm khóa soạn phản hồi.`;
    }
  }

  return {
    ok: true,
    data: {
      items: parsedItems,
      latest,
      statusOptions: catalogResult.options,
      composerError,
      catalogReason: catalogResult.ok ? '' : catalogResult.reason,
    },
  };
}

/**
 * Đọc thông tin Đội trưởng / Điều hành của phiếu bảo trì (chỉ đọc, Data là object).
 */
export async function fetchMaintenanceOperatingInfo({ objId, supId, userLogin = '' } = {}) {
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để tra cứu Đội trưởng bảo trì.',
    };
  }
  const cleanUser = typeof userLogin === 'string' ? userLogin.trim() : '';
  if (!cleanUser) {
    return {
      status: 'error',
      reason: 'missing_user_login',
      message: 'Thiếu tài khoản nhân viên (UserName) để tra cứu Đội trưởng bảo trì.',
    };
  }
  if (!isUserscriptEnv()) {
    return {
      status: 'ok',
      mode: 'demo',
      data: [
        {
          name: 'Đội trưởng BT (Mẫu)',
          insideAccount: 'dt.bt.demo',
          insideEmail: 'dt.bt.demo@fpt.com',
          empPhone: '0900000011',
        },
      ],
    };
  }

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const res = await maintRequestJson(
    MAINT_ENDPOINTS.getOperatingInfo,
    {
      ObjID: numObjId,
      RequestFrom: MAINT_LOOKUP_REQUEST_FROM,
      Status: 0,
      SupID: numSupId,
      TypeId: MAINT_HISTORY_RELEASE_TYPE_ID,
      UserLogin: cleanUser,
    },
    { method: 'POST' }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requirePositiveFlag: false,
    requireData: true,
    fallbackMessage: 'Không tải được thông tin Đội trưởng bảo trì.',
  });
  if (!env.ok) {
    return {
      status: env.status,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  const check = ticketSafetyNormalizeOperatingInfo(env.data, 'Đội trưởng bảo trì');
  if (!check.ok) {
    return {
      status: 'error',
      reason: check.reason,
      message: check.message,
    };
  }
  return {
    status: 'ok',
    mode: 'live',
    data: check.rows,
  };
}

/**
 * Đọc lịch sử giục tiến độ khách hàng (chỉ đọc) kèm phân tích danh mục trạng thái thực tế.
 */
export async function fetchMaintenanceUrgentDetail({ objId, supId, comboConfig = [] } = {}) {
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để tải thông tin giục tiến độ.',
    };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const catalogResult = maintParseUrgentCatalog(comboConfig);

  if (!isUserscriptEnv()) {
    const demoRaw = [
      {
        Id: 990101,
        UrgentNumber: 2,
        Status: 2,
        UrgentType: 2,
        Department: 'CSKH (Mô phỏng)',
        CreateAt: '2026-12-11T09:00:00',
        CreateBy: 'cskh.demo',
        Note: 'Khách hàng giục xử lý gấp (Dữ liệu mô phỏng).',
        ReplyInfos: [{ UrgentNumber: 1, Note: 'Đã liên hệ hẹn khách (Mẫu)' }],
      },
      {
        Id: 990050,
        UrgentNumber: 1,
        Status: 1,
        UrgentType: 1,
        Department: 'CSKH (Mô phỏng)',
        CreateAt: '2026-12-10T15:30:00',
        CreateBy: 'cskh.demo',
        Note: 'Nhắc tiến độ lần 1 (Dữ liệu mô phỏng).',
        ReplyInfos: [],
      },
    ];
    const parsedDemo = maintParseUrgentDetailRows(demoRaw, numObjId, numSupId, catalogResult);
    return { status: 'ok', mode: 'demo', data: parsedDemo.data };
  }

  const res = await maintRequestJson(
    MAINT_ENDPOINTS.getCustomerUrgentDetail,
    {
      objId: numObjId,
      supId: numSupId,
      codes: [MAINT_DISCUSSION_CODES.CUSTOMER_URGENT],
    },
    { method: 'POST' }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requirePositiveFlag: false,
    requireData: true,
    fallbackMessage: 'Không tải được thông tin giục tiến độ.',
  });
  if (!env.ok) {
    return {
      status: env.status,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  const parsed = maintParseUrgentDetailRows(env.data, numObjId, numSupId, catalogResult);
  if (!parsed.ok) {
    return {
      status: 'error',
      reason: parsed.reason,
      message: parsed.message,
    };
  }
  return {
    status: 'ok',
    mode: 'live',
    data: parsed.data,
  };
}

/**
 * Tạo bản xem trước cục bộ cho payload phản hồi giục tiến độ (chỉ kiểm tra và dựng JSON, tuyệt đối không gửi mạng).
 */
export function buildMaintenanceUrgentReplyPreview({
  contract = '',
  expectedContract = '',
  objId = 0,
  supId = 0,
  ticketCode = '',
  account = '',
  latest = null,
  urgentItems = null,
  status,
  notes = '',
  comboConfig = [],
  backlogs = null,
  finalStatus,
} = {}) {
  const ctxCheck = ticketSafetyValidateWriteContext({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Xem trước phản hồi giục tiến độ',
  });
  if (!ctxCheck.ok) {
    return { ...ctxCheck, mutationAttempted: false };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);

  if (!Array.isArray(backlogs) || backlogs.length === 0) {
    return maintBuildPreviewFail(
      'missing_backlog_config',
      'Thiếu danh sách trạng thái Backlog từ get-ticket-status nên không thể xác nhận quyền soạn phản hồi.'
    );
  }
  if (!maintIsFinalStatusInBacklogs(finalStatus, backlogs)) {
    return maintBuildPreviewFail(
      'ticket_not_backlog',
      'Phiếu không nằm trong danh sách Backlog hợp lệ để cập nhật giục tiến độ.'
    );
  }

  const cleanTicketCode = typeof ticketCode === 'string' ? ticketCode.trim() : '';
  if (!cleanTicketCode) {
    return maintBuildPreviewFail('missing_srcode', 'Phiếu thiếu mã SrCode từ splistdetail để dựng payload giục tiến độ.');
  }
  const cleanAccount = typeof account === 'string' ? account.trim() : '';
  if (!cleanAccount) {
    return maintBuildPreviewFail('missing_account', 'Thiếu tài khoản nhân viên (UserName) để dựng payload giục tiến độ.');
  }

  if (!Array.isArray(urgentItems) || urgentItems.length === 0) {
    return maintBuildPreviewFail('missing_latest_urgent', 'Thiếu danh sách giục tiến độ chuẩn để xác định lần giục mới nhất.');
  }
  const seenItemIds = new Set();
  const validCandidates = [];
  for (const it of urgentItems) {
    if (!it || typeof it !== 'object' || Array.isArray(it)) {
      return maintBuildPreviewFail('invalid_urgent_detail_schema', 'Danh sách giục tiến độ chứa bản ghi không hợp lệ.');
    }
    const itId = ticketSafetyParseStrictInt(it.id);
    const itNum = ticketSafetyParseStrictInt(it.urgentNumber);
    const itStatus = ticketSafetyParseStrictInt(it.status);
    if (itId === null || itId <= 0 || itNum === null || itNum <= 0 || itStatus === null) {
      return maintBuildPreviewFail('invalid_urgent_detail_schema', 'Bản ghi giục tiến độ thiếu id, urgentNumber hoặc status hợp lệ.');
    }
    if (seenItemIds.has(itId)) {
      return maintBuildPreviewFail('ambiguous_latest_urgent', `Phát hiện bản ghi giục tiến độ trùng Id ${itId}.`);
    }
    seenItemIds.add(itId);
    validCandidates.push({ it, itId, itNum, itStatus });
  }
  const maxNum = validCandidates.reduce((mx, c) => (c.itNum > mx ? c.itNum : mx), 0);
  const topCandidates = validCandidates.filter((c) => c.itNum === maxNum);
  if (topCandidates.length !== 1) {
    return maintBuildPreviewFail(
      'ambiguous_latest_urgent',
      `Không xác định được duy nhất lần giục có UrgentNumber cao nhất (${maxNum}).`
    );
  }
  const top = topCandidates[0];
  if (!latest || typeof latest !== 'object' || Array.isArray(latest)) {
    return maintBuildPreviewFail('missing_latest_urgent', 'Chưa xác định được bản ghi giục tiến độ mới nhất duy nhất.');
  }
  const parentId = ticketSafetyParseStrictInt(latest.id);
  const chatLevel = ticketSafetyParseStrictInt(latest.urgentNumber);
  const latestStatus = ticketSafetyParseStrictInt(latest.status);
  if (parentId !== top.itId || chatLevel !== top.itNum || latestStatus !== top.itStatus) {
    return maintBuildPreviewFail(
      'ambiguous_latest_urgent',
      'Bản ghi giục tiến độ mới nhất không khớp lần giục cao nhất trong danh sách.'
    );
  }
  if (top.it.replyValid !== true || latest.replyValid !== true) {
    return maintBuildPreviewFail(
      'invalid_reply_infos',
      latest.replyError || 'Thiếu xác nhận ReplyInfos hợp lệ trên lần giục mới nhất.'
    );
  }

  const catalogResult = maintParseUrgentCatalog(comboConfig);
  if (!catalogResult.ok) {
    return maintBuildPreviewFail(catalogResult.reason, catalogResult.message);
  }
  const currentOpt = catalogResult.options.find((o) => o.value === latestStatus) || null;
  if (!currentOpt) {
    return maintBuildPreviewFail(
      'unknown_urgent_status',
      `Trạng thái hiện tại (${latestStatus}) không có trong danh mục TicketUrgentProgressStatus.`
    );
  }
  if (currentOpt.isDone) {
    return maintBuildPreviewFail('urgent_already_done', 'Lần giục tiến độ mới nhất đã ở trạng thái "Đã xử lý".');
  }

  const pickedStatus = ticketSafetyParseStrictInt(status);
  const pickedOpt = pickedStatus !== null ? catalogResult.options.find((o) => o.value === pickedStatus) || null : null;
  if (!pickedOpt) {
    return maintBuildPreviewFail(
      'invalid_urgent_status',
      'Vui lòng chọn kết quả xử lý hợp lệ trong danh mục TicketUrgentProgressStatus.',
      'validation_error',
      'needs_info'
    );
  }

  const noteCheck = maintValidatePlainPreviewText(notes, {
    required: true,
    fieldLabel: 'Nội dung xử lý giục tiến độ',
    emptyReason: 'empty_urgent_notes',
    invalidReason: 'invalid_urgent_notes',
  });
  if (!noteCheck.ok) {
    return noteCheck.response;
  }
  const cleanNotes = noteCheck.value;

  return {
    status: 'ok',
    mode: 'preview',
    mutationAttempted: false,
    gateReason: 'unverified_urgent_reply_readback',
    contract: ctxCheck.normContract,
    objId: numObjId,
    supId: numSupId,
    statusTitle: pickedOpt.title,
    message: 'Chỉ xem trước — chưa gửi FOX-ERP',
    payload: {
      ObjId: numObjId,
      SupId: numSupId,
      TicketCode: cleanTicketCode,
      Account: cleanAccount,
      Code: MAINT_DISCUSSION_CODES.CUSTOMER_URGENT,
      ChatLevel: chatLevel,
      ParentId: parentId,
      Notes: cleanNotes,
      Request: 'Inside',
      Status: pickedOpt.value,
    },
  };
}

/**
 * Gửi phản hồi Giục tiến độ BT lên /api/assignments/reply-discussion (preflight + 1 lần + đọc lại đối chiếu).
 */
export async function replyMaintenanceUrgentDiscussion(params = {}) {
  const preview = buildMaintenanceUrgentReplyPreview(params);
  if (preview.status !== 'ok') return preview;

  if (!isUserscriptEnv() || params.forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Đã cập nhật phản hồi giục tiến độ! (Mô phỏng)',
      payload: preview.payload,
    };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId: params.objId,
    supId: params.supId,
    contract: params.contract || '',
    expectedContract: params.expectedContract || '',
    actionLabel: 'Cập nhật giục tiến độ',
  });
  if (!preflight.ok) return preflight;

  const numObjId = preview.objId;
  const numSupId = preview.supId;
  const dispatchCheck = ticketSafetyRunBeforeDispatch(
    params.beforeDispatch,
    'Cập nhật giục tiến độ',
    {
      action: 'urgent_reply',
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }
  );
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.replyDiscussion, preview.payload, {
    method: 'POST',
  });
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(
      res,
      'Cập nhật giục tiến độ',
      preflight.normContract
    );
  }

  const rawJson = res.json && typeof res.json === 'object' ? res.json : {};
  const dataFlag = rawJson.Data !== undefined ? rawJson.Data : rawJson.data;
  const ack = ticketSafetyEvaluateWriteAck(
    rawJson,
    'Cập nhật giục tiến độ',
    'Cập nhật giục tiến độ không thành công.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;
  if (dataFlag !== undefined && dataFlag !== null && Number(dataFlag) !== 1) {
    return {
      status: 'error',
      outcome: 'failed',
      mutationAttempted: true,
      message:
        ticketSafetySanitizeServerMessage(rawJson.Message || rawJson.message) ||
        'Cập nhật giục tiến độ không thành công.',
    };
  }

  const [targetRead, urgentRead] = await Promise.all([
    maintReadAuthoritativeTarget({
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }),
    fetchMaintenanceUrgentDetail({
      objId: numObjId,
      supId: numSupId,
      comboConfig: params.comboConfig || [],
    }),
  ]);
  if (!targetRead.ok || urgentRead.status !== 'ok' || !urgentRead.data) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật giục tiến độ',
      'readback_failed',
      'Máy chủ đã nhận lệnh cập nhật giục tiến độ, nhưng không đọc lại được lịch sử giục để xác minh. Không tự gửi lại.',
      preflight.normContract
    );
  }

  const normText = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const matchedItem = (urgentRead.data.items || []).find(
    (it) =>
      ticketSafetyParseStrictInt(it && it.id) === preview.payload.ParentId &&
      ticketSafetyParseStrictInt(it && it.urgentNumber) === preview.payload.ChatLevel
  );
  const statusMatches =
    Boolean(matchedItem) &&
    ticketSafetyParseStrictInt(matchedItem.status) === preview.payload.Status;
  const replies = matchedItem && Array.isArray(matchedItem.replyInfos) ? matchedItem.replyInfos : [];
  const latestReply =
    replies.length > 0
      ? replies.reduce((best, r) => {
          const bNum = ticketSafetyParseStrictInt(best && best.urgentNumber) || 0;
          const rNum = ticketSafetyParseStrictInt(r && r.urgentNumber) || 0;
          return rNum >= bNum ? r : best;
        }, replies[0])
      : null;
  const noteMatches =
    replies.length === 0 ||
    normText(latestReply && latestReply.note) === normText(preview.payload.Notes);

  if (!statusMatches || !noteMatches) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật giục tiến độ',
      'readback_mismatch',
      'Máy chủ đã nhận lệnh cập nhật giục tiến độ, nhưng dữ liệu đọc lại chưa khớp trạng thái hoặc nội dung phản hồi vừa gửi. Không tự gửi lại.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: targetRead.ticket,
    urgentData: urgentRead.data,
    message: ack.message || 'Đã cập nhật phản hồi giục tiến độ thành công!',
  };
}

function maintCompareVi(a, b) {
  return String(a ?? '').localeCompare(String(b ?? ''), 'vi', {
    numeric: true,
    sensitivity: 'base',
  });
}

function maintReadAssignKey(raw) {
  if (raw === null || raw === undefined) return '';
  if (typeof raw !== 'string' && typeof raw !== 'number') return '';
  return String(raw).trim();
}

/**
 * Chuẩn hóa danh mục Đối tác / Block / Nhân sự từ /api/assignments/get-info-assign-cco (chỉ đọc).
 */
function maintNormalizeAssignCcoData(rawData) {
  if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
    return {
      ok: false,
      reason: 'invalid_assign_catalog_schema',
      message: 'Dữ liệu danh mục phân tuyến bảo trì không đúng cấu trúc đối tượng.',
    };
  }
  const keys = ['Partners', 'Blocks', 'Employees'];
  let hasAnyArray = false;
  for (const key of keys) {
    if (rawData[key] !== undefined && rawData[key] !== null) {
      if (!Array.isArray(rawData[key])) {
        return {
          ok: false,
          reason: 'invalid_assign_catalog_schema',
          message: `Trường ${key} trong danh mục phân tuyến không đúng cấu trúc mảng.`,
        };
      }
      hasAnyArray = true;
    }
  }
  if (!hasAnyArray) {
    return {
      ok: false,
      reason: 'invalid_assign_catalog_schema',
      message: 'Danh mục phân tuyến thiếu dữ liệu Partners / Blocks / Employees.',
    };
  }

  let hasMalformedRow = false;
  let hasDuplicateId = false;
  const partners = [];
  const seenPartners = new Set();
  for (const item of rawData.Partners || []) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      hasMalformedRow = true;
      continue;
    }
    const ownerType = ticketSafetyParseStrictInt(item.OwnerType);
    if (ownerType === null) {
      hasMalformedRow = true;
      continue;
    }
    if (ownerType !== 1) continue;
    const partnerId = maintReadAssignKey(item.Partner);
    const title = typeof item.InfdivName === 'string' ? item.InfdivName.trim() : '';
    if (!partnerId || !title) {
      hasMalformedRow = true;
      continue;
    }
    if (seenPartners.has(partnerId)) {
      hasDuplicateId = true;
      continue;
    }
    seenPartners.add(partnerId);
    partners.push({
      partnerId,
      title,
      code: maintReadAssignKey(item.Code),
      supporter: typeof item.Supporter === 'string' ? item.Supporter.trim() : '',
    });
  }
  partners.sort((a, b) => maintCompareVi(a.title, b.title));

  const blocks = [];
  const seenBlocks = new Set();
  for (const item of rawData.Blocks || []) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      hasMalformedRow = true;
      continue;
    }
    const id = maintReadAssignKey(item.Id);
    const partnerId = maintReadAssignKey(item.PartnerId);
    const title = typeof item.SubName === 'string' ? item.SubName.trim() : '';
    if (!id || !partnerId || !title) {
      hasMalformedRow = true;
      continue;
    }
    const blockKey = JSON.stringify([partnerId, id]);
    if (seenBlocks.has(blockKey)) {
      hasDuplicateId = true;
      continue;
    }
    seenBlocks.add(blockKey);
    blocks.push({ id, partnerId, title });
  }
  blocks.sort((a, b) => maintCompareVi(a.title, b.title));

  const employees = [];
  const seenEmployees = new Set();
  for (const item of rawData.Employees || []) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      hasMalformedRow = true;
      continue;
    }
    const codeEmployee = maintReadAssignKey(item.CodeEmployee);
    const insideAccount = typeof item.InsideAccount === 'string' ? item.InsideAccount.trim() : '';
    const partnerId = maintReadAssignKey(item.PartnerId);
    const blockId = maintReadAssignKey(item.BlockId);
    if (!codeEmployee || !insideAccount || !partnerId || !blockId) {
      hasMalformedRow = true;
      continue;
    }
    const empKey = JSON.stringify([partnerId, blockId, codeEmployee]);
    if (seenEmployees.has(empKey)) {
      hasDuplicateId = true;
      continue;
    }
    seenEmployees.add(empKey);
    employees.push({
      codeEmployee,
      insideAccount,
      partnerId,
      blockId,
    });
  }
  employees.sort((a, b) => maintCompareVi(a.insideAccount, b.insideAccount));

  let composerError = '';
  let composerReason = '';
  if (hasMalformedRow) {
    composerReason = 'invalid_assign_catalog_schema';
    composerError = 'Danh mục phân tuyến chứa bản ghi sai cấu trúc; tạm khóa soạn xem trước.';
  } else if (hasDuplicateId) {
    composerReason = 'ambiguous_assign_catalog';
    composerError = 'Danh mục phân tuyến bị trùng mã Đối tác/Block/Nhân sự; tạm khóa soạn xem trước.';
  }

  return {
    ok: true,
    data: {
      partners,
      blocks,
      employees,
      composerError,
      composerReason,
    },
  };
}

/**
 * Tải danh mục Phân tuyến phiếu bảo trì (chỉ đọc get-info-assign-cco với IsSO = false, khóa ghi live).
 */
export async function fetchMaintenanceDemarcationCatalog({
  locationId = 0,
  ticketLocationId = 0,
  contractLocationId = 0,
  supporter = '',
  comboConfig = [],
} = {}) {
  const cleanSupporter = typeof supporter === 'string' ? supporter.trim() : '';
  const tLoc = ticketSafetyParseStrictInt(ticketLocationId);
  const cLoc = ticketSafetyParseStrictInt(contractLocationId);
  const fLoc = ticketSafetyParseStrictInt(locationId);
  const effectiveLocationId =
    tLoc !== null && tLoc > 0
      ? tLoc
      : cLoc !== null && cLoc > 0
      ? cLoc
      : fLoc !== null && fLoc > 0
      ? fLoc
      : 0;
  const reasonCatalog = maintParseAssignManualCatalog(comboConfig);

  if (!cleanSupporter) {
    return {
      status: 'ok',
      mode: isUserscriptEnv() ? 'live' : 'demo',
      data: {
        canLoad: false,
        blockedReason: 'missing_partner',
        composerError:
          'Phiếu chưa có thông tin đối tác (Partner), vui lòng dùng chức năng "Chuyển đối tác" trước khi phân tuyến!',
        locationId: effectiveLocationId,
        supporter: '',
        partners: [],
        blocks: [],
        employees: [],
        reasonOptions: reasonCatalog.options,
        catalogReason: reasonCatalog.ok ? '' : reasonCatalog.reason,
      },
    };
  }

  if (effectiveLocationId <= 0) {
    return {
      status: 'error',
      reason: 'invalid_location_id',
      message: 'Thiếu mã khu vực (LocationId) hợp lệ để tải danh mục Phân tuyến bảo trì.',
    };
  }

  let normalized;
  let mode = 'live';
  if (!isUserscriptEnv()) {
    mode = 'demo';
    normalized = maintNormalizeAssignCcoData({
      Partners: [{ Partner: 10, InfdivName: 'TIN (Mẫu)', OwnerType: 1, Code: 10, Supporter: 'TIN' }],
      Blocks: [
        { Id: 101, PartnerId: 10, SubName: 'Block Demo 1' },
        { Id: 102, PartnerId: 10, SubName: 'Block Demo 2' },
      ],
      Employees: [
        { PartnerId: 10, BlockId: 101, CodeEmployee: 'KTV002', InsideAccount: 'demo.ktv' },
        { PartnerId: 10, BlockId: 101, CodeEmployee: 'KTV003', InsideAccount: 'demo.ktv3' },
        { PartnerId: 10, BlockId: 102, CodeEmployee: 'KTV004', InsideAccount: 'demo.ktv4' },
      ],
    });
  } else {
    const res = await maintRequestJson(
      MAINT_ENDPOINTS.getInfoAssignCco,
      { LocationId: effectiveLocationId, IsSO: false },
      { method: 'POST' }
    );
    const env = ticketSafetyEvaluateReadEnvelope(res, {
      requirePositiveFlag: false,
      requireData: true,
      fallbackMessage: 'Không tải được danh mục Phân tuyến bảo trì.',
    });
    if (!env.ok) {
      return {
        status: env.status,
        reason: env.reason,
        message: env.message,
        ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
      };
    }
    normalized = maintNormalizeAssignCcoData(env.data);
  }

  if (!normalized.ok) {
    return {
      status: 'error',
      reason: normalized.reason,
      message: normalized.message,
    };
  }

  let composerError = normalized.data.composerError || '';
  let composerReason = normalized.data.composerReason || '';
  if (!composerError && !reasonCatalog.ok) {
    composerError = reasonCatalog.message;
    composerReason = reasonCatalog.reason;
  }

  return {
    status: 'ok',
    mode,
    data: {
      canLoad: true,
      blockedReason: '',
      locationId: effectiveLocationId,
      supporter: cleanSupporter,
      partners: normalized.data.partners,
      blocks: normalized.data.blocks,
      employees: normalized.data.employees,
      reasonOptions: reasonCatalog.options,
      composerError,
      composerReason,
      catalogReason: reasonCatalog.ok ? '' : reasonCatalog.reason,
    },
  };
}

/**
 * Tạo bản xem trước cục bộ cho Phân tuyến bảo trì (chỉ kiểm tra và dựng JSON, tuyệt đối không gửi mạng).
 */
export function buildMaintenanceDemarcationPreview({
  contract = '',
  expectedContract = '',
  objId = 0,
  supId = 0,
  supporter = '',
  account = '',
  partnerId = '',
  blockId = '',
  employeeCode = '',
  causeId = '',
  note = '',
  catalogData = null,
  comboConfig = [],
} = {}) {
  const ctxCheck = ticketSafetyValidateWriteContext({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Xem trước phân tuyến bảo trì',
  });
  if (!ctxCheck.ok) {
    return { ...ctxCheck, mutationAttempted: false };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);

  const cleanSupporter = typeof supporter === 'string' ? supporter.trim() : '';
  if (!cleanSupporter) {
    return maintBuildPreviewFail(
      'missing_partner',
      'Phiếu chưa có thông tin đối tác (Partner), cần dùng "Chuyển đối tác" trước khi phân tuyến.'
    );
  }
  const cleanAccount = typeof account === 'string' ? account.trim() : '';
  if (!cleanAccount) {
    return maintBuildPreviewFail(
      'missing_account',
      'Thiếu tài khoản nhân viên (UserName) để dựng payload phân tuyến bảo trì.'
    );
  }

  if (!catalogData || typeof catalogData !== 'object' || Array.isArray(catalogData)) {
    return maintBuildPreviewFail('missing_assign_catalog', 'Chưa tải được danh mục Đối tác / Block / Nhân sự phân tuyến.');
  }
  if (catalogData.canLoad === false) {
    return maintBuildPreviewFail(
      catalogData.blockedReason || 'missing_partner',
      catalogData.composerError || 'Không đủ điều kiện tải danh mục phân tuyến bảo trì.'
    );
  }
  if (catalogData.composerError) {
    return maintBuildPreviewFail(
      catalogData.composerReason || 'invalid_assign_catalog_schema',
      catalogData.composerError
    );
  }
  const partners = Array.isArray(catalogData.partners) ? catalogData.partners : [];
  const blocks = Array.isArray(catalogData.blocks) ? catalogData.blocks : [];
  const employees = Array.isArray(catalogData.employees) ? catalogData.employees : [];

  const cleanPartnerId = maintReadAssignKey(partnerId);
  const cleanBlockId = maintReadAssignKey(blockId);
  const cleanEmployeeCode = maintReadAssignKey(employeeCode);

  const partnerMatches = cleanPartnerId
    ? partners.filter((p) => p && p.partnerId === cleanPartnerId)
    : [];
  const pickedPartner = partnerMatches.length === 1 ? partnerMatches[0] : null;
  const partnerTitle = pickedPartner && typeof pickedPartner.title === 'string' ? pickedPartner.title.trim() : '';
  const partnerOwnerOk =
    pickedPartner &&
    (pickedPartner.ownerType === undefined || ticketSafetyParseStrictInt(pickedPartner.ownerType) === 1);
  if (!pickedPartner || !partnerTitle || !partnerOwnerOk) {
    return maintBuildPreviewFail(
      'invalid_demarcation_partner',
      'Vui lòng chọn Đối tác hợp lệ trong danh mục phân tuyến.',
      'validation_error',
      'needs_info'
    );
  }

  const blockMatches = cleanBlockId
    ? blocks.filter((b) => b && b.partnerId === pickedPartner.partnerId && b.id === cleanBlockId)
    : [];
  const pickedBlock = blockMatches.length === 1 ? blockMatches[0] : null;
  const blockTitle = pickedBlock && typeof pickedBlock.title === 'string' ? pickedBlock.title.trim() : '';
  if (!pickedBlock || !blockTitle) {
    return maintBuildPreviewFail(
      'invalid_demarcation_block',
      'Vui lòng chọn Block thuộc đúng Đối tác đã chọn.',
      'validation_error',
      'needs_info'
    );
  }

  const empMatches = cleanEmployeeCode
    ? employees.filter(
        (e) =>
          e &&
          e.partnerId === pickedPartner.partnerId &&
          e.blockId === pickedBlock.id &&
          e.codeEmployee === cleanEmployeeCode
      )
    : [];
  const pickedEmployee = empMatches.length === 1 ? empMatches[0] : null;
  const empAccount =
    pickedEmployee && typeof pickedEmployee.insideAccount === 'string'
      ? pickedEmployee.insideAccount.trim()
      : '';
  if (!pickedEmployee || !empAccount) {
    return maintBuildPreviewFail(
      'invalid_demarcation_employee',
      'Vui lòng chọn Nhân sự thuộc đúng Đối tác và Block đã chọn.',
      'validation_error',
      'needs_info'
    );
  }

  const reasonCatalog = maintParseAssignManualCatalog(comboConfig);
  if (!reasonCatalog.ok) {
    return maintBuildPreviewFail(reasonCatalog.reason, reasonCatalog.message);
  }
  const pickedCauseId = ticketSafetyParseStrictInt(causeId);
  const pickedReason =
    pickedCauseId !== null
      ? reasonCatalog.options.find((o) => o.value === pickedCauseId) || null
      : null;
  if (!pickedReason) {
    return maintBuildPreviewFail(
      'invalid_demarcation_cause',
      'Vui lòng chọn Nguyên nhân phân công lại hợp lệ.',
      'validation_error',
      'needs_info'
    );
  }

  const noteCheck = maintValidatePlainPreviewText(note, {
    required: false,
    fieldLabel: 'Ghi chú phân tuyến',
    invalidReason: 'invalid_demarcation_note',
  });
  if (!noteCheck.ok) {
    return noteCheck.response;
  }

  return {
    status: 'ok',
    mode: 'preview',
    mutationAttempted: false,
    gateReason: MAINT_DEMARCATION_LOCK_REASON,
    contract: ctxCheck.normContract,
    objId: numObjId,
    supId: numSupId,
    partnerId: pickedPartner.partnerId,
    partnerName: partnerTitle,
    blockId: pickedBlock.id,
    blockName: blockTitle,
    employeeCode: pickedEmployee.codeEmployee,
    employeeAccount: empAccount,
    causeId: pickedReason.value,
    causeTitle: pickedReason.title,
    notePreview: noteCheck.value,
    message: 'Chỉ xem trước — chưa gửi FOX-ERP',
    payload: {
      RequestId: numSupId,
      TypeId: MAINT_HISTORY_RELEASE_TYPE_ID,
      EmployeeCode: pickedEmployee.codeEmployee,
      CauseId: pickedReason.value,
      CauseDes: pickedReason.title,
      LoginUser: cleanAccount,
      RequestFrom: 3,
    },
  };
}

/**
 * Gửi Phân tuyến bảo trì BT lên /api/assignments/update-assign-manual-gw-v2 (7 keys chuẩn, preflight + 1 lần + đọc lại).
 */
export async function reassignMaintenanceTicket(params = {}) {
  const preview = buildMaintenanceDemarcationPreview(params);
  if (preview.status !== 'ok') return preview;

  if (!isUserscriptEnv() || params.forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Phân tuyến bảo trì thành công! (Mô phỏng)',
      payload: preview.payload,
    };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId: params.objId,
    supId: params.supId,
    contract: params.contract || '',
    expectedContract: params.expectedContract || '',
    actionLabel: 'Phân tuyến bảo trì',
  });
  if (!preflight.ok) return preflight;

  const numObjId = preview.objId;
  const numSupId = preview.supId;
  const dispatchCheck = ticketSafetyRunBeforeDispatch(
    params.beforeDispatch,
    'Phân tuyến bảo trì',
    {
      action: 'reassign_demarcation',
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }
  );
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.updateAssignManualGwV2, preview.payload, {
    method: 'POST',
  });
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(
      res,
      'Phân tuyến bảo trì',
      preflight.normContract
    );
  }

  const rawJson = res.json && typeof res.json === 'object' ? res.json : {};
  const dataObj = rawJson.Data !== undefined ? rawJson.Data : rawJson.data;
  let ackMsg = ticketSafetySanitizeServerMessage(
    (dataObj && typeof dataObj === 'object' && (dataObj.ResultDes || dataObj.ResultDesc)) ||
      rawJson.Message ||
      rawJson.message
  );
  if (dataObj && typeof dataObj === 'object' && !Array.isArray(dataObj) && 'Result' in dataObj) {
    if (Number(dataObj.Result) !== 1) {
      return {
        status: 'error',
        outcome: 'failed',
        mutationAttempted: true,
        message: ackMsg || 'Phân tuyến bảo trì không thành công.',
      };
    }
  } else {
    const ack = ticketSafetyEvaluateWriteAck(
      rawJson,
      'Phân tuyến bảo trì',
      'Phân tuyến bảo trì không thành công.',
      { allowPositiveData: true, targetLabel: preflight.normContract }
    );
    if (ack.ack !== 'positive') return ack.result;
    ackMsg = ack.message || ackMsg;
  }

  const readRes = await maintReadAuthoritativeTarget({
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
    requireDetail: true,
  });
  if (!readRes.ok || !readRes.rawTicket || !readRes.ticket) {
    return ticketSafetyBuildUnknownResult(
      'Phân tuyến bảo trì',
      'readback_failed',
      'Máy chủ đã nhận lệnh phân tuyến bảo trì, nhưng không đọc lại được thông tin phiếu để xác minh. Không tự gửi lại.',
      preflight.normContract
    );
  }

  const wantCode = String(preview.employeeCode || '').trim().toUpperCase();
  const wantAcc = String(preview.employeeAccount || '').trim().toUpperCase();
  const matchesTargetEmp = (val) => {
    const clean = String(val ?? '').trim().toUpperCase();
    return Boolean(clean && ((wantCode && clean === wantCode) || (wantAcc && clean === wantAcc)));
  };
  const rt = readRes.rawTicket;
  const mainEmp = readRes.ticket.mainEmp || {};
  let empMatched =
    matchesTargetEmp(mainEmp.code) ||
    matchesTargetEmp(mainEmp.account) ||
    matchesTargetEmp(rt.assignmentcodeemp) ||
    matchesTargetEmp(rt.empaccount) ||
    matchesTargetEmp(rt.accountassign) ||
    matchesTargetEmp(rt.codeemployee) ||
    matchesTargetEmp(rt.mainemp) ||
    matchesTargetEmp(rt.empname);

  if (!empMatched) {
    const histRes = await fetchMaintenanceAssignHistory({
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
      userLogin: preview.payload.LoginUser,
      comboConfig: params.comboConfig || [],
    });
    if (histRes && histRes.status === 'ok' && Array.isArray(histRes.data) && histRes.data.length > 0) {
      empMatched = histRes.data.slice(0, 5).some((row) => {
        if (!row || typeof row !== 'object') return false;
        return (
          matchesTargetEmp(row.CodeEmployee || row.codeEmployee || row.EmployeeCode) ||
          matchesTargetEmp(row.EmpAccount || row.empAccount || row.InsideAccount || row.UserName || row.Account)
        );
      });
    }
  }

  if (!empMatched) {
    return ticketSafetyBuildUnknownResult(
      'Phân tuyến bảo trì',
      'readback_mismatch',
      'Máy chủ đã nhận lệnh phân tuyến bảo trì, nhưng nhân sự đọc lại trên phiếu/lịch sử chưa khớp KTV vừa chọn. Không tự gửi lại.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: readRes.ticket,
    message: ackMsg || 'Phân tuyến bảo trì thành công!',
  };
}

function maintParseStrictDateYmd(raw = '') {
  let clean = '';
  if (!raw) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    clean = `${y}-${m}-${d}`;
  } else if (typeof raw === 'string') {
    clean = raw.trim();
  } else {
    return null;
  }
  const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return {
    ymd: clean,
    dmyHyphen: `${m[3]}-${m[2]}-${m[1]}`,
    dmySlashZero: `${m[3]}/${m[2]}/${m[1]} 00:00:00`,
    dmyHyphenZero: `${m[3]}-${m[2]}-${m[1]} 00:00:00`,
  };
}

function maintParseAppointmentReasonCatalog(comboConfig = []) {
  const res = maintParseStrictComboCatalog(comboConfig, {
    parentName: MAINT_CATALOG_KEYS.REASON_TRANSFER_APPOINTMENT,
    reasonPrefix: 'appointment_reason_catalog',
    markUrgentDone: false,
  });
  return { ...res, missingCatalog: !res.ok && res.reason === 'missing_appointment_reason_catalog' };
}

function maintBuildAppointmentServicesMaintain({
  initAndErrors = [],
  comboConfig = [],
  catalogInit = null,
  ticket = null,
  contract = null,
} = {}) {
  const rows = Array.isArray(initAndErrors) ? initAndErrors : [];
  if (rows.length === 0) return [];
  const svcOpts = parseMaintenanceComboOptions(comboConfig, MAINT_CATALOG_KEYS.SERVICES);
  const initInfos =
    catalogInit && catalogInit.InitStatus && Array.isArray(catalogInit.InitStatus.Infos)
      ? catalogInit.InitStatus.Infos
      : [];
  const tRaw = (ticket && ticket.raw) || {};
  const tLoc = ticketSafetyParseStrictInt(ticket && ticket.locationId) || ticketSafetyParseStrictInt(tRaw.SpListLocationId) || 0;
  const cLoc = ticketSafetyParseStrictInt(contract && contract.locationId) || 0;
  const addrLocId = tLoc > 0 ? tLoc : cLoc > 0 ? cLoc : 0;
  const locationText = String((ticket && ticket.addressUse) || tRaw.SupportListSupportLocation || '').trim();
  const wardName = String((ticket && ticket.supportWard) || tRaw.SupportWard || '').trim();
  const districtName = String((ticket && ticket.supportDistrict) || tRaw.SupportDistrict || '').trim();

  return rows
    .filter((r) => r && typeof r === 'object' && !Array.isArray(r) && String(r.ServiceCode ?? '').trim())
    .map((r) => {
      const serviceCode = String(r.ServiceCode).trim();
      const rawInitCode = String(r.InitStatusCode ?? '').trim();
      const parsedInitCode = ticketSafetyParseStrictInt(r.InitStatusCode);
      const svcMatch = svcOpts.find((o) => String(o.code) === serviceCode);
      const initMatch = initInfos.find((inf) => inf && String(inf.Code ?? '') === rawInitCode);
      return {
        ServiceCode: serviceCode,
        ServiceName: svcMatch ? svcMatch.title : '',
        InitStatusCode: parsedInitCode !== null ? parsedInitCode : 0,
        InitStatusDesc: String(r.InitStatusDesc || (initMatch && initMatch.Desc) || '').trim(),
        Address: {
          LocationId: addrLocId,
          Location: locationText,
          WardId: 0,
          WardName: wardName,
          DistrictId: 0,
          DistrictName: districtName,
        },
      };
    });
}

function maintNormalizeAppointmentSubTeam(rawData) {
  if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
    return {
      ok: false,
      reason: 'invalid_subteam_schema',
      message: 'Dữ liệu đội phụ trách tối ưu (Subteam) không đúng cấu trúc đối tượng.',
    };
  }
  const blockId = ticketSafetyParseStrictInt(rawData.BlockID ?? 0);
  const partner = ticketSafetyParseStrictInt(rawData.Partner ?? 0);
  const deptId = ticketSafetyParseStrictInt(rawData.DeptID ?? 0);
  const ownerType = ticketSafetyParseStrictInt(rawData.OwnerType ?? 0);
  const locationIdBlock = ticketSafetyParseStrictInt(rawData.LocationIDBlock ?? 0);
  const plotsId = ticketSafetyParseStrictInt(rawData.PlotsId ?? 0);
  if (
    blockId === null ||
    partner === null ||
    deptId === null ||
    ownerType === null ||
    locationIdBlock === null ||
    plotsId === null
  ) {
    return {
      ok: false,
      reason: 'invalid_subteam_schema',
      message: 'Dữ liệu Subteam trả về có mã số BlockID / Partner / DeptID không hợp lệ.',
    };
  }
  return {
    ok: true,
    data: {
      blockId,
      blockName: typeof rawData.BlockName === 'string' ? rawData.BlockName.trim() : '',
      deptId,
      infDivname: typeof rawData.InfDivname === 'string' ? rawData.InfDivname.trim() : '',
      locationIdBlock,
      ownerType,
      partner,
      plotsId,
      plotsName: typeof rawData.PlotsName === 'string' ? rawData.PlotsName.trim() : '',
      plotsFullName: typeof rawData.PlotsFullName === 'string' ? rawData.PlotsFullName.trim() : '',
      subid: typeof rawData.Subid === 'string' ? rawData.Subid.trim() : '',
      supporter: typeof rawData.Supporter === 'string' ? rawData.Supporter.trim() : '',
    },
  };
}

function maintNormalizeAppointmentSlotList(rawData) {
  if (!Array.isArray(rawData)) {
    return {
      ok: false,
      reason: 'invalid_appointment_slots_schema',
      message: 'Dữ liệu danh sách múi hẹn bảo trì không đúng cấu trúc mảng.',
    };
  }
  let hasMalformedRow = false;
  let hasDuplicateTimezone = false;
  const slots = [];
  const seenTimezones = new Set();

  for (const item of rawData) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      hasMalformedRow = true;
      continue;
    }
    const timezone = typeof item.Timezone === 'string' ? item.Timezone.trim() : '';
    const abilityDesc = ticketSafetyParseStrictInt(item.AbilityDesc);
    const timeCount =
      item.TimeCount === undefined || item.TimeCount === null
        ? 0
        : ticketSafetyParseStrictInt(item.TimeCount);
    const timezoneAbility =
      item.TimezoneAbility === undefined || item.TimezoneAbility === null
        ? 0
        : ticketSafetyParseStrictInt(item.TimezoneAbility);
    const blueDescCoreAI =
      item.BlueDescCoreAI === undefined || item.BlueDescCoreAI === null
        ? 0
        : Number(item.BlueDescCoreAI);
    const colorCodeValid =
      item.ColorCode === undefined || item.ColorCode === null || typeof item.ColorCode === 'string';
    const reasonValid =
      item.Reason === undefined || item.Reason === null || typeof item.Reason === 'string';
    if (
      !timezone ||
      abilityDesc === null ||
      ![-1, 0, 1].includes(abilityDesc) ||
      timeCount === null ||
      timezoneAbility === null ||
      !Number.isFinite(blueDescCoreAI) ||
      !colorCodeValid ||
      !reasonValid
    ) {
      hasMalformedRow = true;
      continue;
    }
    if (seenTimezones.has(timezone)) {
      hasDuplicateTimezone = true;
      continue;
    }
    seenTimezones.add(timezone);
    slots.push({
      timezone,
      abilityDesc,
      timeCount,
      timezoneAbility,
      colorCode: typeof item.ColorCode === 'string' ? item.ColorCode.trim() : '',
      reason: typeof item.Reason === 'string' ? item.Reason.trim() : '',
      blueDescCoreAI,
      isShow: item.IsShow !== false,
    });
  }

  let composerError = '';
  let composerReason = '';
  if (hasMalformedRow) {
    composerReason = 'invalid_appointment_slots_schema';
    composerError = 'Danh sách múi hẹn chứa bản ghi sai cấu trúc; tạm khóa chọn xem trước.';
  } else if (hasDuplicateTimezone) {
    composerReason = 'ambiguous_appointment_slots';
    composerError = 'Danh sách múi hẹn bị trùng khung giờ; tạm khóa chọn xem trước.';
  }

  return {
    ok: true,
    slots,
    composerError,
    composerReason,
  };
}

function maintBuildAppointmentBasePayload({
  contract = null,
  ticket = null,
  subTeam = null,
  initAndErrors = [],
  catalogInit = null,
  comboConfig = [],
  permissions = null,
  userLogin = '',
} = {}) {
  const tRaw = (ticket && ticket.raw) || {};
  const ticketLoc =
    ticketSafetyParseStrictInt((ticket && ticket.locationId) || tRaw.SpListLocationId) || 0;
  const contractLoc = ticketSafetyParseStrictInt(contract && contract.locationId) || 0;
  const effectiveLocationId = ticketLoc > 0 ? ticketLoc : contractLoc > 0 ? contractLoc : 0;
  const isTinPnc = Boolean(permissions && permissions.IsTINPNC);
  const servicesMaintain = maintBuildAppointmentServicesMaintain({
    initAndErrors,
    comboConfig,
    catalogInit,
    ticket,
    contract,
  });
  return {
    objId: ticketSafetyParseStrictInt((ticket && ticket.objId) || (contract && contract.objId)) || 0,
    request_Id: ticketSafetyParseStrictInt(ticket && ticket.supId) || 0,
    typeId: MAINT_HISTORY_RELEASE_TYPE_ID,
    logonUser: String(userLogin || '').trim(),
    requestFrom: MAINT_LOOKUP_REQUEST_FROM,
    initStatus: ticketSafetyParseStrictInt((ticket && ticket.initStatus) ?? tRaw.InitStatus) || 0,
    slist_deptId:
      ticketSafetyParseStrictInt(
        (subTeam && subTeam.deptId) ?? (ticket && ticket.deptId) ?? tRaw.DeptId
      ) || 0,
    slist_requestFrom:
      ticketSafetyParseStrictInt((ticket && ticket.clSource) ?? tRaw.CLSource) || 0,
    slist_support_ward: String((ticket && ticket.supportWard) || tRaw.SupportWard || '').trim(),
    slist_support_district: String(
      (ticket && ticket.supportDistrict) || tRaw.SupportDistrict || ''
    ).trim(),
    slist_locationId: effectiveLocationId,
    obj_contract: normalizeContractId((contract && contract.contract) || ''),
    obj_localType: ticketSafetyParseStrictInt(contract && contract.localtype) || 0,
    objdsl_grouppoints: String((contract && contract.grouppoints) || '').trim(),
    objdsl_district_Name: String((contract && contract.locationdistrict) || '').trim(),
    objdsl_ward_name: String((contract && contract.locationward) || '').trim(),
    cusvip_typeVip: ticketSafetyParseStrictInt(contract && contract.typeVip) || 0,
    blockIdIn: ticketSafetyParseStrictInt(subTeam && subTeam.blockId) || 0,
    acountTinpncIn: isTinPnc ? 0 : 1,
    Services_Maintain: servicesMaintain,
  };
}

/**
 * Tải danh sách múi xanh 4 ngày (cho múi đỏ AbilityDesc = 0) từ get-time-zone-abillity-4days-list-gwAsync.
 */
export async function fetchMaintenanceAppointment4DaysSlots({
  contract = null,
  ticket = null,
  subTeam = null,
  initAndErrors = [],
  catalogInit = null,
  comboConfig = [],
  permissions = null,
  userLogin = '',
  appointmentDate = '',
  forceDemo = false,
} = {}) {
  const parsedDate = maintParseStrictDateYmd(appointmentDate);
  if (!parsedDate) {
    return {
      status: 'error',
      reason: 'invalid_appointment_date',
      message: 'Ngày hẹn không đúng định dạng YYYY-MM-DD hợp lệ.',
    };
  }
  const cleanUser = typeof userLogin === 'string' ? userLogin.trim() : '';
  if (!cleanUser) {
    return {
      status: 'error',
      reason: 'missing_user_login',
      message: 'Thiếu tài khoản nhân viên (UserName) để tải múi xanh 4 ngày.',
    };
  }

  if (!isUserscriptEnv() || forceDemo) {
    const base = new Date(`${parsedDate.ymd}T00:00:00Z`);
    const fmt = (offset) => {
      const d = new Date(base.getTime() + offset * 86400000);
      const dd = String(d.getUTCDate()).padStart(2, '0');
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      const yy = d.getUTCFullYear();
      return `${dd}-${mm}-${yy}`;
    };
    const d1 = fmt(1);
    const d2 = fmt(2);
    return {
      status: 'ok',
      mode: 'demo',
      data: [
        {
          timezone: '08:00 - 10:00',
          date: d1,
          dateForBinding: d1,
          abilityDesc: 1,
          blueDescCoreAI: 1,
        },
        {
          timezone: '15:30 - 17:30',
          date: d2,
          dateForBinding: d2,
          abilityDesc: 1,
          blueDescCoreAI: 1,
        },
      ],
    };
  }

  const basePayload = maintBuildAppointmentBasePayload({
    contract,
    ticket,
    subTeam,
    initAndErrors,
    catalogInit,
    comboConfig,
    permissions,
    userLogin: cleanUser,
  });
  const res = await maintRequestJson(
    MAINT_ENDPOINTS.getTimeZoneAbillity4DaysListGwAsync,
    {
      ...basePayload,
      appointmentDate: parsedDate.dmyHyphen,
      apiType: 0,
    },
    { method: 'POST' }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requireData: true,
    fallbackMessage: 'Không tải được danh sách múi xanh 4 ngày cho múi đỏ.',
  });
  if (!env.ok) {
    return {
      status: env.status,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  const rows = Array.isArray(env.data) ? env.data : [];
  const normalized = rows
    .filter(
      (r) =>
        r &&
        typeof r === 'object' &&
        typeof r.Timezone === 'string' &&
        r.Timezone.trim() &&
        ticketSafetyParseStrictInt(r.AbilityDesc) === 1
    )
    .map((r) => {
      const dateText = String(r.Date || r.AppointmentDate || '').trim();
      const bindingText = String(r.DateForBinding || r.AppointmentDateForBinding || dateText).trim();
      return {
        timezone: r.Timezone.trim(),
        date: dateText,
        dateForBinding: bindingText,
        abilityDesc: 1,
        blueDescCoreAI: Number(r.BlueDescCoreAI ?? 0) || 0,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.timezone.localeCompare(b.timezone));

  return {
    status: 'ok',
    mode: 'live',
    data: normalized,
  };
}

/**
 * Tải thông tin Subteam và bảng múi hẹn 1 ngày bảo trì (chỉ đọc).
 */
export async function fetchMaintenanceAppointmentSlots({
  contract = null,
  ticket = null,
  initAndErrors = [],
  catalogInit = null,
  comboConfig = [],
  permissions = null,
  userLogin = '',
  appointmentDate = '',
  forceDemo = false,
} = {}) {
  const parsedDate = maintParseStrictDateYmd(appointmentDate);
  if (!parsedDate) {
    return {
      status: 'error',
      reason: 'invalid_appointment_date',
      message: 'Ngày hẹn không đúng định dạng YYYY-MM-DD hợp lệ.',
    };
  }

  const reasonCatalog = maintParseAppointmentReasonCatalog(comboConfig);
  const cleanUser = typeof userLogin === 'string' ? userLogin.trim() : '';
  if (!cleanUser) {
    return {
      status: 'error',
      reason: 'missing_user_login',
      message: 'Thiếu tài khoản nhân viên (UserName) để tải thông tin Tích hẹn bảo trì.',
    };
  }

  const cleanContract = normalizeContractId((contract && contract.contract) || '');
  const objId = ticketSafetyParseStrictInt(contract && contract.objId);
  const supId = ticketSafetyParseStrictInt(ticket && ticket.supId);
  const ticketObjId = ticketSafetyParseStrictInt(ticket && ticket.objId);
  if (
    !cleanContract ||
    !ticketSafetyIsPositiveSafeInt(objId) ||
    !ticketSafetyIsPositiveSafeInt(supId) ||
    (ticketObjId !== null && ticketObjId !== objId)
  ) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu Hợp đồng / ObjId / SupId khớp nhau để tải Tích hẹn bảo trì.',
    };
  }

  const tRaw = (ticket && ticket.raw) || {};
  const ticketLoc = ticketSafetyParseStrictInt((ticket && ticket.locationId) || tRaw.SpListLocationId) || 0;
  const contractLoc = ticketSafetyParseStrictInt(contract && contract.locationId) || 0;
  const effectiveLocationId = ticketLoc > 0 ? ticketLoc : contractLoc > 0 ? contractLoc : 0;
  if (effectiveLocationId <= 0) {
    return {
      status: 'error',
      reason: 'invalid_location_id',
      message: 'Thiếu mã khu vực (LocationId) hợp lệ để tải Tích hẹn bảo trì.',
    };
  }

  let subTeamNorm;
  let slotsNorm;
  let mode = 'live';
  if (!isUserscriptEnv() || forceDemo) {
    mode = 'demo';
    subTeamNorm = maintNormalizeAppointmentSubTeam({
      BlockID: 101,
      BlockName: 'Block Demo 1',
      DeptID: Number((ticket && ticket.deptId) ?? 10),
      InfDivname: 'TIN (Mẫu)',
      LocationIDBlock: effectiveLocationId,
      OwnerType: 1,
      Partner: Number((ticket && ticket.partnerId) ?? 10),
      PlotsId: 501,
      PlotsName: 'Tổ Demo 1',
      PlotsFullName: 'Tổ Demo 1 - Vùng Demo',
      Subid: 'SUB_DEMO',
      Supporter: String((ticket && ticket.supporter) || 'TIN (Mẫu)').trim(),
    });
    slotsNorm = maintNormalizeAppointmentSlotList([
      {
        Timezone: '08:00 - 10:00',
        TimeCount: 1,
        TimezoneAbility: 3,
        AbilityDesc: 1,
        ColorCode: '#16a34a',
        Reason: '',
        BlueDescCoreAI: 1,
        IsShow: true,
      },
      {
        Timezone: '13:30 - 15:30',
        TimeCount: 4,
        TimezoneAbility: 4,
        AbilityDesc: 0,
        ColorCode: '#dc2626',
        Reason: 'Vượt năng lực (múi đỏ)',
        BlueDescCoreAI: 0,
        IsShow: true,
      },
      {
        Timezone: '21:30 - 23:30',
        TimeCount: 0,
        TimezoneAbility: 0,
        AbilityDesc: -1,
        ColorCode: '#9ca3af',
        Reason: 'Khóa khung giờ',
        BlueDescCoreAI: 0,
        IsShow: true,
      },
    ]);
  } else {
    const subTeamServices = maintBuildAppointmentServicesMaintain({
      initAndErrors,
      comboConfig,
      catalogInit,
      ticket,
      contract,
    }).map((svc) => ({
      ServiceCode: svc.ServiceCode,
      InitStatusCode: svc.InitStatusCode,
      ServiceName: svc.ServiceName,
      Address: {
        LocationId: svc.Address.LocationId,
        DistrictName: svc.Address.DistrictName,
        DistrictId: 0,
        WardName: svc.Address.WardName,
        WardId: 0,
        Location: svc.Address.Location,
      },
    }));
    const subTeamBody = {
      ObjID: objId,
      SupID: supId,
      objdsl_Grouppoints: String((contract && contract.grouppoints) || '').trim(),
      objdsl_POP: String((ticket && ticket.popCode) || tRaw.PopCode || '').trim(),
      Obj_LocationID: contractLoc,
      Obj_LocaltypeID: ticketSafetyParseStrictInt(contract && contract.localtype) || 0,
      Objdsl_District_Name: String((contract && contract.locationdistrict) || '').trim(),
      Objdsl_Ward_Name: String((contract && contract.locationward) || '').trim(),
      Slist_InDType: 0,
      Init_Status: ticketSafetyParseStrictInt((ticket && ticket.initStatus) ?? tRaw.InitStatus) || 0,
      Isso: 0,
      LoginUser: 'MaintenanceWeb',
      RequestFrom: MAINT_LOOKUP_REQUEST_FROM,
      CusvipTypevip: ticketSafetyParseStrictInt(contract && contract.typeVip) || 0,
      SList_LocationID: ticketLoc,
      SList_DeptID: ticketSafetyParseStrictInt((ticket && ticket.deptId) ?? tRaw.DeptId) || 0,
      SList_District_Name: String((ticket && ticket.supportDistrict) || tRaw.SupportDistrict || '').trim(),
      SList_Ward_Name: String((ticket && ticket.supportWard) || tRaw.SupportWard || '').trim(),
      Services_Maintain: subTeamServices,
      Objdsl_DistrictID: 0,
      Objdsl_WardID: 0,
      SList_WardID: 0,
      SList_DistrictID: 0,
    };
    const subTeamRes = await maintRequestJson(
      MAINT_ENDPOINTS.optimalAssignGetSubTeamIdMain,
      subTeamBody,
      { method: 'POST' }
    );
    const subTeamEnv = ticketSafetyEvaluateReadEnvelope(subTeamRes, {
      requireData: true,
      fallbackMessage: 'Không tải được đội phụ trách tối ưu (Subteam).',
    });
    if (!subTeamEnv.ok) {
      return {
        status: subTeamEnv.status,
        reason: subTeamEnv.reason,
        message: subTeamEnv.message,
        ...(subTeamEnv.loginUrl ? { loginUrl: subTeamEnv.loginUrl } : {}),
      };
    }
    subTeamNorm = maintNormalizeAppointmentSubTeam(subTeamEnv.data);
    if (!subTeamNorm.ok) {
      return {
        status: 'error',
        reason: subTeamNorm.reason,
        message: subTeamNorm.message,
      };
    }
    const basePayload = maintBuildAppointmentBasePayload({
      contract,
      ticket,
      subTeam: subTeamNorm.data,
      initAndErrors,
      catalogInit,
      comboConfig,
      permissions,
      userLogin: cleanUser,
    });
    const slotsRes = await maintRequestJson(
      MAINT_ENDPOINTS.getTimeZoneAbillityListGwAsync,
      {
        ...basePayload,
        appointmentDate: parsedDate.dmyHyphen,
        service: 0,
        apitype: 1,
      },
      { method: 'POST' }
    );
    const slotsEnv = ticketSafetyEvaluateReadEnvelope(slotsRes, {
      requireData: true,
      fallbackMessage: 'Không tải được danh sách múi hẹn bảo trì theo ngày.',
    });
    if (!slotsEnv.ok) {
      return {
        status: slotsEnv.status,
        reason: slotsEnv.reason,
        message: slotsEnv.message,
        ...(slotsEnv.loginUrl ? { loginUrl: slotsEnv.loginUrl } : {}),
      };
    }
    slotsNorm = maintNormalizeAppointmentSlotList(slotsEnv.data);
  }

  if (!subTeamNorm.ok) {
    return {
      status: 'error',
      reason: subTeamNorm.reason,
      message: subTeamNorm.message,
    };
  }
  if (!slotsNorm.ok) {
    return {
      status: 'error',
      reason: slotsNorm.reason,
      message: slotsNorm.message,
    };
  }

  let composerError = slotsNorm.composerError || '';
  let composerReason = slotsNorm.composerReason || '';
  if (!composerError && !reasonCatalog.ok) {
    composerError = reasonCatalog.message;
    composerReason = reasonCatalog.reason;
  }

  return {
    status: 'ok',
    mode,
    data: {
      mode,
      appointmentDate: parsedDate.ymd,
      appointmentDateDisplay: parsedDate.dmyHyphen,
      subTeam: subTeamNorm.data,
      slots: slotsNorm.slots,
      reasonOptions: reasonCatalog.options,
      reasonCatalogMissing: Boolean(reasonCatalog.missingCatalog),
      composerError,
      composerReason,
    },
  };
}

/**
 * Tạo bản xem trước cục bộ cho Tích hẹn bảo trì (chỉ với múi khả dụng AbilityDesc = 1, khóa múi đỏ/khóa và khóa gửi thật).
 */
export function buildMaintenanceAppointmentPreview({
  contract = '',
  expectedContract = '',
  objId = 0,
  supId = 0,
  account = '',
  ticket = null,
  contractObj = null,
  permissions = null,
  initAndErrors = [],
  catalogInit = null,
  comboConfig = [],
  appointmentData = null,
  appointmentDate = '',
  timezone = '',
  blue2Slot = null,
  causeId = '',
} = {}) {
  const ctxCheck = ticketSafetyValidateWriteContext({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Xem trước tích hẹn bảo trì',
  });
  if (!ctxCheck.ok) {
    return { ...ctxCheck, mutationAttempted: false };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const cleanAccount = typeof account === 'string' ? account.trim() : '';
  if (!cleanAccount) {
    return maintBuildPreviewFail(
      'missing_account',
      'Thiếu tài khoản nhân viên (UserName) để dựng xem trước Tích hẹn bảo trì.'
    );
  }
  if (!ticket || ticket.statusBucket !== 'backlog') {
    return maintBuildPreviewFail(
      'not_backlog_ticket',
      'Chỉ hỗ trợ xem trước Tích hẹn cho phiếu đang tồn (Backlog).'
    );
  }

  const parsedDate = maintParseStrictDateYmd(appointmentDate);
  if (!parsedDate) {
    return maintBuildPreviewFail(
      'invalid_appointment_date',
      'Ngày hẹn không đúng định dạng YYYY-MM-DD hợp lệ.',
      'validation_error',
      'needs_info'
    );
  }
  if (!appointmentData || typeof appointmentData !== 'object' || Array.isArray(appointmentData)) {
    return maintBuildPreviewFail('missing_appointment_data', 'Chưa tải được dữ liệu múi hẹn bảo trì.');
  }
  if (appointmentData.mode !== 'demo' && appointmentData.mode !== 'live') {
    return maintBuildPreviewFail('unverified_appointment_read_context', 'Dữ liệu múi hẹn không hợp lệ.');
  }
  if (appointmentData.composerError) {
    return maintBuildPreviewFail(
      appointmentData.composerReason || 'invalid_appointment_slots_schema',
      appointmentData.composerError
    );
  }
  if (appointmentData.appointmentDate !== parsedDate.ymd) {
    return maintBuildPreviewFail(
      'stale_appointment_date',
      'Ngày hẹn đang chọn không khớp với danh sách múi hẹn vừa tải.'
    );
  }
  if (!appointmentData.subTeam || typeof appointmentData.subTeam !== 'object') {
    return maintBuildPreviewFail('invalid_subteam_schema', 'Thiếu thông tin đội phụ trách tối ưu (Subteam).');
  }

  const cleanTimezone = typeof timezone === 'string' ? timezone.trim() : '';
  if (!cleanTimezone) {
    return maintBuildPreviewFail(
      'missing_appointment_slot',
      'Vui lòng chọn một múi hẹn khả dụng.',
      'validation_error',
      'needs_info'
    );
  }
  const slots = Array.isArray(appointmentData.slots) ? appointmentData.slots : [];
  const matches = slots.filter((s) => s && s.timezone === cleanTimezone);
  if (matches.length === 0) {
    return maintBuildPreviewFail(
      'missing_appointment_slot',
      'Múi hẹn đã chọn không nằm trong danh sách vừa tải.',
      'validation_error',
      'needs_info'
    );
  }
  if (matches.length > 1) {
    return maintBuildPreviewFail('ambiguous_appointment_slots', 'Phát hiện nhiều múi hẹn trùng khung giờ.');
  }
  const pickedSlot = matches[0];
  let resolvedBlue2 = null;
  if (pickedSlot.abilityDesc === 0) {
    const b2Tz =
      blue2Slot && typeof blue2Slot.timezone === 'string' ? blue2Slot.timezone.trim() : '';
    const b2Date = blue2Slot && typeof blue2Slot.date === 'string' ? blue2Slot.date.trim() : '';
    const b2Ability = blue2Slot ? ticketSafetyParseStrictInt(blue2Slot.abilityDesc) : null;
    if (!blue2Slot || b2Ability !== 1 || !b2Tz || !b2Date) {
      return maintBuildPreviewFail(
        'missing_red_slot_blue2',
        'Múi đỏ (AbilityDesc = 0) yêu cầu chọn thêm 1 múi xanh 4 ngày (Blue2) khả dụng song song.',
        'validation_error',
        'needs_info'
      );
    }
    resolvedBlue2 = {
      timezone: b2Tz,
      date: b2Date,
      dateForBinding: String(blue2Slot.dateForBinding || b2Date).trim(),
      blueDescCoreAI: Number(blue2Slot.blueDescCoreAI ?? 0) || 0,
    };
  } else if (pickedSlot.abilityDesc !== 1) {
    return maintBuildPreviewFail(
      'invalid_appointment_slot',
      'Múi hẹn đã chọn đang bị khóa hoặc không khả dụng.'
    );
  }

  const reasonCatalog = maintParseAppointmentReasonCatalog(comboConfig);
  if (!reasonCatalog.ok) {
    return maintBuildPreviewFail(reasonCatalog.reason, reasonCatalog.message);
  }
  const cleanCauseRaw = causeId === undefined || causeId === null ? '' : String(causeId).trim();
  let causeValue = 0;
  let causeTitle = 'Không chọn';
  if (cleanCauseRaw && cleanCauseRaw !== '0') {
    const parsedCause = ticketSafetyParseStrictInt(cleanCauseRaw);
    const pickedReason =
      parsedCause !== null
        ? reasonCatalog.options.find((o) => o.value === parsedCause) || null
        : null;
    if (!pickedReason) {
      return maintBuildPreviewFail(
        'invalid_appointment_cause',
        'Vui lòng chọn Lý do chuyển hẹn hợp lệ.',
        'validation_error',
        'needs_info'
      );
    }
    causeValue = pickedReason.value;
    causeTitle = pickedReason.title;
  }

  if (!permissions || typeof permissions.IsTINPNC !== 'boolean') {
    return maintBuildPreviewFail('missing_appointment_permission', 'Chưa xác minh quyền IsTINPNC để xem trước Tích hẹn.');
  }
  const tRaw = ticket.raw || {};
  const subTeam = appointmentData.subTeam;
  const isTinPnc = Boolean(permissions && permissions.IsTINPNC);
  const servicesMaintain = maintBuildAppointmentServicesMaintain({
    initAndErrors,
    comboConfig,
    catalogInit,
    ticket,
    contract: contractObj,
  });

  return {
    status: 'ok',
    mode: 'preview',
    mutationAttempted: false,
    gateReason: MAINT_APPOINTMENT_LOCK_REASON,
    contract: ctxCheck.normContract,
    objId: numObjId,
    supId: numSupId,
    appointmentDate: parsedDate.ymd,
    appointmentDateDisplay: parsedDate.dmyHyphen,
    timezone: pickedSlot.timezone,
    abilityDesc: pickedSlot.abilityDesc,
    timeCount: pickedSlot.timeCount,
    timezoneAbility: pickedSlot.timezoneAbility,
    causeValue,
    causeTitle,
    subTeamPartner: subTeam.infDivname || subTeam.supporter || String(subTeam.partner || ''),
    subTeamBlockName: subTeam.blockName || '',
    message:
      appointmentData.mode === 'demo'
        ? 'Dữ liệu mẫu — kiểm tra trước khi gửi Tích hẹn'
        : 'Sẵn sàng gửi Tích hẹn lên FOX-ERP (xác nhận 2 bước)',
    payload: {
      SupID: numSupId,
      ObjID: numObjId,
      InitStatus: Number(ticket.initStatus ?? tRaw.InitStatus ?? 0),
      Impact: Number(ticket.urgentNew ?? tRaw.SupportListUrgentNew ?? 0) === 2 ? 4 : 0,
      BlockID: subTeam.blockId || 0,
      PartnerID: subTeam.partner || 0,
      DeptID: Number(ticket.deptId ?? subTeam.deptId ?? 0),
      Supporter: String(ticket.supporter || tRaw.Partner || subTeam.supporter || ''),
      SubID: 300,
      Department: isTinPnc ? 3 : 1,
      LogonUser: cleanAccount,
      Requestfrom: MAINT_LOOKUP_REQUEST_FROM,
      IsChange: 1,
      AppointmentConfirm: 0,
      RequestNotification: 0,
      PhoneNotification: '',
      AbilityDesc: pickedSlot.abilityDesc,
      AppointmentDate: parsedDate.dmyHyphenZero,
      TimeZone: pickedSlot.timezone,
      BlueDescCoreAI: pickedSlot.blueDescCoreAI,
      Capacity_Factor: 0,
      Capacity_Factor2: 0,
      BlueDescCoreAIBlue2: resolvedBlue2 ? resolvedBlue2.blueDescCoreAI : 0,
      IsBlue: pickedSlot.abilityDesc === 1 ? -1 : resolvedBlue2 ? 1 : 0,
      TimezoneBlue2: resolvedBlue2 ? resolvedBlue2.timezone : '',
      AppointmentDateBlue2: resolvedBlue2 ? resolvedBlue2.date : '',
      AppointmentDateBlueForBinding: resolvedBlue2 ? resolvedBlue2.dateForBinding : '',
      Cause: causeValue,
      Services_Maintain: servicesMaintain,
    },
  };
}

/**
 * Gửi Tích hẹn bảo trì BT lên /api/origins/update-appointment-gw (preflight + 1 lần + đọc lại đối chiếu).
 */
export async function updateMaintenanceAppointment(params = {}) {
  const preview = buildMaintenanceAppointmentPreview(params);
  if (preview.status !== 'ok') return preview;

  if (!isUserscriptEnv() || params.forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Tích hẹn bảo trì thành công! (Mô phỏng)',
      payload: preview.payload,
    };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId: params.objId,
    supId: params.supId,
    contract: params.contract || '',
    expectedContract: params.expectedContract || '',
    actionLabel: 'Tích hẹn bảo trì',
  });
  if (!preflight.ok) return preflight;

  const numObjId = preview.objId;
  const numSupId = preview.supId;
  const dispatchCheck = ticketSafetyRunBeforeDispatch(
    params.beforeDispatch,
    'Tích hẹn bảo trì',
    {
      action: 'update_appointment',
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }
  );
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(MAINT_ENDPOINTS.updateAppointmentGw, preview.payload, {
    method: 'POST',
  });
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(res, 'Tích hẹn bảo trì', preflight.normContract);
  }

  const rawJson = res.json && typeof res.json === 'object' ? res.json : {};
  const dataObj = rawJson.Data !== undefined ? rawJson.Data : rawJson.data;
  let ackMsg = ticketSafetySanitizeServerMessage(
    (dataObj && typeof dataObj === 'object' && dataObj.Message) ||
      rawJson.Message ||
      rawJson.message
  );
  if (
    dataObj &&
    typeof dataObj === 'object' &&
    !Array.isArray(dataObj) &&
    'Appointment_Result' in dataObj
  ) {
    if (Number(dataObj.Appointment_Result) <= 0) {
      return {
        status: 'error',
        outcome: 'failed',
        mutationAttempted: true,
        message: ackMsg || 'Tích hẹn bảo trì không thành công.',
      };
    }
  } else {
    const ack = ticketSafetyEvaluateWriteAck(
      rawJson,
      'Tích hẹn bảo trì',
      'Tích hẹn bảo trì không thành công.',
      { allowPositiveData: true, targetLabel: preflight.normContract }
    );
    if (ack.ack !== 'positive') return ack.result;
    ackMsg = ack.message || ackMsg;
  }

  const [targetRead, histRes] = await Promise.all([
    maintReadAuthoritativeTarget({
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }),
    fetchMaintenanceAppointmentHistory({
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
      userLogin: preview.payload.LogonUser,
    }),
  ]);
  if (!targetRead.ok || !targetRead.rawTicket || !targetRead.ticket) {
    return ticketSafetyBuildUnknownResult(
      'Tích hẹn bảo trì',
      'readback_failed',
      'Máy chủ đã nhận lệnh tích hẹn bảo trì, nhưng không đọc lại được thông tin phiếu để xác minh. Không tự gửi lại.',
      preflight.normContract
    );
  }
  const wantTz = String(preview.timezone || '').trim();
  const rt = targetRead.rawTicket;
  const ticketTzMatch =
    String(rt.timezoneblue || '').trim() === wantTz ||
    String(rt.timezonered || '').trim() === wantTz ||
    String(targetRead.ticket.appointmentTimeZone || '').includes(wantTz);
  const histMatch =
    histRes &&
    histRes.status === 'ok' &&
    Array.isArray(histRes.data) &&
    histRes.data.slice(0, 5).some((row) => {
      if (!row || typeof row !== 'object') return false;
      return String(row.TimeZone || row.Timezone || row.timezone || '').trim() === wantTz;
    });
  if (!ticketTzMatch && !histMatch) {
    return ticketSafetyBuildUnknownResult(
      'Tích hẹn bảo trì',
      'readback_mismatch',
      'Máy chủ đã nhận lệnh tích hẹn bảo trì, nhưng múi hẹn đọc lại trên phiếu/lịch sử chưa khớp khung giờ vừa chọn. Không tự gửi lại.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: targetRead.ticket,
    message: ackMsg || 'Tích hẹn bảo trì thành công!',
  };
}

function maintNormalizePriorityRows(rawData, targetDeptId) {
  if (!Array.isArray(rawData)) {
    return {
      ok: false,
      reason: 'invalid_priority_catalog_schema',
      message: 'Dữ liệu năng lực ưu tiên bảo trì không đúng cấu trúc mảng.',
    };
  }
  const normalizedRows = [];
  for (const row of rawData) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      return {
        ok: false,
        reason: 'invalid_priority_catalog_schema',
        message: 'Danh mục năng lực ưu tiên chứa bản ghi không hợp lệ.',
      };
    }
    const rowDeptId = ticketSafetyParseStrictInt(row.deptId);
    const partner = ticketSafetyParseStrictInt(row.partner);
    const quotaPriorityUsed = ticketSafetyParseStrictInt(row.quotaPriorityUsed);
    const quotaPriorityTotal = ticketSafetyParseStrictInt(row.QuotaPriorityTotal);
    const quotaHandleAssignUsed = ticketSafetyParseStrictInt(row.quotaHandleAssignUsed);
    const quotaHandleAssignUsedTotal = ticketSafetyParseStrictInt(row.quotaHandleAssignUsedTotal);
    const infDivName = typeof row.infDivName === 'string' ? row.infDivName.trim() : '';
    if (
      rowDeptId === null ||
      partner === null ||
      quotaPriorityUsed === null || quotaPriorityUsed < 0 ||
      quotaPriorityTotal === null || quotaPriorityTotal < 0 ||
      quotaHandleAssignUsed === null || quotaHandleAssignUsed < 0 ||
      quotaHandleAssignUsedTotal === null || quotaHandleAssignUsedTotal < 0
    ) {
      return {
        ok: false,
        reason: 'invalid_priority_catalog_schema',
        message: 'Bản ghi năng lực ưu tiên thiếu trường số hợp lệ (deptId / quota).',
      };
    }
    normalizedRows.push({
      deptId: rowDeptId,
      partner,
      infDivName,
      quotaPriorityUsed,
      quotaPriorityTotal,
      quotaHandleAssignUsed,
      quotaHandleAssignUsedTotal,
    });
  }

  const matches = normalizedRows.filter((r) => r.deptId === targetDeptId);
  if (matches.length > 1) {
    return {
      ok: false,
      reason: 'ambiguous_priority_quota',
      message: `Phát hiện ${matches.length} bản ghi năng lực ưu tiên trùng DeptId ${targetDeptId}.`,
    };
  }
  const item = matches[0] || null;
  return {
    ok: true,
    data: {
      deptId: targetDeptId,
      item,
      composerError: item ? '' : `Không tìm thấy thông tin năng lực ưu tiên cho DeptId ${targetDeptId}.`,
      composerReason: item ? '' : 'missing_priority_quota',
    },
  };
}

/**
 * Tải thông tin năng lực ưu tiên phân công bảo trì theo DeptId (chỉ đọc get-priority-assigns-gw).
 */
export async function fetchMaintenancePriorityInfo({
  deptId = 0,
  account = '',
  forceDemo = false,
} = {}) {
  const numDeptId = ticketSafetyParseStrictInt(deptId);
  if (numDeptId === null || numDeptId <= 0) {
    return {
      status: 'error',
      reason: 'invalid_dept_id',
      message: 'Thiếu mã phòng ban (DeptId) hợp lệ để tải năng lực ưu tiên.',
    };
  }
  const cleanAccount = typeof account === 'string' ? account.trim() : '';
  if (!cleanAccount) {
    return {
      status: 'error',
      reason: 'missing_user_login',
      message: 'Thiếu tài khoản nhân viên (UserName) để tải năng lực ưu tiên.',
    };
  }

  let parsed;
  let mode = 'live';
  if (!isUserscriptEnv() || forceDemo) {
    mode = 'demo';
    parsed = maintNormalizePriorityRows(
      [
        {
          deptId: numDeptId,
          partner: 10,
          infDivName: 'TIN (Mẫu)',
          quotaPriorityUsed: 2,
          QuotaPriorityTotal: 5,
          quotaHandleAssignUsed: 4,
          quotaHandleAssignUsedTotal: 10,
        },
      ],
      numDeptId
    );
  } else {
    const res = await maintRequestJson(
      MAINT_ENDPOINTS.getPriorityAssignsGw,
      {
        deptId: numDeptId,
        typeId: MAINT_HISTORY_RELEASE_TYPE_ID,
        loginUser: cleanAccount,
      },
      { method: 'POST' }
    );
    const env = ticketSafetyEvaluateReadEnvelope(res, {
      requirePositiveFlag: false,
      requireData: false,
      fallbackMessage: 'Không tải được thông tin năng lực ưu tiên bảo trì.',
    });
    if (!env.ok) {
      return {
        status: env.status,
        reason: env.reason,
        message: env.message,
        ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
      };
    }
    parsed = maintNormalizePriorityRows(env.data, numDeptId);
  }

  if (!parsed.ok) {
    return {
      status: 'error',
      reason: parsed.reason,
      message: parsed.message,
    };
  }

  return {
    status: 'ok',
    mode,
    data: parsed.data,
  };
}

/**
 * Tạo bản xem trước cục bộ cho Ưu tiên phân công bảo trì (kiểm tra phiếu tồn + DeptId + quota, khóa gửi thật).
 */
export function buildMaintenancePriorityPreview({
  contract = '',
  expectedContract = '',
  objId = 0,
  supId = 0,
  deptId = 0,
  finalStatus = null,
  backlogs = null,
  account = '',
  priorityData = null,
} = {}) {
  const ctxCheck = ticketSafetyValidateWriteContext({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel: 'Xem trước ưu tiên phân công bảo trì',
  });
  if (!ctxCheck.ok) {
    return { ...ctxCheck, mutationAttempted: false };
  }
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const numDeptId = ticketSafetyParseStrictInt(deptId);
  if (numDeptId === null || numDeptId <= 0) {
    return maintBuildPreviewFail('invalid_dept_id', 'Thiếu mã phòng ban (DeptId) hợp lệ để xem trước Ưu tiên.');
  }
  const numFinalStatus = ticketSafetyParseStrictInt(finalStatus);
  if (numFinalStatus === null) {
    return maintBuildPreviewFail('invalid_final_status', 'Thiếu trạng thái phiếu hợp lệ (FinalStatus).');
  }
  if (!maintIsFinalStatusInBacklogs(numFinalStatus, backlogs)) {
    return maintBuildPreviewFail(
      'not_backlog_ticket',
      'Chỉ hỗ trợ xem trước Ưu tiên cho phiếu đang tồn (Backlog).'
    );
  }
  const cleanAccount = typeof account === 'string' ? account.trim() : '';
  if (!cleanAccount) {
    return maintBuildPreviewFail(
      'missing_account',
      'Thiếu tài khoản nhân viên (UserName) để dựng xem trước Ưu tiên bảo trì.'
    );
  }
  if (!priorityData || typeof priorityData !== 'object' || Array.isArray(priorityData)) {
    return maintBuildPreviewFail('missing_priority_quota', 'Chưa tải được thông tin năng lực ưu tiên đối tác.');
  }
  if (priorityData.composerError || !priorityData.item) {
    return maintBuildPreviewFail(
      priorityData.composerReason || 'missing_priority_quota',
      priorityData.composerError || 'Không tìm thấy cấu hình năng lực ưu tiên cho DeptId hiện tại.'
    );
  }
  const item = priorityData.item;
  if (['quotaPriorityUsed', 'quotaPriorityTotal', 'quotaHandleAssignUsed', 'quotaHandleAssignUsedTotal'].some(
    (key) => ticketSafetyParseStrictInt(item[key]) === null || ticketSafetyParseStrictInt(item[key]) < 0
  )) {
    return maintBuildPreviewFail('invalid_priority_catalog_schema', 'Thiếu năng lực ưu tiên hợp lệ để xem trước.');
  }
  if (ticketSafetyParseStrictInt(item.deptId) !== numDeptId) {
    return maintBuildPreviewFail(
      'priority_dept_mismatch',
      'Dữ liệu năng lực ưu tiên không khớp DeptId của phiếu bảo trì.'
    );
  }

  return {
    status: 'ok',
    mode: 'preview',
    mutationAttempted: false,
    gateReason: MAINT_PRIORITY_LOCK_REASON,
    contract: ctxCheck.normContract,
    objId: numObjId,
    supId: numSupId,
    deptId: numDeptId,
    infDivName: item.infDivName,
    quotaPriorityUsed: item.quotaPriorityUsed,
    quotaPriorityTotal: item.quotaPriorityTotal,
    quotaWarning:
      item.quotaPriorityTotal > 0 && item.quotaPriorityUsed >= item.quotaPriorityTotal
        ? 'Lưu ý: Năng lực ưu tiên đã đạt hoặc vượt mức tối đa.'
        : '',
    message: 'Chỉ đánh giá cục bộ — chưa xác minh trạng thái live tại thời điểm gửi và chưa gửi FOX-ERP',
    payload: {
      ObjId: numObjId,
      Contract: ctxCheck.normContract,
      SupId: numSupId,
      FinalStatus: numFinalStatus,
      DeptId: numDeptId,
      TypeId: MAINT_HISTORY_RELEASE_TYPE_ID,
      TypeUrgent: 2,
      Urgent: 0,
      UrgentNew: 4,
      LoginUser: cleanAccount,
      RequestForm: 9,
    },
  };
}

/**
 * Gửi Ưu tiên phân công BT lên /api/assignments/update-priority-assignment-gw (kiểm tra phiếu tồn qua get-info-by-supid + 1 lần + đọc lại).
 */
export async function updateMaintenancePriority(params = {}) {
  const preview = buildMaintenancePriorityPreview(params);
  if (preview.status !== 'ok') return preview;

  if (!isUserscriptEnv() || params.forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Cập nhật ưu tiên bảo trì thành công! (Mô phỏng)',
      payload: preview.payload,
    };
  }

  const preflight = await maintPreflightAuthoritativeWrite({
    objId: params.objId,
    supId: params.supId,
    contract: params.contract || '',
    expectedContract: params.expectedContract || '',
    actionLabel: 'Cập nhật ưu tiên bảo trì',
  });
  if (!preflight.ok) return preflight;

  const numObjId = preview.objId;
  const numSupId = preview.supId;
  const supCheckRes = await maintRequestJson(
    MAINT_ENDPOINTS.getInfoBySupId,
    { supId: numSupId },
    { method: 'POST' }
  );
  const supCheckEnv = ticketSafetyEvaluateReadEnvelope(supCheckRes, {
    requireData: true,
    fallbackMessage: 'Không kiểm tra được trạng thái phiếu tồn trước khi gửi Ưu tiên.',
  });
  if (!supCheckEnv.ok) {
    return {
      status: supCheckEnv.status,
      reason: supCheckEnv.reason,
      outcome: 'failed',
      mutationAttempted: false,
      message: supCheckEnv.message,
      ...(supCheckEnv.loginUrl ? { loginUrl: supCheckEnv.loginUrl } : {}),
    };
  }
  const groupIdStatus = ticketSafetyParseStrictInt(
    supCheckEnv.data && supCheckEnv.data.GroupIdStatus
  );
  if (groupIdStatus !== 1) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'not_backlog_ticket',
      message: 'Không tìm thấy phiếu tồn (GroupIdStatus != 1) để gửi Ưu tiên bảo trì.',
    });
  }

  const dispatchCheck = ticketSafetyRunBeforeDispatch(
    params.beforeDispatch,
    'Cập nhật ưu tiên bảo trì',
    {
      action: 'update_priority',
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }
  );
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await maintRequestJson(
    MAINT_ENDPOINTS.updatePriorityAssignmentGw,
    preview.payload,
    { method: 'POST' }
  );
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(
      res,
      'Cập nhật ưu tiên bảo trì',
      preflight.normContract
    );
  }

  const rawJson = res.json && typeof res.json === 'object' ? res.json : {};
  const dataObj = rawJson.Data !== undefined ? rawJson.Data : rawJson.data;
  let ackMsg = ticketSafetySanitizeServerMessage(
    (dataObj && typeof dataObj === 'object' && (dataObj.ResultDesc || dataObj.ResultDes)) ||
      rawJson.Message ||
      rawJson.message
  );
  if (dataObj && typeof dataObj === 'object' && !Array.isArray(dataObj) && 'Result' in dataObj) {
    if (Number(dataObj.Result) !== 1) {
      return {
        status: 'error',
        outcome: 'failed',
        mutationAttempted: true,
        message: ackMsg || 'Cập nhật ưu tiên bảo trì không thành công.',
      };
    }
  } else {
    const ack = ticketSafetyEvaluateWriteAck(
      rawJson,
      'Cập nhật ưu tiên bảo trì',
      'Cập nhật ưu tiên bảo trì không thành công.',
      { allowPositiveData: true, targetLabel: preflight.normContract }
    );
    if (ack.ack !== 'positive') return ack.result;
    ackMsg = ack.message || ackMsg;
  }

  const readRes = await maintReadAuthoritativeTarget({
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
  });
  if (!readRes.ok || !readRes.rawTicket || !readRes.ticket) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật ưu tiên bảo trì',
      'readback_failed',
      'Máy chủ đã nhận lệnh ưu tiên bảo trì, nhưng không đọc lại được trạng thái phiếu để xác minh. Không tự gửi lại.',
      preflight.normContract
    );
  }
  if (!maintRawIntMatches(readRes.rawTicket, 'urgentnew', 4)) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật ưu tiên bảo trì',
      'readback_mismatch',
      'Máy chủ đã nhận lệnh ưu tiên bảo trì, nhưng trạng thái ưu tiên đọc lại chưa khớp (UrgentNew != 4). Không tự gửi lại.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    ticket: readRes.ticket,
    message: ackMsg || 'Cập nhật ưu tiên bảo trì thành công!',
  };
}

export { maintFoldText };
