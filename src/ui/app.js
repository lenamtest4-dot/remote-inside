/**
 * Giao dien dieu khien Remote Inside (1 man hinh toi uu Android & MacBook).
 * Toan bo chuoi tu nguoi dung deu duoc gan bang textContent de dam bao an toan.
 */

import {
  IAM_SSO_TARGETS,
  PORTALS,
  PORTAL_ORDER,
  isPortalLocked,
  normalizeContractId,
  validateContractId,
} from '../config/portals.js';
import {
  DEFAULT_EQUIPMENT_DEBT_FILTER,
  STORAGE_KEYS,
  addRecentContract,
  clearRecentContracts,
  consumeNextGenLaunchIntent,
  consumePendingRecallContract,
  getEffectiveEquipmentDebtFilter,
  getEquipmentDebtFilter,
  getPartnerEquipScopePref,
  getRecentContracts,
  getState,
  peekNextGenLaunchIntent,
  setEquipmentDebtFilter,
  setNextGenLaunchIntent,
  setPartnerEquipScopePref,
  setPendingRecallContract,
  setState,
} from '../core/storage.js';
import {
  FOX_ERP_HOME_URL,
  NEXTGEN_FOX_APPS,
  buildFoxErpNextGenLaunchUrlFromStorage,
  canClearPortalHostCookies,
  canControlAndroidPortal,
  canWarmPortalSession,
  checkPortalSession,
  clearPortalSessionCookies,
  clearWarmSessionCache,
  detectIamRedirect,
  isAndroidAppEnv,
  isIosAppEnv,
  isNextGenSessionExpiredDocument,
  isUserscriptEnv,
  openExternalOrPortalUrl,
  readNativeClipboardAsync,
  requestPortal,
  showAndroidPortalOverlay,
  syncIamSsoSessions,
  triggerFoxErpPushUserSession,
} from '../core/transport.js';
import {
  ticketSafetyClassifySelectedId,
  ticketSafetyIsPositiveSafeInt,
  ticketSafetyParseStrictInt,
  ticketSafetySanitizeServerMessage,
} from '../core/ticket-safety.js';
import {
  buildScanReport,
  createNetworkRecorder,
  extractAjaxSignaturesFromHtml,
  extractApiHintsFromHtml,
  extractApiHintsFromJs,
  extractCodeContextsFromJs,
  extractFormControlsMeta,
  extractFramesAndLinksFromHtml,
  extractInlineScriptsSanitized,
  extractNextAppChunkUrls,
  extractSpaChunkUrls,
  scanPageStructure,
} from '../core/inspector.js';
import {
  BYPASS_CHOICE_OPTIONS,
  BYPASS_REASON_BY_TYPE,
  BYPASS_TYPE_OPTIONS,
  fetchInsideBoxMacLogs,
  fetchInsideBoxMacs,
  fetchInsideByPassMeta,
  fetchInsideModemInfo,
  fetchInsideOltInit,
  fetchInsideOltListByLocation,
  fetchInsideOnlineSessions,
  findMatchingOltOption,
  getByPassTypeLabel,
  getCachedInsideContract,
  getInsideOltHint,
  isExtendedPortOlt,
  isSameOltDetectedInfo,
  runInsideAction,
  searchInsideByPass,
  setInsideOltHint,
  validateBoxNewMac,
  validateByPassPayload,
} from '../adapters/inside.js';
import {
  PORT_ENDPOINTS,
  bootstrapMvcPortSession,
  buildPortUrl,
  clearPortCookiesIncognito,
  clearPortTokenCache,
  fetchPortBranches,
  fetchPortConboxes,
  fetchPortContractContext,
  fetchPortHistory,
  fetchPortPops,
  fetchPortSlotList,
  parseMvcPortTokenFromCookieString,
  triggerPortFtthMenuAction,
} from '../adapters/port.js';
import {
  DEPLOYMENT_CATALOG_KEYS,
  DEPLOYMENT_ENDPOINTS,
  buildDeploymentServiceRows,
  canEditDeploymentCameraPhone,
  clearDeploymentTicketMac,
  completeDeploymentTicket,
  describeDeploymentCompletionState,
  describeDeploymentPhoneRow,
  evaluateDeploymentCameraPhoneReadiness,
  fetchDeploymentAssignedEmps,
  fetchDeploymentAttributeInfo,
  fetchDeploymentDebtEquipmentInfo,
  fetchDeploymentEContracts,
  fetchDeploymentEquipmentDebtMac,
  fetchDeploymentEquipmentHistory,
  fetchDeploymentEquipmentReimbursement,
  fetchDeploymentEquipments,
  fetchDeploymentHistoryActivity,
  fetchDeploymentHistoryAppointment,
  fetchDeploymentHistoryInOut,
  fetchDeploymentHistoryReturnResult,
  fetchDeploymentModemMetrics,
  fetchDeploymentOperatingInfo,
  fetchDeploymentPartnerData,
  fetchDeploymentPayment,
  fetchDeploymentPhones,
  fetchDeploymentTicket,
  fetchDeploymentTicketDiscussion,
  fetchDeploymentUserInfo,
  filterBlocksByPartner,
  filterEmployeesByBlock,
  findPartnerByDeptId,
  normalizeTicketSummary,
  parseDataFilterOptions,
  reassignDeploymentEmployee,
  resolveDefaultDeploymentLocationId,
  revealDeploymentPhone,
  searchDeploymentEmployees,
  signDeploymentEContract,
  syncDeploymentOnline,
  updateDeploymentCameraPhone,
  updateDeploymentConstruction,
  validateAndBuildReassignPayload,
  validateCameraPhoneNumber,
} from '../adapters/deployment.js';
import {
  MAINT_APPOINTMENT_LOCK_REASON,
  MAINT_CATALOG_KEYS,
  MAINT_DEMARCATION_LOCK_REASON,
  MAINT_DISCUSSION_CODES,
  MAINT_ENDPOINTS,
  MAINT_PRIORITY_LOCK_REASON,
  addMaintenanceDiscussion,
  buildMaintenanceAppointmentPreview,
  buildMaintenanceBbntViewUrl,
  buildMaintenanceDemarcationPreview,
  buildMaintenanceExportCatalogLookup,
  buildMaintenancePriorityPreview,
  buildMaintenanceUrgentReplyPreview,
  canReturnMaintenanceTicketStatus,
  enrichMaintenanceErrorCatalog,
  evaluateMaintenanceCameraCloud,
  fetchMaintenanceAppointment4DaysSlots,
  fetchMaintenanceAppointmentHistory,
  fetchMaintenanceAppointmentSlots,
  fetchMaintenanceAssignHistory,
  fetchMaintenanceChecklistEs,
  fetchMaintenanceConnectionInfo,
  fetchMaintenanceDemarcationCatalog,
  fetchMaintenanceEmployeeInfo,
  fetchMaintenanceErrorCatalog,
  fetchMaintenanceErrorEquipments,
  fetchMaintenanceHiFptHistory,
  fetchMaintenanceMaterialCatalogs,
  fetchMaintenanceOperatingInfo,
  fetchMaintenancePriorityInfo,
  fetchMaintenanceTicket,
  fetchMaintenanceTicketDetail,
  fetchMaintenanceTicketExtends,
  fetchMaintenanceUrgentDetail,
  filterAllowedMaintenanceStatuses,
  maintFoldText,
  maintIsFinalStatusInBacklogs,
  maintMatchesErrorTreeAncestors,
  normalizeMaintenanceMaterials,
  parseMaintenanceComboOptions,
  reassignMaintenanceTicket,
  replyMaintenanceUrgentDiscussion,
  returnMaintenanceTicketStatus,
  selectActiveMaintenanceTicket,
  swapMaintenanceLastTicket,
  updateMaintenanceAppointment,
  updateMaintenanceEquipments,
  updateMaintenanceErrorComplete,
  updateMaintenancePriority,
  updateMaintenanceServiceInit,
  updateMaintenanceTicketInfoAndStatus,
  validateMaintenanceMaterials,
} from '../adapters/maintenance.js';
import {
  RECALL_ENDPOINTS,
  closeRecallStaffEditor,
  findRecallMobileMenuToggle,
  findRecallSearchControls,
  isRecallPortalLocation,
  isRecallTicketLocation,
  loadRecallTicketContext,
  openRecallStaffEditor,
  parseRecallTicketFromDocument,
  searchRecallStaffOptions,
  submitRecallStaffUpdate,
  triggerRecallAddAccessory,
  triggerRecallAddEquipment,
  triggerRecallCreateTicket,
  triggerRecallEditEquipment,
  triggerRecallPortalAction,
  triggerRecallSearchOnPage,
  triggerRecallSelectTicket,
  triggerRecallSubmitNote,
} from '../adapters/recall.js';
import {
  EQUIPMENT_ENDPOINTS,
  PARTNER_EQUIP_ENDPOINTS,
  applyEquipmentDebtFilterToPage,
  fetchPartnerEmployeeEquipmentDebt,
  fetchPartnerEquipRoster,
  fetchPartnerEquipScope,
  filterPartnerEmployeeEquipmentDebt,
  formatEquipmentDebtClipboardText,
  formatPartnerEmployeeDebtClipboardText,
  handleEquipmentDebtDesktopBridgeRequest,
  isEquipmentPortalLocation,
  loadEquipmentDebtContext,
  matchPartnerEquipStaff,
  normalizeEquipmentMatchKey,
  queryEquipmentDebtByStaff,
  queryEquipmentDebtHolders,
  readEquipmentFilterOptions,
  readEquipmentFilterOptionsAsync,
  resolvePartnerEquipDefaultScope,
  selectEquipmentFilterOption,
  triggerEquipmentDebtTab,
  triggerEquipmentDebtViewList,
  triggerEquipmentOpenDebtReportMenu,
  waitForEquipmentDebtTabOpen,
  waitForEquipmentReportLoad,
} from '../adapters/equipment.js';
import {
  RADIUS_ENDPOINTS,
  RADIUS_IPV6_NOTE_PRESETS,
  RADIUS_IPV6_OPTIONS,
  RADIUS_IPV6_STATUS,
  RADIUS_NAT_NOTE_PRESETS,
  RADIUS_NAT_OPTIONS,
  buildRadiusChangePayload,
  fetchRadiusConnection,
  getRadiusContractStatusLabel,
  getRadiusIpv6Label,
  getRadiusIpv6OnlyLabel,
  getRadiusNatLabel,
  stripVietnameseDiacritics,
  validateRadiusNote,
} from '../adapters/radius.js';
import { executePortalAction } from '../adapters/portals.js';

function formatVndAmount(amount) {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '0 đ';
  return `${num.toLocaleString('vi-VN')} đ`;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    if (k === 'className') {
      node.className = v;
    } else if (k === 'text') {
      node.textContent = v;
    } else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k === 'disabled') {
      node.disabled = Boolean(v);
    } else {
      node.setAttribute(k, String(v));
    }
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    if (typeof child === 'string') {
      node.appendChild(document.createTextNode(child));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

function formatTime(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

async function copyTextSafe(text) {
  if (!text) return false;
  try {
    if (
      isAndroidAppEnv() &&
      typeof window !== 'undefined' &&
      window.RemoteInsideNative &&
      typeof window.RemoteInsideNative.copyText === 'function'
    ) {
      if (window.RemoteInsideNative.copyText(String(text))) {
        return true;
      }
    }
  } catch {
    // Fallback sang GM_setClipboard / navigator.clipboard
  }
  try {
    if (typeof GM_setClipboard === 'function') {
      GM_setClipboard(text, 'text');
      return true;
    }
    if (typeof GM !== 'undefined' && GM && typeof GM.setClipboard === 'function') {
      await GM.setClipboard(text, 'text');
      return true;
    }
  } catch {
    // Fallback sang navigator.clipboard
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback textarea tam
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function downloadJsonFile(filename, content) {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Sao chép sâu dữ liệu thuần JSON cho snapshot/nháp trước khi chờ bất đồng bộ.
 */
function uiTicketClonePlain(value) {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(uiTicketClonePlain);
  }
  const out = {};
  for (const key of Object.keys(value)) {
    const v = value[key];
    if (typeof v === 'function' || typeof v === 'symbol') continue;
    out[key] = uiTicketClonePlain(v);
  }
  return out;
}

/**
 * Kiểm tra chính xác trạng thái Biên bản điện tử đã ký (Signed), không nhận Unsigned.
 */
function uiTicketIsExactEContractSigned(rec) {
  return String((rec && rec.State) || '').trim().toLowerCase() === 'signed';
}

/**
 * Kiểm tra chính xác trạng thái Biên bản điện tử đang chờ ký (Pending).
 */
function uiTicketIsExactEContractPending(rec) {
  return String((rec && rec.State) || '').trim().toLowerCase() === 'pending';
}

/**
 * Khoi tao va gan giao dien Remote Inside vao rootContainer.
 */
export function mountRemoteInside({
  rootContainer,
  cssText = '',
  standalone = false,
  fabPosition = 'bottom-right',
  fabLabelDefault = 'Remote Inside',
  pageWindow = typeof window !== 'undefined' ? window : null,
  pageDocument = typeof document !== 'undefined' ? document : null,
}) {
  const currentHost =
    pageWindow && pageWindow.location && pageWindow.location.hostname
      ? pageWindow.location.hostname.toLowerCase()
      : '';
  function isLoggedInPortHost() {
    try {
      return (
        currentHost === 'port.fpt.net' &&
        Boolean(pageWindow && pageWindow.location) &&
        !/LoginPage\.aspx/i.test(pageWindow.location.pathname || '')
      );
    } catch {
      return false;
    }
  }
  function createPortModalAuthButton(loginUrl) {
    if (isLoggedInPortHost()) {
      return el('button', {
        type: 'button',
        className: 'ri-secondary-btn',
        text: 'Kích hoạt FTTH NEW ngay',
        onClick: () => {
          const ok = triggerPortFtthMenuAction(pageWindow);
          if (!ok) {
            state.portModalError =
              'Chưa gọi được menu tự động. Bạn bấm ở menu bên trái: FTTH NEW → Hợp đồng → Tìm kiếm 1 lần rồi bấm "Thử tải lại".';
            renderConfirm();
          }
        },
      });
    }
    return el('button', {
      type: 'button',
      className: 'ri-secondary-btn',
      text: canClearPortalHostCookies() ? 'Làm sạch phiên Port & Đăng nhập' : 'Mở trang Port đăng nhập',
      onClick: () => {
        openPortCleanLogin(loginUrl, 'Đăng nhập Port (ẩn danh)');
      },
    });
  }
  const matchedPortalId = currentHost
    ? PORTAL_ORDER.find(
        (id) =>
          !isPortalLocked(id) &&
          Array.isArray(PORTALS[id].hosts) &&
          PORTALS[id].hosts.some((h) => h.toLowerCase() === currentHost)
      )
    : '';
  const savedPortal = getState(STORAGE_KEYS.ACTIVE_PORTAL, 'inside');
  const initialPortal =
    matchedPortalId ||
    (PORTALS[savedPortal] && !isPortalLocked(savedPortal) ? savedPortal : 'inside');
  const initialContract = getState(STORAGE_KEYS.LAST_CONTRACT, '') || '';

  const state = {
    isOpen: standalone,
    activePortalId: initialPortal,
    contractInput: initialContract,
    recentContracts: getRecentContracts(),
    isRunning: false,
    runningActionId: '',
    sessionStatus: {
      state: isUserscriptEnv() ? 'checking' : 'demo',
      label: isUserscriptEnv() ? 'Đang kiểm tra…' : 'Chế độ xem thử',
      loginUrl: PORTALS[initialPortal].url,
      detail: '',
    },
    result: null,
    logs: [],
    isWide: false,
    iamSyncing: false,
    iamSyncText: '',
    isolatedLoginPortalId: '',
    menuSwitchAccountMode: false,
    openViews: {},
    viewReloadKeys: {},
    confirmAction: null,
    confirmGeneration: 0,
    confirmNewMac: '',
    modemReqSeq: 0,
    modemLoading: false,
    modemError: '',
    modemLoginUrl: '',
    modemInfo: null,
    boxTab: 'replace',
    boxReqSeq: 0,
    boxLoading: false,
    boxError: '',
    boxLoginUrl: '',
    boxItems: [],
    boxSelectedMac: '',
    boxNewMac: '',
    boxLogLoading: false,
    boxLogError: '',
    boxLogs: [],
    oltInitReqSeq: 0,
    oltListReqSeq: 0,
    oltContractReqSeq: 0,
    oltLoading: false,
    oltError: '',
    oltLoginUrl: '',
    oltLocations: [],
    oltLocationId: '',
    oltList: [],
    oltSearch: '',
    oltSelectedId: '',
    oltPorts: [],
    oltSelectedPorts: [],
    oltShowAllPorts: false,
    oltContractLoading: false,
    oltContractObjId: '',
    oltContractError: '',
    oltConnOpen: true,
    oltConnManualOpen: false,
    oltDetectedInfo: null,
    oltAutoMatched: false,
    oltUserTouched: false,
    killReqSeq: 0,
    killLoading: false,
    killError: '',
    killLoginUrl: '',
    killSessions: [],
    killArmedObjId: '',
    bypassTab: 'create',
    bypassLoading: false,
    bypassError: '',
    bypassLoginUrl: '',
    bypassMeta: null,
    bypassChoice: 'Hợp đồng',
    bypassContract: '',
    bypassAcc: '',
    bypassType: 'Bo Gong Tam va Phai Xu Ly Gong Lai',
    bypassContent: '',
    bypassSearchQuery: '',
    bypassRows: [],
    bypassSelectedKey: '',
    bypassEditAcc: '',
    bypassEditType: '',
    bypassEditContent: '',
    bypassArmedDelete: '',
    portContextReqSeq: 0,
    portBranchReqSeq: 0,
    portPopReqSeq: 0,
    portConboxReqSeq: 0,
    portSlotReqSeq: 0,
    portHistoryReqSeq: 0,
    radiusReqSeq: 0,
    deployReqSeq: 0,
    maintReqSeq: 0,
    portModalLoading: false,
    portModalError: '',
    portModalLoginUrl: '',
    portRecordMode: '',
    portDetail: null,
    portDetailWarn: '',
    portTypeContract: '3',
    portCardNumber: '1',
    portDescription: '',
    portLocations: [],
    portLocationId: '',
    portBranches: [],
    portBranchId: '',
    portPops: [],
    portPopId: '',
    portPopSearch: '',
    portConboxes: [],
    portConboxId: '',
    portConboxSearch: '',
    portSlotsLoading: false,
    portSlots: [],
    portSelectedPortId: '',
    portSelectedPortLabel: '',
    portCascadeLoading: false,
    portHistoryOpen: false,
    portHistoryLoading: false,
    portHistoryError: '',
    portHistoryRows: [],
    deployTab: 'overview',
    deployLoading: false,
    deployError: '',
    deployLoginUrl: '',
    deployLoginLabel: '',
    deployNotice: '',
    deployNoticeTone: 'info',
    deployTicketUrl: '',
    deployHash: '',
    deployGrant: '',
    deploySummary: null,
    deployDataFilter: [],
    deployEquipments: { importItems: [], revokeItems: [], macCount: 0 },
    deployModemMetrics: null,
    deployPhonesLoading: false,
    deployPhonesLoaded: false,
    deployPhonesError: '',
    deployPhones: [],
    deployRevealedPhones: {},
    deployRevealingToken: '',
    deployEContractsLoading: false,
    deployEContractsLoaded: false,
    deployEContractsError: '',
    deployEContracts: [],
    deployOutDoorReUsed: '0',
    deployReasonDelay: '0',
    deployDescriptionRD: '',
    deployReasonHiFPT: '0',
    deployNotCompleteWifi: '0',
    deployReasonUnuseCapLan: '0',
    deployBusyAction: '',
    deployArmedAction: '',
    deployExtrasSeq: 0,
    deployReassignSeq: 0,
    deployEquipSeq: 0,
    deployPaySeq: 0,
    deployMetricsSeq: 0,
    deployRevealSeq: 0,
    deployAttrInfo: null,
    deployAttrLoading: false,
    deployAttrSeq: 0,
    deployLookupKind: 'discussion',
    deployLookupLoading: false,
    deployLookupError: '',
    deployLookupData: {},
    deployLookupSeq: 0,
    deployEquipLookupKind: '',
    deployEquipLookupLoading: false,
    deployEquipLookupError: '',
    deployEquipLookupData: {},
    deployEquipLookupSeq: 0,
    deployUserInfo: null,
    deployReassignLoading: false,
    deployReassignError: '',
    deployReassignLocationId: '',
    deployReassignPartnerData: null,
    deployReassignPartnerId: '',
    deployReassignBlockId: '',
    deployReassignEmpCode: '',
    deployReassignReasonId: '',
    deployReassignSearch: '',
    maintTab: 'overview',
    maintLoading: false,
    maintError: '',
    maintLoginUrl: '',
    maintLoginLabel: '',
    maintNotice: '',
    maintNoticeTone: 'info',
    maintHash: '',
    maintFoxUrl: '',
    maintPartnerUrl: '',
    maintContract: null,
    maintUserInfo: null,
    maintPermissions: null,
    maintComboConfig: [],
    maintTicketStatusCfg: null,
    maintCatalogInit: null,
    maintContractProducts: [],
    maintTickets: [],
    maintTicket: null,
    maintMaterials: { lstUse: [], lstReturn: [], cameraCloudSummary: null },
    maintEditUse: [],
    maintEditReturn: [],
    maintMatCatalogLoading: false,
    maintMatCatalogLoaded: false,
    maintMatCatalogError: '',
    maintEquipInfos: [],
    maintEquipSearchUse: '',
    maintEquipPickUse: '',
    maintEquipQtyUse: '1',
    maintEquipSearchRet: '',
    maintEquipPickRet: '',
    maintEquipQtyRet: '1',
    maintMacPartners: [],
    maintMacUseds: [],
    maintCamHistory: [],
    maintModemCallerId: '',
    maintInitAndErrors: [],
    maintExportCatalog: [],
    maintErrorCatalog: null,
    maintErrorCatalogLoading: false,
    maintErrorCatalogError: '',
    maintErrServiceCode: '',
    maintErrInitCode: '',
    maintErrElementCode: '',
    maintErrReasonCode: '',
    maintErrProcCode: '',
    maintEditErrors: [],
    maintDiscussions: [],
    maintNoteCode: MAINT_DISCUSSION_CODES.TICKET_NOTE,
    maintNoteDraft: '',
    maintReimbursementStatus: 0,
    maintBbntRecords: [],
    maintRepName: '',
    maintRepRelation: '',
    maintRepPhone: '',
    maintUrgent: '',
    maintNonSetHiFpt: '',
    maintReasonInCable: '',
    maintReasonMyBao: '',
    maintLink1: '',
    maintLink2: '',
    maintLengthLink: '0',
    maintTargetStatus: '1',
    maintBusyKey: '',
    maintArmedAction: '',
    maintMatCatalogSeq: 0,
    maintErrCatalogSeq: 0,
    maintDetailSeq: 0,
    maintLookupKind: 'appointment',
    maintLookupLoading: false,
    maintLookupError: '',
    maintLookupData: {},
    maintLookupSeq: 0,
    maintExtendsData: null,
    maintExtendsLoading: false,
    maintExtendsSeq: 0,
    maintEmpInfoData: null,
    maintEmpInfoLoading: false,
    maintEmpInfoError: '',
    maintEmpInfoSeq: 0,
    maintBbntOpening: false,
    maintUrgentReplyDraft: null,
    maintUrgentReplyPreview: null,
    maintUrgentPreviewError: '',
    maintDemarcationDraft: null,
    maintDemarcationPreview: null,
    maintDemarcationPreviewError: '',
    maintAppointmentDraft: null,
    maintAppointmentPreview: null,
    maintAppointmentPreviewError: '',
    maintAppointment4DaysLoading: false,
    maintAppointment4DaysError: '',
    maintAppointment4DaysSlots: [],
    maintAppointment4DaysSeq: 0,
    maintPriorityPreview: null,
    maintPriorityPreviewError: '',
    recallLoading: false,
    recallProgress: '',
    recallError: '',
    recallLoginUrl: '',
    recallStatus: '',
    recallMode: '',
    recallNotice: '',
    recallNoticeTone: 'info',
    recallSnapshot: null,
    recallContractMismatch: false,
    recallNoteInput: '',
    recallArmedCreate: false,
    recallReturnPending: false,
    recallReturnLabel: '',
    recallStaffEdit: null,
    recallLastStaff: '',
    equipDebtLoading: false,
    equipDebtProgress: '',
    equipDebtError: '',
    equipDebtLoginUrl: '',
    equipDebtStatus: '',
    equipDebtMode: '',
    equipDebtNotice: '',
    equipDebtNoticeTone: 'info',
    equipDebtDataset: null,
    equipDebtHasTab: false,
    equipDebtTabActive: false,
    equipDebtHasViewBtn: false,
    equipDebtHasReportMenu: false,
    equipDebtFilterMissing: false,
    equipDebtFilterEditOpen: false,
    equipDebtFilterBusy: false,
    equipDebtDraftRegion: '',
    equipDebtDraftProvince: '',
    equipDebtDraftPartner: '',
    equipDebtRegionOpts: [],
    equipDebtProvinceOpts: [],
    equipDebtPartnerOpts: [],
    equipDebtSavedFilter: null,
    equipDebtViewMode: 'by_material',
    equipDebtGroup: '',
    equipDebtOnlyNonZero: true,
    equipDebtSearch: '',
    equipDebtSelectedKey: '',
    equipDebtSort: 'qty_desc',
    equipDebtSelectedStaff: '',
    partnerEquipScopeLoading: false,
    partnerEquipScopeError: '',
    partnerEquipScopeStatus: '',
    partnerEquipScope: null,
    partnerEquipScopeOpen: false,
    partnerEquipLocationId: 0,
    partnerEquipPartnerId: 0,
    partnerEquipBlockId: 0,
    partnerEquipRosterLoading: false,
    partnerEquipRosterError: '',
    partnerEquipRoster: [],
    partnerEquipStaffSearch: '',
    partnerEquipSelectedAccount: '',
    partnerEquipSelectedEmpCode: '',
    partnerEquipSelectedBlockName: '',
    partnerEquipDebtLoading: false,
    partnerEquipDebtError: '',
    partnerEquipDebtStatus: '',
    partnerEquipDebtMode: '',
    partnerEquipDebtLoginUrl: '',
    partnerEquipDebtData: null,
    partnerEquipConditionFilter: 'all',
    partnerEquipItemSearch: '',
    partnerEquipExpandedIds: {},
    partnerEquipNotice: '',
    partnerEquipNoticeTone: 'info',
    radiusLoading: false,
    radiusError: '',
    radiusLoginUrl: '',
    radiusRecord: null,
    radiusNatStatus: '1',
    radiusNatNote: '',
    radiusIpv6Status: RADIUS_IPV6_STATUS.RULE,
    radiusIpv6Note: '',
    radiusKillSession: true,
    radiusPresetApplied: '',
    authGate: standalone && isAndroidAppEnv() ? 'checking' : 'unlocked',
    authGateReason: '',
    authGateDetail: '',
    authGateSyncing: false,
    authGateAutoOpened: false,
    scannerOpen: false,
    appMenuOpen: false,
    domSnapshot: null,
    recordedEntries: [],
    deepScan: null,
    isDeepScanning: false,
    isRecording: false,
    copyNotice: '',
  };

  const recorder = createNetworkRecorder(
    pageWindow,
    () => normalizeContractId(state.contractInput)
  );

  let pollTimer = null;
  let ticketOpSeq = 0;
  let activeDeployOpToken = 0;
  let activeMaintOpToken = 0;
  let partnerEquipScopeSeq = 0;
  let partnerEquipRosterSeq = 0;
  let partnerEquipDebtSeq = 0;
  let maintUrgentComposerRenderSeq = 0;
  let maintDemarcationComposerRenderSeq = 0;
  let maintAppointmentComposerRenderSeq = 0;
  let maintPriorityComposerRenderSeq = 0;
  const ticketOpRegistry = new Map();

  function isAnyTicketWriteBusy() {
    if (state.deployBusyAction || state.maintBusyKey) return true;
    for (const entry of ticketOpRegistry.values()) {
      if (entry && entry.state === 'in_flight') return true;
    }
    return false;
  }

  function buildTicketScopePrefix(portalKind, contract, objId, supId) {
    return [
      String(portalKind || '').trim(),
      normalizeContractId(contract || ''),
      ticketSafetyParseStrictInt(objId) || 0,
      ticketSafetyParseStrictInt(supId) || 0,
    ].join(':');
  }

  function buildTicketOpKey(portalKind, contract, objId, supId, actionKey) {
    return `${buildTicketScopePrefix(portalKind, contract, objId, supId)}:${String(actionKey || '').trim()}`;
  }

  function getBlockedTicketOpEntry(portalKind, contract, objId, supId) {
    const cleanContract = normalizeContractId(contract || '');
    if (!cleanContract || !ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
      return null;
    }
    const scopePrefix = buildTicketScopePrefix(portalKind, cleanContract, objId, supId);
    let unresolved = null;
    for (const entry of ticketOpRegistry.values()) {
      if (!entry || entry.ticketPrefix !== scopePrefix) {
        continue;
      }
      if (entry.state === 'in_flight') return entry;
      if (entry.state === 'unknown' || entry.state === 'partial') {
        unresolved = entry;
      }
    }
    return unresolved;
  }

  function buildTicketOpBlockMessage(entry) {
    if (!entry) return '';
    const act = entry.actionLabel || entry.actionKey || 'thao tác trước';
    if (entry.state === 'in_flight') {
      return `Đang có lệnh "${act}" chờ phản hồi/đối chiếu cho phiếu này. Vui lòng đợi hoàn tất trước khi gửi tiếp.`;
    }
    if (entry.state === 'partial') {
      const doneStep = entry.completedStep ? ` (đã xong: ${entry.completedStep})` : '';
      const leftStep = entry.remainingStep ? ` (chưa xong: ${entry.remainingStep})` : '';
      return `Phiếu đang bị khóa ghi trong phiên hiện tại vì "${act}" mới hoàn tất một phần${doneStep}${leftStep}. Bấm Tải lại chỉ để đối chiếu và không tự mở khóa; không tự gửi lại — cần kiểm tra trực tiếp trên phiếu gốc.`;
    }
    if (entry.state === 'unknown') {
      return `Phiếu đang bị khóa ghi trong phiên hiện tại vì kết quả "${act}" trước đó chưa được xác nhận. Bấm Tải lại chỉ để đối chiếu và không tự mở khóa; cần kiểm tra trực tiếp trên phiếu gốc.`;
    }
    return '';
  }

  const wrapper = el('div', { className: 'ri-root' });
  const mainLayer = el('div', { className: 'ri-layer-main' });
  const confirmLayer = el('div', { className: 'ri-layer-confirm' });
  const scannerLayer = el('div', { className: 'ri-layer-scanner' });
  wrapper.appendChild(mainLayer);
  wrapper.appendChild(confirmLayer);
  wrapper.appendChild(scannerLayer);
  if (cssText) {
    const styleEl = document.createElement('style');
    styleEl.textContent = cssText;
    rootContainer.appendChild(styleEl);
  }
  rootContainer.appendChild(wrapper);

  function addLog(portalLabel, actionLabel, contractId, statusKind) {
    state.logs = [
      {
        portalLabel,
        actionLabel,
        contractId: contractId || '—',
        statusKind,
        time: formatTime(),
      },
      ...state.logs,
    ].slice(0, 20);
  }

  function getUnifiedIamLoginUrl() {
    const active = PORTALS[state.activePortalId];
    if (active && active.iamSso && active.url) {
      return active.loginUrl || active.url;
    }
    return PORTALS.inside.url;
  }

  function isIosSafariBrowser() {
    if (isAndroidAppEnv() || standalone || typeof navigator === 'undefined') {
      return false;
    }
    const ua = String(navigator.userAgent || '');
    const maxTouch = Number(navigator.maxTouchPoints || 0);
    return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouch > 1);
  }

  function detectPortalIdFromUrl(url, fallbackId = 'inside') {
    const raw = String(url || '').trim().toLowerCase();
    if (/port\.fpt\.net|mvcport\.fpt\.net|client_id=mvc-port/.test(raw)) return 'port';
    if (/radius-portal\.fpt\.net/.test(raw)) return 'radius';
    if (/nextgen\.fpt\.net/.test(raw)) return 'recall';
    if (/inside\.fpt\.net|fox-erp\.fpt\.net|partner\.fpt\.net/.test(raw)) return 'inside';
    return fallbackId && PORTALS[fallbackId] && !isPortalLocked(fallbackId)
      ? fallbackId
      : 'inside';
  }

  async function openPortalCleanLogin(
    portalId,
    { fallbackUrl = '', title = '', clearIamIdentity = false } = {}
  ) {
    const targetId = PORTALS[portalId] && !isPortalLocked(portalId)
      ? portalId
      : detectPortalIdFromUrl(fallbackUrl, 'inside');
    const portal = PORTALS[targetId] || PORTALS.inside;
    if (state.appMenuOpen) {
      state.appMenuOpen = false;
      renderScanner();
    }
    clearWarmSessionCache();
    if (targetId === 'port') {
      clearPortTokenCache();
    }
    await clearPortalSessionCookies(targetId, {
      clearIamAuthTemp: true,
      clearIamIdentity: Boolean(clearIamIdentity),
      clearCache: true,
    });
    state.isolatedLoginPortalId = clearIamIdentity ? targetId : '';

    let targetUrl = '';
    if (clearIamIdentity) {
      if (targetId === 'port') {
        targetUrl = PORT_ENDPOINTS.oidcPromptLogin;
      } else if (targetId === 'recall') {
        targetUrl = FOX_ERP_HOME_URL;
      } else {
        targetUrl = fallbackUrl || portal.url;
      }
    } else if (targetId === 'port' && canClearPortalHostCookies()) {
      targetUrl = PORTALS.port.url;
    } else {
      targetUrl = fallbackUrl || portal.loginUrl || portal.url;
    }

    const defaultTitle = clearIamIdentity
      ? `Đổi tài khoản IAM — ${portal.label}`
      : `Đăng nhập ${portal.label}`;
    return openExternalOrPortalUrl(targetUrl, {
      mode: 'login',
      title: title || defaultTitle,
      pageWindow,
    });
  }

  function openPortCleanLogin(fallbackUrl = '', title = 'Đăng nhập Port (ẩn danh)') {
    return openPortalCleanLogin('port', {
      fallbackUrl,
      title,
      clearIamIdentity: false,
    });
  }

  function syncSessionPillOrRenderMain() {
    const pillEl = mainLayer.querySelector('.ri-status-pill');
    if (pillEl) {
      const displayState = state.iamSyncing ? 'checking' : state.sessionStatus.state;
      const displayLabel = state.iamSyncing
        ? state.iamSyncText || 'Đang đồng bộ IAM…'
        : state.sessionStatus.label;
      pillEl.setAttribute('data-state', displayState);
      pillEl.title = state.sessionStatus.detail || 'Bấm để kiểm tra lại phiên IAM';
      const labelSpan = pillEl.querySelector('span:last-child');
      if (labelSpan) {
        labelSpan.textContent = displayLabel;
      }
      return;
    }
    renderMain();
  }

  async function runUnifiedIamSync({ skipHost = '', announceResult = true } = {}) {
    if (state.iamSyncing || !canWarmPortalSession()) {
      return null;
    }
    state.iamSyncing = true;
    state.iamSyncText = 'Đồng bộ IAM…';
    syncSessionPillOrRenderMain();

    let report = null;
    try {
      report = await syncIamSsoSessions({
        targets: IAM_SSO_TARGETS,
        skipHost,
        force: true,
        afterTarget: async (target) => {
          if (target.id === 'port') {
            const boot = await bootstrapMvcPortSession();
            if (!boot || !boot.ok) {
              return {
                ok: false,
                status: 'needs_login',
                loginUrl: (boot && boot.loginUrl) || PORT_ENDPOINTS.oidcPromptLogin,
              };
            }
            return { ok: true };
          }
          return null;
        },
        onProgress: ({ index, total }) => {
          state.iamSyncText = `Đồng bộ IAM (${index}/${total})…`;
          syncSessionPillOrRenderMain();
        },
      });
    } finally {
      state.iamSyncing = false;
      state.iamSyncText = '';
    }

    await refreshSessionStatus();

    if (announceResult && report) {
      const okLabels = report.okTargets.map((t) => t.label);
      const needsLogin = report.needsLoginTargets;
      const offline = report.offlineTargets;

      if (needsLogin.length === 0 && offline.length === 0) {
        state.result = {
          status: 'ok',
          title: 'Đã đồng bộ IAM cho tất cả cổng',
          message: `Đăng nhập 1 lần hoàn tất. Đã sẵn sàng: ${okLabels.join(', ')}.`,
        };
      } else if (okLabels.length > 0) {
        const parts = [`Đã sẵn sàng: ${okLabels.join(', ')}.`];
        if (needsLogin.length > 0) {
          parts.push(
            `${needsLogin.map((t) => t.label).join(', ')} yêu cầu xác nhận Azure AD thêm 1 chạm khi mở.`
          );
        }
        if (offline.length > 0) {
          parts.push(
            `Chưa chạm tới được (kiểm tra VPN): ${offline.map((t) => t.label).join(', ')}.`
          );
        }
        state.result = {
          status: 'ok',
          title: `Đã đồng bộ ${okLabels.length}/${report.results.length} cổng IAM`,
          message: parts.join(' '),
          loginUrl: needsLogin.length > 0 ? needsLogin[0].loginUrl || needsLogin[0].url : '',
          showLoginBtn: needsLogin.length > 0,
        };
      } else {
        const parts = ['Phiên IAM (Azure AD) chưa sẵn sàng để đồng bộ.'];
        if (offline.length > 0) {
          parts.push(
            `Không chạm tới được (kiểm tra VPN): ${offline.map((t) => t.label).join(', ')}.`
          );
        }
        state.result = {
          status: 'iam_expired',
          title: 'Chưa hoàn tất đăng nhập IAM',
          message: parts.join(' '),
          loginUrl:
            needsLogin.length > 0
              ? needsLogin[0].loginUrl || needsLogin[0].url
              : getUnifiedIamLoginUrl(),
        };
      }
      renderMain();
    }
    return report;
  }

  function openFptInternalLoginGate() {
    return openExternalOrPortalUrl(PORTALS.inside.url, {
      mode: 'login',
      title: 'Đăng nhập nội bộ FPT (IAM)',
      pageWindow,
    });
  }

  async function bootstrapAndroidAuthGate({
    autoOpenLogin = false,
    allowSsoWarmup = true,
  } = {}) {
    if (!standalone || !isAndroidAppEnv()) {
      state.authGate = 'unlocked';
      return;
    }

    state.authGate = 'checking';
    state.authGateDetail = 'Đang kiểm tra phiên đăng nhập cổng nội bộ FPT…';
    renderMain();

    const checked = await checkPortalSession(PORTALS.inside, { allowSsoWarmup });
    if (checked.state === 'ok') {
      state.authGate = 'unlocked';
      state.authGateReason = '';
      state.authGateDetail = '';
      state.authGateAutoOpened = false;
      state.sessionStatus = checked;
      render();
      if (state.activePortalId !== 'inside') {
        refreshSessionStatus();
      }
      return;
    }

    state.sessionStatus = checked;
    state.authGate = 'locked';
    if (checked.state === 'iam_expired') {
      state.authGateReason = 'iam_expired';
      state.authGateDetail =
        checked.detail || 'Chưa có phiên đăng nhập trên cổng nội bộ FPT.';
      render();
      if (autoOpenLogin && !state.authGateAutoOpened) {
        state.authGateAutoOpened = true;
        openFptInternalLoginGate();
      }
      return;
    }

    state.authGateReason = 'offline';
    state.authGateDetail =
      checked.detail || 'Chưa chạm tới được inside.fpt.net. Hãy bật VPN công ty.';
    render();
  }

  function handleAndroidLogout({ openLoginAfter = false } = {}) {
    clearWarmSessionCache();
    if (
      typeof window !== 'undefined' &&
      window.RemoteInsideNative &&
      typeof window.RemoteInsideNative.clearSessionCookies === 'function'
    ) {
      window.RemoteInsideNative.clearSessionCookies();
    }
    state.appMenuOpen = false;
    resetConfirmState();
    state.result = null;
    state.isolatedLoginPortalId = '';
    state.menuSwitchAccountMode = false;
    state.authGateSyncing = false;
    state.authGateAutoOpened = false;
    if (standalone && isAndroidAppEnv()) {
      state.authGate = 'locked';
      state.authGateReason = 'logged_out';
      state.authGateDetail =
        'Đã xóa sạch cookie & phiên cũ. Hãy đăng nhập bằng tài khoản FPT của bạn.';
      state.sessionStatus = {
        state: 'iam_expired',
        label: 'Cần đăng nhập IAM',
        loginUrl: PORTALS.inside.url,
        detail: 'Đã đăng xuất khỏi phiên cũ.',
      };
    } else {
      state.result = {
        status: 'ok',
        title: 'Đã xóa cookie phiên đăng nhập',
        message:
          'Cookie phiên IAM/Port trên ứng dụng đã được làm sạch. Khi cần thao tác lại, hãy mở đăng nhập IAM mới.',
      };
    }
    render();
    if (openLoginAfter && standalone && isAndroidAppEnv()) {
      state.authGateAutoOpened = true;
      setTimeout(() => {
        openFptInternalLoginGate();
      }, 150);
    }
  }

  async function refreshSessionStatus() {
    const portal = PORTALS[state.activePortalId];
    if (!isUserscriptEnv()) {
      state.sessionStatus = {
        state: 'demo',
        label: 'Chế độ xem thử',
        loginUrl: portal.url,
        detail: 'Đang chạy mô phỏng cục bộ (chưa gắn Tampermonkey).',
      };
      syncSessionPillOrRenderMain();
      return;
    }

    state.sessionStatus = {
      state: 'checking',
      label: 'Đang kiểm tra…',
      loginUrl: portal.url,
      detail: '',
    };
    syncSessionPillOrRenderMain();
    const checkUrlOverride =
      portal.id === 'port' && portal.sessionCheckUrl
        ? buildPortUrl(portal.sessionCheckUrl)
        : '';
    let checked = await checkPortalSession(portal, { checkUrlOverride });
    if (portal.id === 'port' && checked.state === 'iam_expired') {
      const boot = await bootstrapMvcPortSession();
      if (boot && boot.ok) {
        checked = {
          state: 'ok',
          label: 'IAM ổn',
          loginUrl: portal.loginUrl || portal.url,
          detail: 'Đã tự động kích hoạt và kết nối tốt tới port.fpt.net (FTTH NEW).',
        };
      } else if (isLoggedInPortHost()) {
        checked.label = 'Chưa bật FTTH NEW';
        checked.detail =
          'Bạn đã vào port.fpt.net nhưng FTTH NEW (mvcport.fpt.net) chưa kích hoạt. Bấm menu trái: FTTH NEW → Hợp đồng → Tìm kiếm 1 lần rồi bấm lại vào ô trạng thái này.';
      } else {
        checked.loginUrl = (boot && boot.loginUrl) || portal.loginUrl || portal.url;
      }
    }
    if (state.activePortalId === portal.id) {
      state.sessionStatus = checked;
      syncSessionPillOrRenderMain();
    }
  }

  function setContractValue(val) {
    if (isAnyTicketWriteBusy() || state.isRunning) return;
    state.contractInput = normalizeContractId(val);
    if (
      state.maintUrgentReplyPreview &&
      normalizeContractId(state.maintUrgentReplyPreview.contract || '') !== state.contractInput
    ) {
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = '';
    }
    if (
      state.maintDemarcationPreview &&
      normalizeContractId(state.maintDemarcationPreview.contract || '') !== state.contractInput
    ) {
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError = '';
    }
    if (
      state.maintAppointmentPreview &&
      normalizeContractId(state.maintAppointmentPreview.contract || '') !== state.contractInput
    ) {
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError = '';
    }
    if (
      state.maintPriorityPreview &&
      normalizeContractId(state.maintPriorityPreview.contract || '') !== state.contractInput
    ) {
      state.maintPriorityPreview = null;
      state.maintPriorityPreviewError = '';
    }
    setState(STORAGE_KEYS.LAST_CONTRACT, state.contractInput);
    render();
  }

  async function handlePasteContract() {
    if (isAnyTicketWriteBusy() || state.isRunning) return;
    const startGen = Number(state.confirmGeneration) || 0;
    const startInput = String(state.contractInput || '');
    const canApplyPaste = () =>
      !isAnyTicketWriteBusy() &&
      !state.isRunning &&
      !state.confirmAction &&
      (Number(state.confirmGeneration) || 0) === startGen &&
      String(state.contractInput || '') === startInput;
    try {
      if (
        isAndroidAppEnv() &&
        typeof window !== 'undefined' &&
        window.RemoteInsideNative &&
        typeof window.RemoteInsideNative.readClipboardAsync === 'function'
      ) {
        const asyncText = await readNativeClipboardAsync();
        if (!canApplyPaste()) return;
        const asyncCleaned = normalizeContractId(asyncText);
        if (asyncCleaned) {
          setContractValue(asyncCleaned);
          return;
        }
      }
      if (
        isAndroidAppEnv() &&
        typeof window !== 'undefined' &&
        window.RemoteInsideNative &&
        typeof window.RemoteInsideNative.readClipboard === 'function'
      ) {
        const nativeText = window.RemoteInsideNative.readClipboard();
        if (!canApplyPaste()) return;
        const nativeCleaned = normalizeContractId(nativeText);
        if (nativeCleaned) {
          setContractValue(nativeCleaned);
          return;
        }
      }
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (!canApplyPaste()) return;
        const cleaned = normalizeContractId(text);
        if (cleaned) {
          setContractValue(cleaned);
          return;
        }
      }
      if (!canApplyPaste()) return;
      state.result = {
        status: 'warn',
        title: 'Chưa dán được tự động',
        message: 'Trình duyệt đang chặn đọc bộ nhớ tạm. Bạn chạm trực tiếp vào ô Mã hợp đồng rồi chọn Dán nhé.',
      };
      render();
    } catch {
      if (!canApplyPaste()) return;
      state.result = {
        status: 'warn',
        title: 'Chưa dán được tự động',
        message: 'Bạn chạm trực tiếp vào ô Mã hợp đồng rồi chọn Dán nhé.',
      };
      render();
    }
  }

  function resetDeployModalState() {
    activeDeployOpToken = 0;
    state.deployTab = 'overview';
    state.deployLoading = false;
    state.deployError = '';
    state.deployLoginUrl = '';
    state.deployLoginLabel = '';
    state.deployNotice = '';
    state.deployNoticeTone = 'info';
    state.deployTicketUrl = '';
    state.deployHash = '';
    state.deployGrant = '';
    state.deploySummary = null;
    state.deployDataFilter = [];
    state.deployEquipments = { importItems: [], revokeItems: [], macCount: 0 };
    state.deployPayment = null;
    state.deployModemMetrics = null;
    state.deployPhonesLoading = false;
    state.deployPhonesLoaded = false;
    state.deployPhonesError = '';
    state.deployPhones = [];
    state.deployRevealedPhones = {};
    state.deployRevealingToken = '';
    state.deployEditingPhoneToken = '';
    state.deployEditingPhoneValue = '';
    state.deployEContractsLoading = false;
    state.deployEContractsLoaded = false;
    state.deployEContractsError = '';
    state.deployEContracts = [];
    state.deployOutDoorReUsed = '0';
    state.deployReasonDelay = '0';
    state.deployDescriptionRD = '';
    state.deployReasonHiFPT = '0';
    state.deployNotCompleteWifi = '0';
    state.deployReasonUnuseCapLan = '0';
    state.deployBusyAction = '';
    state.deployArmedAction = '';
    state.deployExtrasSeq = (Number(state.deployExtrasSeq) || 0) + 1;
    state.deployReassignSeq = (Number(state.deployReassignSeq) || 0) + 1;
    state.deployEquipSeq = (Number(state.deployEquipSeq) || 0) + 1;
    state.deployPaySeq = (Number(state.deployPaySeq) || 0) + 1;
    state.deployMetricsSeq = (Number(state.deployMetricsSeq) || 0) + 1;
    state.deployRevealSeq = (Number(state.deployRevealSeq) || 0) + 1;
    state.deployAttrInfo = null;
    state.deployAttrLoading = false;
    state.deployAttrSeq = (Number(state.deployAttrSeq) || 0) + 1;
    state.deployLookupKind = 'discussion';
    state.deployLookupLoading = false;
    state.deployLookupError = '';
    state.deployLookupData = {};
    state.deployLookupSeq = (Number(state.deployLookupSeq) || 0) + 1;
    state.deployEquipLookupKind = '';
    state.deployEquipLookupLoading = false;
    state.deployEquipLookupError = '';
    state.deployEquipLookupData = {};
    state.deployEquipLookupSeq = (Number(state.deployEquipLookupSeq) || 0) + 1;
    state.deployUserInfo = null;
    state.deployReassignLoading = false;
    state.deployReassignError = '';
    state.deployReassignLocationId = '';
    state.deployReassignPartnerData = null;
    state.deployReassignPartnerId = '';
    state.deployReassignBlockId = '';
    state.deployReassignEmpCode = '';
    state.deployReassignReasonId = '';
    state.deployReassignSearch = '';
  }

  function resetMaintModalState() {
    activeMaintOpToken = 0;
    state.maintTab = 'overview';
    state.maintLoading = false;
    state.maintError = '';
    state.maintLoginUrl = '';
    state.maintLoginLabel = '';
    state.maintNotice = '';
    state.maintNoticeTone = 'info';
    state.maintHash = '';
    state.maintFoxUrl = '';
    state.maintPartnerUrl = '';
    state.maintContract = null;
    state.maintUserInfo = null;
    state.maintPermissions = null;
    state.maintComboConfig = [];
    state.maintTicketStatusCfg = null;
    state.maintCatalogInit = null;
    state.maintContractProducts = [];
    state.maintTickets = [];
    state.maintTicket = null;
    state.maintMaterials = { lstUse: [], lstReturn: [], cameraCloudSummary: null };
    state.maintEditUse = [];
    state.maintEditReturn = [];
    state.maintMatCatalogLoading = false;
    state.maintMatCatalogLoaded = false;
    state.maintMatCatalogError = '';
    state.maintEquipInfos = [];
    state.maintEquipSearchUse = '';
    state.maintEquipPickUse = '';
    state.maintEquipQtyUse = '1';
    state.maintEquipSearchRet = '';
    state.maintEquipPickRet = '';
    state.maintEquipQtyRet = '1';
    state.maintMacPartners = [];
    state.maintMacUseds = [];
    state.maintCamHistory = [];
    state.maintModemCallerId = '';
    state.maintInitAndErrors = [];
    state.maintExportCatalog = [];
    state.maintErrorCatalog = null;
    state.maintErrorCatalogLoading = false;
    state.maintErrorCatalogError = '';
    state.maintMatCatalogSeq = (Number(state.maintMatCatalogSeq) || 0) + 1;
    state.maintErrCatalogSeq = (Number(state.maintErrCatalogSeq) || 0) + 1;
    state.maintDetailSeq = (Number(state.maintDetailSeq) || 0) + 1;
    state.maintLookupKind = 'appointment';
    state.maintLookupLoading = false;
    state.maintLookupError = '';
    state.maintLookupData = {};
    state.maintLookupSeq = (Number(state.maintLookupSeq) || 0) + 1;
    state.maintExtendsData = null;
    state.maintExtendsLoading = false;
    state.maintExtendsSeq = (Number(state.maintExtendsSeq) || 0) + 1;
    state.maintEmpInfoData = null;
    state.maintEmpInfoLoading = false;
    state.maintEmpInfoError = '';
    state.maintEmpInfoSeq = (Number(state.maintEmpInfoSeq) || 0) + 1;
    state.maintBbntOpening = false;
    state.maintUrgentReplyDraft = null;
    state.maintUrgentReplyPreview = null;
    state.maintUrgentPreviewError = '';
    maintUrgentComposerRenderSeq += 1;
    state.maintDemarcationDraft = null;
    state.maintDemarcationPreview = null;
    state.maintDemarcationPreviewError = '';
    maintDemarcationComposerRenderSeq += 1;
    state.maintAppointmentDraft = null;
    state.maintAppointmentPreview = null;
    state.maintAppointmentPreviewError = '';
    maintAppointmentComposerRenderSeq += 1;
    state.maintPriorityPreview = null;
    state.maintPriorityPreviewError = '';
    maintPriorityComposerRenderSeq += 1;
    state.maintErrServiceCode = '';
    state.maintErrInitCode = '';
    state.maintErrElementCode = '';
    state.maintErrReasonCode = '';
    state.maintErrProcCode = '';
    state.maintEditErrors = [];
    state.maintDiscussions = [];
    state.maintNoteCode = MAINT_DISCUSSION_CODES.TICKET_NOTE;
    state.maintNoteDraft = '';
    state.maintReimbursementStatus = 0;
    state.maintBbntRecords = [];
    state.maintRepName = '';
    state.maintRepRelation = '';
    state.maintRepPhone = '';
    state.maintUrgent = '';
    state.maintNonSetHiFpt = '';
    state.maintReasonInCable = '';
    state.maintReasonMyBao = '';
    state.maintLink1 = '';
    state.maintLink2 = '';
    state.maintLengthLink = '0';
    state.maintTargetStatus = '1';
    state.maintBusyKey = '';
    state.maintArmedAction = '';
  }

  let recallStaffSearchTimer = null;
  let recallStaffSearchSeq = 0;

  function cancelPendingRecallStaffSearch() {
    if (recallStaffSearchTimer) {
      clearTimeout(recallStaffSearchTimer);
      recallStaffSearchTimer = null;
    }
    recallStaffSearchSeq += 1;
  }

  function resetRecallModalState() {
    cancelPendingRecallStaffSearch();
    state.recallLoading = false;
    state.recallProgress = '';
    state.recallError = '';
    state.recallLoginUrl = '';
    state.recallStatus = '';
    state.recallMode = '';
    state.recallNotice = '';
    state.recallNoticeTone = 'info';
    state.recallSnapshot = null;
    state.recallContractMismatch = false;
    state.recallNoteInput = '';
    state.recallArmedCreate = false;
    state.recallReturnPending = false;
    state.recallReturnLabel = '';
    state.recallStaffEdit = null;
    state.recallLastStaff = '';
  }

  function resetEquipDebtModalState() {
    state.equipDebtLoading = false;
    state.equipDebtProgress = '';
    state.equipDebtError = '';
    state.equipDebtLoginUrl = '';
    state.equipDebtStatus = '';
    state.equipDebtMode = '';
    state.equipDebtNotice = '';
    state.equipDebtNoticeTone = 'info';
    state.equipDebtDataset = null;
    state.equipDebtHasTab = false;
    state.equipDebtTabActive = false;
    state.equipDebtHasViewBtn = false;
    state.equipDebtHasReportMenu = false;
    state.equipDebtFilterMissing = false;
    state.equipDebtFilterEditOpen = false;
    state.equipDebtFilterBusy = false;
    state.equipDebtDraftRegion = '';
    state.equipDebtDraftProvince = '';
    state.equipDebtDraftPartner = '';
    state.equipDebtRegionOpts = [];
    state.equipDebtProvinceOpts = [];
    state.equipDebtPartnerOpts = [];
    state.equipDebtSavedFilter = null;
    state.equipDebtViewMode = 'by_material';
    state.equipDebtGroup = '';
    state.equipDebtOnlyNonZero = true;
    state.equipDebtSearch = '';
    state.equipDebtSelectedKey = '';
    state.equipDebtSort = 'qty_desc';
    state.equipDebtSelectedStaff = '';
  }

  function resetPartnerEquipModalState() {
    partnerEquipScopeSeq += 1;
    partnerEquipRosterSeq += 1;
    partnerEquipDebtSeq += 1;
    state.partnerEquipScopeLoading = false;
    state.partnerEquipScopeError = '';
    state.partnerEquipScopeStatus = '';
    state.partnerEquipScope = null;
    state.partnerEquipScopeOpen = false;
    state.partnerEquipLocationId = 0;
    state.partnerEquipPartnerId = 0;
    state.partnerEquipBlockId = 0;
    state.partnerEquipRosterLoading = false;
    state.partnerEquipRosterError = '';
    state.partnerEquipRoster = [];
    state.partnerEquipStaffSearch = '';
    state.partnerEquipSelectedAccount = '';
    state.partnerEquipSelectedEmpCode = '';
    state.partnerEquipSelectedBlockName = '';
    state.partnerEquipDebtLoading = false;
    state.partnerEquipDebtError = '';
    state.partnerEquipDebtStatus = '';
    state.partnerEquipDebtMode = '';
    state.partnerEquipDebtLoginUrl = '';
    state.partnerEquipDebtData = null;
    state.partnerEquipConditionFilter = 'all';
    state.partnerEquipItemSearch = '';
    state.partnerEquipExpandedIds = {};
    state.partnerEquipNotice = '';
    state.partnerEquipNoticeTone = 'info';
  }

  function resetRadiusModalState() {
    state.radiusLoading = false;
    state.radiusError = '';
    state.radiusLoginUrl = '';
    state.radiusRecord = null;
    state.radiusNatStatus = '1';
    state.radiusNatNote = '';
    state.radiusIpv6Status = RADIUS_IPV6_STATUS.RULE;
    state.radiusIpv6Note = '';
    state.radiusKillSession = true;
    state.radiusPresetApplied = '';
  }

  function resetConfirmState() {
    activeDeployOpToken = 0;
    activeMaintOpToken = 0;
    state.confirmAction = null;
    state.confirmGeneration = (Number(state.confirmGeneration) || 0) + 1;
    state.modemReqSeq = (Number(state.modemReqSeq) || 0) + 1;
    state.boxReqSeq = (Number(state.boxReqSeq) || 0) + 1;
    state.oltInitReqSeq = (Number(state.oltInitReqSeq) || 0) + 1;
    state.oltListReqSeq = (Number(state.oltListReqSeq) || 0) + 1;
    state.oltContractReqSeq = (Number(state.oltContractReqSeq) || 0) + 1;
    state.killReqSeq = (Number(state.killReqSeq) || 0) + 1;
    state.portContextReqSeq = (Number(state.portContextReqSeq) || 0) + 1;
    state.portBranchReqSeq = (Number(state.portBranchReqSeq) || 0) + 1;
    state.portPopReqSeq = (Number(state.portPopReqSeq) || 0) + 1;
    state.portConboxReqSeq = (Number(state.portConboxReqSeq) || 0) + 1;
    state.portSlotReqSeq = (Number(state.portSlotReqSeq) || 0) + 1;
    state.portHistoryReqSeq = (Number(state.portHistoryReqSeq) || 0) + 1;
    state.radiusReqSeq = (Number(state.radiusReqSeq) || 0) + 1;
    state.deployReqSeq = (Number(state.deployReqSeq) || 0) + 1;
    state.deployExtrasSeq = (Number(state.deployExtrasSeq) || 0) + 1;
    state.deployReassignSeq = (Number(state.deployReassignSeq) || 0) + 1;
    state.deployEquipSeq = (Number(state.deployEquipSeq) || 0) + 1;
    state.deployPaySeq = (Number(state.deployPaySeq) || 0) + 1;
    state.deployMetricsSeq = (Number(state.deployMetricsSeq) || 0) + 1;
    state.deployRevealSeq = (Number(state.deployRevealSeq) || 0) + 1;
    state.deployAttrInfo = null;
    state.deployAttrLoading = false;
    state.deployAttrSeq = (Number(state.deployAttrSeq) || 0) + 1;
    state.deployLookupKind = 'discussion';
    state.deployLookupLoading = false;
    state.deployLookupError = '';
    state.deployLookupData = {};
    state.deployLookupSeq = (Number(state.deployLookupSeq) || 0) + 1;
    state.deployEquipLookupKind = '';
    state.deployEquipLookupLoading = false;
    state.deployEquipLookupError = '';
    state.deployEquipLookupData = {};
    state.deployEquipLookupSeq = (Number(state.deployEquipLookupSeq) || 0) + 1;
    state.maintReqSeq = (Number(state.maintReqSeq) || 0) + 1;
    state.maintMatCatalogSeq = (Number(state.maintMatCatalogSeq) || 0) + 1;
    state.maintErrCatalogSeq = (Number(state.maintErrCatalogSeq) || 0) + 1;
    state.maintDetailSeq = (Number(state.maintDetailSeq) || 0) + 1;
    state.maintLookupKind = 'appointment';
    state.maintLookupLoading = false;
    state.maintLookupError = '';
    state.maintLookupData = {};
    state.maintLookupSeq = (Number(state.maintLookupSeq) || 0) + 1;
    state.maintExtendsData = null;
    state.maintExtendsLoading = false;
    state.maintExtendsSeq = (Number(state.maintExtendsSeq) || 0) + 1;
    state.maintEmpInfoData = null;
    state.maintEmpInfoLoading = false;
    state.maintEmpInfoError = '';
    state.maintEmpInfoSeq = (Number(state.maintEmpInfoSeq) || 0) + 1;
    state.maintBbntOpening = false;
    state.maintUrgentReplyDraft = null;
    state.maintUrgentReplyPreview = null;
    state.maintUrgentPreviewError = '';
    maintUrgentComposerRenderSeq += 1;
    state.maintDemarcationDraft = null;
    state.maintDemarcationPreview = null;
    state.maintDemarcationPreviewError = '';
    maintDemarcationComposerRenderSeq += 1;
    state.maintAppointmentDraft = null;
    state.maintAppointmentPreview = null;
    state.maintAppointmentPreviewError = '';
    maintAppointmentComposerRenderSeq += 1;
    state.maintPriorityPreview = null;
    state.maintPriorityPreviewError = '';
    maintPriorityComposerRenderSeq += 1;
    state.confirmNewMac = '';
    state.modemLoading = false;
    state.modemError = '';
    state.modemLoginUrl = '';
    state.modemInfo = null;
    state.boxTab = 'replace';
    state.boxLoading = false;
    state.boxError = '';
    state.boxLoginUrl = '';
    state.boxItems = [];
    state.boxSelectedMac = '';
    state.boxNewMac = '';
    state.boxLogLoading = false;
    state.boxLogError = '';
    state.boxLogs = [];
    state.oltLoading = false;
    state.oltError = '';
    state.oltLoginUrl = '';
    state.oltLocations = [];
    state.oltLocationId = '';
    state.oltList = [];
    state.oltSearch = '';
    state.oltSelectedId = '';
    state.oltPorts = [];
    state.oltSelectedPorts = [];
    state.oltShowAllPorts = false;
    state.oltContractLoading = false;
    state.oltContractObjId = '';
    state.oltContractError = '';
    state.oltConnOpen = true;
    state.oltConnManualOpen = false;
    state.oltDetectedInfo = null;
    state.oltAutoMatched = false;
    state.oltUserTouched = false;
    state.killLoading = false;
    state.killError = '';
    state.killLoginUrl = '';
    state.killSessions = [];
    state.killArmedObjId = '';
    state.bypassTab = 'create';
    state.bypassLoading = false;
    state.bypassError = '';
    state.bypassLoginUrl = '';
    state.bypassMeta = null;
    state.bypassChoice = 'Hợp đồng';
    state.bypassContract = '';
    state.bypassAcc = '';
    state.bypassType = 'Bo Gong Tam va Phai Xu Ly Gong Lai';
    state.bypassContent = '';
    state.bypassSearchQuery = '';
    state.bypassRows = [];
    state.bypassSelectedKey = '';
    state.bypassEditAcc = '';
    state.bypassEditType = '';
    state.bypassEditContent = '';
    state.bypassArmedDelete = '';
    state.portModalLoading = false;
    state.portModalError = '';
    state.portModalLoginUrl = '';
    state.portRecordMode = '';
    state.portDetail = null;
    state.portDetailWarn = '';
    state.portTypeContract = '3';
    state.portCardNumber = '1';
    state.portDescription = '';
    state.portLocations = [];
    state.portLocationId = '';
    state.portBranches = [];
    state.portBranchId = '';
    state.portPops = [];
    state.portPopId = '';
    state.portPopSearch = '';
    state.portConboxes = [];
    state.portConboxId = '';
    state.portConboxSearch = '';
    state.portSlotsLoading = false;
    state.portSlots = [];
    state.portSelectedPortId = '';
    state.portSelectedPortLabel = '';
    state.portCascadeLoading = false;
    state.portHistoryOpen = false;
    state.portHistoryLoading = false;
    state.portHistoryError = '';
    state.portHistoryRows = [];
    resetDeployModalState();
    resetMaintModalState();
    if (state.recallStaffEdit && state.recallMode !== 'demo') {
      closeRecallStaffEditor({
        pageDocument,
        pageLocation: pageWindow ? pageWindow.location : null,
      }).catch(() => {});
    }
    resetRecallModalState();
    resetEquipDebtModalState();
    resetPartnerEquipModalState();
    resetRadiusModalState();
  }

  function applyDetectedOltToModal() {
    if (!state.oltDetectedInfo || state.oltUserTouched || state.oltList.length === 0) {
      return;
    }
    const matched = findMatchingOltOption(state.oltList, state.oltDetectedInfo.oltPop);
    if (!matched) {
      state.oltAutoMatched = false;
      return;
    }

    state.oltSelectedId = matched.id;
    state.oltSearch = '';
    state.oltAutoMatched = true;
    state.oltShowAllPorts = isExtendedPortOlt(matched.name);

    const detectedPort = String(state.oltDetectedInfo.port || '').trim();
    if (detectedPort) {
      const portsSrc =
        state.oltPorts.length > 0
          ? state.oltPorts
          : Array.from({ length: 16 }, (_, idx) => ({
              value: String(idx + 1),
              label: `Port ${idx + 1}`,
              isType2: idx + 1 > 8,
            }));
      const matchedPort = portsSrc.find(
        (p) =>
          String(p.value).trim() === detectedPort ||
          (Number.isFinite(Number(p.value)) &&
            Number.isFinite(Number(detectedPort)) &&
            Number(p.value) === Number(detectedPort))
      );
      if (matchedPort) {
        state.oltSelectedPorts = [matchedPort.value];
        if (matchedPort.isType2) {
          state.oltShowAllPorts = true;
        }
      }
    }
  }

  if (pageWindow && typeof pageWindow.addEventListener === 'function') {
    pageWindow.addEventListener('message', (event) => {
      if (
        event.origin !== 'http://radius-portal.fpt.net' &&
        event.origin !== 'https://radius-portal.fpt.net'
      ) {
        return;
      }
      const data = event.data;
      if (!data || data.type !== 'RI_RADIUS_OLT_INFO' || !data.oltPop) {
        return;
      }
      const saved = setInsideOltHint(data.objId, data);
      if (
        state.confirmAction &&
        state.confirmAction.id === 'clear_osp' &&
        state.activePortalId === 'inside'
      ) {
        if (!data.objId || !state.oltContractObjId || String(data.objId) === String(state.oltContractObjId)) {
          const nextInfo = saved || {
            objId: String(data.objId || ''),
            oltPop: String(data.oltPop || ''),
            slot: String(data.slot || ''),
            port: String(data.port || ''),
            onu: String(data.onu || ''),
            ipOlt: String(data.ipOlt || ''),
          };
          if (isSameOltDetectedInfo(state.oltDetectedInfo, nextInfo)) {
            return;
          }
          state.oltDetectedInfo = nextInfo;
          applyDetectedOltToModal();
          if (!state.oltConnManualOpen) {
            state.oltConnOpen = false;
          }
          renderConfirm();
        }
      }
    });
  }

  async function loadKillSessionsForModal(contractId) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.killReqSeq) || 0) + 1;
    state.killReqSeq = reqSeq;
    const expectedContract = normalizeContractId(contractId || state.contractInput);
    state.killLoading = true;
    state.killError = '';
    state.killLoginUrl = '';
    state.killSessions = [];
    state.killArmedObjId = '';
    renderConfirm();

    try {
      const res = await fetchInsideOnlineSessions(contractId);
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'kill_session' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.killReqSeq) || 0) !== reqSeq ||
        (expectedContract && normalizeContractId(state.contractInput) !== expectedContract)
      ) {
        return;
      }
      state.killLoading = false;
      if (res.status === 'ok') {
        state.killSessions = Array.isArray(res.sessions) ? res.sessions : [];
      } else {
        state.killError = res.message || 'Không tải được danh sách phiên đang chạy.';
        state.killLoginUrl = res.loginUrl || '';
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'kill_session' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.killReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.killLoading = false;
      state.killError = err && err.message ? err.message : 'Lỗi tải danh sách phiên đang online.';
    }
    renderConfirm();
  }

  function getBypassRowKey(row, idx = 0) {
    return `${(row && row.contract) || ''}|${(row && row.date) || ''}|${idx}`;
  }

  function selectBypassRow(row, idx = 0) {
    if (!row) {
      state.bypassSelectedKey = '';
      state.bypassEditAcc = '';
      state.bypassEditType = '';
      state.bypassEditContent = '';
      state.bypassArmedDelete = '';
      return;
    }
    state.bypassSelectedKey = getBypassRowKey(row, idx);
    state.bypassEditAcc = row.accByPass || '';
    state.bypassEditType = row.flagByPass || 'Bo Gong';
    state.bypassEditContent = row.content || '';
    state.bypassArmedDelete = '';
  }

  async function runByPassSearchInModal(rawQuery) {
    const clean = String(rawQuery || '').trim();
    state.bypassSearchQuery = clean;
    state.bypassError = '';
    state.bypassArmedDelete = '';
    if (!clean) {
      state.bypassRows = [];
      selectBypassRow(null);
      renderConfirm();
      return;
    }
    state.bypassLoading = true;
    renderConfirm();
    try {
      const res = await searchInsideByPass(clean);
      if (!state.confirmAction || state.confirmAction.id !== 'bypass') {
        return;
      }
      state.bypassLoading = false;
      if (res.status === 'ok') {
        if (res.meta) state.bypassMeta = res.meta;
        state.bypassRows = Array.isArray(res.rows) ? res.rows : [];
        selectBypassRow(state.bypassRows[0] || null, 0);
      } else {
        state.bypassError = res.message || 'Không tra cứu được danh sách ByPass.';
        state.bypassLoginUrl = res.loginUrl || '';
      }
    } catch (err) {
      if (!state.confirmAction || state.confirmAction.id !== 'bypass') {
        return;
      }
      state.bypassLoading = false;
      state.bypassError = err && err.message ? err.message : 'Lỗi tra cứu CheckList ByPass.';
    }
    renderConfirm();
  }

  async function loadInsideByPassModal(contractId) {
    state.bypassLoading = true;
    state.bypassError = '';
    state.bypassLoginUrl = '';
    state.bypassTab = 'create';
    state.bypassChoice = 'Hợp đồng';
    state.bypassContract = contractId || '';
    state.bypassAcc = '';
    state.bypassType = 'Bo Gong Tam va Phai Xu Ly Gong Lai';
    state.bypassContent = '';
    state.bypassSearchQuery = contractId || '';
    state.bypassRows = [];
    selectBypassRow(null);
    renderConfirm();

    try {
      const metaRes = await fetchInsideByPassMeta();
      if (!state.confirmAction || state.confirmAction.id !== 'bypass') {
        return;
      }
      if (metaRes.status !== 'ok') {
        state.bypassLoading = false;
        state.bypassError = metaRes.message || 'Không tải được cấu hình CheckList ByPass.';
        state.bypassLoginUrl = metaRes.loginUrl || '';
        renderConfirm();
        return;
      }
      state.bypassMeta = metaRes.meta || null;

      if (contractId) {
        const searchRes = await searchInsideByPass(contractId);
        if (!state.confirmAction || state.confirmAction.id !== 'bypass') {
          return;
        }
        state.bypassLoading = false;
        if (searchRes.status === 'ok') {
          state.bypassRows = Array.isArray(searchRes.rows) ? searchRes.rows : [];
          selectBypassRow(state.bypassRows[0] || null, 0);
        } else {
          state.bypassError = searchRes.message || 'Không tra cứu được tình trạng ByPass hiện tại.';
          state.bypassLoginUrl = searchRes.loginUrl || '';
        }
      } else {
        state.bypassLoading = false;
      }
    } catch (err) {
      if (!state.confirmAction || state.confirmAction.id !== 'bypass') {
        return;
      }
      state.bypassLoading = false;
      state.bypassError = err && err.message ? err.message : 'Lỗi tải CheckList ByPass.';
    }
    renderConfirm();
  }

  function applyDeployTicketDraftFromSummary(summary) {
    const t = summary && summary.ticket ? summary.ticket : null;
    state.deployOutDoorReUsed = t ? String(t.outDoorReUsed ?? 0) : '0';
    state.deployReasonDelay = t ? String(t.reasonDelay ?? 0) : '0';
    state.deployDescriptionRD = t ? String(t.descriptionRd ?? '') : '';
    state.deployReasonHiFPT = t ? String(t.reasonHiFPT ?? 0) : '0';
    state.deployNotCompleteWifi = t ? String(t.notCompleteWifi ?? 0) : '0';
    state.deployReasonUnuseCapLan = t ? String(t.reasonUnuseCapLan ?? 0) : '0';
  }

  function buildDeployWriteSnapshot() {
    if (!state.confirmAction || state.confirmAction.id !== 'deploy_ticket') {
      return { ok: false, message: 'Cửa sổ phiếu triển khai đã đóng.' };
    }
    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    if (!summary || !ticket) {
      return { ok: false, message: 'Thiếu dữ liệu phiếu triển khai đang mở.' };
    }
    const loadedContract = normalizeContractId(summary.contract || '');
    const inputContract = normalizeContractId(state.contractInput || '');
    if (!loadedContract || !inputContract) {
      return { ok: false, status: 'contract_mismatch', message: 'Thiếu mã hợp đồng đang nhập hoặc mã hợp đồng xác thực trên phiếu triển khai.' };
    }
    if (loadedContract !== inputContract) {
      return {
        ok: false,
        status: 'contract_mismatch',
        message: `Bị chặn do lệch hợp đồng: đang nhập ${inputContract}, phiếu đang tải ${loadedContract}.`,
      };
    }
    const numObjId = ticketSafetyParseStrictInt(summary.objId);
    const numSupId = ticketSafetyParseStrictInt(ticket.supId);
    if (!ticketSafetyIsPositiveSafeInt(numObjId) || !ticketSafetyIsPositiveSafeInt(numSupId)) {
      return { ok: false, message: 'Thiếu ObjId hoặc SupId hợp lệ của phiếu triển khai.' };
    }
    if (ticket.objId !== undefined && ticket.objId !== null && ticketSafetyParseStrictInt(ticket.objId) !== numObjId) {
      return { ok: false, status: 'contract_mismatch', message: 'ObjId trên dòng phiếu triển khai không khớp ObjId hợp đồng.' };
    }
    const ticketRows = Array.isArray(summary.tickets) ? summary.tickets : [];
    const matchedRows = ticketRows.filter((t) => t && ticketSafetyParseStrictInt(t.supId) === numSupId);
    if (matchedRows.length !== 1) {
      return {
        ok: false,
        status: 'contract_mismatch',
        message: matchedRows.length > 1
          ? `Phát hiện nhiều phiếu triển khai trùng SupId ${numSupId}.`
          : `Không tìm thấy duy nhất phiếu triển khai SupId ${numSupId}.`,
      };
    }
    return {
      ok: true,
      snapshot: {
        gen: Number(state.confirmGeneration) || 0,
        reqSeq: Number(state.deployReqSeq) || 0,
        modalKind: 'deploy_ticket',
        contract: loadedContract,
        expectedContract: inputContract,
        objId: numObjId,
        supId: numSupId,
        depCode: String(ticket.depCode || ''),
        grant: String(state.deployGrant || ''),
        hash: String(state.deployHash || ''),
        ticketStatus: Number(ticket.status ?? 0),
        ticketStatusDesc: String(ticket.statusDesc || ''),
        ticketCopy: uiTicketClonePlain(ticket),
        draft: {
          outDoorReUsed: String(state.deployOutDoorReUsed ?? '0'),
          descriptionRD: String(state.deployDescriptionRD ?? ''),
          reasonDelay: String(state.deployReasonDelay ?? '0'),
          reasonHiFPT: String(state.deployReasonHiFPT ?? '0'),
          notCompleteWifi: String(state.deployNotCompleteWifi ?? '0'),
          reasonUnuseCapLan: String(state.deployReasonUnuseCapLan ?? '0'),
          editingPhoneValue: String(state.deployEditingPhoneValue ?? ''),
        },
      },
    };
  }

  function isDeploySnapshotCurrent(snap, expectedToken = 0) {
    if (!snap || !state.confirmAction || state.confirmAction.id !== 'deploy_ticket') return false;
    if ((Number(state.confirmGeneration) || 0) !== snap.gen) return false;
    if ((Number(state.deployReqSeq) || 0) !== snap.reqSeq) return false;
    if (expectedToken > 0 && activeDeployOpToken !== expectedToken) return false;
    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    if (!summary || !ticket) return false;
    const curLoaded = normalizeContractId(summary.contract || '');
    const curInput = normalizeContractId(state.contractInput || '');
    if (!curLoaded || !curInput || curLoaded !== snap.contract || curInput !== snap.contract) return false;
    if (ticketSafetyParseStrictInt(summary.objId) !== snap.objId) return false;
    if (ticketSafetyParseStrictInt(ticket.supId) !== snap.supId) return false;
    if (ticket.objId !== undefined && ticket.objId !== null && ticketSafetyParseStrictInt(ticket.objId) !== snap.objId) {
      return false;
    }
    const ticketRows = Array.isArray(summary.tickets) ? summary.tickets : [];
    const matchedRows = ticketRows.filter((t) => t && ticketSafetyParseStrictInt(t.supId) === snap.supId);
    return matchedRows.length === 1;
  }

  async function loadDeployExtrasForModal({ forceReload = false } = {}) {
    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    if (!summary || !summary.objId || !ticket || !ticket.supId) return;
    if (!forceReload && state.deployPhonesLoaded && state.deployEContractsLoaded) {
      return;
    }

    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.deployReqSeq) || 0;
    const expectedExtrasSeq = (Number(state.deployExtrasSeq) || 0) + 1;
    state.deployExtrasSeq = expectedExtrasSeq;
    const expectedObjId = ticketSafetyParseStrictInt(summary.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;
    const expectedContract = normalizeContractId(summary.contract || '');

    const stillSameContext = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployExtrasSeq) || 0) === expectedExtrasSeq &&
          state.deploySummary &&
          ticketSafetyParseStrictInt(state.deploySummary.objId) === expectedObjId &&
          normalizeContractId(state.deploySummary.contract || '') === expectedContract &&
          state.deploySummary.ticket &&
          ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) === expectedSupId
      );

    if (forceReload) {
      state.deployPhonesLoaded = false;
      state.deployEContractsLoaded = false;
    }
    state.deployPhonesLoading = true;
    state.deployPhonesError = '';
    state.deployEContractsLoading = true;
    state.deployEContractsError = '';
    renderConfirm();

    const grant = state.deployGrant || '';
    const needUserInfo = !state.deployUserInfo;
    let resultSummary = { ok: false, stale: true, eContractError: '' };
    try {
      const [phoneRes, recRes, userRes] = await Promise.all([
        fetchDeploymentPhones({
          contract: expectedContract,
          objId: expectedObjId,
          grant,
        }),
        fetchDeploymentEContracts({
          objId: expectedObjId,
          grant,
        }),
        needUserInfo ? fetchDeploymentUserInfo({ grant }).catch(() => null) : Promise.resolve(null),
      ]);
      if (!stillSameContext()) return { ok: false, stale: true };

      state.deployPhonesLoading = false;
      if (phoneRes.status === 'ok') {
        state.deployPhonesLoaded = true;
        state.deployPhones = Array.isArray(phoneRes.rows) ? phoneRes.rows : [];
      } else {
        state.deployPhonesLoaded = false;
        state.deployPhonesError = phoneRes.message || 'Không tải được danh sách SĐT User.';
      }

      state.deployEContractsLoading = false;
      if (recRes.status === 'ok') {
        state.deployEContractsLoaded = true;
        state.deployEContracts = Array.isArray(recRes.rows) ? recRes.rows : [];
      } else {
        state.deployEContractsLoaded = false;
        state.deployEContractsError = recRes.message || 'Không tải được Biên bản điện tử.';
      }

      if (needUserInfo && !state.deployUserInfo && userRes && userRes.status === 'ok' && userRes.userInfo) {
        state.deployUserInfo = userRes.userInfo;
      }

      resultSummary = {
        ok: phoneRes.status === 'ok' && recRes.status === 'ok',
        stale: false,
        eContractError: state.deployEContractsError || state.deployPhonesError || '',
      };
    } catch (err) {
      if (!stillSameContext()) return { ok: false, stale: true };
      state.deployPhonesLoading = false;
      state.deployEContractsLoading = false;
      const errMsg = ticketSafetySanitizeServerMessage(err && err.message, 'Lỗi tải SĐT & Biên bản điện tử.');
      state.deployPhonesError = errMsg;
      state.deployEContractsError = errMsg;
      resultSummary = { ok: false, stale: false, eContractError: errMsg };
    }
    renderConfirm();
    return resultSummary;
  }

  async function refreshDeployEquipmentsInModal() {
    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    if (!summary || !summary.objId || !ticket || !ticket.supId) return { ok: false, stale: true };
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.deployReqSeq) || 0;
    const expectedEquipSeq = (Number(state.deployEquipSeq) || 0) + 1;
    state.deployEquipSeq = expectedEquipSeq;
    const expectedObjId = ticketSafetyParseStrictInt(summary.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;
    const expectedContract = normalizeContractId(summary.contract || '');
    const stillSameEquipCtx = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployEquipSeq) || 0) === expectedEquipSeq &&
          state.deploySummary &&
          normalizeContractId(state.deploySummary.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.deploySummary.objId) === expectedObjId &&
          state.deploySummary.ticket &&
          ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) === expectedSupId
      );
    try {
      const eqRes = await fetchDeploymentEquipments({
        objId: expectedObjId,
        supId: expectedSupId,
        grant: state.deployGrant || '',
      });
      if (!stillSameEquipCtx()) {
        return { ok: false, stale: true };
      }
      if (eqRes && eqRes.status === 'ok' && eqRes.equipments) {
        state.deployEquipments = eqRes.equipments;
        return { ok: true };
      }
      return { ok: false, message: (eqRes && eqRes.message) || 'Không tải lại được danh sách thiết bị.' };
    } catch {
      if (!stillSameEquipCtx()) return { ok: false, stale: true };
      return { ok: false, message: 'Lỗi tải lại danh sách thiết bị.' };
    }
  }

  async function refreshDeployPaymentInModal() {
    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    if (!summary || !summary.objId || !ticket || !ticket.supId) return;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.deployReqSeq) || 0;
    const expectedPaySeq = (Number(state.deployPaySeq) || 0) + 1;
    state.deployPaySeq = expectedPaySeq;
    const expectedObjId = ticketSafetyParseStrictInt(summary.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;
    const expectedContract = normalizeContractId(summary.contract || '');
    try {
      const payRes = await fetchDeploymentPayment({
        objId: expectedObjId,
        supId: expectedSupId,
        grant: state.deployGrant || '',
      });
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'deploy_ticket' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.deployReqSeq) || 0) !== expectedReqSeq ||
        (Number(state.deployPaySeq) || 0) !== expectedPaySeq ||
        !state.deploySummary ||
        normalizeContractId(state.deploySummary.contract || '') !== expectedContract ||
        ticketSafetyParseStrictInt(state.deploySummary.objId) !== expectedObjId ||
        !state.deploySummary.ticket ||
        ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) !== expectedSupId
      ) {
        return;
      }
      if (payRes && payRes.status === 'ok') {
        state.deployPayment = payRes.paymentInfo || null;
      }
    } catch {
      // ignore non-critical payment reload error on view switch
    }
  }

  async function refreshDeployMetricsInModal() {
    if (isAnyTicketWriteBusy()) return;
    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    if (!summary || !summary.contract || !ticket) return;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.deployReqSeq) || 0;
    const expectedMetricsSeq = (Number(state.deployMetricsSeq) || 0) + 1;
    state.deployMetricsSeq = expectedMetricsSeq;
    const expectedContract = normalizeContractId(summary.contract);
    const expectedObjId = ticketSafetyParseStrictInt(summary.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;
    const stillSameMetricsCtx = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployMetricsSeq) || 0) === expectedMetricsSeq &&
          state.deploySummary &&
          normalizeContractId(state.deploySummary.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.deploySummary.objId) === expectedObjId &&
          state.deploySummary.ticket &&
          ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) === expectedSupId
      );
    state.deployNotice = 'Đang làm mới thông số kết nối NET…';
    state.deployNoticeTone = 'info';
    renderConfirm();
    try {
      const res = await fetchDeploymentModemMetrics({
        contract: expectedContract,
        grant: state.deployGrant || '',
      });
      if (!stillSameMetricsCtx()) return;
      if (res.status === 'ok' && res.data) {
        state.deployModemMetrics = res.data;
        state.deployNotice = 'Đã cập nhật thông số kết nối NET mới nhất.';
        state.deployNoticeTone = 'ok';
      } else {
        state.deployNotice = res.message || 'Không làm mới được thông số kết nối NET.';
        state.deployNoticeTone = 'error';
      }
    } catch {
      if (!stillSameMetricsCtx()) return;
      state.deployNotice = 'Không làm mới được thông số kết nối NET.';
      state.deployNoticeTone = 'error';
    }
    renderConfirm();
  }

  function applyDefaultDeployReassignSelection(partnerData, ticket) {
    const partners =
      partnerData && Array.isArray(partnerData.Partners) ? partnerData.Partners : [];
    const byDept =
      ticket && ticket.deptId ? findPartnerByDeptId(partners, ticket.deptId) : null;
    const byTicketPartner =
      !byDept && ticket && ticket.partnerId
        ? partners.find((p) => p && Number(p.Partner) === Number(ticket.partnerId))
        : null;
    const fallbackSingle =
      !byDept && !byTicketPartner && partners.length === 1 ? partners[0] : null;
    const chosenPartner = byDept || byTicketPartner || fallbackSingle || null;
    state.deployReassignPartnerId = chosenPartner ? String(chosenPartner.Partner) : '';

    if (chosenPartner) {
      const blocks = filterBlocksByPartner(partnerData, chosenPartner.Partner);
      let chosenBlock = null;
      if (ticket && ticket.blockId) {
        chosenBlock = blocks.find((b) => b && Number(b.Id) === Number(ticket.blockId)) || null;
      }
      if (!chosenBlock && ticket && ticket.blockDepName) {
        const targetName = String(ticket.blockDepName).trim().toLowerCase();
        chosenBlock =
          blocks.find(
            (b) => b && String(b.SubName || '').trim().toLowerCase() === targetName
          ) || null;
      }
      if (!chosenBlock && blocks.length === 1) {
        chosenBlock = blocks[0];
      }
      state.deployReassignBlockId = chosenBlock ? String(chosenBlock.Id) : '';
    } else {
      state.deployReassignBlockId = '';
    }
    state.deployReassignEmpCode = '';
  }

  async function loadDeployReassignData({ forceReload = false, locationIdOverride = '' } = {}) {
    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    if (!summary || !ticket) return;
    if (!forceReload && !locationIdOverride && state.deployReassignPartnerData) {
      return;
    }

    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.deployReqSeq) || 0;
    const expectedReassignSeq = (Number(state.deployReassignSeq) || 0) + 1;
    state.deployReassignSeq = expectedReassignSeq;
    const expectedContract = normalizeContractId(summary.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(summary.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;
    const frozenTicket = uiTicketClonePlain(ticket);
    const frozenSummary = { ...uiTicketClonePlain(summary), ticket: frozenTicket };

    const stillSameReassignContext = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployReassignSeq) || 0) === expectedReassignSeq &&
          state.deploySummary &&
          normalizeContractId(state.deploySummary.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.deploySummary.objId) === expectedObjId &&
          state.deploySummary.ticket &&
          ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) === expectedSupId
      );

    state.deployReassignLoading = true;
    state.deployReassignError = '';
    renderConfirm();

    const grant = state.deployGrant || '';
    try {
      let userInfo = state.deployUserInfo;
      if (!userInfo || forceReload) {
        const userRes = await fetchDeploymentUserInfo({ grant });
        if (!stillSameReassignContext()) return;
        if (userRes.status === 'ok' && userRes.userInfo) {
          userInfo = userRes.userInfo;
          state.deployUserInfo = userInfo;
        } else if (userRes.status === 'iam_expired') {
          state.deployReassignLoading = false;
          state.deployReassignError =
            userRes.message || 'Phiên đăng nhập FOX-ERP chưa sẵn sàng.';
          state.deployLoginUrl = userRes.loginUrl || DEPLOYMENT_ENDPOINTS.foxTicketPage;
          renderConfirm();
          return;
        }
      }

      const locs = userInfo && Array.isArray(userInfo.locations) ? userInfo.locations : [];
      const userLocId = userInfo ? userInfo.locationId : 0;
      const targetLocationId = locationIdOverride
        ? ticketSafetyParseStrictInt(locationIdOverride) || 0
        : Number(state.deployReassignLocationId || 0) ||
          resolveDefaultDeploymentLocationId(frozenTicket, frozenSummary, locs, userLocId);

      state.deployReassignLocationId = targetLocationId ? String(targetLocationId) : '';
      state.deployReassignPartnerData = null;
      state.deployReassignPartnerId = '';
      state.deployReassignBlockId = '';
      state.deployReassignEmpCode = '';

      const partnerRes = await fetchDeploymentPartnerData({
        locationId: targetLocationId,
        grant,
      });
      if (!stillSameReassignContext()) return;
      state.deployReassignLoading = false;

      if (partnerRes.status !== 'ok') {
        state.deployReassignError =
          partnerRes.message || 'Không tải được danh sách Đối tác / Tổ / KTV.';
        if (partnerRes.loginUrl) {
          state.deployLoginUrl = partnerRes.loginUrl;
        }
      } else {
        state.deployReassignPartnerData = partnerRes.partnerData || null;
        applyDefaultDeployReassignSelection(state.deployReassignPartnerData, frozenTicket);
      }
    } catch {
      if (!stillSameReassignContext()) return;
      state.deployReassignLoading = false;
      state.deployReassignError = 'Lỗi tải dữ liệu Phân tuyến KTV.';
    }
    renderConfirm();
  }

  async function switchDeployTicketSupId(nextSupId) {
    if (isAnyTicketWriteBusy()) return;
    const summary = state.deploySummary;
    if (!summary || !Array.isArray(summary.tickets)) return;
    const parsedSupId = ticketSafetyParseStrictInt(nextSupId);
    if (!ticketSafetyIsPositiveSafeInt(parsedSupId)) return;
    const matched = summary.tickets.filter(
      (t) => t && ticketSafetyParseStrictInt(t.supId) === parsedSupId
    );
    if (matched.length !== 1) return;
    const target = matched[0];
    if (summary.ticket && ticketSafetyParseStrictInt(summary.ticket.supId) === parsedSupId) return;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.deployReqSeq) || 0) + 1;
    state.deployReqSeq = reqSeq;
    state.deployExtrasSeq = (Number(state.deployExtrasSeq) || 0) + 1;
    state.deployReassignSeq = (Number(state.deployReassignSeq) || 0) + 1;
    state.deployEquipSeq = (Number(state.deployEquipSeq) || 0) + 1;
    state.deployPaySeq = (Number(state.deployPaySeq) || 0) + 1;
    state.deployMetricsSeq = (Number(state.deployMetricsSeq) || 0) + 1;
    state.deployRevealSeq = (Number(state.deployRevealSeq) || 0) + 1;
    state.deployAttrInfo = null;
    state.deployAttrLoading = false;
    state.deployAttrSeq = (Number(state.deployAttrSeq) || 0) + 1;
    state.deployLookupLoading = false;
    state.deployLookupError = '';
    state.deployLookupData = {};
    state.deployLookupSeq = (Number(state.deployLookupSeq) || 0) + 1;
    state.deployEquipLookupLoading = false;
    state.deployEquipLookupError = '';
    state.deployEquipLookupData = {};
    state.deployEquipLookupSeq = (Number(state.deployEquipLookupSeq) || 0) + 1;
    state.deployPhonesLoading = false;
    state.deployEContractsLoading = false;
    state.deployReassignLoading = false;
    state.deployEquipments = { importItems: [], revokeItems: [], macCount: 0 };
    state.deployPayment = null;
    state.deploySummary = { ...summary, ticket: target };
    state.deployNotice = '';
    state.deployArmedAction = '';
    state.deployEditingPhoneToken = '';
    state.deployEditingPhoneValue = '';
    state.deployReassignBlockId = '';
    state.deployReassignEmpCode = '';
    state.deployReassignReasonId = '';
    state.deployReassignSearch = '';
    applyDeployTicketDraftFromSummary(state.deploySummary);
    if (state.deployReassignPartnerData) {
      applyDefaultDeployReassignSelection(state.deployReassignPartnerData, target);
    }
    renderConfirm();
    await Promise.all([refreshDeployEquipmentsInModal(), refreshDeployPaymentInModal()]);
    if (
      !state.confirmAction ||
      state.confirmAction.id !== 'deploy_ticket' ||
      (Number(state.confirmGeneration) || 0) !== expectedGen ||
      (Number(state.deployReqSeq) || 0) !== reqSeq ||
      !state.deploySummary ||
      !state.deploySummary.ticket ||
      ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) !== parsedSupId
    ) {
      return;
    }
    if (state.deployTab === 'reassign' && !state.deployReassignPartnerData) {
      loadDeployReassignData({ forceReload: true });
      return;
    }
    if (state.deployTab === 'history') {
      loadDeployLookupSection(state.deployLookupKind || 'discussion', { forceReload: true });
      return;
    }
    if (state.deployTab === 'equipment' && state.deployEquipLookupKind) {
      loadDeployEquipLookupSection(state.deployEquipLookupKind, { forceReload: true });
      return;
    }
    renderConfirm();
  }

  /**
   * Nạp thông tin thuộc tính phiếu TK (chỉ đọc) với guard ngữ cảnh/sequence.
   */
  async function loadDeployAttributeInfoInModal({ forceReload = false } = {}) {
    if (isAnyTicketWriteBusy()) return;
    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    if (!summary || !ticket) return;
    const expectedContract = normalizeContractId(summary.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(summary.objId);
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId);
    if (
      !expectedContract ||
      !ticketSafetyIsPositiveSafeInt(expectedObjId) ||
      !ticketSafetyIsPositiveSafeInt(expectedSupId)
    ) {
      return;
    }
    if (!forceReload && state.deployAttrInfo) return;

    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.deployReqSeq) || 0;
    const attrSeq = (Number(state.deployAttrSeq) || 0) + 1;
    state.deployAttrSeq = attrSeq;
    const stillSameAttrCtx = () =>
      Boolean(
        !isAnyTicketWriteBusy() &&
          state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployAttrSeq) || 0) === attrSeq &&
          state.deploySummary &&
          normalizeContractId(state.deploySummary.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.deploySummary.objId) === expectedObjId &&
          state.deploySummary.ticket &&
          ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) === expectedSupId
      );

    state.deployAttrLoading = true;
    renderConfirm();
    try {
      const res = await fetchDeploymentAttributeInfo({
        objId: expectedObjId,
        supId: expectedSupId,
        grant: state.deployGrant || '',
      });
      if (!stillSameAttrCtx()) return;
      state.deployAttrLoading = false;
      if (res && res.status === 'ok' && res.data) {
        state.deployAttrInfo = res.data;
      } else {
        state.deployNotice = (res && res.message) || 'Không tải được thuộc tính phiếu.';
        state.deployNoticeTone = 'warn';
      }
    } catch {
      if (!stillSameAttrCtx()) return;
      state.deployAttrLoading = false;
      state.deployNotice = 'Lỗi tải thuộc tính phiếu.';
      state.deployNoticeTone = 'warn';
    }
    renderConfirm();
  }

  /**
   * Tải các bảng tra cứu lịch sử / ghi chú chỉ đọc trên phiếu TK với guard sequence chống race.
   */
  async function loadDeployLookupSection(kind = 'discussion', { forceReload = false } = {}) {
    if (isAnyTicketWriteBusy()) return;
    const validKinds = ['discussion', 'appointment', 'assignment', 'activity', 'return_result', 'operating'];
    const cleanKind = validKinds.includes(kind) ? kind : 'discussion';
    state.deployLookupKind = cleanKind;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.deployReqSeq) || 0;
    const lookupSeq = (Number(state.deployLookupSeq) || 0) + 1;
    state.deployLookupSeq = lookupSeq;
    state.deployLookupLoading = false;
    state.deployLookupError = '';

    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    const expectedContract = summary ? normalizeContractId(summary.contract || '') : '';
    const startInputContract = normalizeContractId(state.contractInput || '');
    const expectedObjId = summary ? ticketSafetyParseStrictInt(summary.objId) : null;
    const expectedSupId = ticket ? ticketSafetyParseStrictInt(ticket.supId) : null;
    const ticketObjMismatch = Boolean(
      ticket &&
        ticket.objId !== undefined &&
        ticket.objId !== null &&
        ticketSafetyParseStrictInt(ticket.objId) !== expectedObjId
    );
    if (
      !summary ||
      !ticket ||
      !expectedContract ||
      (startInputContract && startInputContract !== expectedContract) ||
      !ticketSafetyIsPositiveSafeInt(expectedObjId) ||
      !ticketSafetyIsPositiveSafeInt(expectedSupId) ||
      ticketObjMismatch
    ) {
      state.deployLookupData = {};
      renderConfirm();
      return;
    }
    if (!forceReload && state.deployLookupData && state.deployLookupData[cleanKind] !== undefined) {
      renderConfirm();
      return;
    }

    const stillSameLookupCtx = () =>
      Boolean(
        !isAnyTicketWriteBusy() &&
          state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployLookupSeq) || 0) === lookupSeq &&
          state.deployLookupKind === cleanKind &&
          normalizeContractId(state.contractInput || '') === startInputContract &&
          state.deploySummary &&
          normalizeContractId(state.deploySummary.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.deploySummary.objId) === expectedObjId &&
          state.deploySummary.ticket &&
          ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) === expectedSupId &&
          (state.deploySummary.ticket.objId === undefined ||
            state.deploySummary.ticket.objId === null ||
            ticketSafetyParseStrictInt(state.deploySummary.ticket.objId) === expectedObjId)
      );

    const stillOwnsLookupRequest = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployLookupSeq) || 0) === lookupSeq &&
          state.deployLookupKind === cleanKind
      );

    state.deployLookupLoading = true;
    state.deployLookupError = '';
    renderConfirm();

    const grant = state.deployGrant || '';
    const deployLookupFetchers = {
      discussion: () => fetchDeploymentTicketDiscussion({ objId: expectedObjId, supId: expectedSupId, grant }),
      appointment: () =>
        fetchDeploymentHistoryAppointment({
          contract: expectedContract,
          objId: expectedObjId,
          supId: expectedSupId,
          grant,
        }),
      assignment: () =>
        fetchDeploymentHistoryInOut({
          contract: expectedContract,
          objId: expectedObjId,
          supId: expectedSupId,
          status: ticket.status,
          grant,
        }),
      activity: () => fetchDeploymentHistoryActivity({ objId: expectedObjId, supId: expectedSupId, grant }),
      return_result: () => fetchDeploymentHistoryReturnResult({ objId: expectedObjId, supId: expectedSupId, grant }),
      operating: () =>
        fetchDeploymentOperatingInfo({
          contract: expectedContract,
          objId: expectedObjId,
          supId: expectedSupId,
          status: ticket.status,
          grant,
        }),
    };
    let shouldRender = false;
    try {
      const res = await deployLookupFetchers[cleanKind]();
      if (!stillSameLookupCtx()) return;
      if (res && res.status === 'ok') {
        state.deployLookupData = { ...(state.deployLookupData || {}), [cleanKind]: res.data };
      } else {
        state.deployLookupError = (res && res.message) || 'Không tải được dữ liệu lịch sử phiếu.';
      }
      shouldRender = true;
    } catch {
      if (!stillSameLookupCtx()) return;
      state.deployLookupError = 'Lỗi tải dữ liệu lịch sử phiếu.';
      shouldRender = true;
    } finally {
      if (stillOwnsLookupRequest() && state.deployLookupLoading) {
        state.deployLookupLoading = false;
        shouldRender = true;
      }
      if (shouldRender) {
        renderConfirm();
      }
    }
  }

  /**
   * Tải các hộp tra cứu vật tư chỉ đọc trên phiếu TK (Lịch sử VT, MAC tạm ứng, VT nợ, Hoàn ứng).
   */
  async function loadDeployEquipLookupSection(kind = 'equip_history', { forceReload = false } = {}) {
    if (isAnyTicketWriteBusy()) return;
    const cleanKind = ['equip_history', 'debt_mac', 'debt_equip', 'reimbursement'].includes(kind)
      ? kind
      : 'equip_history';
    state.deployEquipLookupKind = cleanKind;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.deployReqSeq) || 0;
    const eqLookupSeq = (Number(state.deployEquipLookupSeq) || 0) + 1;
    state.deployEquipLookupSeq = eqLookupSeq;
    state.deployEquipLookupLoading = false;
    state.deployEquipLookupError = '';

    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    const expectedContract = summary ? normalizeContractId(summary.contract || '') : '';
    const startInputContract = normalizeContractId(state.contractInput || '');
    const expectedObjId = summary ? ticketSafetyParseStrictInt(summary.objId) : null;
    const expectedSupId = ticket ? ticketSafetyParseStrictInt(ticket.supId) : null;
    const ticketObjMismatch = Boolean(
      ticket &&
        ticket.objId !== undefined &&
        ticket.objId !== null &&
        ticketSafetyParseStrictInt(ticket.objId) !== expectedObjId
    );
    if (
      !summary ||
      !ticket ||
      !expectedContract ||
      (startInputContract && startInputContract !== expectedContract) ||
      !ticketSafetyIsPositiveSafeInt(expectedObjId) ||
      !ticketSafetyIsPositiveSafeInt(expectedSupId) ||
      ticketObjMismatch
    ) {
      state.deployEquipLookupData = {};
      renderConfirm();
      return;
    }
    if (!forceReload && state.deployEquipLookupData && state.deployEquipLookupData[cleanKind] !== undefined) {
      renderConfirm();
      return;
    }

    const accountEmp = String((ticket.mainEmp && ticket.mainEmp.account) || '').trim();
    const locId = Number(ticket.addressLocationId || summary.locationId || 0);
    const stillSameEqLookupCtx = () =>
      Boolean(
        !isAnyTicketWriteBusy() &&
          state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployEquipLookupSeq) || 0) === eqLookupSeq &&
          state.deployEquipLookupKind === cleanKind &&
          normalizeContractId(state.contractInput || '') === startInputContract &&
          state.deploySummary &&
          normalizeContractId(state.deploySummary.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.deploySummary.objId) === expectedObjId &&
          state.deploySummary.ticket &&
          ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) === expectedSupId &&
          (state.deploySummary.ticket.objId === undefined ||
            state.deploySummary.ticket.objId === null ||
            ticketSafetyParseStrictInt(state.deploySummary.ticket.objId) === expectedObjId)
      );

    const stillOwnsEqLookupRequest = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployEquipLookupSeq) || 0) === eqLookupSeq &&
          state.deployEquipLookupKind === cleanKind
      );

    state.deployEquipLookupLoading = true;
    state.deployEquipLookupError = '';
    renderConfirm();

    const grant = state.deployGrant || '';
    const eqLookupFetchers = {
      equip_history: () => fetchDeploymentEquipmentHistory({ objId: expectedObjId, supId: expectedSupId, grant }),
      debt_mac: () =>
        fetchDeploymentEquipmentDebtMac({
          accountEmp,
          locationId: locId,
          objId: expectedObjId,
          supId: expectedSupId,
          grant,
        }),
      debt_equip: () =>
        fetchDeploymentDebtEquipmentInfo({
          objId: expectedObjId,
          supId: expectedSupId,
          insideAccount: accountEmp,
          grant,
        }),
      reimbursement: () => fetchDeploymentEquipmentReimbursement({ objId: expectedObjId, supId: expectedSupId, grant }),
    };
    let shouldRender = false;
    try {
      const res = await eqLookupFetchers[cleanKind]();
      if (!stillSameEqLookupCtx()) return;
      if (res && res.status === 'ok') {
        state.deployEquipLookupData = { ...(state.deployEquipLookupData || {}), [cleanKind]: res.data };
      } else {
        state.deployEquipLookupError = (res && res.message) || 'Không tải được dữ liệu tra cứu vật tư.';
      }
      shouldRender = true;
    } catch {
      if (!stillSameEqLookupCtx()) return;
      state.deployEquipLookupError = 'Lỗi tải dữ liệu tra cứu vật tư.';
      shouldRender = true;
    } finally {
      if (stillOwnsEqLookupRequest() && state.deployEquipLookupLoading) {
        state.deployEquipLookupLoading = false;
        shouldRender = true;
      }
      if (shouldRender) {
        renderConfirm();
      }
    }
  }

  async function loadDeployTicketModal(rawContractId, selectedSupId = 0) {
    if (isAnyTicketWriteBusy()) return;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.deployReqSeq) || 0) + 1;
    state.deployReqSeq = reqSeq;
    const prevTab = state.deployTab || 'overview';
    resetDeployModalState();
    state.deployTab = prevTab;
    state.deployLoading = true;
    renderConfirm();

    const selectedCheck = ticketSafetyClassifySelectedId(selectedSupId);
    if (!selectedCheck.valid) {
      state.deployLoading = false;
      state.deployError = 'Bị chặn: SupId phiếu được chọn không hợp lệ.';
      renderConfirm();
      return;
    }
    const cleanId = normalizeContractId(rawContractId || '');
    const hadInitialInput = Boolean(cleanId);
    const startInputContract = normalizeContractId(state.contractInput || '');
    const parsedSelectedSupId = selectedCheck.value || 0;
    try {
      const res = await fetchDeploymentTicket(cleanId, {
        pageLocation: pageWindow ? pageWindow.location : null,
        selectedSupId: parsedSelectedSupId,
      });
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'deploy_ticket' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.deployReqSeq) || 0) !== reqSeq ||
        isAnyTicketWriteBusy() ||
        normalizeContractId(state.contractInput || '') !== startInputContract
      ) {
        return;
      }
      state.deployLoading = false;
      if (res.status !== 'ok') {
        state.deployError = res.message || 'Không tải được phiếu triển khai FOX-ERP.';
        state.deployLoginUrl = res.loginUrl || DEPLOYMENT_ENDPOINTS.foxTicketPage;
        state.deployLoginLabel = res.loginLabel || 'Đăng nhập IAM';
        renderConfirm();
        return;
      }

      const loadedContract = normalizeContractId((res.summary && res.summary.contract) || '');
      if (!loadedContract || (hadInitialInput && loadedContract !== cleanId)) {
        state.deployError = loadedContract
          ? `Bị chặn: phiếu tải về thuộc hợp đồng ${loadedContract}, không khớp ${cleanId}.`
          : 'Bị chặn: phiếu triển khai thiếu mã hợp đồng xác thực.';
        renderConfirm();
        return;
      }
      if (selectedCheck.hasSelection) {
        const retTicket = res.summary && res.summary.ticket ? res.summary.ticket : null;
        const retTickets = res.summary && Array.isArray(res.summary.tickets) ? res.summary.tickets : null;
        const retSupId = retTicket ? ticketSafetyParseStrictInt(retTicket.supId) : null;
        const sumObjId = res.summary ? ticketSafetyParseStrictInt(res.summary.objId) : null;
        const retTicketObjMismatch = Boolean(
          retTicket &&
            retTicket.objId !== undefined &&
            retTicket.objId !== null &&
            ticketSafetyParseStrictInt(retTicket.objId) !== sumObjId
        );
        const listMatchCount = retTickets
          ? retTickets.filter((t) => t && ticketSafetyParseStrictInt(t.supId) === parsedSelectedSupId).length
          : 1;
        if (!retTicket || retSupId !== parsedSelectedSupId || listMatchCount !== 1 || retTicketObjMismatch) {
          state.deployError = `Bị chặn: phiếu triển khai trả về không khớp duy nhất SupId ${parsedSelectedSupId} đã chọn.`;
          renderConfirm();
          return;
        }
      }

      state.deployTicketUrl = res.ticketUrl || '';
      state.deployHash = res.hash || '';
      state.deployGrant = res.grant || '';
      state.deploySummary = res.summary || null;
      state.deployDataFilter = Array.isArray(res.dataFilter) ? res.dataFilter : [];
      state.deployEquipments = res.equipments || { importItems: [], revokeItems: [], macCount: 0 };
      state.deployPayment = res.paymentInfo || null;
      state.deployModemMetrics = res.modemMetrics || null;
      applyDeployTicketDraftFromSummary(state.deploySummary);
      addLog(
        'Inside',
        'Mở phiếu triển khai',
        (res.summary && res.summary.ticket && res.summary.ticket.depCode) ||
          loadedContract ||
          cleanId,
        res.mode === 'demo' ? 'demo' : 'ok'
      );
      renderConfirm();

      if (state.deployTab === 'extras') {
        loadDeployExtrasForModal({ forceReload: true });
      } else if (state.deployTab === 'reassign') {
        loadDeployReassignData({ forceReload: true });
      } else if (state.deployTab === 'history') {
        loadDeployLookupSection(state.deployLookupKind || 'discussion', { forceReload: true });
      } else if (state.deployTab === 'equipment' && state.deployEquipLookupKind) {
        loadDeployEquipLookupSection(state.deployEquipLookupKind, { forceReload: true });
      }
    } catch {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'deploy_ticket' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.deployReqSeq) || 0) !== reqSeq ||
        normalizeContractId(state.contractInput || '') !== startInputContract
      ) {
        return;
      }
      state.deployLoading = false;
      state.deployError = 'Lỗi tải Phiếu triển khai.';
      state.deployLoginUrl = DEPLOYMENT_ENDPOINTS.foxTicketPage;
      state.deployLoginLabel = 'Mở FOX-ERP';
      renderConfirm();
    }
  }

  function invalidatePendingTicketLoaders(portalKind) {
    if (portalKind === 'tk') {
      state.deployExtrasSeq = (Number(state.deployExtrasSeq) || 0) + 1;
      state.deployReassignSeq = (Number(state.deployReassignSeq) || 0) + 1;
      state.deployEquipSeq = (Number(state.deployEquipSeq) || 0) + 1;
      state.deployPaySeq = (Number(state.deployPaySeq) || 0) + 1;
      state.deployMetricsSeq = (Number(state.deployMetricsSeq) || 0) + 1;
      state.deployRevealSeq = (Number(state.deployRevealSeq) || 0) + 1;
      state.deployAttrSeq = (Number(state.deployAttrSeq) || 0) + 1;
      state.deployLookupSeq = (Number(state.deployLookupSeq) || 0) + 1;
      state.deployEquipLookupSeq = (Number(state.deployEquipLookupSeq) || 0) + 1;
      state.deployPhonesLoading = false;
      state.deployEContractsLoading = false;
      state.deployReassignLoading = false;
      state.deployAttrLoading = false;
      state.deployLookupLoading = false;
      state.deployEquipLookupLoading = false;
      return;
    }
    if (portalKind === 'bt') {
      state.maintDetailSeq = (Number(state.maintDetailSeq) || 0) + 1;
      state.maintMatCatalogSeq = (Number(state.maintMatCatalogSeq) || 0) + 1;
      state.maintErrCatalogSeq = (Number(state.maintErrCatalogSeq) || 0) + 1;
      state.maintLookupSeq = (Number(state.maintLookupSeq) || 0) + 1;
      state.maintExtendsSeq = (Number(state.maintExtendsSeq) || 0) + 1;
      state.maintEmpInfoSeq = (Number(state.maintEmpInfoSeq) || 0) + 1;
      state.maintMatCatalogLoading = false;
      state.maintErrorCatalogLoading = false;
      state.maintLookupLoading = false;
      state.maintExtendsLoading = false;
      state.maintEmpInfoLoading = false;
      if (state.maintLookupData && Object.prototype.hasOwnProperty.call(state.maintLookupData, 'urgent')) {
        const nextLookupData = { ...state.maintLookupData };
        delete nextLookupData.urgent;
        state.maintLookupData = nextLookupData;
      }
      if (state.maintLookupData && Object.prototype.hasOwnProperty.call(state.maintLookupData, 'demarcation')) {
        const nextLookupData = { ...state.maintLookupData };
        delete nextLookupData.demarcation;
        state.maintLookupData = nextLookupData;
      }
      if (state.maintLookupData && Object.prototype.hasOwnProperty.call(state.maintLookupData, 'appointment_tick')) {
        const nextLookupData = { ...state.maintLookupData };
        delete nextLookupData.appointment_tick;
        state.maintLookupData = nextLookupData;
      }
      if (state.maintLookupData && Object.prototype.hasOwnProperty.call(state.maintLookupData, 'priority')) {
        const nextLookupData = { ...state.maintLookupData };
        delete nextLookupData.priority;
        state.maintLookupData = nextLookupData;
      }
      state.maintUrgentReplyDraft = null;
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = '';
      maintUrgentComposerRenderSeq += 1;
      state.maintDemarcationDraft = null;
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError = '';
      maintDemarcationComposerRenderSeq += 1;
      state.maintAppointmentDraft = null;
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError = '';
      maintAppointmentComposerRenderSeq += 1;
      state.maintPriorityPreview = null;
      state.maintPriorityPreviewError = '';
      maintPriorityComposerRenderSeq += 1;
    }
  }

  function classifyTicketMutationOutcome(res) {
    const isPartial = Boolean(res && (res.status === 'partial' || res.outcome === 'partial'));
    if (isPartial) return { kind: 'partial', isDemoOk: false, isLiveOk: false };
    const isCancelled = Boolean(
      res && (res.status === 'cancelled' || res.outcome === 'cancelled') && res.mutationAttempted !== true
    );
    if (isCancelled) return { kind: 'cancelled', isDemoOk: false, isLiveOk: false };
    const isDemoOk = Boolean(res && res.status === 'ok' && res.mode === 'demo');
    const isLiveOk = Boolean(res && res.status === 'ok' && res.mode !== 'demo' && res.outcome === 'succeeded');
    if (isDemoOk || isLiveOk) return { kind: 'ok', isDemoOk, isLiveOk };
    const isUnknown = Boolean(
      !res ||
        res.status === 'unknown' ||
        res.outcome === 'unknown' ||
        (res.status === 'ok' && res.mode !== 'demo' && res.outcome !== 'succeeded') ||
        (res.mutationAttempted === true && res.outcome !== 'failed')
    );
    return { kind: isUnknown ? 'unknown' : 'failed', isDemoOk: false, isLiveOk: false };
  }

  function settleTicketOpEntry(opEntry, stateName, extra = {}) {
    opEntry.state = stateName;
    opEntry.outcome = extra.outcome || stateName;
    if (extra.completedStep !== undefined) opEntry.completedStep = String(extra.completedStep || '');
    if (extra.remainingStep !== undefined) opEntry.remainingStep = String(extra.remainingStep || '');
    opEntry.updatedAt = Date.now();
  }

  /**
   * Điều phối vòng đời thao tác ghi phiếu TK/BT theo phiên: khóa đồng thời theo phiếu,
   * chụp snapshot/nháp bất biến, giữ busy suốt readback + onOk, và cập nhật UI stale-safe.
   */
  async function runTicketLifecycleMutation({
    portalKind,
    busyField,
    armedField,
    noticeField,
    noticeToneField,
    loginUrlField,
    getToken,
    setToken,
    buildSnapshot,
    isSnapshotCurrent,
    validateSync,
    busyKey,
    pendingText,
    fallbackErr,
    logAction,
    fn,
    onOk,
  }) {
    if (isAnyTicketWriteBusy()) {
      return {
        status: 'error',
        reason: 'write_in_flight',
        outcome: 'blocked',
        mutationAttempted: false,
        message: 'Đang có thao tác ghi phiếu khác chưa xong. Vui lòng đợi hoàn tất.',
      };
    }

    const snapCheck = buildSnapshot();
    if (!snapCheck.ok) {
      state[armedField] = '';
      state[noticeField] = snapCheck.message || fallbackErr;
      state[noticeToneField] = 'error';
      renderConfirm();
      return {
        status: snapCheck.status || 'error',
        outcome: 'failed',
        mutationAttempted: false,
        message: state[noticeField],
      };
    }
    const snap = snapCheck.snapshot;

    if (typeof validateSync === 'function') {
      const vErr = validateSync(snap);
      if (vErr) {
        state[armedField] = '';
        state[noticeField] = vErr.message || fallbackErr;
        state[noticeToneField] = 'error';
        renderConfirm();
        return {
          status: vErr.status || 'validation_error',
          outcome: 'needs_info',
          mutationAttempted: false,
          message: state[noticeField],
        };
      }
    }

    const blockedEntry = getBlockedTicketOpEntry(portalKind, snap.contract, snap.objId, snap.supId);
    if (blockedEntry) {
      const blockMsg = buildTicketOpBlockMessage(blockedEntry) || fallbackErr;
      state[armedField] = '';
      state[noticeField] = blockMsg;
      state[noticeToneField] = 'warn';
      renderConfirm();
      return {
        status: blockedEntry.state === 'partial' ? 'partial' : blockedEntry.state === 'unknown' ? 'unknown' : 'error',
        reason: blockedEntry.state === 'in_flight' ? 'write_in_flight' : `persisted_${blockedEntry.state}`,
        outcome: blockedEntry.state,
        mutationAttempted: false,
        message: blockMsg,
      };
    }

    ticketOpSeq += 1;
    const opToken = ticketOpSeq;
    setToken(opToken);
    const ticketPrefix = buildTicketScopePrefix(portalKind, snap.contract, snap.objId, snap.supId);
    const opKey = buildTicketOpKey(portalKind, snap.contract, snap.objId, snap.supId, busyKey);
    const opEntry = {
      key: opKey,
      ticketPrefix,
      portalKind,
      contract: snap.contract,
      objId: snap.objId,
      supId: snap.supId,
      actionKey: busyKey,
      actionLabel: logAction,
      token: opToken,
      state: 'in_flight',
      outcome: 'in_flight',
      completedStep: '',
      remainingStep: '',
      updatedAt: Date.now(),
    };
    ticketOpRegistry.set(opKey, opEntry);
    invalidatePendingTicketLoaders(portalKind);

    state[armedField] = '';
    state[busyField] = busyKey;
    state[noticeField] = pendingText;
    state[noticeToneField] = 'info';
    render();

    const isCurrentOp = () => getToken() === opToken && isSnapshotCurrent(snap, opToken);
    let dispatchPermitted = false;
    const beforeDispatch = (meta = {}) => {
      if (!isCurrentOp()) return false;
      const cur = ticketOpRegistry.get(opKey);
      if (!cur || cur.token !== opToken || cur.state !== 'in_flight') return false;
      if (meta && typeof meta === 'object') {
        if (meta.contract && normalizeContractId(meta.contract) !== snap.contract) return false;
        if (meta.objId !== undefined && ticketSafetyParseStrictInt(meta.objId) !== snap.objId) return false;
        if (meta.supId !== undefined && ticketSafetyParseStrictInt(meta.supId) !== snap.supId) return false;
      }
      dispatchPermitted = true;
      return true;
    };

    try {
      const res = await fn(snap, beforeDispatch);
      const outcomeInfo = classifyTicketMutationOutcome(res);

      if (outcomeInfo.kind === 'ok') {
        const baseOkMsg =
          (res && res.message) ||
          (outcomeInfo.isDemoOk ? 'Thao tác thành công (Mô phỏng).' : 'Thao tác đã xác minh thành công.');
        if (isCurrentOp()) {
          state[noticeField] = baseOkMsg;
          state[noticeToneField] = 'ok';
          addLog(
            'Inside',
            logAction,
            snap.depCode || snap.ticketNo || snap.contract,
            outcomeInfo.isDemoOk ? 'demo' : 'ok'
          );
          if (typeof onOk === 'function') {
            try {
              await onOk(res, snap, isCurrentOp);
            } catch {
              if (isCurrentOp()) {
                state[noticeField] = `${baseOkMsg} (Cảnh báo: chưa làm mới được giao diện ngay sau khi lưu. Dữ liệu đã lưu trên máy chủ; hãy bấm Tải lại để đồng bộ.)`;
                state[noticeToneField] = 'warn';
              }
            }
          }
        }
        settleTicketOpEntry(opEntry, 'succeeded', {
          outcome: outcomeInfo.isDemoOk ? 'demo_succeeded' : 'succeeded',
        });
        return res;
      }

      if (outcomeInfo.kind === 'partial') {
        settleTicketOpEntry(opEntry, 'partial', {
          completedStep: res && res.completedStep,
          remainingStep: res && res.remainingStep,
        });
        if (isCurrentOp()) {
          state[noticeField] =
            (res && res.message) ||
            'Thao tác mới hoàn tất một phần — không tự gửi lại; hãy kiểm tra lại phiếu.';
          state[noticeToneField] = 'warn';
          addLog('Inside', logAction, snap.depCode || snap.ticketNo || snap.contract, 'warn');
        }
        return res;
      }

      if (outcomeInfo.kind === 'unknown') {
        settleTicketOpEntry(opEntry, 'unknown');
        if (isCurrentOp()) {
          const msg = (res && res.message) || `${fallbackErr} Hãy tải lại phiếu để đối chiếu.`;
          state[noticeField] = /chưa xác nhận/i.test(msg) ? msg : `Chưa xác nhận kết quả: ${msg}`;
          state[noticeToneField] = 'warn';
          if (res && res.loginUrl) {
            state[loginUrlField] = res.loginUrl;
          }
          addLog('Inside', logAction, snap.depCode || snap.ticketNo || snap.contract, 'warn');
        }
        return res || {
          status: 'unknown',
          outcome: 'unknown',
          mutationAttempted: dispatchPermitted,
          message: `${fallbackErr} Chưa xác nhận kết quả.`,
        };
      }

      const isCancelled = outcomeInfo.kind === 'cancelled';
      settleTicketOpEntry(opEntry, isCancelled ? 'cancelled' : 'failed');
      if (isCurrentOp()) {
        state[noticeField] = (res && res.message) || fallbackErr;
        state[noticeToneField] =
          res && (res.status === 'iam_expired' || isCancelled) ? 'warn' : 'error';
        if (res && res.loginUrl) {
          state[loginUrlField] = res.loginUrl;
        }
        addLog(
          'Inside',
          logAction,
          snap.depCode || snap.ticketNo || snap.contract,
          isCancelled ? 'warn' : 'error'
        );
      }
      return res;
    } catch {
      const nextState = dispatchPermitted ? 'unknown' : 'failed';
      settleTicketOpEntry(opEntry, nextState);
      const safeErrMsg =
        nextState === 'unknown'
          ? 'Chưa xác nhận kết quả do lỗi phát sinh sau khi cho phép gửi lệnh. Không tự gửi lại; hãy kiểm tra trên phiếu gốc.'
          : fallbackErr;
      if (isCurrentOp()) {
        state[noticeField] = safeErrMsg;
        state[noticeToneField] = nextState === 'unknown' ? 'warn' : 'error';
        addLog(
          'Inside',
          logAction,
          snap.depCode || snap.ticketNo || snap.contract,
          nextState === 'unknown' ? 'warn' : 'error'
        );
      }
      return {
        status: nextState === 'unknown' ? 'unknown' : 'error',
        outcome: nextState,
        mutationAttempted: dispatchPermitted,
        message: safeErrMsg,
      };
    } finally {
      if (opEntry.state === 'in_flight') {
        settleTicketOpEntry(opEntry, dispatchPermitted ? 'unknown' : 'failed');
      }
      if (getToken() === opToken) {
        setToken(0);
        state[busyField] = '';
        render();
      } else if (!isAnyTicketWriteBusy()) {
        renderMain();
      }
    }
  }

  function runDeployMutation(opts) {
    return runTicketLifecycleMutation({
      portalKind: 'tk',
      busyField: 'deployBusyAction',
      armedField: 'deployArmedAction',
      noticeField: 'deployNotice',
      noticeToneField: 'deployNoticeTone',
      loginUrlField: 'deployLoginUrl',
      getToken: () => activeDeployOpToken,
      setToken: (t) => {
        activeDeployOpToken = t;
      },
      buildSnapshot: buildDeployWriteSnapshot,
      isSnapshotCurrent: isDeploySnapshotCurrent,
      ...opts,
    });
  }

  function handleDeployClearMac() {
    return runDeployMutation({
      busyKey: 'clear_mac',
      pendingText: 'Đang gửi lệnh Clear Mac thiết bị & đối chiếu lại trên FOX-ERP…',
      fallbackErr: 'Clear Mac chưa thành công.',
      logAction: 'Clear Mac phiếu TK',
      fn: (snap, beforeDispatch) =>
        clearDeploymentTicketMac({
          objId: snap.objId,
          supId: snap.supId,
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          hash: snap.hash,
          grant: snap.grant,
          beforeDispatch,
        }),
      onOk: async (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        if (res.summary && res.summary.ticket) {
          state.deploySummary = res.summary;
        }
        if (res.equipments) {
          state.deployEquipments = res.equipments;
          return;
        }
        const eqRefresh = await refreshDeployEquipmentsInModal();
        if (eqRefresh && !eqRefresh.ok && !eqRefresh.stale) {
          throw new Error(eqRefresh.message || 'Không tải lại được danh sách thiết bị.');
        }
      },
    });
  }

  function handleDeploySyncOnline() {
    return runDeployMutation({
      busyKey: 'sync_online',
      pendingText: 'Đang gửi đồng bộ thông tin Online…',
      fallbackErr: 'Đồng bộ Online chưa thành công.',
      logAction: 'Cập nhật Online phiếu TK',
      fn: (snap, beforeDispatch) =>
        syncDeploymentOnline({
          objId: snap.objId,
          supId: snap.supId,
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          grant: snap.grant,
          beforeDispatch,
        }),
    });
  }

  function handleDeploySaveConstruction() {
    return runDeployMutation({
      busyKey: 'save_construction',
      pendingText: 'Đang lưu thông tin thi công & đối chiếu lại…',
      fallbackErr: 'Lưu thông tin thi công chưa thành công.',
      logAction: 'Lưu thi công phiếu TK',
      fn: (snap, beforeDispatch) =>
        updateDeploymentConstruction({
          objId: snap.objId,
          supId: snap.supId,
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          hash: snap.hash,
          outDoorReUsed: snap.draft.outDoorReUsed,
          descriptionRD: snap.draft.descriptionRD,
          reasonDelay: snap.draft.reasonDelay,
          grant: snap.grant,
          beforeDispatch,
        }),
      onOk: (res, _snap, isCurrentOp) => {
        if (res.summary && res.summary.ticket && isCurrentOp()) {
          state.deploySummary = res.summary;
          applyDeployTicketDraftFromSummary(res.summary);
        }
      },
    });
  }

  function handleDeployComplete() {
    return runDeployMutation({
      busyKey: 'complete',
      pendingText: 'Đang gửi Hoàn tất phiếu triển khai & đối chiếu trạng thái…',
      fallbackErr: 'Hoàn tất phiếu triển khai chưa thành công.',
      logAction: 'Hoàn tất phiếu TK',
      fn: (snap, beforeDispatch) =>
        completeDeploymentTicket({
          objId: snap.objId,
          supId: snap.supId,
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          hash: snap.hash,
          outDoorReUsed: snap.draft.outDoorReUsed,
          descriptionRD: snap.draft.descriptionRD,
          reasonDelay: snap.draft.reasonDelay,
          reasonHiFPT: snap.draft.reasonHiFPT,
          notCompleteWifi: snap.draft.notCompleteWifi,
          reasonUnuseCapLan: snap.draft.reasonUnuseCapLan,
          grant: snap.grant,
          beforeDispatch,
        }),
      onOk: (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        if (res.summary && res.summary.ticket) {
          state.deploySummary = res.summary;
          applyDeployTicketDraftFromSummary(res.summary);
          return;
        }
        if (res.mode === 'demo' && state.deploySummary && state.deploySummary.ticket) {
          const nextTicket = {
            ...state.deploySummary.ticket,
            status: 1,
            statusDesc: 'Đã xử lý hoàn tất',
            outDoorReUsed: Number(snap.draft.outDoorReUsed || 0),
            descriptionRd: String(snap.draft.descriptionRD || ''),
            reasonDelay: String(snap.draft.reasonDelay || '0'),
            reasonHiFPT: String(snap.draft.reasonHiFPT || '0'),
            notCompleteWifi: String(snap.draft.notCompleteWifi || '0'),
            reasonUnuseCapLan: String(snap.draft.reasonUnuseCapLan || '0'),
          };
          const nextTickets = (state.deploySummary.tickets || []).map((t) =>
            t && t.supId === nextTicket.supId ? nextTicket : t
          );
          state.deploySummary = {
            ...state.deploySummary,
            ticket: nextTicket,
            tickets: nextTickets,
          };
        }
      },
    });
  }

  async function handleDeployRevealPhone(item) {
    if (isAnyTicketWriteBusy()) return;
    const summary = state.deploySummary;
    const ticket = summary && summary.ticket ? summary.ticket : null;
    if (!summary || !ticket || !item || !item.PhoneToken || state.deployRevealingToken) return;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.deployReqSeq) || 0;
    const expectedRevealSeq = (Number(state.deployRevealSeq) || 0) + 1;
    state.deployRevealSeq = expectedRevealSeq;
    const expectedContract = normalizeContractId(summary.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(summary.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;
    const targetToken = item.PhoneToken;
    const stillSameReveal = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'deploy_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.deployReqSeq) || 0) === expectedReqSeq &&
          (Number(state.deployRevealSeq) || 0) === expectedRevealSeq &&
          state.deploySummary &&
          normalizeContractId(state.deploySummary.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.deploySummary.objId) === expectedObjId &&
          state.deploySummary.ticket &&
          ticketSafetyParseStrictInt(state.deploySummary.ticket.supId) === expectedSupId
      );

    state.deployRevealingToken = targetToken;
    renderConfirm();

    try {
      const res = await revealDeploymentPhone({
        token: targetToken,
        objId: expectedObjId,
        supId: expectedSupId,
        grant: state.deployGrant || '',
      });
      if (!stillSameReveal()) return;
      state.deployRevealingToken = '';
      if (res.status === 'ok' && res.phone) {
        state.deployRevealedPhones = {
          ...state.deployRevealedPhones,
          [targetToken]: res.phone,
        };
        state.deployNotice = `Đã giải mã ${item.DescriptionVn || 'SĐT'}: ${res.phone}`;
        state.deployNoticeTone = 'ok';
      } else {
        state.deployNotice = res.message || 'Không hiện được số điện thoại đầy đủ.';
        state.deployNoticeTone = 'error';
      }
    } catch {
      if (!stillSameReveal()) return;
      state.deployRevealingToken = '';
      state.deployNotice = 'Lỗi giải mã SĐT.';
      state.deployNoticeTone = 'error';
    }
    renderConfirm();
  }

  function handleDeploySignEContract(rec) {
    if (!rec) return null;
    const frozenRec = uiTicketClonePlain(rec);
    return runDeployMutation({
      busyKey: 'sign_econtract',
      pendingText: `Đang gửi ký biên bản ${frozenRec.Code || ''} & đối chiếu trạng thái…`,
      fallbackErr: 'Chưa ký được biên bản điện tử.',
      logAction: 'Ký BBĐT phiếu TK',
      fn: (snap, beforeDispatch) =>
        signDeploymentEContract({
          objId: snap.objId,
          supId: snap.supId,
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          guid: frozenRec.Guid,
          name: frozenRec.Name,
          code: frozenRec.Code,
          grant: snap.grant,
          beforeDispatch,
        }),
      onOk: async (res, _snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        if (Array.isArray(res.rows)) {
          state.deployEContracts = res.rows;
          state.deployEContractsLoaded = true;
          state.deployEContractsError = '';
          return;
        }
        const extraRes = await loadDeployExtrasForModal({ forceReload: true });
        if (extraRes && !extraRes.ok && !extraRes.stale) {
          throw new Error(extraRes.eContractError || 'Không tải lại được Biên bản điện tử.');
        }
      },
    });
  }

  async function handleDeployUpdateCameraPhone(item) {
    if (isAnyTicketWriteBusy()) {
      return {
        status: 'error',
        reason: 'write_in_flight',
        outcome: 'blocked',
        mutationAttempted: false,
        message: 'Đang có thao tác ghi phiếu khác chưa xong. Vui lòng đợi hoàn tất.',
      };
    }
    const frozenToken = String((item && item.PhoneToken) || '').trim();
    if (!item || !frozenToken) {
      const msg = 'Thiếu dòng SĐT CMR (Type=96) hoặc PhoneToken hợp lệ để cập nhật.';
      state.deployArmedAction = '';
      state.deployNotice = msg;
      state.deployNoticeTone = 'warn';
      renderConfirm();
      return {
        status: 'error',
        reason: 'missing_cmr_phone_item',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: msg,
      };
    }
    const check = validateCameraPhoneNumber(state.deployEditingPhoneValue);
    if (!check.valid) {
      state.deployArmedAction = '';
      state.deployNotice = check.error;
      state.deployNoticeTone = 'error';
      renderConfirm();
      return {
        status: 'error',
        reason: 'invalid_cmr_phone',
        outcome: 'needs_info',
        mutationAttempted: false,
        message: check.error,
      };
    }
    if (isUserscriptEnv()) {
      const readiness = evaluateDeploymentCameraPhoneReadiness({
        phones: state.deployPhones,
        summary: state.deploySummary,
        eContracts: state.deployEContracts,
        eContractsLoaded:
          !state.deployEContractsLoading &&
          (state.deployEContractsLoaded || state.deployEContracts.length > 0),
        eContractsError: state.deployEContractsError,
        userInfo: state.deployUserInfo,
      });
      if (!readiness.eligibleByObservedCriteria) {
        state.deployArmedAction = '';
        state.deployNotice = readiness.hint || readiness.statusLabel;
        state.deployNoticeTone = 'warn';
        renderConfirm();
        return {
          status: 'error',
          reason: 'cmr_phone_not_ready',
          outcome: 'needs_info',
          mutationAttempted: false,
          message: state.deployNotice,
        };
      }
    }
    return runDeployMutation({
      busyKey: 'edit_cmr_phone',
      pendingText: 'Đang gửi đổi SĐT CMR (1 lần) và chờ 15s đọc lại đủ chữ số…',
      fallbackErr: 'Không cập nhật được SĐT CMR.',
      logAction: 'Đổi SĐT CMR phiếu TK',
      fn: (snap, beforeDispatch) =>
        updateDeploymentCameraPhone({
          objId: snap.objId,
          supId: snap.supId,
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          hash: snap.hash,
          oldPhoneNumberToken: frozenToken,
          phoneNumber: check.value,
          grant: snap.grant,
          beforeDispatch,
        }),
      onOk: async (res, _snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        state.deployEditingPhoneToken = '';
        state.deployEditingPhoneValue = '';
        if (Array.isArray(res.rows)) {
          state.deployPhones = res.rows;
          state.deployPhonesLoaded = true;
          state.deployPhonesError = '';
        }
        if (res.phoneToken && res.phone) {
          state.deployRevealedPhones = {
            ...state.deployRevealedPhones,
            [res.phoneToken]: res.phone,
          };
        }
      },
    });
  }

  function handleDeployReassignSubmit() {
    let capturedReassign = null;
    return runDeployMutation({
      busyKey: 'reassign_emp',
      pendingText: 'Đang gửi lệnh phân tuyến KTV & đối chiếu lại…',
      fallbackErr: 'Phân tuyến không thành công.',
      logAction: 'Phân tuyến KTV',
      validateSync: (snap) => {
        const partnerData = uiTicketClonePlain(state.deployReassignPartnerData);
        const partners =
          partnerData && Array.isArray(partnerData.Partners) ? partnerData.Partners : [];
        const selectedPartner =
          partners.find((p) => String(p.Partner) === String(state.deployReassignPartnerId)) || null;
        const blocks = selectedPartner
          ? filterBlocksByPartner(partnerData, selectedPartner.Partner)
          : [];
        const selectedBlock =
          blocks.find((b) => String(b.Id) === String(state.deployReassignBlockId)) || null;
        const employees = selectedBlock ? filterEmployeesByBlock(partnerData, selectedBlock.Id) : [];
        const selectedEmployee =
          employees.find(
            (e) => String(e.CodeEmployee) === String(state.deployReassignEmpCode)
          ) || null;
        const reasonOptions = parseDataFilterOptions(
          state.deployDataFilter,
          DEPLOYMENT_CATALOG_KEYS.REASON_CHANGE_EMPLOYEE
        );
        const selectedReason =
          reasonOptions.find((r) => String(r.id) === String(state.deployReassignReasonId)) || null;
        const selectedLocationId = String(state.deployReassignLocationId || '');
        const check = validateAndBuildReassignPayload({
          objId: snap.objId,
          supId: snap.supId,
          contract: snap.contract,
          locationId: selectedLocationId,
          partnerData,
          partner: selectedPartner,
          block: selectedBlock,
          employee: selectedEmployee,
          reason: selectedReason,
        });
        if (!check.valid) {
          return { status: 'validation_error', message: check.error };
        }
        capturedReassign = {
          locationId: selectedLocationId,
          partnerData,
          partner: uiTicketClonePlain(selectedPartner),
          block: uiTicketClonePlain(selectedBlock),
          employee: uiTicketClonePlain(selectedEmployee),
          reason: uiTicketClonePlain(selectedReason),
          supportEmpsFallback: uiTicketClonePlain((snap.ticketCopy && snap.ticketCopy.supportEmps) || []),
        };
        return null;
      },
      fn: (curSnap, beforeDispatch) =>
        reassignDeploymentEmployee({
          objId: curSnap.objId,
          supId: curSnap.supId,
          contract: curSnap.contract,
          expectedContract: curSnap.expectedContract,
          locationId: capturedReassign.locationId,
          partnerData: capturedReassign.partnerData,
          partner: capturedReassign.partner,
          block: capturedReassign.block,
          employee: capturedReassign.employee,
          reason: capturedReassign.reason,
          grant: curSnap.grant,
          beforeDispatch,
        }),
      onOk: async (res, curSnap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        const targetPartner = capturedReassign.partner;
        const targetBlock = capturedReassign.block;
        const targetEmployee = capturedReassign.employee;
        const isDemoRes = res.mode === 'demo';
        const nextMainEmp = res.mainEmp
          ? res.mainEmp
          : isDemoRes
          ? {
              account: targetEmployee.InsideAccount || '',
              name: targetEmployee.InsideAccount || '',
              phone: '',
              code: String(targetEmployee.CodeEmployee ?? ''),
              status: 1,
            }
          : null;
        const nextSupportEmps = Array.isArray(res.supportEmps)
          ? res.supportEmps
          : isDemoRes
          ? capturedReassign.supportEmpsFallback
          : null;

        if (state.deploySummary && Array.isArray(state.deploySummary.tickets)) {
          const updatedTickets = state.deploySummary.tickets.map((t) =>
            ticketSafetyParseStrictInt(t.supId) === curSnap.supId
              ? {
                  ...t,
                  mainEmp: nextMainEmp || t.mainEmp,
                  supportEmps: nextSupportEmps !== null ? nextSupportEmps : t.supportEmps,
                  deptId: isDemoRes
                    ? Number((targetPartner && targetPartner.Code) ?? t.deptId)
                    : t.deptId,
                  partnerId: isDemoRes
                    ? Number((targetPartner && targetPartner.Partner) ?? t.partnerId)
                    : t.partnerId,
                  blockId: isDemoRes
                    ? Number((targetBlock && targetBlock.Id) ?? t.blockId)
                    : t.blockId,
                  blockDepName: isDemoRes
                    ? String((targetBlock && targetBlock.SubName) || t.blockDepName || '')
                    : t.blockDepName,
                }
              : t
          );
          const updatedActive =
            updatedTickets.find((t) => ticketSafetyParseStrictInt(t.supId) === curSnap.supId) ||
            state.deploySummary.ticket;
          state.deploySummary = {
            ...state.deploySummary,
            tickets: updatedTickets,
            ticket: updatedActive,
          };
        }

        state.deployReassignEmpCode = '';
        state.deployReassignReasonId = '';
        state.deployReassignSearch = '';
      },
    });
  }

  function cloneMaintEquipmentRows(rows = []) {
    return (Array.isArray(rows) ? rows : []).map((r) => uiTicketClonePlain(r));
  }

  function normalizeMaintErrorRowFromDb(row) {
    const src = row && typeof row === 'object' ? row : {};
    const procs = Array.isArray(src.ProcessingDiretions) ? src.ProcessingDiretions : [];
    return {
      ServiceCode: String(src.ServiceCode || ''),
      InitStatusCode: String(src.InitStatusCode || ''),
      ErrorElementCode: String(src.ErrorElementCode || ''),
      ErrorReasonCode: String(src.ErrorReasonCode || ''),
      ProcessingDiretions: procs
        .map((d) => ({
          ProcessingDiretionCode: String((d && (d.ProcessingDiretionCode || d.Code)) || ''),
          LevelId: Number((d && (d.LevelId ?? d.Value ?? 5001)) || 5001),
        }))
        .filter((d) => Boolean(d.ProcessingDiretionCode)),
    };
  }

  function applyMaintTicketDraft(ticket, materials, initAndErrors) {
    const matNorm = normalizeMaintenanceMaterials(materials);
    state.maintMaterials = matNorm;
    state.maintEditUse = cloneMaintEquipmentRows(matNorm.lstUse);
    state.maintEditReturn = cloneMaintEquipmentRows(matNorm.lstReturn);
    state.maintEditErrors = (Array.isArray(initAndErrors) ? initAndErrors : []).map(
      normalizeMaintErrorRowFromDb
    );
    state.maintRepName = ticket ? String(ticket.repreName || '') : '';
    state.maintRepRelation = ticket ? String(ticket.repreRelation || '') : '';
    state.maintRepPhone = ticket ? String(ticket.reprePhone || '') : '';
    state.maintUrgent =
      ticket && ticket.urgentNew !== null && ticket.urgentNew !== undefined
        ? String(ticket.urgentNew)
        : '';
    state.maintNonSetHiFpt =
      ticket && ticket.nonSetHiFpt !== null && ticket.nonSetHiFpt !== undefined
        ? String(ticket.nonSetHiFpt)
        : '';
    state.maintReasonInCable =
      ticket && ticket.reasonInCable !== null && ticket.reasonInCable !== undefined
        ? String(ticket.reasonInCable)
        : '';
    state.maintReasonMyBao =
      ticket && ticket.reasonMyBaoUnAcceptance !== null && ticket.reasonMyBaoUnAcceptance !== undefined
        ? String(ticket.reasonMyBaoUnAcceptance)
        : '';
    state.maintLink1 = ticket ? String(ticket.link1 || '') : '';
    state.maintLink2 = ticket ? String(ticket.link2 || '') : '';
    state.maintLengthLink = ticket ? String(ticket.lengthLink ?? 0) : '0';
    state.maintTargetStatus = ticket ? String(ticket.finalStatus ?? 1) : '1';
    const initServices =
      state.maintCatalogInit &&
      state.maintCatalogInit.Service &&
      Array.isArray(state.maintCatalogInit.Service.Infos)
        ? state.maintCatalogInit.Service.Infos
        : [];
    if (!state.maintErrServiceCode && initServices.length > 0) {
      state.maintErrServiceCode = String(initServices[0].Code || '');
    }
  }

  function syncMaintTicketIntoList(nextTicket) {
    if (!nextTicket || !Array.isArray(state.maintTickets)) return;
    const targetSupId = ticketSafetyParseStrictInt(nextTicket.supId);
    if (!ticketSafetyIsPositiveSafeInt(targetSupId)) return;
    state.maintTickets = state.maintTickets.map((t) =>
      t && ticketSafetyParseStrictInt(t.supId) === targetSupId ? nextTicket : t
    );
  }

  function buildMaintWriteSnapshot() {
    if (!state.confirmAction || state.confirmAction.id !== 'maint_ticket') {
      return { ok: false, message: 'Cửa sổ phiếu bảo trì đã đóng.' };
    }
    const contract = state.maintContract;
    const ticket = state.maintTicket;
    if (!contract || !ticket) {
      return { ok: false, message: 'Thiếu dữ liệu phiếu bảo trì đang mở.' };
    }
    const loadedContract = normalizeContractId(contract.contract || '');
    const inputContract = normalizeContractId(state.contractInput || '');
    if (!loadedContract || !inputContract) {
      return {
        ok: false,
        status: 'contract_mismatch',
        message: 'Thiếu mã hợp đồng đang nhập hoặc mã hợp đồng xác thực trên phiếu bảo trì.',
      };
    }
    if (loadedContract !== inputContract) {
      return {
        ok: false,
        status: 'contract_mismatch',
        message: `Bị chặn do lệch hợp đồng: đang nhập ${inputContract}, phiếu đang tải ${loadedContract}.`,
      };
    }
    const contractObjId = ticketSafetyParseStrictInt(contract.objId);
    const ticketObjId = ticketSafetyParseStrictInt(ticket.objId);
    const supId = ticketSafetyParseStrictInt(ticket.supId);
    if (!ticketSafetyIsPositiveSafeInt(contractObjId) || !ticketSafetyIsPositiveSafeInt(supId)) {
      return { ok: false, message: 'Thiếu ObjId hoặc SupId hợp lệ của phiếu bảo trì.' };
    }
    if (ticketObjId === null || ticketObjId !== contractObjId) {
      return {
        ok: false,
        status: 'contract_mismatch',
        message: `Bị chặn: ObjId trên phiếu (${ticketObjId ?? 'trống'}) không khớp ObjId hợp đồng (${contractObjId}).`,
      };
    }
    const ticketRows = Array.isArray(state.maintTickets) ? state.maintTickets : [];
    const matchedRows = ticketRows.filter((t) => t && ticketSafetyParseStrictInt(t.supId) === supId);
    if (matchedRows.length !== 1) {
      return {
        ok: false,
        status: 'contract_mismatch',
        message: matchedRows.length > 1
          ? `Phát hiện nhiều phiếu bảo trì trùng SupId ${supId}.`
          : `Không tìm thấy duy nhất phiếu bảo trì SupId ${supId}.`,
      };
    }
    if (
      matchedRows[0].objId !== undefined &&
      matchedRows[0].objId !== null &&
      ticketSafetyParseStrictInt(matchedRows[0].objId) !== contractObjId
    ) {
      return {
        ok: false,
        status: 'contract_mismatch',
        message: `ObjId dòng phiếu trong danh sách không khớp ${contractObjId}.`,
      };
    }
    const comboCopy = uiTicketClonePlain(state.maintComboConfig || []);
    return {
      ok: true,
      snapshot: {
        gen: Number(state.confirmGeneration) || 0,
        reqSeq: Number(state.maintReqSeq) || 0,
        modalKind: 'maint_ticket',
        contract: loadedContract,
        expectedContract: inputContract,
        objId: contractObjId,
        supId,
        ticketNo: String(ticket.no || ''),
        finalStatus: ticketSafetyParseStrictInt(ticket.finalStatus),
        accountModify: String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim(),
        locationId:
          ticketSafetyParseStrictInt(contract.locationId) ||
          ticketSafetyParseStrictInt(state.maintUserInfo && state.maintUserInfo.LocationId) ||
          0,
        ticketCopy: uiTicketClonePlain(ticket),
        editUse: uiTicketClonePlain(state.maintEditUse || []),
        editReturn: uiTicketClonePlain(state.maintEditReturn || []),
        editErrors: uiTicketClonePlain(state.maintEditErrors || []),
        repDraft: {
          repreName: String(state.maintRepName || ''),
          repreRelation: String(state.maintRepRelation || ''),
          reprePhone: String(state.maintRepPhone || ''),
        },
        noteDraft: {
          noteText: String(state.maintNoteDraft || '').trim(),
          noteCode: String(state.maintNoteCode || MAINT_DISCUSSION_CODES.TICKET_NOTE),
        },
        infoDraft: {
          urgentType: state.maintUrgent || null,
          nonSetHiFpt: state.maintNonSetHiFpt || null,
          reasonInCable: state.maintReasonInCable || null,
          reasonMyBao: state.maintReasonMyBao || null,
          link1: String(state.maintLink1 || ''),
          link2: String(state.maintLink2 || ''),
          lengthLinkRaw: state.maintLengthLink,
          targetStatusRaw: state.maintTargetStatus,
          comboConfigCopy: comboCopy,
        },
      },
    };
  }

  function isMaintSnapshotCurrent(snap, expectedToken = 0) {
    if (!snap || !state.confirmAction || state.confirmAction.id !== 'maint_ticket') return false;
    if ((Number(state.confirmGeneration) || 0) !== snap.gen) return false;
    if ((Number(state.maintReqSeq) || 0) !== snap.reqSeq) return false;
    if (expectedToken > 0 && activeMaintOpToken !== expectedToken) return false;
    const contract = state.maintContract;
    const ticket = state.maintTicket;
    if (!contract || !ticket) return false;
    const curLoaded = normalizeContractId(contract.contract || '');
    const curInput = normalizeContractId(state.contractInput || '');
    if (!curLoaded || !curInput || curLoaded !== snap.contract || curInput !== snap.contract) {
      return false;
    }
    if (
      ticketSafetyParseStrictInt(contract.objId) !== snap.objId ||
      ticketSafetyParseStrictInt(ticket.objId) !== snap.objId ||
      ticketSafetyParseStrictInt(ticket.supId) !== snap.supId
    ) {
      return false;
    }
    const ticketRows = Array.isArray(state.maintTickets) ? state.maintTickets : [];
    const matchedRows = ticketRows.filter((t) => t && ticketSafetyParseStrictInt(t.supId) === snap.supId);
    if (matchedRows.length !== 1) return false;
    if (
      matchedRows[0].objId !== undefined &&
      matchedRows[0].objId !== null &&
      ticketSafetyParseStrictInt(matchedRows[0].objId) !== snap.objId
    ) {
      return false;
    }
    return true;
  }

  async function loadMaintTicketModal(rawContractId, selectedSupId = 0) {
    if (isAnyTicketWriteBusy()) return;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.maintReqSeq) || 0) + 1;
    state.maintReqSeq = reqSeq;
    const prevTab = state.maintTab || 'overview';
    resetMaintModalState();
    state.maintTab = prevTab;
    state.maintLoading = true;
    renderConfirm();

    const selectedCheck = ticketSafetyClassifySelectedId(selectedSupId);
    if (!selectedCheck.valid) {
      state.maintLoading = false;
      state.maintError = 'Bị chặn: SupId phiếu được chọn không hợp lệ.';
      renderConfirm();
      return;
    }
    const cleanId = normalizeContractId(rawContractId || '');
    const hadInitialInput = Boolean(cleanId);
    const startInputContract = normalizeContractId(state.contractInput || '');
    const parsedSelectedSupId = selectedCheck.value || 0;
    const cached = cleanId ? getCachedInsideContract(cleanId) : null;
    try {
      const res = await fetchMaintenanceTicket(cleanId, {
        pageLocation: pageWindow ? pageWindow.location : null,
        selectedSupId: parsedSelectedSupId,
        cachedObjId: (cached && ticketSafetyParseStrictInt(cached.objID)) || 0,
      });
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'maint_ticket' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.maintReqSeq) || 0) !== reqSeq ||
        isAnyTicketWriteBusy() ||
        normalizeContractId(state.contractInput || '') !== startInputContract
      ) {
        return;
      }
      state.maintLoading = false;
      if (res.status !== 'ok') {
        state.maintError = res.message || 'Không tải được Phiếu bảo trì FOX-ERP.';
        state.maintLoginUrl = res.loginUrl || MAINT_ENDPOINTS.foxTicketPage;
        state.maintLoginLabel = res.loginLabel || 'Đăng nhập IAM';
        renderConfirm();
        return;
      }

      const loadedContract = normalizeContractId((res.contract && res.contract.contract) || '');
      if (!loadedContract || (hadInitialInput && loadedContract !== cleanId)) {
        state.maintError = loadedContract
          ? `Bị chặn: phiếu bảo trì trả về thuộc hợp đồng ${loadedContract}, không khớp ${cleanId}.`
          : 'Bị chặn: phiếu bảo trì trả về thiếu mã hợp đồng xác thực.';
        renderConfirm();
        return;
      }
      const resObjId = ticketSafetyParseStrictInt(res.contract && res.contract.objId);
      if (
        res.ticket &&
        (!ticketSafetyIsPositiveSafeInt(resObjId) ||
          ticketSafetyParseStrictInt(res.ticket.objId) !== resObjId)
      ) {
        state.maintError = 'Bị chặn: ObjId phiếu bảo trì không khớp ObjId hợp đồng.';
        renderConfirm();
        return;
      }
      if (selectedCheck.hasSelection) {
        const retTicket = res.ticket || null;
        const retTickets = Array.isArray(res.tickets) ? res.tickets : null;
        const retSupId = retTicket ? ticketSafetyParseStrictInt(retTicket.supId) : null;
        const listMatchCount = retTickets
          ? retTickets.filter((t) => t && ticketSafetyParseStrictInt(t.supId) === parsedSelectedSupId).length
          : 1;
        if (!retTicket || retSupId !== parsedSelectedSupId || listMatchCount !== 1) {
          state.maintError = `Bị chặn: phiếu bảo trì trả về không khớp duy nhất SupId ${parsedSelectedSupId} đã chọn.`;
          renderConfirm();
          return;
        }
      }

      state.maintHash = res.hash || '';
      state.maintFoxUrl = res.foxTicketUrl || '';
      state.maintPartnerUrl = res.partnerTicketUrl || '';
      state.maintContract = res.contract || null;
      state.maintUserInfo = res.userInfo || null;
      state.maintPermissions = res.permissions || {};
      state.maintComboConfig = Array.isArray(res.comboConfig) ? res.comboConfig : [];
      state.maintTicketStatusCfg = res.ticketStatusCfg || null;
      state.maintCatalogInit = res.catalogInit || null;
      state.maintExportCatalog = Array.isArray(res.exportCatalog) ? res.exportCatalog : [];
      state.maintContractProducts = Array.isArray(res.contractProducts) ? res.contractProducts : [];
      state.maintTickets = Array.isArray(res.tickets) ? res.tickets : [];
      state.maintTicket = res.ticket || null;
      state.maintInitAndErrors = Array.isArray(res.initAndErrors) ? res.initAndErrors : [];
      state.maintDiscussions = Array.isArray(res.discussions) ? res.discussions : [];
      state.maintReimbursementStatus = Number(res.reimbursementStatus ?? 0);
      state.maintBbntRecords = Array.isArray(res.bbntRecords) ? res.bbntRecords : [];
      applyMaintTicketDraft(state.maintTicket, res.materials, state.maintInitAndErrors);

      addLog(
        'Inside',
        'Mở phiếu bảo trì',
        (state.maintTicket && state.maintTicket.no) || loadedContract,
        res.mode === 'demo' ? 'demo' : 'ok'
      );
      renderConfirm();

      if (state.maintTab === 'materials') {
        loadMaintMaterialCatalogs({ forceReload: true });
      } else if (state.maintTab === 'service' && state.maintErrServiceCode) {
        loadMaintErrorCatalogForService(state.maintErrServiceCode);
      } else if (state.maintTab === 'lookup') {
        loadMaintLookupSection(state.maintLookupKind || 'appointment', { forceReload: true });
      }
    } catch {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'maint_ticket' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.maintReqSeq) || 0) !== reqSeq ||
        normalizeContractId(state.contractInput || '') !== startInputContract
      ) {
        return;
      }
      state.maintLoading = false;
      state.maintError = 'Lỗi tải Phiếu bảo trì.';
      state.maintLoginUrl = MAINT_ENDPOINTS.foxTicketPage;
      state.maintLoginLabel = 'Mở FOX-ERP';
      renderConfirm();
    }
  }

  async function switchMaintTicketSupId(rawSupId) {
    if (isAnyTicketWriteBusy()) return;
    const contract = state.maintContract;
    const tickets = Array.isArray(state.maintTickets) ? state.maintTickets : [];
    const parsedSupId = ticketSafetyParseStrictInt(rawSupId);
    if (!contract || !ticketSafetyIsPositiveSafeInt(parsedSupId)) return;
    const matched = tickets.filter((t) => t && ticketSafetyParseStrictInt(t.supId) === parsedSupId);
    if (matched.length !== 1) return;
    const nextTicket = matched[0];
    if (state.maintTicket && ticketSafetyParseStrictInt(state.maintTicket.supId) === parsedSupId) {
      return;
    }
    const expectedContract = normalizeContractId(contract.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(contract.objId) || 0;
    const nextTicketObjId = ticketSafetyParseStrictInt(nextTicket.objId);
    if (!expectedContract || !ticketSafetyIsPositiveSafeInt(expectedObjId) || nextTicketObjId !== expectedObjId) {
      state.maintNotice = 'Bị chặn chuyển phiếu: ObjId hoặc hợp đồng của phiếu được chọn không khớp.';
      state.maintNoticeTone = 'error';
      renderConfirm();
      return;
    }

    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.maintReqSeq) || 0) + 1;
    state.maintReqSeq = reqSeq;
    state.maintDetailSeq = (Number(state.maintDetailSeq) || 0) + 1;
    state.maintMatCatalogSeq = (Number(state.maintMatCatalogSeq) || 0) + 1;
    state.maintErrCatalogSeq = (Number(state.maintErrCatalogSeq) || 0) + 1;
    state.maintLookupSeq = (Number(state.maintLookupSeq) || 0) + 1;
    state.maintExtendsSeq = (Number(state.maintExtendsSeq) || 0) + 1;
    state.maintEmpInfoSeq = (Number(state.maintEmpInfoSeq) || 0) + 1;
    state.maintLookupLoading = false;
    state.maintLookupError = '';
    state.maintLookupData = {};
    state.maintExtendsData = null;
    state.maintExtendsLoading = false;
    state.maintEmpInfoData = null;
    state.maintEmpInfoLoading = false;
    state.maintEmpInfoError = '';
    state.maintBbntOpening = false;
    state.maintUrgentReplyDraft = null;
    state.maintUrgentReplyPreview = null;
    state.maintUrgentPreviewError = '';
    maintUrgentComposerRenderSeq += 1;
    state.maintDemarcationDraft = null;
    state.maintDemarcationPreview = null;
    state.maintDemarcationPreviewError = '';
    maintDemarcationComposerRenderSeq += 1;
    state.maintAppointmentDraft = null;
    state.maintAppointmentPreview = null;
    state.maintAppointmentPreviewError = '';
    maintAppointmentComposerRenderSeq += 1;
    state.maintPriorityPreview = null;
    state.maintPriorityPreviewError = '';
    maintPriorityComposerRenderSeq += 1;
    state.maintMatCatalogLoading = false;
    state.maintMatCatalogError = '';
    state.maintErrorCatalogLoading = false;
    state.maintErrorCatalogError = '';
    state.maintTicket = nextTicket;
    state.maintArmedAction = '';
    state.maintNotice = `Đang tải chi tiết ${nextTicket.no}…`;
    state.maintNoticeTone = 'info';
    state.maintMatCatalogLoaded = false;
    renderConfirm();

    const frozenTicket = uiTicketClonePlain(nextTicket);
    const stillSameSwitchCtx = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'maint_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.maintReqSeq) || 0) === reqSeq &&
          state.maintContract &&
          normalizeContractId(state.maintContract.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
          state.maintTicket &&
          ticketSafetyParseStrictInt(state.maintTicket.supId) === parsedSupId
      );

    try {
      const detail = await fetchMaintenanceTicketDetail({
        objId: expectedObjId,
        supId: parsedSupId,
        ticket: frozenTicket,
      });
      if (!stillSameSwitchCtx()) return;
      if (detail && detail.status === 'error') {
        state.maintNotice = detail.message || 'Không tải được chi tiết phiếu bảo trì.';
        state.maintNoticeTone = 'error';
        renderConfirm();
        return;
      }
      state.maintInitAndErrors = Array.isArray(detail.initAndErrors) ? detail.initAndErrors : [];
      state.maintDiscussions = Array.isArray(detail.discussions) ? detail.discussions : [];
      state.maintReimbursementStatus = Number(detail.reimbursementStatus ?? 0);
      state.maintBbntRecords = Array.isArray(detail.bbntRecords) ? detail.bbntRecords : [];
      applyMaintTicketDraft(frozenTicket, detail.materials, state.maintInitAndErrors);
      state.maintNotice = '';
      renderConfirm();
      if (state.maintTab === 'materials') {
        loadMaintMaterialCatalogs({ forceReload: true });
      } else if (state.maintTab === 'service' && state.maintErrServiceCode) {
        loadMaintErrorCatalogForService(state.maintErrServiceCode);
      } else if (state.maintTab === 'lookup') {
        loadMaintLookupSection(state.maintLookupKind || 'appointment', { forceReload: true });
      }
    } catch (err) {
      if (!stillSameSwitchCtx()) return;
      state.maintNotice = 'Không tải được chi tiết phiếu bảo trì.';
      state.maintNoticeTone = 'error';
      renderConfirm();
    }
  }

  function maintBuildUrgentParentKey(contract, objId, supId, latest) {
    if (!latest || !latest.id || !latest.urgentNumber) return '';
    return `${normalizeContractId(contract || '')}:${objId}:${supId}:${latest.id}:${latest.urgentNumber}`;
  }

  function maintSyncUrgentDraftFromData(contractStr, objId, supId, data, { resetDraft = false } = {}) {
    if (!data || !data.latest) {
      state.maintUrgentReplyDraft = null;
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = '';
      return;
    }
    const parentKey = maintBuildUrgentParentKey(contractStr, objId, supId, data.latest);
    if (!resetDraft && state.maintUrgentReplyDraft && state.maintUrgentReplyDraft.parentKey === parentKey) {
      return;
    }
    const opts = Array.isArray(data.statusOptions) ? data.statusOptions : [];
    const hasMatchedStatus =
      data.latest.status != null && opts.some((o) => o && o.value === data.latest.status);
    state.maintUrgentReplyDraft = {
      parentKey,
      status: hasMatchedStatus ? String(data.latest.status) : '',
      notes: String(data.latest.latestReplyNote || ''),
    };
    state.maintUrgentReplyPreview = null;
    state.maintUrgentPreviewError = '';
  }

  /**
   * Tạo bản xem trước cục bộ cho phản hồi giục tiến độ (chỉ kiểm tra và dựng JSON, không gửi FOX-ERP).
   */
  function handleMaintPreviewUrgentReply() {
    if (!state.confirmAction || state.confirmAction.id !== 'maint_ticket') {
      state.maintUrgentReplyPreview = null;
      return {
        status: 'error',
        reason: 'urgent_preview_not_active',
        outcome: 'failed',
        mutationAttempted: false,
        message: 'Chỉ xem trước được phản hồi giục tiến độ khi đang mở Phiếu bảo trì.',
      };
    }
    if (isAnyTicketWriteBusy()) {
      state.maintUrgentReplyPreview = null;
      return {
        status: 'error',
        reason: 'write_in_flight',
        outcome: 'blocked',
        mutationAttempted: false,
        message: 'Đang có thao tác ghi phiếu khác chưa xong. Vui lòng đợi hoàn tất.',
      };
    }
    if (state.maintTab !== 'lookup' || state.maintLookupKind !== 'urgent' || state.maintLookupLoading) {
      const onUrgentSection = state.maintTab === 'lookup' && state.maintLookupKind === 'urgent';
      const msg = state.maintLookupLoading
        ? 'Đang tải dữ liệu giục tiến độ, vui lòng đợi hoàn tất trước khi xem trước.'
        : 'Vui lòng mở đúng mục Tra cứu → Giục tiến độ để xem trước phản hồi.';
      state.maintUrgentReplyPreview = null;
      if (onUrgentSection) {
        state.maintUrgentPreviewError = msg;
        renderConfirm();
      }
      return {
        status: 'error',
        reason: state.maintLookupLoading ? 'urgent_lookup_loading' : 'urgent_preview_not_active',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    const snapCheck = buildMaintWriteSnapshot();
    if (!snapCheck.ok) {
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = snapCheck.message || 'Không xác minh được ngữ cảnh phiếu bảo trì.';
      renderConfirm();
      return { ...snapCheck, outcome: 'failed', mutationAttempted: false };
    }
    const snap = snapCheck.snapshot;
    const data = state.maintLookupData ? state.maintLookupData.urgent : null;
    if (!data) {
      const msg = 'Chưa tải được dữ liệu giục tiến độ hiện tại.';
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = msg;
      renderConfirm();
      return { status: 'error', reason: 'missing_urgent_data', outcome: 'failed', mutationAttempted: false, message: msg };
    }
    if (data.composerError) {
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = data.composerError;
      renderConfirm();
      return {
        status: 'error',
        reason: 'urgent_composer_blocked',
        outcome: 'failed',
        mutationAttempted: false,
        message: data.composerError,
      };
    }
    const parentKey = maintBuildUrgentParentKey(snap.contract, snap.objId, snap.supId, data.latest);
    if (!state.maintUrgentReplyDraft || state.maintUrgentReplyDraft.parentKey !== parentKey) {
      const msg = 'Dữ liệu nháp phản hồi giục tiến độ không khớp bản ghi hiện tại.';
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = msg;
      renderConfirm();
      return { status: 'error', reason: 'stale_urgent_draft', outcome: 'failed', mutationAttempted: false, message: msg };
    }
    const ticket = snap.ticketCopy || {};
    const res = buildMaintenanceUrgentReplyPreview({
      contract: snap.contract,
      expectedContract: snap.expectedContract,
      objId: snap.objId,
      supId: snap.supId,
      ticketCode: ticket.srCode || '',
      account: snap.accountModify,
      latest: data.latest,
      urgentItems: data.items,
      status: state.maintUrgentReplyDraft.status,
      notes: state.maintUrgentReplyDraft.notes,
      comboConfig: (snap.infoDraft && snap.infoDraft.comboConfigCopy) || state.maintComboConfig || [],
      backlogs: state.maintTicketStatusCfg && state.maintTicketStatusCfg.Backlogs,
      finalStatus: snap.finalStatus,
    });
    if (res.status === 'ok') {
      state.maintUrgentReplyPreview = res;
      state.maintUrgentPreviewError = '';
    } else {
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = res.message || 'Không tạo được bản xem trước phản hồi giục tiến độ.';
    }
    renderConfirm();
    return res;
  }

  /**
   * Gửi phản hồi giục tiến độ BT lên FOX-ERP (xác nhận 2 bước + preflight + gửi 1 lần + đọc lại đối chiếu).
   */
  function handleMaintSendUrgentReply() {
    let previewRes = null;
    return runMaintMutation({
      busyKey: 'urgent_reply',
      pendingText: 'Đang gửi phản hồi giục tiến độ lên FOX-ERP…',
      fallbackErr: 'Cập nhật giục tiến độ không thành công.',
      logAction: 'Phản hồi giục tiến độ BT',
      validateSync: (snap) => {
        const res = handleMaintPreviewUrgentReply();
        if (!res || res.status !== 'ok') {
          return {
            status: (res && res.status) || 'validation_error',
            message: (res && res.message) || 'Chưa đủ điều kiện gửi phản hồi giục tiến độ.',
          };
        }
        previewRes = res;
        return null;
      },
      fn: (snap, beforeDispatch) => {
        const urgentData = (state.maintLookupData && state.maintLookupData.urgent) || {};
        const draft = state.maintUrgentReplyDraft || {};
        return replyMaintenanceUrgentDiscussion({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          ticketCode:
            (snap.ticketCopy && (snap.ticketCopy.srCode || (snap.ticketCopy.raw && snap.ticketCopy.raw.SrCode))) ||
            '',
          account: snap.accountModify,
          latest: urgentData.latest || null,
          urgentItems: urgentData.items || [],
          status: draft.status,
          notes: draft.notes,
          comboConfig: (snap.infoDraft && snap.infoDraft.comboConfigCopy) || state.maintComboConfig || [],
          backlogs: state.maintTicketStatusCfg && state.maintTicketStatusCfg.Backlogs,
          finalStatus: snap.finalStatus,
          beforeDispatch,
        });
      },
      onOk: (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        state.maintUrgentReplyPreview = null;
        state.maintUrgentPreviewError = '';
        if (res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
        }
        if (res.urgentData) {
          state.maintLookupData = { ...(state.maintLookupData || {}), urgent: res.urgentData };
          maintSyncUrgentDraftFromData(snap.contract, snap.objId, snap.supId, res.urgentData, {
            resetDraft: true,
          });
        }
      },
    });
  }

  function maintBuildDemarcationTicketKey(contract, objId, supId, ticket) {
    const supporter = String(
      (ticket && (ticket.supporter || (ticket.raw && ticket.raw.Partner))) || ''
    ).trim();
    const locId = ticketSafetyParseStrictInt(ticket && ticket.locationId) || 0;
    return JSON.stringify([normalizeContractId(contract || ''), objId, supId, locId, supporter]);
  }

  function maintSyncDemarcationDraftFromData(
    contractStr,
    objId,
    supId,
    ticket,
    data,
    { resetDraft = false } = {}
  ) {
    if (!data || data.canLoad === false) {
      state.maintDemarcationDraft = null;
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError = '';
      return;
    }
    const ticketKey = maintBuildDemarcationTicketKey(contractStr, objId, supId, ticket);
    if (!resetDraft && state.maintDemarcationDraft && state.maintDemarcationDraft.ticketKey === ticketKey) {
      return;
    }
    const partners = Array.isArray(data.partners) ? data.partners : [];
    const blocks = Array.isArray(data.blocks) ? data.blocks : [];
    const employees = Array.isArray(data.employees) ? data.employees : [];

    const rawPartnerId = String(
      (ticket && (ticket.partnerId || (ticket.raw && ticket.raw.PartnerId))) || ''
    ).trim();
    const matchedPartner =
      rawPartnerId && rawPartnerId !== '0'
        ? partners.find((p) => p && p.partnerId === rawPartnerId) || null
        : null;
    const partnerId = matchedPartner ? matchedPartner.partnerId : '';

    const rawBlockId = String(
      (ticket &&
        ((ticket.mainEmp && ticket.mainEmp.blockId) ||
          (ticket.raw && ticket.raw.AssignmentBlockIdEmp))) ||
        ''
    ).trim();
    const matchedBlock =
      partnerId && rawBlockId && rawBlockId !== '0'
        ? blocks.find((b) => b && b.partnerId === partnerId && b.id === rawBlockId) || null
        : null;
    const blockId = matchedBlock ? matchedBlock.id : '';

    const rawEmpCode = String(
      (ticket &&
        ((ticket.mainEmp && ticket.mainEmp.code) ||
          (ticket.raw && ticket.raw.AssignmentCodeEmp))) ||
        ''
    ).trim();
    const matchedEmp =
      partnerId && blockId && rawEmpCode
        ? employees.find(
            (e) =>
              e &&
              e.partnerId === partnerId &&
              e.blockId === blockId &&
              e.codeEmployee === rawEmpCode
          ) || null
        : null;
    const employeeCode = matchedEmp ? matchedEmp.codeEmployee : '';

    state.maintDemarcationDraft = {
      ticketKey,
      partnerId,
      blockId,
      employeeCode,
      causeId: '',
      note: '',
    };
    state.maintDemarcationPreview = null;
    state.maintDemarcationPreviewError = '';
  }

  /**
   * Tạo bản xem trước cục bộ cho Phân tuyến bảo trì (chỉ kiểm tra và dựng JSON, không gửi FOX-ERP).
   */
  function handleMaintPreviewDemarcation() {
    if (!state.confirmAction || state.confirmAction.id !== 'maint_ticket') {
      state.maintDemarcationPreview = null;
      return {
        status: 'error',
        reason: 'demarcation_preview_not_active',
        outcome: 'failed',
        mutationAttempted: false,
        message: 'Chỉ xem trước được Phân tuyến khi đang mở Phiếu bảo trì.',
      };
    }
    if (isAnyTicketWriteBusy()) {
      state.maintDemarcationPreview = null;
      return {
        status: 'error',
        reason: 'write_in_flight',
        outcome: 'blocked',
        mutationAttempted: false,
        message: 'Đang có thao tác ghi phiếu khác chưa xong. Vui lòng đợi hoàn tất.',
      };
    }
    if (state.maintTab !== 'lookup' || state.maintLookupKind !== 'demarcation' || state.maintLookupLoading) {
      const onDemarcSection = state.maintTab === 'lookup' && state.maintLookupKind === 'demarcation';
      const msg = state.maintLookupLoading
        ? 'Đang tải danh mục Phân tuyến, vui lòng đợi hoàn tất trước khi xem trước.'
        : 'Vui lòng mở đúng mục Tra cứu → Phân tuyến để xem trước.';
      state.maintDemarcationPreview = null;
      if (onDemarcSection) {
        state.maintDemarcationPreviewError = msg;
        renderConfirm();
      }
      return {
        status: 'error',
        reason: state.maintLookupLoading ? 'demarcation_lookup_loading' : 'demarcation_preview_not_active',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    const snapCheck = buildMaintWriteSnapshot();
    if (!snapCheck.ok) {
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError =
        snapCheck.message || 'Không xác minh được ngữ cảnh phiếu bảo trì.';
      renderConfirm();
      return { ...snapCheck, outcome: 'failed', mutationAttempted: false };
    }
    const snap = snapCheck.snapshot;
    const data = state.maintLookupData ? state.maintLookupData.demarcation : null;
    if (!data) {
      const msg = 'Chưa tải được danh mục Phân tuyến hiện tại.';
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError = msg;
      renderConfirm();
      return {
        status: 'error',
        reason: 'missing_assign_catalog',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    if (data.canLoad === false || data.composerError) {
      const msg = data.composerError || 'Không đủ điều kiện soạn xem trước Phân tuyến.';
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError = msg;
      renderConfirm();
      return {
        status: 'error',
        reason: data.blockedReason || data.composerReason || 'demarcation_composer_blocked',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    const ticket = snap.ticketCopy || {};
    const ticketKey = maintBuildDemarcationTicketKey(snap.contract, snap.objId, snap.supId, ticket);
    if (!state.maintDemarcationDraft || state.maintDemarcationDraft.ticketKey !== ticketKey) {
      const msg = 'Dữ liệu nháp Phân tuyến không khớp phiếu bảo trì hiện tại.';
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError = msg;
      renderConfirm();
      return {
        status: 'error',
        reason: 'stale_demarcation_draft',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    const res = buildMaintenanceDemarcationPreview({
      contract: snap.contract,
      expectedContract: snap.expectedContract,
      objId: snap.objId,
      supId: snap.supId,
      supporter: ticket.supporter || (ticket.raw && ticket.raw.Partner) || '',
      account: snap.accountModify,
      partnerId: state.maintDemarcationDraft.partnerId,
      blockId: state.maintDemarcationDraft.blockId,
      employeeCode: state.maintDemarcationDraft.employeeCode,
      causeId: state.maintDemarcationDraft.causeId,
      note: state.maintDemarcationDraft.note,
      catalogData: data,
      comboConfig: (snap.infoDraft && snap.infoDraft.comboConfigCopy) || state.maintComboConfig || [],
    });
    if (res.status === 'ok') {
      state.maintDemarcationPreview = res;
      state.maintDemarcationPreviewError = '';
    } else {
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError =
        res.message || 'Không tạo được bản xem trước Phân tuyến bảo trì.';
    }
    renderConfirm();
    return res;
  }

  /**
   * Gửi Phân tuyến bảo trì BT lên FOX-ERP (7 keys chuẩn, xác nhận 2 bước + preflight + gửi 1 lần + đọc lại).
   */
  function handleMaintSendDemarcation() {
    return runMaintMutation({
      busyKey: 'reassign_demarcation',
      pendingText: 'Đang gửi Phân tuyến bảo trì lên FOX-ERP…',
      fallbackErr: 'Phân tuyến bảo trì không thành công.',
      logAction: 'Phân tuyến bảo trì BT',
      validateSync: () => {
        const res = handleMaintPreviewDemarcation();
        if (!res || res.status !== 'ok') {
          return {
            status: (res && res.status) || 'validation_error',
            message: (res && res.message) || 'Chưa đủ điều kiện gửi Phân tuyến bảo trì.',
          };
        }
        return null;
      },
      fn: (snap, beforeDispatch) => {
        const ticket = snap.ticketCopy || {};
        const draft = state.maintDemarcationDraft || {};
        return reassignMaintenanceTicket({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          supporter: ticket.supporter || (ticket.raw && ticket.raw.Partner) || '',
          account: snap.accountModify,
          partnerId: draft.partnerId,
          blockId: draft.blockId,
          employeeCode: draft.employeeCode,
          causeId: draft.causeId,
          note: draft.note,
          catalogData: (state.maintLookupData && state.maintLookupData.demarcation) || null,
          comboConfig: (snap.infoDraft && snap.infoDraft.comboConfigCopy) || state.maintComboConfig || [],
          beforeDispatch,
        });
      },
      onOk: (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        state.maintDemarcationPreview = null;
        state.maintDemarcationPreviewError = '';
        if (res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
          applyMaintTicketDraft(res.ticket, state.maintMaterials, state.maintInitAndErrors);
        }
      },
    });
  }

  function maintBuildSimpleTicketKey(contract, objId, supId) {
    return JSON.stringify([normalizeContractId(contract || ''), objId, supId]);
  }

  function maintSyncAppointmentDraftFromData(
    contractStr,
    objId,
    supId,
    ticket,
    data,
    { resetDraft = false } = {}
  ) {
    if (!data) {
      state.maintAppointmentDraft = null;
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError = '';
      state.maintAppointment4DaysLoading = false;
      state.maintAppointment4DaysError = '';
      state.maintAppointment4DaysSlots = [];
      return;
    }
    const ticketKey = maintBuildSimpleTicketKey(contractStr, objId, supId);
    const dataDate = String(data.appointmentDate || '').trim();
    if (
      !resetDraft &&
      state.maintAppointmentDraft &&
      state.maintAppointmentDraft.ticketKey === ticketKey &&
      state.maintAppointmentDraft.appointmentDate === dataDate
    ) {
      return;
    }
    const prevCause =
      !resetDraft &&
      state.maintAppointmentDraft &&
      state.maintAppointmentDraft.ticketKey === ticketKey
        ? String(state.maintAppointmentDraft.causeId || '')
        : '';
    state.maintAppointmentDraft = {
      ticketKey,
      appointmentDate: dataDate,
      timezone: '',
      blue2Slot: null,
      causeId: prevCause,
    };
    state.maintAppointmentPreview = null;
    state.maintAppointmentPreviewError = '';
    state.maintAppointment4DaysLoading = false;
    state.maintAppointment4DaysError = '';
    state.maintAppointment4DaysSlots = [];
  }

  /**
   * Tải danh sách múi xanh 4 ngày (Blue2) khi người dùng chọn múi đỏ (AbilityDesc === 0).
   */
  async function loadMaintAppointment4DaysSlots() {
    if (isAnyTicketWriteBusy()) return;
    const contract = state.maintContract;
    const ticket = state.maintTicket;
    const apptData = state.maintLookupData ? state.maintLookupData.appointment_tick : null;
    const draft = state.maintAppointmentDraft;
    if (!contract || !ticket || !apptData || !draft || !draft.appointmentDate) return;
    const userLogin = String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim();
    if (!userLogin) return;

    const seq = (Number(state.maintAppointment4DaysSeq) || 0) + 1;
    state.maintAppointment4DaysSeq = seq;
    state.maintAppointment4DaysLoading = true;
    state.maintAppointment4DaysError = '';
    state.maintAppointment4DaysSlots = [];
    renderConfirm();
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.maintReqSeq) || 0;
    const expectedLookupSeq = Number(state.maintLookupSeq) || 0;
    const stillCurrent = () =>
      (Number(state.maintAppointment4DaysSeq) || 0) === seq &&
      (Number(state.confirmGeneration) || 0) === expectedGen &&
      (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
      (Number(state.maintLookupSeq) || 0) === expectedLookupSeq &&
      state.confirmAction &&
      state.confirmAction.id === 'maint_ticket' &&
      state.maintTab === 'lookup' &&
      state.maintLookupKind === 'appointment_tick';

    try {
      const res = await fetchMaintenanceAppointment4DaysSlots({
        contract,
        ticket,
        subTeam: apptData.subTeam,
        initAndErrors: state.maintInitAndErrors || [],
        catalogInit: state.maintCatalogInit || null,
        comboConfig: state.maintComboConfig || [],
        permissions: state.maintPermissions || null,
        userLogin,
        appointmentDate: draft.appointmentDate,
      });
      if (!stillCurrent()) return;
      if (res && res.status === 'ok') {
        state.maintAppointment4DaysSlots = Array.isArray(res.data) ? res.data : [];
        if (state.maintAppointment4DaysSlots.length === 0) {
          state.maintAppointment4DaysError = 'Không tìm thấy múi xanh 4 ngày khả dụng.';
        }
      } else {
        state.maintAppointment4DaysError =
          (res && res.message) || 'Không tải được múi xanh 4 ngày.';
      }
    } catch {
      if (!stillCurrent()) return;
      state.maintAppointment4DaysError = 'Lỗi tải múi xanh 4 ngày.';
    } finally {
      if (stillCurrent()) {
        state.maintAppointment4DaysLoading = false;
        renderConfirm();
      }
    }
  }

  /**
   * Tạo bản xem trước cục bộ cho Tích hẹn bảo trì (chỉ múi khả dụng AbilityDesc=1, khóa gửi thật).
   */
  function handleMaintPreviewAppointment() {
    if (!state.confirmAction || state.confirmAction.id !== 'maint_ticket') {
      state.maintAppointmentPreview = null;
      return {
        status: 'error',
        reason: 'appointment_preview_not_active',
        outcome: 'failed',
        mutationAttempted: false,
        message: 'Chỉ xem trước được Tích hẹn khi đang mở Phiếu bảo trì.',
      };
    }
    if (isAnyTicketWriteBusy()) {
      state.maintAppointmentPreview = null;
      return {
        status: 'error',
        reason: 'write_in_flight',
        outcome: 'blocked',
        mutationAttempted: false,
        message: 'Đang có thao tác ghi phiếu khác chưa xong. Vui lòng đợi hoàn tất.',
      };
    }
    if (
      state.maintTab !== 'lookup' ||
      state.maintLookupKind !== 'appointment_tick' ||
      state.maintLookupLoading
    ) {
      const onSection = state.maintTab === 'lookup' && state.maintLookupKind === 'appointment_tick';
      const msg = state.maintLookupLoading
        ? 'Đang tải danh sách múi hẹn, vui lòng đợi hoàn tất trước khi xem trước.'
        : 'Vui lòng mở đúng mục Tra cứu → Tích hẹn để xem trước.';
      state.maintAppointmentPreview = null;
      if (onSection) {
        state.maintAppointmentPreviewError = msg;
        renderConfirm();
      }
      return {
        status: 'error',
        reason: state.maintLookupLoading ? 'appointment_lookup_loading' : 'appointment_preview_not_active',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    const snapCheck = buildMaintWriteSnapshot();
    if (!snapCheck.ok) {
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError =
        snapCheck.message || 'Không xác minh được ngữ cảnh phiếu bảo trì.';
      renderConfirm();
      return { ...snapCheck, outcome: 'failed', mutationAttempted: false };
    }
    const snap = snapCheck.snapshot;
    const data = state.maintLookupData ? state.maintLookupData.appointment_tick : null;
    if (!data) {
      const msg = 'Chưa tải được dữ liệu múi hẹn hiện tại.';
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError = msg;
      renderConfirm();
      return {
        status: 'error',
        reason: 'missing_appointment_data',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    if (data.composerError) {
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError = data.composerError;
      renderConfirm();
      return {
        status: 'error',
        reason: data.composerReason || 'invalid_appointment_slots_schema',
        outcome: 'failed',
        mutationAttempted: false,
        message: data.composerError,
      };
    }
    const ticketKey = maintBuildSimpleTicketKey(snap.contract, snap.objId, snap.supId);
    if (!state.maintAppointmentDraft || state.maintAppointmentDraft.ticketKey !== ticketKey) {
      const msg = 'Dữ liệu nháp Tích hẹn không khớp phiếu bảo trì hiện tại.';
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError = msg;
      renderConfirm();
      return {
        status: 'error',
        reason: 'stale_appointment_draft',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    const res = buildMaintenanceAppointmentPreview({
      contract: snap.contract,
      expectedContract: snap.expectedContract,
      objId: snap.objId,
      supId: snap.supId,
      account: snap.accountModify,
      ticket: snap.ticketCopy || state.maintTicket,
      contractObj: state.maintContract,
      permissions: state.maintPermissions || null,
      initAndErrors: state.maintInitAndErrors || [],
      catalogInit: state.maintCatalogInit || null,
      comboConfig: (snap.infoDraft && snap.infoDraft.comboConfigCopy) || state.maintComboConfig || [],
      appointmentData: data,
      appointmentDate: state.maintAppointmentDraft.appointmentDate,
      timezone: state.maintAppointmentDraft.timezone,
      blue2Slot: state.maintAppointmentDraft.blue2Slot || null,
      causeId: state.maintAppointmentDraft.causeId,
    });
    if (res.status === 'ok') {
      state.maintAppointmentPreview = res;
      state.maintAppointmentPreviewError = '';
    } else {
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError =
        res.message || 'Không tạo được bản xem trước Tích hẹn bảo trì.';
    }
    renderConfirm();
    return res;
  }

  /**
   * Gửi Tích hẹn bảo trì BT lên FOX-ERP (xác nhận 2 bước + preflight + gửi 1 lần + đọc lại đối chiếu).
   */
  function handleMaintSendAppointment() {
    return runMaintMutation({
      busyKey: 'update_appointment',
      pendingText: 'Đang gửi Tích hẹn bảo trì lên FOX-ERP…',
      fallbackErr: 'Tích hẹn bảo trì không thành công.',
      logAction: 'Tích hẹn bảo trì BT',
      validateSync: () => {
        const res = handleMaintPreviewAppointment();
        if (!res || res.status !== 'ok') {
          return {
            status: (res && res.status) || 'validation_error',
            message: (res && res.message) || 'Chưa đủ điều kiện gửi Tích hẹn bảo trì.',
          };
        }
        return null;
      },
      fn: (snap, beforeDispatch) => {
        const draft = state.maintAppointmentDraft || {};
        return updateMaintenanceAppointment({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          account: snap.accountModify,
          ticket: snap.ticketCopy || state.maintTicket,
          contractObj: state.maintContract,
          permissions: state.maintPermissions || null,
          initAndErrors: state.maintInitAndErrors || [],
          catalogInit: state.maintCatalogInit || null,
          comboConfig: (snap.infoDraft && snap.infoDraft.comboConfigCopy) || state.maintComboConfig || [],
          appointmentData: (state.maintLookupData && state.maintLookupData.appointment_tick) || null,
          appointmentDate: draft.appointmentDate,
          timezone: draft.timezone,
          blue2Slot: draft.blue2Slot || null,
          causeId: draft.causeId,
          beforeDispatch,
        });
      },
      onOk: (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        state.maintAppointmentPreview = null;
        state.maintAppointmentPreviewError = '';
        if (res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
          applyMaintTicketDraft(res.ticket, state.maintMaterials, state.maintInitAndErrors);
        }
      },
    });
  }

  /**
   * Tạo bản xem trước cục bộ cho Ưu tiên phân công bảo trì (kiểm tra phiếu tồn, khóa gửi thật).
   */
  function handleMaintPreviewPriority() {
    if (!state.confirmAction || state.confirmAction.id !== 'maint_ticket') {
      state.maintPriorityPreview = null;
      return {
        status: 'error',
        reason: 'priority_preview_not_active',
        outcome: 'failed',
        mutationAttempted: false,
        message: 'Chỉ xem trước được Ưu tiên khi đang mở Phiếu bảo trì.',
      };
    }
    if (isAnyTicketWriteBusy()) {
      state.maintPriorityPreview = null;
      return {
        status: 'error',
        reason: 'write_in_flight',
        outcome: 'blocked',
        mutationAttempted: false,
        message: 'Đang có thao tác ghi phiếu khác chưa xong. Vui lòng đợi hoàn tất.',
      };
    }
    if (state.maintTab !== 'lookup' || state.maintLookupKind !== 'priority' || state.maintLookupLoading) {
      const onSection = state.maintTab === 'lookup' && state.maintLookupKind === 'priority';
      const msg = state.maintLookupLoading
        ? 'Đang tải năng lực ưu tiên, vui lòng đợi hoàn tất trước khi xem trước.'
        : 'Vui lòng mở đúng mục Tra cứu → Ưu tiên để xem trước.';
      state.maintPriorityPreview = null;
      if (onSection) {
        state.maintPriorityPreviewError = msg;
        renderConfirm();
      }
      return {
        status: 'error',
        reason: state.maintLookupLoading ? 'priority_lookup_loading' : 'priority_preview_not_active',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    const snapCheck = buildMaintWriteSnapshot();
    if (!snapCheck.ok) {
      state.maintPriorityPreview = null;
      state.maintPriorityPreviewError =
        snapCheck.message || 'Không xác minh được ngữ cảnh phiếu bảo trì.';
      renderConfirm();
      return { ...snapCheck, outcome: 'failed', mutationAttempted: false };
    }
    const snap = snapCheck.snapshot;
    const data = state.maintLookupData ? state.maintLookupData.priority : null;
    if (!data) {
      const msg = 'Chưa tải được thông tin năng lực ưu tiên hiện tại.';
      state.maintPriorityPreview = null;
      state.maintPriorityPreviewError = msg;
      renderConfirm();
      return {
        status: 'error',
        reason: 'missing_priority_quota',
        outcome: 'failed',
        mutationAttempted: false,
        message: msg,
      };
    }
    const ticket = snap.ticketCopy || state.maintTicket || {};
    const deptId = ticketSafetyParseStrictInt(ticket.deptId ?? (ticket.raw && ticket.raw.DeptId)) || 0;
    const res = buildMaintenancePriorityPreview({
      contract: snap.contract,
      expectedContract: snap.expectedContract,
      objId: snap.objId,
      supId: snap.supId,
      deptId,
      finalStatus: ticket.finalStatus,
      backlogs: state.maintTicketStatusCfg && state.maintTicketStatusCfg.Backlogs,
      account: snap.accountModify,
      priorityData: data,
    });
    if (res.status === 'ok') {
      state.maintPriorityPreview = res;
      state.maintPriorityPreviewError = '';
    } else {
      state.maintPriorityPreview = null;
      state.maintPriorityPreviewError =
        res.message || 'Không tạo được bản xem trước Ưu tiên bảo trì.';
    }
    renderConfirm();
    return res;
  }

  /**
   * Gửi Ưu tiên phân công BT lên FOX-ERP (kiểm tra phiếu tồn qua get-info-by-supid + 2 bước + đọc lại).
   */
  function handleMaintSendPriority() {
    return runMaintMutation({
      busyKey: 'update_priority',
      pendingText: 'Đang kiểm tra phiếu tồn & gửi Ưu tiên lên FOX-ERP…',
      fallbackErr: 'Cập nhật ưu tiên bảo trì không thành công.',
      logAction: 'Ưu tiên phân công BT',
      validateSync: () => {
        const res = handleMaintPreviewPriority();
        if (!res || res.status !== 'ok') {
          return {
            status: (res && res.status) || 'validation_error',
            message: (res && res.message) || 'Chưa đủ điều kiện gửi Ưu tiên bảo trì.',
          };
        }
        return null;
      },
      fn: (snap, beforeDispatch) => {
        const ticket = snap.ticketCopy || state.maintTicket || {};
        const deptId = ticketSafetyParseStrictInt(ticket.deptId ?? (ticket.raw && ticket.raw.DeptId)) || 0;
        return updateMaintenancePriority({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          deptId,
          finalStatus: ticket.finalStatus,
          backlogs: state.maintTicketStatusCfg && state.maintTicketStatusCfg.Backlogs,
          account: snap.accountModify,
          priorityData: (state.maintLookupData && state.maintLookupData.priority) || null,
          beforeDispatch,
        });
      },
      onOk: (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        state.maintPriorityPreview = null;
        state.maintPriorityPreviewError = '';
        if (res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
          applyMaintTicketDraft(res.ticket, state.maintMaterials, state.maintInitAndErrors);
        }
      },
    });
  }

  /**
   * Tải các mục tra cứu chỉ đọc của phiếu Bảo trì (Lịch sử hẹn, Phân công, Checklist ES, TB lỗi, Kết nối, HiFPT, Đội trưởng, Giục tiến độ, Phân tuyến, Tích hẹn, Ưu tiên).
   */
  async function loadMaintLookupSection(
    kind = 'appointment',
    { forceReload = false, appointmentDate = '' } = {}
  ) {
    if (isAnyTicketWriteBusy()) return;
    const validKinds = [
      'appointment',
      'assignment',
      'checklist_es',
      'error_equip',
      'connection',
      'hifpt',
      'operating',
      'urgent',
      'demarcation',
      'appointment_tick',
      'priority',
    ];
    const cleanKind = validKinds.includes(kind) ? kind : 'appointment';
    state.maintLookupKind = cleanKind;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.maintReqSeq) || 0;
    const lookupSeq = (Number(state.maintLookupSeq) || 0) + 1;
    state.maintLookupSeq = lookupSeq;
    state.maintLookupLoading = false;
    state.maintLookupError = '';
    const requestedApptDate = typeof appointmentDate === 'string' ? appointmentDate.trim() : '';
    const effectiveForceReload =
      forceReload || (cleanKind === 'appointment_tick' && Boolean(requestedApptDate));
    if (cleanKind === 'urgent' && forceReload) {
      if (state.maintLookupData && Object.prototype.hasOwnProperty.call(state.maintLookupData, 'urgent')) {
        const nextLookupData = { ...state.maintLookupData };
        delete nextLookupData.urgent;
        state.maintLookupData = nextLookupData;
      }
      state.maintUrgentReplyDraft = null;
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = '';
      maintUrgentComposerRenderSeq += 1;
    } else if (cleanKind === 'demarcation' && forceReload) {
      if (state.maintLookupData && Object.prototype.hasOwnProperty.call(state.maintLookupData, 'demarcation')) {
        const nextLookupData = { ...state.maintLookupData };
        delete nextLookupData.demarcation;
        state.maintLookupData = nextLookupData;
      }
      state.maintDemarcationDraft = null;
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError = '';
      maintDemarcationComposerRenderSeq += 1;
    } else if (cleanKind === 'appointment_tick' && effectiveForceReload) {
      if (state.maintLookupData && Object.prototype.hasOwnProperty.call(state.maintLookupData, 'appointment_tick')) {
        const nextLookupData = { ...state.maintLookupData };
        delete nextLookupData.appointment_tick;
        state.maintLookupData = nextLookupData;
      }
      if (!requestedApptDate) {
        state.maintAppointmentDraft = null;
      } else if (state.maintAppointmentDraft) {
        state.maintAppointmentDraft = {
          ...state.maintAppointmentDraft,
          appointmentDate: requestedApptDate,
          timezone: '',
        };
      }
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError = '';
      maintAppointmentComposerRenderSeq += 1;
    } else if (cleanKind === 'priority' && forceReload) {
      if (state.maintLookupData && Object.prototype.hasOwnProperty.call(state.maintLookupData, 'priority')) {
        const nextLookupData = { ...state.maintLookupData };
        delete nextLookupData.priority;
        state.maintLookupData = nextLookupData;
      }
      state.maintPriorityPreview = null;
      state.maintPriorityPreviewError = '';
      maintPriorityComposerRenderSeq += 1;
    }

    const contract = state.maintContract;
    const ticket = state.maintTicket;
    const expectedContract = contract ? normalizeContractId(contract.contract || '') : '';
    const startInputContract = normalizeContractId(state.contractInput || '');
    const expectedObjId = contract ? ticketSafetyParseStrictInt(contract.objId) : null;
    const expectedSupId = ticket ? ticketSafetyParseStrictInt(ticket.supId) : null;
    const ticketObjMismatch = Boolean(
      ticket &&
        ticket.objId !== undefined &&
        ticket.objId !== null &&
        ticketSafetyParseStrictInt(ticket.objId) !== expectedObjId
    );
    if (
      !contract ||
      !ticket ||
      !expectedContract ||
      (startInputContract && startInputContract !== expectedContract) ||
      !ticketSafetyIsPositiveSafeInt(expectedObjId) ||
      !ticketSafetyIsPositiveSafeInt(expectedSupId) ||
      ticketObjMismatch
    ) {
      state.maintLookupData = {};
      state.maintUrgentReplyDraft = null;
      state.maintUrgentReplyPreview = null;
      state.maintUrgentPreviewError = '';
      maintUrgentComposerRenderSeq += 1;
      state.maintDemarcationDraft = null;
      state.maintDemarcationPreview = null;
      state.maintDemarcationPreviewError = '';
      maintDemarcationComposerRenderSeq += 1;
      state.maintAppointmentDraft = null;
      state.maintAppointmentPreview = null;
      state.maintAppointmentPreviewError = '';
      maintAppointmentComposerRenderSeq += 1;
      state.maintPriorityPreview = null;
      state.maintPriorityPreviewError = '';
      maintPriorityComposerRenderSeq += 1;
      renderConfirm();
      return;
    }
    if (!effectiveForceReload && state.maintLookupData && state.maintLookupData[cleanKind] !== undefined) {
      if (cleanKind === 'urgent') {
        maintSyncUrgentDraftFromData(expectedContract, expectedObjId, expectedSupId, state.maintLookupData.urgent);
      } else if (cleanKind === 'demarcation') {
        maintSyncDemarcationDraftFromData(
          expectedContract,
          expectedObjId,
          expectedSupId,
          ticket,
          state.maintLookupData.demarcation
        );
      } else if (cleanKind === 'appointment_tick') {
        maintSyncAppointmentDraftFromData(
          expectedContract,
          expectedObjId,
          expectedSupId,
          ticket,
          state.maintLookupData.appointment_tick
        );
      }
      renderConfirm();
      return;
    }

    const userLogin = String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim();
    const stillSameMaintLookup = () =>
      Boolean(
        !isAnyTicketWriteBusy() &&
          state.confirmAction &&
          state.confirmAction.id === 'maint_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
          (Number(state.maintLookupSeq) || 0) === lookupSeq &&
          state.maintLookupKind === cleanKind &&
          normalizeContractId(state.contractInput || '') === startInputContract &&
          state.maintContract &&
          normalizeContractId(state.maintContract.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
          state.maintTicket &&
          ticketSafetyParseStrictInt(state.maintTicket.supId) === expectedSupId &&
          ticketSafetyParseStrictInt(state.maintTicket.objId) === expectedObjId
      );
    const stillOwnsMaintLookupRequest = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'maint_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
          (Number(state.maintLookupSeq) || 0) === lookupSeq &&
          state.maintLookupKind === cleanKind
      );

    state.maintLookupLoading = true;
    state.maintLookupError = '';
    renderConfirm();

    const curApptDate =
      requestedApptDate ||
      (state.maintAppointmentDraft &&
        state.maintAppointmentDraft.ticketKey ===
          maintBuildSimpleTicketKey(expectedContract, expectedObjId, expectedSupId) &&
        state.maintAppointmentDraft.appointmentDate) ||
      '';

    const maintLookupFetchers = {
      appointment: () =>
        fetchMaintenanceAppointmentHistory({
          contract: expectedContract,
          objId: expectedObjId,
          supId: expectedSupId,
          userLogin,
        }),
      assignment: () =>
        fetchMaintenanceAssignHistory({
          contract: expectedContract,
          objId: expectedObjId,
          supId: expectedSupId,
          userLogin,
          comboConfig: state.maintComboConfig || [],
        }),
      checklist_es: () =>
        fetchMaintenanceChecklistEs({
          objId: expectedObjId,
          comboConfig: state.maintComboConfig || [],
        }),
      error_equip: () =>
        fetchMaintenanceErrorEquipments({
          objId: expectedObjId,
          supId: expectedSupId,
          comboConfig: state.maintComboConfig || [],
        }),
      connection: () =>
        fetchMaintenanceConnectionInfo({
          contract: expectedContract,
          objId: expectedObjId,
        }),
      hifpt: () => fetchMaintenanceHiFptHistory({ contract: expectedContract }),
      operating: () =>
        fetchMaintenanceOperatingInfo({
          objId: expectedObjId,
          supId: expectedSupId,
          userLogin,
        }),
      urgent: () =>
        fetchMaintenanceUrgentDetail({
          objId: expectedObjId,
          supId: expectedSupId,
          comboConfig: state.maintComboConfig || [],
        }),
      demarcation: () =>
        fetchMaintenanceDemarcationCatalog({
          ticketLocationId: ticket.locationId,
          contractLocationId: contract.locationId,
          supporter: ticket.supporter || (ticket.raw && ticket.raw.Partner) || '',
          comboConfig: state.maintComboConfig || [],
        }),
      appointment_tick: () =>
        fetchMaintenanceAppointmentSlots({
          contract,
          ticket,
          initAndErrors: state.maintInitAndErrors || [],
          catalogInit: state.maintCatalogInit || null,
          comboConfig: state.maintComboConfig || [],
          permissions: state.maintPermissions || null,
          userLogin,
          appointmentDate: curApptDate,
        }),
      priority: () =>
        fetchMaintenancePriorityInfo({
          deptId: ticket.deptId || (ticket.raw && ticket.raw.DeptId) || 0,
          account: userLogin,
        }),
    };
    let shouldRender = false;
    try {
      const res = await maintLookupFetchers[cleanKind]();
      if (!stillSameMaintLookup()) return;
      if (res && res.status === 'ok') {
        state.maintLookupData = { ...(state.maintLookupData || {}), [cleanKind]: res.data };
        if (cleanKind === 'urgent') {
          maintSyncUrgentDraftFromData(expectedContract, expectedObjId, expectedSupId, res.data, {
            resetDraft: forceReload,
          });
        } else if (cleanKind === 'demarcation') {
          maintSyncDemarcationDraftFromData(
            expectedContract,
            expectedObjId,
            expectedSupId,
            ticket,
            res.data,
            { resetDraft: forceReload }
          );
        } else if (cleanKind === 'appointment_tick') {
          maintSyncAppointmentDraftFromData(
            expectedContract,
            expectedObjId,
            expectedSupId,
            ticket,
            res.data,
            { resetDraft: effectiveForceReload }
          );
        }
      } else {
        state.maintLookupError = (res && res.message) || 'Không tải được dữ liệu tra cứu bảo trì.';
      }
      shouldRender = true;
    } catch {
      if (!stillSameMaintLookup()) return;
      state.maintLookupError = 'Lỗi tải dữ liệu tra cứu bảo trì.';
      shouldRender = true;
    } finally {
      if (stillOwnsMaintLookupRequest() && state.maintLookupLoading) {
        state.maintLookupLoading = false;
        shouldRender = true;
      }
      if (shouldRender) {
        renderConfirm();
      }
    }
  }

  /**
   * Tải thông tin mở rộng (đơn vị tạo, tồn PTC, swap 7N, loại nhà) cho phiếu bảo trì.
   */
  async function loadMaintExtendsInModal({ forceReload = false } = {}) {
    if (isAnyTicketWriteBusy()) return;
    const contract = state.maintContract;
    const ticket = state.maintTicket;
    if (!contract || !ticket) return;
    const expectedContract = normalizeContractId(contract.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(contract.objId);
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId);
    if (
      !expectedContract ||
      !ticketSafetyIsPositiveSafeInt(expectedObjId) ||
      !ticketSafetyIsPositiveSafeInt(expectedSupId)
    ) {
      return;
    }
    if (!forceReload && state.maintExtendsData) return;

    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.maintReqSeq) || 0;
    const extSeq = (Number(state.maintExtendsSeq) || 0) + 1;
    state.maintExtendsSeq = extSeq;
    const stillSameExt = () =>
      Boolean(
        !isAnyTicketWriteBusy() &&
          state.confirmAction &&
          state.confirmAction.id === 'maint_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
          (Number(state.maintExtendsSeq) || 0) === extSeq &&
          state.maintContract &&
          normalizeContractId(state.maintContract.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
          state.maintTicket &&
          ticketSafetyParseStrictInt(state.maintTicket.supId) === expectedSupId
      );

    state.maintExtendsLoading = true;
    renderConfirm();
    try {
      const res = await fetchMaintenanceTicketExtends({ objId: expectedObjId, supId: expectedSupId });
      if (!stillSameExt()) return;
      state.maintExtendsLoading = false;
      if (res && res.status === 'ok' && res.data) {
        state.maintExtendsData = res.data;
      } else {
        state.maintNotice = (res && res.message) || 'Không tải được thông tin mở rộng.';
        state.maintNoticeTone = 'warn';
      }
    } catch {
      if (!stillSameExt()) return;
      state.maintExtendsLoading = false;
      state.maintNotice = 'Lỗi tải thông tin mở rộng.';
      state.maintNoticeTone = 'warn';
    }
    renderConfirm();
  }

  /**
   * Tải thông tin chi tiết nhân sự KTV chính (5 trường, chỉ đọc).
   */
  async function loadMaintEmployeeInfoInModal({ forceReload = false } = {}) {
    if (isAnyTicketWriteBusy()) return;
    const contract = state.maintContract;
    const ticket = state.maintTicket;
    if (!contract || !ticket) return;
    const empCode = String((ticket.mainEmp && ticket.mainEmp.code) || '').trim();
    if (!empCode) {
      state.maintEmpInfoError = 'Phiếu chưa có mã nhân viên KTV chính.';
      renderConfirm();
      return;
    }
    if (!forceReload && state.maintEmpInfoData && state.maintEmpInfoData.employeeCode === empCode) {
      return;
    }

    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.maintReqSeq) || 0;
    const empSeq = (Number(state.maintEmpInfoSeq) || 0) + 1;
    state.maintEmpInfoSeq = empSeq;
    const expectedContract = normalizeContractId(contract.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(contract.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;
    const stillSameEmp = () =>
      Boolean(
        !isAnyTicketWriteBusy() &&
          state.confirmAction &&
          state.confirmAction.id === 'maint_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
          (Number(state.maintEmpInfoSeq) || 0) === empSeq &&
          state.maintContract &&
          normalizeContractId(state.maintContract.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
          state.maintTicket &&
          ticketSafetyParseStrictInt(state.maintTicket.supId) === expectedSupId
      );

    state.maintEmpInfoLoading = true;
    state.maintEmpInfoError = '';
    renderConfirm();
    try {
      const res = await fetchMaintenanceEmployeeInfo({ employeeCode: empCode });
      if (!stillSameEmp()) return;
      state.maintEmpInfoLoading = false;
      if (res && res.status === 'ok') {
        state.maintEmpInfoData = res.data || null;
        if (!res.data) state.maintEmpInfoError = 'Không tìm thấy hồ sơ nhân sự.';
      } else {
        state.maintEmpInfoError = (res && res.message) || 'Không tải được chi tiết nhân sự.';
      }
    } catch {
      if (!stillSameEmp()) return;
      state.maintEmpInfoLoading = false;
      state.maintEmpInfoError = 'Lỗi tải chi tiết nhân sự.';
    }
    renderConfirm();
  }

  /**
   * Tạo URL mã hóa và mở trang xem Biên bản nghiệm thu (BBNT) trên FOX-ERP (chỉ đọc).
   */
  async function handleMaintOpenBbntView() {
    if (isAnyTicketWriteBusy() || state.maintBbntOpening) return;
    const contract = state.maintContract;
    const ticket = state.maintTicket;
    if (!contract || !ticket) return;
    const expectedContract = normalizeContractId(contract.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(contract.objId);
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId);
    if (
      !expectedContract ||
      !ticketSafetyIsPositiveSafeInt(expectedObjId) ||
      !ticketSafetyIsPositiveSafeInt(expectedSupId)
    ) {
      return;
    }
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.maintReqSeq) || 0;
    state.maintBbntOpening = true;
    renderConfirm();
    try {
      const res = await buildMaintenanceBbntViewUrl({
        contract: expectedContract,
        objId: expectedObjId,
        supId: expectedSupId,
      });
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'maint_ticket' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.maintReqSeq) || 0) !== expectedReqSeq
      ) {
        return;
      }
      state.maintBbntOpening = false;
      if (res && res.status === 'ok' && res.url) {
        openExternalOrPortalUrl(res.url, {
          mode: 'portal',
          title: `BBNT ${ticket.no || expectedContract}`,
          pageWindow,
        });
      } else {
        state.maintNotice = (res && res.message) || 'Không mở được trang xem BBNT.';
        state.maintNoticeTone = 'warn';
      }
    } catch {
      if (
        state.confirmAction &&
        state.confirmAction.id === 'maint_ticket' &&
        (Number(state.confirmGeneration) || 0) === expectedGen &&
        (Number(state.maintReqSeq) || 0) === expectedReqSeq
      ) {
        state.maintBbntOpening = false;
        state.maintNotice = 'Lỗi tạo liên kết xem BBNT.';
        state.maintNoticeTone = 'warn';
      }
    }
    renderConfirm();
  }

  async function refreshMaintDetailInModal() {
    const contract = state.maintContract;
    const ticket = state.maintTicket;
    if (!contract || !ticket) return { ok: false, stale: true };
    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.maintReqSeq) || 0;
    const expectedDetailSeq = (Number(state.maintDetailSeq) || 0) + 1;
    state.maintDetailSeq = expectedDetailSeq;
    const expectedContract = normalizeContractId(contract.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(contract.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;
    const frozenTicket = uiTicketClonePlain(ticket);
    const detail = await fetchMaintenanceTicketDetail({
      objId: expectedObjId,
      supId: expectedSupId,
      ticket: frozenTicket,
    });
    if (
      !state.confirmAction ||
      state.confirmAction.id !== 'maint_ticket' ||
      (Number(state.confirmGeneration) || 0) !== expectedGen ||
      (Number(state.maintReqSeq) || 0) !== expectedReqSeq ||
      (Number(state.maintDetailSeq) || 0) !== expectedDetailSeq ||
      !state.maintContract ||
      normalizeContractId(state.maintContract.contract || '') !== expectedContract ||
      ticketSafetyParseStrictInt(state.maintContract.objId) !== expectedObjId ||
      !state.maintTicket ||
      ticketSafetyParseStrictInt(state.maintTicket.supId) !== expectedSupId
    ) {
      return { ok: false, stale: true };
    }
    if (detail && detail.status === 'error') {
      throw new Error(detail.message || 'Không tải lại được chi tiết phiếu bảo trì.');
    }
    state.maintInitAndErrors = Array.isArray(detail.initAndErrors) ? detail.initAndErrors : [];
    state.maintDiscussions = Array.isArray(detail.discussions) ? detail.discussions : [];
    state.maintReimbursementStatus = Number(detail.reimbursementStatus ?? 0);
    state.maintBbntRecords = Array.isArray(detail.bbntRecords) ? detail.bbntRecords : [];
    applyMaintTicketDraft(frozenTicket, detail.materials, state.maintInitAndErrors);
    renderConfirm();
    return { ok: true };
  }

  async function loadMaintMaterialCatalogs({ forceReload = false } = {}) {
    const ticket = state.maintTicket;
    const contract = state.maintContract;
    if (!ticket || !contract) return;
    if (!forceReload && state.maintMatCatalogLoaded) return;

    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.maintReqSeq) || 0;
    const matSeq = (Number(state.maintMatCatalogSeq) || 0) + 1;
    state.maintMatCatalogSeq = matSeq;
    const expectedContract = normalizeContractId(contract.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(contract.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;
    const frozenLocationId =
      ticketSafetyParseStrictInt(contract.locationId) ||
      ticketSafetyParseStrictInt(ticket.locationId) ||
      ticketSafetyParseStrictInt(state.maintUserInfo && state.maintUserInfo.LocationId) ||
      0;
    const frozenAccountEmp = String((ticket.mainEmp && ticket.mainEmp.account) || '');

    const stillSameMatCtx = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'maint_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
          (Number(state.maintMatCatalogSeq) || 0) === matSeq &&
          state.maintContract &&
          normalizeContractId(state.maintContract.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
          state.maintTicket &&
          ticketSafetyParseStrictInt(state.maintTicket.supId) === expectedSupId
      );

    state.maintMatCatalogLoading = true;
    state.maintMatCatalogError = '';
    renderConfirm();
    try {
      const res = await fetchMaintenanceMaterialCatalogs({
        objId: expectedObjId,
        supId: expectedSupId,
        locationId: frozenLocationId,
        accountEmp: frozenAccountEmp,
      });
      if (!stillSameMatCtx()) return;
      state.maintMatCatalogLoading = false;
      state.maintMatCatalogLoaded = true;
      if (res.status === 'ok') {
        state.maintEquipInfos = Array.isArray(res.equipInfos) ? res.equipInfos : [];
        state.maintMacPartners = Array.isArray(res.macPartners) ? res.macPartners : [];
        state.maintMacUseds = Array.isArray(res.macUseds) ? res.macUseds : [];
        state.maintCamHistory = Array.isArray(res.camHistoryMacs) ? res.camHistoryMacs : [];
        state.maintModemCallerId = String(res.modemCallerId || '');
        if (!state.maintEquipPickUse && state.maintEquipInfos.length > 0) {
          state.maintEquipPickUse = String(state.maintEquipInfos[0].IdCode);
        }
        if (!state.maintEquipPickRet && state.maintEquipInfos.length > 0) {
          state.maintEquipPickRet = String(state.maintEquipInfos[0].IdCode);
        }
      } else {
        state.maintMatCatalogError = res.message || 'Không tải được danh mục vật tư / kho MAC.';
      }
    } catch {
      if (!stillSameMatCtx()) return;
      state.maintMatCatalogLoading = false;
      state.maintMatCatalogError = 'Lỗi tải danh mục vật tư.';
    }
    renderConfirm();
  }

  function handleMaintAddMaterial(isReturnFlag) {
    if (isAnyTicketWriteBusy()) return;
    const isUse = isReturnFlag === 2;
    const pickId = isUse ? state.maintEquipPickUse : state.maintEquipPickRet;
    const qtyRaw = Number(isUse ? state.maintEquipQtyUse : state.maintEquipQtyRet);
    const catalogItem = (state.maintEquipInfos || []).find(
      (item) => String(item.IdCode) === String(pickId || '')
    );
    if (!catalogItem) {
      state.maintNotice = 'Vui lòng chọn vật tư trong danh sách trước khi bấm Thêm.';
      state.maintNoticeTone = 'error';
      renderConfirm();
      return;
    }

    const list = isUse ? state.maintEditUse : state.maintEditReturn;
    let qty = Number.isFinite(qtyRaw) && qtyRaw >= 1 ? Math.floor(qtyRaw) : 1;
    if (Number(catalogItem.IsMac) !== 1) {
      const existing = list.find((r) => Number(r.CodeID) === Number(catalogItem.IdCode));
      if (existing) {
        existing.Quantity = Math.max(1, Number(existing.Quantity || 0) + qty);
      } else {
        list.push({
          ID: 0,
          CodeID: catalogItem.IdCode,
          EQuipmentName: catalogItem.Description || catalogItem.Name,
          DBName: catalogItem.Name || '',
          FunctionName: isUse ? catalogItem.ParentName || '' : '',
          Quantity: qty,
          MacAddress: '',
          Type: catalogItem.Type,
          ParentName: catalogItem.ParentName || '',
          Orderby: 0,
          ParentOrder: 0,
          AccountReplace: '',
          CheckReplace: 0,
          IsMac: catalogItem.IsMac,
          CauseReturn: 0,
          IsReturn: isReturnFlag,
        });
      }
    } else {
      if (qty > 10) {
        qty = 10;
        state.maintNotice = 'Chỉ thêm tối đa 10 thiết bị quản lý theo MAC trong 1 lần bấm.';
        state.maintNoticeTone = 'info';
      } else {
        state.maintNotice = '';
      }
      const autoMac =
        isUse && catalogItem.ParentName === 'Modem' ? state.maintModemCallerId || '' : '';
      for (let i = 0; i < qty; i++) {
        const camCount = list.filter((r) => r.ParentName === 'FPT Camera').length;
        list.push({
          ID: 0,
          CodeID: catalogItem.IdCode,
          EQuipmentName: catalogItem.Description || catalogItem.Name,
          DBName: catalogItem.Name || '',
          FunctionName: isUse ? catalogItem.ParentName || '' : '',
          Quantity: 1,
          MacAddress: autoMac,
          Type: catalogItem.Type,
          ParentName: catalogItem.ParentName || '',
          Orderby: 0,
          ParentOrder: catalogItem.ParentName === 'FPT Camera' ? camCount + 1 : 0,
          AccountReplace: '',
          CheckReplace: 0,
          IsMac: catalogItem.IsMac,
          CauseReturn: 0,
          IsReturn: isReturnFlag,
        });
      }
    }
    if (isUse) {
      state.maintEquipQtyUse = '1';
    } else {
      state.maintEquipQtyRet = '1';
    }
    renderConfirm();
  }

  async function loadMaintErrorCatalogForService(serviceCode) {
    const cleanSvc = String(serviceCode || '').trim();
    const ticket = state.maintTicket;
    const contract = state.maintContract;
    const errCatSeq = (Number(state.maintErrCatalogSeq) || 0) + 1;
    state.maintErrCatalogSeq = errCatSeq;

    if (!cleanSvc || !ticket || !contract) {
      state.maintErrorCatalogLoading = false;
      state.maintErrorCatalogError = '';
      renderConfirm();
      return;
    }

    const needed = [...new Set([
      cleanSvc,
      ...(state.maintEditErrors || []).map((r) => String(r.ServiceCode || '').trim()),
    ].filter((s) => s && !(state.maintErrorCatalog && state.maintErrorCatalog[s])))];
    if (needed.length === 0) {
      state.maintErrorCatalogLoading = false;
      state.maintErrorCatalogError = '';
      renderConfirm();
      return;
    }

    const expectedGen = Number(state.confirmGeneration) || 0;
    const expectedReqSeq = Number(state.maintReqSeq) || 0;
    const expectedContract = normalizeContractId(contract.contract || '');
    const expectedObjId = ticketSafetyParseStrictInt(contract.objId) || 0;
    const expectedSupId = ticketSafetyParseStrictInt(ticket.supId) || 0;

    const stillSameErrCatalogCtx = () =>
      Boolean(
        state.confirmAction &&
          state.confirmAction.id === 'maint_ticket' &&
          (Number(state.confirmGeneration) || 0) === expectedGen &&
          (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
          (Number(state.maintErrCatalogSeq) || 0) === errCatSeq &&
          state.maintContract &&
          normalizeContractId(state.maintContract.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
          state.maintTicket &&
          ticketSafetyParseStrictInt(state.maintTicket.supId) === expectedSupId &&
          String(state.maintErrServiceCode || '').trim() === cleanSvc
      );

    state.maintErrorCatalogLoading = true;
    state.maintErrorCatalogError = '';
    renderConfirm();
    try {
      const results = await Promise.allSettled(
        needed.map(async (svc) => ({
          svc,
          res: await fetchMaintenanceErrorCatalog({
            objId: expectedObjId,
            supId: expectedSupId,
            serviceCodes: [svc],
            exportCatalogRows: state.maintExportCatalog,
          }),
        }))
      );
      if (!stillSameErrCatalogCtx()) return;
      state.maintErrorCatalogLoading = false;
      const nextMap = { ...(state.maintErrorCatalog || {}) };
      let firstErr = '';
      for (const item of results) {
        if (
          item.status === 'fulfilled' &&
          item.value &&
          item.value.res &&
          item.value.res.status === 'ok' &&
          item.value.res.data
        ) {
          nextMap[item.value.svc] = item.value.res.data;
        } else if (!firstErr) {
          firstErr =
            (item.status === 'fulfilled' && item.value && item.value.res && item.value.res.message) ||
            'Không tải được đầy đủ cây nguyên nhân lỗi.';
        }
      }
      state.maintErrorCatalog = nextMap;
      state.maintErrorCatalogError = firstErr;
    } catch {
      if (!stillSameErrCatalogCtx()) return;
      state.maintErrorCatalogLoading = false;
      state.maintErrorCatalogError = 'Lỗi tải cây nguyên nhân lỗi.';
    }
    renderConfirm();
  }

  function runMaintMutation(opts) {
    return runTicketLifecycleMutation({
      portalKind: 'bt',
      busyField: 'maintBusyKey',
      armedField: 'maintArmedAction',
      noticeField: 'maintNotice',
      noticeToneField: 'maintNoticeTone',
      loginUrlField: 'maintLoginUrl',
      getToken: () => activeMaintOpToken,
      setToken: (t) => {
        activeMaintOpToken = t;
      },
      buildSnapshot: buildMaintWriteSnapshot,
      isSnapshotCurrent: isMaintSnapshotCurrent,
      ...opts,
    });
  }

  function handleMaintSaveMaterials() {
    return runMaintMutation({
      busyKey: 'save_materials',
      pendingText: 'Đang lưu vật tư giao & thu hồi lên FOX-ERP…',
      fallbackErr: 'Cập nhật vật tư không thành công.',
      logAction: 'Lưu vật tư phiếu BT',
      fn: (snap, beforeDispatch) =>
        updateMaintenanceEquipments({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          locationId: snap.locationId,
          logonUser: snap.accountModify,
          lstUse: snap.editUse,
          lstReturn: snap.editReturn,
          beforeDispatch,
        }),
      onOk: async (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        if (res.mode === 'demo') {
          state.maintMaterials = res.materials || normalizeMaintenanceMaterials({
            lstUse: snap.editUse,
            lstReturn: snap.editReturn,
          });
          state.maintEditUse = cloneMaintEquipmentRows(state.maintMaterials.lstUse);
          state.maintEditReturn = cloneMaintEquipmentRows(state.maintMaterials.lstReturn);
          return;
        }
        if (res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
        }
        if (res.materials) {
          state.maintMaterials = res.materials;
          state.maintEditUse = cloneMaintEquipmentRows(res.materials.lstUse);
          state.maintEditReturn = cloneMaintEquipmentRows(res.materials.lstReturn);
          return;
        }
        await refreshMaintDetailInModal();
      },
    });
  }

  function handleMaintSaveRep() {
    return runMaintMutation({
      busyKey: 'save_rep',
      pendingText: 'Đang lưu thông tin đại diện…',
      fallbackErr: 'Cập nhật thông tin đại diện thất bại.',
      logAction: 'Cập nhật đại diện phiếu BT',
      fn: (snap, beforeDispatch) =>
        updateMaintenanceTicketInfoAndStatus({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          accountModify: snap.accountModify,
          finalStatus: snap.finalStatus,
          repreName: snap.repDraft.repreName,
          repreRelation: snap.repDraft.repreRelation,
          reprePhone: snap.repDraft.reprePhone,
          beforeDispatch,
        }),
      onOk: (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        if (res.mode !== 'demo' && res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
          state.maintRepName = String(res.ticket.repreName || '');
          state.maintRepRelation = String(res.ticket.repreRelation || '');
          state.maintRepPhone = String(res.ticket.reprePhone || '');
          return;
        }
        if (state.maintTicket) {
          const updated = {
            ...state.maintTicket,
            repreName: snap.repDraft.repreName.trim(),
            repreRelation: snap.repDraft.repreRelation.trim(),
            reprePhone: snap.repDraft.reprePhone.trim(),
          };
          state.maintTicket = updated;
          syncMaintTicketIntoList(updated);
          state.maintRepName = updated.repreName;
          state.maintRepRelation = updated.repreRelation;
          state.maintRepPhone = updated.reprePhone;
        }
      },
    });
  }

  function handleMaintSaveErrors() {
    return runMaintMutation({
      busyKey: 'save_errors',
      pendingText: 'Đang cập nhật ghi nhận ban đầu & nguyên nhân lỗi…',
      fallbackErr: 'Cập nhật nguyên nhân lỗi thất bại.',
      logAction: 'Cập nhật lỗi phiếu BT',
      validateSync: (snap) => {
        if (!Array.isArray(snap.editErrors) || snap.editErrors.length === 0) {
          return {
            status: 'validation_error',
            message: 'Chưa có dòng dịch vụ / nguyên nhân lỗi nào để cập nhật.',
          };
        }
        return null;
      },
      fn: async (snap, beforeDispatch) => {
        const frozenErrors = uiTicketClonePlain(snap.editErrors || []);
        const initRows = frozenErrors.filter((r) => r && r.ServiceCode && r.InitStatusCode);
        let step1Succeeded = false;
        if (initRows.length > 0) {
          const r1 = await updateMaintenanceServiceInit({
            contract: snap.contract,
            expectedContract: snap.expectedContract,
            objId: snap.objId,
            supId: snap.supId,
            accountModify: snap.accountModify,
            dataUpdates: initRows,
            beforeDispatch,
          });
          const step1Ok = Boolean(
            r1 && r1.status === 'ok' && (r1.mode === 'demo' || r1.outcome === 'succeeded')
          );
          if (!step1Ok) return r1;
          step1Succeeded = true;

          if (!beforeDispatch({ contract: snap.contract, objId: snap.objId, supId: snap.supId })) {
            return {
              status: 'partial',
              outcome: 'partial',
              mutationAttempted: true,
              completedStep: 'Ghi nhận ban đầu',
              remainingStep: 'Nguyên nhân lỗi',
              message:
                'Hoàn tất một phần: Bước 1 (Ghi nhận ban đầu) đã lưu xong, nhưng Bước 2 (Nguyên nhân lỗi) đã hủy trước khi gửi vì ngữ cảnh phiếu thay đổi. Không tự thử lại; hãy kiểm tra lại phiếu.',
            };
          }
        }

        let r2 = null;
        try {
          r2 = await updateMaintenanceErrorComplete({
            contract: snap.contract,
            expectedContract: snap.expectedContract,
            objId: snap.objId,
            supId: snap.supId,
            updateBy: snap.accountModify,
            dataUpdates: frozenErrors,
            beforeDispatch,
          });
        } catch (step2Err) {
          if (step1Succeeded) {
            return {
              status: 'partial',
              outcome: 'partial',
              mutationAttempted: true,
              completedStep: 'Ghi nhận ban đầu',
              remainingStep: 'Nguyên nhân lỗi',
              message:
                'Hoàn tất một phần: Bước 1 (Ghi nhận ban đầu) đã lưu xong, Bước 2 (Nguyên nhân lỗi) phát sinh lỗi trong quá trình xử lý. Không tự thử lại; hãy mở phiếu gốc kiểm tra.',
            };
          }
          throw step2Err;
        }

        const step2Ok = Boolean(
          r2 && r2.status === 'ok' && (r2.mode === 'demo' || r2.outcome === 'succeeded')
        );
        if (step1Succeeded && !step2Ok) {
          const step2Msg =
            (r2 && r2.message) || 'Bước 2 (Nguyên nhân lỗi) chưa xác nhận thành công.';
          return {
            status: 'partial',
            outcome: 'partial',
            mutationAttempted: true,
            completedStep: 'Ghi nhận ban đầu',
            remainingStep: 'Nguyên nhân lỗi',
            step2Status: (r2 && r2.status) || 'error',
            message: `Hoàn tất một phần: Bước 1 (Ghi nhận ban đầu) đã lưu xong, Bước 2 (Nguyên nhân lỗi) chưa hoàn tất (${step2Msg}). Không tự thử lại; hãy mở phiếu kiểm tra.`,
          };
        }
        return r2;
      },
      onOk: async (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        if (res.mode === 'demo') {
          state.maintInitAndErrors = uiTicketClonePlain(snap.editErrors || []);
          state.maintEditErrors = (snap.editErrors || []).map(normalizeMaintErrorRowFromDb);
          return;
        }
        if (res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
        }
        if (Array.isArray(res.initAndErrors)) {
          state.maintInitAndErrors = res.initAndErrors;
          state.maintEditErrors = res.initAndErrors.map(normalizeMaintErrorRowFromDb);
          return;
        }
        await refreshMaintDetailInModal();
      },
    });
  }

  function handleMaintAddNote() {
    return runMaintMutation({
      busyKey: 'add_note',
      pendingText: 'Đang gửi ghi chú lên phiếu…',
      fallbackErr: 'Gửi ghi chú thất bại.',
      logAction: 'Ghi chú phiếu BT',
      validateSync: (snap) => {
        if (!snap.noteDraft.noteText) {
          return { status: 'validation_error', message: 'Vui lòng nhập nội dung ghi chú.' };
        }
        return null;
      },
      fn: (snap, beforeDispatch) =>
        addMaintenanceDiscussion({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          logonUser: snap.accountModify,
          newDescription: snap.noteDraft.noteText,
          code: snap.noteDraft.noteCode,
          beforeDispatch,
        }),
      onOk: async (res, _snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        state.maintNoteDraft = '';
        if (res.mode === 'demo' && res.item) {
          state.maintDiscussions = [res.item, ...(state.maintDiscussions || [])];
          return;
        }
        if (res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
        }
        if (Array.isArray(res.discussions)) {
          state.maintDiscussions = res.discussions;
          return;
        }
        await refreshMaintDetailInModal();
      },
    });
  }

  function handleMaintSaveInfoOrStatus(isStatusUpdate) {
    let prepared = null;
    return runMaintMutation({
      busyKey: isStatusUpdate ? 'update_status' : 'save_info',
      pendingText: isStatusUpdate
        ? 'Đang cập nhật kết quả xử lý / đóng phiếu…'
        : 'Đang lưu thông tin bảo trì…',
      fallbackErr: isStatusUpdate
        ? 'Cập nhật kết quả xử lý không thành công.'
        : 'Lưu thông tin bảo trì thất bại.',
      logAction: isStatusUpdate ? 'Đóng / Cập nhật kết quả BT' : 'Lưu thông tin BT',
      validateSync: (snap) => {
        const statusOpts = parseMaintenanceComboOptions(
          snap.infoDraft.comboConfigCopy,
          MAINT_CATALOG_KEYS.TICKET_STATUS
        );
        const nextFinalStatus = isStatusUpdate
          ? ticketSafetyParseStrictInt(snap.infoDraft.targetStatusRaw)
          : ticketSafetyParseStrictInt(snap.finalStatus);
        if (nextFinalStatus === null || nextFinalStatus < 0) {
          return { status: 'validation_error', message: 'Mã tình trạng phiếu (finalStatus) không hợp lệ.' };
        }
        const chosenStatusOpt = statusOpts.find(
          (s) => ticketSafetyParseStrictInt(s.value) === nextFinalStatus
        );
        const parsedLen = ticketSafetyParseStrictInt(snap.infoDraft.lengthLinkRaw);
        if (parsedLen === null || parsedLen < 0) {
          return {
            status: 'validation_error',
            message: 'Chiều dài nối cáp (lengthLink) phải là số nguyên không âm hợp lệ.',
          };
        }
        prepared = {
          chosenStatusOpt: uiTicketClonePlain(chosenStatusOpt || null),
          nextFinalStatus,
          nextStatusCode: isStatusUpdate && chosenStatusOpt ? String(chosenStatusOpt.code || '') : '',
          lengthLink: parsedLen,
        };
        return null;
      },
      fn: (snap, beforeDispatch) =>
        updateMaintenanceTicketInfoAndStatus({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          accountModify: snap.accountModify,
          urgentType: snap.infoDraft.urgentType,
          nonSetHiFpt: snap.infoDraft.nonSetHiFpt,
          reasonInCable: snap.infoDraft.reasonInCable,
          reasonMyBao: snap.infoDraft.reasonMyBao,
          link1: snap.infoDraft.link1,
          link2: snap.infoDraft.link2,
          lengthLink: prepared.lengthLink,
          finalStatus: prepared.nextFinalStatus,
          statusCode: prepared.nextStatusCode,
          errorCompletes: snap.editErrors.filter(
            (r) => r.ErrorElementCode || r.ErrorReasonCode
          ),
          beforeDispatch,
        }),
      onOk: (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        if (res.mode !== 'demo' && res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
          applyMaintTicketDraft(res.ticket, state.maintMaterials, state.maintInitAndErrors);
          return;
        }
        if (state.maintTicket) {
          const updated = {
            ...state.maintTicket,
            urgentNew: snap.infoDraft.urgentType,
            nonSetHiFpt: snap.infoDraft.nonSetHiFpt,
            reasonInCable: snap.infoDraft.reasonInCable,
            reasonMyBaoUnAcceptance: snap.infoDraft.reasonMyBao,
            link1: snap.infoDraft.link1,
            link2: snap.infoDraft.link2,
            lengthLink: prepared.lengthLink,
            finalStatus: prepared.nextFinalStatus,
          };
          if (prepared.chosenStatusOpt && isStatusUpdate) {
            updated.statusName = prepared.chosenStatusOpt.title;
            updated.statusBucket = [1, 3].includes(prepared.nextFinalStatus)
              ? 'complete'
              : [97, 100].includes(prepared.nextFinalStatus)
              ? 'close'
              : prepared.nextFinalStatus === 96
              ? 'other'
              : 'backlog';
            if (!updated.finishDate && updated.statusBucket === 'complete') {
              updated.finishDate = new Date().toISOString();
            }
          }
          state.maintTicket = updated;
          syncMaintTicketIntoList(updated);
          applyMaintTicketDraft(updated, state.maintMaterials, state.maintInitAndErrors);
        }
      },
    });
  }

  function handleMaintReturnStatus() {
    return runMaintMutation({
      busyKey: 'return_status',
      pendingText: 'Đang trả tình trạng phiếu về Đang xử lý…',
      fallbackErr: 'Trả tình trạng phiếu thất bại.',
      logAction: 'Trả tình trạng phiếu BT',
      fn: (snap, beforeDispatch) =>
        returnMaintenanceTicketStatus({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          updateBy: snap.accountModify,
          beforeDispatch,
        }),
      onOk: (res, _snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        if (res.mode !== 'demo' && res.ticket) {
          state.maintTicket = res.ticket;
          syncMaintTicketIntoList(res.ticket);
          state.maintTargetStatus = String(res.ticket.finalStatus ?? 10);
          return;
        }
        if (state.maintTicket) {
          const updated = {
            ...state.maintTicket,
            finalStatus: 10,
            statusName: 'Đang xử lý',
            statusBucket: 'backlog',
          };
          state.maintTicket = updated;
          syncMaintTicketIntoList(updated);
          state.maintTargetStatus = '10';
        }
      },
    });
  }

  function handleMaintSwapLastTicket() {
    return runMaintMutation({
      busyKey: 'swap_last',
      pendingText: 'Đang đặt phiếu này làm phiếu cuối…',
      fallbackErr: 'Đổi phiếu cuối không thành công.',
      logAction: 'Đặt phiếu cuối BT',
      fn: (snap, beforeDispatch) =>
        swapMaintenanceLastTicket({
          contract: snap.contract,
          expectedContract: snap.expectedContract,
          objId: snap.objId,
          supId: snap.supId,
          updateBy: snap.accountModify,
          beforeDispatch,
        }),
      onOk: (res, snap, isCurrentOp) => {
        if (!isCurrentOp()) return;
        if (res.mode !== 'demo') {
          if (Array.isArray(res.tickets)) {
            state.maintTickets = res.tickets;
          }
          if (res.ticket) {
            state.maintTicket = res.ticket;
            syncMaintTicketIntoList(res.ticket);
          }
          return;
        }
        if (state.maintTicket) {
          state.maintTickets = (state.maintTickets || []).map((t) => ({
            ...t,
            flag: ticketSafetyParseStrictInt(t.supId) === snap.supId ? 1 : 0,
            isActive: ticketSafetyParseStrictInt(t.supId) === snap.supId,
          }));
          state.maintTicket = {
            ...state.maintTicket,
            flag: 1,
            isActive: true,
          };
        }
      },
    });
  }

  async function loadModemInfoForModal(contractId) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.modemReqSeq) || 0) + 1;
    state.modemReqSeq = reqSeq;
    const expectedContract = normalizeContractId(contractId || state.contractInput);
    state.modemLoading = true;
    state.modemError = '';
    state.modemLoginUrl = '';
    state.modemInfo = null;
    renderConfirm();

    try {
      const res = await fetchInsideModemInfo(contractId);
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'reset_mac' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.modemReqSeq) || 0) !== reqSeq ||
        (expectedContract && normalizeContractId(state.contractInput) !== expectedContract)
      ) {
        return;
      }
      state.modemLoading = false;
      if (res.status === 'ok') {
        state.modemInfo = res;
        state.confirmNewMac = res.macAddress || '';
      } else {
        state.modemError = res.message || 'Không tải được MAC Modem đang chạy.';
        state.modemLoginUrl = res.loginUrl || '';
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'reset_mac' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.modemReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.modemLoading = false;
      state.modemError = err && err.message ? err.message : 'Lỗi tải MAC Modem hiện tại.';
    }
    renderConfirm();
  }

  async function loadBoxMacsForModal(contractId) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.boxReqSeq) || 0) + 1;
    state.boxReqSeq = reqSeq;
    const expectedContract = normalizeContractId(contractId || state.contractInput);
    state.boxLoading = true;
    state.boxLogLoading = true;
    state.boxError = '';
    state.boxLogError = '';
    state.boxLoginUrl = '';
    state.boxItems = [];
    state.boxSelectedMac = '';
    state.boxLogs = [];
    renderConfirm();

    try {
      const [macsRes, logsRes] = await Promise.all([
        fetchInsideBoxMacs(contractId),
        fetchInsideBoxMacLogs(contractId),
      ]);
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'reset_mac_box' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.boxReqSeq) || 0) !== reqSeq ||
        (expectedContract && normalizeContractId(state.contractInput) !== expectedContract)
      ) {
        return;
      }
      state.boxLoading = false;
      state.boxLogLoading = false;

      if (macsRes.status === 'ok') {
        state.boxItems = Array.isArray(macsRes.items) ? macsRes.items : [];
        if (state.boxItems.length === 1) {
          state.boxSelectedMac = state.boxItems[0].MAC;
        }
      } else {
        state.boxError = macsRes.message || 'Không tải được danh sách MAC Box.';
        state.boxLoginUrl = macsRes.loginUrl || '';
      }

      if (logsRes.status === 'ok') {
        state.boxLogs = Array.isArray(logsRes.logs) ? logsRes.logs : [];
      } else {
        state.boxLogError = logsRes.message || 'Không tải được lịch sử Reset MAC.';
        if (!state.boxLoginUrl && logsRes.loginUrl) {
          state.boxLoginUrl = logsRes.loginUrl;
        }
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'reset_mac_box' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.boxReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.boxLoading = false;
      state.boxLogLoading = false;
      state.boxError = err && err.message ? err.message : 'Lỗi tải dữ liệu MAC Box.';
    }
    renderConfirm();
  }

  async function reloadBoxLogsForModal(contractId) {
    state.boxLogLoading = true;
    state.boxLogError = '';
    renderConfirm();

    try {
      const logsRes = await fetchInsideBoxMacLogs(contractId);
      if (!state.confirmAction || state.confirmAction.id !== 'reset_mac_box') {
        return;
      }
      state.boxLogLoading = false;
      if (logsRes.status === 'ok') {
        state.boxLogs = Array.isArray(logsRes.logs) ? logsRes.logs : [];
      } else {
        state.boxLogError = logsRes.message || 'Không tải được lịch sử Reset MAC.';
      }
    } catch (err) {
      if (!state.confirmAction || state.confirmAction.id !== 'reset_mac_box') {
        return;
      }
      state.boxLogLoading = false;
      state.boxLogError = err && err.message ? err.message : 'Lỗi tải lịch sử Reset MAC.';
    }
    renderConfirm();
  }

  async function loadContractOltContextForModal(contractId) {
    if (!contractId) return;
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.oltContractReqSeq) || 0) + 1;
    state.oltContractReqSeq = reqSeq;
    const expectedContract = normalizeContractId(contractId || state.contractInput);

    function applyCachedHintIfPresent(objId) {
      if (!isUserscriptEnv()) {
        state.oltDetectedInfo = {
          objId: String(objId || '900000001'),
          oltPop: 'DEMO-OLT-01GC16',
          slot: '0',
          port: '5',
          onu: '79',
          ipOlt: '10.0.0.10',
        };
        applyDetectedOltToModal();
        if (!state.oltConnManualOpen) {
          state.oltConnOpen = false;
        }
        return;
      }
      const hint = getInsideOltHint(objId);
      if (hint) {
        state.oltDetectedInfo = hint;
        applyDetectedOltToModal();
        if (!state.oltConnManualOpen) {
          state.oltConnOpen = false;
        }
      }
    }

    const cached = getCachedInsideContract(contractId);
    if (cached && cached.objID) {
      state.oltContractObjId = String(cached.objID);
      state.oltContractError = '';
      applyCachedHintIfPresent(state.oltContractObjId);
      renderConfirm();
      return;
    }

    state.oltContractLoading = true;
    state.oltContractObjId = '';
    state.oltContractError = '';
    renderConfirm();

    try {
      const res = await fetchInsideModemInfo(contractId);
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'clear_osp' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.oltContractReqSeq) || 0) !== reqSeq ||
        (expectedContract && normalizeContractId(state.contractInput) !== expectedContract)
      ) {
        return;
      }
      state.oltContractLoading = false;
      if (res.status === 'ok' && res.objID) {
        state.oltContractObjId = String(res.objID);
        applyCachedHintIfPresent(state.oltContractObjId);
      } else {
        state.oltContractError =
          res.message || `Không lấy được ObjID cho ${contractId} để mở Thông số kết nối.`;
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'clear_osp' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.oltContractReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.oltContractLoading = false;
      state.oltContractError =
        err && err.message ? err.message : 'Lỗi tải thông tin hợp đồng để mở Thông số kết nối.';
    }
    renderConfirm();
  }

  async function loadOltDataForModal(forceRefresh = false) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.oltInitReqSeq) || 0) + 1;
    state.oltInitReqSeq = reqSeq;
    state.oltLoading = true;
    state.oltError = '';
    state.oltLoginUrl = '';
    renderConfirm();

    try {
      const res = await fetchInsideOltInit({ forceRefresh });
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'clear_osp' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.oltInitReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.oltLoading = false;
      if (res.status === 'ok') {
        state.oltLocations = Array.isArray(res.locations) ? res.locations : [];
        state.oltLocationId = res.defaultLocationId || '';
        state.oltList = Array.isArray(res.olts) ? res.olts : [];
        state.oltPorts = Array.isArray(res.ports) ? res.ports : [];
        if (state.oltSelectedId && !state.oltList.some((o) => o.id === state.oltSelectedId)) {
          state.oltSelectedId = '';
          state.oltSelectedPorts = [];
        }
        applyDetectedOltToModal();
      } else {
        state.oltError = res.message || 'Không tải được dữ liệu POP OLT.';
        state.oltLoginUrl = res.loginUrl || '';
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'clear_osp' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.oltInitReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.oltLoading = false;
      state.oltError = err && err.message ? err.message : 'Lỗi tải dữ liệu MonitorOLT.';
    }
    renderConfirm();
  }

  async function loadOltListForSelectedLocation(locationId) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.oltListReqSeq) || 0) + 1;
    state.oltListReqSeq = reqSeq;
    state.oltUserTouched = true;
    state.oltAutoMatched = false;
    state.oltLocationId = locationId;
    state.oltSelectedId = '';
    state.oltSelectedPorts = [];
    state.oltShowAllPorts = false;
    state.oltLoading = true;
    state.oltError = '';
    state.oltLoginUrl = '';
    renderConfirm();

    try {
      const res = await fetchInsideOltListByLocation(locationId, { forceRefresh: true });
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'clear_osp' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.oltListReqSeq) || 0) !== reqSeq ||
        String(state.oltLocationId ?? '') !== String(locationId ?? '')
      ) {
        return;
      }
      state.oltLoading = false;
      if (res.status === 'ok') {
        state.oltList = Array.isArray(res.olts) ? res.olts : [];
      } else {
        state.oltError = res.message || 'Không tải được danh sách POP OLT cho vùng đã chọn.';
        state.oltLoginUrl = res.loginUrl || '';
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'clear_osp' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.oltListReqSeq) || 0) !== reqSeq ||
        String(state.oltLocationId ?? '') !== String(locationId ?? '')
      ) {
        return;
      }
      state.oltLoading = false;
      state.oltError = err && err.message ? err.message : 'Lỗi tải danh sách POP OLT.';
    }
    renderConfirm();
  }

  async function loadPortSlotsForModal(deviceId) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.portSlotReqSeq) || 0) + 1;
    state.portSlotReqSeq = reqSeq;
    state.portHistoryReqSeq = (Number(state.portHistoryReqSeq) || 0) + 1;
    state.portConboxId = deviceId;
    state.portSlots = [];
    state.portSelectedPortId = '';
    state.portSelectedPortLabel = '';
    state.portHistoryOpen = false;
    state.portHistoryRows = [];
    state.portHistoryError = '';
    if (!deviceId || deviceId === '0') {
      state.portSlotsLoading = false;
      renderConfirm();
      return;
    }
    state.portSlotsLoading = true;
    renderConfirm();

    try {
      const res = await fetchPortSlotList(deviceId);
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portSlotReqSeq) || 0) !== reqSeq ||
        String(state.portConboxId ?? '') !== String(deviceId ?? '')
      ) {
        return;
      }
      state.portSlotsLoading = false;
      if (res.status === 'ok') {
        state.portSlots = Array.isArray(res.slots) ? res.slots : [];
      } else {
        state.portModalError = res.message || 'Không tải được danh sách Port trong Hộp đấu nối.';
        state.portModalLoginUrl = res.loginUrl || '';
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portSlotReqSeq) || 0) !== reqSeq ||
        String(state.portConboxId ?? '') !== String(deviceId ?? '')
      ) {
        return;
      }
      state.portSlotsLoading = false;
      state.portModalError = err && err.message ? err.message : 'Lỗi tải danh sách Port.';
    }
    renderConfirm();
  }

  async function loadPortConboxesForModal(popId) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.portConboxReqSeq) || 0) + 1;
    state.portConboxReqSeq = reqSeq;
    state.portSlotReqSeq = (Number(state.portSlotReqSeq) || 0) + 1;
    state.portHistoryReqSeq = (Number(state.portHistoryReqSeq) || 0) + 1;
    state.portPopId = popId;
    state.portConboxes = [];
    state.portConboxId = '';
    state.portConboxSearch = '';
    state.portSlots = [];
    state.portSelectedPortId = '';
    state.portSelectedPortLabel = '';
    state.portHistoryOpen = false;
    state.portHistoryRows = [];

    const popObj = state.portPops.find((p) => p.value === popId);
    const popName = popObj ? popObj.label : '';
    if (!popId || popId === '0' || !popName) {
      state.portCascadeLoading = false;
      renderConfirm();
      return;
    }
    state.portCascadeLoading = true;
    renderConfirm();

    try {
      const res = await fetchPortConboxes(popName);
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portConboxReqSeq) || 0) !== reqSeq ||
        String(state.portPopId ?? '') !== String(popId ?? '')
      ) {
        return;
      }
      state.portCascadeLoading = false;
      if (res.status === 'ok') {
        state.portConboxes = Array.isArray(res.conboxes) ? res.conboxes : [];
        if (state.portConboxes.length === 1) {
          loadPortSlotsForModal(state.portConboxes[0].value);
          return;
        }
      } else {
        state.portModalError = res.message || 'Không tải được danh sách Hộp đấu nối.';
        state.portModalLoginUrl = res.loginUrl || '';
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portConboxReqSeq) || 0) !== reqSeq ||
        String(state.portPopId ?? '') !== String(popId ?? '')
      ) {
        return;
      }
      state.portCascadeLoading = false;
      state.portModalError = err && err.message ? err.message : 'Lỗi tải danh sách Hộp đấu nối.';
    }
    renderConfirm();
  }

  async function loadPortPopsForModal(locationId, branchId) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.portPopReqSeq) || 0) + 1;
    state.portPopReqSeq = reqSeq;
    state.portConboxReqSeq = (Number(state.portConboxReqSeq) || 0) + 1;
    state.portSlotReqSeq = (Number(state.portSlotReqSeq) || 0) + 1;
    state.portHistoryReqSeq = (Number(state.portHistoryReqSeq) || 0) + 1;
    state.portBranchId = branchId;
    state.portPops = [];
    state.portPopId = '';
    state.portPopSearch = '';
    state.portConboxes = [];
    state.portConboxId = '';
    state.portConboxSearch = '';
    state.portSlots = [];
    state.portSelectedPortId = '';
    state.portSelectedPortLabel = '';
    state.portHistoryOpen = false;
    state.portHistoryRows = [];
    state.portCascadeLoading = true;
    renderConfirm();

    try {
      const res = await fetchPortPops(locationId, branchId);
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portPopReqSeq) || 0) !== reqSeq ||
        String(state.portBranchId ?? '') !== String(branchId ?? '') ||
        (state.portLocationId !== undefined &&
          state.portLocationId !== '' &&
          String(state.portLocationId) !== String(locationId ?? ''))
      ) {
        return;
      }
      state.portCascadeLoading = false;
      if (res.status === 'ok') {
        state.portPops = Array.isArray(res.pops) ? res.pops : [];
        if (state.portPops.length === 1) {
          loadPortConboxesForModal(state.portPops[0].value);
          return;
        }
      } else {
        state.portModalError = res.message || 'Không tải được danh sách POP.';
        state.portModalLoginUrl = res.loginUrl || '';
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portPopReqSeq) || 0) !== reqSeq ||
        String(state.portBranchId ?? '') !== String(branchId ?? '') ||
        (state.portLocationId !== undefined &&
          state.portLocationId !== '' &&
          String(state.portLocationId) !== String(locationId ?? ''))
      ) {
        return;
      }
      state.portCascadeLoading = false;
      state.portModalError = err && err.message ? err.message : 'Lỗi tải danh sách POP.';
    }
    renderConfirm();
  }

  async function loadPortBranchesForModal(locationId) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.portBranchReqSeq) || 0) + 1;
    state.portBranchReqSeq = reqSeq;
    state.portPopReqSeq = (Number(state.portPopReqSeq) || 0) + 1;
    state.portConboxReqSeq = (Number(state.portConboxReqSeq) || 0) + 1;
    state.portSlotReqSeq = (Number(state.portSlotReqSeq) || 0) + 1;
    state.portHistoryReqSeq = (Number(state.portHistoryReqSeq) || 0) + 1;
    state.portLocationId = locationId;
    state.portBranches = [];
    state.portBranchId = '';
    state.portPops = [];
    state.portPopId = '';
    state.portPopSearch = '';
    state.portConboxes = [];
    state.portConboxId = '';
    state.portConboxSearch = '';
    state.portSlots = [];
    state.portSelectedPortId = '';
    state.portSelectedPortLabel = '';
    state.portCascadeLoading = true;
    renderConfirm();

    try {
      const res = await fetchPortBranches(locationId);
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portBranchReqSeq) || 0) !== reqSeq ||
        String(state.portLocationId ?? '') !== String(locationId ?? '')
      ) {
        return;
      }
      if (res.status === 'ok') {
        state.portBranches = Array.isArray(res.branches) ? res.branches : [];
        const nextBranch = (state.portBranches[0] && state.portBranches[0].value) || '0';
        loadPortPopsForModal(locationId, nextBranch);
        return;
      }
      state.portCascadeLoading = false;
      state.portModalError = res.message || 'Không tải được danh sách Chi nhánh.';
      state.portModalLoginUrl = res.loginUrl || '';
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portBranchReqSeq) || 0) !== reqSeq ||
        String(state.portLocationId ?? '') !== String(locationId ?? '')
      ) {
        return;
      }
      state.portCascadeLoading = false;
      state.portModalError = err && err.message ? err.message : 'Lỗi tải danh sách Chi nhánh.';
    }
    renderConfirm();
  }

  async function loadPortHistoryForModal() {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.portHistoryReqSeq) || 0) + 1;
    state.portHistoryReqSeq = reqSeq;
    const targetConboxId = state.portConboxId;
    const targetPortLabel = state.portSelectedPortLabel;
    const conboxObj = state.portConboxes.find((c) => c.value === targetConboxId);
    const pointName = conboxObj ? conboxObj.label : '';
    state.portHistoryOpen = true;
    state.portHistoryLoading = true;
    state.portHistoryError = '';
    state.portHistoryRows = [];
    renderConfirm();

    try {
      const res = await fetchPortHistory({
        pointName,
        port: targetPortLabel,
        locationID: state.portLocationId,
      });
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portHistoryReqSeq) || 0) !== reqSeq ||
        String(state.portConboxId ?? '') !== String(targetConboxId ?? '') ||
        String(state.portSelectedPortLabel ?? '') !== String(targetPortLabel ?? '')
      ) {
        return;
      }
      state.portHistoryLoading = false;
      if (res.status === 'ok') {
        state.portHistoryRows = Array.isArray(res.rows) ? res.rows : [];
      } else {
        state.portHistoryError = res.message || 'Không tải được Lịch sử Port.';
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portHistoryReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.portHistoryLoading = false;
      state.portHistoryError = err && err.message ? err.message : 'Lỗi tải Lịch sử Port.';
    }
    renderConfirm();
  }

  async function loadPortReleaseModal(contractId) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.portContextReqSeq) || 0) + 1;
    state.portContextReqSeq = reqSeq;
    const expectedContract = normalizeContractId(contractId || state.contractInput);
    state.portModalLoading = true;
    state.portModalError = '';
    state.portModalLoginUrl = '';
    state.portRecordMode = '';
    state.portDetail = null;
    state.portDetailWarn = '';
    state.portDescription = '';
    renderConfirm();

    try {
      const res = await fetchPortContractContext(contractId, { forceRefresh: true });
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'release_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portContextReqSeq) || 0) !== reqSeq ||
        (expectedContract && normalizeContractId(state.contractInput) !== expectedContract)
      ) {
        return;
      }
      state.portModalLoading = false;
      if (res.status === 'ok') {
        const returnedContract = normalizeContractId(
          (res.detail && res.detail.contractName) || ''
        );
        if (expectedContract && returnedContract && returnedContract !== expectedContract) {
          state.portModalError = `Context Port trả về hợp đồng ${returnedContract} thay vì ${expectedContract}. Đã chặn thao tác.`;
          renderConfirm();
          return;
        }
        state.portRecordMode = res.recordMode || '';
        state.portDetail = res.detail || null;
        state.portDetailWarn = res.loadDataError || '';
        state.portDescription = (res.detail && res.detail.description) || '';
      } else {
        state.portModalError = res.message || 'Không tải được thông tin hợp đồng từ mvcport.fpt.net.';
        state.portModalLoginUrl = res.loginUrl || '';
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'release_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portContextReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.portModalLoading = false;
      state.portModalError = err && err.message ? err.message : 'Lỗi đọc dữ liệu FTTH NEW Port.';
    }
    renderConfirm();
  }

  async function loadPortAssignModal(contractId, typeContractOverride = '') {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.portContextReqSeq) || 0) + 1;
    state.portContextReqSeq = reqSeq;
    state.portBranchReqSeq = (Number(state.portBranchReqSeq) || 0) + 1;
    state.portPopReqSeq = (Number(state.portPopReqSeq) || 0) + 1;
    state.portConboxReqSeq = (Number(state.portConboxReqSeq) || 0) + 1;
    state.portSlotReqSeq = (Number(state.portSlotReqSeq) || 0) + 1;
    state.portHistoryReqSeq = (Number(state.portHistoryReqSeq) || 0) + 1;
    const expectedContract = normalizeContractId(contractId || state.contractInput);
    const activeType = typeContractOverride || state.portTypeContract || '3';
    state.portModalLoading = true;
    state.portModalError = '';
    state.portModalLoginUrl = '';
    state.portRecordMode = '';
    state.portDetail = null;
    state.portDetailWarn = '';
    state.portTypeContract = activeType;
    state.portPops = [];
    state.portPopId = '';
    state.portPopSearch = '';
    state.portConboxes = [];
    state.portConboxId = '';
    state.portConboxSearch = '';
    state.portSlots = [];
    state.portSelectedPortId = '';
    state.portSelectedPortLabel = '';
    state.portHistoryOpen = false;
    state.portHistoryRows = [];
    renderConfirm();

    try {
      const res = await fetchPortContractContext(contractId, {
        typeContract: activeType,
        forceRefresh: true,
      });
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portContextReqSeq) || 0) !== reqSeq ||
        (expectedContract && normalizeContractId(state.contractInput) !== expectedContract)
      ) {
        return;
      }
      state.portModalLoading = false;
      if (res.status === 'ok') {
        const returnedContract = normalizeContractId(
          (res.detail && res.detail.contractName) || ''
        );
        if (expectedContract && returnedContract && returnedContract !== expectedContract) {
          state.portModalError = `Context Port trả về hợp đồng ${returnedContract} thay vì ${expectedContract}. Đã chặn thao tác.`;
          renderConfirm();
          return;
        }
        state.portRecordMode = res.recordMode || '';
        state.portDetail = res.detail || null;
        state.portDetailWarn = res.loadDataError || '';
        state.portTypeContract = (res.detail && res.detail.typeContract) || activeType;
        state.portCardNumber = (res.detail && res.detail.cardNumber) || '1';
        state.portDescription = (res.detail && res.detail.description) || '';
        state.portLocations = Array.isArray(res.locations) ? res.locations : [];
        state.portLocationId =
          res.defaultLocationId || (state.portLocations[0] && state.portLocations[0].value) || '';
        state.portBranches = Array.isArray(res.branches) ? res.branches : [];
        state.portBranchId =
          res.defaultBranchId || (state.portBranches[0] && state.portBranches[0].value) || '';
        renderConfirm();
        if (state.portRecordMode !== 'not_found' && state.portLocationId) {
          loadPortPopsForModal(state.portLocationId, state.portBranchId || '0');
        }
        return;
      }
      state.portModalError = res.message || 'Không tải được thông tin cấp Port FTTH NEW.';
      state.portModalLoginUrl = res.loginUrl || '';
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'assign_port' ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.portContextReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.portModalLoading = false;
      state.portModalError = err && err.message ? err.message : 'Lỗi tải form Cấp / Đổi Port.';
    }
    renderConfirm();
  }

  async function loadRecallModal(
    rawContractId = state.contractInput,
    { clearNotice = false, forceReload = false } = {}
  ) {
    if (forceReload) {
      cancelPendingRecallStaffSearch();
      state.recallStaffEdit = null;
    }
    state.recallLoading = true;
    state.recallProgress = 'Đang đọc danh sách vật tư thu hồi…';
    state.recallError = '';
    state.recallLoginUrl = '';
    if (clearNotice) {
      state.recallNotice = '';
      state.recallNoticeTone = 'info';
    }
    renderConfirm();

    const cleanId = normalizeContractId(rawContractId || '');
    try {
      const res = await loadRecallTicketContext(cleanId, {
        pageDocument,
        pageLocation: pageWindow ? pageWindow.location : null,
        forceReload,
        onProgress: (msg) => {
          if (!state.confirmAction || state.confirmAction.id !== 'manage_recall') return;
          if (msg && msg !== state.recallProgress) {
            state.recallProgress = msg;
            renderConfirm();
          }
        },
      });
      if (!state.confirmAction || state.confirmAction.id !== 'manage_recall') {
        return;
      }
      state.recallLoading = false;
      state.recallProgress = '';
      state.recallStatus = res.status || 'needs_recall_page';
      state.recallMode = res.mode || 'live';
      state.recallSnapshot = res.snapshot || null;
      state.recallContractMismatch = Boolean(res.contractMismatch);
      if (res.status === 'error') {
        state.recallError = res.message || 'Không đọc được dữ liệu phiếu thu hồi.';
      } else if (res.status === 'iam_expired') {
        state.recallLoginUrl = res.loginUrl || RECALL_ENDPOINTS.base;
        state.recallNotice =
          res.message ||
          'Phiên đăng nhập IAM trên NextGen Vật tư đã hết hạn. Bấm "Đăng nhập IAM" rồi thử lại.';
        state.recallNoticeTone = 'warn';
      } else if (res.status === 'needs_contract_android') {
        state.recallNotice =
          res.message ||
          'Vui lòng nhập Mã hợp đồng ở màn hình chính trước khi mở Phiếu thu hồi vật tư.';
        state.recallNoticeTone = 'warn';
      } else if (res.status === 'ok' && res.snapshot && res.snapshot.contract && !state.contractInput) {
        state.contractInput = res.snapshot.contract;
        setState(STORAGE_KEYS.LAST_CONTRACT, res.snapshot.contract);
        renderMain();
      }
    } catch (err) {
      if (!state.confirmAction || state.confirmAction.id !== 'manage_recall') {
        return;
      }
      state.recallLoading = false;
      state.recallProgress = '';
      state.recallError = err && err.message ? err.message : 'Lỗi đọc dữ liệu phiếu thu hồi.';
    }
    renderConfirm();
  }

  function closeRecallStaffPanel({ closeRemote = true } = {}) {
    cancelPendingRecallStaffSearch();
    const hadEdit = Boolean(state.recallStaffEdit);
    state.recallStaffEdit = null;
    renderConfirm();
    if (closeRemote && hadEdit && state.recallMode !== 'demo') {
      closeRecallStaffEditor({
        pageDocument,
        pageLocation: pageWindow ? pageWindow.location : null,
      }).catch(() => {});
    }
  }

  async function closeRecallStaffEditBeforeSwitch(isDemo) {
    cancelPendingRecallStaffSearch();
    const hadStaffEdit = Boolean(state.recallStaffEdit);
    state.recallStaffEdit = null;
    if (!isDemo && hadStaffEdit) {
      await closeRecallStaffEditor({
        pageDocument,
        pageLocation: pageWindow ? pageWindow.location : null,
      }).catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
  }

  function renderRecallStaffOptionsIntoHost(hostEl, edit) {
    if (!hostEl) return;
    while (hostEl.firstChild) {
      hostEl.removeChild(hostEl.firstChild);
    }
    if (!edit) return;
    if (edit.searching) {
      hostEl.appendChild(
        el('div', { className: 'ri-field-hint', text: 'Đang lọc danh sách KTV từ NextGen…' })
      );
      return;
    }
    const opts = Array.isArray(edit.options) ? edit.options : [];
    if (opts.length === 0) {
      hostEl.appendChild(
        el('div', {
          className: 'ri-field-hint',
          text: edit.searchQuery
            ? `Không thấy tên KTV khớp "${edit.searchQuery}". Hãy thử từ khóa khác hoặc bấm Tìm KTV.`
            : 'Chưa tải được danh sách KTV. Hãy gõ vài ký tự rồi bấm Tìm KTV.',
        })
      );
      return;
    }
    for (const staffName of opts) {
      const isSelected =
        String(edit.selectedStaff || '').trim().toLowerCase() ===
        String(staffName).trim().toLowerCase();
      hostEl.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: `ri-reassign-emp-btn${isSelected ? ' is-selected' : ''}`,
            disabled: edit.submitting,
            onClick: () => {
              if (!state.recallStaffEdit) return;
              state.recallStaffEdit.selectedStaff = staffName;
              state.recallStaffEdit.armed = false;
              state.recallStaffEdit.error = '';
              renderConfirm();
            },
          },
          [
            el('span', { className: 'ri-reassign-emp-title', text: staffName }),
            isSelected
              ? el('span', { className: 'ri-reassign-emp-meta', text: 'Đang chọn để cập nhật' })
              : null,
          ]
        )
      );
    }
  }

  async function handleRecallOpenStaffEdit(item) {
    if (!item) return;
    cancelPendingRecallStaffSearch();
    const openSeq = recallStaffSearchSeq;
    const isDemo = state.recallMode === 'demo';
    state.recallArmedCreate = false;
    state.recallNotice = '';
    state.recallStaffEdit = {
      rowIndex: item.rowIndex,
      itemName: item.name,
      loading: true,
      searching: false,
      submitting: false,
      armed: false,
      error: '',
      dialogStillOpen: false,
      dialog: null,
      searchQuery: state.recallLastStaff || '',
      options: [],
      selectedStaff: '',
    };
    renderConfirm();
    if (confirmLayer) {
      const staffPanel = confirmLayer.querySelector('.ri-recall-staff-panel');
      if (staffPanel && typeof staffPanel.scrollIntoView === 'function') {
        staffPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    try {
      const res = await openRecallStaffEditor(
        {
          rowIndex: item.rowIndex,
          itemName: item.name,
          currentCollector: item.collector || '',
        },
        {
          pageDocument,
          pageLocation: pageWindow ? pageWindow.location : null,
          forceDemo: isDemo,
        }
      );
      if (
        openSeq !== recallStaffSearchSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'manage_recall' ||
        !state.recallStaffEdit ||
        state.recallStaffEdit.rowIndex !== item.rowIndex
      ) {
        return;
      }
      state.recallStaffEdit.loading = false;
      if (res.status !== 'ok') {
        state.recallStaffEdit.error =
          res.message || 'Không mở được hộp thoại đổi KTV trên NextGen.';
        renderConfirm();
        return;
      }

      const dlg = res.dialog || {};
      state.recallStaffEdit.dialog = dlg;
      state.recallStaffEdit.options = Array.isArray(dlg.staffOptions) ? dlg.staffOptions : [];

      if (state.recallLastStaff) {
        const lastLower = state.recallLastStaff.toLowerCase();
        const directHit =
          state.recallStaffEdit.options.find((o) => o.toLowerCase() === lastLower) ||
          state.recallStaffEdit.options.find((o) => o.toLowerCase().includes(lastLower));
        if (directHit) {
          state.recallStaffEdit.selectedStaff = directHit;
        } else if (!dlg.staffDisabled) {
          state.recallStaffEdit.searching = true;
          renderConfirm();
          const sr = await searchRecallStaffOptions(state.recallLastStaff, {
            pageDocument,
            pageLocation: pageWindow ? pageWindow.location : null,
            forceDemo: isDemo,
          });
          if (
            openSeq !== recallStaffSearchSeq ||
            !state.confirmAction ||
            state.confirmAction.id !== 'manage_recall' ||
            !state.recallStaffEdit ||
            state.recallStaffEdit.rowIndex !== item.rowIndex
          ) {
            return;
          }
          state.recallStaffEdit.searching = false;
          if (sr.status === 'ok') {
            state.recallStaffEdit.options = Array.isArray(sr.options) ? sr.options : [];
            const hit =
              state.recallStaffEdit.options.find((o) => o.toLowerCase() === lastLower) ||
              state.recallStaffEdit.options.find((o) => o.toLowerCase().includes(lastLower));
            if (hit) {
              state.recallStaffEdit.selectedStaff = hit;
            }
          }
        }
      }
    } catch (err) {
      if (
        openSeq !== recallStaffSearchSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'manage_recall' ||
        !state.recallStaffEdit
      ) {
        return;
      }
      state.recallStaffEdit.loading = false;
      state.recallStaffEdit.searching = false;
      state.recallStaffEdit.error =
        err && err.message ? err.message : 'Lỗi mở hộp thoại đổi KTV trên NextGen.';
    }
    renderConfirm();
  }

  async function handleRecallSearchStaff(rawQuery = '', { updateOptionsOnly = false } = {}) {
    const edit = state.recallStaffEdit;
    if (!edit || edit.loading || edit.submitting) return;
    const seq = ++recallStaffSearchSeq;
    const targetRowIndex = edit.rowIndex;
    const isDemo = state.recallMode === 'demo';
    const cleanQuery = String(rawQuery || '').trim();
    edit.searchQuery = String(rawQuery || '');
    edit.searching = true;
    edit.error = '';

    if (updateOptionsOnly && confirmLayer) {
      renderRecallStaffOptionsIntoHost(
        confirmLayer.querySelector('#ri-recall-staff-options'),
        edit
      );
    } else {
      renderConfirm();
    }

    try {
      const sr = await searchRecallStaffOptions(cleanQuery, {
        pageDocument,
        pageLocation: pageWindow ? pageWindow.location : null,
        forceDemo: isDemo,
      });
      if (
        seq !== recallStaffSearchSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'manage_recall' ||
        !state.recallStaffEdit ||
        state.recallStaffEdit.rowIndex !== targetRowIndex
      ) {
        return;
      }
      state.recallStaffEdit.searching = false;
      if (sr.status !== 'ok') {
        state.recallStaffEdit.error = sr.message || 'Không lọc được danh sách KTV.';
        if (sr.status === 'dialog_closed') {
          state.recallStaffEdit.dialogStillOpen = false;
        }
        renderConfirm();
        return;
      }
      state.recallStaffEdit.options = Array.isArray(sr.options) ? sr.options : [];
      if (updateOptionsOnly && confirmLayer) {
        renderRecallStaffOptionsIntoHost(
          confirmLayer.querySelector('#ri-recall-staff-options'),
          state.recallStaffEdit
        );
        return;
      }
    } catch (err) {
      if (
        seq !== recallStaffSearchSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'manage_recall' ||
        !state.recallStaffEdit ||
        state.recallStaffEdit.rowIndex !== targetRowIndex
      ) {
        return;
      }
      state.recallStaffEdit.searching = false;
      state.recallStaffEdit.error = err && err.message ? err.message : 'Lỗi tìm kiếm tên KTV.';
    }
    renderConfirm();
  }

  async function handleRecallSubmitStaff() {
    const edit = state.recallStaffEdit;
    if (!edit || edit.submitting) return;
    if (!edit.selectedStaff) {
      edit.error = 'Vui lòng chọn tên KTV mới trước khi cập nhật.';
      edit.armed = false;
      renderConfirm();
      return;
    }

    const isDemo = state.recallMode === 'demo';
    const targetRowIndex = edit.rowIndex;
    const targetItemName = edit.itemName;
    const nextStaff = edit.selectedStaff;
    edit.submitting = true;
    edit.armed = false;
    edit.error = '';
    edit.dialogStillOpen = false;
    renderConfirm();

    try {
      const res = await submitRecallStaffUpdate(
        { targetStaff: nextStaff, rowIndex: targetRowIndex },
        {
          pageDocument,
          pageLocation: pageWindow ? pageWindow.location : null,
          forceDemo: isDemo,
        }
      );
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'manage_recall' ||
        !state.recallStaffEdit ||
        state.recallStaffEdit.rowIndex !== targetRowIndex
      ) {
        return;
      }
      state.recallStaffEdit.submitting = false;
      if (res.status === 'ok') {
        state.recallLastStaff = nextStaff;
        if (isDemo && state.recallSnapshot && Array.isArray(state.recallSnapshot.items)) {
          state.recallSnapshot.items = state.recallSnapshot.items.map((it) =>
            it.rowIndex === targetRowIndex ? { ...it, collector: nextStaff } : it
          );
        } else if (res.snapshot) {
          state.recallSnapshot = res.snapshot;
        }
        state.recallStaffEdit = null;
        state.recallNotice =
          res.message || `Đã cập nhật KTV ${nextStaff} cho "${targetItemName}".`;
        state.recallNoticeTone = 'ok';
        addLog(
          'Vật tư',
          isDemo ? 'Cập nhật KTV [Mẫu]' : 'Cập nhật KTV',
          `${targetItemName} -> ${nextStaff}`,
          isDemo ? 'demo' : 'ok'
        );
        renderConfirm();
        if (!isDemo && !res.snapshot) {
          loadRecallModal(state.contractInput);
        }
        return;
      }

      state.recallStaffEdit.error =
        res.message || 'Chưa cập nhật được tên KTV trên NextGen.';
      state.recallStaffEdit.dialogStillOpen =
        res.status === 'dialog_closed' ? false : Boolean(res.dialogStillOpen);
    } catch (err) {
      if (
        !state.confirmAction ||
        state.confirmAction.id !== 'manage_recall' ||
        !state.recallStaffEdit
      ) {
        return;
      }
      state.recallStaffEdit.submitting = false;
      state.recallStaffEdit.error =
        err && err.message ? err.message : 'Lỗi cập nhật tên KTV.';
    }
    renderConfirm();
  }

  function collapseForRecallDialog(actionLabel) {
    cancelPendingRecallStaffSearch();
    state.recallStaffEdit = null;
    state.recallArmedCreate = false;
    if (canControlAndroidPortal() && showAndroidPortalOverlay(actionLabel)) {
      state.recallNotice = `Đã mở "${actionLabel}" trên trang NextGen. Lưu xong bạn bấm nút "Xong" ở góc phải trên để quay lại & tự làm mới.`;
      state.recallNoticeTone = 'info';
      renderConfirm();
      return;
    }
    state.recallReturnPending = true;
    state.recallReturnLabel = actionLabel;
    state.recallNotice = `Đã mở "${actionLabel}" trên trang gốc. Xong việc bấm nút nổi để quay lại & làm mới.`;
    state.recallNoticeTone = 'info';
    state.isOpen = false;
    render();
  }

  async function launchNextGenViaFoxErp(appKey, { autoAction = '', contractId = '' } = {}) {
    const app = NEXTGEN_FOX_APPS[appKey];
    if (!app) return false;
    const cleanContract = normalizeContractId(contractId || '');
    setNextGenLaunchIntent({
      appCode: app.appCode,
      autoAction,
      contractId: cleanContract,
    });
    if (cleanContract) {
      setPendingRecallContract(cleanContract);
      await copyTextSafe(cleanContract);
      state.recentContracts = addRecentContract(cleanContract);
    }

    const locHost = pageWindow && pageWindow.location ? String(pageWindow.location.hostname || '').toLowerCase() : '';
    if (locHost === 'fox-erp.fpt.net' && pageWindow) {
      const launch = buildFoxErpNextGenLaunchUrlFromStorage(appKey, pageWindow.localStorage);
      if (launch.ok && launch.url) {
        triggerFoxErpPushUserSession(launch.appCode, launch.bearerToken);
        return openExternalOrPortalUrl(launch.url, {
          mode: 'portal',
          title: appKey === 'equipment' ? 'Quản lý vật tư NextGen' : 'Thu hồi vật tư NextGen',
          pageWindow,
        });
      }
    }

    return openExternalOrPortalUrl(FOX_ERP_HOME_URL, {
      mode: 'portal',
      title: 'Fox-ERP — Cấp phiên Vật tư',
      pageWindow,
    });
  }

  async function openRecallPortalWithContract(rawContractId) {
    const clean = normalizeContractId(rawContractId || '');
    if (!canControlAndroidPortal() && isUserscriptEnv()) {
      await launchNextGenViaFoxErp('recall', {
        autoAction: 'manage_recall',
        contractId: clean,
      });
    } else {
      if (clean) {
        setPendingRecallContract(clean);
        await copyTextSafe(clean);
        state.recentContracts = addRecentContract(clean);
      }
      openExternalOrPortalUrl(RECALL_ENDPOINTS.base, {
        mode: 'portal',
        title: 'Thu hồi vật tư NextGen',
        pageWindow,
      });
    }
    if (state.confirmAction && state.confirmAction.id === 'manage_recall') {
      state.recallNotice = clean
        ? `Đã mở Fox-ERP → NextGen để tự cấp phiên và tìm HĐ ${clean} (đã chép sẵn vào bộ nhớ tạm).`
        : 'Đã mở Fox-ERP để cấp phiên Thu hồi vật tư NextGen.';
      state.recallNoticeTone = 'ok';
      renderConfirm();
    }
  }

  function pickMatchingFilterOpt(options, target) {
    if (!target) return '';
    const key = normalizeEquipmentMatchKey(target);
    const list = Array.isArray(options) ? options : [];
    return list.find((opt) => normalizeEquipmentMatchKey(opt) === key) || target;
  }

  function isSameEquipmentFilter(a, b) {
    if (!a || !b) return false;
    return (
      normalizeEquipmentMatchKey(a.region) === normalizeEquipmentMatchKey(b.region) &&
      normalizeEquipmentMatchKey(a.province) === normalizeEquipmentMatchKey(b.province) &&
      normalizeEquipmentMatchKey(a.partner) === normalizeEquipmentMatchKey(b.partner)
    );
  }

  async function syncEquipDebtDraftFromPage() {
    const rInfo = await readEquipmentFilterOptionsAsync(pageDocument, 'region');
    const pInfo = await readEquipmentFilterOptionsAsync(pageDocument, 'province');
    const prInfo = await readEquipmentFilterOptionsAsync(pageDocument, 'partner');
    const activeFilter = getEffectiveEquipmentDebtFilter();
    state.equipDebtSavedFilter = activeFilter;
    state.equipDebtRegionOpts = rInfo.options || [];
    state.equipDebtProvinceOpts = pInfo.options || [];
    state.equipDebtPartnerOpts = prInfo.options || [];
    state.equipDebtDraftRegion = pickMatchingFilterOpt(
      state.equipDebtRegionOpts,
      rInfo.current || activeFilter.region
    );
    state.equipDebtDraftProvince = pickMatchingFilterOpt(
      state.equipDebtProvinceOpts,
      pInfo.current || activeFilter.province
    );
    state.equipDebtDraftPartner = pickMatchingFilterOpt(
      state.equipDebtPartnerOpts,
      prInfo.current || activeFilter.partner
    );
  }

  async function loadEquipmentDebtModal({
    allowAutoSetup = true,
    autoDepth = 0,
    forceApplyFilter = false,
  } = {}) {
    const customSavedFilter = getEquipmentDebtFilter();
    const activeFilter = getEffectiveEquipmentDebtFilter();
    state.equipDebtSavedFilter = activeFilter;
    state.equipDebtLoading = true;
    state.equipDebtProgress = 'Đang đọc bảng Tồn công nợ theo NV…';
    state.equipDebtError = '';
    state.equipDebtLoginUrl = '';
    state.equipDebtNotice = '';
    renderConfirm();

    const setModalProgress = (msg) => {
      if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
      if (msg && msg !== state.equipDebtProgress) {
        state.equipDebtProgress = msg;
        renderConfirm();
      }
    };

    try {
      const res = await loadEquipmentDebtContext({
        pageDocument,
        pageLocation: pageWindow ? pageWindow.location : null,
        activeFilter,
        forceApplyFilter,
        onProgress: (p) => {
          if (p && p.phaseText) {
            setModalProgress(p.phaseText);
            return;
          }
          const nextMsg = `Đang gom trang ${p.currentPage}/${p.totalPages} (${p.collectedStaff}${
            p.totalItems ? `/${p.totalItems}` : ''
          } KTV)…`;
          setModalProgress(nextMsg);
        },
      });
      if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') {
        return;
      }

      state.equipDebtHasTab = Boolean(res.hasDebtTab);
      state.equipDebtTabActive = Boolean(res.isDebtTabActive);
      state.equipDebtHasViewBtn = Boolean(res.hasViewListBtn);
      state.equipDebtHasReportMenu = Boolean(res.hasReportMenuBtn);
      state.equipDebtFilterMissing = Boolean(res.filterMissing);

      const useInPageAutoSetup = !canControlAndroidPortal();

      // Tu dong dieu huong & nap du lieu theo bo loc co dinh (neu chua bi chan boi depth)
      if (
        res.status === 'needs_report_loaded' &&
        useInPageAutoSetup &&
        allowAutoSetup &&
        autoDepth < 3 &&
        pageDocument
      ) {
        if (!res.hasDebtTab && res.hasReportMenuBtn) {
          setModalProgress('Đang tự mở Báo cáo → Báo cáo nợ…');
          const mRes = await triggerEquipmentOpenDebtReportMenu(pageDocument);
          if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
          if (mRes.ok) {
            await waitForEquipmentDebtTabOpen(pageDocument, { timeoutMs: 4500 });
            if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
            return loadEquipmentDebtModal({ allowAutoSetup: true, autoDepth: autoDepth + 1 });
          }
        } else if (res.hasDebtTab && !res.isDebtTabActive) {
          setModalProgress('Đang chuyển sang tab Tồn công nợ theo NV…');
          const tRes = triggerEquipmentDebtTab(pageDocument);
          if (tRes.ok) {
            await new Promise((r) => setTimeout(r, 700));
            if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
            return loadEquipmentDebtModal({ allowAutoSetup: true, autoDepth: autoDepth + 1 });
          }
        } else if (res.hasDebtTab && res.isDebtTabActive) {
          if (res.filterMissing) {
            const applyRes = await applyEquipmentDebtFilterToPage(pageDocument, activeFilter, {
              onProgress: setModalProgress,
            });
            if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
            if (!applyRes.ok) {
              state.equipDebtLoading = false;
              state.equipDebtProgress = '';
              state.equipDebtStatus = 'needs_report_loaded';
              state.equipDebtNotice = `${applyRes.error} Hãy chọn lại bộ lọc cố định bên dưới.`;
              state.equipDebtNoticeTone = 'warn';
              await syncEquipDebtDraftFromPage();
              state.equipDebtFilterEditOpen = true;
              renderConfirm();
              return;
            }
          }

          if (res.hasViewListBtn) {
            setModalProgress('Đang bấm "Xem danh sách" & chờ bảng tải…');
            const vRes = triggerEquipmentDebtViewList(pageDocument);
            if (vRes.ok) {
              await waitForEquipmentReportLoad(pageDocument, { timeoutMs: 20000 });
              if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
              return loadEquipmentDebtModal({ allowAutoSetup: false, autoDepth: autoDepth + 1 });
            }
          }
        }
      }

      state.equipDebtLoading = false;
      state.equipDebtProgress = '';
      state.equipDebtStatus = res.status || 'needs_equipment_page';
      state.equipDebtMode = res.mode || 'live';
      state.equipDebtError = res.status === 'error' ? res.message || 'Lỗi đọc báo cáo tồn nợ.' : '';
      state.equipDebtLoginUrl = res.loginUrl || '';

      if (res.status === 'ok' && res.dataset) {
        if (
          !customSavedFilter &&
          res.currentFilter &&
          res.currentFilter.region &&
          res.currentFilter.province &&
          res.currentFilter.partner &&
          !isSameEquipmentFilter(res.currentFilter, DEFAULT_EQUIPMENT_DEBT_FILTER)
        ) {
          setEquipmentDebtFilter(res.currentFilter);
          state.equipDebtSavedFilter = res.currentFilter;
        } else {
          state.equipDebtSavedFilter = activeFilter;
        }
        state.equipDebtDataset = res.dataset;
        const mats = res.dataset.materials || [];
        const hasCurrentMat = mats.some((m) => m.key === state.equipDebtSelectedKey);
        if (!hasCurrentMat) {
          const firstActive = mats.find((m) => m.holderCount > 0) || mats[0];
          state.equipDebtSelectedKey = firstActive ? firstActive.key : '';
        }
        const rows = res.dataset.rows || [];
        const hasCurrentStaff = rows.some((r) => r.staff === state.equipDebtSelectedStaff);
        if (!hasCurrentStaff) {
          const firstWithStock =
            rows.find((r) => Object.keys(r.stocks || {}).length > 0) || rows[0];
          state.equipDebtSelectedStaff = firstWithStock ? firstWithStock.staff : '';
        }
        addLog(
          'Vật tư',
          'Đọc tồn nợ KTV',
          `${res.dataset.totalStaff} KTV • ${res.dataset.activeMaterials} VT`,
          'ok'
        );
      } else {
        state.equipDebtDataset = null;
        if (res.status === 'needs_report_loaded' && res.hasDebtTab) {
          await syncEquipDebtDraftFromPage();
        }
        if (res.status !== 'ok' && res.status !== 'error' && res.message) {
          state.equipDebtNotice = res.message;
          state.equipDebtNoticeTone = 'warn';
        }
      }
    } catch (err) {
      if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') {
        return;
      }
      state.equipDebtLoading = false;
      state.equipDebtProgress = '';
      state.equipDebtError = err && err.message ? err.message : 'Lỗi đọc báo cáo tồn nợ vật tư.';
    }
    renderConfirm();
  }

  function buildDefaultPartnerExpandedMap(debt) {
    const expanded = {};
    let firstMacKey = '';
    for (const item of (debt && debt.items) || []) {
      if (!firstMacKey && item.isMac && item.macs.length > 0) {
        firstMacKey = item.key;
      }
      if (item.usedOrPendingCount > 0) {
        expanded[item.key] = true;
      }
    }
    if (firstMacKey) {
      expanded[firstMacKey] = true;
    }
    return expanded;
  }

  function openPartnerEquipFromContext(staffHint = '') {
    const partnerAct = PORTALS.recall.actions.find((a) => a.id === 'partner_equipment_debt');
    if (!partnerAct) return;
    resetConfirmState();
    state.activePortalId = 'recall';
    state.confirmAction = partnerAct;
    render();
    loadPartnerEquipDebtModal({ preselectAccount: staffHint });
  }

  async function loadPartnerSelectedKtvDebt({
    empAccount,
    empCode = '',
    blockName = '',
  } = {}) {
    const cleanAccount = String(empAccount || '').trim();
    if (!cleanAccount) {
      state.partnerEquipDebtLoading = false;
      state.partnerEquipDebtData = null;
      state.partnerEquipDebtStatus = '';
      renderConfirm();
      return;
    }

    const reqSeq = ++partnerEquipDebtSeq;
    state.partnerEquipSelectedAccount = cleanAccount;
    state.partnerEquipSelectedEmpCode = String(empCode || '').trim();
    state.partnerEquipSelectedBlockName = String(blockName || '').trim();
    state.partnerEquipDebtLoading = true;
    state.partnerEquipDebtError = '';
    state.partnerEquipDebtLoginUrl = '';
    renderConfirm();

    try {
      const res = await fetchPartnerEmployeeEquipmentDebt({
        empAccount: cleanAccount,
        empCode: state.partnerEquipSelectedEmpCode,
        blockName: state.partnerEquipSelectedBlockName,
      });
      if (
        reqSeq !== partnerEquipDebtSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'partner_equipment_debt'
      ) {
        return;
      }

      state.partnerEquipDebtLoading = false;
      state.partnerEquipDebtStatus = res.status || 'error';
      state.partnerEquipDebtMode = res.mode || state.partnerEquipDebtMode || '';
      state.partnerEquipDebtLoginUrl = res.loginUrl || '';

      if (res.status === 'ok' && res.data) {
        state.partnerEquipDebtData = res.data;
        state.partnerEquipDebtError = '';
        state.partnerEquipExpandedIds = buildDefaultPartnerExpandedMap(res.data);
        const s = res.data.summary || {};
        addLog(
          'Vật tư',
          `Tạm ứng KTV ${res.data.empAccount}`,
          `${s.totalMacs || 0} MAC (Mới ${s.newCount || 0} • TSD ${s.reusedCount || 0} • Chờ HƯ ${s.usedOrPendingCount || 0})`,
          'ok'
        );
      } else {
        state.partnerEquipDebtData = null;
        state.partnerEquipDebtError =
          res.message || `Không đọc được vật tư tạm ứng của ${cleanAccount}.`;
      }
    } catch (err) {
      if (
        reqSeq !== partnerEquipDebtSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'partner_equipment_debt'
      ) {
        return;
      }
      state.partnerEquipDebtLoading = false;
      state.partnerEquipDebtStatus = 'error';
      state.partnerEquipDebtData = null;
      state.partnerEquipDebtError =
        err && err.message ? err.message : 'Lỗi đọc vật tư tạm ứng KTV.';
    }
    renderConfirm();
  }

  async function loadPartnerEquipRosterAndDebt({ preselectAccount = '' } = {}) {
    const scope = state.partnerEquipScope;
    if (!scope) return;

    const reqSeq = ++partnerEquipRosterSeq;
    const resolved = resolvePartnerEquipDefaultScope(scope, {
      locationId: state.partnerEquipLocationId,
      partnerId: state.partnerEquipPartnerId,
      blockId: state.partnerEquipBlockId,
    });
    state.partnerEquipLocationId = resolved.locationId;
    state.partnerEquipPartnerId = resolved.partnerId;
    state.partnerEquipBlockId = resolved.blockId;

    state.partnerEquipRosterLoading = true;
    state.partnerEquipRosterError = '';
    state.partnerEquipNotice = '';
    state.partnerEquipDebtData = null;
    state.partnerEquipDebtError = '';
    state.partnerEquipDebtStatus = '';
    renderConfirm();

    try {
      const res = await fetchPartnerEquipRoster({
        locationId: resolved.locationId,
        partnerId: resolved.partnerId,
        blockIds: resolved.blockIds,
        fallbackEmployees: scope.fallbackEmployees || [],
      });
      if (
        reqSeq !== partnerEquipRosterSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'partner_equipment_debt'
      ) {
        return;
      }

      state.partnerEquipRosterLoading = false;
      if (res.status !== 'ok') {
        state.partnerEquipRoster = [];
        state.partnerEquipRosterError =
          res.message || 'Không tải được danh sách KTV từ Partner Portal.';
        state.partnerEquipDebtStatus = res.status || 'error';
        state.partnerEquipDebtLoginUrl = res.loginUrl || '';
        renderConfirm();
        return;
      }

      const roster = Array.isArray(res.roster) ? res.roster : [];
      state.partnerEquipRoster = roster;
      state.partnerEquipDebtMode = res.mode || state.partnerEquipDebtMode || '';

      let picked = null;
      const hint = String(preselectAccount || '').trim();
      if (hint) {
        picked = matchPartnerEquipStaff(roster, hint);
        if (!picked) {
          state.partnerEquipStaffSearch = hint;
          state.partnerEquipNotice = `Chưa thấy "${hint}" trong khối đang chọn — thử đổi Khối hoặc bấm Tra trực tiếp bên dưới.`;
          state.partnerEquipNoticeTone = 'warn';
        }
      }

      if (!picked && state.partnerEquipSelectedAccount) {
        picked =
          roster.find(
            (r) =>
              r.insideAccount.toLowerCase() === state.partnerEquipSelectedAccount.toLowerCase()
          ) || null;
      }
      if (!picked && scope.userInfo && scope.userInfo.userName) {
        picked = matchPartnerEquipStaff(roster, scope.userInfo.userName);
      }
      if (!picked && roster.length > 0) {
        picked = roster[0];
      }

      if (picked) {
        await loadPartnerSelectedKtvDebt({
          empAccount: picked.insideAccount,
          empCode: picked.empCode,
          blockName: picked.blockName,
        });
        return;
      }
    } catch (err) {
      if (
        reqSeq !== partnerEquipRosterSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'partner_equipment_debt'
      ) {
        return;
      }
      state.partnerEquipRosterLoading = false;
      state.partnerEquipRoster = [];
      state.partnerEquipRosterError =
        err && err.message ? err.message : 'Lỗi tải danh sách KTV Partner.';
    }
    renderConfirm();
  }

  async function loadPartnerEquipDebtModal({ preselectAccount = '', forceRefresh = false } = {}) {
    if (state.partnerEquipScope && !forceRefresh) {
      await loadPartnerEquipRosterAndDebt({ preselectAccount });
      return;
    }

    const reqSeq = ++partnerEquipScopeSeq;
    state.partnerEquipScopeLoading = true;
    state.partnerEquipScopeError = '';
    state.partnerEquipScopeStatus = '';
    state.partnerEquipNotice = '';
    state.partnerEquipDebtError = '';
    state.partnerEquipDebtStatus = '';
    renderConfirm();

    try {
      const res = await fetchPartnerEquipScope();
      if (
        reqSeq !== partnerEquipScopeSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'partner_equipment_debt'
      ) {
        return;
      }

      state.partnerEquipScopeLoading = false;
      state.partnerEquipScopeStatus = res.status || 'error';
      state.partnerEquipDebtMode = res.mode || '';
      state.partnerEquipDebtLoginUrl = res.loginUrl || '';

      if (res.status !== 'ok' || !res.scope) {
        state.partnerEquipScope = null;
        state.partnerEquipScopeError =
          res.message || 'Không kết nối được Partner Portal để đọc phạm vi KTV.';
        state.partnerEquipDebtStatus = res.status || 'error';
        renderConfirm();
        return;
      }

      const savedPref = getPartnerEquipScopePref();
      const resolved = resolvePartnerEquipDefaultScope(res.scope, savedPref);
      state.partnerEquipScope = res.scope;
      state.partnerEquipLocationId = resolved.locationId;
      state.partnerEquipPartnerId = resolved.partnerId;
      state.partnerEquipBlockId = resolved.blockId;
      await loadPartnerEquipRosterAndDebt({ preselectAccount });
      return;
    } catch (err) {
      if (
        reqSeq !== partnerEquipScopeSeq ||
        !state.confirmAction ||
        state.confirmAction.id !== 'partner_equipment_debt'
      ) {
        return;
      }
      state.partnerEquipScopeLoading = false;
      state.partnerEquipScopeStatus = 'error';
      state.partnerEquipScopeError =
        err && err.message ? err.message : 'Lỗi tải phạm vi Partner Portal.';
    }
    renderConfirm();
  }

  function applyRadiusRecordToDraft(record, actionId) {
    state.radiusRecord = record;
    let nextNatStatus = record.statusNAT || '1';
    let nextNatNote = record.descriptionNAT || '';
    let nextIpv6Status =
      record.statusIPv6 !== undefined && record.statusIPv6 !== null
        ? Number(record.statusIPv6)
        : RADIUS_IPV6_STATUS.RULE;
    let nextIpv6Note = record.descriptionIPv6 || '';
    let presetLabel = '';

    if (actionId === 'remove_ipnat' && nextNatStatus !== '5') {
      nextNatStatus = '5';
      if (!nextNatNote || nextNatNote === 'Default NAT') {
        nextNatNote = 'KH yeu cau bo IPNAT';
      }
      presetLabel = 'Đã chọn sẵn ByPass NAT (5) và ghi chú không dấu.';
    } else if (actionId === 'remove_ipv6') {
      if (Number(record.ipV6Only) !== 1 && nextIpv6Status !== RADIUS_IPV6_STATUS.DEACTIVATE) {
        nextIpv6Status = RADIUS_IPV6_STATUS.DEACTIVATE;
        if (!nextIpv6Note) {
          nextIpv6Note = 'Bo IPv6 cho KH';
        }
        presetLabel = 'Đã chọn sẵn Deactivate IPv6 và ghi chú không dấu.';
      } else if (Number(record.ipV6Only) === 1) {
        presetLabel = 'Thuê bao đang bật IPv6 Only — không thể chuyển về Deactivate.';
      }
    }

    state.radiusNatStatus = nextNatStatus;
    state.radiusNatNote = nextNatNote;
    state.radiusIpv6Status = nextIpv6Status;
    state.radiusIpv6Note = nextIpv6Note;
    state.radiusKillSession = true;
    state.radiusPresetApplied = presetLabel;
  }

  async function loadRadiusModal(rawContractId, actionId = 'edit_radius', preloadedRecord = null) {
    const expectedGen = Number(state.confirmGeneration) || 0;
    const reqSeq = (Number(state.radiusReqSeq) || 0) + 1;
    state.radiusReqSeq = reqSeq;
    const contractId = normalizeContractId(rawContractId || state.contractInput);
    if (!contractId) return;

    if (
      preloadedRecord &&
      preloadedRecord.objID &&
      normalizeContractId(preloadedRecord.contract || '') === contractId
    ) {
      state.radiusLoading = false;
      state.radiusError = '';
      state.radiusLoginUrl = '';
      applyRadiusRecordToDraft(preloadedRecord, actionId);
      renderConfirm();
      return;
    }

    state.radiusLoading = true;
    state.radiusError = '';
    state.radiusLoginUrl = '';
    state.radiusRecord = null;
    state.radiusPresetApplied = '';
    renderConfirm();

    try {
      const res = await fetchRadiusConnection(contractId, {
        pageDocument,
        pageLocation: pageWindow ? pageWindow.location : null,
      });
      if (
        !state.confirmAction ||
        !['edit_radius', 'remove_ipnat', 'remove_ipv6'].includes(state.confirmAction.id) ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.radiusReqSeq) || 0) !== reqSeq ||
        normalizeContractId(state.contractInput) !== contractId
      ) {
        return;
      }
      state.radiusLoading = false;
      if (res.status === 'ok' && res.record) {
        const returnedContract = normalizeContractId(res.record.contract || '');
        if (!returnedContract || returnedContract !== contractId) {
          state.radiusError = `Radius trả về hợp đồng "${returnedContract || 'không rõ'}" thay vì ${contractId}. Đã chặn cập nhật.`;
          state.radiusLoginUrl = RADIUS_ENDPOINTS.PORTAL_URL;
          renderConfirm();
          return;
        }
        applyRadiusRecordToDraft(res.record, actionId);
      } else {
        state.radiusError = res.message || 'Không tải được thông tin kết nối Radius.';
        state.radiusLoginUrl = res.loginUrl || RADIUS_ENDPOINTS.PORTAL_URL;
      }
    } catch (err) {
      if (
        !state.confirmAction ||
        !['edit_radius', 'remove_ipnat', 'remove_ipv6'].includes(state.confirmAction.id) ||
        (Number(state.confirmGeneration) || 0) !== expectedGen ||
        (Number(state.radiusReqSeq) || 0) !== reqSeq
      ) {
        return;
      }
      state.radiusLoading = false;
      state.radiusError =
        err && err.message ? err.message : 'Lỗi đọc dữ liệu từ Radius Portal.';
      state.radiusLoginUrl = RADIUS_ENDPOINTS.PORTAL_URL;
    }
    renderConfirm();
  }

  function runAfterPaint(fn) {
    try {
      const raf =
        pageWindow && typeof pageWindow.requestAnimationFrame === 'function'
          ? pageWindow.requestAnimationFrame.bind(pageWindow)
          : typeof requestAnimationFrame === 'function'
          ? requestAnimationFrame
          : null;
      if (raf) {
        raf(() => fn());
        return;
      }
    } catch {
      // ignore
    }
    fn();
  }

  function scrollResultCardIntoView() {
    runAfterPaint(() => {
      try {
        if (!mainLayer || typeof mainLayer.querySelector !== 'function') return;
        const card = mainLayer.querySelector('.ri-result-card');
        if (card && typeof card.scrollIntoView === 'function') {
          const topbar = mainLayer.querySelector('.ri-topbar');
          if (topbar && typeof topbar.getBoundingClientRect === 'function' && card.style) {
            const h = Math.ceil(topbar.getBoundingClientRect().height || 0);
            if (h > 0) {
              card.style.scrollMarginTop = `${h + 12}px`;
            }
          }
          card.scrollIntoView({
            behavior: 'auto',
            block: 'start',
          });
        }
      } catch {
        // ignore
      }
    });
  }

  function scrollActiveTabIntoView(containerEl, selector) {
    runAfterPaint(() => {
      try {
        if (!containerEl || typeof containerEl.querySelector !== 'function') return;
        const activeTab = containerEl.querySelector(selector);
        if (activeTab && typeof activeTab.scrollIntoView === 'function') {
          activeTab.scrollIntoView({
            behavior: 'auto',
            inline: 'center',
            block: 'nearest',
          });
        }
      } catch {
        // ignore
      }
    });
  }

  async function triggerAction(action) {
    if (state.isRunning || isAnyTicketWriteBusy()) return;
    const activePortal = PORTALS[state.activePortalId];
    if (!activePortal || isPortalLocked(activePortal)) return;

    const requiresContract = action.requiresContract !== false;
    const check = validateContractId(state.contractInput);
    if (requiresContract) {
      if (!check.valid) {
        state.result = {
          status: 'validation_error',
          title: 'Thiếu Mã hợp đồng',
          message: check.error,
        };
        renderMain();
        scrollResultCardIntoView();
        return;
      }
      state.contractInput = check.value;
    } else {
      state.contractInput = normalizeContractId(state.contractInput || '');
    }

    if (action.requiresConfirm) {
      resetConfirmState();
      state.confirmAction = action;
      renderConfirm();
      if (state.activePortalId === 'inside' && action.id === 'reset_mac') {
        loadModemInfoForModal(state.contractInput);
      } else if (state.activePortalId === 'inside' && action.id === 'reset_mac_box') {
        loadBoxMacsForModal(state.contractInput);
      } else if (state.activePortalId === 'inside' && action.id === 'kill_session') {
        loadKillSessionsForModal(state.contractInput);
      } else if (state.activePortalId === 'inside' && action.id === 'clear_osp') {
        loadOltDataForModal(false);
        if (state.contractInput) {
          loadContractOltContextForModal(state.contractInput);
        }
      } else if (state.activePortalId === 'inside' && action.id === 'bypass') {
        loadInsideByPassModal(state.contractInput);
      } else if (state.activePortalId === 'inside' && action.id === 'deploy_ticket') {
        loadDeployTicketModal(state.contractInput);
      } else if (state.activePortalId === 'inside' && action.id === 'maint_ticket') {
        loadMaintTicketModal(state.contractInput);
      } else if (state.activePortalId === 'port' && action.id === 'release_port') {
        loadPortReleaseModal(state.contractInput);
      } else if (state.activePortalId === 'port' && action.id === 'assign_port') {
        loadPortAssignModal(state.contractInput);
      } else if (state.activePortalId === 'recall' && action.id === 'manage_recall') {
        loadRecallModal(state.contractInput, { clearNotice: true });
      } else if (state.activePortalId === 'recall' && action.id === 'partner_equipment_debt') {
        loadPartnerEquipDebtModal();
      } else if (state.activePortalId === 'recall' && action.id === 'equipment_debt') {
        loadEquipmentDebtModal();
      } else if (
        state.activePortalId === 'radius' &&
        (action.id === 'edit_radius' ||
          action.id === 'remove_ipnat' ||
          action.id === 'remove_ipv6')
      ) {
        loadRadiusModal(state.contractInput, action.id);
      }
      return;
    }

    await runConfirmedAction(action);
  }

  async function runConfirmedAction(action, actionCtx = {}) {
    if (state.isRunning) return;
    const portal = PORTALS[state.activePortalId];
    if (!portal || isPortalLocked(portal)) return;
    const contractId = normalizeContractId(state.contractInput);

    resetConfirmState();
    state.isRunning = true;
    state.runningActionId = action.id;
    if (contractId) {
      state.recentContracts = addRecentContract(contractId);
    }
    render();

    const portSummary = Array.isArray(actionCtx.ports) ? actionCtx.ports.join(',') : '';
    const isClearOsp = portal.id === 'inside' && action.id === 'clear_osp';
    const isInsideBypassLog = portal.id === 'inside' && action.id === 'bypass';
    const isKillSession = portal.id === 'inside' && action.id === 'kill_session';
    const isPortAssignLog = portal.id === 'port' && action.id === 'assign_port';
    const isPortReleaseLog = portal.id === 'port' && action.id === 'release_port';
    const isRadiusEditLog =
      portal.id === 'radius' &&
      (action.id === 'edit_radius' ||
        action.id === 'remove_ipnat' ||
        action.id === 'remove_ipv6');
    const logActionLabel = action.label;
    let logTarget = contractId;
    if (isClearOsp && actionCtx.oltName) {
      const baseOlt = portSummary ? `${actionCtx.oltName} (P:${portSummary})` : actionCtx.oltName;
      logTarget = contractId ? `${contractId} • ${baseOlt}` : baseOlt;
    } else if (isInsideBypassLog) {
      const bpTarget = actionCtx.contract || contractId;
      const bpLabel =
        actionCtx.mode === 'delete'
          ? 'Xóa ByPass'
          : getByPassTypeLabel(actionCtx.typeByPass || '');
      logTarget = [bpTarget, bpLabel].filter(Boolean).join(' • ');
    } else if (isKillSession && actionCtx.ipAddress) {
      logTarget = contractId ? `${contractId} • ${actionCtx.ipAddress}` : actionCtx.ipAddress;
    } else if (isPortAssignLog && actionCtx.deviceName) {
      const baseDev = actionCtx.port ? `${actionCtx.deviceName} (${actionCtx.port})` : actionCtx.deviceName;
      logTarget = contractId ? `${contractId} • ${baseDev}` : baseDev;
    } else if (isPortReleaseLog) {
      logTarget = contractId ? `${contractId} • Thu hồi` : 'Thu hồi';
    } else if (isRadiusEditLog && actionCtx.record) {
      const radParts = [];
      if (
        actionCtx.natStatus !== undefined &&
        String(actionCtx.natStatus) !== String(actionCtx.record.statusNAT)
      ) {
        radParts.push(`NAT: ${getRadiusNatLabel(actionCtx.natStatus)}`);
      }
      if (
        actionCtx.ipv6Status !== undefined &&
        Number(actionCtx.ipv6Status) !== Number(actionCtx.record.statusIPv6)
      ) {
        radParts.push(`IPv6: ${getRadiusIpv6Label(actionCtx.ipv6Status)}`);
      }
      if (radParts.length > 0) {
        logTarget = [contractId, ...radParts].filter(Boolean).join(' • ');
      }
    }

    try {
      const res = await executePortalAction(portal.id, action.id, contractId, {
        ...actionCtx,
        pageDocument,
        pageLocation: pageWindow ? pageWindow.location : null,
      });
      state.result = res;
      if (Array.isArray(res.embeddedViews)) {
        const nextOpen = {};
        for (const v of res.embeddedViews) {
          nextOpen[v.id] = Boolean(v.defaultOpen);
        }
        state.openViews = nextOpen;
        state.viewReloadKeys = {};
      } else {
        state.openViews = {};
      }

      const logKind =
        res.status === 'ok'
          ? 'ok'
          : res.status === 'needs_scan' ||
            res.status === 'iam_expired' ||
            res.status === 'warn' ||
            res.status === 'unknown'
          ? 'warn'
          : 'error';
      addLog(portal.label, logActionLabel, logTarget, logKind);

      if (res.status === 'iam_expired') {
        state.sessionStatus = {
          state: 'iam_expired',
          label:
            portal.id === 'port' && isLoggedInPortHost()
              ? 'Chưa bật FTTH NEW'
              : 'Cần đăng nhập IAM',
          loginUrl: res.loginUrl || portal.url,
          detail: res.message,
        };
      }
    } catch (err) {
      state.result = {
        status: 'error',
        title: 'Có lỗi khi xử lý',
        message: err && err.message ? err.message : 'Không rõ nguyên nhân.',
      };
      addLog(portal.label, logActionLabel, logTarget, 'error');
    } finally {
      state.isRunning = false;
      state.runningActionId = '';
      render();
      if (state.result) {
        scrollResultCardIntoView();
      }
    }
  }

  async function handleCopyAndOpenPortal() {
    const portal = PORTALS[state.activePortalId];
    const clean = normalizeContractId(state.contractInput);
    if (clean) {
      await copyTextSafe(clean);
      state.recentContracts = addRecentContract(clean);
    }
    openExternalOrPortalUrl(portal.url, {
      mode: 'portal',
      title: portal.fullName,
      pageWindow,
    });
    state.result = {
      status: 'ok',
      title: clean
        ? `Đã sao chép ${clean} & mở ${portal.fullName}`
        : `Đã mở ${portal.fullName}`,
      message: clean
        ? 'Mã hợp đồng đã nằm sẵn trong bộ nhớ tạm — sang tab mới bạn chỉ cần chạm Dán.'
        : 'Bạn có thể đăng nhập hoặc tra cứu trực tiếp trên tab vừa mở.',
    };
    render();
  }

  function handleTakeDomSnapshot() {
    const contractId = normalizeContractId(state.contractInput);
    state.domSnapshot = scanPageStructure(
      pageDocument,
      pageWindow ? pageWindow.location : undefined,
      contractId
    );
    state.copyNotice = 'Đã chụp xong cấu trúc trang hiện tại (đã lọc thông tin nhạy cảm).';
    renderScanner();
  }

  async function handleCurrentPageDeepScan() {
    if (state.isDeepScanning) return;
    state.isDeepScanning = true;
    state.copyNotice =
      'Đang quét sâu mã JS & danh sách chọn của trang đang mở (chỉ đọc, đã lọc thông tin nhạy cảm)…';
    renderScanner();

    try {
      const contractId = normalizeContractId(state.contractInput);
      const loc = pageWindow && pageWindow.location ? pageWindow.location : undefined;
      state.domSnapshot = scanPageStructure(pageDocument, loc, contractId);

      const pageHref = (loc && loc.href) || '';
      const origin = (loc && loc.origin && loc.origin !== 'null' ? loc.origin : '') || '';
      const pathname = (loc && loc.pathname) || '';
      const htmlText =
        (pageDocument && pageDocument.documentElement && pageDocument.documentElement.outerHTML) ||
        '';

      const controlsMeta = extractFormControlsMeta(htmlText, contractId);
      const ajaxSigs = extractAjaxSignaturesFromHtml(htmlText, pageHref, contractId);
      const apiHints = extractApiHintsFromHtml(htmlText, pageHref, contractId);
      const inlineScripts = extractInlineScriptsSanitized(htmlText, contractId, {
        maxPerScript: 45000,
        maxTotal: 90000,
      });

      const VENDOR_SCRIPT_RE =
        /(?:jquery|kendo|bootstrap|modernizr|toastr|jszip|xlsx|moment|lodash|popper|fontawesome|select2|datatables|chart\.js|echarts|polyfill|fullcalendar|vuetify|iconify|mdi)/i;
      const perfEntries =
        pageWindow &&
        pageWindow.performance &&
        typeof pageWindow.performance.getEntriesByType === 'function'
          ? pageWindow.performance.getEntriesByType('resource')
          : [];
      const domScriptUrls =
        pageDocument && pageDocument.scripts
          ? Array.from(pageDocument.scripts)
              .map((s) => (s && s.src ? String(s.src).trim() : ''))
              .filter(Boolean)
          : [];
      const rawCandidateUrls = [
        ...domScriptUrls,
        ...(Array.isArray(apiHints.scriptUrls) ? apiHints.scriptUrls : []),
        ...extractNextAppChunkUrls(htmlText, pageHref),
        ...extractSpaChunkUrls(htmlText, pageHref, perfEntries),
      ];
      const pageRouteCandidates = [];
      const appChunkCandidates = [];
      const otherCandidates = [];
      for (const u of rawCandidateUrls) {
        if (/\/page-[^/]+\.js$/i.test(u)) {
          pageRouteCandidates.push(u);
        } else if (/\/chunks\/app\//i.test(u)) {
          appChunkCandidates.push(u);
        } else {
          otherCandidates.push(u);
        }
      }
      const sortedCandidateUrls = [
        ...pageRouteCandidates,
        ...appChunkCandidates,
        ...otherCandidates,
      ];
      const seenScripts = new Set();
      const customScriptUrls = [];
      for (const rawUrl of sortedCandidateUrls) {
        if (!rawUrl || seenScripts.has(rawUrl) || VENDOR_SCRIPT_RE.test(rawUrl)) {
          continue;
        }
        try {
          const parsed = new URL(rawUrl, pageHref || undefined);
          if (origin && parsed.origin !== origin) {
            continue;
          }
          if (!seenScripts.has(parsed.href)) {
            seenScripts.add(parsed.href);
            customScriptUrls.push(parsed.href);
            if (customScriptUrls.length >= 70) break;
          }
        } catch {
          // skip malformed script URL
        }
      }

      const collectedSnippets = [];
      const seenSnippetPaths = new Set();
      if (isUserscriptEnv() && customScriptUrls.length > 0) {
        const settled = await Promise.allSettled(
          customScriptUrls.map((url) => requestPortal({ url, method: 'GET', timeout: 10000 }))
        );
        for (let i = 0; i < customScriptUrls.length; i += 1) {
          const cUrl = customScriptUrls[i];
          const item = settled[i];
          const res = item && item.status === 'fulfilled' ? item.value : null;
          if (!res || !res.ok || !res.responseText || res.responseText.length > 1.5 * 1024 * 1024) {
            continue;
          }
          let jsOrigin = origin;
          let jsPath = cUrl;
          try {
            const parsed = new URL(cUrl);
            jsOrigin = parsed.origin;
            jsPath = parsed.pathname;
          } catch {
            // keep defaults
          }
          let normPath = jsPath;
          try {
            normPath = decodeURIComponent(jsPath);
          } catch {
            normPath = jsPath;
          }
          if (seenSnippetPaths.has(normPath)) {
            continue;
          }
          seenSnippetPaths.add(normPath);
          const isPageRouteChunk = /\/page-[^/]+\.js$/i.test(normPath);
          const chunkApiHints = extractApiHintsFromJs(res.responseText, contractId);
          const codeContexts = extractCodeContextsFromJs(
            res.responseText,
            /(?:\$fetch\s*\(|\/api\/|x-resource-grant|setGrant|GET_TICKET_INFO|get-ticket-info|GET_CONFIG_BY_PARENT|get-config-by-parent|GET_EQUIPMENT_ON_DEP|get-equipment-on-dep|CLEAR_EQUIPMENT|clear-equipment|ClearMac|CHANGE_EQUIPMENT|change-equipment|UPDATE_EQUIPMENT_IMPORT|update-equipment-import|UPDATE_EQUIPMENT_REVOKE|update-equipment-revoke|SYNC_ONLINE|sync-online|\/status\/completed|OutDoorReUsed|ReasonDelay|NotComplete|HiFPT|CapLan|reveal-phone|get-contract-phone|get-e-contract-record|sign-econtract|getContract|NetworkConnection|statusNAT|statusIPv6|descriptionNAT|descriptionIPv6|ByPass\s*NAT|Default\s*NAT|killSession|isKill|ngắt\s*phiên|không\s*dấu|khong\s*dau|ActiveProfile|VerifyIPv6|coAID|spamPool|ipV6Only|accesstoken_iam_radius|ChangeNetworkConnection|Deactivate|Tình\s*trạng\s*NAT|IPv6\s*Status|Ghi\s*chú|Kill\s*Session|Cập\s*nhật\s*thông\s*tin|changeNetworkConnection|NetworkConnection\/Change|isIpv6Support|statusCGNAT|SetIpv6Status)/i,
            contractId,
            isPageRouteChunk
              ? { maxTotal: 75000, maxContexts: 90, radius: 600 }
              : { maxTotal: 55000, maxContexts: 65, radius: 480 }
          );
          if (chunkApiHints.length > 0 || codeContexts.length > 0) {
            const routeBoost = isPageRouteChunk
              ? 500
              : /\/chunks\/app\/(?!layout-|loading-|not-found-|error-|login\/)/i.test(normPath)
                ? 100
                : 0;
            collectedSnippets.push({
              score: chunkApiHints.length * 3 + codeContexts.length * 2 + routeBoost,
              snippet: {
                origin: jsOrigin,
                pathname: jsPath,
                apiHints: chunkApiHints,
                codeContexts,
              },
            });
          }
        }
      }
      collectedSnippets.sort((a, b) => b.score - a.score);
      const jsSnippets = collectedSnippets.slice(0, 16).map((entry) => entry.snippet);

      state.deepScan = {
        scanKind: 'current_page_v1',
        scannedAt: new Date().toISOString(),
        origin,
        pathname,
        title: (state.domSnapshot && state.domSnapshot.title) || '',
        controlsMeta,
        ajaxCalls: ajaxSigs.ajaxCalls || [],
        apiHints: apiHints.apiHints || [],
        scriptUrls: apiHints.scriptUrls || [],
        inlineScripts,
        jsSnippets,
      };
      state.copyNotice = `Đã quét sâu trang hiện tại: ${inlineScripts.length} đoạn mã JS, ${
        controlsMeta.selects.length
      } danh sách chọn, ${(ajaxSigs.ajaxCalls || []).length} lệnh mạng. Hãy bấm "Tải file JSON" bên dưới.`;
    } catch (err) {
      state.copyNotice = `Có lỗi khi quét sâu trang hiện tại: ${
        err && err.message ? err.message : 'Không rõ nguyên nhân'
      }`;
    } finally {
      state.isDeepScanning = false;
      renderScanner();
    }
  }

  function handleToggleRecording() {
    if (!state.isRecording) {
      recorder.clear();
      const started = recorder.start();
      if (!started) return;
      state.isRecording = true;
      state.recordedEntries = [];
      state.copyNotice =
        'Đang ghi mẫu thao tác mạng. Hãy bấm tra cứu / xử lý trên trang gốc rồi bấm nút đỏ để dừng.';

      if (!standalone) {
        state.isOpen = false;
      }

      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(() => {
        if (!state.isRecording) return;
        const latest = recorder.getEntries();
        if (latest.length !== state.recordedEntries.length) {
          state.recordedEntries = latest;
          render();
        }
      }, 600);
      render();
    } else {
      recorder.stop();
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      state.isRecording = false;
      state.recordedEntries = recorder.getEntries();
      if (!state.domSnapshot) {
        state.domSnapshot = scanPageStructure(
          pageDocument,
          pageWindow ? pageWindow.location : undefined,
          normalizeContractId(state.contractInput)
        );
      }
      state.isOpen = true;
      state.scannerOpen = true;
      state.copyNotice = `Đã dừng ghi! Thu được ${state.recordedEntries.length} thao tác mạng đã làm sạch.`;
      render();
    }
  }

  async function handleDeepScan() {
    if (state.isDeepScanning) return;
    if (!isUserscriptEnv()) {
      state.copyNotice =
        'Tính năng Quét API phụ chỉ chạy khi bạn đang mở trang FPT qua Tampermonkey.';
      renderScanner();
      return;
    }

    state.isDeepScanning = true;
    state.copyNotice =
      'Đang đọc cấu trúc 5 mục phụ + Reset MAC / Kill Session (chỉ đọc, không tác động dữ liệu)…';
    renderScanner();

    try {
      const contractId = normalizeContractId(state.contractInput);
      let cached = contractId ? getCachedInsideContract(contractId) : null;
      if (contractId && !cached) {
        await runInsideAction('lookup', contractId);
        cached = getCachedInsideContract(contractId);
      }

      const objID = cached && cached.objID ? String(cached.objID) : '';
      const accountQuery = (cached && cached.accountName) || contractId || '';

      const targets = [
        {
          key: 'radius_params',
          url: `http://radius-portal.fpt.net/public/partial/connection-parameters?ObjID=${encodeURIComponent(
            objID
          )}`,
        },
        {
          key: 'radius_online',
          url: `http://radius-portal.fpt.net/public/partial/online-session?query=${encodeURIComponent(
            accountQuery
          )}`,
        },
        {
          key: 'radius_errors',
          url: `http://radius-portal.fpt.net/public/partial/last-access-error?query=${encodeURIComponent(
            accountQuery
          )}`,
        },
        {
          key: 'iptv',
          url: `http://mvc.inside.fpt.net/iptvinfo/infobox?objid=${encodeURIComponent(objID)}`,
        },
        {
          key: 'camera',
          url: `http://mvc.inside.fpt.net/iptvinfo/infocamera?objid=${encodeURIComponent(objID)}`,
        },
        {
          key: 'reset_mac',
          url: 'http://mvc.inside.fpt.net/DSLLLine/ResetMAC/',
        },
        {
          key: 'kill_session',
          url: 'http://mvc.inside.fpt.net/KillSession/KillSession/',
        },
      ];

      const settled = await Promise.allSettled(
        targets.map((t) =>
          requestPortal({
            url: t.url,
            method: 'GET',
            headers: { Accept: 'text/html, */*' },
            timeout: 12000,
          })
        )
      );

      const pages = [];
      const radiusScripts = [];
      const otherScripts = [];
      const seenScripts = new Set();

      for (let i = 0; i < targets.length; i += 1) {
        const t = targets[i];
        const item = settled[i];
        const res = item && item.status === 'fulfilled' ? item.value : null;
        let pathname = '';
        try {
          pathname = new URL(t.url).pathname;
        } catch {
          pathname = '';
        }

        if (!res || !res.ok || !res.responseText) {
          pages.push({
            key: t.key,
            pathname,
            status: (res && res.status) || 0,
            error: (res && res.error) || 'REQUEST_FAILED',
          });
          continue;
        }

        const iam = detectIamRedirect({
          status: res.status,
          finalUrl: res.finalUrl,
          responseText: res.responseText,
          requestedUrl: t.url,
        });
        const extracted = extractApiHintsFromHtml(res.responseText, t.url, contractId);
        pages.push({
          key: t.key,
          pathname,
          status: res.status,
          iamExpired: iam.expired,
          ...extracted,
        });

        for (const sUrl of extracted.scriptUrls || []) {
          if (seenScripts.has(sUrl)) continue;
          seenScripts.add(sUrl);
          if (/\/chunks\/(?:4bd1b696|1684|main-app|layout|loading)-/i.test(sUrl)) {
            continue;
          }
          if (/IPTVInfoBox\.js|IPTVinfoCamera\.js|\/app\/.*\/page-.*\.js/i.test(sUrl)) {
            radiusScripts.push(sUrl);
          } else {
            otherScripts.push(sUrl);
          }
        }
      }

      const candidateScripts = [...radiusScripts, ...otherScripts].slice(0, 3);
      const scriptBundleHints = [];
      if (candidateScripts.length > 0) {
        const jsSettled = await Promise.allSettled(
          candidateScripts.map((url) =>
            requestPortal({ url, method: 'GET', timeout: 12000 })
          )
        );
        for (let i = 0; i < candidateScripts.length; i += 1) {
          const sUrl = candidateScripts[i];
          const item = jsSettled[i];
          const res = item && item.status === 'fulfilled' ? item.value : null;
          if (!res || !res.ok || !res.responseText || res.responseText.length > 2 * 1024 * 1024) {
            continue;
          }
          let sOrigin = '';
          let sPath = sUrl;
          try {
            const parsed = new URL(sUrl);
            sOrigin = parsed.origin;
            sPath = parsed.pathname;
          } catch {
            // keep string
          }
          scriptBundleHints.push({
            origin: sOrigin,
            pathname: sPath,
            apiHints: extractApiHintsFromJs(res.responseText, contractId),
          });
        }
      }

      state.deepScan = {
        scannedAt: new Date().toISOString(),
        hasContractContext: Boolean(objID),
        pages,
        scriptBundleHints,
      };

      const okPages = pages.filter((p) => p.status >= 200 && p.status < 400 && !p.iamExpired).length;
      const uniqueHints = new Set();
      for (const p of pages) {
        for (const h of p.apiHints || []) uniqueHints.add(h);
      }
      for (const sb of scriptBundleHints) {
        for (const h of sb.apiHints || []) uniqueHints.add(h);
      }
      state.copyNotice = `Đã quét xong ${okPages}/${targets.length} màn hình phụ (tìm thấy ${uniqueHints.size} gợi ý API). Hãy bấm "Sao chép báo cáo gửi AI" bên dưới!`;
    } catch (err) {
      state.copyNotice = `Có lỗi khi quét nhanh API phụ: ${
        err && err.message ? err.message : 'Không rõ nguyên nhân'
      }`;
    } finally {
      state.isDeepScanning = false;
      renderScanner();
    }
  }

  async function handleOpsSignatureScan() {
    if (state.isDeepScanning) return;
    if (!isUserscriptEnv()) {
      state.copyNotice =
        'Tính năng Quét tham số chỉ chạy khi đang mở trang FPT qua Tampermonkey.';
      renderScanner();
      return;
    }

    state.isDeepScanning = true;
    state.copyNotice =
      'Đang đọc mã Kill Session (IP), Reset MAC & chunk Thông số kết nối (chỉ đọc, không tác động dữ liệu)…';
    renderScanner();

    try {
      const contractId = normalizeContractId(state.contractInput);
      let cached = contractId ? getCachedInsideContract(contractId) : null;
      if (contractId && (!cached || !cached.objID)) {
        const info = await fetchInsideModemInfo(contractId);
        if (info && info.status === 'ok') {
          cached = getCachedInsideContract(contractId);
        }
      }
      const objID = cached && cached.objID ? String(cached.objID) : '';
      const accountQuery = (cached && cached.accountName) || contractId || '';

      const targets = [
        {
          key: 'kill_session',
          url: 'http://mvc.inside.fpt.net/KillSession/KillSession/',
          scriptOpts: { maxPerScript: 24000, maxTotal: 32000 },
        },
        {
          key: 'reset_mac_modem',
          url: 'http://mvc.inside.fpt.net/DSLLLine/ResetMAC/',
          scriptOpts: { maxPerScript: 24000, maxTotal: 32000 },
        },
        {
          key: 'replace_mac_box',
          url: 'http://mvc.inside.fpt.net/Contract/IPTVReplaceMAC/ReplaceMAC',
          scriptOpts: { maxPerScript: 28000, maxTotal: 36000 },
        },
        {
          key: 'radius_params',
          url: `http://radius-portal.fpt.net/public/partial/connection-parameters?ObjID=${encodeURIComponent(
            objID
          )}`,
          isRadius: true,
        },
        {
          key: 'radius_online',
          url: `http://radius-portal.fpt.net/public/partial/online-session?query=${encodeURIComponent(
            accountQuery
          )}`,
          isRadius: true,
        },
      ];

      const settled = await Promise.allSettled(
        targets.map((t) =>
          requestPortal({
            url: t.url,
            method: 'GET',
            headers: { Accept: 'text/html, */*' },
            timeout: 12000,
          })
        )
      );

      const pages = [];
      const nextChunkUrls = [];
      const seenChunks = new Set();

      for (let i = 0; i < targets.length; i += 1) {
        const t = targets[i];
        const item = settled[i];
        const res = item && item.status === 'fulfilled' ? item.value : null;
        let pathname = '';
        try {
          pathname = new URL(t.url).pathname;
        } catch {
          pathname = '';
        }

        if (!res || !res.ok || !res.responseText) {
          pages.push({
            key: t.key,
            pathname,
            status: (res && res.status) || 0,
            error: (res && res.error) || 'REQUEST_FAILED',
          });
          continue;
        }

        const iam = detectIamRedirect({
          status: res.status,
          finalUrl: res.finalUrl,
          responseText: res.responseText,
          requestedUrl: t.url,
        });
        const hints = extractApiHintsFromHtml(res.responseText, t.url, contractId);

        if (t.isRadius) {
          const chunkUrls = extractNextAppChunkUrls(res.responseText, t.url);
          for (const cu of chunkUrls) {
            if (!seenChunks.has(cu)) {
              seenChunks.add(cu);
              nextChunkUrls.push(cu);
            }
          }
          pages.push({
            key: t.key,
            pathname,
            status: res.status,
            iamExpired: iam.expired,
            scriptUrls: hints.scriptUrls,
            nextChunkUrls: chunkUrls,
            apiHints: hints.apiHints,
          });
        } else {
          const sigs = extractAjaxSignaturesFromHtml(res.responseText, t.url, contractId);
          const controlsMeta = extractFormControlsMeta(res.responseText, contractId);
          const inlineScripts = extractInlineScriptsSanitized(
            res.responseText,
            contractId,
            t.scriptOpts
          );
          pages.push({
            key: t.key,
            pathname,
            status: res.status,
            iamExpired: iam.expired,
            ajaxCalls: sigs.ajaxCalls,
            controlsMeta,
            forms: hints.forms,
            fields: hints.fields,
            buttons: hints.buttons,
            scriptUrls: hints.scriptUrls,
            apiHints: hints.apiHints,
            inlineScripts,
          });
        }
      }

      const candidateChunks = nextChunkUrls.slice(0, 4);
      const radiusChunkSnippets = [];
      if (candidateChunks.length > 0) {
        const chunkSettled = await Promise.allSettled(
          candidateChunks.map((url) =>
            requestPortal({ url, method: 'GET', timeout: 12000 })
          )
        );
        for (let i = 0; i < candidateChunks.length; i += 1) {
          const cUrl = candidateChunks[i];
          const item = chunkSettled[i];
          const res = item && item.status === 'fulfilled' ? item.value : null;
          if (
            !res ||
            !res.ok ||
            !res.responseText ||
            res.responseText.length > 1.5 * 1024 * 1024
          ) {
            continue;
          }
          let cOrigin = '';
          let cPath = cUrl;
          try {
            const parsed = new URL(cUrl);
            cOrigin = parsed.origin;
            cPath = parsed.pathname;
          } catch {
            // keep string
          }
          radiusChunkSnippets.push({
            origin: cOrigin,
            pathname: cPath,
            apiHints: extractApiHintsFromJs(res.responseText, contractId),
            codeContexts: extractCodeContextsFromJs(res.responseText, undefined, contractId),
          });
        }
      }

      state.deepScan = {
        scanKind: 'ops_kill_radius_v3',
        scannedAt: new Date().toISOString(),
        hasContractContext: Boolean(objID),
        pages,
        radiusChunkSnippets,
      };

      state.copyNotice =
        'Đã quét xong mã Kill Session (IP) & Thông số kết nối! Hãy bấm "Tải file JSON" lưu vào thư mục Remote inside/scans rồi nhắn mình "đã lưu file" nhé.';
    } catch (err) {
      state.copyNotice = `Có lỗi khi quét tham số: ${
        err && err.message ? err.message : 'Không rõ nguyên nhân'
      }`;
    } finally {
      state.isDeepScanning = false;
      renderScanner();
    }
  }

  async function handlePortDeepScan() {
    if (state.isDeepScanning) return;
    if (!isUserscriptEnv()) {
      state.copyNotice =
        'Tính năng Quét cổng Port chỉ chạy khi đang mở trang FPT qua Tampermonkey.';
      renderScanner();
      return;
    }

    state.isDeepScanning = true;
    state.copyNotice =
      'Đang quét tự động cấu trúc port.fpt.net & mvcport.fpt.net (chỉ đọc, không cần F5 trang Port)…';
    renderScanner();

    try {
      const contractId = normalizeContractId(state.contractInput);
      const isPortHost = (origin) => /^https?:\/\/(?:mvc)?port\.fpt\.net$/i.test(String(origin || '').trim());
      const PORT_JS_KEYWORD_RE =
        /(?:port|ftth|cap|thuhoi|release|assign|swap|contract|hopdong|olt|pon|splitter|mvcport|ajax|fetch|post|get|search|detail|status|history|save|update|delete|url\s*:)/i;
      const PORT_LINK_PRIORITY_RE =
        /(?:ftth|port|cap|cấp|thu\s*h[oồ]i|release|assign|swap|doi|đổi|xem|tra|tim|search|contract|hop\s*dong|hd|olt|pon|splitter|mvcport|status|detail|index|list|menu|left|main)/i;
      const STATIC_ASSET_RE =
        /\.(?:css|png|jpe?g|gif|svg|ico|woff2?|ttf|eot|pdf|xlsx?|docx?|zip|rar|mp4|webm)$/i;

      const PORT_SKIP_SCRIPT_RE =
        /\/(?:js\/(?:xlsx|console|JScript)\.js|Scripts\/Services\/(?:Ring\/ring|Tacit\/tacit)\.js)$/i;

      function readMvcPortTokenFromCookie(doc, win) {
        try {
          const host =
            win && win.location && win.location.hostname
              ? String(win.location.hostname).toLowerCase()
              : '';
          if (host !== 'fpt.net' && !host.endsWith('.fpt.net')) {
            return '';
          }
          const rawCookies = doc && typeof doc.cookie === 'string' ? doc.cookie : '';
          return parseMvcPortTokenFromCookieString(rawCookies);
        } catch {
          return '';
        }
      }

      function withPortToken(rawUrl, token) {
        if (!token) return rawUrl;
        try {
          const u = new URL(rawUrl);
          if (!/mvcport\.fpt\.net$/i.test(u.hostname) || u.searchParams.has('Token')) {
            return rawUrl;
          }
          u.searchParams.set('Token', token);
          return u.toString();
        } catch {
          return rawUrl;
        }
      }

      const mvcToken = readMvcPortTokenFromCookie(pageDocument, pageWindow);

      function parseOriginPath(rawUrl) {
        try {
          const u = new URL(rawUrl);
          return {
            origin: u.origin && u.origin !== 'null' ? u.origin : '',
            pathname: u.pathname || '/',
          };
        } catch {
          return { origin: '', pathname: '' };
        }
      }

      const fetchedPageKeys = new Set();

      function buildAnalyzedPageSummary(key, reqParts, finalParts, status, iamExpired, htmlText) {
        const safeBaseUrl =
          finalParts.origin && finalParts.pathname
            ? `${finalParts.origin}${finalParts.pathname}`
            : 'http://mvcport.fpt.net/';
        const hints = extractApiHintsFromHtml(htmlText, safeBaseUrl, contractId);
        const navMeta = extractFramesAndLinksFromHtml(htmlText, safeBaseUrl, contractId);
        const sigs = extractAjaxSignaturesFromHtml(htmlText, safeBaseUrl, contractId);
        const controlsMeta = extractFormControlsMeta(htmlText, contractId);
        const inlineScripts = extractInlineScriptsSanitized(htmlText, contractId, {
          maxPerScript: 28000,
          maxTotal: 44000,
        }).slice(0, 12);
        const nextChunkUrls = extractNextAppChunkUrls(htmlText, safeBaseUrl);

        return {
          summary: {
            key,
            requestedOrigin: reqParts.origin,
            requestedPath: reqParts.pathname,
            finalOrigin: finalParts.origin,
            finalPath: finalParts.pathname,
            title: navMeta.title,
            status,
            iamExpired,
            frames: navMeta.frames,
            links: navMeta.links,
            ajaxCalls: sigs.ajaxCalls,
            controlsMeta,
            forms: hints.forms,
            fields: hints.fields,
            buttons: hints.buttons,
            scriptUrls: hints.scriptUrls,
            nextChunkUrls,
            apiHints: hints.apiHints,
            inlineScripts,
          },
          scriptUrls: hints.scriptUrls,
          nextChunkUrls,
          frames: navMeta.frames,
          links: navMeta.links,
        };
      }

      async function fetchAndAnalyzePortPage(key, rawUrl) {
        const reqParts = parseOriginPath(rawUrl);
        if (reqParts.origin && reqParts.pathname) {
          fetchedPageKeys.add(`${reqParts.origin.toLowerCase()}${reqParts.pathname.toLowerCase()}`);
        }

        const res = await requestPortal({
          url: rawUrl,
          method: 'GET',
          headers: { Accept: 'text/html, */*' },
          timeout: 15000,
        });

        const finalParts = parseOriginPath((res && res.finalUrl) || rawUrl);
        if (finalParts.origin && finalParts.pathname) {
          fetchedPageKeys.add(
            `${finalParts.origin.toLowerCase()}${finalParts.pathname.toLowerCase()}`
          );
        }

        const iam = detectIamRedirect({
          status: (res && res.status) || 0,
          finalUrl: (res && res.finalUrl) || rawUrl,
          responseText: (res && res.responseText) || '',
          requestedUrl: rawUrl,
        });

        if (!res || !res.ok || !res.responseText) {
          return {
            summary: {
              key,
              requestedOrigin: reqParts.origin,
              requestedPath: reqParts.pathname,
              finalOrigin: finalParts.origin,
              finalPath: finalParts.pathname,
              status: (res && res.status) || 0,
              iamExpired: iam.expired,
              error:
                (res && res.error) || (res && res.status ? `HTTP_${res.status}` : 'REQUEST_FAILED'),
            },
            scriptUrls: [],
            nextChunkUrls: [],
            frames: [],
            links: [],
          };
        }

        return buildAnalyzedPageSummary(
          key,
          reqParts,
          finalParts,
          res.status,
          iam.expired,
          res.responseText
        );
      }

      const pages = [];
      const discoveredFrames = [];
      const discoveredLinks = [];

      if (
        pageDocument &&
        pageDocument.documentElement &&
        pageWindow &&
        pageWindow.location &&
        isPortHost(pageWindow.location.origin)
      ) {
        const liveParts = parseOriginPath(pageWindow.location.href || '');
        if (liveParts.origin && liveParts.pathname) {
          fetchedPageKeys.add(`${liveParts.origin.toLowerCase()}${liveParts.pathname.toLowerCase()}`);
          const liveHtml = pageDocument.documentElement.outerHTML || '';
          const liveItem = buildAnalyzedPageSummary(
            'current_live_page',
            liveParts,
            liveParts,
            200,
            false,
            liveHtml
          );
          pages.push(liveItem.summary);
          discoveredFrames.push(...liveItem.frames);
          discoveredLinks.push(...liveItem.links);
        }
      }

      const phase1Targets = [
        {
          key: 'ftth_contract_index',
          url: withPortToken('http://mvcport.fpt.net/ftth_newport/contract/index', mvcToken),
        },
        {
          key: 'ftth_contract_insert',
          url: withPortToken('http://mvcport.fpt.net/FTTH_NewPort/Contract/Insert', mvcToken),
        },
      ].filter((t) => {
        const p = parseOriginPath(t.url);
        return !fetchedPageKeys.has(`${p.origin.toLowerCase()}${p.pathname.toLowerCase()}`);
      });

      const phase1Results = await Promise.all(
        phase1Targets.map((t) => fetchAndAnalyzePortPage(t.key, t.url))
      );

      for (const item of phase1Results) {
        pages.push(item.summary);
        discoveredFrames.push(...item.frames);
        discoveredLinks.push(...item.links);
      }

      const frameTargets = [];
      for (const f of discoveredFrames) {
        if (!isPortHost(f.origin) || !f.pathname) continue;
        const key = `${f.origin.toLowerCase()}${f.pathname.toLowerCase()}`;
        if (fetchedPageKeys.has(key) || frameTargets.some((t) => t.canonKey === key)) {
          continue;
        }
        frameTargets.push({
          canonKey: key,
          url: withPortToken(`${f.origin}${f.pathname}`, mvcToken),
        });
        if (frameTargets.length >= 6) break;
      }

      if (frameTargets.length > 0) {
        const frameResults = await Promise.all(
          frameTargets.map((ft, idx) => fetchAndAnalyzePortPage(`frame_${idx}`, ft.url))
        );
        for (const item of frameResults) {
          pages.push(item.summary);
          discoveredLinks.push(...item.links);
        }
      }

      const priorityLinks = [];
      const normalLinks = [];
      const seenCandidateLinks = new Set();
      for (const link of discoveredLinks) {
        if (!link || !isPortHost(link.origin) || !link.pathname) continue;
        if (STATIC_ASSET_RE.test(link.pathname)) continue;
        const canonKey = `${link.origin.toLowerCase()}${link.pathname.toLowerCase()}`;
        if (fetchedPageKeys.has(canonKey) || seenCandidateLinks.has(canonKey)) continue;
        seenCandidateLinks.add(canonKey);
        const url = withPortToken(`${link.origin}${link.pathname}`, mvcToken);
        const entry = { url, canonKey };
        if (PORT_LINK_PRIORITY_RE.test(`${link.text || ''} ${link.pathname}`)) {
          priorityLinks.push(entry);
        } else {
          normalLinks.push(entry);
        }
      }

      const pageTargets = [...priorityLinks, ...normalLinks].slice(0, 8);
      for (let i = 0; i < pageTargets.length; i += 4) {
        const chunk = pageTargets.slice(i, i + 4);
        const chunkResults = await Promise.all(
          chunk.map((pt, offset) => fetchAndAnalyzePortPage(`page_${i + offset}`, pt.url))
        );
        for (const item of chunkResults) {
          pages.push(item.summary);
        }
      }

      const scriptCandidates = [];
      const seenScripts = new Set();
      for (const page of pages) {
        const urls = [...(page.scriptUrls || []), ...(page.nextChunkUrls || [])];
        for (const sUrl of urls) {
          const sp = parseOriginPath(sUrl);
          if (!isPortHost(sp.origin) || !sp.pathname) continue;
          if (PORT_SKIP_SCRIPT_RE.test(sp.pathname)) continue;
          const sKey = `${sp.origin.toLowerCase()}${sp.pathname.toLowerCase()}`;
          if (seenScripts.has(sKey)) continue;
          seenScripts.add(sKey);
          scriptCandidates.push(`${sp.origin}${sp.pathname}`);
          if (scriptCandidates.length >= 10) break;
        }
        if (scriptCandidates.length >= 10) break;
      }

      const jsSnippets = [];
      if (scriptCandidates.length > 0) {
        const scriptResults = await Promise.all(
          scriptCandidates.map((sUrl) =>
            requestPortal({
              url: sUrl,
              method: 'GET',
              headers: { Accept: 'application/javascript, text/javascript, */*' },
              timeout: 12000,
            })
          )
        );
        for (let i = 0; i < scriptCandidates.length; i += 1) {
          const sUrl = scriptCandidates[i];
          const res = scriptResults[i];
          if (!res || !res.ok || !res.responseText) continue;
          const sp = parseOriginPath(sUrl);
          jsSnippets.push({
            origin: sp.origin,
            pathname: sp.pathname,
            apiHints: extractApiHintsFromJs(res.responseText, contractId),
            codeContexts: extractCodeContextsFromJs(
              res.responseText,
              PORT_JS_KEYWORD_RE,
              contractId
            ),
          });
        }
      }

      state.deepScan = {
        scanKind: 'port_ftth_new_v2',
        scannedAt: new Date().toISOString(),
        hasContractContext: Boolean(contractId),
        pages,
        jsSnippets,
      };

      const allBlockedOrIam =
        pages.length > 0 && pages.every((p) => p.iamExpired || !p.status || p.status >= 400);
      if (allBlockedOrIam) {
        state.copyNotice =
          'Chưa đọc được dữ liệu cổng Port (chưa đăng nhập hoặc mất kết nối VPN). Hãy đăng nhập port.fpt.net ở 1 tab riêng (đừng F5), rồi quay lại đây bấm quét lại nhé.';
      } else {
        state.copyNotice = `Đã quét xong cấu trúc cổng Port (${pages.length} trang, ${jsSnippets.length} file JS)! Hãy bấm "Tải file JSON" lưu vào thư mục Remote inside/scans rồi nhắn mình nhé.`;
      }
    } catch (err) {
      state.copyNotice = `Có lỗi khi quét cổng Port: ${
        err && err.message ? err.message : 'Không rõ nguyên nhân'
      }`;
    } finally {
      state.isDeepScanning = false;
      renderScanner();
    }
  }

  async function handleCopyScanReport() {
    const report = buildScanReport({
      domSnapshot: state.domSnapshot,
      networkEntries: state.recordedEntries,
      deepScan: state.deepScan,
      portalId: state.activePortalId,
    });
    const ok = await copyTextSafe(report);
    state.copyNotice = ok
      ? 'Đã sao chép báo cáo sạch vào bộ nhớ tạm! Bạn chỉ cần dán vào khung chat.'
      : 'Không sao chép tự động được — bạn bấm nút "Tải file JSON" bên cạnh nhé.';
    renderScanner();
  }

  function handleDownloadScanReport() {
    const report = buildScanReport({
      domSnapshot: state.domSnapshot,
      networkEntries: state.recordedEntries,
      deepScan: state.deepScan,
      portalId: state.activePortalId,
    });
    downloadJsonFile(`remote-inside-scan-${state.activePortalId}.json`, report);
    state.copyNotice = `Đã tải file remote-inside-scan-${state.activePortalId}.json.`;
    renderScanner();
  }

  function openConsole({ portalId = '', contractId = '' } = {}) {
    const cleanPortal = String(portalId || '').trim().toLowerCase();
    if (cleanPortal && PORTALS[cleanPortal] && !isPortalLocked(cleanPortal)) {
      state.activePortalId = cleanPortal;
      setState(STORAGE_KEYS.ACTIVE_PORTAL, cleanPortal);
    }
    const cleanContract = normalizeContractId(String(contractId || ''));
    if (cleanContract) {
      state.contractInput = cleanContract;
      setState(STORAGE_KEYS.LAST_CONTRACT, cleanContract);
    }
    if (state.recallReturnPending) {
      state.recallReturnPending = false;
      state.recallReturnLabel = '';
      state.isOpen = true;
      render();
      refreshSessionStatus();
      if (state.confirmAction && state.confirmAction.id === 'manage_recall') {
        loadRecallModal(state.contractInput);
      }
      return;
    }
    if (
      !standalone &&
      isUserscriptEnv() &&
      pageWindow &&
      pageDocument &&
      isRecallTicketLocation(pageWindow.location) &&
      !state.contractInput
    ) {
      const liveSnap = parseRecallTicketFromDocument(pageDocument, pageWindow.location);
      if (liveSnap && liveSnap.contract) {
        state.contractInput = liveSnap.contract;
        setState(STORAGE_KEYS.LAST_CONTRACT, liveSnap.contract);
      }
    }
    state.isOpen = true;
    render();
    refreshSessionStatus();
  }

  function closeConsole() {
    state.isOpen = false;
    resetConfirmState();
    state.scannerOpen = false;
    state.appMenuOpen = false;
    render();
  }

  function renderTopBar() {
    const isAndroid = isAndroidAppEnv();
    const isIosSafari = !isAndroid && isIosSafariBrowser();
    const pillState = state.iamSyncing ? 'checking' : state.sessionStatus.state;
    const pillLabel = state.iamSyncing
      ? state.iamSyncText || 'Đang đồng bộ IAM…'
      : state.sessionStatus.label;
    const pill = el(
      'button',
      {
        type: 'button',
        className: 'ri-status-pill',
        'data-state': pillState,
        title: state.sessionStatus.detail || 'Bấm để kiểm tra lại phiên IAM',
        onClick: () => {
          if (state.iamSyncing) {
            return;
          }
          if (state.sessionStatus.state === 'iam_expired') {
            const targetUrl = state.sessionStatus.loginUrl || getUnifiedIamLoginUrl();
            if (isAndroid) {
              const targetPortalId = detectPortalIdFromUrl(targetUrl, state.activePortalId);
              openPortalCleanLogin(targetPortalId, {
                fallbackUrl: targetUrl,
                title: 'Làm sạch phiên & Đăng nhập IAM',
                clearIamIdentity: false,
              });
            } else {
              openExternalOrPortalUrl(targetUrl, {
                mode: 'login',
                title: 'Đăng nhập IAM',
                pageWindow,
              });
            }
            return;
          }
          refreshSessionStatus();
        },
      },
      [
        el('span', { className: 'ri-status-dot' }),
        el('span', { text: pillLabel }),
      ]
    );

    const wideBtn = el('button', {
      type: 'button',
      className: 'ri-icon-btn ri-wide-btn',
      text: state.isWide ? 'Thu hẹp' : 'Mở rộng',
      onClick: () => {
        state.isWide = !state.isWide;
        const shellEl = mainLayer.querySelector('.ri-shell');
        if (shellEl) {
          shellEl.classList.toggle('is-wide', state.isWide);
        }
        wideBtn.textContent = state.isWide ? 'Thu hẹp' : 'Mở rộng';
      },
    });

    const scanBtn = isAndroid
      ? el('button', {
          type: 'button',
          className: 'ri-icon-btn',
          text: 'Tiện ích',
          onClick: () => {
            state.scannerOpen = false;
            state.appMenuOpen = true;
            renderScanner();
          },
        })
      : isIosSafari
      ? el('button', {
          type: 'button',
          className: 'ri-icon-btn',
          text: 'Cổng nhanh',
          onClick: () => {
            state.scannerOpen = false;
            state.appMenuOpen = true;
            renderScanner();
          },
        })
      : el('button', {
          type: 'button',
          className: 'ri-icon-btn',
          text: 'Quét cấu trúc',
          onClick: () => {
            state.appMenuOpen = false;
            state.scannerOpen = true;
            renderScanner();
          },
        });

    const appVersion =
      typeof __REMOTE_INSIDE_VERSION__ !== 'undefined' ? __REMOTE_INSIDE_VERSION__ : '0.18.5';
    const updateBtn = isAndroid
      ? el('button', {
          type: 'button',
          className: 'ri-icon-btn ri-update-btn',
          text: 'Cập nhật',
          'aria-label': 'Kiểm tra và tải bản cập nhật ứng dụng',
          onClick: () => triggerNativeAppUpdate(),
        })
      : null;

    const rightControls = [pill, wideBtn, updateBtn, scanBtn].filter(Boolean);
    if (!standalone) {
      rightControls.push(
        el('button', {
          type: 'button',
          className: 'ri-icon-btn',
          text: 'Thu gọn',
          onClick: closeConsole,
        })
      );
    }

    return el('header', { className: 'ri-topbar' }, [
      el('div', { className: 'ri-brand' }, [
        el('span', { className: 'ri-brand-mark' }),
        el('h1', { className: 'ri-brand-title', text: 'Remote Inside' }),
        el('span', { className: 'ri-brand-ver', text: `v${appVersion}` }),
      ]),
      el('div', { className: 'ri-topbar-actions' }, rightControls),
    ]);
  }

  function renderContractDock() {
    const dockBusy = Boolean(state.isRunning || isAnyTicketWriteBusy());
    const input = el('input', {
      type: 'text',
      className: 'ri-contract-input',
      id: 'ri-contract-field',
      placeholder: 'Ví dụ: SGN123456',
      autocomplete: 'off',
      spellcheck: 'false',
      disabled: dockBusy,
      value: state.contractInput,
    });
    input.value = state.contractInput;
    input.addEventListener('input', (e) => {
      if (state.isRunning || isAnyTicketWriteBusy()) {
        e.target.value = state.contractInput;
        return;
      }
      state.contractInput = e.target.value;
      const nextNormContract = normalizeContractId(e.target.value);
      let shouldRedrawConfirm = false;
      if (
        state.maintUrgentReplyPreview &&
        normalizeContractId(state.maintUrgentReplyPreview.contract || '') !== nextNormContract
      ) {
        state.maintUrgentReplyPreview = null;
        state.maintUrgentPreviewError = '';
        shouldRedrawConfirm = true;
      }
      if (
        state.maintDemarcationPreview &&
        normalizeContractId(state.maintDemarcationPreview.contract || '') !== nextNormContract
      ) {
        state.maintDemarcationPreview = null;
        state.maintDemarcationPreviewError = '';
        shouldRedrawConfirm = true;
      }
      if (
        state.maintAppointmentPreview &&
        normalizeContractId(state.maintAppointmentPreview.contract || '') !== nextNormContract
      ) {
        state.maintAppointmentPreview = null;
        state.maintAppointmentPreviewError = '';
        shouldRedrawConfirm = true;
      }
      if (
        state.maintPriorityPreview &&
        normalizeContractId(state.maintPriorityPreview.contract || '') !== nextNormContract
      ) {
        state.maintPriorityPreview = null;
        state.maintPriorityPreviewError = '';
        shouldRedrawConfirm = true;
      }
      if (shouldRedrawConfirm) {
        renderConfirm();
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (state.isRunning || isAnyTicketWriteBusy()) return;
        const portal = PORTALS[state.activePortalId];
        if (portal && portal.actions.length > 0) {
          triggerAction(portal.actions[0]);
        }
      }
    });

    const pasteBtn = el('button', {
      type: 'button',
      className: 'ri-input-tool is-accent',
      disabled: dockBusy,
      text: 'Dán',
      onClick: handlePasteContract,
    });

    const clearBtn = el('button', {
      type: 'button',
      className: 'ri-input-tool',
      disabled: dockBusy,
      text: 'Xóa',
      onClick: () => {
        if (state.isRunning || isAnyTicketWriteBusy()) return;
        setContractValue('');
        const target = wrapper.querySelector('#ri-contract-field');
        if (target) target.focus();
      },
    });

    const blocks = [
      el('div', { className: 'ri-contract-head' }, [
        el('label', {
          className: 'ri-contract-label',
          for: 'ri-contract-field',
          text: 'Mã hợp đồng',
        }),
        el('span', {
          className: 'ri-contract-hint',
          text: 'Dùng chung 5 cổng',
        }),
      ]),
      el('div', { className: 'ri-contract-row' }, [input, pasteBtn, clearBtn]),
    ];

    if (state.recentContracts.length > 0) {
      const normalizedCurrent = normalizeContractId(state.contractInput);
      const chips = state.recentContracts.map((code) =>
        el('button', {
          type: 'button',
          className: `ri-chip${normalizedCurrent === code ? ' is-active' : ''}`,
          disabled: dockBusy,
          text: code,
          onClick: () => setContractValue(code),
        })
      );

      blocks.push(
        el('div', { className: 'ri-recent-wrap' }, [
          el('div', { className: 'ri-recent-head' }, [
            el('span', { text: 'Mã vừa xử lý gần đây' }),
            el('button', {
              type: 'button',
              className: 'ri-text-btn',
              disabled: dockBusy,
              text: 'Xóa lịch sử',
              onClick: () => {
                if (state.isRunning || isAnyTicketWriteBusy()) return;
                state.recentContracts = clearRecentContracts();
                render();
              },
            }),
          ]),
          el('div', { className: 'ri-recent-chips' }, chips),
        ])
      );
    }

    return el('section', { className: 'ri-card' }, blocks);
  }

  function renderTabs() {
    const tabNodes = [];
    let insertedPlannedSep = false;
    let sawReadyTab = false;
    const writeBusy = isAnyTicketWriteBusy();

    for (const id of PORTAL_ORDER) {
      const p = PORTALS[id];
      if (!p) continue;
      const isPlanned = p.status === 'planned';
      const isLocked = isPortalLocked(p);
      if (!isPlanned) {
        sawReadyTab = true;
      } else if (sawReadyTab && !insertedPlannedSep) {
        insertedPlannedSep = true;
        tabNodes.push(el('span', { className: 'ri-tab-sep', 'aria-hidden': 'true' }));
      }
      const active = !isLocked && state.activePortalId === id;
      const tabClasses = [
        'ri-tab',
        active ? 'is-active' : '',
        isPlanned ? 'is-planned' : '',
        isLocked ? 'is-locked' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const tabAttrs = {
        type: 'button',
        role: 'tab',
        'aria-selected': active ? 'true' : 'false',
        className: tabClasses,
      };
      if (isLocked) {
        tabAttrs.disabled = true;
        tabAttrs['aria-disabled'] = 'true';
        tabAttrs.tabindex = '-1';
        tabAttrs.title = 'Chưa có dữ liệu thao tác — tạm khóa';
      } else {
        if (writeBusy || state.isRunning) {
          tabAttrs.disabled = true;
        }
        tabAttrs.onClick = () => {
          if (state.isRunning || isAnyTicketWriteBusy()) return;
          state.activePortalId = id;
          state.result = null;
          setState(STORAGE_KEYS.ACTIVE_PORTAL, id);
          renderMain();
          refreshSessionStatus();
        };
      }
      tabNodes.push(
        el('button', tabAttrs, [
          el('span', { text: isLocked ? `🔒 ${p.label}` : p.label }),
          el('span', {
            className: 'ri-tab-badge',
            'data-tier': p.status,
            text: p.statusLabel,
          }),
        ])
      );
    }

    return el('nav', { className: 'ri-tabs', role: 'tablist', 'aria-label': 'Chọn công cụ nội bộ' }, tabNodes);
  }

  function renderActionDeck() {
    const portal = PORTALS[state.activePortalId];
    const [primaryAction, ...secondaryActions] = portal.actions;
    const isPlannedPortal = portal.status === 'planned';
    const deckLocked = Boolean(state.isRunning || isAnyTicketWriteBusy());

    const primaryContent =
      state.isRunning && state.runningActionId === primaryAction.id
        ? [el('span', { className: 'ri-spinner' }), el('span', { text: 'Đang xử lý…' })]
        : [el('span', { text: primaryAction.label })];

    const primaryBtn = el(
      'button',
      {
        type: 'button',
        className: 'ri-primary-btn',
        disabled: deckLocked,
        onClick: () => triggerAction(primaryAction),
      },
      primaryContent
    );

    const opsButtons = secondaryActions.map((act) => {
      const runningThis = state.isRunning && state.runningActionId === act.id;
      const btnKindClass =
        act.kind === 'danger' ? 'is-danger' : act.kind === 'primary' ? 'is-primary' : '';
      return el(
        'button',
        {
          type: 'button',
          className: `ri-action-btn${btnKindClass ? ` ${btnKindClass}` : ''}`,
          disabled: deckLocked,
          onClick: () => triggerAction(act),
        },
        runningThis
          ? [el('span', { className: 'ri-spinner' }), el('span', { text: 'Đang chạy…' })]
          : [el('span', { text: act.label })]
      );
    });

    const opsLabelText = isPlannedPortal
      ? 'Tính năng dự kiến (đang chờ quét ghép)'
      : secondaryActions.some((a) => a.kind === 'danger')
      ? 'Lệnh xử lý nhanh (có xác nhận trước khi chạy)'
      : 'Chức năng mở rộng';

    return el('section', { className: 'ri-card' }, [
      el('div', { className: 'ri-portal-head' }, [
        el('div', {}, [
          el('h2', { className: 'ri-portal-name', text: portal.label }),
          el('p', { className: 'ri-portal-desc', text: portal.description }),
        ]),
        el('span', { className: 'ri-portal-host', text: portal.fullName }),
      ]),
      isPlannedPortal
        ? el('div', {
            className: 'ri-planned-note',
            text: 'Cổng này đang chờ quét ghép API (hiện chạy mô phỏng thử). Các cổng đã chạy thật nằm ở đầu thanh tab: Inside, Port, Vật tư.',
          })
        : null,
      primaryBtn,
      el('div', { className: 'ri-ops-pad' }, [
        el('div', { className: 'ri-ops-label', text: opsLabelText }),
        el('div', { className: 'ri-action-grid' }, opsButtons),
      ]),
      el('div', { className: 'ri-utility-row' }, [
        el('button', {
          type: 'button',
          className: 'ri-secondary-btn',
          text: `Sao chép Mã HĐ & Mở ${portal.label} gốc`,
          onClick: handleCopyAndOpenPortal,
        }),
      ]),
    ]);
  }

  function renderResultPanel() {
    if (!state.result) return null;
    const res = state.result;
    const tone =
      res.status === 'ok'
        ? 'ok'
        : res.status === 'needs_scan' ||
          res.status === 'iam_expired' ||
          res.status === 'warn' ||
          res.status === 'unknown'
        ? 'warn'
        : 'error';

    const fallbackTitle =
      res.status === 'unknown'
        ? 'Chưa xác nhận kết quả'
        : res.status === 'contract_mismatch'
        ? 'Đã chặn do lệch Mã hợp đồng'
        : tone === 'ok'
        ? 'Kết quả xử lý'
        : 'Thông báo';

    const children = [
      el('h3', {
        className: 'ri-result-title',
        text: res.title || fallbackTitle,
      }),
      el('p', { className: 'ri-result-msg', text: res.message || '' }),
    ];

    if (res.hint) {
      children.push(el('p', { className: 'ri-result-hint', text: res.hint }));
    }

    if (Array.isArray(res.summaryFields) && res.summaryFields.length > 0) {
      const items = res.summaryFields.map((item) =>
        el('li', { className: 'ri-kv-item' }, [
          el('span', { className: 'ri-kv-key', text: item.label }),
          el('span', { className: 'ri-kv-val', text: item.value }),
        ])
      );
      children.push(el('ul', { className: 'ri-kv-list' }, items));
    }

    if (Array.isArray(res.extraSections) && res.extraSections.length > 0) {
      for (const sec of res.extraSections) {
        if (!sec || !Array.isArray(sec.fields) || sec.fields.length === 0) continue;
        children.push(
          el('h4', { className: 'ri-sub-section-title', text: sec.title || '' }),
          el(
            'ul',
            { className: 'ri-kv-list' },
            sec.fields.map((item) =>
              el('li', { className: 'ri-kv-item' }, [
                el('span', { className: 'ri-kv-key', text: item.label }),
                el('span', { className: 'ri-kv-val', text: item.value }),
              ])
            )
          )
        );
      }
    }

    const extraBtns = [];
    if (res.status === 'ok' && Array.isArray(res.summaryFields) && res.summaryFields.length > 0) {
      const copySummaryBtn = el('button', {
        type: 'button',
        className: 'ri-secondary-btn',
        text: 'Sao chép tóm tắt',
        onClick: async () => {
          const lines = [res.title || 'Kết quả tra cứu'];
          for (const f of res.summaryFields) {
            lines.push(`${f.label}: ${f.value}`);
          }
          if (Array.isArray(res.extraSections)) {
            for (const sec of res.extraSections) {
              if (!sec || !Array.isArray(sec.fields) || sec.fields.length === 0) continue;
              lines.push('', `[${sec.title}]`);
              for (const f of sec.fields) {
                lines.push(`${f.label}: ${f.value}`);
              }
            }
          }
          const ok = await copyTextSafe(lines.join('\n'));
          if (ok) {
            copySummaryBtn.textContent = 'Đã sao chép!';
            setTimeout(() => {
              copySummaryBtn.textContent = 'Sao chép tóm tắt';
            }, 1800);
          }
        },
      });
      extraBtns.push(copySummaryBtn);
    }
    if ((res.status === 'iam_expired' || res.showLoginBtn) && res.loginUrl) {
      const targetPortalId = detectPortalIdFromUrl(res.loginUrl, state.activePortalId);
      const targetPortal = PORTALS[targetPortalId] || PORTALS.inside;
      const supportsIsolatedSwitch =
        canClearPortalHostCookies() && Boolean(targetPortal && targetPortal.iamSso);

      if (state.activePortalId === 'port' && isLoggedInPortHost()) {
        extraBtns.push(
          el('button', {
            type: 'button',
            className: 'ri-primary-btn',
            text: 'Kích hoạt FTTH NEW ngay',
            onClick: () => {
              const ok = triggerPortFtthMenuAction(pageWindow);
              if (!ok && state.result) {
                state.result = {
                  ...state.result,
                  message:
                    'Chưa gọi được menu tự động. Bạn bấm ở menu bên trái: FTTH NEW → Hợp đồng → Tìm kiếm 1 lần rồi bấm Xem Port hiện tại lại nhé.',
                };
                renderMain();
              }
            },
          }),
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: canClearPortalHostCookies() ? 'Làm sạch phiên Port & Mở lại' : 'Mở lại port.fpt.net',
            onClick: () => {
              openPortCleanLogin(res.loginUrl, 'Đăng nhập Port (ẩn danh)');
            },
          })
        );
      } else {
        extraBtns.push(
          el('button', {
            type: 'button',
            className: 'ri-primary-btn',
            text: canClearPortalHostCookies()
              ? `Làm sạch phiên ${targetPortal.label} & Đăng nhập`
              : 'Đăng nhập IAM ngay',
            onClick: () => {
              openPortalCleanLogin(targetPortalId, {
                fallbackUrl: res.loginUrl,
                title: canClearPortalHostCookies()
                  ? `Đăng nhập ${targetPortal.label} (làm sạch phiên)`
                  : 'Đăng nhập IAM',
                clearIamIdentity: false,
              });
            },
          })
        );
      }

      if (supportsIsolatedSwitch) {
        extraBtns.push(
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Đổi TK IAM riêng',
            onClick: () => {
              openPortalCleanLogin(targetPortalId, {
                fallbackUrl: res.loginUrl,
                title: `Đổi tài khoản IAM — ${targetPortal.label}`,
                clearIamIdentity: true,
              });
            },
          })
        );
      }
    }
    if (res.status === 'needs_scan') {
      if (!isAndroidAppEnv()) {
        extraBtns.push(
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Mở Quét cấu trúc',
            onClick: () => {
              state.scannerOpen = true;
              renderScanner();
            },
          })
        );
      }
      extraBtns.push(
        el('button', {
          type: 'button',
          className: 'ri-secondary-btn',
          text: 'Mở trang gốc',
          onClick: handleCopyAndOpenPortal,
        })
      );
    }
    if (state.activePortalId === 'radius' && res.status === 'ok' && res.radiusRecord) {
      extraBtns.push(
        el('button', {
          type: 'button',
          className: 'ri-primary-btn',
          text: 'Chỉnh IPNAT / IPv6',
          onClick: () => {
            const editAction = PORTALS.radius.actions.find((a) => a.id === 'edit_radius');
            if (!editAction) return;
            resetConfirmState();
            state.confirmAction = editAction;
            loadRadiusModal(
              state.contractInput || res.radiusRecord.contract,
              editAction.id,
              res.radiusRecord
            );
          },
        })
      );
    }
    if (res.sourceUrl) {
      extraBtns.push(
        el('button', {
          type: 'button',
          className: 'ri-secondary-btn',
          text: res.sourceLabel || 'Mở trang MonitorOLT gốc',
          onClick: () => {
            openExternalOrPortalUrl(res.sourceUrl, {
              mode: 'portal',
              title: res.sourceLabel || 'MonitorOLT',
              pageWindow,
            });
          },
        })
      );
    }

    if (extraBtns.length > 0) {
      children.push(el('div', { className: 'ri-result-actions' }, extraBtns));
    }

    if (Array.isArray(res.embeddedViews) && res.embeddedViews.length > 0) {
      const cardSyncers = [];
      const embedCards = res.embeddedViews.map((v) => {
        const bodyHost = el('div', { className: 'ri-embed-body-host' });
        let reloadBtn = null;
        if (v.url) {
          reloadBtn = el('button', {
            type: 'button',
            className: 'ri-embed-open-link',
            text: 'Tải lại',
          });
        }

        const toggleBtn = el('button', {
          type: 'button',
          className: 'ri-embed-toggle',
          text: 'Mở xem',
        });

        const headButtons = [];
        if (reloadBtn) headButtons.push(reloadBtn);
        if (v.url) {
          headButtons.push(
            el('button', {
              type: 'button',
              className: 'ri-embed-open-link',
              text: 'Mở riêng',
              onClick: () => {
                openExternalOrPortalUrl(v.url, {
                  mode: 'portal',
                  title: v.title || 'Xem chi tiết',
                  pageWindow,
                });
              },
            })
          );
        }
        headButtons.push(toggleBtn);

        let mountedFrameSrc = '';

        function syncCard({ forceReload = false } = {}) {
          const isOpen = Boolean(state.openViews[v.id]);
          toggleBtn.className = `ri-embed-toggle${isOpen ? ' is-open' : ''}`;
          toggleBtn.textContent = isOpen ? 'Thu gọn' : 'Mở xem';
          if (reloadBtn) {
            reloadBtn.style.display = isOpen ? '' : 'none';
          }

          if (!isOpen) {
            if (bodyHost.childNodes.length > 0) {
              bodyHost.textContent = '';
            }
            mountedFrameSrc = '';
            return;
          }

          if (!v.url) {
            if (bodyHost.childNodes.length === 0) {
              bodyHost.appendChild(
                el('div', { className: 'ri-embed-body' }, [
                  el('div', {
                    className: 'ri-embed-demo',
                    text: v.demoNote || 'Chưa có đường dẫn ở chế độ xem thử.',
                  }),
                ])
              );
            }
            return;
          }

          const reloadCount = state.viewReloadKeys[v.id] || 0;
          const frameSrc =
            reloadCount > 0
              ? `${v.url}${v.url.includes('?') ? '&' : '?'}_ri=${reloadCount}`
              : v.url;

          if (!forceReload && mountedFrameSrc === frameSrc && bodyHost.childNodes.length > 0) {
            return;
          }

          mountedFrameSrc = frameSrc;
          const iframeEl = el('iframe', {
            className: 'ri-embed-frame',
            src: frameSrc,
            loading: 'lazy',
            title: v.title,
          });
          iframeEl.style.height = `${v.height || 320}px`;
          bodyHost.textContent = '';
          bodyHost.appendChild(el('div', { className: 'ri-embed-body' }, [iframeEl]));
        }

        if (reloadBtn) {
          reloadBtn.addEventListener('click', () => {
            state.viewReloadKeys[v.id] = (state.viewReloadKeys[v.id] || 0) + 1;
            syncCard({ forceReload: true });
          });
        }

        toggleBtn.addEventListener('click', () => {
          state.openViews[v.id] = !Boolean(state.openViews[v.id]);
          syncCard();
        });

        syncCard();
        cardSyncers.push(() => syncCard());

        return el('div', { className: 'ri-embed-card' }, [
          el('div', { className: 'ri-embed-head' }, [
            el('div', { className: 'ri-embed-title-wrap' }, [
              el('span', { className: 'ri-embed-title', text: v.title }),
              v.badge ? el('span', { className: 'ri-embed-badge', text: v.badge }) : null,
            ]),
            el('div', { className: 'ri-embed-actions' }, headButtons),
          ]),
          bodyHost,
        ]);
      });

      children.push(
        el('div', { className: 'ri-embed-group' }, [
          el('div', { className: 'ri-embed-toolbar' }, [
            el('span', {
              className: 'ri-embed-toolbar-title',
              text: `Chi tiết từ hệ thống (${res.embeddedViews.length} mục)`,
            }),
            el('div', { className: 'ri-embed-toolbar-btns' }, [
              el('button', {
                type: 'button',
                className: 'ri-text-btn',
                text: 'Mở tất cả',
                onClick: () => {
                  for (const v of res.embeddedViews) state.openViews[v.id] = true;
                  for (const fn of cardSyncers) fn();
                },
              }),
              el('button', {
                type: 'button',
                className: 'ri-text-btn',
                text: 'Thu gọn tất cả',
                onClick: () => {
                  for (const v of res.embeddedViews) state.openViews[v.id] = false;
                  for (const fn of cardSyncers) fn();
                },
              }),
            ]),
          ]),
          ...embedCards,
        ])
      );
    }

    return el('section', { className: 'ri-result-card', 'data-tone': tone }, children);
  }

  function renderActivityLog() {
    const head = el('div', { className: 'ri-log-head' }, [
      el('h3', { className: 'ri-section-title', text: 'Nhật ký thao tác' }),
      state.logs.length > 0
        ? el('button', {
            type: 'button',
            className: 'ri-text-btn',
            text: 'Xóa nhật ký',
            onClick: () => {
              state.logs = [];
              render();
            },
          })
        : null,
    ]);

    if (state.logs.length === 0) {
      return el('section', { className: 'ri-card' }, [
        head,
        el('p', {
          className: 'ri-log-empty',
          text: 'Chưa có thao tác nào trong phiên này.',
        }),
      ]);
    }

    const items = state.logs.map((entry) => {
      const badgeLabel =
        entry.statusKind === 'ok'
          ? 'Xong'
          : entry.statusKind === 'warn'
          ? 'Chờ quét'
          : 'Lỗi';

      return el('li', { className: 'ri-log-item' }, [
        el('div', { className: 'ri-log-main' }, [
          el('span', { className: 'ri-log-action', text: `${entry.portalLabel}: ${entry.actionLabel}` }),
          el('span', { className: 'ri-log-contract', text: entry.contractId }),
        ]),
        el('div', { className: 'ri-log-meta' }, [
          el('span', {
            className: 'ri-badge',
            'data-status': entry.statusKind,
            text: badgeLabel,
          }),
          el('span', { className: 'ri-log-time', text: entry.time }),
        ]),
      ]);
    });

    return el('section', { className: 'ri-card' }, [
      head,
      el('ul', { className: 'ri-log-list' }, items),
    ]);
  }

  function buildClearOltConnCard(contractId) {
    if (!contractId) {
      return { connCardEl: null, connStateKey: 'no-contract' };
    }
    const connStateKey = JSON.stringify([
      contractId,
      Boolean(state.oltConnOpen),
      Boolean(state.oltContractLoading),
      state.oltContractError || '',
      state.oltContractObjId || '',
    ]);
    const connUrl = state.oltContractObjId
      ? `http://radius-portal.fpt.net/public/partial/connection-parameters?ObjID=${encodeURIComponent(
          state.oltContractObjId
        )}`
      : '';
    const connHeadButtons = [];
    if (isUserscriptEnv() && connUrl) {
      connHeadButtons.push(
        el('button', {
          type: 'button',
          className: 'ri-embed-open-link',
          text: 'Mở riêng',
          onClick: () => {
            openExternalOrPortalUrl(connUrl, {
              mode: 'portal',
              title: 'Thông số kết nối',
              pageWindow,
            });
          },
        })
      );
    }
    if (state.oltContractError) {
      connHeadButtons.push(
        el('button', {
          type: 'button',
          className: 'ri-embed-open-link',
          text: 'Thử lại',
          onClick: () => loadContractOltContextForModal(contractId),
        })
      );
    }
    connHeadButtons.push(
      el('button', {
        type: 'button',
        className: `ri-embed-toggle${state.oltConnOpen ? ' is-open' : ''}`,
        text: state.oltConnOpen ? 'Thu gọn' : 'Mở xem',
        onClick: () => {
          const nextOpen = !state.oltConnOpen;
          state.oltConnOpen = nextOpen;
          state.oltConnManualOpen = nextOpen;
          renderConfirm();
        },
      })
    );

    const connCardParts = [
      el('div', { className: 'ri-embed-head' }, [
        el('div', { className: 'ri-embed-title-wrap' }, [
          el('span', { className: 'ri-embed-title', text: 'Thông số kết nối (xem OLT / Port)' }),
          el('span', { className: 'ri-embed-badge', text: contractId }),
        ]),
        el('div', { className: 'ri-embed-actions' }, connHeadButtons),
      ]),
    ];

    if (state.oltConnOpen) {
      if (state.oltContractLoading) {
        connCardParts.push(
          el('div', { className: 'ri-embed-body' }, [
            el('div', {
              className: 'ri-embed-demo',
              text: `Đang lấy ObjID của ${contractId} để mở Thông số kết nối…`,
            }),
          ])
        );
      } else if (state.oltContractError) {
        connCardParts.push(
          el('div', { className: 'ri-embed-body' }, [
            el('div', { className: 'ri-embed-demo', text: state.oltContractError }),
          ])
        );
      } else if (!isUserscriptEnv()) {
        connCardParts.push(
          el('div', { className: 'ri-embed-body' }, [
            el('div', {
              className: 'ri-embed-demo',
              text: 'Chế độ mô phỏng — Thông số kết nối mẫu: OLT DEMO-OLT-01GC16 [S:0 / P:5 / O:79]. Khi chạy thật qua Tampermonkey, khung này sẽ hiện OLT / Port trực tiếp từ Radius.',
            }),
          ])
        );
      } else if (connUrl) {
        const connIframe = el('iframe', {
          className: 'ri-embed-frame',
          src: connUrl,
          loading: 'lazy',
          title: `Thông số kết nối ${contractId}`,
        });
        connIframe.style.height = '300px';
        connCardParts.push(el('div', { className: 'ri-embed-body' }, [connIframe]));
      }
    }

    return {
      connCardEl: el('div', { className: 'ri-embed-card ri-conn-box' }, connCardParts),
      connStateKey,
    };
  }

  function buildClearOltFormParts(act, contractId) {
    const parts = [];
    const cancelBtn = el('button', {
      type: 'button',
      className: 'ri-secondary-btn',
      text: 'Hủy',
      onClick: () => {
        resetConfirmState();
        renderConfirm();
      },
    });
    const confirmBtn = el('button', {
      type: 'button',
      className: 'ri-danger-btn',
      text: 'Xác nhận Clear Serial',
    });

    if (state.oltDetectedInfo && state.oltDetectedInfo.oltPop) {
      const d = state.oltDetectedInfo;
      const posLabel =
        d.slot || d.port || d.onu
          ? ` [S:${d.slot || '-'} / P:${d.port || '-'} / O:${d.onu || '-'}]`
          : '';
      const subParts = [];
      if (d.ipOlt) subParts.push(`IP OLT: ${d.ipOlt}`);
      subParts.push(
        state.oltAutoMatched
          ? 'Đã tự động chọn sẵn POP OLT & Port bên dưới'
          : 'Chưa khớp tên OLT tự động — hãy lọc chọn POP OLT tương ứng bên dưới'
      );
      parts.push(
        el('div', { className: 'ri-olt-detected' }, [
          el('div', {
            className: 'ri-olt-detected-title',
            text: `Thông số kết nối: ${d.oltPop}${posLabel}`,
          }),
          el('div', {
            className: 'ri-olt-detected-sub',
            text: subParts.join(' • '),
          }),
        ])
      );
    }

    if (state.oltLoading) {
      parts.push(
        el('div', { className: 'ri-sheet-status is-loading' }, [
          el('span', { className: 'ri-spinner' }),
          el('span', { text: 'Đang tải vùng miền & danh sách POP OLT từ MonitorOLT…' }),
        ])
      );
      confirmBtn.disabled = true;
    } else if (state.oltError) {
      const errActions = [
        el('button', {
          type: 'button',
          className: 'ri-secondary-btn',
          text: 'Thử tải lại',
          onClick: () => loadOltDataForModal(true),
        }),
      ];
      if (state.oltLoginUrl && /iam|hết hạn/i.test(state.oltError)) {
        errActions.push(
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Đăng nhập IAM',
            onClick: () => {
              openPortalCleanLogin('inside', {
                fallbackUrl: state.oltLoginUrl,
                title: 'Đăng nhập Inside (IAM)',
                clearIamIdentity: false,
              });
            },
          })
        );
      }
      parts.push(
        el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
          el('div', { text: state.oltError }),
          el('div', { className: 'ri-result-actions' }, errActions),
        ])
      );
      confirmBtn.disabled = true;
    } else {
      const locHead = el('div', { className: 'ri-inline-head' }, [
        el('span', { className: 'ri-confirm-label', text: 'Vùng miền' }),
        el('button', {
          type: 'button',
          className: 'ri-text-btn',
          text: 'Tải lại DS OLT',
          onClick: () => loadOltDataForModal(true),
        }),
      ]);

      if (state.oltLocations.length > 1) {
        const locSelect = el(
          'select',
          { className: 'ri-select', id: 'ri-olt-location' },
          state.oltLocations.map((loc) => {
            const opt = el('option', { value: loc.id, text: loc.name });
            if (loc.id === state.oltLocationId) opt.selected = true;
            return opt;
          })
        );
        locSelect.value = state.oltLocationId;
        locSelect.addEventListener('change', (e) => {
          loadOltListForSelectedLocation(e.target.value);
        });
        parts.push(el('div', { className: 'ri-confirm-input-wrap' }, [locHead, locSelect]));
      } else if (state.oltLocations.length === 1) {
        parts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            locHead,
            el('div', {
              className: 'ri-confirm-meta',
              text: `Vùng hiện tại: ${state.oltLocations[0].name}`,
            }),
          ])
        );
      }

      const oltCountSpan = el('span', { className: 'ri-text-btn' });
      const searchInput = el('input', {
        type: 'text',
        className: 'ri-confirm-input',
        id: 'ri-olt-search',
        placeholder: 'Lọc nhanh tên OLT (ví dụ: OLT-01, GC16…)',
        autocomplete: 'off',
        spellcheck: 'false',
        value: state.oltSearch,
      });
      searchInput.value = state.oltSearch;

      const oltSelect = el('select', { className: 'ri-select', id: 'ri-olt-select' });

      function syncOltConfirmState() {
        const activeOltId = oltSelect.value || state.oltSelectedId;
        confirmBtn.disabled =
          !activeOltId || activeOltId === '0' || state.oltSelectedPorts.length === 0;
      }

      function populateOltSelect(queryText) {
        const q = String(queryText || '').trim().toLowerCase();
        const filtered = q
          ? state.oltList.filter((o) => o.name.toLowerCase().includes(q))
          : state.oltList;

        oltCountSpan.textContent = q
          ? `${filtered.length}/${state.oltList.length} OLT`
          : `${state.oltList.length} OLT`;

        oltSelect.textContent = '';
        oltSelect.appendChild(
          el('option', {
            value: '',
            text:
              filtered.length > 0
                ? `-- Chọn POP OLT (${filtered.length}) --`
                : '-- Không có POP OLT khớp từ khóa --',
          })
        );

        let hasSelectedInFiltered = false;
        for (const item of filtered) {
          const opt = el('option', { value: item.id, text: item.name });
          if (item.id === state.oltSelectedId) {
            opt.selected = true;
            hasSelectedInFiltered = true;
          }
          oltSelect.appendChild(opt);
        }

        if (hasSelectedInFiltered) {
          oltSelect.value = state.oltSelectedId;
        } else {
          oltSelect.value = '';
        }
        syncOltConfirmState();
      }

      populateOltSelect(state.oltSearch);

      searchInput.addEventListener('input', (e) => {
        state.oltUserTouched = true;
        state.oltSearch = e.target.value;
        populateOltSelect(state.oltSearch);
      });

      oltSelect.addEventListener('change', (e) => {
        state.oltUserTouched = true;
        state.oltAutoMatched = false;
        state.oltSelectedId = e.target.value;
        state.oltSelectedPorts = [];
        const picked = state.oltList.find((o) => o.id === state.oltSelectedId);
        state.oltShowAllPorts = picked ? isExtendedPortOlt(picked.name) : false;
        renderConfirm();
      });

      parts.push(
        el('div', { className: 'ri-confirm-input-wrap' }, [
          el('div', { className: 'ri-inline-head' }, [
            el('label', {
              className: 'ri-confirm-label',
              for: 'ri-olt-search',
              text: 'POP OLT',
            }),
            oltCountSpan,
          ]),
          searchInput,
        ]),
        el('div', { className: 'ri-confirm-input-wrap' }, [oltSelect])
      );

      const selectedOltObj = state.oltList.find((o) => o.id === state.oltSelectedId);
      const isExtOlt = selectedOltObj ? isExtendedPortOlt(selectedOltObj.name) : false;
      const portsSource =
        state.oltPorts.length > 0
          ? state.oltPorts
          : Array.from({ length: 16 }, (_, idx) => ({
              value: String(idx + 1),
              label: `Port ${idx + 1}`,
              isType2: idx + 1 > 8,
            }));
      const hasType2 = portsSource.some((p) => p.isType2);
      const showAll = isExtOlt || state.oltShowAllPorts;
      const visiblePorts = showAll ? portsSource : portsSource.filter((p) => !p.isType2);

      const portTools = [];
      if (!isExtOlt && hasType2) {
        portTools.push(
          el('button', {
            type: 'button',
            className: 'ri-text-btn',
            text: state.oltShowAllPorts ? 'Ẩn port 9–16' : 'Hiện đủ 16 port',
            onClick: () => {
              state.oltShowAllPorts = !state.oltShowAllPorts;
              renderConfirm();
            },
          })
        );
      }
      if (state.oltSelectedPorts.length > 0) {
        portTools.push(
          el('button', {
            type: 'button',
            className: 'ri-text-btn',
            text: 'Bỏ chọn',
            onClick: () => {
              state.oltUserTouched = true;
              state.oltSelectedPorts = [];
              renderConfirm();
            },
          })
        );
      }

      const selectedPortSet = new Set(state.oltSelectedPorts);
      const portOrder = new Map(portsSource.map((p, idx) => [p.value, idx]));

      const portGrid = el(
        'div',
        { className: 'ri-port-grid' },
        visiblePorts.map((p) => {
          const active = selectedPortSet.has(p.value);
          const displayLabel = /^\d+$/.test(p.label) ? `Port ${p.label}` : p.label;
          return el('button', {
            type: 'button',
            className: `ri-port-chip${active ? ' is-selected' : ''}`,
            'aria-pressed': active ? 'true' : 'false',
            text: displayLabel,
            onClick: () => {
              state.oltUserTouched = true;
              if (selectedPortSet.has(p.value)) {
                state.oltSelectedPorts = state.oltSelectedPorts.filter((x) => x !== p.value);
              } else {
                const next = [...state.oltSelectedPorts, p.value];
                next.sort((a, b) => (portOrder.get(a) ?? 999) - (portOrder.get(b) ?? 999));
                state.oltSelectedPorts = next;
              }
              renderConfirm();
            },
          });
        })
      );

      parts.push(
        el('div', { className: 'ri-confirm-input-wrap' }, [
          el('div', { className: 'ri-inline-head' }, [
            el('span', {
              className: 'ri-confirm-label',
              text: `Chọn Port (${state.oltSelectedPorts.length} đã chọn)`,
            }),
            el('div', { className: 'ri-embed-toolbar-btns' }, portTools),
          ]),
          portGrid,
        ])
      );

      syncOltConfirmState();

      confirmBtn.addEventListener('click', () => {
        const activeOltId = oltSelect.value || state.oltSelectedId;
        const activeOlt = state.oltList.find((o) => o.id === activeOltId) || {};
        runConfirmedAction(act, {
          locationId: state.oltLocationId,
          oltId: activeOltId,
          oltName: activeOlt.name || '',
          ports: state.oltSelectedPorts.slice(),
        });
      });
    }

    parts.push(el('div', { className: 'ri-sheet-buttons' }, [cancelBtn, confirmBtn]));
    return parts;
  }

  function renderConfirmSheet() {
    if (!state.confirmAction) return null;
    const act = state.confirmAction;
    const portal = PORTALS[state.activePortalId];
    const contractId = normalizeContractId(state.contractInput);
    const cached =
      portal.id === 'inside' && contractId ? getCachedInsideContract(contractId) : null;

    const isInsideModem = portal.id === 'inside' && act.id === 'reset_mac';
    const isInsideBox = portal.id === 'inside' && act.id === 'reset_mac_box';
    const isInsideKill = portal.id === 'inside' && act.id === 'kill_session';
    const isInsideOlt = portal.id === 'inside' && act.id === 'clear_osp';
    const isInsideBypass = portal.id === 'inside' && act.id === 'bypass';
    const isInsideDeploy = portal.id === 'inside' && act.id === 'deploy_ticket';
    const isInsideMaint = portal.id === 'inside' && act.id === 'maint_ticket';
    const isPortRelease = portal.id === 'port' && act.id === 'release_port';
    const isPortAssign = portal.id === 'port' && act.id === 'assign_port';
    const isRecallManage = portal.id === 'recall' && act.id === 'manage_recall';
    const isPartnerEquipDebt = portal.id === 'recall' && act.id === 'partner_equipment_debt';
    const isEquipmentDebt = portal.id === 'recall' && act.id === 'equipment_debt';
    const isRadiusEdit =
      portal.id === 'radius' &&
      (act.id === 'edit_radius' || act.id === 'remove_ipnat' || act.id === 'remove_ipv6');

    const radiusSheetTitle =
      act.id === 'remove_ipnat'
        ? 'Bỏ IPNAT (ByPass NAT)'
        : act.id === 'remove_ipv6'
        ? 'Bỏ IPv6 (Deactivate)'
        : 'Chỉnh IPNAT & IPv6 (Radius)';

    const sheetParts = [
      el('div', { className: 'ri-log-head' }, [
        el('h2', {
          id: 'ri-sheet-title',
          className: 'ri-sheet-title',
          text: isInsideKill
            ? 'Kill Session — Phiên đang chạy'
            : isInsideDeploy
            ? 'Phiếu triển khai FOX-ERP'
            : isInsideMaint
            ? 'Phiếu bảo trì & Chuyển Cloud'
            : isInsideBypass
            ? 'CheckList ByPass'
            : isRecallManage
            ? 'Phiếu thu hồi vật tư'
            : isPartnerEquipDebt
            ? 'Vật tư tạm ứng KTV (Partner)'
            : isEquipmentDebt
            ? 'Tồn nợ vật tư theo KTV'
            : isRadiusEdit
            ? radiusSheetTitle
            : `Xác nhận ${act.label}?`,
        }),
        el('button', {
          type: 'button',
          className: 'ri-icon-btn',
          text: 'Đóng',
          onClick: () => {
            resetConfirmState();
            render();
          },
        }),
      ]),
      (isEquipmentDebt && state.equipDebtStatus === 'ok') ||
      (isPartnerEquipDebt && state.partnerEquipDebtStatus === 'ok')
        ? null
        : el('p', {
            className: 'ri-sheet-sub',
            text: isInsideKill
              ? 'Kiểm tra đúng IP đang chạy bên dưới rồi chạm nút Kill để ngắt phiên (2 bước xác nhận ngay trên dòng).'
              : isInsideDeploy
              ? 'Thao tác phiếu triển khai: xem thông số, phân tuyến KTV, đồng bộ Online, Clear MAC, lưu thi công, Hoàn tất (có kiểm soát), sửa SĐT CMR (có kiểm soát) & ký BBĐT.'
              : isInsideMaint
              ? 'Thao tác phiếu bảo trì: mở Chuyển Cloud (Partner), điều chỉnh vật tư, lưu ghi nhận/lỗi, gửi ghi chú, lưu đại diện & đóng/trả tình trạng phiếu (có kiểm soát).'
              : isRecallManage
              ? 'Xem danh sách vật tư, thêm thiết bị / TB phụ, bấm sửa trực tiếp, tạo phiếu mới (+) và gửi ghi chú.'
              : isPartnerEquipDebt
              ? 'Đọc danh sách vật tư tạm ứng KTV trên Partner (Hàng mới, Hàng tái sử dụng, Khả dụng / Chờ hoàn ứng, MAC & Hợp đồng).'
              : isEquipmentDebt
              ? 'Đọc trực tiếp bảng Tồn công nợ theo NV và lọc bỏ KTV tồn = 0.'
              : act.confirmNote || `Thao tác sẽ được gửi lên ${portal.fullName}.`,
          }),
    ].filter(Boolean);

    if (contractId && !isEquipmentDebt && !isPartnerEquipDebt) {
      sheetParts.push(
        el('div', { className: 'ri-confirm-contract' }, [
          el('span', {
            text: isInsideOlt ? 'Hợp đồng tham chiếu (không bắt buộc)' : `Hợp đồng trên ${portal.label}`,
          }),
          el('span', { className: 'ri-confirm-code', text: contractId }),
        ])
      );
    } else if (isInsideOlt) {
      sheetParts.push(
        el('div', {
          className: 'ri-confirm-meta',
          text: 'Chưa nhập Mã hợp đồng — chọn trực tiếp POP OLT & Port bên dưới (nếu nhập Mã HĐ sẽ hiện thêm Thông số kết nối tại đây).',
        })
      );
    }

    if (cached && cached.objID && !isInsideOlt && !isInsideModem && !isInsideKill) {
      sheetParts.push(el('div', { className: 'ri-confirm-meta', text: `ObjID: ${cached.objID}` }));
    }

    const cancelBtn = el('button', {
      type: 'button',
      className: 'ri-secondary-btn',
      text:
        (isInsideBox && state.boxTab === 'history') ||
        isInsideKill ||
        isInsideDeploy ||
        isInsideMaint ||
        isRecallManage ||
        isPartnerEquipDebt ||
        isEquipmentDebt
          ? 'Đóng'
          : 'Hủy',
      onClick: () => {
        resetConfirmState();
        render();
      },
    });

    const confirmBtn = el('button', {
      type: 'button',
      className: 'ri-danger-btn',
      text: 'Xác nhận thực hiện',
    });

    let showConfirmBtn = true;

    function buildSheetKvList(rows) {
      const filtered = rows.filter(([, val]) => val !== '' && val !== undefined && val !== null);
      return el(
        'div',
        { className: 'ri-kv-list' },
        filtered.map(([k, val]) =>
          el('div', { className: 'ri-kv-item' }, [
            el('span', { className: 'ri-kv-key', text: k }),
            el('span', { className: 'ri-kv-val', text: String(val) }),
          ])
        )
      );
    }

    function buildOperatingInfoCards(rows, emptyLabel = 'Chưa có thông tin Đội trưởng.') {
      const list = Array.isArray(rows) ? rows : [];
      if (list.length === 0) {
        return el('div', { className: 'ri-sheet-status' }, [el('div', { text: emptyLabel })]);
      }
      return el(
        'div',
        { className: 'ri-history-list' },
        list.map((r) =>
          el('div', { className: 'ri-history-card' }, [
            el('div', {
              className: 'ri-history-macs',
              text: `${r.name || 'Đội trưởng'}${r.insideAccount ? ` • ${r.insideAccount}` : ''}`,
            }),
            buildSheetKvList([
              ['Tên điều hành', r.name || '—'],
              ['Account Inside', r.insideAccount || '—'],
              ['Email Inside', r.insideEmail || '—'],
              ['SĐT', r.empPhone || '—'],
            ]),
          ])
        )
      );
    }

    /**
     * Dựng khu vực Giục tiến độ BT: lịch sử chỉ đọc + soạn & xem trước cục bộ (luôn khóa gửi thật).
     */
    function buildMaintUrgentLookupSection(data, { isBusy, contract, ticket }) {
      maintUrgentComposerRenderSeq += 1;
      const expectedComposerSeq = maintUrgentComposerRenderSeq;
      if (!data) {
        state.maintUrgentReplyPreview = null;
        return el('div', { className: 'ri-sheet-status' }, [
          el('div', { text: 'Chưa có dữ liệu giục tiến độ.' }),
        ]);
      }
      if (!data.latest || data.composerError) {
        state.maintUrgentReplyPreview = null;
      }
      const blocks = [];
      const items = Array.isArray(data.items) ? data.items : [];
      if (items.length === 0) {
        blocks.push(
          el('div', { className: 'ri-sheet-status' }, [
            el('div', { text: 'Phiếu chưa có yêu cầu giục tiến độ.' }),
          ])
        );
      } else {
        blocks.push(
          el(
            'div',
            { className: 'ri-history-list' },
            items.map((r) =>
              el('div', { className: 'ri-history-card' }, [
                el('div', {
                  className: 'ri-history-macs',
                  text: `Lần ${r.urgentNumber} • ${r.urgentTypeLabel} • ${r.statusTitle}`,
                }),
                buildSheetKvList([
                  ['ID', String(r.id)],
                  ['Nguồn tạo', r.department || '—'],
                  ['Thời gian', r.createAt || '—'],
                  ['Người tạo', r.createBy || '—'],
                  ['Nội dung yêu cầu', r.note || '—'],
                  ['Phản hồi mới nhất', r.latestReplyNote || '—'],
                ]),
              ])
            )
          )
        );
      }

      if (data.composerError) {
        blocks.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', { text: data.composerError }),
          ])
        );
      }

      if (data.latest) {
        const expectedContract = normalizeContractId((contract && contract.contract) || '');
        const expectedObjId = ticketSafetyParseStrictInt(contract && contract.objId) || 0;
        const expectedSupId = ticketSafetyParseStrictInt(ticket && ticket.supId) || 0;
        const expectedGen = Number(state.confirmGeneration) || 0;
        const expectedReqSeq = Number(state.maintReqSeq) || 0;
        const expectedLookupSeq = Number(state.maintLookupSeq) || 0;
        const expectedParentKey = maintBuildUrgentParentKey(
          expectedContract,
          expectedObjId,
          expectedSupId,
          data.latest
        );

        const opts = Array.isArray(data.statusOptions) ? data.statusOptions : [];
        const currentOpt = opts.find((o) => o && o.value === data.latest.status) || null;
        const isLatestDone = Boolean(currentOpt && currentOpt.isDone);
        const backlogs = state.maintTicketStatusCfg && state.maintTicketStatusCfg.Backlogs;
        const hasBacklogs = Array.isArray(backlogs) && backlogs.length > 0;
        const inBacklog = maintIsFinalStatusInBacklogs(ticket && ticket.finalStatus, backlogs);
        const srCode = typeof (ticket && ticket.srCode) === 'string' ? ticket.srCode.trim() : '';
        const userAccount = String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim();
        const curInput = normalizeContractId(state.contractInput || '');
        const inputMatches = Boolean(curInput && expectedContract && curInput === expectedContract);
        const hasSyncedDraft = Boolean(
          expectedParentKey &&
            state.maintUrgentReplyDraft &&
            state.maintUrgentReplyDraft.parentKey === expectedParentKey
        );

        const computeCanCompose = () => {
          const curContract = state.maintContract;
          const curTicket = state.maintTicket;
          const curData = state.maintLookupData ? state.maintLookupData.urgent : null;
          if (!curContract || !curTicket || !curData || !curData.latest) return false;
          const curOpts = Array.isArray(curData.statusOptions) ? curData.statusOptions : [];
          const curOpt = curOpts.find((o) => o && o.value === curData.latest.status) || null;
          const curBacklogs = state.maintTicketStatusCfg && state.maintTicketStatusCfg.Backlogs;
          const curInBacklog = maintIsFinalStatusInBacklogs(curTicket.finalStatus, curBacklogs);
          const curSrCode = typeof curTicket.srCode === 'string' ? curTicket.srCode.trim() : '';
          const curUser = String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim();
          return Boolean(
            curOpt &&
              !curOpt.isDone &&
              !curData.composerError &&
              curInBacklog &&
              curSrCode &&
              curUser &&
              normalizeContractId(state.contractInput || '') === expectedContract &&
              state.maintUrgentReplyDraft &&
              state.maintUrgentReplyDraft.parentKey === expectedParentKey
          );
        };

        const stillSameComposerCtx = () =>
          Boolean(
            !isAnyTicketWriteBusy() &&
              !state.maintLoading &&
              !state.maintLookupLoading &&
              state.confirmAction &&
              state.confirmAction.id === 'maint_ticket' &&
              (Number(state.confirmGeneration) || 0) === expectedGen &&
              (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
              (Number(state.maintLookupSeq) || 0) === expectedLookupSeq &&
              maintUrgentComposerRenderSeq === expectedComposerSeq &&
              state.maintTab === 'lookup' &&
              state.maintLookupKind === 'urgent' &&
              state.maintContract &&
              normalizeContractId(state.maintContract.contract || '') === expectedContract &&
              ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
              state.maintTicket &&
              ticketSafetyParseStrictInt(state.maintTicket.supId) === expectedSupId &&
              ticketSafetyParseStrictInt(state.maintTicket.objId) === expectedObjId &&
              state.maintLookupData &&
              state.maintLookupData.urgent &&
              state.maintLookupData.urgent.latest &&
              maintBuildUrgentParentKey(
                expectedContract,
                expectedObjId,
                expectedSupId,
                state.maintLookupData.urgent.latest
              ) === expectedParentKey &&
              computeCanCompose()
          );

        if (isLatestDone) {
          blocks.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'info' }, [
              el('div', { text: 'Lần giục này đã được xử lý.' }),
            ])
          );
        } else if (!currentOpt && !data.composerError) {
          blocks.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: 'Chưa xác minh trạng thái hiện tại trong danh mục TicketUrgentProgressStatus nên tạm khóa soạn phản hồi.',
              }),
            ])
          );
        }
        if (!hasBacklogs) {
          blocks.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: 'Thiếu danh sách Backlogs từ get-ticket-status nên tạm khóa soạn phản hồi.',
              }),
            ])
          );
        } else if (!inBacklog) {
          blocks.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: 'Phiếu không thuộc trạng thái Backlog theo get-ticket-status nên không mở soạn phản hồi.',
              }),
            ])
          );
        }
        if (!srCode) {
          blocks.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: 'Phiếu thiếu mã SrCode từ splistdetail nên tạm khóa soạn phản hồi.',
              }),
            ])
          );
        }
        if (!userAccount) {
          blocks.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: 'Thiếu tài khoản nhân viên (UserName) nên tạm khóa soạn phản hồi.',
              }),
            ])
          );
        }

        const canCompose = Boolean(
          currentOpt &&
            !isLatestDone &&
            !data.composerError &&
            inBacklog &&
            srCode &&
            userAccount &&
            inputMatches &&
            hasSyncedDraft
        );
        const draft = hasSyncedDraft
          ? state.maintUrgentReplyDraft
          : { parentKey: expectedParentKey, status: '', notes: '' };

        const feedbackContainer = el('div', {
          className: 'ri-maint-urgent-feedback',
          id: 'ri-maint-urgent-feedback',
        });

        const statusSelect = el(
          'select',
          {
            className: 'ri-confirm-input',
            id: 'ri-maint-urgent-status',
            disabled: isBusy || !canCompose,
          },
          [
            el('option', { value: '', text: '-- Chọn kết quả xử lý --' }),
            ...opts.map((opt) =>
              el('option', {
                value: String(opt.value),
                text: opt.title,
                selected: String(draft.status) === String(opt.value),
              })
            ),
          ]
        );
        statusSelect.value = String(draft.status || '');
        statusSelect.addEventListener('change', (e) => {
          if (!stillSameComposerCtx()) return;
          state.maintUrgentReplyDraft = {
            ...state.maintUrgentReplyDraft,
            status: String(e.target.value || ''),
          };
          state.maintUrgentReplyPreview = null;
          state.maintUrgentPreviewError = '';
          renderConfirm();
        });

        const noteInput = el('textarea', {
          className: 'ri-confirm-input',
          id: 'ri-maint-urgent-notes',
          rows: '3',
          placeholder: 'Nhập nội dung xử lý giục tiến độ (văn bản thuần)…',
          disabled: isBusy || !canCompose,
          value: draft.notes || '',
        });
        noteInput.value = draft.notes || '';
        noteInput.addEventListener('input', (e) => {
          if (!stillSameComposerCtx()) return;
          state.maintUrgentReplyDraft = {
            ...state.maintUrgentReplyDraft,
            notes: String(e.target.value || ''),
          };
          state.maintUrgentReplyPreview = null;
          state.maintUrgentPreviewError = '';
          feedbackContainer.textContent = '';
        });

        blocks.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('div', {
              className: 'ri-confirm-label',
              text: `Soạn phản hồi lần ${data.latest.urgentNumber}`,
            }),
            el('label', { className: 'ri-confirm-label', for: 'ri-maint-urgent-status', text: 'Kết quả xử lý' }),
            statusSelect,
            el('label', { className: 'ri-confirm-label', for: 'ri-maint-urgent-notes', text: 'Nội dung xử lý' }),
            noteInput,
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                disabled: isBusy || !canCompose,
                text: 'Xem trước payload',
                onClick: () => {
                  if (!stillSameComposerCtx()) return;
                  handleMaintPreviewUrgentReply();
                },
              }),
              buildSheetArmedConfirmRow({
                armKey: 'urgent_reply',
                idleLabel: 'Gửi phản hồi lên FOX-ERP',
                idleClass: 'ri-primary-btn',
                confirmLabel: 'Xác nhận gửi phản hồi',
                busyKey: 'urgent_reply',
                armedField: 'maintArmedAction',
                busyField: 'maintBusyKey',
                disabled: isBusy || !canCompose,
                title: 'Gửi phản hồi giục tiến độ 1 lần lên FOX-ERP và đọc lại đối chiếu.',
                onConfirm: handleMaintSendUrgentReply,
              }),
            ]),
            el('div', {
              className: 'ri-field-hint',
              text: 'Xác nhận 2 bước, gửi 1 lần không tự retry và tự đọc lại lịch sử giục tiến độ để xác minh.',
            }),
          ])
        );

        const preview = state.maintUrgentReplyPreview;
        const normDraftNotes = String(draft.notes || '').replace(/\s+/g, ' ').trim();
        const previewMatchesCurrent = Boolean(
          canCompose &&
            !isBusy &&
            !state.maintLookupLoading &&
            preview &&
            preview.status === 'ok' &&
            preview.payload &&
            hasSyncedDraft &&
            inputMatches &&
            normalizeContractId(preview.contract || '') === expectedContract &&
            ticketSafetyParseStrictInt(preview.objId) === expectedObjId &&
            ticketSafetyParseStrictInt(preview.supId) === expectedSupId &&
            ticketSafetyParseStrictInt(preview.payload.ParentId) === data.latest.id &&
            ticketSafetyParseStrictInt(preview.payload.ChatLevel) === data.latest.urgentNumber &&
            ticketSafetyParseStrictInt(preview.payload.Status) === ticketSafetyParseStrictInt(draft.status) &&
            String(preview.payload.Notes || '') === normDraftNotes &&
            String(preview.payload.TicketCode || '') === srCode &&
            String(preview.payload.Account || '') === userAccount
        );
        if (preview && !previewMatchesCurrent) {
          state.maintUrgentReplyPreview = null;
        }
        if (state.maintUrgentPreviewError) {
          feedbackContainer.appendChild(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
              el('div', { text: state.maintUrgentPreviewError }),
            ])
          );
        }
        if (previewMatchesCurrent) {
          feedbackContainer.appendChild(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'info' }, [
              el('div', { className: 'ri-history-macs', text: preview.message }),
              buildSheetKvList([
                ['Hợp đồng', preview.contract],
                ['Mã SrCode', preview.payload.TicketCode],
                ['Tài khoản', preview.payload.Account],
                ['Kết quả xử lý', `${preview.statusTitle} (${preview.payload.Status})`],
                ['Nội dung xử lý', preview.payload.Notes],
                ['Trạng thái gửi', 'Chưa gửi FOX-ERP (chỉ xem trước)'],
              ]),
            ])
          );
        }
        blocks.push(feedbackContainer);
      }

      return el('div', { className: 'ri-confirm-section' }, blocks);
    }

    /**
     * Dựng khu vực Phân tuyến BT: đọc danh mục Đối tác/Block/Nhân sự + xem trước cục bộ (luôn khóa gửi thật).
     */
    function buildMaintDemarcationLookupSection(data, { isBusy, contract, ticket }) {
      maintDemarcationComposerRenderSeq += 1;
      const expectedComposerSeq = maintDemarcationComposerRenderSeq;
      if (!data) {
        state.maintDemarcationPreview = null;
        return el('div', { className: 'ri-sheet-status' }, [
          el('div', { text: 'Chưa có dữ liệu Phân tuyến bảo trì.' }),
        ]);
      }
      if (data.canLoad === false || data.composerError) {
        state.maintDemarcationPreview = null;
      }

      const blocks = [];
      const curMain = (ticket && ticket.mainEmp) || {};
      const curSupporter = String(
        (ticket && (ticket.supporter || (ticket.raw && ticket.raw.Partner))) || data.supporter || ''
      ).trim();

      blocks.push(
        el('div', { className: 'ri-history-card' }, [
          el('div', { className: 'ri-history-macs', text: 'Phân công hiện tại trên phiếu' }),
          buildSheetKvList([
            ['Đối tác (Partner)', curSupporter || 'Chưa có'],
            ['Block', curMain.blockName || '—'],
            ['KTV chính', [curMain.account, curMain.code].filter(Boolean).join(' • ') || '—'],
            ['LocationId', data.locationId ? String(data.locationId) : '—'],
          ]),
        ])
      );

      if (data.composerError) {
        blocks.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', { text: data.composerError }),
          ])
        );
      }

      if (data.canLoad !== false) {
        const expectedContract = normalizeContractId((contract && contract.contract) || '');
        const expectedObjId = ticketSafetyParseStrictInt(contract && contract.objId) || 0;
        const expectedSupId = ticketSafetyParseStrictInt(ticket && ticket.supId) || 0;
        const expectedGen = Number(state.confirmGeneration) || 0;
        const expectedReqSeq = Number(state.maintReqSeq) || 0;
        const expectedLookupSeq = Number(state.maintLookupSeq) || 0;
        const expectedTicketKey = maintBuildDemarcationTicketKey(
          expectedContract,
          expectedObjId,
          expectedSupId,
          ticket
        );

        const partners = Array.isArray(data.partners) ? data.partners : [];
        const allBlocks = Array.isArray(data.blocks) ? data.blocks : [];
        const allEmployees = Array.isArray(data.employees) ? data.employees : [];
        const reasonOpts = Array.isArray(data.reasonOptions) ? data.reasonOptions : [];
        const userAccount = String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim();
        const curInput = normalizeContractId(state.contractInput || '');
        const inputMatches = Boolean(curInput && expectedContract && curInput === expectedContract);
        const hasSyncedDraft = Boolean(
          expectedTicketKey &&
            state.maintDemarcationDraft &&
            state.maintDemarcationDraft.ticketKey === expectedTicketKey
        );

        const computeCanCompose = () => {
          const curContract = state.maintContract;
          const curTicket = state.maintTicket;
          const curData = state.maintLookupData ? state.maintLookupData.demarcation : null;
          if (!curContract || !curTicket || !curData || curData.canLoad === false || curData.composerError) {
            return false;
          }
          const curUser = String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim();
          const curPartners = Array.isArray(curData.partners) ? curData.partners : [];
          const curReasons = Array.isArray(curData.reasonOptions) ? curData.reasonOptions : [];
          return Boolean(
            curUser &&
              curPartners.length > 0 &&
              curReasons.length > 0 &&
              normalizeContractId(state.contractInput || '') === expectedContract &&
              state.maintDemarcationDraft &&
              state.maintDemarcationDraft.ticketKey === expectedTicketKey
          );
        };

        const stillSameDemarcationCtx = () =>
          Boolean(
            !isAnyTicketWriteBusy() &&
              !state.maintLoading &&
              !state.maintLookupLoading &&
              state.confirmAction &&
              state.confirmAction.id === 'maint_ticket' &&
              (Number(state.confirmGeneration) || 0) === expectedGen &&
              (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
              (Number(state.maintLookupSeq) || 0) === expectedLookupSeq &&
              maintDemarcationComposerRenderSeq === expectedComposerSeq &&
              state.maintTab === 'lookup' &&
              state.maintLookupKind === 'demarcation' &&
              state.maintContract &&
              normalizeContractId(state.maintContract.contract || '') === expectedContract &&
              ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
              state.maintTicket &&
              ticketSafetyParseStrictInt(state.maintTicket.supId) === expectedSupId &&
              ticketSafetyParseStrictInt(state.maintTicket.objId) === expectedObjId &&
              computeCanCompose()
          );

        if (!userAccount) {
          blocks.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: 'Thiếu tài khoản nhân viên (UserName) nên tạm khóa soạn xem trước Phân tuyến.',
              }),
            ])
          );
        }
        if (partners.length === 0 && !data.composerError) {
          blocks.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', { text: 'Không có Đối tác (OwnerType=1) trong khu vực để phân tuyến.' }),
            ])
          );
        }

        const canCompose = Boolean(
          !data.composerError &&
            userAccount &&
            partners.length > 0 &&
            reasonOpts.length > 0 &&
            inputMatches &&
            hasSyncedDraft
        );
        const draft = hasSyncedDraft
          ? state.maintDemarcationDraft
          : {
              ticketKey: expectedTicketKey,
              partnerId: '',
              blockId: '',
              employeeCode: '',
              causeId: '',
              note: '',
            };

        const filteredBlocks = draft.partnerId
          ? allBlocks.filter((b) => b && b.partnerId === draft.partnerId)
          : [];
        const filteredEmps =
          draft.partnerId && draft.blockId
            ? allEmployees.filter(
                (e) => e && e.partnerId === draft.partnerId && e.blockId === draft.blockId
              )
            : [];

        const feedbackContainer = el('div', {
          className: 'ri-maint-demarc-feedback',
          id: 'ri-maint-demarc-feedback',
        });

        const partnerSelect = el(
          'select',
          {
            className: 'ri-confirm-input',
            id: 'ri-maint-demarc-partner',
            disabled: isBusy || !canCompose,
          },
          [
            el('option', { value: '', text: '-- Chọn Đối tác --' }),
            ...partners.map((p) =>
              el('option', {
                value: p.partnerId,
                text: p.title,
                selected: String(draft.partnerId) === p.partnerId,
              })
            ),
          ]
        );
        partnerSelect.value = String(draft.partnerId || '');
        partnerSelect.addEventListener('change', (e) => {
          if (!stillSameDemarcationCtx()) return;
          state.maintDemarcationDraft = {
            ...state.maintDemarcationDraft,
            partnerId: String(e.target.value || '').trim(),
            blockId: '',
            employeeCode: '',
          };
          state.maintDemarcationPreview = null;
          state.maintDemarcationPreviewError = '';
          renderConfirm();
        });

        const blockSelect = el(
          'select',
          {
            className: 'ri-confirm-input',
            id: 'ri-maint-demarc-block',
            disabled: isBusy || !canCompose || !draft.partnerId,
          },
          [
            el('option', { value: '', text: '-- Chọn Block --' }),
            ...filteredBlocks.map((b) =>
              el('option', {
                value: b.id,
                text: b.title,
                selected: String(draft.blockId) === b.id,
              })
            ),
          ]
        );
        blockSelect.value = String(draft.blockId || '');
        blockSelect.addEventListener('change', (e) => {
          if (!stillSameDemarcationCtx()) return;
          state.maintDemarcationDraft = {
            ...state.maintDemarcationDraft,
            blockId: String(e.target.value || '').trim(),
            employeeCode: '',
          };
          state.maintDemarcationPreview = null;
          state.maintDemarcationPreviewError = '';
          renderConfirm();
        });

        const empSelect = el(
          'select',
          {
            className: 'ri-confirm-input',
            id: 'ri-maint-demarc-emp',
            disabled: isBusy || !canCompose || !draft.blockId,
          },
          [
            el('option', { value: '', text: '-- Chọn Nhân sự --' }),
            ...filteredEmps.map((emp) =>
              el('option', {
                value: emp.codeEmployee,
                text: emp.insideAccount,
                selected: String(draft.employeeCode) === emp.codeEmployee,
              })
            ),
          ]
        );
        empSelect.value = String(draft.employeeCode || '');
        empSelect.addEventListener('change', (e) => {
          if (!stillSameDemarcationCtx()) return;
          state.maintDemarcationDraft = {
            ...state.maintDemarcationDraft,
            employeeCode: String(e.target.value || '').trim(),
          };
          state.maintDemarcationPreview = null;
          state.maintDemarcationPreviewError = '';
          renderConfirm();
        });

        const causeSelect = el(
          'select',
          {
            className: 'ri-confirm-input',
            id: 'ri-maint-demarc-cause',
            disabled: isBusy || !canCompose,
          },
          [
            el('option', { value: '', text: '-- Chọn nguyên nhân phân công lại --' }),
            ...reasonOpts.map((opt) =>
              el('option', {
                value: String(opt.value),
                text: opt.title,
                selected: String(draft.causeId) === String(opt.value),
              })
            ),
          ]
        );
        causeSelect.value = String(draft.causeId || '');
        causeSelect.addEventListener('change', (e) => {
          if (!stillSameDemarcationCtx()) return;
          state.maintDemarcationDraft = {
            ...state.maintDemarcationDraft,
            causeId: String(e.target.value || '').trim(),
          };
          state.maintDemarcationPreview = null;
          state.maintDemarcationPreviewError = '';
          renderConfirm();
        });

        const noteInput = el('textarea', {
          className: 'ri-confirm-input',
          id: 'ri-maint-demarc-note',
          rows: '2',
          placeholder: 'Nhập ghi chú phân tuyến (tùy chọn, văn bản thuần)…',
          disabled: isBusy || !canCompose,
          value: draft.note || '',
        });
        noteInput.value = draft.note || '';
        noteInput.addEventListener('input', (e) => {
          if (!stillSameDemarcationCtx()) return;
          state.maintDemarcationDraft = {
            ...state.maintDemarcationDraft,
            note: String(e.target.value || ''),
          };
          state.maintDemarcationPreview = null;
          state.maintDemarcationPreviewError = '';
          feedbackContainer.textContent = '';
        });

        blocks.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('div', {
              className: 'ri-confirm-label',
              text: 'Soạn Phân tuyến (Chỉ xem trước cục bộ)',
            }),
            el('label', { className: 'ri-confirm-label', for: 'ri-maint-demarc-partner', text: 'Đối tác' }),
            partnerSelect,
            el('label', { className: 'ri-confirm-label', for: 'ri-maint-demarc-block', text: 'Block' }),
            blockSelect,
            el('label', { className: 'ri-confirm-label', for: 'ri-maint-demarc-emp', text: 'Nhân sự' }),
            empSelect,
            el('label', {
              className: 'ri-confirm-label',
              for: 'ri-maint-demarc-cause',
              text: 'Nguyên nhân phân công lại',
            }),
            causeSelect,
            el('label', { className: 'ri-confirm-label', for: 'ri-maint-demarc-note', text: 'Ghi chú' }),
            noteInput,
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                disabled: isBusy || !canCompose,
                text: 'Xem trước payload',
                onClick: () => {
                  if (!stillSameDemarcationCtx()) return;
                  handleMaintPreviewDemarcation();
                },
              }),
              buildSheetArmedConfirmRow({
                armKey: 'reassign_demarcation',
                idleLabel: 'Gửi phân tuyến lên FOX-ERP',
                idleClass: 'ri-primary-btn',
                confirmLabel: 'Xác nhận phân tuyến',
                busyKey: 'reassign_demarcation',
                armedField: 'maintArmedAction',
                busyField: 'maintBusyKey',
                disabled: isBusy || !canCompose,
                title: 'Gửi lệnh phân tuyến bảo trì 1 lần lên FOX-ERP (7 trường chuẩn, không gửi ô Ghi chú) và đọc lại xác minh.',
                onConfirm: handleMaintSendDemarcation,
              }),
            ]),
            el('div', {
              className: 'ri-field-hint',
              text: 'Xác nhận 2 bước, gửi 1 lần và tự đọc lại nhân sự phụ trách (API FOX-ERP chỉ nhận 7 trường chuẩn, không gửi ô Ghi chú).',
            }),
          ])
        );

        const preview = state.maintDemarcationPreview;
        const normDraftNote = String(draft.note || '').replace(/\s+/g, ' ').trim();
        const previewMatchesCurrent = Boolean(
          canCompose &&
            !isBusy &&
            !state.maintLookupLoading &&
            preview &&
            preview.status === 'ok' &&
            preview.payload &&
            hasSyncedDraft &&
            inputMatches &&
            normalizeContractId(preview.contract || '') === expectedContract &&
            ticketSafetyParseStrictInt(preview.objId) === expectedObjId &&
            ticketSafetyParseStrictInt(preview.supId) === expectedSupId &&
            String(preview.partnerId || '') === String(draft.partnerId || '') &&
            String(preview.blockId || '') === String(draft.blockId || '') &&
            String(preview.payload.EmployeeCode || '') === String(draft.employeeCode || '') &&
            ticketSafetyParseStrictInt(preview.payload.CauseId) === ticketSafetyParseStrictInt(draft.causeId) &&
            String(preview.notePreview || '') === normDraftNote &&
            String(preview.payload.LoginUser || '') === userAccount
        );
        if (preview && !previewMatchesCurrent) {
          state.maintDemarcationPreview = null;
        }
        if (state.maintDemarcationPreviewError) {
          feedbackContainer.appendChild(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
              el('div', { text: state.maintDemarcationPreviewError }),
            ])
          );
        }
        if (previewMatchesCurrent) {
          feedbackContainer.appendChild(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'info' }, [
              el('div', { className: 'ri-history-macs', text: preview.message }),
              buildSheetKvList([
                ['Hợp đồng', preview.contract],
                ['Đối tác', preview.partnerName],
                ['Block', preview.blockName],
                ['Nhân sự', `${preview.employeeAccount} (${preview.payload.EmployeeCode})`],
                ['Nguyên nhân', `${preview.causeTitle} (${preview.payload.CauseId})`],
                ['Ghi chú cục bộ', preview.notePreview || '—'],
                ['LoginUser', preview.payload.LoginUser],
                ['Trạng thái gửi', 'Chưa gửi FOX-ERP (chỉ xem trước)'],
              ]),
            ])
          );
        }
        blocks.push(feedbackContainer);
      }

      return el('div', { className: 'ri-confirm-section' }, blocks);
    }

    /**
     * Dựng khu vực Tích hẹn BT: đọc Subteam + múi hẹn 1 ngày và xem trước cục bộ cho múi khả dụng (khóa múi đỏ/khóa và khóa gửi thật).
     */
    function buildMaintAppointmentLookupSection(data, { isBusy, contract, ticket }) {
      maintAppointmentComposerRenderSeq += 1;
      const expectedComposerSeq = maintAppointmentComposerRenderSeq;
      if (!data) {
        state.maintAppointmentPreview = null;
        return el('div', { className: 'ri-sheet-status' }, [
          el('div', { text: 'Chưa có dữ liệu Tích hẹn bảo trì.' }),
        ]);
      }
      if (data.composerError) {
        state.maintAppointmentPreview = null;
      }

      const blocks = [];
      const subTeam = data.subTeam || {};
      const expectedContract = normalizeContractId((contract && contract.contract) || '');
      const expectedObjId = ticketSafetyParseStrictInt(contract && contract.objId) || 0;
      const expectedSupId = ticketSafetyParseStrictInt(ticket && ticket.supId) || 0;
      const expectedGen = Number(state.confirmGeneration) || 0;
      const expectedReqSeq = Number(state.maintReqSeq) || 0;
      const expectedLookupSeq = Number(state.maintLookupSeq) || 0;
      const expectedTicketKey = maintBuildSimpleTicketKey(expectedContract, expectedObjId, expectedSupId);

      blocks.push(
        el('div', { className: 'ri-history-card' }, [
          el('div', { className: 'ri-history-macs', text: 'Thông tin đội phụ trách tối ưu (Chỉ đọc)' }),
          buildSheetKvList([
            ['Đơn vị / Đối tác', subTeam.infDivname || subTeam.supporter || '—'],
            ['Block tối ưu', subTeam.blockName || (subTeam.blockId ? String(subTeam.blockId) : '—')],
            ['Tổ / Plots', subTeam.plotsFullName || subTeam.plotsName || '—'],
            ['DeptID', subTeam.deptId ? String(subTeam.deptId) : '—'],
          ]),
        ])
      );

      if (data.composerError) {
        blocks.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', { text: data.composerError }),
          ])
        );
      }

      const userAccount = String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim();
      const isBacklog = Boolean(ticket && ticket.statusBucket === 'backlog');
      const curInput = normalizeContractId(state.contractInput || '');
      const inputMatches = Boolean(curInput && expectedContract && curInput === expectedContract);
      const hasSyncedDraft = Boolean(
        expectedTicketKey &&
          state.maintAppointmentDraft &&
          state.maintAppointmentDraft.ticketKey === expectedTicketKey
      );

      if (!userAccount) {
        blocks.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', { text: 'Thiếu tài khoản nhân viên (UserName) nên tạm khóa xem trước Tích hẹn.' }),
          ])
        );
      } else if (!isBacklog) {
        blocks.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', { text: 'Phiếu không ở trạng thái tồn (Backlog) — chỉ xem múi hẹn, tạm khóa xem trước.' }),
          ])
        );
      }
      if (data.reasonCatalogMissing) {
        blocks.push(
          el('div', { className: 'ri-field-hint', text: 'Chưa thấy danh mục Lý do chuyển hẹn — mặc định Không chọn (0).' })
        );
      }

      const canCompose = Boolean(
        !data.composerError &&
          userAccount &&
          isBacklog &&
          inputMatches &&
          hasSyncedDraft
      );
      const draft = hasSyncedDraft
        ? state.maintAppointmentDraft
        : {
            ticketKey: expectedTicketKey,
            appointmentDate: String(data.appointmentDate || ''),
            timezone: '',
            causeId: '',
          };

      const computeCanCompose = () => {
        const curContract = state.maintContract;
        const curTicket = state.maintTicket;
        const curData = state.maintLookupData ? state.maintLookupData.appointment_tick : null;
        if (!curContract || !curTicket || !curData || curData.composerError) return false;
        const curUser = String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim();
        return Boolean(
          curUser &&
            curTicket.statusBucket === 'backlog' &&
            normalizeContractId(state.contractInput || '') === expectedContract &&
            state.maintAppointmentDraft &&
            state.maintAppointmentDraft.ticketKey === expectedTicketKey
        );
      };

      const stillSameApptCtx = ({ requireCompose = true } = {}) =>
        Boolean(
          !isAnyTicketWriteBusy() &&
            !state.maintLoading &&
            !state.maintLookupLoading &&
            state.confirmAction &&
            state.confirmAction.id === 'maint_ticket' &&
            (Number(state.confirmGeneration) || 0) === expectedGen &&
            (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
            (Number(state.maintLookupSeq) || 0) === expectedLookupSeq &&
            maintAppointmentComposerRenderSeq === expectedComposerSeq &&
            state.maintTab === 'lookup' &&
            state.maintLookupKind === 'appointment_tick' &&
            state.maintContract &&
            normalizeContractId(state.maintContract.contract || '') === expectedContract &&
            ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
            state.maintTicket &&
            ticketSafetyParseStrictInt(state.maintTicket.supId) === expectedSupId &&
            ticketSafetyParseStrictInt(state.maintTicket.objId) === expectedObjId &&
            (!requireCompose || computeCanCompose())
        );

      const dateInput = el('input', {
        type: 'date',
        className: 'ri-confirm-input',
        id: 'ri-maint-appt-date',
        disabled: isBusy || !userAccount,
        value: draft.appointmentDate || '',
      });
      dateInput.value = draft.appointmentDate || '';
      dateInput.addEventListener('change', (e) => {
        if (!stillSameApptCtx({ requireCompose: false })) return;
        const nextDate = String(e.target.value || '').trim();
        state.maintAppointmentPreview = null;
        state.maintAppointmentPreviewError = '';
        if (!nextDate) return;
        loadMaintLookupSection('appointment_tick', { forceReload: true, appointmentDate: nextDate });
      });

      const reasonOpts = Array.isArray(data.reasonOptions) ? data.reasonOptions : [];
      const causeSelect = el(
        'select',
        {
          className: 'ri-confirm-input',
          id: 'ri-maint-appt-cause',
          disabled: isBusy || !canCompose,
        },
        [
          el('option', { value: '', text: '-- Chọn lý do chuyển hẹn (mặc định 0) --' }),
          ...reasonOpts.map((opt) =>
            el('option', {
              value: String(opt.value),
              text: opt.title,
              selected: String(draft.causeId) === String(opt.value),
            })
          ),
        ]
      );
      causeSelect.value = String(draft.causeId || '');
      causeSelect.addEventListener('change', (e) => {
        if (!stillSameApptCtx()) return;
        state.maintAppointmentDraft = {
          ...state.maintAppointmentDraft,
          causeId: String(e.target.value || '').trim(),
        };
        state.maintAppointmentPreview = null;
        state.maintAppointmentPreviewError = '';
        renderConfirm();
      });

      const slots = Array.isArray(data.slots) ? data.slots : [];
      const slotListEl =
        slots.length === 0
          ? el('div', { className: 'ri-field-hint', text: 'Không có múi hẹn nào cho ngày đã chọn.' })
          : el(
              'div',
              { className: 'ri-history-list' },
              slots.map((slot, idx) => {
                const isSelectable = slot.abilityDesc === 1 || slot.abilityDesc === 0;
                const isRed = slot.abilityDesc === 0;
                const isPicked = Boolean(draft.timezone && draft.timezone === slot.timezone);
                const statusLabel = slot.abilityDesc === 1
                  ? 'Khả dụng'
                  : isRed
                  ? 'Múi đỏ (chọn thêm múi xanh 4 ngày)'
                  : `Đang khóa (${slot.abilityDesc})`;
                return el('div', { className: 'ri-history-card' }, [
                  el('div', {
                    className: 'ri-history-macs',
                    text: `${slot.timezone} • ${statusLabel}`,
                  }),
                  el('div', {
                    className: 'ri-history-meta',
                    text: `Số HĐ: ${slot.timeCount} • Năng lực: ${slot.timezoneAbility}${slot.reason ? ` • ${slot.reason}` : ''}`,
                  }),
                  el('div', { className: 'ri-result-actions' }, [
                    el('button', {
                      type: 'button',
                      id: `ri-maint-appt-slot-${idx}`,
                      className: isPicked ? 'ri-primary-btn' : 'ri-secondary-btn',
                      disabled: isBusy || !canCompose || !isSelectable,
                      text: isPicked
                        ? isRed
                          ? 'Đã chọn múi đỏ'
                          : 'Đã chọn múi này'
                        : isSelectable
                        ? isRed
                          ? 'Chọn múi đỏ'
                          : 'Chọn múi này'
                        : 'Không khả dụng',
                      onClick: () => {
                        if (!stillSameApptCtx() || !isSelectable) return;
                        state.maintAppointmentDraft = {
                          ...state.maintAppointmentDraft,
                          timezone: slot.timezone,
                          blue2Slot: null,
                        };
                        state.maintAppointmentPreview = null;
                        state.maintAppointmentPreviewError = '';
                        if (isRed) {
                          loadMaintAppointment4DaysSlots();
                        } else {
                          state.maintAppointment4DaysLoading = false;
                          state.maintAppointment4DaysError = '';
                          state.maintAppointment4DaysSlots = [];
                          renderConfirm();
                        }
                      },
                    }),
                  ]),
                ]);
              })
            );

      const pickedSlotObj = slots.find((s) => s && s.timezone === draft.timezone) || null;
      const blue2Blocks = [];
      if (pickedSlotObj && pickedSlotObj.abilityDesc === 0) {
        if (state.maintAppointment4DaysLoading) {
          blue2Blocks.push(
            el('div', { className: 'ri-sheet-status is-loading' }, [
              el('span', { className: 'ri-spinner' }),
              el('span', { text: 'Đang tải múi xanh 4 ngày (Blue2)…' }),
            ])
          );
        } else if (state.maintAppointment4DaysError) {
          blue2Blocks.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', { text: state.maintAppointment4DaysError }),
            ])
          );
        }
        const b2Slots = Array.isArray(state.maintAppointment4DaysSlots)
          ? state.maintAppointment4DaysSlots
          : [];
        if (b2Slots.length > 0) {
          blue2Blocks.push(
            el('div', { className: 'ri-confirm-label', text: 'Chọn múi xanh 4 ngày song song (Blue2)' }),
            el(
              'div',
              { className: 'ri-history-list' },
              b2Slots.map((b2, bIdx) => {
                const pickedB2 =
                  draft.blue2Slot &&
                  draft.blue2Slot.date === b2.date &&
                  draft.blue2Slot.timezone === b2.timezone;
                return el('div', { className: 'ri-history-card' }, [
                  el('div', {
                    className: 'ri-history-macs',
                    text: `${b2.date} • ${b2.timezone}`,
                  }),
                  el('div', { className: 'ri-result-actions' }, [
                    el('button', {
                      type: 'button',
                      id: `ri-maint-appt-blue2-${bIdx}`,
                      className: pickedB2 ? 'ri-primary-btn' : 'ri-secondary-btn',
                      disabled: isBusy || !canCompose,
                      text: pickedB2 ? 'Đã chọn Blue2' : 'Chọn Blue2',
                      onClick: () => {
                        if (!stillSameApptCtx()) return;
                        state.maintAppointmentDraft = {
                          ...state.maintAppointmentDraft,
                          blue2Slot: { ...b2 },
                        };
                        state.maintAppointmentPreview = null;
                        state.maintAppointmentPreviewError = '';
                        renderConfirm();
                      },
                    }),
                  ]),
                ]);
              })
            )
          );
        }
      }

      const feedbackContainer = el('div', {
        className: 'ri-maint-appt-feedback',
        id: 'ri-maint-appt-feedback',
      });

      blocks.push(
        el('div', { className: 'ri-confirm-input-wrap' }, [
          el('div', {
            className: 'ri-confirm-label',
            text: `Tích hẹn bảo trì (Múi 1 ngày: ${data.appointmentDateDisplay || draft.appointmentDate || '—'})`,
          }),
          el('label', { className: 'ri-confirm-label', for: 'ri-maint-appt-date', text: 'Ngày hẹn bảo trì' }),
          dateInput,
          el('label', { className: 'ri-confirm-label', for: 'ri-maint-appt-cause', text: 'Lý do chuyển hẹn' }),
          causeSelect,
          el('div', { className: 'ri-confirm-label', text: 'Danh sách múi hẹn' }),
          slotListEl,
          ...blue2Blocks,
          el('div', { className: 'ri-result-actions' }, [
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              disabled: isBusy || !canCompose,
              text: 'Xem trước payload',
              onClick: () => {
                if (!stillSameApptCtx()) return;
                handleMaintPreviewAppointment();
              },
            }),
            buildSheetArmedConfirmRow({
              armKey: 'update_appointment',
              idleLabel: 'Gửi tích hẹn lên FOX-ERP',
              idleClass: 'ri-primary-btn',
              confirmLabel: 'Xác nhận tích hẹn',
              busyKey: 'update_appointment',
              armedField: 'maintArmedAction',
              busyField: 'maintBusyKey',
              disabled: isBusy || !canCompose,
              title: 'Gửi Tích hẹn 1 lần lên FOX-ERP và đọc lại múi hẹn đối chiếu.',
              onConfirm: handleMaintSendAppointment,
            }),
          ]),
          el('div', {
            className: 'ri-field-hint',
            text: 'Xác nhận 2 bước, gửi 1 lần và tự đọc lại múi hẹn/lịch sử. Nếu chọn múi đỏ cần chọn thêm 1 múi xanh 4 ngày (Blue2).',
          }),
        ])
      );

      const preview = state.maintAppointmentPreview;
      const draftB2 = draft.blue2Slot || null;
      const previewMatchesCurrent = Boolean(
        canCompose &&
          !isBusy &&
          !state.maintLookupLoading &&
          preview &&
          preview.status === 'ok' &&
          preview.payload &&
          hasSyncedDraft &&
          inputMatches &&
          normalizeContractId(preview.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(preview.objId) === expectedObjId &&
          ticketSafetyParseStrictInt(preview.supId) === expectedSupId &&
          String(preview.appointmentDate || '') === String(draft.appointmentDate || '') &&
          String(preview.timezone || '') === String(draft.timezone || '') &&
          String(preview.payload.TimezoneBlue2 || '') === String((draftB2 && draftB2.timezone) || '') &&
          String(preview.payload.AppointmentDateBlue2 || '') === String((draftB2 && draftB2.date) || '') &&
          ticketSafetyParseStrictInt(preview.causeValue) === (ticketSafetyParseStrictInt(draft.causeId) || 0) &&
          String(preview.payload.LogonUser || '') === userAccount
      );
      if (preview && !previewMatchesCurrent) {
        state.maintAppointmentPreview = null;
      }
      if (state.maintAppointmentPreviewError) {
        feedbackContainer.appendChild(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.maintAppointmentPreviewError }),
          ])
        );
      }
      if (previewMatchesCurrent) {
        feedbackContainer.appendChild(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'info' }, [
            el('div', { className: 'ri-history-macs', text: preview.message }),
            buildSheetKvList([
              ['Hợp đồng', preview.contract],
              ['Ngày hẹn', preview.appointmentDateDisplay],
              ['Múi hẹn', preview.timezone],
              ['Lý do chuyển hẹn', `${preview.causeTitle} (${preview.causeValue})`],
              ['Đơn vị / Block', [preview.subTeamPartner, preview.subTeamBlockName].filter(Boolean).join(' • ') || '—'],
              ['LogonUser', preview.payload.LogonUser],
              ['Trạng thái gửi', 'Chưa gửi FOX-ERP (chỉ xem trước)'],
            ]),
          ])
        );
      }
      blocks.push(feedbackContainer);

      return el('div', { className: 'ri-confirm-section' }, blocks);
    }

    /**
     * Dựng khu vực Ưu tiên BT: đọc năng lực ưu tiên đối tác + xem trước cục bộ phiếu tồn (luôn khóa gửi thật).
     */
    function buildMaintPriorityLookupSection(data, { isBusy, contract, ticket }) {
      maintPriorityComposerRenderSeq += 1;
      const expectedComposerSeq = maintPriorityComposerRenderSeq;
      if (!data) {
        state.maintPriorityPreview = null;
        return el('div', { className: 'ri-sheet-status' }, [
          el('div', { text: 'Chưa có dữ liệu năng lực Ưu tiên bảo trì.' }),
        ]);
      }
      if (data.composerError || !data.item) {
        state.maintPriorityPreview = null;
      }

      const blocks = [];
      const item = data.item || null;
      if (item) {
        blocks.push(
          el('div', { className: 'ri-history-card' }, [
            el('div', { className: 'ri-history-macs', text: 'Thông tin năng lực ưu tiên đối tác (Chỉ đọc)' }),
            buildSheetKvList([
              ['Đối tác', item.infDivName || String(item.partner || '—')],
              ['Năng lực đã cập nhật', String(item.quotaPriorityUsed)],
              ['Năng lực tối đa', String(item.quotaPriorityTotal)],
              ['Đã phân xử lý', `${item.quotaHandleAssignUsed} / ${item.quotaHandleAssignUsedTotal}`],
              ['DeptId', String(item.deptId)],
            ]),
          ])
        );
      }

      if (data.composerError) {
        blocks.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', { text: data.composerError }),
          ])
        );
      }

      const expectedContract = normalizeContractId((contract && contract.contract) || '');
      const expectedObjId = ticketSafetyParseStrictInt(contract && contract.objId) || 0;
      const expectedSupId = ticketSafetyParseStrictInt(ticket && ticket.supId) || 0;
      const expectedDeptId = ticketSafetyParseStrictInt(ticket && (ticket.deptId ?? (ticket.raw && ticket.raw.DeptId))) || 0;
      const expectedGen = Number(state.confirmGeneration) || 0;
      const expectedReqSeq = Number(state.maintReqSeq) || 0;
      const expectedLookupSeq = Number(state.maintLookupSeq) || 0;
      const userAccount = String((state.maintUserInfo && state.maintUserInfo.UserName) || '').trim();
      const isBacklog = maintIsFinalStatusInBacklogs(ticket && ticket.finalStatus, state.maintTicketStatusCfg && state.maintTicketStatusCfg.Backlogs);
      const curInput = normalizeContractId(state.contractInput || '');
      const inputMatches = Boolean(curInput && expectedContract && curInput === expectedContract);

      if (!userAccount) {
        blocks.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', { text: 'Thiếu tài khoản nhân viên (UserName) nên tạm khóa xem trước Ưu tiên.' }),
          ])
        );
      } else if (!isBacklog) {
        blocks.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', { text: 'Chỉ hỗ trợ xem trước Ưu tiên cho phiếu ở trạng thái tồn (Backlog).' }),
          ])
        );
      }

      const canCompose = Boolean(
        item &&
          !data.composerError &&
          userAccount &&
          isBacklog &&
          inputMatches &&
          expectedDeptId > 0 &&
          ticketSafetyParseStrictInt(item.deptId) === expectedDeptId
      );

      const stillSamePriorityCtx = () =>
        Boolean(
          !isAnyTicketWriteBusy() &&
            !state.maintLoading &&
            !state.maintLookupLoading &&
            state.confirmAction &&
            state.confirmAction.id === 'maint_ticket' &&
            (Number(state.confirmGeneration) || 0) === expectedGen &&
            (Number(state.maintReqSeq) || 0) === expectedReqSeq &&
            (Number(state.maintLookupSeq) || 0) === expectedLookupSeq &&
            maintPriorityComposerRenderSeq === expectedComposerSeq &&
            state.maintTab === 'lookup' &&
            state.maintLookupKind === 'priority' &&
            state.maintContract &&
            normalizeContractId(state.maintContract.contract || '') === expectedContract &&
            ticketSafetyParseStrictInt(state.maintContract.objId) === expectedObjId &&
            state.maintTicket &&
            ticketSafetyParseStrictInt(state.maintTicket.supId) === expectedSupId &&
            ticketSafetyParseStrictInt(state.maintTicket.objId) === expectedObjId &&
            normalizeContractId(state.contractInput || '') === expectedContract &&
            maintIsFinalStatusInBacklogs(state.maintTicket.finalStatus, state.maintTicketStatusCfg && state.maintTicketStatusCfg.Backlogs)
        );

      blocks.push(
        el('div', { className: 'ri-confirm-input-wrap' }, [
          el('div', { className: 'ri-confirm-label', text: 'Ưu tiên phân công' }),
          el('div', { className: 'ri-result-actions' }, [
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              disabled: isBusy || !canCompose,
              text: 'Xem trước payload',
              onClick: () => {
                if (!stillSamePriorityCtx()) return;
                handleMaintPreviewPriority();
              },
            }),
            buildSheetArmedConfirmRow({
              armKey: 'update_priority',
              idleLabel: 'Gửi ưu tiên lên FOX-ERP',
              idleClass: 'ri-primary-btn',
              confirmLabel: 'Xác nhận ưu tiên',
              busyKey: 'update_priority',
              armedField: 'maintArmedAction',
              busyField: 'maintBusyKey',
              disabled: isBusy || !canCompose,
              title: 'Kiểm tra trạng thái tồn live (get-info-by-supid), gửi Ưu tiên 1 lần và đọc lại UrgentNew=4.',
              onConfirm: handleMaintSendPriority,
            }),
          ]),
          el('div', {
            className: 'ri-field-hint',
            text: 'Xác nhận 2 bước: tự kiểm tra phiếu tồn live qua get-info-by-supid, gửi 1 lần và đối chiếu UrgentNew=4.',
          }),
        ])
      );

      const feedbackContainer = el('div', {
        className: 'ri-maint-priority-feedback',
        id: 'ri-maint-priority-feedback',
      });
      const preview = state.maintPriorityPreview;
      const previewMatchesCurrent = Boolean(
        canCompose &&
          !isBusy &&
          !state.maintLookupLoading &&
          preview &&
          preview.status === 'ok' &&
          preview.payload &&
          inputMatches &&
          normalizeContractId(preview.contract || '') === expectedContract &&
          ticketSafetyParseStrictInt(preview.objId) === expectedObjId &&
          ticketSafetyParseStrictInt(preview.supId) === expectedSupId &&
          ticketSafetyParseStrictInt(preview.deptId) === expectedDeptId &&
          String(preview.payload.LoginUser || '') === userAccount
      );
      if (preview && !previewMatchesCurrent) {
        state.maintPriorityPreview = null;
      }
      if (state.maintPriorityPreviewError) {
        feedbackContainer.appendChild(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.maintPriorityPreviewError }),
          ])
        );
      }
      if (previewMatchesCurrent) {
        feedbackContainer.appendChild(
          el('div', { className: 'ri-sheet-status', 'data-tone': preview.quotaWarning ? 'warn' : 'info' }, [
            el('div', { className: 'ri-history-macs', text: preview.message }),
            preview.quotaWarning ? el('div', { text: preview.quotaWarning }) : null,
            buildSheetKvList([
              ['Hợp đồng', preview.contract],
              ['Đối tác', preview.infDivName || '—'],
              ['Năng lực ưu tiên', `${preview.quotaPriorityUsed} / ${preview.quotaPriorityTotal}`],
              ['DeptId', String(preview.deptId)],
              ['LoginUser', preview.payload.LoginUser],
              ['Trạng thái gửi', 'Chưa gửi FOX-ERP (chỉ xem trước)'],
            ]),
          ])
        );
      }
      blocks.push(feedbackContainer);

      return el('div', { className: 'ri-confirm-section' }, blocks);
    }

    function buildSheetArmedConfirmRow({
      armedField = 'deployArmedAction',
      busyField = 'deployBusyAction',
      armKey,
      idleLabel,
      idleClass = 'ri-danger-btn',
      confirmLabel,
      busyKey,
      disabled = false,
      title = '',
      onConfirm,
    }) {
      const busyVal = String(state[busyField] || '');
      const isRowBusy = Boolean(busyVal) || isAnyTicketWriteBusy();
      const isLocked = isRowBusy || Boolean(disabled);
      if (state[armedField] === armKey && !disabled) {
        return el('div', { className: 'ri-result-actions' }, [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            disabled: isRowBusy,
            text: 'Hủy',
            onClick: () => {
              state[armedField] = '';
              renderConfirm();
            },
          }),
          el('button', {
            type: 'button',
            className: idleClass,
            disabled: isLocked,
            ...(title ? { title } : {}),
            text: busyVal === busyKey ? 'Đang gửi…' : confirmLabel,
            onClick: onConfirm,
          }),
        ]);
      }
      return el('button', {
        type: 'button',
        className: idleClass,
        disabled: isLocked,
        ...(title ? { title } : {}),
        text: busyVal === busyKey ? 'Đang xử lý…' : idleLabel,
        onClick: () => {
          if (isLocked) return;
          state[armedField] = armKey;
          renderConfirm();
        },
      });
    }

    const ticketBodyStartIdx = sheetParts.length;

    function buildByPassStatusAndReasonFields({
      typeId,
      reasonId,
      typeLabel,
      currentType,
      currentContent,
      onTypeChange,
      onReasonChange,
    }) {
      const typeSelect = el('select', { className: 'ri-select', id: typeId });
      for (const opt of BYPASS_TYPE_OPTIONS) {
        const o = el('option', { value: opt.value, text: opt.label });
        if (opt.value === currentType) o.selected = true;
        typeSelect.appendChild(o);
      }
      typeSelect.value = currentType;

      const reasonSelect = el('select', { className: 'ri-select', id: reasonId });
      const reasonWrap = el('div', { className: 'ri-confirm-input-wrap' }, [
        el('label', { className: 'ri-confirm-label', for: reasonId, text: 'Lý do ByPass' }),
        reasonSelect,
      ]);

      function populateReasons(selType, selReason) {
        const reasons = BYPASS_REASON_BY_TYPE[selType] || [];
        reasonSelect.textContent = '';
        if (reasons.length === 0) {
          reasonWrap.style.display = 'none';
          return '';
        }
        reasonWrap.style.display = '';
        reasonSelect.appendChild(el('option', { value: '', text: '-- Chọn lý do ByPass --' }));
        let matched = '';
        for (const r of reasons) {
          const o = el('option', { value: r.value, text: r.label });
          if (r.value === selReason) {
            o.selected = true;
            matched = r.value;
          }
          reasonSelect.appendChild(o);
        }
        if (!matched && selReason) {
          const extra = el('option', { value: selReason, text: selReason });
          extra.selected = true;
          reasonSelect.appendChild(extra);
          matched = selReason;
        }
        reasonSelect.value = matched;
        return matched;
      }

      const resolvedReason = populateReasons(currentType, currentContent);
      if (resolvedReason !== currentContent) {
        onReasonChange(resolvedReason, true);
      }

      typeSelect.addEventListener('change', (e) => {
        const nextType = e.target.value;
        const nextReason = populateReasons(nextType, '');
        onTypeChange(nextType, nextReason);
      });
      reasonSelect.addEventListener('change', (e) => {
        onReasonChange(e.target.value, false);
      });

      return {
        typeWrap: el('div', { className: 'ri-confirm-input-wrap' }, [
          el('label', { className: 'ri-confirm-label', for: typeId, text: typeLabel }),
          typeSelect,
        ]),
        reasonWrap,
      };
    }

    if (isInsideModem) {
      if (state.modemLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', { text: `Đang đọc MAC Modem đang chạy của ${contractId}…` }),
          ])
        );
        confirmBtn.disabled = true;
      } else if (state.modemError) {
        const errActions = [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Thử tải lại',
            onClick: () => loadModemInfoForModal(contractId),
          }),
        ];
        if (state.modemLoginUrl && /iam|hết hạn/i.test(state.modemError)) {
          errActions.push(
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Đăng nhập IAM',
              onClick: () => {
                openPortalCleanLogin('inside', {
                  fallbackUrl: state.modemLoginUrl,
                  title: 'Đăng nhập Inside (IAM)',
                  clearIamIdentity: false,
                });
              },
            })
          );
        }
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.modemError }),
            el('div', { className: 'ri-result-actions' }, errActions),
          ])
        );
        confirmBtn.disabled = true;
      } else {
        const info = state.modemInfo || {};
        const currentRunning = info.macAddress ? String(info.macAddress).trim() : '';
        const metaPieces = [];
        if (info.objID) metaPieces.push(`ObjID: ${info.objID}`);
        if (info.accountName) metaPieces.push(`Tên truy nhập: ${info.accountName}`);

        sheetParts.push(
          el('div', { className: 'ri-modem-info' }, [
            el('div', { className: 'ri-inline-head' }, [
              el('span', { className: 'ri-confirm-label', text: 'MAC Modem đang chạy trên Inside' }),
              el('button', {
                type: 'button',
                className: 'ri-text-btn',
                text: 'Tải lại',
                onClick: () => loadModemInfoForModal(contractId),
              }),
            ]),
            el('div', {
              className: 'ri-modem-mac',
              text: currentRunning || '(Đang trống — chưa giữ MAC)',
            }),
            metaPieces.length > 0
              ? el('div', { className: 'ri-box-sub', text: metaPieces.join(' • ') })
              : null,
          ])
        );

        const macInput = el('input', {
          type: 'text',
          className: 'ri-confirm-input',
          id: 'ri-confirm-new-mac',
          placeholder: 'Xóa hết để Reset trắng MAC, hoặc nhập MAC mới',
          autocomplete: 'off',
          spellcheck: 'false',
          value: state.confirmNewMac,
        });
        macInput.value = state.confirmNewMac;

        const clearMacBtn = el('button', {
          type: 'button',
          className: 'ri-input-tool',
          text: 'Xóa trắng',
        });

        const hintEl = el('div', { className: 'ri-field-hint' });

        function syncModemUi() {
          const curNorm = currentRunning.replace(/[\s:-]+/g, '').toUpperCase();
          const entered = String(state.confirmNewMac || '').trim();
          const enteredNorm = entered.replace(/[\s:-]+/g, '').toUpperCase();

          if (!entered) {
            hintEl.textContent = currentRunning
              ? 'Đã xóa hết ký tự — bấm "Xác nhận Reset trắng MAC" để modem nhận lại MAC mới.'
              : 'Ô nhập đang trống — bấm "Xác nhận Reset trắng MAC" để gửi lệnh reset.';
            hintEl.dataset.state = 'ok';
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Xác nhận Reset trắng MAC';
          } else if (currentRunning && enteredNorm === curNorm) {
            hintEl.textContent =
              'MAC trong ô đang trùng với MAC đang chạy. Hãy bấm "Xóa trắng" hoặc xóa hết ký tự để Reset.';
            hintEl.dataset.state = 'warn';
            confirmBtn.disabled = true;
            confirmBtn.textContent = 'Hãy xóa trắng để Reset MAC';
          } else {
            hintEl.textContent = `Sẽ đổi MAC Modem sang: ${entered}`;
            hintEl.dataset.state = 'ok';
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Xác nhận đổi MAC Modem';
          }
        }

        macInput.addEventListener('input', (e) => {
          state.confirmNewMac = e.target.value;
          syncModemUi();
        });

        clearMacBtn.addEventListener('click', () => {
          state.confirmNewMac = '';
          macInput.value = '';
          macInput.focus();
          syncModemUi();
        });

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('label', {
              className: 'ri-confirm-label',
              for: 'ri-confirm-new-mac',
              text: 'MAC Modem gửi lên (xóa hết ký tự để Reset trắng)',
            }),
            el('div', { className: 'ri-contract-row' }, [macInput, clearMacBtn]),
            hintEl,
          ])
        );

        syncModemUi();

        confirmBtn.addEventListener('click', () =>
          runConfirmedAction(act, {
            newMac: state.confirmNewMac,
            previousMac: currentRunning,
          })
        );
      }
    } else if (isInsideBox) {
      const logCountLabel = state.boxLogLoading ? '…' : String(state.boxLogs.length);
      sheetParts.push(
        el('div', { className: 'ri-confirm-input-wrap' }, [
          el('div', { className: 'ri-mode-row' }, [
            el('button', {
              type: 'button',
              className: `ri-mode-btn${state.boxTab === 'replace' ? ' is-active' : ''}`,
              text: 'Đổi MAC Box',
              onClick: () => {
                state.boxTab = 'replace';
                renderConfirm();
              },
            }),
            el('button', {
              type: 'button',
              className: `ri-mode-btn${state.boxTab === 'history' ? ' is-active' : ''}`,
              text: `Lịch sử Reset MAC (${logCountLabel})`,
              onClick: () => {
                state.boxTab = 'history';
                renderConfirm();
              },
            }),
          ]),
        ])
      );

      if (state.boxTab === 'history') {
        showConfirmBtn = false;
        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('div', { className: 'ri-inline-head' }, [
              el('span', { className: 'ri-confirm-label', text: 'Lịch sử hoán đổi / Reset MAC Box' }),
              el('button', {
                type: 'button',
                className: 'ri-text-btn',
                text: 'Tải lại lịch sử',
                onClick: () => reloadBoxLogsForModal(contractId),
              }),
            ]),
          ])
        );

        if (state.boxLogLoading) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status is-loading' }, [
              el('span', { className: 'ri-spinner' }),
              el('span', { text: `Đang tải lịch sử Reset MAC Box của ${contractId}…` }),
            ])
          );
        } else if (state.boxLogError) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
              el('div', { text: state.boxLogError }),
              el('div', { className: 'ri-result-actions' }, [
                el('button', {
                  type: 'button',
                  className: 'ri-secondary-btn',
                  text: 'Thử tải lại',
                  onClick: () => reloadBoxLogsForModal(contractId),
                }),
              ]),
            ])
          );
        } else if (state.boxLogs.length === 0) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status' }, [
              el('div', { text: `Chưa có lịch sử Reset MAC Box nào cho hợp đồng ${contractId}.` }),
            ])
          );
        } else {
          sheetParts.push(
            el(
              'div',
              { className: 'ri-history-list' },
              state.boxLogs.map((log) => {
                const macLine =
                  log.oldMac && log.newMac
                    ? `${log.oldMac} → ${log.newMac}`
                    : log.oldMac || log.newMac || 'Thao tác MAC Box';
                const metaParts = [];
                if (log.time) metaParts.push(log.time);
                if (log.actor) metaParts.push(`Thực hiện: ${log.actor}`);
                const cardParts = [
                  el('div', { className: 'ri-history-macs', text: macLine }),
                ];
                if (log.oldBoxType || log.newBoxType) {
                  cardParts.push(
                    el('div', {
                      className: 'ri-history-meta',
                      text: `Loại Box: ${log.oldBoxType || '—'} → ${log.newBoxType || '—'}`,
                    })
                  );
                }
                if (metaParts.length > 0) {
                  cardParts.push(
                    el('div', { className: 'ri-history-meta', text: metaParts.join(' • ') })
                  );
                }
                if (log.note) {
                  cardParts.push(el('div', { className: 'ri-history-meta', text: log.note }));
                }
                if (Array.isArray(log.extraFields) && log.extraFields.length > 0) {
                  cardParts.push(
                    el('div', {
                      className: 'ri-history-meta',
                      text: log.extraFields.map((f) => `${f.label}: ${f.value}`).join(' • '),
                    })
                  );
                }
                return el('div', { className: 'ri-history-card' }, cardParts);
              })
            )
          );
        }
      } else {
        confirmBtn.textContent = 'Xác nhận đổi MAC Box';

        if (state.boxLoading) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status is-loading' }, [
              el('span', { className: 'ri-spinner' }),
              el('span', { text: `Đang tải danh sách MAC Box của hợp đồng ${contractId}…` }),
            ])
          );
          confirmBtn.disabled = true;
        } else if (state.boxError) {
          const errActions = [
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Thử tải lại',
              onClick: () => loadBoxMacsForModal(contractId),
            }),
          ];
          if (state.boxLoginUrl && /iam|hết hạn/i.test(state.boxError)) {
            errActions.push(
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Đăng nhập IAM',
                onClick: () => {
                  openPortalCleanLogin('inside', {
                    fallbackUrl: state.boxLoginUrl,
                    title: 'Đăng nhập Inside (IAM)',
                    clearIamIdentity: false,
                  });
                },
              })
            );
          }
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
              el('div', { text: state.boxError }),
              el('div', { className: 'ri-result-actions' }, errActions),
            ])
          );
          confirmBtn.disabled = true;
        } else if (state.boxItems.length === 0) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: `Hợp đồng ${contractId} hiện chưa có MAC Box nào trên Replace MAC.`,
              }),
              el('div', { className: 'ri-result-actions' }, [
                el('button', {
                  type: 'button',
                  className: 'ri-secondary-btn',
                  text: 'Tải lại danh sách',
                  onClick: () => loadBoxMacsForModal(contractId),
                }),
              ]),
            ])
          );
          confirmBtn.disabled = true;
        } else {
          const listLabel =
            state.boxItems.length > 1
              ? `Hợp đồng có ${state.boxItems.length} Box — hãy chạm chọn MAC Box cần thay thế:`
              : 'MAC Box hiện tại trên hợp đồng:';

          const boxListEl = el(
            'div',
            { className: 'ri-box-list' },
            state.boxItems.map((item) => {
              const isSelected = state.boxSelectedMac === item.MAC;
              const subParts = [];
              if (item.IdContract) subParts.push(`IdContract: ${item.IdContract}`);
              if (item.Contract) subParts.push(`HĐ: ${item.Contract}`);
              return el(
                'button',
                {
                  type: 'button',
                  className: `ri-box-item${isSelected ? ' is-selected' : ''}`,
                  'aria-pressed': isSelected ? 'true' : 'false',
                  onClick: () => {
                    state.boxSelectedMac = item.MAC;
                    renderConfirm();
                  },
                },
                [
                  el('div', { className: 'ri-box-item-main' }, [
                    el('div', { className: 'ri-box-mac', text: item.MAC }),
                    subParts.length > 0
                      ? el('div', { className: 'ri-box-sub', text: subParts.join(' • ') })
                      : null,
                  ]),
                  el('span', {
                    className: 'ri-tab-badge',
                    text: isSelected ? 'Đang chọn' : 'Chọn',
                  }),
                ]
              );
            })
          );

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', { className: 'ri-confirm-label', text: listLabel }),
                el('button', {
                  type: 'button',
                  className: 'ri-text-btn',
                  text: 'Tải lại',
                  onClick: () => loadBoxMacsForModal(contractId),
                }),
              ]),
              boxListEl,
            ])
          );

          const macInput = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-box-new-mac',
            placeholder: 'Ví dụ: AABBCCDDEEFF hoặc FBOX001122334455',
            autocomplete: 'off',
            spellcheck: 'false',
            value: state.boxNewMac,
          });
          macInput.value = state.boxNewMac;

          const hintEl = el('div', { className: 'ri-field-hint' });

          function syncBoxUi() {
            const trimmed = String(state.boxNewMac || '').trim();
            const macCheck = trimmed ? validateBoxNewMac(trimmed) : null;
            if (!trimmed) {
              hintEl.textContent =
                'Nhập 12 ký tự (không gồm FBOX) hoặc 16 ký tự (bắt đầu bằng FBOX).';
              hintEl.dataset.state = 'neutral';
            } else if (macCheck.valid) {
              hintEl.textContent = `Hợp lệ: ${macCheck.value} (${macCheck.value.length} ký tự)`;
              hintEl.dataset.state = 'ok';
            } else {
              hintEl.textContent = macCheck.error;
              hintEl.dataset.state = 'error';
            }
            confirmBtn.disabled =
              !state.boxSelectedMac || !macCheck || !macCheck.valid;
          }

          macInput.addEventListener('input', (e) => {
            state.boxNewMac = e.target.value;
            syncBoxUi();
          });

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', {
                className: 'ri-confirm-label',
                for: 'ri-box-new-mac',
                text: 'MAC Box mới (bắt buộc 12 hoặc 16 ký tự)',
              }),
              macInput,
              hintEl,
            ])
          );

          syncBoxUi();

          confirmBtn.addEventListener('click', () => {
            const selectedItem =
              state.boxItems.find((x) => x.MAC === state.boxSelectedMac) || {};
            runConfirmedAction(act, {
              oldMac: state.boxSelectedMac,
              idContract:
                selectedItem.IdContract || (cached && cached.objID ? String(cached.objID) : ''),
              newMac: state.boxNewMac,
            });
          });
        }
      }
    } else if (isInsideKill) {
      showConfirmBtn = false;

      sheetParts.push(
        el('div', { className: 'ri-confirm-input-wrap' }, [
          el('div', { className: 'ri-inline-head' }, [
            el('span', { className: 'ri-confirm-label', text: 'Danh sách phiên đang online' }),
            el('button', {
              type: 'button',
              className: 'ri-text-btn',
              text: 'Tải lại phiên',
              onClick: () => loadKillSessionsForModal(contractId),
            }),
          ]),
        ])
      );

      if (state.killLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', { text: `Đang tìm phiên đang chạy của hợp đồng ${contractId}…` }),
          ])
        );
      } else if (state.killError) {
        const errActions = [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Thử tải lại',
            onClick: () => loadKillSessionsForModal(contractId),
          }),
        ];
        if (state.killLoginUrl && /iam|hết hạn/i.test(state.killError)) {
          errActions.push(
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Đăng nhập IAM',
              onClick: () => {
                openPortalCleanLogin('inside', {
                  fallbackUrl: state.killLoginUrl,
                  title: 'Đăng nhập Inside (IAM)',
                  clearIamIdentity: false,
                });
              },
            })
          );
        }
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.killError }),
            el('div', { className: 'ri-result-actions' }, errActions),
          ])
        );
      } else if (state.killSessions.length === 0) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status' }, [
            el('div', {
              text: `Hợp đồng ${contractId} hiện không có phiên nào đang giữ trên Kill Session.`,
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Kiểm tra lại',
                onClick: () => loadKillSessionsForModal(contractId),
              }),
            ]),
          ])
        );
      } else {
        sheetParts.push(
          el(
            'div',
            { className: 'ri-session-list' },
            state.killSessions.map((sess, idx) => {
              const rowKey = sess.objID || sess.ipAddress || String(idx);
              const isArmed = state.killArmedObjId === rowKey;
              const infoLines = [];
              if (sess.nasName) infoLines.push(`BRAS / NAS: ${sess.nasName}`);
              const accParts = [];
              if (sess.name) accParts.push(`Tên truy nhập: ${sess.name}`);
              if (sess.objID) accParts.push(`ObjID: ${sess.objID}`);
              if (accParts.length > 0) infoLines.push(accParts.join(' • '));
              const timeParts = [];
              if (sess.callerId) timeParts.push(`MAC: ${sess.callerId}`);
              if (sess.date) timeParts.push(`Bắt đầu: ${sess.date}`);
              if (timeParts.length > 0) infoLines.push(timeParts.join(' • '));

              const actionRow = isArmed
                ? el('div', { className: 'ri-session-actions' }, [
                    el('button', {
                      type: 'button',
                      className: 'ri-secondary-btn',
                      text: 'Hủy',
                      onClick: () => {
                        state.killArmedObjId = '';
                        renderConfirm();
                      },
                    }),
                    el('button', {
                      type: 'button',
                      className: 'ri-danger-btn',
                      text: `Xác nhận Kill ${sess.ipAddress || 'phiên này'}`,
                      onClick: () =>
                        runConfirmedAction(act, {
                          objID: sess.objID,
                          ipAddress: sess.ipAddress,
                          nasName: sess.nasName,
                          sessionName: sess.name,
                        }),
                    }),
                  ])
                : el('div', { className: 'ri-session-actions' }, [
                    el('button', {
                      type: 'button',
                      className: 'ri-danger-btn ri-session-kill-btn',
                      text: 'Kill phiên này',
                      onClick: () => {
                        state.killArmedObjId = rowKey;
                        renderConfirm();
                      },
                    }),
                  ]);

              return el('div', { className: 'ri-session-card' }, [
                el('div', {
                  className: 'ri-session-ip',
                  text: sess.ipAddress ? `IP đang chạy: ${sess.ipAddress}` : 'Phiên đang giữ (chưa rõ IP)',
                }),
                ...infoLines.map((line) => el('div', { className: 'ri-session-meta', text: line })),
                actionRow,
              ]);
            })
          )
        );
      }
    } else if (isInsideBypass) {
      const manageCountLabel = state.bypassLoading ? '…' : String(state.bypassRows.length);
      sheetParts.push(
        el('div', { className: 'ri-confirm-input-wrap' }, [
          el('div', { className: 'ri-mode-row' }, [
            el('button', {
              type: 'button',
              className: `ri-mode-btn${state.bypassTab === 'create' ? ' is-active' : ''}`,
              text: 'Thêm mới ByPass',
              onClick: () => {
                state.bypassTab = 'create';
                renderConfirm();
              },
            }),
            el('button', {
              type: 'button',
              className: `ri-mode-btn${state.bypassTab === 'manage' ? ' is-active' : ''}`,
              text: `Tra cứu / Sửa (${manageCountLabel})`,
              onClick: () => {
                state.bypassTab = 'manage';
                renderConfirm();
              },
            }),
          ]),
        ])
      );

      if (state.bypassMeta && state.bypassMeta.currentUser) {
        sheetParts.push(
          el('div', {
            className: 'ri-confirm-meta',
            text: `Tài khoản thao tác (AccLeaderByPass): ${state.bypassMeta.currentUser}`,
          })
        );
      }

      if (state.bypassLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', { text: 'Đang tải thông tin CheckList ByPass từ mvc.inside.fpt.net…' }),
          ])
        );
        confirmBtn.disabled = true;
      } else if (state.bypassError) {
        const errActions = [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Thử tải lại',
            onClick: () => loadInsideByPassModal(contractId),
          }),
        ];
        if (state.bypassLoginUrl && /iam|hết hạn/i.test(state.bypassError)) {
          errActions.push(
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Đăng nhập IAM',
              onClick: () => {
                openPortalCleanLogin('inside', {
                  fallbackUrl: state.bypassLoginUrl,
                  title: 'Đăng nhập Inside (IAM)',
                  clearIamIdentity: false,
                });
              },
            })
          );
        }
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.bypassError }),
            el('div', { className: 'ri-result-actions' }, errActions),
          ])
        );
        confirmBtn.disabled = true;
      } else if (state.bypassTab === 'create') {
        confirmBtn.textContent = 'Lưu ByPass mới';

        if (state.bypassMeta && state.bypassMeta.isInsert === false) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: 'Tài khoản hiện tại có thể không có quyền thêm mới ByPass (isInsert = False).',
              }),
            ])
          );
        }

        if (state.bypassRows.length > 0) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: `Tìm thấy ${state.bypassRows.length} bản ghi ByPass trong tháng này cho "${state.bypassSearchQuery}". Bạn có thể xem hoặc cập nhật tại tab Tra cứu / Sửa.`,
              }),
              el('div', { className: 'ri-result-actions' }, [
                el('button', {
                  type: 'button',
                  className: 'ri-secondary-btn',
                  text: `Mở Tra cứu / Sửa (${state.bypassRows.length})`,
                  onClick: () => {
                    state.bypassTab = 'manage';
                    renderConfirm();
                  },
                }),
              ]),
            ])
          );
        }

        const choiceSelect = el('select', { className: 'ri-select', id: 'ri-bypass-choice' });
        for (const opt of BYPASS_CHOICE_OPTIONS) {
          const o = el('option', { value: opt.value, text: opt.label });
          if (opt.value === state.bypassChoice) o.selected = true;
          choiceSelect.appendChild(o);
        }
        choiceSelect.value = state.bypassChoice;

        const targetInput = el('input', {
          type: 'text',
          className: 'ri-confirm-input',
          id: 'ri-bypass-contract',
          placeholder:
            state.bypassChoice === 'Tập điểm'
              ? 'Ví dụ: POP01.0001/FO'
              : 'Ví dụ: SGN123456',
          autocomplete: 'off',
          spellcheck: 'false',
          value: state.bypassContract,
        });
        targetInput.value = state.bypassContract;

        const accInput = el('input', {
          type: 'email',
          className: 'ri-confirm-input',
          id: 'ri-bypass-acc',
          placeholder: 'Ví dụ: ten.nvkt@fpt.com (bắt buộc có @)',
          autocomplete: 'off',
          spellcheck: 'false',
          value: state.bypassAcc,
        });
        accInput.value = state.bypassAcc;

        const accHint = el('div', { className: 'ri-field-hint' });
        const formHint = el('div', { className: 'ri-field-hint' });

        function syncBypassCreateUi() {
          const rawAcc = String(state.bypassAcc || '').trim();
          if (!rawAcc) {
            accHint.textContent = 'Check NVKT: Bắt buộc nhập email NV kỹ thuật (có ký tự @).';
            accHint.dataset.state = 'neutral';
          } else if (rawAcc.includes('@')) {
            accHint.textContent = `Check NVKT hợp lệ: ${rawAcc}`;
            accHint.dataset.state = 'ok';
          } else {
            accHint.textContent = 'Check NVKT: Định dạng mail chưa đúng (thiếu ký tự @).';
            accHint.dataset.state = 'error';
          }

          const v = validateByPassPayload({
            mode: 'create',
            choice: state.bypassChoice,
            contract: state.bypassContract,
            accByPass: state.bypassAcc,
            typeByPass: state.bypassType,
            contentByPass: state.bypassContent,
          });
          if (v.valid) {
            formHint.textContent = `Sẵn sàng lưu (${v.choice}: ${v.contract})`;
            formHint.dataset.state = 'ok';
            confirmBtn.disabled = false;
          } else {
            formHint.textContent = v.error;
            formHint.dataset.state = 'warn';
            confirmBtn.disabled = true;
          }
        }

        choiceSelect.addEventListener('change', (e) => {
          state.bypassChoice = e.target.value;
          targetInput.placeholder =
            state.bypassChoice === 'Tập điểm'
              ? 'Ví dụ: POP01.0001/FO'
              : 'Ví dụ: SGN123456';
          syncBypassCreateUi();
        });
        targetInput.addEventListener('input', (e) => {
          state.bypassContract = e.target.value;
          syncBypassCreateUi();
        });
        accInput.addEventListener('input', (e) => {
          state.bypassAcc = e.target.value;
          syncBypassCreateUi();
        });

        const { typeWrap, reasonWrap } = buildByPassStatusAndReasonFields({
          typeId: 'ri-bypass-type',
          reasonId: 'ri-bypass-reason',
          typeLabel: 'Tình trạng ByPass',
          currentType: state.bypassType,
          currentContent: state.bypassContent,
          onTypeChange: (nextType, nextReason) => {
            state.bypassType = nextType;
            state.bypassContent = nextReason;
            syncBypassCreateUi();
          },
          onReasonChange: (nextReason, quiet) => {
            state.bypassContent = nextReason;
            if (!quiet) syncBypassCreateUi();
          },
        });

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('label', { className: 'ri-confirm-label', for: 'ri-bypass-choice', text: 'Loại' }),
            choiceSelect,
          ]),
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('label', {
              className: 'ri-confirm-label',
              for: 'ri-bypass-contract',
              text: 'Số hợp đồng / Tập điểm',
            }),
            targetInput,
          ]),
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('label', {
              className: 'ri-confirm-label',
              for: 'ri-bypass-acc',
              text: 'Email nhân viên kỹ thuật',
            }),
            accInput,
            accHint,
          ]),
          typeWrap,
          reasonWrap,
          formHint
        );

        syncBypassCreateUi();

        confirmBtn.addEventListener('click', () => {
          runConfirmedAction(act, {
            mode: 'create',
            choice: state.bypassChoice,
            contract: state.bypassContract,
            accByPass: state.bypassAcc,
            typeByPass: state.bypassType,
            contentByPass: state.bypassContent,
            accLeaderByPass: (state.bypassMeta && state.bypassMeta.currentUser) || '',
          });
        });
      } else {
        const searchInput = el('input', {
          type: 'text',
          className: 'ri-confirm-input',
          id: 'ri-bypass-search',
          placeholder: 'Nhập Số HĐ hoặc Tập điểm để tìm…',
          autocomplete: 'off',
          spellcheck: 'false',
          value: state.bypassSearchQuery,
        });
        searchInput.value = state.bypassSearchQuery;
        searchInput.addEventListener('input', (e) => {
          state.bypassSearchQuery = e.target.value;
        });

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('label', {
              className: 'ri-confirm-label',
              for: 'ri-bypass-search',
              text: 'Tìm kiếm CheckList ByPass (trong tháng hiện tại)',
            }),
            el('div', { className: 'ri-contract-row' }, [
              searchInput,
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Tìm',
                onClick: () => runByPassSearchInModal(state.bypassSearchQuery),
              }),
            ]),
          ])
        );

        if (state.bypassRows.length === 0) {
          showConfirmBtn = false;
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: state.bypassSearchQuery
                  ? `Không tìm thấy bản ghi ByPass nào cho "${state.bypassSearchQuery}" trong tháng này.`
                  : 'Nhập Số hợp đồng hoặc Tập điểm rồi bấm "Tìm".',
              }),
            ])
          );
        } else {
          confirmBtn.textContent = 'Lưu cập nhật ByPass';
          const listEl = el(
            'div',
            { className: 'ri-box-list' },
            state.bypassRows.map((row, idx) => {
              const rowKey = getBypassRowKey(row, idx);
              const isSelected = state.bypassSelectedKey === rowKey;
              const subLines = [
                `Loại: ${row.flagByPassLabel || row.flagByPass || '—'}`,
                row.content ? `Lý do: ${row.content}` : '',
                `NVKT: ${row.accByPass || '—'}`,
                [
                  row.district ? `Quận: ${row.district}` : '',
                  row.accCreateByPass ? `Tạo: ${row.accCreateByPass}` : '',
                  row.date ? `Ngày tạo: ${row.date}` : '',
                  row.updateDate ? `Cập nhật: ${row.updateDate}` : '',
                ]
                  .filter(Boolean)
                  .join(' • '),
              ].filter(Boolean);

              return el(
                'button',
                {
                  type: 'button',
                  className: `ri-box-item${isSelected ? ' is-selected' : ''}`,
                  'aria-pressed': isSelected ? 'true' : 'false',
                  onClick: () => {
                    selectBypassRow(row, idx);
                    renderConfirm();
                  },
                },
                [
                  el('div', { className: 'ri-box-item-main' }, [
                    el('div', { className: 'ri-box-mac', text: row.contract || '—' }),
                    ...subLines.map((line) => el('div', { className: 'ri-box-sub', text: line })),
                  ]),
                  el('span', {
                    className: 'ri-tab-badge',
                    text: isSelected ? 'Đang sửa' : 'Chọn',
                  }),
                ]
              );
            })
          );

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', {
                  className: 'ri-confirm-label',
                  text: `Tìm được ${state.bypassRows.length} bản ghi ByPass`,
                }),
                el('button', {
                  type: 'button',
                  className: 'ri-text-btn',
                  text: 'Tải lại',
                  onClick: () => runByPassSearchInModal(state.bypassSearchQuery),
                }),
              ]),
              listEl,
            ])
          );

          const selectedRow =
            state.bypassRows.find((r, i) => getBypassRowKey(r, i) === state.bypassSelectedKey) ||
            state.bypassRows[0];

          const editAccInput = el('input', {
            type: 'email',
            className: 'ri-confirm-input',
            id: 'ri-bypass-edit-acc',
            placeholder: 'Email nhân viên kỹ thuật (có @)',
            autocomplete: 'off',
            spellcheck: 'false',
            value: state.bypassEditAcc,
          });
          editAccInput.value = state.bypassEditAcc;

          const editHint = el('div', { className: 'ri-field-hint' });

          function syncBypassUpdateUi() {
            const v = validateByPassPayload({
              mode: 'update',
              contract: selectedRow.contract,
              accByPass: state.bypassEditAcc,
              typeByPass: state.bypassEditType,
              contentByPass: state.bypassEditContent,
              oldAccByPass: selectedRow.accByPass,
              oldTypeByPass: selectedRow.flagByPass,
              oldContentByPass: selectedRow.content,
            });
            if (v.valid) {
              editHint.textContent = `Sẵn sàng cập nhật ${selectedRow.contract}`;
              editHint.dataset.state = 'ok';
              confirmBtn.disabled = false;
            } else {
              editHint.textContent = v.error;
              editHint.dataset.state = 'warn';
              confirmBtn.disabled = true;
            }
          }

          editAccInput.addEventListener('input', (e) => {
            state.bypassEditAcc = e.target.value;
            syncBypassUpdateUi();
          });

          const { typeWrap, reasonWrap } = buildByPassStatusAndReasonFields({
            typeId: 'ri-bypass-edit-type',
            reasonId: 'ri-bypass-edit-reason',
            typeLabel: 'Loại ByPass mới',
            currentType: state.bypassEditType || selectedRow.flagByPass || 'Bo Gong',
            currentContent: state.bypassEditContent,
            onTypeChange: (nextType, nextReason) => {
              state.bypassEditType = nextType;
              state.bypassEditContent = nextReason;
              syncBypassUpdateUi();
            },
            onReasonChange: (nextReason, quiet) => {
              state.bypassEditContent = nextReason;
              if (!quiet) syncBypassUpdateUi();
            },
          });

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', {
                className: 'ri-confirm-label',
                for: 'ri-bypass-edit-acc',
                text: `Chỉnh sửa dòng: ${selectedRow.contract}`,
              }),
              editAccInput,
            ]),
            typeWrap,
            reasonWrap,
            editHint
          );

          if (state.bypassMeta && state.bypassMeta.canDelete) {
            const delKey = getBypassRowKey(
              selectedRow,
              state.bypassRows.indexOf(selectedRow)
            );
            const isDelArmed = state.bypassArmedDelete === delKey;
            sheetParts.push(
              el('div', { className: 'ri-confirm-input-wrap' }, [
                isDelArmed
                  ? el('div', { className: 'ri-result-actions' }, [
                      el('button', {
                        type: 'button',
                        className: 'ri-secondary-btn',
                        text: 'Hủy xóa',
                        onClick: () => {
                          state.bypassArmedDelete = '';
                          renderConfirm();
                        },
                      }),
                      el('button', {
                        type: 'button',
                        className: 'ri-danger-btn',
                        text: `Xác nhận xóa ${selectedRow.contract}`,
                        onClick: () =>
                          runConfirmedAction(act, {
                            mode: 'delete',
                            contract: selectedRow.contract,
                          }),
                      }),
                    ])
                  : el('button', {
                      type: 'button',
                      className: 'ri-secondary-btn',
                      text: `Xóa dòng ${selectedRow.contract}`,
                      onClick: () => {
                        state.bypassArmedDelete = delKey;
                        renderConfirm();
                      },
                    }),
              ])
            );
          }

          syncBypassUpdateUi();

          confirmBtn.addEventListener('click', () => {
            runConfirmedAction(act, {
              mode: 'update',
              contract: selectedRow.contract,
              accByPass: state.bypassEditAcc,
              typeByPass: state.bypassEditType,
              contentByPass: state.bypassEditContent,
              oldAccByPass: selectedRow.accByPass,
              oldTypeByPass: selectedRow.flagByPass,
              oldContentByPass: selectedRow.content,
            });
          });
        }
      }
    } else if (isInsideDeploy) {
      showConfirmBtn = false;
      cancelBtn.textContent = 'Đóng';

      if (state.deployLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', {
              text: contractId
                ? `Đang tải phiếu triển khai FOX-ERP cho ${contractId}…`
                : 'Đang tải phiếu triển khai từ FOX-ERP…',
            }),
          ])
        );
      } else if (state.deployError) {
        const errActions = [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Thử tải lại',
            onClick: () => loadDeployTicketModal(contractId),
          }),
        ];
        if (state.deployLoginUrl) {
          errActions.push(
            el('button', {
              type: 'button',
              className: 'ri-primary-btn',
              text: state.deployLoginLabel || 'Đăng nhập IAM',
              onClick: () => {
                openPortalCleanLogin('inside', {
                  fallbackUrl: state.deployLoginUrl,
                  title: state.deployLoginLabel || 'Đăng nhập FOX-ERP / Partner',
                  clearIamIdentity: false,
                });
              },
            })
          );
        }
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.deployError }),
            el('div', { className: 'ri-result-actions' }, errActions),
          ])
        );
      } else if (!state.deploySummary || !state.deploySummary.ticket) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status' }, [
            el('div', { text: 'Không tìm thấy phiếu triển khai khả dụng.' }),
          ])
        );
      } else {
        const summary = state.deploySummary;
        const ticket = summary.ticket;
        const eq = state.deployEquipments || { importItems: [], revokeItems: [], macCount: 0 };
        const metrics = state.deployModemMetrics || null;
        const isBusy = Boolean(state.deployBusyAction) || isAnyTicketWriteBusy();
        const isLiveEnv = isUserscriptEnv();
        const persistedDeployBlock = getBlockedTicketOpEntry(
          'tk',
          summary.contract || contractId,
          summary.objId,
          ticket.supId
        );
        const isDeployWriteBlocked =
          isBusy ||
          Boolean(
            persistedDeployBlock &&
              (persistedDeployBlock.state === 'unknown' || persistedDeployBlock.state === 'partial')
          );

        if (summary.tickets && summary.tickets.length > 1) {
          const currentCount = summary.tickets.filter((t) => t && !t.isKtc).length;
          const ktcCount = summary.tickets.filter((t) => t && t.isKtc).length;
          const ticketSel = el(
            'select',
            { className: 'ri-select', id: 'ri-deploy-ticket-select', disabled: isBusy },
            summary.tickets.map((t) =>
              el('option', {
                value: String(t.supId),
                text: `${t.isKtc ? '[KTC] ' : ''}${t.depCode} — ${t.statusDesc || 'Phiếu'}`,
              })
            )
          );
          ticketSel.value = String(ticket.supId);
          ticketSel.addEventListener('change', (e) => switchDeployTicketSupId(e.target.value));
          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', {
                className: 'ri-confirm-label',
                for: 'ri-deploy-ticket-select',
                text: `Chọn phiếu (Hiện tại: ${currentCount}${ktcCount > 0 ? ` • Phiếu tạo KTC: ${ktcCount}` : ''})`,
              }),
              ticketSel,
            ])
          );
        }

        const topUtilityBtns = [
          el('button', {
            type: 'button',
            className: 'ri-sheet-mini-btn',
            disabled: isBusy,
            text: 'Tải lại phiếu',
            onClick: () => loadDeployTicketModal(contractId || summary.contract, ticket.supId),
          }),
        ];
        if (state.deployTicketUrl) {
          topUtilityBtns.unshift(
            el('button', {
              type: 'button',
              className: 'ri-sheet-mini-btn is-accent',
              text: 'Mở phiếu gốc',
              onClick: () => {
                openExternalOrPortalUrl(state.deployTicketUrl, {
                  mode: 'portal',
                  title: ticket.depCode || 'Phiếu triển khai FOX-ERP',
                  pageWindow,
                });
              },
            })
          );
        }

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('div', { className: 'ri-sheet-meta-bar' }, [
              el('span', {
                className: 'ri-sheet-meta-title',
                text: `${ticket.depCode} • ${ticket.statusDesc}`,
              }),
              el('div', { className: 'ri-sheet-mini-row' }, topUtilityBtns),
            ]),
            el(
              'div',
              {
                className: 'ri-sheet-tabs',
                role: 'tablist',
                'aria-label': 'Mục phiếu triển khai',
              },
              [
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.deployTab === 'overview' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.deployTab === 'overview' ? ' is-active' : ''}`,
                  text: 'Tổng quan',
                  onClick: () => {
                    state.deployTab = 'overview';
                    state.deployArmedAction = '';
                    renderConfirm();
                  },
                }),
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.deployTab === 'reassign' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.deployTab === 'reassign' ? ' is-active' : ''}`,
                  text: 'Phân tuyến',
                  onClick: () => {
                    state.deployTab = 'reassign';
                    state.deployArmedAction = '';
                    renderConfirm();
                    loadDeployReassignData();
                  },
                }),
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.deployTab === 'equipment' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.deployTab === 'equipment' ? ' is-active' : ''}`,
                  text: `Vật tư & MAC (${eq.importItems.length})`,
                  onClick: () => {
                    state.deployTab = 'equipment';
                    state.deployArmedAction = '';
                    renderConfirm();
                  },
                }),
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.deployTab === 'complete' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.deployTab === 'complete' ? ' is-active' : ''}`,
                  text: 'Hoàn tất',
                  onClick: () => {
                    state.deployTab = 'complete';
                    state.deployArmedAction = '';
                    renderConfirm();
                  },
                }),
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.deployTab === 'extras' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.deployTab === 'extras' ? ' is-active' : ''}`,
                  text: 'SĐT & BBĐT',
                  onClick: () => {
                    state.deployTab = 'extras';
                    state.deployArmedAction = '';
                    renderConfirm();
                    loadDeployExtrasForModal();
                  },
                }),
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.deployTab === 'history' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.deployTab === 'history' ? ' is-active' : ''}`,
                  text: 'Dịch vụ & Lịch sử',
                  onClick: () => {
                    state.deployTab = 'history';
                    state.deployArmedAction = '';
                    renderConfirm();
                    loadDeployLookupSection(state.deployLookupKind || 'discussion');
                  },
                }),
              ]
            ),
          ])
        );

        if (
          persistedDeployBlock &&
          (persistedDeployBlock.state === 'unknown' || persistedDeployBlock.state === 'partial')
        ) {
          sheetParts.push(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': 'warn',
            }, [el('div', { text: buildTicketOpBlockMessage(persistedDeployBlock) })])
          );
        }

        if (state.deployNotice) {
          sheetParts.push(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': state.deployNoticeTone || 'info',
            }, [el('div', { text: state.deployNotice })])
          );
        }

        const buildDeployKvList = buildSheetKvList;
        const buildArmedConfirmRow = (opts) =>
          buildSheetArmedConfirmRow({
            ...opts,
            armedField: 'deployArmedAction',
            busyField: 'deployBusyAction',
            disabled: isDeployWriteBlocked || Boolean(opts && opts.disabled),
          });

        if (state.deployTab === 'overview') {
          const mainEmpText = ticket.mainEmp
            ? [ticket.mainEmp.account, ticket.mainEmp.phone].filter(Boolean).join(' • ')
            : '';
          const csNoteRaw = String(ticket.descriptionCs || '').replace(/\s+/g, ' ').trim();
          const csNoteText = csNoteRaw.length > 220 ? `${csNoteRaw.slice(0, 217)}…` : csNoteRaw;
          const byPassLabel =
            metrics && metrics.StatusByPass === true
              ? 'Có (ByPass)'
              : metrics && metrics.StatusByPass === false
              ? 'Không'
              : (metrics && metrics.StatusByPass) || '—';

          const attr = state.deployAttrInfo || {};
          const flagTokens = [
            (attr.isVip247 ?? ticket.isVip247) ? 'VIP 24/7' : '',
            (attr.isTicketOtherBacklogs ?? ticket.isTicketOtherBacklogs) ? 'Có tồn phiếu khác' : '',
            (attr.isFakeGroupPoints ?? ticket.isFakeGroupPoints) ? 'Tập điểm ảo' : '',
            (attr.isUrgentServiceRequest ?? ticket.isUrgentServiceRequest) ? 'Yêu cầu gấp' : '',
            ticket.isConfirmDigiDocument ? 'Cần ký BBĐT' : '',
            ticket.isCitizenId
              ? ticket.isUploadedCitizenId
                ? 'Đã có ảnh CCCD'
                : 'Cần ảnh CCCD'
              : '',
          ].filter(Boolean);

          sheetParts.push(
            buildDeployKvList([
              ['Mã phiếu', ticket.depCode],
              ['Tình trạng', ticket.statusDesc],
              ['Loại triển khai', ticket.depTypeDesc],
              ['Khách hàng', summary.fullName],
              ['Địa chỉ', ticket.location || summary.address],
              ['Gói / Dịch vụ', [summary.nameObj, summary.localTypeName].filter(Boolean).join(' • ')],
              ['Tập điểm / Port', ticket.odcCableType || ticket.groupPoints],
              ['Tập điểm gốc', attr.originGroupPoints || ticket.originGroupPoints || ''],
              ['Block', [ticket.blockDepName, ticket.plotsName].filter(Boolean).join(' • ')],
              ['KTV chính', mainEmpText || 'Chưa phân công'],
              ['Lịch hẹn', ticket.appointmentDate],
              ['Ngày hoàn tất', ticket.finishDate],
              ['Cáp khảo sát', `Indoor: ${ticket.indoor || '0'}m • Outdoor: ${ticket.outdoor || '0'}m`],
              ['Cờ phiếu', flagTokens.length > 0 ? flagTokens.join(' • ') : 'Bình thường'],
              ['Ghi chú CS', csNoteText],
            ])
          );

          sheetParts.push(
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                disabled: isBusy,
                text: 'Phân tuyến cho KTV khác',
                onClick: () => {
                  state.deployTab = 'reassign';
                  state.deployArmedAction = '';
                  renderConfirm();
                  loadDeployReassignData();
                },
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                disabled: state.deployAttrLoading || isBusy,
                text: state.deployAttrLoading ? 'Đang tải thuộc tính…' : 'Tải thuộc tính phiếu',
                onClick: () => loadDeployAttributeInfoInModal({ forceReload: true }),
              }),
            ])
          );

          const payment = state.deployPayment;
          if (payment) {
            const paymentRows = [
              ['Tình trạng thanh toán', payment.paymentStatusDesc],
              ['Đã thanh toán', formatVndAmount(payment.sumMoneyPaid)],
              ['Chưa thanh toán', formatVndAmount(payment.sumMoneyUnPaid)],
            ];
            if (payment.paymentLan && payment.paymentLan.feeDeployment > 0) {
              paymentRows.push([
                payment.paymentLan.feeDeploymentDesc || 'Phụ trội dây LAN',
                formatVndAmount(payment.paymentLan.feeDeployment),
              ]);
            }
            if (payment.paymentWire && payment.paymentWire.feeDeployment > 0) {
              paymentRows.push([
                payment.paymentWire.feeDeploymentDesc || 'Phụ trội dây điện',
                formatVndAmount(payment.paymentWire.feeDeployment),
              ]);
            }
            for (const fee of payment.serviceFees || []) {
              paymentRows.push([fee.name || 'Khoản thu', formatVndAmount(fee.money)]);
            }
            for (const tf of payment.ticketFees || []) {
              if (tf.feePayment > 0 || tf.feePaymentPaid > 0) {
                const amt = tf.feePayment > 0 ? tf.feePayment : tf.feePaymentPaid;
                paymentRows.push([tf.description || 'Phí phát sinh', formatVndAmount(amt)]);
              }
            }
            sheetParts.push(
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('span', { className: 'ri-confirm-label', text: 'Khoản thu' }),
                buildDeployKvList(paymentRows),
              ])
            );
          }

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', { className: 'ri-confirm-label', text: 'Thông số kết nối NET' }),
                el('button', {
                  type: 'button',
                  className: 'ri-text-btn',
                  text: 'Làm mới',
                  onClick: refreshDeployMetricsInModal,
                }),
              ]),
              metrics
                ? buildDeployKvList([
                    ['IP hiện tại', metrics.Ip || '—'],
                    ['MAC đang online', metrics.MacAddress || '—'],
                    ['ONU RX / TX', `${metrics.OnuRxPower ?? '—'} / ${metrics.OnuTxPower ?? '—'}`],
                    ['RX Tập điểm', metrics.RxGroupPoints ?? '—'],
                    ['LastMile', metrics.LastMile != null ? `${metrics.LastMile} m` : '—'],
                    ['ByPass', byPassLabel],
                    ['Online đầu tiên', metrics.FirstOnlineMacDate || '—'],
                  ])
                : el('div', {
                    className: 'ri-sheet-status',
                    text: 'Chưa có thông số kết nối NET trực tuyến.',
                  }),
              el('div', { className: 'ri-result-actions' }, [
                buildArmedConfirmRow({
                  armKey: 'sync_online',
                  idleLabel: 'Cập nhật thông tin Online',
                  idleClass: 'ri-primary-btn',
                  confirmLabel: 'Xác nhận cập nhật Online',
                  busyKey: 'sync_online',
                  onConfirm: handleDeploySyncOnline,
                }),
              ]),
            ])
          );
        } else if (state.deployTab === 'equipment') {
          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', {
                  className: 'ri-confirm-label',
                  text: `Vật tư triển khai (${eq.importItems.length}) • Gắn MAC (${eq.macCount})${
                    eq.revokeItems.length > 0 ? ` • Thu hồi (${eq.revokeItems.length})` : ''
                  }`,
                }),
                el('button', {
                  type: 'button',
                  className: 'ri-text-btn',
                  text: 'Tải lại',
                  onClick: async () => {
                    await refreshDeployEquipmentsInModal();
                    if (state.confirmAction && state.confirmAction.id === 'deploy_ticket') {
                      renderConfirm();
                    }
                  },
                }),
              ]),
              el('div', { className: 'ri-result-actions' }, [
                buildArmedConfirmRow({
                  armKey: 'clear_mac',
                  idleLabel: 'Clear Mac thiết bị',
                  idleClass: 'ri-danger-btn',
                  confirmLabel: 'Xác nhận Clear Mac ngay',
                  busyKey: 'clear_mac',
                  onConfirm: handleDeployClearMac,
                }),
              ]),
            ])
          );

          const allItems = [...eq.importItems, ...eq.revokeItems];
          if (allItems.length === 0) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status' }, [
                el('div', { text: 'Phiếu chưa có danh sách vật tư triển khai.' }),
              ])
            );
          } else {
            sheetParts.push(
              el(
                'div',
                { className: 'ri-history-list' },
                allItems.map((item) =>
                  el('div', { className: 'ri-history-card' }, [
                    el('div', {
                      className: 'ri-history-macs',
                      text: `${item.name || item.description || 'Thiết bị'}${
                        item.isRevoke ? ' (Thu hồi)' : ''
                      }`,
                    }),
                    el('div', {
                      className: 'ri-history-meta',
                      text: [
                        `SL: ${item.quantity}`,
                        item.deviceTypeDesc || '',
                        item.serviceName || '',
                        item.functionName || '',
                      ]
                        .filter(Boolean)
                        .join(' • '),
                    }),
                    item.policyName || item.policyCode || item.warrantyPeriod
                      ? el('div', {
                          className: 'ri-history-meta',
                          text: [
                            item.policyName || item.policyCode ? `Chính sách: ${item.policyName || item.policyCode}` : '',
                            item.warrantyPeriod ? `BH: ${item.warrantyPeriod}` : '',
                          ]
                            .filter(Boolean)
                            .join(' • '),
                        })
                      : null,
                    item.isRevoke && (item.causeReturn > 0 || item.causeReturnDesc)
                      ? el('div', {
                          className: 'ri-history-meta',
                          text: `Nguyên nhân không thu hồi: ${item.causeReturnDesc || `Mã ${item.causeReturn}`}`,
                        })
                      : null,
                    item.isMac
                      ? el('div', {
                          className: 'ri-modem-mac',
                          text: item.mac ? `MAC: ${item.mac}` : 'MAC: (Trống / Đã Clear)',
                        })
                      : null,
                  ])
                )
              )
            );
          }

          const eqLookupDefs = [
            ['equip_history', 'Lịch sử vật tư'],
            ['debt_mac', 'MAC tạm ứng'],
            ['debt_equip', 'Vật tư nợ'],
            ['reimbursement', 'Hoàn ứng VT'],
          ];
          const curEqLookupKind = state.deployEquipLookupKind || '';
          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', { className: 'ri-confirm-label', text: 'Tra cứu vật tư (Chỉ đọc)' }),
                curEqLookupKind
                  ? el('button', {
                      type: 'button',
                      className: 'ri-text-btn',
                      disabled: state.deployEquipLookupLoading || isBusy,
                      text: 'Tải lại',
                      onClick: () => loadDeployEquipLookupSection(curEqLookupKind, { forceReload: true }),
                    })
                  : null,
              ]),
              el(
                'div',
                { className: 'ri-mode-row' },
                eqLookupDefs.map(([k, label]) =>
                  el('button', {
                    type: 'button',
                    className: `ri-mode-btn${curEqLookupKind === k ? ' is-active' : ''}`,
                    disabled: isBusy,
                    text: label,
                    onClick: () => loadDeployEquipLookupSection(k),
                  })
                )
              ),
            ])
          );
          if (state.deployEquipLookupLoading) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status is-loading' }, [
                el('span', { className: 'ri-spinner' }),
                el('span', { text: 'Đang tải dữ liệu tra cứu vật tư…' }),
              ])
            );
          } else if (state.deployEquipLookupError) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
                el('div', { text: state.deployEquipLookupError }),
              ])
            );
          } else if (curEqLookupKind && state.deployEquipLookupData && state.deployEquipLookupData[curEqLookupKind] !== undefined) {
            const eqData = state.deployEquipLookupData[curEqLookupKind];
            if (curEqLookupKind === 'equip_history') {
              const groups = Array.isArray(eqData) ? eqData : [];
              sheetParts.push(
                groups.length === 0
                  ? el('div', { className: 'ri-sheet-status' }, [el('div', { text: 'Chưa có lịch sử vật tư.' })])
                  : el(
                      'div',
                      { className: 'ri-history-list' },
                      groups.flatMap((grp) =>
                        (grp.equipments || []).map((row) =>
                          el('div', { className: 'ri-history-card' }, [
                            el('div', {
                              className: 'ri-history-macs',
                              text: `${row.equipmentName || 'Vật tư'} • SL: ${row.quantity}${row.unitName ? ` ${row.unitName}` : ''}`,
                            }),
                            el('div', {
                              className: 'ri-history-meta',
                              text: [
                                row.statusText,
                                row.fromSource,
                                row.createDate,
                                row.createBy,
                                row.createEmail,
                                grp.orderCode ? `ĐH: ${grp.orderCode}` : '',
                              ]
                                .filter(Boolean)
                                .join(' • '),
                            }),
                            row.mac ? el('div', { className: 'ri-modem-mac', text: `MAC: ${row.mac}` }) : null,
                          ])
                        )
                      )
                    )
              );
            } else if (curEqLookupKind === 'debt_mac') {
              const partners = (eqData && eqData.macPartners) || [];
              const useds = (eqData && eqData.macUseds) || [];
              const rows = [...partners.map((r) => ({ ...r, usedLabel: 'Chưa sử dụng' })), ...useds.map((r) => ({ ...r, usedLabel: 'Đã sử dụng' }))];
              sheetParts.push(
                rows.length === 0
                  ? el('div', { className: 'ri-sheet-status' }, [el('div', { text: 'Không có MAC tạm ứng.' })])
                  : el(
                      'div',
                      { className: 'ri-history-list' },
                      rows.map((r) =>
                        el('div', { className: 'ri-history-card' }, [
                          el('div', { className: 'ri-modem-mac', text: `MAC: ${r.mac || '—'}` }),
                          el('div', {
                            className: 'ri-history-meta',
                            text: `${r.equipmentName || 'Thiết bị'} • Trạng thái: ${r.deviceStatus} • ${r.usedLabel}`,
                          }),
                        ])
                      )
                    )
              );
            } else if (curEqLookupKind === 'debt_equip') {
              const allDebt = [...((eqData && eqData.equipments) || []), ...((eqData && eqData.equipmentMacs) || [])];
              sheetParts.push(
                allDebt.length === 0
                  ? el('div', { className: 'ri-sheet-status' }, [el('div', { text: 'Không có vật tư nợ / tạm ứng.' })])
                  : el(
                      'div',
                      { className: 'ri-history-list' },
                      allDebt.map((r) =>
                        el('div', { className: 'ri-history-card' }, [
                          el('div', { className: 'ri-history-macs', text: r.equipmentName || 'Vật tư' }),
                          el('div', {
                            className: 'ri-history-meta',
                            text: `ĐVT: ${r.unitName || '—'} • Số lượng: ${r.quantity}`,
                          }),
                        ])
                      )
                    )
              );
            } else if (curEqLookupKind === 'reimbursement') {
              const infos = (eqData && eqData.reimbursementInfo) || [];
              const impls = (eqData && eqData.reimbursementImplementInfo) || [];
              if (infos.length === 0 && impls.length === 0) {
                sheetParts.push(
                  el('div', { className: 'ri-sheet-status' }, [
                    el('div', { text: 'Chưa có thông tin hoàn ứng vật tư cho phiếu này.' }),
                  ])
                );
              } else {
                const cards = [
                  ...infos.map((inf) =>
                    el('div', { className: 'ri-history-card' }, [
                      el('div', {
                        className: 'ri-history-macs',
                        text: `Phiếu hoàn ứng: ${inf.importId || '—'} • ${inf.statusImpDesc || '—'}`,
                      }),
                      buildDeployKvList([
                        ['Đối tác', inf.infDivname],
                        ['Account đề nghị', inf.accImport],
                        ['Ngày đề nghị', inf.dateImport],
                        ['Account xác nhận', inf.accAcceptance],
                        ['Ngày xác nhận', inf.dateAcceptance],
                      ]),
                    ])
                  ),
                  ...impls.map((imp) =>
                    el('div', { className: 'ri-history-card' }, [
                      el('div', {
                        className: 'ri-history-macs',
                        text: `Hoàn ứng bù: ${imp.importId || '—'} • ${imp.exceptName}`,
                      }),
                      el('div', {
                        className: 'ri-history-meta',
                        text: [
                          imp.accImport ? `Đề nghị: ${imp.accImport}` : '',
                          imp.dateImport,
                          imp.infDivname,
                          (imp.listEquipment || []).map((x) => `${x.name} (SL: ${x.quantity})`).join(', '),
                        ]
                          .filter(Boolean)
                          .join(' • '),
                      }),
                    ])
                  ),
                ];
                sheetParts.push(el('div', { className: 'ri-history-list' }, cards));
              }
            }
          }
        } else if (state.deployTab === 'complete') {
          function buildCatalogSelect(selectId, labelText, parentKey, fallbackText, currentVal, onChange) {
            const opts = parseDataFilterOptions(state.deployDataFilter, parentKey);
            const list = opts.slice();
            if (!list.some((o) => o.id === String(currentVal ?? '0'))) {
              list.unshift({
                id: String(currentVal ?? '0'),
                text: String(currentVal ?? '0') === '0' ? fallbackText : `Mã ${currentVal}`,
              });
            }
            const selectEl = el(
              'select',
              { className: 'ri-select', id: selectId },
              list.map((o) => el('option', { value: o.id, text: o.text }))
            );
            selectEl.value = String(currentVal ?? '0');
            selectEl.addEventListener('change', (e) => onChange(e.target.value));
            return el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', { className: 'ri-confirm-label', for: selectId, text: labelText }),
              selectEl,
            ]);
          }

          const outdoorInput = el('input', {
            type: 'number',
            className: 'ri-confirm-input',
            id: 'ri-deploy-outdoor-reused',
            min: '0',
            max: '9999',
            placeholder: '0',
            value: state.deployOutDoorReUsed,
          });
          outdoorInput.value = state.deployOutDoorReUsed;
          outdoorInput.addEventListener('input', (e) => {
            state.deployOutDoorReUsed = e.target.value;
          });

          const descArea = el('textarea', {
            className: 'ri-textarea',
            id: 'ri-deploy-desc-rd',
            maxlength: '500',
            placeholder: 'Ghi chú nguyên nhân trễ hạn / triển khai (tối đa 500 ký tự)…',
          });
          descArea.value = state.deployDescriptionRD || '';
          descArea.addEventListener('input', (e) => {
            state.deployDescriptionRD = e.target.value;
          });

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', {
                className: 'ri-confirm-label',
                for: 'ri-deploy-outdoor-reused',
                text: 'Cáp tận dụng Outdoor (m)',
              }),
              outdoorInput,
            ]),
            buildCatalogSelect(
              'ri-deploy-reason-delay',
              'Nguyên nhân trễ hạn',
              DEPLOYMENT_CATALOG_KEYS.REASON_DELAY,
              'Không xác định',
              state.deployReasonDelay,
              (val) => {
                state.deployReasonDelay = val;
              }
            ),
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', {
                className: 'ri-confirm-label',
                for: 'ri-deploy-desc-rd',
                text: 'Ghi chú nguyên nhân trễ hạn',
              }),
              descArea,
            ]),
            buildCatalogSelect(
              'ri-deploy-reason-hifpt',
              'Nguyên nhân chưa cài đặt HiFPT',
              DEPLOYMENT_CATALOG_KEYS.REASON_HIFPT,
              'Không chọn',
              state.deployReasonHiFPT,
              (val) => {
                state.deployReasonHiFPT = val;
              }
            ),
            buildCatalogSelect(
              'ri-deploy-reason-wifi',
              'Nguyên nhân không hoàn tất từ wifi',
              DEPLOYMENT_CATALOG_KEYS.NOT_COMPLETE_WIFI,
              'Không chọn',
              state.deployNotCompleteWifi,
              (val) => {
                state.deployNotCompleteWifi = val;
              }
            ),
            buildCatalogSelect(
              'ri-deploy-reason-lan',
              'Nguyên nhân không sử dụng Cáp Lan cho Box',
              DEPLOYMENT_CATALOG_KEYS.REASON_UNUSE_CAP_LAN,
              'Không chọn',
              state.deployReasonUnuseCapLan,
              (val) => {
                state.deployReasonUnuseCapLan = val;
              }
            ),
            el('div', { className: 'ri-field-hint', text: describeDeploymentCompletionState(ticket) }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                disabled: isDeployWriteBlocked,
                text:
                  state.deployBusyAction === 'save_construction'
                    ? 'Đang lưu…'
                    : 'Lưu thông tin thi công',
                onClick: handleDeploySaveConstruction,
              }),
              buildArmedConfirmRow({
                armKey: 'complete',
                idleLabel: 'Hoàn tất phiếu TK',
                idleClass: 'ri-primary-btn',
                confirmLabel: 'Xác nhận hoàn tất ngay',
                busyKey: 'complete',
                disabled:
                  isDeployWriteBlocked ||
                  [1, -2, -3, 3, 4, 100].includes(Number(ticket.status)),
                title: describeDeploymentCompletionState(ticket),
                onConfirm: handleDeployComplete,
              }),
            ])
          );
        } else if (state.deployTab === 'extras') {
          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', { className: 'ri-confirm-label', text: 'Số điện thoại User' }),
                el('button', {
                  type: 'button',
                  className: 'ri-text-btn',
                  text: 'Tải lại',
                  onClick: () => loadDeployExtrasForModal({ forceReload: true }),
                }),
              ]),
            ])
          );

          const canEvaluateCmr =
            !state.deployPhonesLoading &&
            !state.deployPhonesError &&
            (state.deployPhonesLoaded || state.deployPhones.length > 0);
          const cmrReadiness = canEvaluateCmr
            ? evaluateDeploymentCameraPhoneReadiness({
                phones: state.deployPhones,
                summary,
                eContracts: state.deployEContracts,
                eContractsLoaded:
                  !state.deployEContractsLoading &&
                  (state.deployEContractsLoaded || state.deployEContracts.length > 0),
                eContractsError: state.deployEContractsError,
                userInfo: state.deployUserInfo,
              })
            : null;

          if (state.deployPhonesLoading) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status is-loading' }, [
                el('span', { className: 'ri-spinner' }),
                el('span', { text: 'Đang tải danh sách SĐT User…' }),
              ])
            );
          } else if (state.deployPhonesError) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
                el('div', { text: state.deployPhonesError }),
              ])
            );
          } else if (state.deployPhones.length === 0) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status' }, [
                el('div', { text: 'Không có số điện thoại User trên hợp đồng.' }),
              ])
            );
          } else {
            sheetParts.push(
              el(
                'div',
                { className: 'ri-session-list' },
                state.deployPhones.map((item) => {
                  const phoneInfo = describeDeploymentPhoneRow(item);
                  const revealed = item.PhoneToken ? state.deployRevealedPhones[item.PhoneToken] : '';
                  const isRevealing = item.PhoneToken && state.deployRevealingToken === item.PhoneToken;
                  const canEditCmr = isLiveEnv
                    ? Boolean(
                        phoneInfo.isCameraPhone &&
                          cmrReadiness &&
                          cmrReadiness.eligibleByObservedCriteria &&
                          phoneInfo.hasPhoneToken &&
                          !isDeployWriteBlocked
                      )
                    : canEditDeploymentCameraPhone(item, summary);
                  const isEditingCmr = canEditCmr && state.deployEditingPhoneToken === item.PhoneToken;

                  const phoneActions = [];
                  if (revealed) {
                    phoneActions.push(
                      el('button', {
                        type: 'button',
                        className: 'ri-secondary-btn',
                        text: 'Sao chép SĐT',
                        onClick: async () => {
                          await copyTextSafe(revealed);
                          state.deployNotice = `Đã sao chép ${revealed} vào bộ nhớ tạm.`;
                          state.deployNoticeTone = 'ok';
                          renderConfirm();
                        },
                      })
                    );
                  } else if (item.PhoneToken) {
                    phoneActions.push(
                      el('button', {
                        type: 'button',
                        className: 'ri-primary-btn',
                        disabled: Boolean(state.deployRevealingToken),
                        text: isRevealing ? 'Đang hiện…' : 'Hiện SĐT đầy đủ',
                        onClick: () => handleDeployRevealPhone(item),
                      })
                    );
                  }

                  if (canEditCmr && !isEditingCmr) {
                    phoneActions.push(
                      el('button', {
                        type: 'button',
                        className: 'ri-secondary-btn',
                        disabled: isDeployWriteBlocked,
                        text: 'Sửa SĐT CMR',
                        onClick: () => {
                          state.deployEditingPhoneToken = item.PhoneToken;
                          state.deployEditingPhoneValue = revealed || '';
                          state.deployArmedAction = '';
                          state.deployNotice = '';
                          renderConfirm();
                        },
                      })
                    );
                  } else if (isLiveEnv && phoneInfo.isCameraPhone && !isEditingCmr) {
                    phoneActions.push(
                      el('button', {
                        type: 'button',
                        className: 'ri-secondary-btn',
                        disabled: true,
                        title:
                          (cmrReadiness && cmrReadiness.statusLabel) ||
                          'Chưa đủ điều kiện sửa SĐT CMR.',
                        text: isDeployWriteBlocked
                          ? 'Sửa SĐT CMR (Tạm khóa)'
                          : 'Sửa SĐT CMR (Chưa đủ điều kiện)',
                      })
                    );
                  }

                  let editCmrWrap = null;
                  if (isEditingCmr) {
                    const cmrInput = el('input', {
                      type: 'tel',
                      inputmode: 'numeric',
                      className: 'ri-confirm-input',
                      id: 'ri-deploy-cmr-phone',
                      placeholder: 'Nhập SĐT CMR mới (chỉ gồm chữ số)…',
                      autocomplete: 'off',
                      value: state.deployEditingPhoneValue || '',
                    });
                    cmrInput.value = state.deployEditingPhoneValue || '';
                    cmrInput.addEventListener('input', (e) => {
                      state.deployEditingPhoneValue = e.target.value;
                    });

                    editCmrWrap = el('div', { className: 'ri-confirm-input-wrap' }, [
                      el('label', {
                        className: 'ri-confirm-label',
                        for: 'ri-deploy-cmr-phone',
                        text: 'Số điện thoại CMR mới',
                      }),
                      cmrInput,
                      el('div', {
                        className: 'ri-field-hint',
                        'data-state': 'info',
                        text: 'Gửi đúng 1 lần (không retry), chờ 15 giây rồi gọi reveal-phone đọc lại đủ chữ số. Remote Inside không đọc DOM mdi-pencil trên FOX-ERP nên máy chủ sẽ kiểm tra quyền cuối cùng.',
                      }),
                      el('div', { className: 'ri-result-actions' }, [
                        el('button', {
                          type: 'button',
                          className: 'ri-secondary-btn',
                          disabled: isBusy,
                          text: 'Hủy',
                          onClick: () => {
                            state.deployEditingPhoneToken = '';
                            state.deployEditingPhoneValue = '';
                            state.deployArmedAction = '';
                            renderConfirm();
                          },
                        }),
                        buildArmedConfirmRow({
                          armKey: `edit_cmr_phone:${item.PhoneToken}`,
                          idleLabel: 'Lưu SĐT CMR',
                          idleClass: 'ri-primary-btn',
                          confirmLabel: 'Xác nhận đổi SĐT CMR (1 lần)',
                          busyKey: 'edit_cmr_phone',
                          disabled: false,
                          onConfirm: () => handleDeployUpdateCameraPhone(item),
                        }),
                      ]),
                    ]);
                  }

                  return el('div', { className: 'ri-session-card' }, [
                    el('div', {
                      className: 'ri-session-ip',
                      text: `${phoneInfo.label}: ${revealed || item.Phone || '—'}`,
                    }),
                    el('div', {
                      className: 'ri-history-meta',
                      text: [phoneInfo.typeTag, phoneInfo.isCameraPhone ? 'Dòng SĐT CMR' : '']
                        .filter(Boolean)
                        .join(' • '),
                    }),
                    el('div', { className: 'ri-session-actions' }, phoneActions),
                    editCmrWrap,
                  ]);
                })
              )
            );
          }

          if (cmrReadiness) {
            const cmrBadgeTone = cmrReadiness.statusCode === 'ready' ? 'is-ready' : 'is-pending';
            const eContractLabelMap = {
              error: 'Lỗi tải BBĐT',
              loading: 'Đang tải…',
              empty: 'Chưa có BBĐT',
              all_signed: 'Đã ký (Signed)',
              partial_signed: 'Ký một phần',
              not_signed: 'Chưa ký',
            };
            const permLabel =
              cmrReadiness.permissionUpdatePhone === true
                ? 'Có (true — tham khảo)'
                : cmrReadiness.permissionUpdatePhone === false
                ? 'Không (false — tham khảo)'
                : 'Chưa rõ (tham khảo)';

            sheetParts.push(
              el('div', { className: 'ri-cloud-card' }, [
                el('div', { className: 'ri-inline-head' }, [
                  el('span', { className: 'ri-confirm-label', text: 'Kiểm tra điều kiện SĐT CMR (Chỉ đọc)' }),
                  el('span', {
                    className: `ri-cloud-badge ${cmrBadgeTone}`,
                    text: cmrReadiness.statusLabel,
                  }),
                ]),
                buildDeployKvList([
                  [
                    'Dòng Type=96',
                    cmrReadiness.cmrCount === 1
                      ? cmrReadiness.hasCmrPhoneToken
                        ? '1 dòng (có PhoneToken)'
                        : '1 dòng (thiếu PhoneToken)'
                      : `${cmrReadiness.cmrCount} dòng`,
                  ],
                  [
                    'Trạng thái HĐ',
                    cmrReadiness.statusContract === 1
                      ? 'Bình thường (1)'
                      : cmrReadiness.statusContract !== null
                      ? `Mã ${cmrReadiness.statusContract}`
                      : 'Chưa rõ',
                  ],
                  ['Biên bản điện tử', eContractLabelMap[cmrReadiness.eContractState] || 'Chưa rõ'],
                  ['Quyền IsUpdateNumberPhone (tham khảo)', permLabel],
                ]),
                el('div', { className: 'ri-cloud-hint', text: cmrReadiness.hint }),
              ])
            );
          }

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('span', { className: 'ri-confirm-label', text: 'Biên bản điện tử' }),
            ])
          );

          if (state.deployEContractsLoading) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status is-loading' }, [
                el('span', { className: 'ri-spinner' }),
                el('span', { text: 'Đang tải danh sách Biên bản điện tử…' }),
              ])
            );
          } else if (state.deployEContractsError) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
                el('div', { text: state.deployEContractsError }),
              ])
            );
          } else if (state.deployEContracts.length === 0) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status' }, [
                el('div', { text: 'Chưa có Biên bản điện tử trên hợp đồng.' }),
              ])
            );
          } else {
            sheetParts.push(
              el(
                'div',
                { className: 'ri-history-list' },
                state.deployEContracts.map((rec) => {
                  const isPending = uiTicketIsExactEContractPending(rec);
                  return el('div', { className: 'ri-history-card' }, [
                    el('div', {
                      className: 'ri-history-macs',
                      text: `${rec.Code || 'Biên bản'} • ${rec.State || '—'}`,
                    }),
                    el('div', {
                      className: 'ri-history-meta',
                      text: [rec.Name || '', rec.CreateDate || ''].filter(Boolean).join(' • '),
                    }),
                    isPending && rec.Guid
                      ? el('div', { className: 'ri-session-actions' }, [
                          buildArmedConfirmRow({
                            armKey: `sign:${rec.Guid}`,
                            idleLabel: 'Ký BBĐT',
                            idleClass: 'ri-primary-btn',
                            confirmLabel: 'Xác nhận ký BBĐT',
                            busyKey: 'sign_econtract',
                            onConfirm: () => handleDeploySignEContract(rec),
                          }),
                        ])
                      : null,
                  ]);
                })
              )
            );
          }
        } else if (state.deployTab === 'history') {
          const serviceRows = buildDeploymentServiceRows(ticket, eq.importItems);
          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('span', {
                className: 'ri-confirm-label',
                text: `Thông tin dịch vụ (${serviceRows.length} dòng)`,
              }),
            ])
          );
          if (serviceRows.length === 0) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status' }, [
                el('div', { text: 'Không có dữ liệu dịch vụ đang hiệu lực trên phiếu.' }),
              ])
            );
          } else {
            sheetParts.push(
              el(
                'div',
                { className: 'ri-history-list' },
                serviceRows.map((row) =>
                  el('div', { className: 'ri-history-card' }, [
                    el('div', {
                      className: 'ri-history-macs',
                      text: `${row.serviceName} • ${row.orderCode} (${row.regCode})`,
                    }),
                    buildDeployKvList([
                      ['Đơn hàng', row.orderCode],
                      ['Phiếu đăng ký', row.regCode],
                      ['Dịch vụ', row.serviceName],
                      ['Gói dịch vụ', row.packagesText],
                      ['Vật tư triển khai', row.equipmentsText],
                      ['Loại triển khai', row.cusTypeName],
                      ['Loại giao dịch', row.typeSaleName],
                      ['Ngày tạo', row.createDate],
                      ['Account tạo', row.createBy],
                      ['Kênh bán', row.requestName],
                    ]),
                  ])
                )
              )
            );
          }

          const lookupDefs = [
            ['discussion', 'Ghi chú TK/CS'],
            ['appointment', 'Lịch sử hẹn'],
            ['assignment', 'Lịch sử phân công'],
            ['activity', 'Lịch sử thao tác'],
            ['return_result', 'Chờ xác minh'],
            ['operating', 'Đội trưởng'],
          ];
          const curLookupKind = state.deployLookupKind || 'discussion';
          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', { className: 'ri-confirm-label', text: 'Tra cứu lịch sử & Ghi chú (Chỉ đọc)' }),
                el('button', {
                  type: 'button',
                  className: 'ri-text-btn',
                  disabled: state.deployLookupLoading || isBusy,
                  text: 'Tải lại',
                  onClick: () => loadDeployLookupSection(curLookupKind, { forceReload: true }),
                }),
              ]),
              el(
                'div',
                { className: 'ri-mode-row' },
                lookupDefs.map(([k, label]) =>
                  el('button', {
                    type: 'button',
                    className: `ri-mode-btn${curLookupKind === k ? ' is-active' : ''}`,
                    disabled: isBusy,
                    text: label,
                    onClick: () => loadDeployLookupSection(k),
                  })
                )
              ),
            ])
          );

          if (state.deployLookupLoading) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status is-loading' }, [
                el('span', { className: 'ri-spinner' }),
                el('span', { text: 'Đang tải dữ liệu lịch sử phiếu…' }),
              ])
            );
          } else if (state.deployLookupError) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
                el('div', { text: state.deployLookupError }),
              ])
            );
          } else {
            const lookupRows =
              state.deployLookupData && Array.isArray(state.deployLookupData[curLookupKind])
                ? state.deployLookupData[curLookupKind]
                : [];
            if (curLookupKind === 'discussion') {
              const noteCards = [
                ticket.description
                  ? el('div', { className: 'ri-history-card' }, [
                      el('div', { className: 'ri-history-macs', text: 'Mô tả phiếu' }),
                      el('div', { className: 'ri-history-meta', text: ticket.description }),
                    ])
                  : null,
                ticket.descriptionCs
                  ? el('div', { className: 'ri-history-card' }, [
                      el('div', { className: 'ri-history-macs', text: 'Ghi chú CS' }),
                      el('div', { className: 'ri-history-meta', text: ticket.descriptionCs }),
                    ])
                  : null,
                ticket.descriptionMoOmni
                  ? el('div', { className: 'ri-history-card' }, [
                      el('div', { className: 'ri-history-macs', text: 'Ghi chú Omni' }),
                      el('div', { className: 'ri-history-meta', text: ticket.descriptionMoOmni }),
                    ])
                  : null,
                ...lookupRows.map((it) =>
                  el('div', { className: 'ri-history-card' }, [
                    el('div', {
                      className: 'ri-history-macs',
                      text: `${it.createBy || 'Hệ thống'} • ${it.createAt || '—'}`,
                    }),
                    el('div', { className: 'ri-history-meta', text: it.chatContent || '—' }),
                  ])
                ),
              ].filter(Boolean);
              sheetParts.push(
                noteCards.length === 0
                  ? el('div', { className: 'ri-sheet-status' }, [el('div', { text: 'Chưa có ghi chú.' })])
                  : el('div', { className: 'ri-history-list' }, noteCards)
              );
            } else if (curLookupKind === 'operating') {
              sheetParts.push(buildOperatingInfoCards(lookupRows));
            } else if (lookupRows.length === 0) {
              sheetParts.push(
                el('div', { className: 'ri-sheet-status' }, [
                  el('div', { text: 'Chưa có bản ghi lịch sử cho mục này.' }),
                ])
              );
            } else if (curLookupKind === 'appointment') {
              sheetParts.push(
                el(
                  'div',
                  { className: 'ri-history-list' },
                  lookupRows.map((r) =>
                    el('div', { className: 'ri-history-card' }, [
                      el('div', {
                        className: 'ri-history-macs',
                        text: `Lần ${r.appointmentTimes} • ${r.createDate || '—'}`,
                      }),
                      buildDeployKvList([
                        ['Hợp đồng', r.contract],
                        ['Hẹn xanh', [r.appointmentDateBlue, r.accountBlue].filter(Boolean).join(' • ')],
                        ['Hẹn đỏ', [r.appointmentDateRed, r.accountRed].filter(Boolean).join(' • ')],
                        ['Lý do chuyển hẹn', r.causeName],
                        ['Đối tác', r.depart],
                        ['HT thông báo', r.notifications],
                      ]),
                    ])
                  )
                )
              );
            } else if (curLookupKind === 'assignment') {
              sheetParts.push(
                el(
                  'div',
                  { className: 'ri-history-list' },
                  lookupRows.map((r) =>
                    el('div', { className: 'ri-history-card' }, [
                      el('div', {
                        className: 'ri-history-macs',
                        text: `${r.accountEmp || 'KTV'}${r.empPhone ? ` • ${r.empPhone}` : ''}`,
                      }),
                      buildDeployKvList([
                        ['Số HĐ', r.contract],
                        ['TG phân công', r.assignDate],
                        ['TG nhận tuyến', r.releaseInDate],
                        ['TG thu hồi không nhận', r.releaseInDateNo],
                        ['TG nhả tuyến', r.releaseOutDate],
                        ['TG check-in', r.checkInDateReal],
                        ['Lý do check-in trễ', r.causeCheckInName],
                        ['Nguyên nhân nhả tuyến', r.releaseOutCause],
                      ]),
                    ])
                  )
                )
              );
            } else if (curLookupKind === 'activity') {
              sheetParts.push(
                el(
                  'div',
                  { className: 'ri-history-list' },
                  lookupRows.map((r) =>
                    el('div', { className: 'ri-history-card' }, [
                      el('div', {
                        className: 'ri-history-macs',
                        text: `${r.description || 'Thao tác'} • ${r.activityStatus || '—'}`,
                      }),
                      buildDeployKvList([
                        ['Ngày', r.createDate],
                        ['Hệ thống', r.requestFromName],
                        ['Account', r.createBy],
                        ['Nguyên nhân lỗi', r.activityReasonUnsuccess],
                      ]),
                    ])
                  )
                )
              );
            } else {
              sheetParts.push(
                el(
                  'div',
                  { className: 'ri-history-list' },
                  lookupRows.map((r) =>
                    el('div', { className: 'ri-history-card' }, [
                      el('div', {
                        className: 'ri-history-macs',
                        text: `${r.returnDate || r.transferDate || r.cancelDate || '—'} • ${r.returnCause || 'Chờ xác minh'}`,
                      }),
                      buildDeployKvList([
                        ['Chuyển CXM (Acc/TG)', [r.accountNotOk, r.returnDate].filter(Boolean).join(' • ')],
                        ['Bộ phận XL', r.departmentName],
                        ['Chi tiết CXM', r.causeDescription],
                        ['Chuyển TC (Acc/TG/Lý do)', [r.accountTransfer, r.transferDate, r.transferReason].filter(Boolean).join(' • ')],
                        ['Hủy TC (Acc/TG/Lý do)', [r.accountCancel, r.cancelDate, r.cancelReason].filter(Boolean).join(' • ')],
                      ]),
                    ])
                  )
                )
              );
            }
          }
        } else if (state.deployTab === 'reassign') {
          const currentMainText = ticket.mainEmp
            ? [
                ticket.mainEmp.account,
                ticket.mainEmp.code ? `(${ticket.mainEmp.code})` : '',
                ticket.mainEmp.phone,
              ]
                .filter(Boolean)
                .join(' ')
            : 'Chưa phân công';

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', {
                  className: 'ri-confirm-label',
                  text: `KTV hiện tại: ${currentMainText}`,
                }),
                el('button', {
                  type: 'button',
                  className: 'ri-text-btn',
                  disabled: state.deployReassignLoading || isBusy,
                  text: 'Tải lại DS KTV',
                  onClick: () => loadDeployReassignData({ forceReload: true }),
                }),
              ]),
            ])
          );

          if (state.deployUserInfo && state.deployUserInfo.canAssign === false) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
                el('div', {
                  text: 'Tài khoản hiện tại không thấy cờ quyền Phân tuyến (IsAssign=false) trên FOX-ERP — nếu thao tác bị từ chối máy chủ sẽ báo chi tiết.',
                }),
              ])
            );
          }

          if (Number(ticket.status) === 1) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
                el('div', {
                  text: 'Phiếu đang ở trạng thái Hoàn tất — FOX-ERP có thể không cho phân tuyến lại.',
                }),
              ])
            );
          }

          if (state.deployReassignLoading) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status is-loading', 'aria-live': 'polite' }, [
                el('span', { className: 'ri-spinner' }),
                el('span', { text: 'Đang tải danh sách Đối tác / Block / KTV…' }),
              ])
            );
          } else if (state.deployReassignError) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
                el('div', { text: state.deployReassignError }),
                el('div', { className: 'ri-result-actions' }, [
                  el('button', {
                    type: 'button',
                    className: 'ri-primary-btn',
                    text: 'Thử lại',
                    onClick: () => loadDeployReassignData({ forceReload: true }),
                  }),
                  el('button', {
                    type: 'button',
                    className: 'ri-secondary-btn',
                    text: 'Đăng nhập FOX-ERP',
                    onClick: () => {
                      openPortalCleanLogin('inside', {
                        fallbackUrl: state.deployLoginUrl || DEPLOYMENT_ENDPOINTS.foxTicketPage,
                        title: 'Đăng nhập FOX-ERP',
                        clearIamIdentity: false,
                      });
                    },
                  }),
                ]),
              ])
            );
          } else if (state.deployReassignPartnerData) {
            const partnerData = state.deployReassignPartnerData;
            const locations =
              state.deployUserInfo && Array.isArray(state.deployUserInfo.locations)
                ? state.deployUserInfo.locations
                : [];
            const activeLocObj = locations.find(
              (l) => String(l.LocationId) === String(state.deployReassignLocationId)
            );
            const showLocationSelect = locations.length > 1 || Boolean(ticket.isGsafe);

            if (showLocationSelect && locations.length > 0) {
              const locSelect = el(
                'select',
                { className: 'ri-select', id: 'ri-deploy-reassign-location' },
                locations.map((loc) =>
                  el('option', {
                    value: String(loc.LocationId),
                    text: String(loc.LocationNameVn || loc.SubParentDesc || loc.LocationId),
                  })
                )
              );
              locSelect.value = String(state.deployReassignLocationId || '');
              locSelect.addEventListener('change', (e) => {
                state.deployArmedAction = '';
                loadDeployReassignData({
                  forceReload: true,
                  locationIdOverride: e.target.value,
                });
              });
              sheetParts.push(
                el('div', { className: 'ri-confirm-input-wrap' }, [
                  el('label', {
                    className: 'ri-confirm-label',
                    for: 'ri-deploy-reassign-location',
                    text: 'Tỉnh / Khu vực',
                  }),
                  locSelect,
                ])
              );
            } else {
              const locLabel =
                (activeLocObj && (activeLocObj.LocationNameVn || activeLocObj.SubParentDesc)) ||
                (state.deployUserInfo && state.deployUserInfo.subParentDesc) ||
                (state.deployReassignLocationId ? `Khu vực #${state.deployReassignLocationId}` : 'Khu vực mặc định');
              sheetParts.push(
                el('div', { className: 'ri-field-hint' }, [
                  document.createTextNode(`Khu vực: ${locLabel}`),
                ])
              );
            }

            const partners = Array.isArray(partnerData.Partners) ? partnerData.Partners : [];
            const selectedPartner =
              partners.find((p) => String(p.Partner) === String(state.deployReassignPartnerId)) ||
              null;
            const blocks = selectedPartner
              ? filterBlocksByPartner(partnerData, selectedPartner.Partner)
              : [];
            const selectedBlock =
              blocks.find((b) => String(b.Id) === String(state.deployReassignBlockId)) || null;
            const employees = selectedBlock
              ? filterEmployeesByBlock(partnerData, selectedBlock.Id)
              : [];
            const selectedEmployee =
              employees.find(
                (e) => String(e.CodeEmployee) === String(state.deployReassignEmpCode)
              ) || null;
            const reasonOptions = parseDataFilterOptions(
              state.deployDataFilter,
              DEPLOYMENT_CATALOG_KEYS.REASON_CHANGE_EMPLOYEE
            );

            const resultsHost = el('div', {
              className: 'ri-reassign-results',
              id: 'ri-deploy-reassign-results',
            });

            function renderQuickSearchResults(rawQuery) {
              while (resultsHost.firstChild) {
                resultsHost.removeChild(resultsHost.firstChild);
              }
              const trimmed = String(rawQuery || '').trim();
              if (!trimmed) return;
              const hits = searchDeploymentEmployees(partnerData, trimmed, {
                partnerId: Number(state.deployReassignPartnerId || 0),
                limit: 12,
              });
              if (hits.length === 0) {
                resultsHost.appendChild(
                  el('div', {
                    className: 'ri-field-hint',
                    text: 'Không tìm thấy KTV khớp từ khóa trong khu vực hiện tại.',
                  })
                );
                return;
              }
              for (const hit of hits) {
                const emp = hit.employee;
                const blk = hit.block;
                const prt = hit.partner;
                const empLabel = [emp.InsideAccount || emp.CodeEmployee, emp.CodeEmployee ? `(${emp.CodeEmployee})` : '']
                  .filter(Boolean)
                  .join(' ');
                const metaLabel = [
                  (blk && blk.SubName) || '',
                  (prt && prt.InfdivName) || '',
                ]
                  .filter(Boolean)
                  .join(' • ');
                resultsHost.appendChild(
                  el(
                    'button',
                    {
                      type: 'button',
                      className: 'ri-reassign-emp-btn',
                      onClick: () => {
                        state.deployReassignPartnerId = String(
                          (prt && prt.Partner) || emp.PartnerId || (blk && blk.PartnerId) || ''
                        );
                        state.deployReassignBlockId = String(
                          (blk && blk.Id) || emp.BlockId || ''
                        );
                        state.deployReassignEmpCode = String(emp.CodeEmployee || '');
                        state.deployReassignSearch = '';
                        state.deployArmedAction = '';
                        state.deployNotice = '';
                        renderConfirm();
                      },
                    },
                    [
                      el('span', { className: 'ri-reassign-emp-title', text: empLabel }),
                      metaLabel
                        ? el('span', { className: 'ri-reassign-emp-meta', text: metaLabel })
                        : null,
                    ]
                  )
                );
              }
            }

            const searchInput = el('input', {
              type: 'search',
              className: 'ri-confirm-input',
              id: 'ri-deploy-reassign-search',
              placeholder: 'Gõ tên account, mã KTV hoặc tên tổ để chọn nhanh…',
              autocomplete: 'off',
              value: state.deployReassignSearch || '',
            });
            searchInput.value = state.deployReassignSearch || '';
            searchInput.addEventListener('input', (e) => {
              state.deployReassignSearch = e.target.value;
              renderQuickSearchResults(e.target.value);
            });
            renderQuickSearchResults(state.deployReassignSearch || '');

            sheetParts.push(
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('label', {
                  className: 'ri-confirm-label',
                  for: 'ri-deploy-reassign-search',
                  text: `Tìm nhanh KTV (${Array.isArray(partnerData.Employees) ? partnerData.Employees.length : 0} người)`,
                }),
                searchInput,
                resultsHost,
              ])
            );

            const partnerSel = el(
              'select',
              { className: 'ri-select', id: 'ri-deploy-reassign-partner' },
              [
                el('option', { value: '', text: '-- Chọn Đối tác --' }),
                ...partners.map((p) =>
                  el('option', {
                    value: String(p.Partner),
                    text: String(p.InfdivName || `Đối tác #${p.Partner}`),
                  })
                ),
              ]
            );
            partnerSel.value = String(state.deployReassignPartnerId || '');
            partnerSel.addEventListener('change', (e) => {
              state.deployReassignPartnerId = e.target.value;
              state.deployReassignBlockId = '';
              state.deployReassignEmpCode = '';
              state.deployArmedAction = '';
              renderConfirm();
            });

            const blockSel = el(
              'select',
              { className: 'ri-select', id: 'ri-deploy-reassign-block' },
              [
                el('option', {
                  value: '',
                  text: selectedPartner ? '-- Chọn Block / Tổ --' : '-- Chọn Đối tác trước --',
                }),
                ...blocks.map((b) =>
                  el('option', {
                    value: String(b.Id),
                    text: String(b.SubName || `Block #${b.Id}`),
                  })
                ),
              ]
            );
            blockSel.value = String(state.deployReassignBlockId || '');
            blockSel.disabled = !selectedPartner;
            blockSel.addEventListener('change', (e) => {
              state.deployReassignBlockId = e.target.value;
              state.deployReassignEmpCode = '';
              state.deployArmedAction = '';
              renderConfirm();
            });

            const empSel = el(
              'select',
              { className: 'ri-select', id: 'ri-deploy-reassign-emp' },
              [
                el('option', {
                  value: '',
                  text: selectedBlock
                    ? `-- Chọn KTV (${employees.length} người) --`
                    : '-- Chọn Block trước --',
                }),
                ...employees.map((emp) =>
                  el('option', {
                    value: String(emp.CodeEmployee || ''),
                    text: [emp.InsideAccount || emp.CodeEmployee, emp.CodeEmployee ? `• ${emp.CodeEmployee}` : '']
                      .filter(Boolean)
                      .join(' '),
                  })
                ),
              ]
            );
            empSel.value = String(state.deployReassignEmpCode || '');
            empSel.disabled = !selectedBlock;
            empSel.addEventListener('change', (e) => {
              state.deployReassignEmpCode = e.target.value;
              state.deployArmedAction = '';
              renderConfirm();
            });

            const reasonSel = el(
              'select',
              { className: 'ri-select', id: 'ri-deploy-reassign-reason' },
              [
                el('option', { value: '', text: '-- Chọn nguyên nhân phân công lại --' }),
                ...reasonOptions.map((opt) =>
                  el('option', { value: opt.id, text: opt.text })
                ),
              ]
            );
            reasonSel.value = String(state.deployReassignReasonId || '');
            reasonSel.addEventListener('change', (e) => {
              state.deployReassignReasonId = e.target.value;
              state.deployArmedAction = '';
              renderConfirm();
            });

            sheetParts.push(
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('label', {
                  className: 'ri-confirm-label',
                  for: 'ri-deploy-reassign-partner',
                  text: 'Đối tác',
                }),
                partnerSel,
              ]),
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('label', {
                  className: 'ri-confirm-label',
                  for: 'ri-deploy-reassign-block',
                  text: 'Block / Tổ',
                }),
                blockSel,
              ]),
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('label', {
                  className: 'ri-confirm-label',
                  for: 'ri-deploy-reassign-emp',
                  text: 'Nhân viên (KTV)',
                }),
                empSel,
              ]),
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('label', {
                  className: 'ri-confirm-label',
                  for: 'ri-deploy-reassign-reason',
                  text: 'Nguyên nhân phân công lại',
                }),
                reasonSel,
              ])
            );

            if (selectedEmployee) {
              sheetParts.push(
                el('div', { className: 'ri-reassign-preview' }, [
                  el('div', {
                    text: `Chuyển phiếu ${ticket.depCode || summary.contract} → ${selectedEmployee.InsideAccount || ''} (${selectedEmployee.CodeEmployee || ''})${selectedBlock && selectedBlock.SubName ? ` • ${selectedBlock.SubName}` : ''}`,
                  }),
                ])
              );
            }

            sheetParts.push(
              el('div', { className: 'ri-result-actions' }, [
                buildArmedConfirmRow({
                  armKey: 'reassign_emp',
                  idleLabel: 'Phân tuyến cho KTV này',
                  idleClass: 'ri-primary-btn',
                  confirmLabel: 'Xác nhận phân tuyến',
                  busyKey: 'reassign_emp',
                  onConfirm: handleDeployReassignSubmit,
                }),
              ])
            );
          }
        }
      }
    } else if (isInsideMaint) {
      showConfirmBtn = false;
      cancelBtn.textContent = 'Đóng';

      if (state.maintLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading', 'aria-live': 'polite' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', {
              text: contractId
                ? `Đang tải phiếu bảo trì FOX-ERP cho ${contractId}…`
                : 'Đang tải phiếu bảo trì từ FOX-ERP…',
            }),
          ])
        );
      } else if (state.maintError) {
        const errActions = [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Thử tải lại',
            onClick: () => loadMaintTicketModal(contractId),
          }),
        ];
        if (state.maintLoginUrl) {
          errActions.push(
            el('button', {
              type: 'button',
              className: 'ri-primary-btn',
              text: state.maintLoginLabel || 'Đăng nhập IAM',
              onClick: () => {
                openPortalCleanLogin('inside', {
                  fallbackUrl: state.maintLoginUrl,
                  title: state.maintLoginLabel || 'Đăng nhập FOX-ERP / Partner',
                  clearIamIdentity: false,
                });
              },
            })
          );
        }
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.maintError }),
            el('div', { className: 'ri-result-actions' }, errActions),
          ])
        );
      } else if (!state.maintTicket) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status' }, [
            el('div', {
              text: `Chưa có phiếu bảo trì trên hợp đồng ${(state.maintContract && state.maintContract.contract) || contractId || ''}.`,
            }),
            state.maintFoxUrl
              ? el('div', { className: 'ri-result-actions' }, [
                  el('button', {
                    type: 'button',
                    className: 'ri-secondary-btn',
                    text: 'Mở FOX-ERP BT',
                    onClick: () =>
                      openExternalOrPortalUrl(state.maintFoxUrl, {
                        mode: 'portal',
                        title: 'Phiếu bảo trì FOX-ERP',
                        pageWindow,
                      }),
                  }),
                ])
              : null,
          ])
        );
      } else {
        const contract = state.maintContract || {};
        const ticket = state.maintTicket;
        const isBusy = Boolean(state.maintBusyKey) || isAnyTicketWriteBusy();
        const isLiveEnv = isUserscriptEnv();
        const persistedMaintBlock = getBlockedTicketOpEntry(
          'bt',
          contract.contract || contractId,
          contract.objId,
          ticket.supId
        );
        const isMaintWriteBlocked =
          isBusy ||
          Boolean(
            persistedMaintBlock &&
              (persistedMaintBlock.state === 'unknown' || persistedMaintBlock.state === 'partial')
          );
        const cloudSummary = evaluateMaintenanceCameraCloud(
          state.maintEditUse,
          state.maintEditReturn
        );
        const buildMaintArmedRow = (opts) =>
          buildSheetArmedConfirmRow({
            ...opts,
            armedField: 'maintArmedAction',
            busyField: 'maintBusyKey',
            disabled: isMaintWriteBlocked || Boolean(opts && opts.disabled),
          });

        if (state.maintTickets.length > 1) {
          const tSel = el(
            'select',
            { className: 'ri-select', id: 'ri-maint-ticket-select', disabled: isBusy },
            state.maintTickets.map((t) =>
              el('option', {
                value: String(t.supId),
                text: `${t.no} — ${t.statusName}${t.flag === 1 ? ' ★Phiếu cuối' : ''}`,
              })
            )
          );
          tSel.value = String(ticket.supId);
          tSel.addEventListener('change', (e) => switchMaintTicketSupId(e.target.value));
          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', {
                className: 'ri-confirm-label',
                for: 'ri-maint-ticket-select',
                text: `Chọn phiếu bảo trì (${state.maintTickets.length} phiếu)`,
              }),
              tSel,
            ])
          );
        }

        const utilBtns = [];
        if (state.maintPartnerUrl) {
          utilBtns.push(
            el('button', {
              type: 'button',
              className: 'ri-sheet-mini-btn is-accent',
              text: 'Mở Chuyển Cloud (Partner)',
              onClick: () =>
                openExternalOrPortalUrl(state.maintPartnerUrl, {
                  mode: 'portal',
                  title: `Chuyển Cloud — ${ticket.no}`,
                  pageWindow,
                }),
            })
          );
        }
        if (state.maintFoxUrl) {
          utilBtns.push(
            el('button', {
              type: 'button',
              className: 'ri-sheet-mini-btn',
              text: 'Mở FOX-ERP',
              onClick: () =>
                openExternalOrPortalUrl(state.maintFoxUrl, {
                  mode: 'portal',
                  title: ticket.no || 'Phiếu bảo trì FOX-ERP',
                  pageWindow,
                }),
            })
          );
        }
        utilBtns.push(
          el('button', {
            type: 'button',
            className: 'ri-sheet-mini-btn',
            disabled: isBusy,
            text: 'Tải lại',
            onClick: () => loadMaintTicketModal(contract.contract || contractId, ticket.supId),
          })
        );

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('div', { className: 'ri-sheet-meta-bar' }, [
              el('span', {
                className: 'ri-sheet-meta-title',
                text: `${ticket.no} • ${ticket.statusName}${ticket.flag === 1 ? ' • Phiếu cuối' : ''}`,
              }),
              el('div', { className: 'ri-sheet-mini-row' }, utilBtns),
            ]),
            el(
              'div',
              {
                className: 'ri-sheet-tabs',
                role: 'tablist',
                'aria-label': 'Mục phiếu bảo trì',
              },
              [
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.maintTab === 'overview' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.maintTab === 'overview' ? ' is-active' : ''}`,
                  text: 'Tổng quan',
                  onClick: () => {
                    state.maintTab = 'overview';
                    state.maintArmedAction = '';
                    renderConfirm();
                  },
                }),
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.maintTab === 'materials' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.maintTab === 'materials' ? ' is-active' : ''}`,
                  text: `Vật tư & Cloud (${state.maintEditUse.length + state.maintEditReturn.length})`,
                  onClick: () => {
                    state.maintTab = 'materials';
                    state.maintArmedAction = '';
                    renderConfirm();
                    loadMaintMaterialCatalogs();
                  },
                }),
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.maintTab === 'service' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.maintTab === 'service' ? ' is-active' : ''}`,
                  text: `Lỗi & Ghi chú (${state.maintEditErrors.length})`,
                  onClick: () => {
                    state.maintTab = 'service';
                    state.maintArmedAction = '';
                    renderConfirm();
                    if (state.maintErrServiceCode) {
                      loadMaintErrorCatalogForService(state.maintErrServiceCode);
                    }
                  },
                }),
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.maintTab === 'complete' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.maintTab === 'complete' ? ' is-active' : ''}`,
                  text: 'Thông tin & Đóng',
                  onClick: () => {
                    state.maintTab = 'complete';
                    state.maintArmedAction = '';
                    renderConfirm();
                  },
                }),
                el('button', {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': state.maintTab === 'lookup' ? 'true' : 'false',
                  className: `ri-sheet-tab${state.maintTab === 'lookup' ? ' is-active' : ''}`,
                  text: 'Tra cứu & Lịch sử',
                  onClick: () => {
                    state.maintTab = 'lookup';
                    state.maintArmedAction = '';
                    renderConfirm();
                    loadMaintLookupSection(state.maintLookupKind || 'appointment');
                  },
                }),
              ]
            ),
          ])
        );

        if (
          persistedMaintBlock &&
          (persistedMaintBlock.state === 'unknown' || persistedMaintBlock.state === 'partial')
        ) {
          sheetParts.push(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': 'warn',
            }, [el('div', { text: buildTicketOpBlockMessage(persistedMaintBlock) })])
          );
        }

        if (state.maintNotice) {
          sheetParts.push(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': state.maintNoticeTone || 'info',
            }, [el('div', { text: state.maintNotice })])
          );
        }

        if (state.maintTab === 'overview') {
          const empLine =
            ticket.mainEmp && ticket.mainEmp.account
              ? [
                  ticket.mainEmp.account,
                  ticket.mainEmp.code ? `(${ticket.mainEmp.code})` : '',
                  ticket.mainEmp.phone,
                  ticket.mainEmp.accountSO ? '[SO]' : '',
                ]
                  .filter(Boolean)
                  .join(' ')
              : 'Chưa phân công';
          const extraEmpLine =
            Array.isArray(ticket.extraEmps) && ticket.extraEmps.length > 0
              ? ticket.extraEmps.map((e) => [e.account, e.phone].filter(Boolean).join(' • ')).join(', ')
              : '';
          const ext = state.maintExtendsData || null;
          const clFlags = [
            ticket.phatSinh7NgayBt === 'Yes' ? '7 Ngày Sau BT' : '',
            ticket.phatSinh7NgayTk === 'Yes' ? '7 Ngày Sau TK' : '',
            ext && ext.hasOtherBacklogs ? 'Tồn PTC chưa xử lý' : '',
            ext && ext.isSwap7d ? '7 ngày sau Swap' : '',
          ]
            .filter(Boolean)
            .join(' • ');

          sheetParts.push(
            buildSheetKvList([
              ['Mã phiếu', ticket.no],
              ['Tình trạng', `${ticket.statusName} (${ticket.finalStatus})`],
              ['Trạng thái HĐ', contract.statusName],
              ['Nguồn tạo CL', ticket.clSourceName],
              ['Khách hàng', contract.fullName],
              ['Địa chỉ', ticket.addressUse || contract.address],
              ['SĐT KH / Hỗ trợ', ticket.supportPhone || contract.phone],
              ['Gói / Loại KN', contract.localTypeDesc],
              ['Tập điểm / POP', ticket.odcCableType || ticket.groupPoints || ticket.popCode],
              ['KTV chính', empLine],
              ['Nhân sự phụ', extraEmpLine],
              ['Đối tác / Block', [ticket.mainEmp && ticket.mainEmp.partnerName, ticket.mainEmp && ticket.mainEmp.blockName].filter(Boolean).join(' • ')],
              ['Đơn vị tạo', ext && ext.creatorDepartment ? `${ext.creatorDepartment} - ${ticket.createBy}` : ticket.createBy],
              ['Loại nhà xác minh', ext && ext.residenceVerifiedDesc ? ext.residenceVerifiedDesc : ''],
              ['Lịch hẹn', ticket.appointmentSummary],
              ['CLPS 30N / 60N', `30N: ${ticket.thirtyCount ?? 0} • 60N: ${ticket.sixtyCount ?? 0}`],
              ['Tồn / Lặp 30N / 60N', `${ticket.backlogHours} giờ • Lặp 30N: ${ticket.thirtyRepeat} • 60N: ${ticket.sixtyRepeat ?? 0}`],
              ['Cảnh báo CL', clFlags],
              ['Ghi nhận C.L', ticket.initDesc || ticket.description],
              ['Camera Cloud', cloudSummary.statusLabel],
              [
                'AccountReplace (Camera)',
                Array.isArray(cloudSummary.replacedAccounts) && cloudSummary.replacedAccounts.length > 0
                  ? cloudSummary.replacedAccounts.join(', ')
                  : '',
              ],
            ])
          );

          const overviewReadActions = [
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              disabled: state.maintExtendsLoading || isBusy,
              text: state.maintExtendsLoading ? 'Đang tải mở rộng…' : 'Tải thông tin mở rộng',
              onClick: () => loadMaintExtendsInModal({ forceReload: true }),
            }),
          ];
          if (ticket.mainEmp && ticket.mainEmp.code) {
            overviewReadActions.push(
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                disabled: state.maintEmpInfoLoading || isBusy,
                text: state.maintEmpInfoLoading ? 'Đang tải KTV…' : 'Xem chi tiết KTV',
                onClick: () => loadMaintEmployeeInfoInModal({ forceReload: true }),
              })
            );
          }
          if (ticket.flag !== 1) {
            overviewReadActions.push(
              buildMaintArmedRow({
                armKey: 'swap_last',
                idleLabel: 'Đặt làm phiếu cuối',
                idleClass: 'ri-secondary-btn',
                confirmLabel: 'Xác nhận đặt phiếu cuối',
                busyKey: 'swap_last',
                onConfirm: handleMaintSwapLastTicket,
              })
            );
          }
          sheetParts.push(el('div', { className: 'ri-result-actions' }, overviewReadActions));

          if (state.maintEmpInfoError) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
                el('div', { text: state.maintEmpInfoError }),
              ])
            );
          } else if (state.maintEmpInfoData) {
            const empD = state.maintEmpInfoData;
            sheetParts.push(
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('span', { className: 'ri-confirm-label', text: 'Chi tiết nhân sự KTV chính (Chỉ đọc)' }),
                buildSheetKvList([
                  ['Mã nhân sự', empD.employeeCode],
                  ['Họ và tên', empD.name],
                  ['Số điện thoại', empD.mobilePhone],
                  ['Thâm niên', empD.seniorityYears ? `${empD.seniorityYears} năm` : '—'],
                  ['Email', empD.email],
                ]),
              ])
            );
          }

          const repNameIn = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-maint-rep-name',
            placeholder: 'Họ tên người đại diện…',
            value: state.maintRepName || '',
          });
          repNameIn.value = state.maintRepName || '';
          repNameIn.addEventListener('input', (e) => {
            state.maintRepName = e.target.value;
          });

          const repRelIn = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-maint-rep-rel',
            placeholder: 'Quan hệ với chủ hợp đồng…',
            value: state.maintRepRelation || '',
          });
          repRelIn.value = state.maintRepRelation || '';
          repRelIn.addEventListener('input', (e) => {
            state.maintRepRelation = e.target.value;
          });

          const repPhoneIn = el('input', {
            type: 'tel',
            inputmode: 'numeric',
            className: 'ri-confirm-input',
            id: 'ri-maint-rep-phone',
            placeholder: 'Số điện thoại người đại diện…',
            value: state.maintRepPhone || '',
          });
          repPhoneIn.value = state.maintRepPhone || '';
          repPhoneIn.addEventListener('input', (e) => {
            state.maintRepPhone = e.target.value;
          });

          sheetParts.push(
            el('details', { className: 'ri-confirm-input-wrap' }, [
              el('summary', { className: 'ri-summary-toggle', text: 'Thông tin người đại diện & Biên bản NT' }),
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('label', { className: 'ri-confirm-label', for: 'ri-maint-rep-name', text: 'Họ tên đại diện' }),
                repNameIn,
                el('label', { className: 'ri-confirm-label', for: 'ri-maint-rep-rel', text: 'Quan hệ' }),
                repRelIn,
                el('label', { className: 'ri-confirm-label', for: 'ri-maint-rep-phone', text: 'SĐT đại diện' }),
                repPhoneIn,
                el('div', { className: 'ri-result-actions' }, [
                  buildMaintArmedRow({
                    armKey: 'save_rep',
                    idleLabel: 'Lưu thông tin đại diện',
                    idleClass: 'ri-primary-btn',
                    confirmLabel: 'Xác nhận lưu đại diện',
                    busyKey: 'save_rep',
                    onConfirm: handleMaintSaveRep,
                  }),
                ]),
              ]),
              state.maintBbntRecords.length > 0
                ? el('div', { className: 'ri-confirm-input-wrap' }, [
                    el(
                      'div',
                      { className: 'ri-history-list' },
                      state.maintBbntRecords.map((rec) =>
                        el('div', { className: 'ri-history-card' }, [
                          el('div', {
                            className: 'ri-history-macs',
                            text: `${rec.Code || 'BBNT'} • ${rec.Confirm ? 'Đã xác nhận' : rec.StatusRender === 1 ? 'Đã tạo' : 'Chưa tạo'}`,
                          }),
                          el('div', {
                            className: 'ri-history-meta',
                            text: [rec.Name || 'Biên bản nghiệm thu Bảo trì', rec.CreateDate || '']
                              .filter(Boolean)
                              .join(' • '),
                          }),
                        ])
                      )
                    ),
                    el('div', { className: 'ri-result-actions' }, [
                      el('button', {
                        type: 'button',
                        className: 'ri-secondary-btn',
                        disabled: state.maintBbntOpening || isBusy,
                        text: state.maintBbntOpening ? 'Đang mở BBNT…' : 'Xem BBNT trên FOX-ERP',
                        onClick: handleMaintOpenBbntView,
                      }),
                    ]),
                  ])
                : el('div', { className: 'ri-field-hint', text: 'Chưa có Biên bản nghiệm thu bảo trì.' }),
            ])
          );
        } else if (state.maintTab === 'materials') {
          const badgeTone =
            cloudSummary.statusCode === 'transferred'
              ? 'is-done'
              : cloudSummary.statusCode === 'ready'
              ? 'is-ready'
              : 'is-pending';

          sheetParts.push(
            el('div', { className: 'ri-cloud-card' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', { className: 'ri-confirm-label', text: 'Reset MAC Camera / Chuyển Cloud' }),
                el('span', {
                  className: `ri-cloud-badge ${badgeTone}`,
                  text: cloudSummary.statusLabel,
                }),
              ]),
              el('div', { className: 'ri-cloud-hint', text: cloudSummary.hint }),
              Array.isArray(cloudSummary.replacedAccounts) && cloudSummary.replacedAccounts.length > 0
                ? el('div', {
                    className: 'ri-history-meta',
                    text: `AccountReplace: ${cloudSummary.replacedAccounts.join(', ')}`,
                  })
                : null,
              el('div', { className: 'ri-result-actions' }, [
                state.maintPartnerUrl
                  ? el('button', {
                      type: 'button',
                      className: 'ri-primary-btn',
                      disabled: isBusy,
                      text: 'Mở Chuyển Cloud (Partner)',
                      onClick: () =>
                        openExternalOrPortalUrl(state.maintPartnerUrl, {
                          mode: 'portal',
                          title: `Chuyển Cloud — ${ticket.no}`,
                          pageWindow,
                        }),
                    })
                  : null,
                el('button', {
                  type: 'button',
                  className: 'ri-secondary-btn',
                  disabled: isBusy || state.maintMatCatalogLoading,
                  text: 'Tải lại vật tư',
                  onClick: async () => {
                    await refreshMaintDetailInModal();
                    await loadMaintMaterialCatalogs({ forceReload: true });
                  },
                }),
              ]),
            ])
          );

          if (state.maintMatCatalogLoading) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status is-loading' }, [
                el('span', { className: 'ri-spinner' }),
                el('span', { text: 'Đang tải danh mục vật tư, kho MAC & lịch sử MAC Camera…' }),
              ])
            );
          } else if (state.maintMatCatalogError) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
                el('div', { text: state.maintMatCatalogError }),
              ])
            );
          }

          const svcOpts = parseMaintenanceComboOptions(
            state.maintComboConfig,
            MAINT_CATALOG_KEYS.SERVICES
          );
          const causeOpts = parseMaintenanceComboOptions(
            state.maintComboConfig,
            MAINT_CATALOG_KEYS.EQUIP_RETURN_CAUSE
          );

          function buildMaintMatSection(isRetFlag) {
            const isUse = isRetFlag === 2;
            const rows = isUse ? state.maintEditUse : state.maintEditReturn;
            const searchField = isUse ? 'maintEquipSearchUse' : 'maintEquipSearchRet';
            const pickField = isUse ? 'maintEquipPickUse' : 'maintEquipPickRet';
            const qtyField = isUse ? 'maintEquipQtyUse' : 'maintEquipQtyRet';
            const pickerSel = el('select', {
              className: 'ri-select',
              id: isUse ? 'ri-maint-mat-use-sel' : 'ri-maint-mat-ret-sel',
            });

            function fillCatalogSelect(filterRaw) {
              const needle = maintFoldText(filterRaw);
              const matched = (state.maintEquipInfos || []).filter(
                (item) =>
                  !needle ||
                  maintFoldText(item.Description || item.Name).includes(needle) ||
                  maintFoldText(item.ParentName).includes(needle)
              );
              pickerSel.textContent = '';
              if (matched.length === 0) {
                pickerSel.appendChild(
                  el('option', { value: '', text: '-- Không tìm thấy vật tư --' })
                );
                state[pickField] = '';
                return;
              }
              for (const item of matched) {
                pickerSel.appendChild(
                  el('option', {
                    value: String(item.IdCode),
                    text: `${item.Description || item.Name}${item.IsMac === 1 ? ' [MAC]' : ''}`,
                  })
                );
              }
              if (!matched.some((m) => String(m.IdCode) === String(state[pickField]))) {
                state[pickField] = String(matched[0].IdCode);
              }
              pickerSel.value = String(state[pickField]);
            }

            fillCatalogSelect(state[searchField] || '');
            pickerSel.addEventListener('change', (e) => {
              state[pickField] = e.target.value;
            });

            const searchIn = el('input', {
              type: 'search',
              className: 'ri-confirm-input',
              placeholder: isUse
                ? 'Tìm vật tư sử dụng (VD: FCAM, AX1800, Cáp)…'
                : 'Tìm vật tư thu hồi (VD: FCAM, Modem)…',
              value: state[searchField] || '',
            });
            searchIn.value = state[searchField] || '';
            searchIn.addEventListener('input', (e) => {
              state[searchField] = e.target.value;
              fillCatalogSelect(e.target.value);
            });

            const qtyIn = el('input', {
              type: 'number',
              min: '1',
              className: 'ri-confirm-input ri-mat-qty',
              value: state[qtyField] || '1',
            });
            qtyIn.value = state[qtyField] || '1';
            qtyIn.addEventListener('input', (e) => {
              state[qtyField] = e.target.value;
            });

            return el('div', { className: 'ri-confirm-input-wrap' }, [
              el('span', {
                className: 'ri-confirm-label',
                text: `${isUse ? 'Vật tư sử dụng' : 'Vật tư thu hồi'} (${rows.length} dòng)`,
              }),
              searchIn,
              el('div', { className: 'ri-mat-add-row' }, [
                pickerSel,
                qtyIn,
                el('button', {
                  type: 'button',
                  className: 'ri-secondary-btn ri-mat-add-btn',
                  disabled: isBusy || state.maintEquipInfos.length === 0,
                  text: '+ Thêm',
                  onClick: () => handleMaintAddMaterial(isRetFlag),
                }),
              ]),
              rows.length === 0
                ? el('div', { className: 'ri-field-hint', text: isUse ? 'Chưa có vật tư sử dụng.' : 'Chưa có vật tư thu hồi.' })
                : el(
                    'div',
                    { className: 'ri-history-list' },
                    rows.map((row, idx) => {
                      const checkReplace = Number(row.CheckReplace || 0);
                      const isLockedCloud = checkReplace === 2;
                      const isCameraRow = String(row.ParentName || '').trim() === 'FPT Camera';
                      const macPool = isUse
                        ? (state.maintMacPartners || [])
                            .filter((m) => m && Number(m.id) === Number(row.CodeID))
                            .map((m) => String(m.mac || '').trim())
                        : row.ParentName === 'FPT Camera'
                        ? [
                            ...new Set([
                              ...(state.maintCamHistory || []),
                              ...(state.maintMacUseds || [])
                                .filter((m) => m && Number(m.id) === Number(row.CodeID))
                                .map((m) => String(m.mac || '').trim()),
                            ]),
                          ]
                        : (state.maintMacUseds || [])
                            .filter((m) => m && Number(m.id) === Number(row.CodeID))
                            .map((m) => String(m.mac || '').trim());
                      const cleanMacPool = [...new Set(macPool.filter(Boolean))];
                      if (row.MacAddress && !cleanMacPool.includes(row.MacAddress)) {
                        cleanMacPool.unshift(row.MacAddress);
                      }

                      const rowControls = [];
                      if (isUse) {
                        const fnSel = el('select', { className: 'ri-select' });
                        const fnTitles = [...new Set([
                          ...(svcOpts.map((s) => s.title)),
                          row.FunctionName || '',
                          row.ParentName || '',
                        ].filter(Boolean))];
                        fnSel.appendChild(el('option', { value: '', text: '-- Chức năng --' }));
                        for (const ft of fnTitles) {
                          fnSel.appendChild(el('option', { value: ft, text: ft }));
                        }
                        fnSel.value = row.FunctionName || '';
                        fnSel.disabled = isLockedCloud;
                        fnSel.addEventListener('change', (e) => {
                          row.FunctionName = e.target.value;
                          if (Number(row.IsMac) === 1 && e.target.value === 'Modem' && state.maintModemCallerId) {
                            row.MacAddress = state.maintModemCallerId;
                            renderConfirm();
                          }
                        });
                        rowControls.push(fnSel);
                      }

                      if (Number(row.IsMac) === 1) {
                        const macSel = el('select', { className: 'ri-select' });
                        macSel.appendChild(
                          el('option', {
                            value: '',
                            text: cleanMacPool.length
                              ? `-- Chọn MAC (${cleanMacPool.length}) --`
                              : '-- Nhập MAC bên dưới --',
                          })
                        );
                        for (const m of cleanMacPool) {
                          macSel.appendChild(el('option', { value: m, text: m }));
                        }
                        macSel.value = row.MacAddress || '';
                        macSel.disabled = isLockedCloud;
                        const macIn = el('input', {
                          type: 'text',
                          className: 'ri-confirm-input',
                          placeholder: isUse ? 'MAC sử dụng…' : 'MAC thu hồi…',
                          value: row.MacAddress || '',
                        });
                        macIn.value = row.MacAddress || '';
                        macIn.disabled = isLockedCloud;
                        macSel.addEventListener('change', (e) => {
                          row.MacAddress = e.target.value;
                          macIn.value = e.target.value;
                        });
                        macIn.addEventListener('input', (e) => {
                          row.MacAddress = e.target.value.trim();
                        });
                        rowControls.push(macSel, macIn);
                      } else {
                        const qIn = el('input', {
                          type: 'number',
                          min: '0',
                          className: 'ri-confirm-input',
                          value: String(row.Quantity ?? 1),
                        });
                        qIn.value = String(row.Quantity ?? 1);
                        qIn.disabled = isLockedCloud;
                        qIn.addEventListener('input', (e) => {
                          row.Quantity = Number(e.target.value) || 0;
                        });
                        rowControls.push(qIn);
                      }

                      if (!isUse) {
                        const causeSel = el('select', { className: 'ri-select' });
                        const hasZero = causeOpts.some((c) => Number(c.value ?? c.code) === 0);
                        if (!hasZero) {
                          causeSel.appendChild(
                            el('option', { value: '0', text: 'Thu hồi bình thường (nhập MAC)' })
                          );
                        }
                        for (const c of causeOpts) {
                          const cVal = c.value !== null ? String(c.value) : String(c.code);
                          causeSel.appendChild(el('option', { value: cVal, text: c.title }));
                        }
                        causeSel.value = String(row.CauseReturn ?? 0);
                        causeSel.disabled = isLockedCloud;
                        causeSel.addEventListener('change', (e) => {
                          row.CauseReturn = Number(e.target.value) || 0;
                        });
                        rowControls.push(causeSel);
                      }

                      const matMetaParts = [];
                      if (isLockedCloud) {
                        matMetaParts.push('Đã chuyển Cloud (CheckReplace=2)');
                        if (row.AccountReplace) {
                          matMetaParts.push(`AccountReplace: ${row.AccountReplace}`);
                        }
                        if (!isUse && isCameraRow) {
                          matMetaParts.push('Trên mẫu Partner có icon (−) (người dùng nhận diện là hoàn tác, chưa xác minh — app đang khóa)');
                        }
                      } else if (checkReplace === 1) {
                        matMetaParts.push('CheckReplace=1');
                      } else if (!isCameraRow && Number(cloudSummary.transferredCount || 0) > 0) {
                        matMetaParts.push('Vật tư không thuộc FPT Camera (CheckReplace=0, không khóa theo Camera)');
                      }

                      return el('div', { className: 'ri-mat-card' }, [
                        el('div', { className: 'ri-inline-head' }, [
                          el('span', {
                            className: 'ri-history-macs',
                            text: `${row.EQuipmentName || row.DBName || 'Thiết bị'}${Number(row.IsMac) === 1 ? '' : ` (SL: ${row.Quantity})`}`,
                          }),
                          isLockedCloud
                            ? el('span', {
                                className: 'ri-cloud-badge is-done',
                                text: 'Đã chuyển Cloud (Khóa)',
                              })
                            : el('button', {
                                type: 'button',
                                className: 'ri-text-btn',
                                disabled: isBusy,
                                text: 'Xóa',
                                onClick: () => {
                                  rows.splice(idx, 1);
                                  renderConfirm();
                                },
                              }),
                        ]),
                        matMetaParts.length > 0
                          ? el('div', {
                              className: 'ri-history-meta',
                              text: matMetaParts.join(' • '),
                            })
                          : null,
                        el('div', { className: 'ri-mat-row-grid' }, rowControls),
                      ]);
                    })
                  ),
            ]);
          }

          sheetParts.push(
            buildMaintMatSection(2),
            buildMaintMatSection(1),
            el('div', {
              className: 'ri-field-hint',
              text: 'Mỗi thao tác đều xác nhận 2 bước, gửi 1 lần và tự đọc lại vật tư để kiểm chứng (nếu thay FPT Camera dùng thêm nút Mở Chuyển Cloud trên Partner).',
            }),
            el('div', { className: 'ri-result-actions' }, [
              buildMaintArmedRow({
                armKey: 'save_materials',
                idleLabel: 'Lưu vật tư sử dụng & thu hồi',
                idleClass: 'ri-primary-btn',
                confirmLabel: 'Xác nhận lưu vật tư lên FOX-ERP',
                busyKey: 'save_materials',
                disabled: isMaintWriteBlocked,
                title: 'Lưu điều chỉnh vật tư lên FOX-ERP và đọc lại để xác minh.',
                onConfirm: handleMaintSaveMaterials,
              }),
            ])
          );
        } else if (state.maintTab === 'service') {
          const catInit = state.maintCatalogInit || {};
          const svcList = (catInit.Service && catInit.Service.Infos) || [];
          const initAll = (catInit.InitStatus && catInit.InitStatus.Infos) || [];
          const curSvc = String(state.maintErrServiceCode || '');
          const curInit = String(state.maintErrInitCode || '');
          const curEl = String(state.maintErrElementCode || '');
          const curReason = String(state.maintErrReasonCode || '');
          const expLookup = buildMaintenanceExportCatalogLookup(state.maintExportCatalog);

          const filteredInits = initAll.filter(
            (i) =>
              i &&
              i.Enabled !== false &&
              maintMatchesErrorTreeAncestors(i.InfoBases, 1, [curSvc])
          );

          const rawErrCat = (state.maintErrorCatalog && state.maintErrorCatalog[curSvc]) || {};
          const errCat = enrichMaintenanceErrorCatalog(rawErrCat, state.maintExportCatalog);
          const elAll = (errCat.ErrorElement && errCat.ErrorElement.Infos) || [];
          const filteredEls = elAll.filter(
            (x) =>
              x &&
              x.Enabled !== false &&
              (!curInit || maintMatchesErrorTreeAncestors(x.InfoBases, 2, [curSvc, curInit]))
          );

          const rsAll = (errCat.ErrorReason && errCat.ErrorReason.Infos) || [];
          const filteredReasons = rsAll.filter(
            (x) =>
              x &&
              x.Enabled !== false &&
              (!curEl ||
                maintMatchesErrorTreeAncestors(x.InfoBases, 3, [curSvc, curInit, curEl]))
          );

          const procAll = (errCat.ProcessingDiretions && errCat.ProcessingDiretions.Infos) || [];
          const filteredProcs = procAll.filter(
            (x) =>
              x &&
              x.Enabled !== false &&
              (!curReason ||
                maintMatchesErrorTreeAncestors(x.InfoBases, 4, [
                  curSvc,
                  curInit,
                  curEl,
                  curReason,
                ]))
          );

          const svcSel = el('select', { className: 'ri-select', id: 'ri-maint-err-svc' }, [
            el('option', { value: '', text: '-- Chọn dịch vụ --' }),
            ...svcList.map((s) => el('option', { value: String(s.Code), text: s.Desc || s.Code })),
          ]);
          svcSel.value = curSvc;
          svcSel.addEventListener('change', (e) => {
            state.maintErrServiceCode = e.target.value;
            state.maintErrInitCode = '';
            state.maintErrElementCode = '';
            state.maintErrReasonCode = '';
            state.maintErrProcCode = '';
            state.maintErrCatalogSeq = (Number(state.maintErrCatalogSeq) || 0) + 1;
            state.maintErrorCatalogLoading = false;
            state.maintErrorCatalogError = '';
            renderConfirm();
            if (e.target.value) loadMaintErrorCatalogForService(e.target.value);
          });

          const initSel = el('select', { className: 'ri-select', id: 'ri-maint-err-init' }, [
            el('option', { value: '', text: '-- Chọn tình trạng ban đầu --' }),
            ...filteredInits.map((i) => el('option', { value: String(i.Code), text: i.Desc || i.Code })),
          ]);
          initSel.value = state.maintErrInitCode || '';
          initSel.addEventListener('change', (e) => {
            state.maintErrInitCode = e.target.value;
            state.maintErrElementCode = '';
            state.maintErrReasonCode = '';
            state.maintErrProcCode = '';
            renderConfirm();
          });

          const elSel = el('select', { className: 'ri-select', id: 'ri-maint-err-el' }, [
            el('option', { value: '', text: '-- Chọn phần tử lỗi --' }),
            ...filteredEls.map((x) => el('option', { value: String(x.Code), text: x.Desc || x.Code })),
          ]);
          elSel.value = state.maintErrElementCode || '';
          elSel.addEventListener('change', (e) => {
            state.maintErrElementCode = e.target.value;
            state.maintErrReasonCode = '';
            state.maintErrProcCode = '';
            renderConfirm();
          });

          const rsSel = el('select', { className: 'ri-select', id: 'ri-maint-err-rs' }, [
            el('option', { value: '', text: '-- Chọn nguyên nhân lỗi --' }),
            ...filteredReasons.map((x) => el('option', { value: String(x.Code), text: x.Desc || x.Code })),
          ]);
          rsSel.value = state.maintErrReasonCode || '';
          rsSel.addEventListener('change', (e) => {
            state.maintErrReasonCode = e.target.value;
            state.maintErrProcCode = '';
            renderConfirm();
          });

          const procSel = el('select', { className: 'ri-select', id: 'ri-maint-err-proc' }, [
            el('option', { value: '', text: '-- Chọn hướng xử lý --' }),
            ...filteredProcs.map((x) => el('option', { value: String(x.Code), text: x.Desc || x.Code })),
          ]);
          procSel.value = state.maintErrProcCode || '';
          procSel.addEventListener('change', (e) => {
            state.maintErrProcCode = e.target.value;
          });

          const resolveDesc = (arr, code, fallbackFn = null, extra = {}) => {
            const clean = String(code ?? '').trim();
            if (!clean) return '—';
            const hit = (arr || []).find(
              (x) =>
                x &&
                String(x.Code) === clean &&
                (extra.LevelId === undefined ||
                  x.LevelId === undefined ||
                  Number(x.LevelId) === Number(extra.LevelId))
            );
            const direct = hit && String(hit.Desc || hit.Tittle || '').trim();
            if (direct) return direct;
            if (typeof fallbackFn === 'function') {
              const expTxt = fallbackFn({ Code: clean, ...extra });
              if (expTxt) return expTxt;
            }
            return clean;
          };

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('span', { className: 'ri-confirm-label', text: 'Ghi nhận ban đầu & Nguyên nhân lỗi' }),
              svcSel,
              initSel,
              state.maintErrorCatalogLoading
                ? el('div', { className: 'ri-field-hint', text: 'Đang tải cây nguyên nhân lỗi…' })
                : state.maintErrorCatalogError
                ? el('div', {
                    className: 'ri-field-hint',
                    'data-state': 'warn',
                    text: state.maintErrorCatalogError,
                  })
                : null,
              elSel,
              rsSel,
              procSel,
              el('div', { className: 'ri-result-actions' }, [
                el('button', {
                  type: 'button',
                  className: 'ri-secondary-btn',
                  disabled: isMaintWriteBlocked,
                  text: '+ Thêm dòng lỗi',
                  onClick: () => {
                    if (!state.maintErrServiceCode || !state.maintErrInitCode) {
                      state.maintNotice = 'Vui lòng chọn ít nhất Dịch vụ và Tình trạng ban đầu.';
                      state.maintNoticeTone = 'error';
                      renderConfirm();
                      return;
                    }
                    const chosenProc = filteredProcs.find(
                      (p) => String(p.Code) === String(state.maintErrProcCode)
                    );
                    state.maintEditErrors.push({
                      ServiceCode: state.maintErrServiceCode,
                      InitStatusCode: state.maintErrInitCode,
                      ErrorElementCode: state.maintErrElementCode || '',
                      ErrorReasonCode: state.maintErrReasonCode || '',
                      ProcessingDiretions: state.maintErrProcCode
                        ? [
                            {
                              ProcessingDiretionCode: state.maintErrProcCode,
                              LevelId: Number((chosenProc && chosenProc.LevelId) || 5001),
                            },
                          ]
                        : [],
                    });
                    state.maintNotice = '';
                    renderConfirm();
                  },
                }),
                buildMaintArmedRow({
                  armKey: 'save_errors',
                  idleLabel: 'Lưu nguyên nhân lỗi',
                  idleClass: 'ri-primary-btn',
                  confirmLabel: 'Xác nhận lưu nguyên nhân lỗi',
                  busyKey: 'save_errors',
                  disabled: isMaintWriteBlocked,
                  title: 'Lưu ghi nhận ban đầu & cây nguyên nhân lỗi lên FOX-ERP (gửi 1 lần + đọc lại).',
                  onConfirm: handleMaintSaveErrors,
                }),
              ]),
              state.maintEditErrors.length === 0
                ? el('div', { className: 'ri-field-hint', text: 'Chưa có dòng nguyên nhân lỗi nào trên phiếu.' })
                : el(
                    'div',
                    { className: 'ri-history-list' },
                    state.maintEditErrors.map((errRow, idx) => {
                      const rawRowCat =
                        (state.maintErrorCatalog && state.maintErrorCatalog[errRow.ServiceCode]) || {};
                      const catForSvc = enrichMaintenanceErrorCatalog(
                        rawRowCat,
                        state.maintExportCatalog
                      );
                      const elTxt = errRow.ErrorElementCode
                        ? resolveDesc(
                            catForSvc.ErrorElement && catForSvc.ErrorElement.Infos,
                            errRow.ErrorElementCode,
                            expLookup.elementDesc
                          )
                        : '';
                      const rsTxt = errRow.ErrorReasonCode
                        ? resolveDesc(
                            catForSvc.ErrorReason && catForSvc.ErrorReason.Infos,
                            errRow.ErrorReasonCode,
                            expLookup.reasonDesc
                          )
                        : '';
                      const prTxt = (errRow.ProcessingDiretions || [])
                        .map((d) =>
                          resolveDesc(
                            catForSvc.ProcessingDiretions && catForSvc.ProcessingDiretions.Infos,
                            d.ProcessingDiretionCode,
                            expLookup.directionDesc,
                            { LevelId: d.LevelId }
                          )
                        )
                        .filter(Boolean)
                        .join(', ');
                      return el('div', { className: 'ri-history-card' }, [
                        el('div', { className: 'ri-inline-head' }, [
                          el('span', {
                            className: 'ri-history-macs',
                            text: `${resolveDesc(svcList, errRow.ServiceCode)} • ${resolveDesc(initAll, errRow.InitStatusCode)}`,
                          }),
                          el('button', {
                            type: 'button',
                            className: 'ri-text-btn',
                            disabled: isBusy,
                            text: 'Xóa',
                            onClick: () => {
                              state.maintEditErrors.splice(idx, 1);
                              renderConfirm();
                            },
                          }),
                        ]),
                        el('div', {
                          className: 'ri-history-meta',
                          text: [elTxt && `Phần tử: ${elTxt}`, rsTxt && `Lỗi: ${rsTxt}`, prTxt && `Xử lý: ${prTxt}`]
                            .filter(Boolean)
                            .join(' • ') || 'Chưa chọn chi tiết phần tử / nguyên nhân.',
                        }),
                      ]);
                    })
                  ),
            ])
          );

          const noteCodeSel = el('select', { className: 'ri-select', id: 'ri-maint-note-code' }, [
            el('option', { value: MAINT_DISCUSSION_CODES.TICKET_NOTE, text: 'Ghi chú phiếu (TICKET_NOTE)' }),
            el('option', { value: MAINT_DISCUSSION_CODES.ERROR_REASON_DESC, text: 'Ghi chú nguyên nhân (ERROR_REASON_DESC)' }),
          ]);
          noteCodeSel.value = state.maintNoteCode || MAINT_DISCUSSION_CODES.TICKET_NOTE;
          noteCodeSel.addEventListener('change', (e) => {
            state.maintNoteCode = e.target.value;
          });

          const noteArea = el('textarea', {
            className: 'ri-textarea',
            id: 'ri-maint-note-input',
            placeholder: 'Nhập ghi chú xử lý / nguyên nhân lỗi…',
          });
          noteArea.value = state.maintNoteDraft || '';
          noteArea.addEventListener('input', (e) => {
            state.maintNoteDraft = e.target.value;
          });

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('span', { className: 'ri-confirm-label', text: `Ghi chú trên phiếu (${state.maintDiscussions.length})` }),
              noteCodeSel,
              noteArea,
              el('div', { className: 'ri-result-actions' }, [
                el('button', {
                  type: 'button',
                  className: 'ri-primary-btn',
                  disabled: isMaintWriteBlocked,
                  text: state.maintBusyKey === 'add_note' ? 'Đang gửi…' : 'Gửi ghi chú',
                  onClick: handleMaintAddNote,
                }),
              ]),
              state.maintDiscussions.length > 0
                ? el(
                    'div',
                    { className: 'ri-history-list' },
                    state.maintDiscussions.map((d) =>
                      el('div', { className: 'ri-history-card' }, [
                        el('div', {
                          className: 'ri-history-macs',
                          text: `${d.Code || 'NOTE'} • ${d.CreateBy || 'Hệ thống'}${d.CreateAt ? ` • ${d.CreateAt}` : ''}`,
                        }),
                        el('div', { className: 'ri-history-meta', text: d.Note || d.Description || '' }),
                      ])
                    )
                  )
                : el('div', { className: 'ri-field-hint', text: 'Chưa có ghi chú nào.' }),
            ])
          );
        } else if (state.maintTab === 'complete') {
          function buildMaintComboSelect(id, label, key, curVal, onChange) {
            const opts = parseMaintenanceComboOptions(state.maintComboConfig, key);
            const sel = el('select', { className: 'ri-select', id }, [
              el('option', { value: '', text: '-- Không chọn --' }),
              ...opts.map((o) => el('option', { value: o.code, text: o.title || o.code })),
            ]);
            sel.value = String(curVal || '');
            sel.addEventListener('change', (e) => onChange(e.target.value));
            return el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', { className: 'ri-confirm-label', for: id, text: label }),
              sel,
            ]);
          }

          const l1In = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-maint-link1',
            placeholder: 'Mối nối 1…',
            value: state.maintLink1 || '',
          });
          l1In.value = state.maintLink1 || '';
          l1In.addEventListener('input', (e) => {
            state.maintLink1 = e.target.value;
          });

          const l2In = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-maint-link2',
            placeholder: 'Mối nối 2…',
            value: state.maintLink2 || '',
          });
          l2In.value = state.maintLink2 || '';
          l2In.addEventListener('input', (e) => {
            state.maintLink2 = e.target.value;
          });

          const lenIn = el('input', {
            type: 'number',
            min: '0',
            className: 'ri-confirm-input',
            id: 'ri-maint-len-link',
            value: state.maintLengthLink || '0',
          });
          lenIn.value = state.maintLengthLink || '0';
          lenIn.addEventListener('input', (e) => {
            state.maintLengthLink = e.target.value;
          });

          const allowedStatuses = filterAllowedMaintenanceStatuses(
            state.maintComboConfig,
            ticket.finalStatus,
            Boolean(state.maintPermissions && state.maintPermissions.IsUpdateCompleteAndFollowing)
          );
          const statusSel = el(
            'select',
            { className: 'ri-select', id: 'ri-maint-final-status' },
            allowedStatuses.map((s) =>
              el('option', { value: String(s.value ?? s.code), text: s.title })
            )
          );
          if (allowedStatuses.some((s) => String(s.value ?? s.code) === String(state.maintTargetStatus))) {
            statusSel.value = String(state.maintTargetStatus);
          }
          statusSel.addEventListener('change', (e) => {
            state.maintTargetStatus = e.target.value;
            renderConfirm();
          });

          const selectedStatusObj = allowedStatuses.find(
            (s) => String(s.value ?? s.code) === String(state.maintTargetStatus)
          );
          const canReturn = canReturnMaintenanceTicketStatus({
            ticket,
            permissions: state.maintPermissions,
            reimbursementStatus: state.maintReimbursementStatus,
          });

          sheetParts.push(
            buildMaintComboSelect(
              'ri-maint-urgent',
              'Độ ưu tiên',
              MAINT_CATALOG_KEYS.URGENT,
              state.maintUrgent,
              (v) => {
                state.maintUrgent = v;
              }
            ),
            buildMaintComboSelect(
              'ri-maint-hifpt',
              'Nguyên nhân chưa cài đặt HiFPT',
              MAINT_CATALOG_KEYS.NON_SET_HIFPT,
              state.maintNonSetHiFpt,
              (v) => {
                state.maintNonSetHiFpt = v;
              }
            ),
            buildMaintComboSelect(
              'ri-maint-incable',
              'Nguyên nhân sử dụng măng xông',
              MAINT_CATALOG_KEYS.REASON_IN_CABLE,
              state.maintReasonInCable,
              (v) => {
                state.maintReasonInCable = v;
              }
            ),
            buildMaintComboSelect(
              'ri-maint-mybao',
              'Nguyên nhân chưa nghiệm thu Mỹ Báo',
              MAINT_CATALOG_KEYS.REASON_MY_BAO,
              state.maintReasonMyBao,
              (v) => {
                state.maintReasonMyBao = v;
              }
            ),
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', { className: 'ri-confirm-label', for: 'ri-maint-link1', text: 'Mối nối 1 / Mối nối 2 / Chiều dài (m)' }),
              el('div', { className: 'ri-mat-row-grid' }, [l1In, l2In, lenIn]),
            ]),
            el('div', { className: 'ri-result-actions' }, [
              buildMaintArmedRow({
                armKey: 'save_info',
                idleLabel: 'Lưu thông tin bảo trì',
                idleClass: 'ri-secondary-btn',
                confirmLabel: 'Xác nhận lưu thông tin',
                busyKey: 'save_info',
                onConfirm: () => handleMaintSaveInfoOrStatus(false),
              }),
            ]),
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', {
                className: 'ri-confirm-label',
                for: 'ri-maint-final-status',
                text: 'Kết quả xử lý / Đóng phiếu bảo trì',
              }),
              statusSel,
              selectedStatusObj && selectedStatusObj.code === 'Complete'
                ? el('div', {
                    className: 'ri-field-hint',
                    text: `Khi chọn Hoàn tất, hệ thống sẽ gửi kèm ${state.maintEditErrors.filter((r) => r.ErrorElementCode || r.ErrorReasonCode).length} dòng Nguyên nhân lỗi đã khai báo.`,
                  })
                : null,
              el('div', { className: 'ri-result-actions' }, [
                buildMaintArmedRow({
                  armKey: 'update_status',
                  idleLabel: 'Cập nhật / Đóng phiếu BT',
                  idleClass: 'ri-primary-btn',
                  confirmLabel: 'Xác nhận cập nhật / đóng phiếu',
                  busyKey: 'update_status',
                  disabled: isMaintWriteBlocked,
                  title: 'Cập nhật kết quả xử lý / đóng phiếu bảo trì lên FOX-ERP và đọc lại kiểm chứng.',
                  onConfirm: () => handleMaintSaveInfoOrStatus(true),
                }),
              ]),
            ])
          );

          if (ticket.statusBucket === 'complete' || ticket.statusBucket === 'close') {
            sheetParts.push(
              el('div', { className: 'ri-confirm-input-wrap' }, [
                state.maintReimbursementStatus === 1
                  ? el('div', {
                      className: 'ri-sheet-status',
                      'data-tone': 'info',
                      text: 'Vật tư đã đề nghị hoàn ứng — không thể trả tình trạng trực tiếp.',
                    })
                  : state.maintReimbursementStatus > 1
                  ? el('div', {
                      className: 'ri-sheet-status',
                      'data-tone': 'ok',
                      text: 'Vật tư đã hoàn ứng.',
                    })
                  : canReturn
                  ? buildMaintArmedRow({
                      armKey: 'return_status',
                      idleLabel: 'Trả tình trạng phiếu',
                      idleClass: 'ri-danger-btn',
                      confirmLabel: 'Xác nhận trả tình trạng về Đang xử lý',
                      busyKey: 'return_status',
                      disabled: isMaintWriteBlocked,
                      title: 'Trả tình trạng phiếu đã kết thúc về trạng thái tồn để xử lý lại.',
                      onConfirm: handleMaintReturnStatus,
                    })
                  : el('div', {
                      className: 'ri-field-hint',
                      text:
                        state.maintPermissions &&
                        Object.prototype.hasOwnProperty.call(state.maintPermissions, 'IsReturnStatus') &&
                        !state.maintPermissions.IsReturnStatus
                          ? 'Tài khoản hiện tại không có quyền Trả tình trạng (IsReturnStatus=false).'
                          : 'Phiếu đã kết thúc ngoài tháng hiện tại hoặc không phải phiếu cuối — không mở Trả tình trạng.',
                    }),
              ])
            );
          }
        } else if (state.maintTab === 'lookup') {
          const maintLookupDefs = [
            ['appointment', 'Lịch sử hẹn'],
            ['assignment', 'Lịch sử phân công'],
            ['checklist_es', 'Checklist ES'],
            ['error_equip', 'Thiết bị lỗi'],
            ['connection', 'Thông số kết nối'],
            ['hifpt', 'Cài đặt HiFPT'],
            ['operating', 'Đội trưởng'],
            ['urgent', 'Giục tiến độ'],
            ['demarcation', 'Phân tuyến'],
            ['appointment_tick', 'Tích hẹn'],
            ['priority', 'Ưu tiên'],
          ];
          const curKind = state.maintLookupKind || 'appointment';
          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', { className: 'ri-confirm-label', text: 'Tra cứu & Lịch sử Bảo trì (Chỉ đọc)' }),
                el('button', {
                  type: 'button',
                  className: 'ri-text-btn',
                  disabled: state.maintLookupLoading || isBusy,
                  text: 'Tải lại',
                  onClick: () => loadMaintLookupSection(curKind, { forceReload: true }),
                }),
              ]),
              el(
                'div',
                { className: 'ri-mode-row' },
                maintLookupDefs.map(([k, label]) =>
                  el('button', {
                    type: 'button',
                    className: `ri-mode-btn${curKind === k ? ' is-active' : ''}`,
                    disabled: isBusy,
                    text: label,
                    onClick: () => loadMaintLookupSection(k),
                  })
                )
              ),
            ])
          );

          if (state.maintLookupLoading) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status is-loading' }, [
                el('span', { className: 'ri-spinner' }),
                el('span', { text: 'Đang tải dữ liệu tra cứu bảo trì…' }),
              ])
            );
          } else if (state.maintLookupError) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
                el('div', { text: state.maintLookupError }),
              ])
            );
          } else {
            const payload = state.maintLookupData ? state.maintLookupData[curKind] : undefined;
            if (curKind === 'connection') {
              if (!payload) {
                sheetParts.push(
                  el('div', { className: 'ri-sheet-status' }, [
                    el('div', { text: 'Chưa có dữ liệu thông số kết nối.' }),
                  ])
                );
              } else {
                if (payload.partialWarning) {
                  sheetParts.push(
                    el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
                      el('div', { text: payload.partialWarning }),
                    ])
                  );
                }
                sheetParts.push(
                  buildSheetKvList([
                    ['Kết nối lần đầu', contract.firstAccess || '—'],
                    ['Kết nối lần cuối', payload.lastConnectDate || '—'],
                    ['IP hiện tại', payload.ipAddress || '—'],
                    ['MAC online', contract.macAddress || payload.callerId || '—'],
                    ['ONU TX', payload.onuTx ? `${payload.onuTx} dBm` : '—'],
                    ['ONU RX', payload.onuRx ? `${payload.onuRx} dBm` : '—'],
                    ['LastMile', payload.lastMile ? `${payload.lastMile} dB` : '—'],
                    ['ONU Temp', payload.onuTemp ? `${payload.onuTemp} °C` : '—'],
                  ])
                );
              }
            } else if (curKind === 'hifpt') {
              sheetParts.push(
                !payload || (!payload.dateCreated && !payload.contractPhone)
                  ? el('div', { className: 'ri-sheet-status' }, [
                      el('div', { text: 'Hợp đồng chưa có lịch sử cài đặt HiFPT.' }),
                    ])
                  : buildSheetKvList([
                      ['Ngày cài đặt HiFPT', payload.dateCreated || '—'],
                      ['Số điện thoại HiFPT', payload.contractPhone || '—'],
                    ])
              );
            } else if (curKind === 'urgent') {
              sheetParts.push(buildMaintUrgentLookupSection(payload, { isBusy, contract, ticket }));
            } else if (curKind === 'demarcation') {
              sheetParts.push(buildMaintDemarcationLookupSection(payload, { isBusy, contract, ticket }));
            } else if (curKind === 'appointment_tick') {
              sheetParts.push(buildMaintAppointmentLookupSection(payload, { isBusy, contract, ticket }));
            } else if (curKind === 'priority') {
              sheetParts.push(buildMaintPriorityLookupSection(payload, { isBusy, contract, ticket }));
            } else if (curKind === 'operating') {
              sheetParts.push(buildOperatingInfoCards(Array.isArray(payload) ? payload : []));
            } else {
              const rows = Array.isArray(payload) ? payload : [];
              if (rows.length === 0) {
                sheetParts.push(
                  el('div', { className: 'ri-sheet-status' }, [
                    el('div', { text: 'Không có dữ liệu cho mục này.' }),
                  ])
                );
              } else if (curKind === 'appointment') {
                sheetParts.push(
                  el(
                    'div',
                    { className: 'ri-history-list' },
                    rows.map((r) =>
                      el('div', { className: 'ri-history-card' }, [
                        el('div', {
                          className: 'ri-history-macs',
                          text: `Lần ${r.appointStt} • ${r.date || '—'}`,
                        }),
                        buildSheetKvList([
                          ['Hợp đồng', r.contract],
                          ['Hẹn đỏ', [r.redDate, r.redAccount].filter(Boolean).join(' • ')],
                          ['Hẹn xanh', [r.blueDate, r.blueAccount].filter(Boolean).join(' • ')],
                          ['Tình trạng hẹn', r.appointmentDep],
                          ['Đối tác', r.supporter],
                          ['Hình thức TB', r.formNotification],
                        ]),
                      ])
                    )
                  )
                );
              } else if (curKind === 'assignment') {
                sheetParts.push(
                  el(
                    'div',
                    { className: 'ri-history-list' },
                    rows.map((r, i) =>
                      el('div', { className: 'ri-history-card' }, [
                        el('div', {
                          className: 'ri-history-macs',
                          text: `#${i + 1} • ${r.accountEmp || 'KTV'}${r.empPhone ? ` • ${r.empPhone}` : ''}`,
                        }),
                        buildSheetKvList([
                          ['Hợp đồng', r.contract],
                          ['TG phân công', r.assignDate],
                          ['TG nhận tuyến', r.releaseInDate],
                          ['TG thu hồi không nhận', r.releaseInDateNo],
                          ['TG nhả tuyến', r.releaseOutDate],
                          ['TG checkin', r.checkInDateReal],
                          ['Nguyên nhân nhả tuyến', r.releaseOutCauseTitle],
                          ['Lý do checkin trễ', r.causeCheckInTitle],
                        ]),
                      ])
                    )
                  )
                );
              } else if (curKind === 'checklist_es') {
                sheetParts.push(
                  el(
                    'div',
                    { className: 'ri-history-list' },
                    rows.map((r, i) =>
                      el('div', { className: 'ri-history-card' }, [
                        el('div', {
                          className: 'ri-history-macs',
                          text: `#${i + 1} • ${r.statusTitle} • ${r.createDate || '—'}`,
                        }),
                        el('div', {
                          className: 'ri-history-meta',
                          text: [r.createBy ? `Tạo bởi: ${r.createBy}` : '', r.initDesc]
                            .filter(Boolean)
                            .join(' • '),
                        }),
                      ])
                    )
                  )
                );
              } else {
                sheetParts.push(
                  el(
                    'div',
                    { className: 'ri-history-list' },
                    rows.map((r) =>
                      el('div', { className: 'ri-history-card' }, [
                        el('div', {
                          className: 'ri-history-macs',
                          text: `${r.equipmentName || 'Thiết bị'}${r.serviceName ? ` (${r.serviceName})` : ''}`,
                        }),
                        el('div', {
                          className: 'ri-history-meta',
                          text: [r.macAddress ? `MAC: ${r.macAddress}` : '', r.errorReason ? `Lỗi: ${r.errorReason}` : '']
                            .filter(Boolean)
                            .join(' • '),
                        }),
                      ])
                    )
                  )
                );
              }
            }
          }

          sheetParts.push(
            el('div', {
              className: 'ri-field-hint',
              text: 'Lưu ý: "Checklist cũ" chưa nối API riêng trên FOX-ERP BT v2 và "Doctor T" cần cấu hình token riêng (dùng nút "Mở phiếu gốc" để xem nếu cần).',
            })
          );
        }
      }
    } else if (isRecallManage) {
      showConfirmBtn = false;
      cancelBtn.textContent = 'Đóng';

      if (state.recallLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading', 'aria-live': 'polite' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', { text: state.recallProgress || 'Đang đọc danh sách vật tư thu hồi…' }),
          ])
        );
      } else if (state.recallError) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error', 'aria-live': 'polite' }, [
            el('div', { text: state.recallError }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Thử lại',
                onClick: () => loadRecallModal(contractId, { forceReload: true }),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Mở trang Thu hồi gốc',
                onClick: () => openRecallPortalWithContract(contractId),
              }),
            ]),
          ])
        );
      } else if (state.recallStatus === 'nextgen_session_expired') {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn', 'aria-live': 'polite' }, [
            el('div', {
              text:
                state.recallNotice ||
                'Phiên Thu hồi vật tư (NextGen) đã hết hạn. Bấm nút bên dưới để tự cấp lại phiên qua Fox-ERP.',
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Cấp lại phiên qua Fox-ERP',
                onClick: () =>
                  launchNextGenViaFoxErp('recall', {
                    autoAction: 'manage_recall',
                    contractId,
                  }),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Thử lại',
                onClick: () => loadRecallModal(contractId, { forceReload: true }),
              }),
            ]),
          ])
        );
      } else if (state.recallStatus === 'iam_expired') {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn', 'aria-live': 'polite' }, [
            el('div', {
              text:
                state.recallNotice ||
                'Phiên đăng nhập IAM trên cổng Vật tư NextGen đã hết hạn. Bấm Đăng nhập IAM bên dưới rồi thử lại.',
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Đăng nhập IAM',
                onClick: () =>
                  openPortalCleanLogin('recall', {
                    fallbackUrl: state.recallLoginUrl || RECALL_ENDPOINTS.base,
                    title: 'Đăng nhập Vật tư NextGen',
                    clearIamIdentity: false,
                  }),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Thử lại',
                onClick: () => loadRecallModal(contractId, { forceReload: true }),
              }),
            ]),
          ])
        );
      } else if (state.recallStatus === 'needs_contract_android') {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn', 'aria-live': 'polite' }, [
            el('div', {
              text:
                state.recallNotice ||
                'Hãy nhập Mã hợp đồng ở màn hình chính trước khi mở Phiếu thu hồi vật tư.',
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Mở trang Thu hồi NextGen',
                onClick: () => openRecallPortalWithContract(''),
              }),
            ]),
          ])
        );
      } else if (state.recallStatus === 'on_search_page') {
        if (state.recallNotice) {
          sheetParts.push(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': state.recallNoticeTone || 'info',
            }, [el('div', { text: state.recallNotice })])
          );
        }
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', {
              text: contractId
                ? `Bạn đang ở trang chủ Thu hồi vật tư. Bấm nút bên dưới để tự động điền và tìm phiếu cho HĐ ${contractId}.`
                : 'Bạn đang ở trang chủ Thu hồi vật tư. Hãy nhập Mã hợp đồng ở màn hình chính rồi bấm tìm ngay trên trang.',
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                disabled: !contractId,
                text: contractId ? `Tìm ${contractId} ngay trên trang` : 'Chưa nhập Mã hợp đồng',
                onClick: () => {
                  const sRes = triggerRecallSearchOnPage(pageDocument, contractId);
                  if (!sRes.ok) {
                    state.recallNotice = sRes.error;
                    state.recallNoticeTone = 'error';
                    renderConfirm();
                    return;
                  }
                  addLog('Vật tư', 'Tìm phiếu thu hồi', contractId, 'ok');
                  state.recallNotice = `Đã gửi lệnh tìm HĐ ${contractId}. Nếu trình duyệt mở tab chi tiết mới, mở Remote Inside tại tab đó.`;
                  state.recallNoticeTone = 'ok';
                  renderConfirm();
                },
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Làm mới',
                onClick: () => loadRecallModal(contractId),
              }),
            ]),
          ])
        );
      } else if (state.recallStatus !== 'ok' || !state.recallSnapshot) {
        if (state.recallNotice) {
          sheetParts.push(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': state.recallNoticeTone || 'info',
            }, [el('div', { text: state.recallNotice })])
          );
        }
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', {
              text: contractId
                ? `Trang hiện tại chưa phải chi tiết phiếu thu hồi NextGen. Bấm nút bên dưới để mở NextGen và tự tìm HĐ ${contractId}.`
                : 'Trang hiện tại chưa phải chi tiết phiếu thu hồi NextGen. Bấm nút bên dưới để mở trang Thu hồi vật tư.',
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: contractId ? `Mở trang Thu hồi & tự tìm ${contractId}` : 'Mở trang Thu hồi NextGen',
                onClick: () => openRecallPortalWithContract(contractId),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Làm mới',
                onClick: () => loadRecallModal(contractId),
              }),
            ]),
          ])
        );
      } else {
        const snap = state.recallSnapshot;
        const isDemo = state.recallMode === 'demo';
        const tickets = Array.isArray(snap.tickets) ? snap.tickets : [];
        const items = Array.isArray(snap.items) ? snap.items : [];
        const stats = snap.stats || {
          totalItems: items.length,
          importedCount: 0,
          editableCount: 0,
        };

        if (state.recallContractMismatch && snap.contract && contractId) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: `Trang đang mở là HĐ ${snap.contract}, khác với HĐ bạn đang nhập (${contractId}).`,
              }),
              el('div', { className: 'ri-result-actions' }, [
                el('button', {
                  type: 'button',
                  className: 'ri-secondary-btn',
                  text: `Dùng HĐ ${snap.contract}`,
                  onClick: () => {
                    state.contractInput = snap.contract;
                    setState(STORAGE_KEYS.LAST_CONTRACT, snap.contract);
                    state.recallContractMismatch = false;
                    renderMain();
                    renderConfirm();
                  },
                }),
                el('button', {
                  type: 'button',
                  className: 'ri-primary-btn',
                  text: `Tìm ${contractId} trên NextGen`,
                  onClick: () => {
                    if (canControlAndroidPortal()) {
                      loadRecallModal(contractId, { clearNotice: true, forceReload: true });
                      return;
                    }
                    openRecallPortalWithContract(contractId);
                  },
                }),
              ]),
            ])
          );
        }

        if (tickets.length === 0 && items.length === 0) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn', 'aria-live': 'polite' }, [
              el('div', {
                text: `Hợp đồng ${snap.contract || contractId || ''} hiện chưa có phiếu thu hồi trên hệ thống NextGen.`,
              }),
              el('div', { className: 'ri-result-actions' }, [
                el('button', {
                  type: 'button',
                  className: 'ri-secondary-btn',
                  text: 'Xem trên trang NextGen',
                  onClick: () => {
                    if (canControlAndroidPortal()) {
                      showAndroidPortalOverlay(`Phiếu thu hồi ${snap.contract || contractId || ''}`);
                      return;
                    }
                    openRecallPortalWithContract(contractId);
                  },
                }),
              ]),
            ])
          );
        }

        if (state.recallNotice) {
          sheetParts.push(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': state.recallNoticeTone || 'info',
            }, [el('div', { text: state.recallNotice })])
          );
        }

        if (state.recallStaffEdit) {
          const edit = state.recallStaffEdit;
          const dlg = edit.dialog || {};
          const staffPanelParts = [
            el('div', { className: 'ri-inline-head' }, [
              el('span', {
                className: 'ri-confirm-label',
                text: `Cập nhật KTV: ${edit.itemName}`,
              }),
              el('button', {
                type: 'button',
                className: 'ri-text-btn',
                disabled: edit.submitting,
                text: '← Quay lại',
                onClick: () => closeRecallStaffPanel(),
              }),
            ]),
          ];

          if (edit.loading) {
            staffPanelParts.push(
              el('div', { className: 'ri-sheet-status is-loading', 'aria-live': 'polite' }, [
                el('span', { className: 'ri-spinner' }),
                el('span', { text: 'Đang mở hộp thoại và tải danh sách KTV…' }),
              ])
            );
          } else {
            const metaRows = [
              dlg.currentStaff ? `KTV hiện tại: ${dlg.currentStaff}` : 'KTV hiện tại: Chưa có',
              [dlg.partner, dlg.province].filter(Boolean).join(' • '),
              dlg.recallStatus ? `Tình trạng: ${dlg.recallStatus}` : '',
            ].filter(Boolean);
            for (const mLine of metaRows) {
              staffPanelParts.push(el('div', { className: 'ri-session-meta', text: mLine }));
            }

            if (dlg.staffDisabled) {
              staffPanelParts.push(
                el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
                  el('div', {
                    text: 'Ô "Nhân viên*" trên hộp thoại NextGen đang bị khóa, không thể đổi trực tiếp.',
                  }),
                ])
              );
            }

            const staffSearchInp = el('input', {
              type: 'search',
              className: 'ri-confirm-input',
              id: 'ri-recall-staff-search',
              placeholder: 'Gõ tên KTV để tìm (vd: ANH...)…',
              autocomplete: 'off',
              disabled: edit.submitting || Boolean(dlg.staffDisabled),
              value: edit.searchQuery || '',
            });
            staffSearchInp.value = edit.searchQuery || '';
            staffSearchInp.addEventListener('input', (e) => {
              const val = e.target.value;
              if (state.recallStaffEdit) {
                state.recallStaffEdit.searchQuery = val;
              }
              if (recallStaffSearchTimer) {
                clearTimeout(recallStaffSearchTimer);
              }
              recallStaffSearchTimer = setTimeout(() => {
                handleRecallSearchStaff(val, { updateOptionsOnly: true });
              }, 450);
            });
            staffSearchInp.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                cancelPendingRecallStaffSearch();
                handleRecallSearchStaff(staffSearchInp.value);
              }
            });

            const optionsHost = el('div', {
              className: 'ri-reassign-results',
              id: 'ri-recall-staff-options',
            });
            renderRecallStaffOptionsIntoHost(optionsHost, edit);

            staffPanelParts.push(
              el('div', { className: 'ri-recall-staff-search-row' }, [
                staffSearchInp,
                el('button', {
                  type: 'button',
                  className: 'ri-secondary-btn',
                  disabled: edit.submitting || Boolean(dlg.staffDisabled),
                  text: edit.searching ? 'Đang tìm…' : 'Tìm KTV',
                  onClick: () => {
                    cancelPendingRecallStaffSearch();
                    handleRecallSearchStaff(staffSearchInp.value);
                  },
                }),
              ]),
              optionsHost
            );

            if (edit.selectedStaff) {
              staffPanelParts.push(
                el('div', { className: 'ri-reassign-preview' }, [
                  el('div', {
                    text: `Đổi KTV: ${dlg.currentStaff || 'Chưa có'} → ${edit.selectedStaff}`,
                  }),
                ])
              );
            }

            if (edit.error) {
              const errChildren = [el('div', { text: edit.error })];
              if (edit.dialogStillOpen) {
                errChildren.push(
                  el('div', { className: 'ri-result-actions' }, [
                    el('button', {
                      type: 'button',
                      className: 'ri-secondary-btn',
                      text: 'Mở hộp thoại NextGen gốc',
                      onClick: () =>
                        collapseForRecallDialog(`Cập nhật KTV: ${edit.itemName}`),
                    }),
                  ])
                );
              }
              staffPanelParts.push(
                el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, errChildren)
              );
            }

            if (edit.armed) {
              staffPanelParts.push(
                el('div', { className: 'ri-result-actions' }, [
                  el('button', {
                    type: 'button',
                    className: 'ri-secondary-btn',
                    disabled: edit.submitting,
                    text: 'Hủy',
                    onClick: () => {
                      if (!state.recallStaffEdit) return;
                      state.recallStaffEdit.armed = false;
                      renderConfirm();
                    },
                  }),
                  el('button', {
                    type: 'button',
                    className: 'ri-primary-btn',
                    disabled: edit.submitting || Boolean(dlg.staffDisabled),
                    text: edit.submitting ? 'Đang lưu…' : 'Xác nhận cập nhật KTV',
                    onClick: handleRecallSubmitStaff,
                  }),
                ])
              );
            } else {
              staffPanelParts.push(
                el('div', { className: 'ri-result-actions' }, [
                  el('button', {
                    type: 'button',
                    className: 'ri-primary-btn',
                    disabled:
                      edit.submitting || !edit.selectedStaff || Boolean(dlg.staffDisabled),
                    text: edit.submitting ? 'Đang cập nhật…' : 'Cập nhật KTV',
                    onClick: () => {
                      if (!state.recallStaffEdit) return;
                      state.recallStaffEdit.armed = true;
                      renderConfirm();
                    },
                  }),
                ])
              );
            }
          }

          sheetParts.push(el('div', { className: 'ri-recall-staff-panel' }, staffPanelParts));
        }

        const createControls = state.recallArmedCreate
          ? el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Hủy',
                onClick: () => {
                  state.recallArmedCreate = false;
                  renderConfirm();
                },
              }),
              el('button', {
                type: 'button',
                className: 'ri-danger-btn',
                text: 'Xác nhận tạo phiếu (+)',
                onClick: async () => {
                  state.recallArmedCreate = false;
                  state.recallStaffEdit = null;
                  if (isDemo) {
                    const nextNum = String(tickets.length + 1);
                    const updatedTickets = tickets.map((t) => ({ ...t, isSelected: false }));
                    const newTicket = {
                      index: updatedTickets.length,
                      ticketId: String(900001 + updatedTickets.length),
                      ticketNumber: nextNum,
                      unit: 'TIN/PNC',
                      createdAt: '23/11/2026 11:00:00',
                      createdBy: 'ktv.mau01',
                      updatedAt: '23/11/2026 11:00:00',
                      updatedBy: 'ktv.mau01',
                      constructionSpec: 'HCM-ODC-01/HO/01-01-G',
                      isSelected: true,
                    };
                    snap.tickets = [...updatedTickets, newTicket];
                    snap.activeTicket = newTicket;
                    snap.activeTicketTitle = `Phiếu số ${nextNum}`;
                    state.recallNotice = `Đã mô phỏng tạo Phiếu số ${nextNum} (bấm nút + trực tiếp, không nhảy pop-up).`;
                    state.recallNoticeTone = 'ok';
                    addLog('Vật tư', 'Tạo phiếu mới (+) [Mẫu]', snap.contract || contractId, 'ok');
                    renderConfirm();
                    return;
                  }
                  const cRes = await triggerRecallPortalAction('create_ticket', {}, pageDocument);
                  if (!cRes.ok) {
                    state.recallNotice = cRes.error;
                    state.recallNoticeTone = 'error';
                    renderConfirm();
                    return;
                  }
                  addLog('Vật tư', 'Tạo phiếu thu hồi mới (+)', snap.contract || contractId, 'ok');
                  state.recallNotice = 'Đã bấm dấu (+) tạo phiếu thu hồi mới trên trang gốc.';
                  state.recallNoticeTone = 'ok';
                  renderConfirm();
                  setTimeout(() => {
                    if (state.confirmAction && state.confirmAction.id === 'manage_recall') {
                      loadRecallModal(state.contractInput);
                    }
                  }, 900);
                },
              }),
            ])
          : el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              disabled: !isDemo && !snap.canCreateTicket,
              text: '+ Tạo phiếu mới',
              onClick: () => {
                state.recallArmedCreate = true;
                renderConfirm();
              },
            });

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('div', { className: 'ri-recall-toolbar' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                disabled: !isDemo && !snap.canAddEquipment,
                text: '+ Thêm thiết bị',
                onClick: async () => {
                  await closeRecallStaffEditBeforeSwitch(isDemo);
                  if (isDemo) {
                    state.recallNotice = 'Đã mô phỏng mở hộp thoại Thêm thiết bị thu hồi.';
                    state.recallNoticeTone = 'ok';
                    renderConfirm();
                    return;
                  }
                  const aRes = await triggerRecallPortalAction('add_equipment', {}, pageDocument);
                  if (!aRes.ok) {
                    state.recallNotice = aRes.error;
                    state.recallNoticeTone = 'error';
                    renderConfirm();
                    return;
                  }
                  addLog('Vật tư', 'Thêm thiết bị', snap.contract || contractId, 'ok');
                  collapseForRecallDialog('Thêm thiết bị thu hồi');
                },
              }),
              createControls,
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Làm mới',
                onClick: () => {
                  cancelPendingRecallStaffSearch();
                  state.recallStaffEdit = null;
                  loadRecallModal(contractId);
                },
              }),
            ]),
          ])
        );

        if (tickets.length > 0) {
          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('span', {
                  className: 'ri-confirm-label',
                  text: `Danh sách phiếu thu hồi (${tickets.length})`,
                }),
                snap.activeTicketTitle
                  ? el('span', { className: 'ri-text-btn', text: snap.activeTicketTitle })
                  : null,
              ]),
              el(
                'div',
                { className: 'ri-box-list' },
                tickets.map((t) => {
                  const subParts = [
                    t.constructionSpec ? `TSTC: ${t.constructionSpec}` : '',
                    t.createdAt ? `Tạo: ${t.createdAt}${t.createdBy ? ` (${t.createdBy})` : ''}` : '',
                    t.updatedAt ? `Cập nhật: ${t.updatedAt}${t.updatedBy ? ` (${t.updatedBy})` : ''}` : '',
                  ].filter(Boolean);
                  return el(
                    'button',
                    {
                      type: 'button',
                      className: `ri-box-item${t.isSelected ? ' is-selected' : ''}`,
                      onClick: async () => {
                        if (t.isSelected) return;
                        state.recallStaffEdit = null;
                        if (isDemo) {
                          snap.tickets = tickets.map((item) => ({
                            ...item,
                            isSelected: item.index === t.index,
                          }));
                          snap.activeTicket = { ...t, isSelected: true };
                          snap.activeTicketTitle = `Phiếu số ${t.ticketNumber}`;
                          state.recallNotice = `Đã chuyển sang Phiếu số ${t.ticketNumber}.`;
                          state.recallNoticeTone = 'ok';
                          renderConfirm();
                          return;
                        }
                        const swRes = await triggerRecallPortalAction(
                          'select_ticket',
                          { ticketIndex: t.index },
                          pageDocument
                        );
                        if (!swRes.ok) {
                          state.recallNotice = swRes.error;
                          state.recallNoticeTone = 'error';
                          renderConfirm();
                          return;
                        }
                        state.recallNotice = `Đang chuyển sang Phiếu số ${t.ticketNumber}…`;
                        state.recallNoticeTone = 'info';
                        renderConfirm();
                        setTimeout(() => {
                          if (state.confirmAction && state.confirmAction.id === 'manage_recall') {
                            loadRecallModal(state.contractInput);
                          }
                        }, 700);
                      },
                    },
                    [
                      el('div', { className: 'ri-box-item-main' }, [
                        el('div', {
                          className: 'ri-box-mac',
                          text: `Phiếu số ${t.ticketNumber}${t.unit ? ` • ${t.unit}` : ''}`,
                        }),
                        subParts.length > 0
                          ? el('div', { className: 'ri-box-sub', text: subParts.join(' • ') })
                          : null,
                      ]),
                      el('span', {
                        className: 'ri-tab-badge',
                        text: t.isSelected ? 'Đang xem' : 'Chọn',
                      }),
                    ]
                  );
                })
              ),
            ])
          );
        }

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('div', { className: 'ri-inline-head' }, [
              el('span', {
                className: 'ri-confirm-label',
                text: `Thiết bị thu hồi (${stats.totalItems})`,
              }),
              el('span', {
                className: 'ri-field-hint',
                text: `${stats.importedCount} đã nhập kho • ${stats.editableCount} sửa được`,
              }),
            ]),
            items.length === 0
              ? el('div', { className: 'ri-sheet-status' }, [
                  el('div', {
                    text: 'Chưa có thiết bị thu hồi nào trên phiếu này. Bấm "+ Thêm thiết bị" phía trên để thêm mới.',
                  }),
                ])
              : el(
                  'div',
                  { className: 'ri-session-list ri-recall-list' },
                  items.map((item) => {
                    const statusTone = /đã nhập kho/i.test(item.recallStatus)
                      ? 'ok'
                      : /không thành công/i.test(item.recallStatus)
                      ? 'danger'
                      : item.recallStatus
                      ? 'warn'
                      : 'neutral';

                    const metaLines = [
                      [item.deviceType, `SL: ${item.quantity || '1'}`, item.mac ? `MAC: ${item.mac}` : '']
                        .filter(Boolean)
                        .join(' • '),
                      item.accessoryStatus ? `Phụ kiện: ${item.accessoryStatus}` : '',
                      item.reason || item.deviceCondition
                        ? [item.reason, item.deviceCondition].filter(Boolean).join(' • ')
                        : '',
                      item.collector || item.collectDate
                        ? `Thu hồi: ${[item.collector, item.collectDate].filter(Boolean).join(' • ')}`
                        : '',
                    ].filter(Boolean);

                    const itemButtons = [];
                    if (item.canEdit) {
                      itemButtons.push(
                        el('button', {
                          type: 'button',
                          className: 'ri-primary-btn',
                          text: 'Đổi KTV',
                          onClick: () => handleRecallOpenStaffEdit(item),
                        }),
                        el('button', {
                          type: 'button',
                          className: 'ri-secondary-btn',
                          text: 'Sửa vật tư',
                          onClick: async () => {
                            await closeRecallStaffEditBeforeSwitch(isDemo);
                            if (isDemo) {
                              state.recallNotice = `Đã mô phỏng bấm tên thiết bị "${item.name}" (#equipmentname) để mở form sửa.`;
                              state.recallNoticeTone = 'ok';
                              renderConfirm();
                              return;
                            }
                            const eRes = await triggerRecallPortalAction(
                              'edit_equipment',
                              { rowIndex: item.rowIndex },
                              pageDocument
                            );
                            if (!eRes.ok) {
                              state.recallNotice = eRes.error;
                              state.recallNoticeTone = 'error';
                              renderConfirm();
                              return;
                            }
                            addLog('Vật tư', 'Sửa vật tư', item.name, 'ok');
                            collapseForRecallDialog(`Sửa: ${item.name}`);
                          },
                        })
                      );
                    }
                    if (item.canAddAccessory) {
                      itemButtons.push(
                        el('button', {
                          type: 'button',
                          className: 'ri-secondary-btn',
                          text: '+ TB phụ',
                          onClick: async () => {
                            await closeRecallStaffEditBeforeSwitch(isDemo);
                            if (isDemo) {
                              state.recallNotice = `Đã mô phỏng bấm "+ Thêm thiết bị phụ" cho "${item.name}".`;
                              state.recallNoticeTone = 'ok';
                              renderConfirm();
                              return;
                            }
                            const subRes = await triggerRecallPortalAction(
                              'add_accessory',
                              { rowIndex: item.rowIndex },
                              pageDocument
                            );
                            if (!subRes.ok) {
                              state.recallNotice = subRes.error;
                              state.recallNoticeTone = 'error';
                              renderConfirm();
                              return;
                            }
                            addLog('Vật tư', 'Thêm TB phụ', item.name, 'ok');
                            collapseForRecallDialog(`Thêm TB phụ: ${item.name}`);
                          },
                        })
                      );
                    }
                    if (item.mac) {
                      itemButtons.push(
                        el('button', {
                          type: 'button',
                          className: 'ri-secondary-btn',
                          text: 'Chép MAC',
                          onClick: async () => {
                            await copyTextSafe(item.mac);
                            state.recallNotice = `Đã chép MAC ${item.mac}.`;
                            state.recallNoticeTone = 'ok';
                            renderConfirm();
                          },
                        })
                      );
                    }

                    return el(
                      'div',
                      {
                        className: `ri-session-card ri-recall-card${item.isAccessory ? ' is-accessory' : ''}`,
                      },
                      [
                        el('div', { className: 'ri-inline-head' }, [
                          el('div', {
                            className: 'ri-session-ip',
                            text: item.isAccessory ? `↳ ${item.name}` : item.name,
                          }),
                          el('div', { className: 'ri-embed-actions' }, [
                            item.isAccessory
                              ? el('span', { className: 'ri-embed-badge', text: 'TB phụ' })
                              : null,
                            el('span', {
                              className: 'ri-recall-badge',
                              'data-tone': statusTone,
                              text: item.recallStatus || 'Chưa rõ trạng thái',
                            }),
                          ]),
                        ]),
                        ...metaLines.map((line) => el('div', { className: 'ri-session-meta', text: line })),
                        itemButtons.length > 0
                          ? el('div', { className: 'ri-session-actions' }, itemButtons)
                          : el('div', {
                              className: 'ri-field-hint',
                              text: 'Đã khóa chỉnh sửa (đã nhập kho).',
                            }),
                      ]
                    );
                  })
                ),
          ])
        );

        const noteInputEl = el('input', {
          type: 'text',
          className: 'ri-confirm-input',
          id: 'ri-recall-note-input',
          placeholder: 'Thêm ghi chú mới…',
          autocomplete: 'off',
          value: state.recallNoteInput,
        });
        noteInputEl.value = state.recallNoteInput;
        noteInputEl.addEventListener('input', (e) => {
          state.recallNoteInput = e.target.value;
        });

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('label', {
              className: 'ri-confirm-label',
              for: 'ri-recall-note-input',
              text: 'Ghi chú phiếu thu hồi',
            }),
            el('div', { className: 'ri-recall-note-row' }, [
              noteInputEl,
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                disabled: !isDemo && !snap.canAddNote,
                text: 'Gửi ghi chú',
                onClick: async () => {
                  const text = String(state.recallNoteInput || '').trim();
                  if (!text) {
                    state.recallNotice = 'Vui lòng nhập nội dung ghi chú trước khi gửi.';
                    state.recallNoticeTone = 'error';
                    renderConfirm();
                    return;
                  }
                  if (isDemo) {
                    state.recallNoteInput = '';
                    state.recallNotice = `Đã mô phỏng gửi ghi chú: "${text}".`;
                    state.recallNoticeTone = 'ok';
                    addLog('Vật tư', 'Gửi ghi chú [Mẫu]', snap.contract || contractId, 'ok');
                    renderConfirm();
                    return;
                  }
                  const nRes = await triggerRecallPortalAction(
                    'submit_note',
                    { note: text },
                    pageDocument
                  );
                  if (!nRes.ok) {
                    state.recallNotice = nRes.error;
                    state.recallNoticeTone = 'error';
                    renderConfirm();
                    return;
                  }
                  addLog('Vật tư', 'Gửi ghi chú', snap.contract || contractId, 'ok');
                  state.recallNoteInput = '';
                  state.recallNotice = 'Đã gửi ghi chú lên phiếu thu hồi.';
                  state.recallNoticeTone = 'ok';
                  renderConfirm();
                  setTimeout(() => {
                    if (state.confirmAction && state.confirmAction.id === 'manage_recall') {
                      loadRecallModal(state.contractInput);
                    }
                  }, 700);
                },
              }),
            ]),
          ])
        );
      }
    } else if (isEquipmentDebt) {
      showConfirmBtn = false;
      cancelBtn.textContent = 'Đóng';

      function buildEquipFilterPickerBlock({ showCloseBtn = false } = {}) {
        const busy = state.equipDebtFilterBusy;
        const regSel = el(
          'select',
          {
            className: 'ri-select',
            id: 'ri-debt-fixed-region',
            disabled: busy,
            'aria-label': 'Chọn Vùng cố định',
          },
          [
            el('option', {
              value: '',
              text:
                state.equipDebtRegionOpts.length > 0
                  ? '-- Chọn Vùng --'
                  : 'Chưa thấy danh sách Vùng (Mở trang Báo cáo nợ trước)',
            }),
            ...state.equipDebtRegionOpts.map((opt) => {
              const o = el('option', { value: opt, text: opt });
              if (opt === state.equipDebtDraftRegion) o.selected = true;
              return o;
            }),
          ]
        );
        regSel.value = state.equipDebtDraftRegion || '';
        regSel.addEventListener('change', async (e) => {
          const val = e.target.value;
          state.equipDebtDraftRegion = val;
          state.equipDebtDraftProvince = '';
          state.equipDebtDraftPartner = '';
          state.equipDebtProvinceOpts = [];
          state.equipDebtPartnerOpts = [];
          if (!val || (!pageDocument && !canControlAndroidPortal())) {
            renderConfirm();
            return;
          }
          state.equipDebtFilterBusy = true;
          renderConfirm();
          await selectEquipmentFilterOption(pageDocument, 'region', val, {
            waitNextKind: 'province',
          });
          if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
          state.equipDebtProvinceOpts = (
            await readEquipmentFilterOptionsAsync(pageDocument, 'province')
          ).options;
          state.equipDebtFilterBusy = false;
          renderConfirm();
        });

        const provSel = el(
          'select',
          {
            className: 'ri-select',
            id: 'ri-debt-fixed-province',
            disabled: busy || state.equipDebtProvinceOpts.length === 0,
            'aria-label': 'Chọn Tỉnh thành cố định',
          },
          [
            el('option', {
              value: '',
              text:
                state.equipDebtProvinceOpts.length > 0
                  ? '-- Chọn Tỉnh thành --'
                  : '-- Chọn Vùng trước --',
            }),
            ...state.equipDebtProvinceOpts.map((opt) => {
              const o = el('option', { value: opt, text: opt });
              if (opt === state.equipDebtDraftProvince) o.selected = true;
              return o;
            }),
          ]
        );
        provSel.value = state.equipDebtDraftProvince || '';
        provSel.addEventListener('change', async (e) => {
          const val = e.target.value;
          state.equipDebtDraftProvince = val;
          state.equipDebtDraftPartner = '';
          state.equipDebtPartnerOpts = [];
          if (!val || (!pageDocument && !canControlAndroidPortal())) {
            renderConfirm();
            return;
          }
          state.equipDebtFilterBusy = true;
          renderConfirm();
          await selectEquipmentFilterOption(pageDocument, 'province', val, {
            waitNextKind: 'partner',
          });
          if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
          state.equipDebtPartnerOpts = (
            await readEquipmentFilterOptionsAsync(pageDocument, 'partner')
          ).options;
          state.equipDebtFilterBusy = false;
          renderConfirm();
        });

        const partnerSel = el(
          'select',
          {
            className: 'ri-select',
            id: 'ri-debt-fixed-partner',
            disabled: busy || state.equipDebtPartnerOpts.length === 0,
            'aria-label': 'Chọn Đối tác cố định',
          },
          [
            el('option', {
              value: '',
              text:
                state.equipDebtPartnerOpts.length > 0
                  ? '-- Chọn Đối tác --'
                  : '-- Chọn Tỉnh thành trước --',
            }),
            ...state.equipDebtPartnerOpts.map((opt) => {
              const o = el('option', { value: opt, text: opt });
              if (opt === state.equipDebtDraftPartner) o.selected = true;
              return o;
            }),
          ]
        );
        partnerSel.value = state.equipDebtDraftPartner || '';
        partnerSel.addEventListener('change', async (e) => {
          const val = e.target.value;
          state.equipDebtDraftPartner = val;
          if (!val || (!pageDocument && !canControlAndroidPortal())) {
            renderConfirm();
            return;
          }
          state.equipDebtFilterBusy = true;
          renderConfirm();
          await selectEquipmentFilterOption(pageDocument, 'partner', val);
          if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
          state.equipDebtFilterBusy = false;
          renderConfirm();
        });

        const canSave =
          !busy &&
          Boolean(state.equipDebtDraftRegion && state.equipDebtDraftProvince && state.equipDebtDraftPartner);

        const pickerActions = [
          el('button', {
            type: 'button',
            className: 'ri-primary-btn',
            disabled: !canSave,
            text: busy ? 'Đang tải lựa chọn…' : 'Lưu cố định & Xem tồn nợ',
            onClick: async () => {
              const nextFilter = {
                region: state.equipDebtDraftRegion,
                province: state.equipDebtDraftProvince,
                partner: state.equipDebtDraftPartner,
              };
              setEquipmentDebtFilter(nextFilter);
              state.equipDebtSavedFilter = nextFilter;
              state.equipDebtFilterEditOpen = false;
              if (canControlAndroidPortal()) {
                loadEquipmentDebtModal({ allowAutoSetup: true, forceApplyFilter: true });
                return;
              }
              state.equipDebtLoading = true;
              state.equipDebtProgress = 'Đang áp dụng bộ lọc cố định & tải dữ liệu…';
              renderConfirm();
              if (pageDocument) {
                const aRes = await applyEquipmentDebtFilterToPage(pageDocument, nextFilter, {
                  onProgress: (m) => {
                    if (state.confirmAction && state.confirmAction.id === 'equipment_debt') {
                      state.equipDebtProgress = m;
                      renderConfirm();
                    }
                  },
                });
                if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
                if (aRes.ok) {
                  triggerEquipmentDebtViewList(pageDocument);
                  await waitForEquipmentReportLoad(pageDocument, { timeoutMs: 18000 });
                }
              }
              if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
              loadEquipmentDebtModal({ allowAutoSetup: false });
            },
          }),
        ];

        if (getEquipmentDebtFilter()) {
          pickerActions.push(
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              disabled: busy,
              text: 'Về mặc định',
              onClick: () => {
                setEquipmentDebtFilter(null);
                const defFilter = getEffectiveEquipmentDebtFilter();
                state.equipDebtSavedFilter = defFilter;
                state.equipDebtDraftRegion = pickMatchingFilterOpt(
                  state.equipDebtRegionOpts,
                  defFilter.region
                );
                state.equipDebtDraftProvince = pickMatchingFilterOpt(
                  state.equipDebtProvinceOpts,
                  defFilter.province
                );
                state.equipDebtDraftPartner = pickMatchingFilterOpt(
                  state.equipDebtPartnerOpts,
                  defFilter.partner
                );
                state.equipDebtNotice = 'Đã khôi phục bộ lọc mặc định (10.Vũng Tàu • Phuong Nam VTU).';
                state.equipDebtNoticeTone = 'info';
                renderConfirm();
              },
            })
          );
        }

        if (showCloseBtn) {
          pickerActions.push(
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              disabled: busy,
              text: 'Ẩn bộ lọc',
              onClick: () => {
                state.equipDebtFilterEditOpen = false;
                renderConfirm();
              },
            })
          );
        }

        return el('div', { className: 'ri-sheet-status', 'data-tone': 'info' }, [
          el('div', {
            className: 'ri-debt-summary-title',
            text: 'Bộ lọc cố định (mặc định: 10.Vũng Tàu • Phuong Nam VTU)',
          }),
          el('div', { className: 'ri-debt-picker' }, [regSel, provSel, partnerSel]),
          el('div', { className: 'ri-result-actions' }, pickerActions),
        ]);
      }

      if (state.equipDebtLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading', 'aria-live': 'polite' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', { text: state.equipDebtProgress || 'Đang đọc bảng Tồn công nợ theo NV…' }),
          ])
        );
      } else if (state.equipDebtError) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error', 'aria-live': 'polite' }, [
            el('div', { text: state.equipDebtError }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Xem Vật tư tạm ứng (Partner)',
                onClick: () => openPartnerEquipFromContext(''),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Thử lại',
                onClick: () => loadEquipmentDebtModal(),
              }),
            ]),
          ])
        );
      } else if (state.equipDebtStatus === 'nextgen_session_expired') {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn', 'aria-live': 'polite' }, [
            el('div', {
              text:
                state.equipDebtNotice ||
                'Phiên Quản lý vật tư (NextGen) đã hết hạn. Bấm nút bên dưới để cấp lại phiên qua Fox-ERP và tự tải tồn nợ KTV.',
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Cấp lại phiên qua Fox-ERP',
                onClick: () =>
                  launchNextGenViaFoxErp('equipment', {
                    autoAction: 'equipment_debt',
                  }),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Xem Vật tư tạm ứng (Partner)',
                onClick: () => openPartnerEquipFromContext(''),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Thử lại',
                onClick: () => loadEquipmentDebtModal({ allowAutoSetup: true }),
              }),
            ]),
          ])
        );
      } else if (state.equipDebtStatus === 'iam_expired') {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn', 'aria-live': 'polite' }, [
            el('div', {
              text:
                state.equipDebtNotice ||
                'Phiên đăng nhập IAM trên Quản lý vật tư đã hết hạn. Bấm Đăng nhập IAM bên dưới rồi thử lại.',
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Đăng nhập IAM',
                onClick: () =>
                  openPortalCleanLogin('recall', {
                    fallbackUrl: state.equipDebtLoginUrl || EQUIPMENT_ENDPOINTS.base,
                    title: 'Đăng nhập Quản lý vật tư',
                    clearIamIdentity: false,
                  }),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Xem Vật tư tạm ứng (Partner)',
                onClick: () => openPartnerEquipFromContext(''),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Thử lại',
                onClick: () => loadEquipmentDebtModal({ allowAutoSetup: true }),
              }),
            ]),
          ])
        );
      } else if (state.equipDebtStatus === 'needs_equipment_page') {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn', 'aria-live': 'polite' }, [
            el('div', {
              text:
                state.equipDebtNotice ||
                'Báo cáo tồn nợ vật tư chạy trên trang Quản lý vật tư NextGen (nextgen.fpt.net/resource/equipment/).',
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Mở Quản lý vật tư (qua Fox-ERP)',
                onClick: () => {
                  launchNextGenViaFoxErp('equipment', {
                    autoAction: 'equipment_debt',
                  });
                },
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Xem Vật tư tạm ứng (Partner)',
                onClick: () => openPartnerEquipFromContext(''),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Thử lại',
                onClick: () => loadEquipmentDebtModal(),
              }),
            ]),
          ])
        );
      } else if (state.equipDebtStatus === 'needs_report_loaded') {
        if (state.equipDebtHasTab && (state.equipDebtFilterMissing || state.equipDebtFilterEditOpen)) {
          if (state.equipDebtNotice) {
            sheetParts.push(
              el('div', {
                className: 'ri-sheet-status',
                'data-tone': state.equipDebtNoticeTone || 'warn',
                'aria-live': 'polite',
              }, [el('div', { text: state.equipDebtNotice })])
            );
          }
          sheetParts.push(buildEquipFilterPickerBlock({ showCloseBtn: false }));
          sheetParts.push(
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Đọc lại dữ liệu',
                onClick: () => loadEquipmentDebtModal({ allowAutoSetup: true }),
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Thu gọn để thao tác',
                onClick: () => {
                  state.isOpen = false;
                  render();
                },
              }),
            ])
          );
        } else {
          const promptBtns = [];
          if (!state.equipDebtHasTab && state.equipDebtHasReportMenu) {
            promptBtns.push(
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Mở Báo cáo → Báo cáo nợ',
                onClick: async () => {
                  state.equipDebtLoading = true;
                  state.equipDebtProgress = 'Đang mở trang Báo cáo nợ…';
                  renderConfirm();
                  const mRes = await triggerEquipmentOpenDebtReportMenu(pageDocument);
                  if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
                  if (!mRes.ok) {
                    state.equipDebtLoading = false;
                    state.equipDebtProgress = '';
                    state.equipDebtNotice = mRes.error;
                    state.equipDebtNoticeTone = 'error';
                    renderConfirm();
                    return;
                  }
                  await waitForEquipmentDebtTabOpen(pageDocument, { timeoutMs: 4500 });
                  if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
                  loadEquipmentDebtModal({ allowAutoSetup: true });
                },
              })
            );
          } else if (state.equipDebtHasTab && !state.equipDebtTabActive) {
            promptBtns.push(
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Chuyển tab Tồn công nợ theo NV',
                onClick: () => {
                  const tRes = triggerEquipmentDebtTab(pageDocument);
                  if (!tRes.ok) {
                    state.equipDebtNotice = tRes.error;
                    state.equipDebtNoticeTone = 'error';
                    renderConfirm();
                    return;
                  }
                  state.equipDebtLoading = true;
                  state.equipDebtProgress = 'Đang chuyển sang tab Tồn công nợ theo NV…';
                  renderConfirm();
                  setTimeout(() => {
                    if (state.confirmAction && state.confirmAction.id === 'equipment_debt') {
                      loadEquipmentDebtModal({ allowAutoSetup: true });
                    }
                  }, 800);
                },
              })
            );
          } else if (state.equipDebtHasViewBtn) {
            promptBtns.push(
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Bấm "Xem danh sách" & gom dữ liệu',
                onClick: async () => {
                  const vRes = triggerEquipmentDebtViewList(pageDocument);
                  if (!vRes.ok) {
                    state.equipDebtNotice = vRes.error;
                    state.equipDebtNoticeTone = 'error';
                    renderConfirm();
                    return;
                  }
                  state.equipDebtLoading = true;
                  state.equipDebtProgress = 'Đang chờ NextGen tải bảng tồn nợ KTV…';
                  renderConfirm();
                  const ok = await waitForEquipmentReportLoad(pageDocument, { timeoutMs: 18000 });
                  if (!state.confirmAction || state.confirmAction.id !== 'equipment_debt') return;
                  if (!ok) {
                    state.equipDebtLoading = false;
                    state.equipDebtProgress = '';
                    state.equipDebtNotice =
                      'Chưa thấy bảng dữ liệu xuất hiện. Kiểm tra lại bộ lọc Vùng/Tỉnh thành/Đối tác rồi bấm Đọc lại.';
                    state.equipDebtNoticeTone = 'warn';
                    renderConfirm();
                    return;
                  }
                  loadEquipmentDebtModal({ allowAutoSetup: false });
                },
              })
            );
          }

          promptBtns.push(
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Xem Vật tư tạm ứng (Partner)',
              onClick: () => openPartnerEquipFromContext(''),
            }),
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Đọc lại dữ liệu',
              onClick: () => loadEquipmentDebtModal({ allowAutoSetup: true }),
            }),
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Thu gọn để thao tác',
              onClick: () => {
                state.isOpen = false;
                render();
              },
            })
          );

          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': state.equipDebtNoticeTone || 'warn', 'aria-live': 'polite' }, [
              el('div', {
                text:
                  state.equipDebtNotice ||
                  'Trên trang Quản lý vật tư, bạn bấm Báo cáo → Báo cáo nợ → Xem danh sách rồi bấm Đọc lại dữ liệu.',
              }),
              el('div', { className: 'ri-result-actions' }, promptBtns),
            ])
          );
        }
      } else if (state.equipDebtStatus === 'ok' && state.equipDebtDataset) {
        const ds = state.equipDebtDataset;
        const meta = ds.meta || {};
        const statsLabel = [
          `${ds.totalStaff} KTV`,
          `${ds.activeMaterials} VT có tồn`,
          meta.pagesScanned > 1 ? `${meta.pagesScanned} trang` : '',
        ]
          .filter(Boolean)
          .join(' • ');

        const topRightBtns = [];
        if (state.equipDebtMode === 'live') {
          topRightBtns.push(
            el('button', {
              type: 'button',
              className: 'ri-text-btn',
              text: 'Bộ lọc',
              title: state.equipDebtSavedFilter
                ? `Đang cố định: ${state.equipDebtSavedFilter.region} • ${state.equipDebtSavedFilter.partner}`
                : 'Chọn hoặc đổi bộ lọc cố định',
              onClick: async () => {
                const opening = !state.equipDebtFilterEditOpen;
                state.equipDebtFilterEditOpen = opening;
                renderConfirm();
                if (opening) {
                  await syncEquipDebtDraftFromPage();
                  if (state.confirmAction && state.confirmAction.id === 'equipment_debt') {
                    renderConfirm();
                  }
                }
              },
            })
          );
        }
        topRightBtns.push(
          el('button', {
            type: 'button',
            className: 'ri-text-btn',
            text: 'Tải lại',
            onClick: () => loadEquipmentDebtModal({ allowAutoSetup: true }),
          })
        );

        sheetParts.push(
          el('div', { className: 'ri-debt-topbar' }, [
            el('div', { className: 'ri-mode-row ri-debt-tabs', role: 'tablist' }, [
              el('button', {
                type: 'button',
                role: 'tab',
                'aria-selected': state.equipDebtViewMode === 'by_material' ? 'true' : 'false',
                className: `ri-mode-btn${state.equipDebtViewMode === 'by_material' ? ' is-active' : ''}`,
                text: 'Theo vật tư',
                onClick: () => {
                  state.equipDebtViewMode = 'by_material';
                  renderConfirm();
                },
              }),
              el('button', {
                type: 'button',
                role: 'tab',
                'aria-selected': state.equipDebtViewMode === 'by_staff' ? 'true' : 'false',
                className: `ri-mode-btn${state.equipDebtViewMode === 'by_staff' ? ' is-active' : ''}`,
                text: 'Theo KTV',
                onClick: () => {
                  state.equipDebtViewMode = 'by_staff';
                  renderConfirm();
                },
              }),
            ]),
            el('div', { className: 'ri-debt-meta-row' }, [
              el('span', { className: 'ri-field-hint', text: statsLabel }),
              el('div', { className: 'ri-embed-actions' }, topRightBtns),
            ]),
          ])
        );

        if (state.equipDebtFilterEditOpen && state.equipDebtMode === 'live') {
          sheetParts.push(buildEquipFilterPickerBlock({ showCloseBtn: true }));
        }

        if (state.equipDebtNotice) {
          sheetParts.push(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': state.equipDebtNoticeTone || 'info',
              'aria-live': 'polite',
            }, [el('div', { text: state.equipDebtNotice })])
          );
        }

        if (state.equipDebtViewMode === 'by_staff') {
          const allRows = Array.isArray(ds.rows) ? ds.rows : [];
          const activeRows = allRows.filter((r) => Object.keys(r.stocks || {}).length > 0);
          const staffSource = activeRows.length > 0 ? activeRows : allRows;

          const staffSel = el(
            'select',
            { className: 'ri-select', id: 'ri-debt-staff-select', 'aria-label': 'Chọn KTV cần xem tồn vật tư' },
            staffSource.map((r) => {
              const itemCount = Object.keys(r.stocks || {}).length;
              const o = el('option', {
                value: r.staff,
                text: `${r.staff} (${itemCount} VT)`,
              });
              if (r.staff === state.equipDebtSelectedStaff) o.selected = true;
              return o;
            })
          );
          staffSel.value = state.equipDebtSelectedStaff;

          const staffResultsSlot = el('div', { 'data-ri-slot': 'debt-staff-results', 'aria-live': 'polite' });

          function renderDebtStaffSlot() {
            staffResultsSlot.textContent = '';
            const staffRes = queryEquipmentDebtByStaff(ds, state.equipDebtSelectedStaff);
            if (!staffRes.staff) {
              staffResultsSlot.appendChild(
                el('div', { className: 'ri-sheet-status' }, [
                  el('div', { text: 'Không có KTV nào đang giữ vật tư tồn.' }),
                ])
              );
              return;
            }
            staffResultsSlot.appendChild(
              el('div', { className: 'ri-debt-summary-bar' }, [
                el('div', { className: 'ri-debt-summary-info' }, [
                  el('div', { className: 'ri-debt-summary-title', text: staffRes.staff }),
                  el('div', {
                    className: 'ri-debt-summary-metric',
                    text: `${staffRes.itemCount} loại VT • Tổng SL: ${staffRes.totalQty}`,
                  }),
                ]),
                el('div', { className: 'ri-debt-summary-actions' }, [
                  el('button', {
                    type: 'button',
                    className: 'ri-debt-pill-btn is-accent',
                    text: 'Mới / TSD / HƯ',
                    title: 'Xem Hàng mới, Hàng tái sử dụng, Khả dụng / Chờ hoàn ứng của KTV trên Partner',
                    'aria-label': `Xem Hàng mới, Tái sử dụng, Chờ hoàn ứng của ${staffRes.staff} trên Partner`,
                    onClick: () => openPartnerEquipFromContext(staffRes.staff),
                  }),
                ]),
              ])
            );
            if (staffRes.items.length === 0) {
              staffResultsSlot.appendChild(
                el('div', { className: 'ri-sheet-status' }, [
                  el('div', { text: 'KTV này hiện không còn tồn vật tư nào (> 0).' }),
                ])
              );
              return;
            }
            staffResultsSlot.appendChild(
              el(
                'div',
                { className: 'ri-debt-list' },
                staffRes.items.map((it, idx) =>
                  el(
                    'button',
                    {
                      type: 'button',
                      className: 'ri-debt-row',
                      title: 'Chạm để xem các KTV khác cùng giữ vật tư này',
                      'aria-label': `${it.name} (${it.group}), số lượng ${it.qty}`,
                      onClick: () => {
                        state.equipDebtViewMode = 'by_material';
                        state.equipDebtGroup = '';
                        state.equipDebtSearch = '';
                        state.equipDebtSelectedKey = it.key;
                        renderConfirm();
                      },
                    },
                    [
                      el('span', { className: 'ri-debt-rank', text: String(idx + 1) }),
                      el('div', { className: 'ri-debt-row-main' }, [
                        el('div', { className: 'ri-debt-name', text: it.name }),
                        el('div', { className: 'ri-debt-sub', text: it.group }),
                      ]),
                      el('span', { className: 'ri-debt-qty', text: String(it.qty) }),
                    ]
                  )
                )
              )
            );
          }

          staffSel.addEventListener('change', (e) => {
            state.equipDebtSelectedStaff = e.target.value;
            renderDebtStaffSlot();
          });

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [staffSel]),
            staffResultsSlot
          );
          renderDebtStaffSlot();
        } else {
          const groups = Array.isArray(ds.groups) ? ds.groups : [];
          const materials = Array.isArray(ds.materials) ? ds.materials : [];

          const groupSel = el('select', { className: 'ri-select', id: 'ri-debt-group', 'aria-label': 'Lọc theo nhóm vật tư' }, [
            el('option', { value: '', text: `Tất cả nhóm (${ds.totalMaterials} VT)` }),
            ...groups.map((g) => {
              const o = el('option', {
                value: g.name,
                text: `${g.name} (${g.activeMaterialCount}/${g.materialCount})`,
              });
              if (g.name === state.equipDebtGroup) o.selected = true;
              return o;
            }),
          ]);
          groupSel.value = state.equipDebtGroup;

          const nonZeroToggleBtn = el('button', {
            type: 'button',
            className: `ri-mode-btn ri-debt-chip${state.equipDebtOnlyNonZero ? ' is-active' : ''}`,
            'aria-pressed': state.equipDebtOnlyNonZero ? 'true' : 'false',
            text: state.equipDebtOnlyNonZero ? 'Chỉ có tồn' : 'Cả tồn = 0',
          });

          const matSearchInput = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-debt-mat-search',
            'aria-label': 'Tìm nhanh vật tư',
            placeholder: 'Tìm vật tư (VD: AX3000, Box, Cap)…',
            autocomplete: 'off',
            spellcheck: 'false',
            value: state.equipDebtSearch,
          });
          matSearchInput.value = state.equipDebtSearch;

          const matCountSpan = el('span', { className: 'ri-debt-match-count' });
          const matSel = el('select', { className: 'ri-select', id: 'ri-debt-material', 'aria-label': 'Chọn vật tư cần xem KTV đang giữ' });
          const resultsSlot = el('div', { 'data-ri-slot': 'debt-results', 'aria-live': 'polite' });

          function populateDebtMaterials() {
            const q = String(state.equipDebtSearch || '').trim().toLowerCase();
            const filtered = materials.filter((m) => {
              if (state.equipDebtGroup && m.group !== state.equipDebtGroup) return false;
              if (state.equipDebtOnlyNonZero && !(m.holderCount > 0)) return false;
              if (
                q &&
                !m.name.toLowerCase().includes(q) &&
                !String(m.group || '').toLowerCase().includes(q)
              ) {
                return false;
              }
              return true;
            });

            matCountSpan.textContent = `${filtered.length} VT`;
            matSel.textContent = '';
            if (filtered.length === 0) {
              matSel.appendChild(el('option', { value: '', text: '-- Không có vật tư khớp lọc --' }));
              state.equipDebtSelectedKey = '';
              return;
            }

            let matched = filtered.some((m) => m.key === state.equipDebtSelectedKey);
            if (!matched) {
              state.equipDebtSelectedKey = filtered[0].key;
              matched = true;
            }
            for (const m of filtered) {
              const suffix =
                m.holderCount > 0 ? ` (${m.holderCount} KTV • ${m.totalQty})` : ' (0)';
              const o = el('option', { value: m.key, text: `${m.name}${suffix}` });
              if (m.key === state.equipDebtSelectedKey) o.selected = true;
              matSel.appendChild(o);
            }
            matSel.value = state.equipDebtSelectedKey;
          }

          function renderDebtResultsSlot() {
            resultsSlot.textContent = '';
            if (!state.equipDebtSelectedKey) {
              resultsSlot.appendChild(
                el('div', { className: 'ri-sheet-status' }, [
                  el('div', { text: 'Không có vật tư phù hợp bộ lọc hiện tại.' }),
                ])
              );
              return;
            }

            const qRes = queryEquipmentDebtHolders(ds, state.equipDebtSelectedKey, {
              sortBy: state.equipDebtSort,
            });
            const mat = qRes.material;
            if (!mat) return;

            const sortBtn = el('button', {
              type: 'button',
              className: 'ri-debt-pill-btn',
              'aria-pressed': state.equipDebtSort === 'name_asc' ? 'true' : 'false',
              text: state.equipDebtSort === 'qty_desc' ? '↓ Nhiều nhất' : 'A–Z',
              title: 'Đổi thứ tự sắp xếp',
              onClick: () => {
                state.equipDebtSort =
                  state.equipDebtSort === 'qty_desc' ? 'name_asc' : 'qty_desc';
                renderDebtResultsSlot();
              },
            });

            const copyBtn = el('button', {
              type: 'button',
              className: 'ri-debt-pill-btn is-accent',
              disabled: qRes.holders.length === 0,
              text: 'Chép',
              title: `Chép danh sách ${qRes.holderCount} KTV`,
              onClick: async () => {
                const text = formatEquipmentDebtClipboardText(qRes);
                if (!text) return;
                await copyTextSafe(text);
                state.equipDebtNotice = `Đã chép "${mat.name}" (${qRes.holderCount} KTV).`;
                state.equipDebtNoticeTone = 'ok';
                renderConfirm();
              },
            });

            resultsSlot.appendChild(
              el('div', { className: 'ri-debt-summary-bar' }, [
                el('div', { className: 'ri-debt-summary-info' }, [
                  el('div', { className: 'ri-debt-summary-title', text: mat.name }),
                  el('div', {
                    className: 'ri-debt-summary-metric',
                    text: `${mat.group || 'Khác'} • Tổng: ${qRes.totalQty} • ${qRes.holderCount} KTV`,
                  }),
                ]),
                el('div', { className: 'ri-debt-summary-actions' }, [sortBtn, copyBtn]),
              ])
            );

            if (qRes.holders.length === 0) {
              resultsSlot.appendChild(
                el('div', { className: 'ri-sheet-status' }, [
                  el('div', { text: 'Không có KTV nào đang tồn vật tư này.' }),
                ])
              );
              return;
            }

            resultsSlot.appendChild(
              el(
                'div',
                { className: 'ri-debt-list' },
                qRes.holders.map((h, idx) =>
                  el(
                    'button',
                    {
                      type: 'button',
                      className: 'ri-debt-row',
                      title: 'Chạm để xem toàn bộ vật tư KTV này đang giữ',
                      'aria-label': `KTV ${h.staff}, đang giữ ${h.qty} — chạm để xem chi tiết`,
                      onClick: () => {
                        state.equipDebtSelectedStaff = h.staff;
                        state.equipDebtViewMode = 'by_staff';
                        renderConfirm();
                      },
                    },
                    [
                      el('span', { className: 'ri-debt-rank', text: String(idx + 1) }),
                      el('span', { className: 'ri-debt-name', text: h.staff }),
                      el('span', { className: 'ri-debt-qty', text: String(h.qty) }),
                    ]
                  )
                )
              )
            );
          }

          groupSel.addEventListener('change', (e) => {
            state.equipDebtGroup = e.target.value;
            populateDebtMaterials();
            renderDebtResultsSlot();
          });

          nonZeroToggleBtn.addEventListener('click', () => {
            state.equipDebtOnlyNonZero = !state.equipDebtOnlyNonZero;
            nonZeroToggleBtn.className = `ri-mode-btn ri-debt-chip${state.equipDebtOnlyNonZero ? ' is-active' : ''}`;
            nonZeroToggleBtn.setAttribute('aria-pressed', state.equipDebtOnlyNonZero ? 'true' : 'false');
            nonZeroToggleBtn.textContent = state.equipDebtOnlyNonZero
              ? 'Chỉ có tồn'
              : 'Cả tồn = 0';
            populateDebtMaterials();
            renderDebtResultsSlot();
          });

          matSearchInput.addEventListener('input', (e) => {
            state.equipDebtSearch = e.target.value;
            populateDebtMaterials();
            renderDebtResultsSlot();
          });

          matSel.addEventListener('change', (e) => {
            state.equipDebtSelectedKey = e.target.value;
            renderDebtResultsSlot();
          });

          populateDebtMaterials();
          renderDebtResultsSlot();

          sheetParts.push(
            el('div', { className: 'ri-debt-picker' }, [
              el('div', { className: 'ri-debt-filter-row' }, [groupSel, nonZeroToggleBtn]),
              el('div', { className: 'ri-debt-search-row' }, [matSearchInput, matCountSpan]),
              matSel,
            ]),
            resultsSlot
          );
        }
      }
    } else if (isPartnerEquipDebt) {
      showConfirmBtn = false;
      cancelBtn.textContent = 'Đóng';

      const scope = state.partnerEquipScope;
      const scopeResolved = scope
        ? resolvePartnerEquipDefaultScope(scope, {
            locationId: state.partnerEquipLocationId,
            partnerId: state.partnerEquipPartnerId,
            blockId: state.partnerEquipBlockId,
          })
        : null;

      const curLoc =
        scopeResolved &&
        (scope.locations || []).find((l) => l.locationId === scopeResolved.locationId);
      const curPartner =
        scopeResolved &&
        (scopeResolved.availablePartners || []).find(
          (p) => p.partnerId === scopeResolved.partnerId
        );
      const curBlock =
        scopeResolved && scopeResolved.blockId > 0
          ? (scopeResolved.availableBlocks || []).find(
              (b) => b.blockId === scopeResolved.blockId
            )
          : null;

      const scopeSummaryText = scopeResolved
        ? [
            curLoc ? curLoc.name : '',
            curPartner ? curPartner.name : '',
            curBlock ? curBlock.name : 'Tất cả khối',
          ]
            .filter(Boolean)
            .join(' • ')
        : 'Đang đọc phạm vi từ Partner Portal…';

      const utilBtns = [];
      if (scope) {
        utilBtns.push(
          el('button', {
            type: 'button',
            className: `ri-sheet-mini-btn${state.partnerEquipScopeOpen ? ' is-accent' : ''}`,
            text: state.partnerEquipScopeOpen ? 'Ẩn khối' : 'Đổi khối',
            onClick: () => {
              state.partnerEquipScopeOpen = !state.partnerEquipScopeOpen;
              renderConfirm();
            },
          })
        );
      }
      utilBtns.push(
        el('button', {
          type: 'button',
          className: 'ri-sheet-mini-btn',
          disabled: state.partnerEquipScopeLoading || state.partnerEquipRosterLoading,
          text: 'Tải lại',
          onClick: () =>
            loadPartnerEquipDebtModal({
              preselectAccount: state.partnerEquipSelectedAccount,
              forceRefresh: true,
            }),
        }),
        el('button', {
          type: 'button',
          className: 'ri-sheet-mini-btn is-accent',
          text: 'Mở Partner',
          onClick: () =>
            openExternalOrPortalUrl(PARTNER_EQUIP_ENDPOINTS.monitor, {
              mode: 'portal',
              title: 'Partner Monitor',
              pageWindow,
            }),
        })
      );

      sheetParts.push(
        el('div', { className: 'ri-peq-scope-bar' }, [
          el('div', { className: 'ri-peq-scope-text', text: scopeSummaryText }),
          el('div', { className: 'ri-sheet-meta-actions' }, utilBtns),
        ])
      );

      if (state.partnerEquipScopeOpen && scope && scopeResolved) {
        const locSel = el(
          'select',
          {
            className: 'ri-select',
            id: 'ri-peq-location',
            'aria-label': 'Chọn Khu vực Partner',
          },
          (scope.locations || []).map((l) => {
            const o = el('option', {
              value: String(l.locationId),
              text: l.code ? `${l.name} (${l.code})` : l.name,
            });
            if (l.locationId === scopeResolved.locationId) o.selected = true;
            return o;
          })
        );
        locSel.value = String(scopeResolved.locationId || '');
        locSel.addEventListener('change', (e) => {
          const nextLoc = Number(e.target.value) || 0;
          const nextRes = resolvePartnerEquipDefaultScope(scope, {
            locationId: nextLoc,
            partnerId: 0,
            blockId: 0,
          });
          state.partnerEquipLocationId = nextRes.locationId;
          state.partnerEquipPartnerId = nextRes.partnerId;
          state.partnerEquipBlockId = nextRes.blockId;
          state.partnerEquipSelectedAccount = '';
          setPartnerEquipScopePref({
            locationId: nextRes.locationId,
            partnerId: nextRes.partnerId,
            blockId: nextRes.blockId,
          });
          loadPartnerEquipRosterAndDebt();
        });

        const partnerSel = el(
          'select',
          {
            className: 'ri-select',
            id: 'ri-peq-partner',
            'aria-label': 'Chọn Đối tác Partner',
          },
          (scopeResolved.availablePartners || []).map((p) => {
            const o = el('option', { value: String(p.partnerId), text: p.name });
            if (p.partnerId === scopeResolved.partnerId) o.selected = true;
            return o;
          })
        );
        partnerSel.value = String(scopeResolved.partnerId || '');
        partnerSel.addEventListener('change', (e) => {
          const nextPartner = Number(e.target.value) || 0;
          const nextRes = resolvePartnerEquipDefaultScope(scope, {
            locationId: scopeResolved.locationId,
            partnerId: nextPartner,
            blockId: 0,
          });
          state.partnerEquipPartnerId = nextRes.partnerId;
          state.partnerEquipBlockId = nextRes.blockId;
          state.partnerEquipSelectedAccount = '';
          setPartnerEquipScopePref({
            locationId: state.partnerEquipLocationId,
            partnerId: nextRes.partnerId,
            blockId: nextRes.blockId,
          });
          loadPartnerEquipRosterAndDebt();
        });

        const blockSel = el(
          'select',
          {
            className: 'ri-select',
            id: 'ri-peq-block',
            'aria-label': 'Chọn Khối kỹ thuật',
          },
          [
            el('option', {
              value: '0',
              text: `Tất cả khối (${(scopeResolved.availableBlocks || []).length})`,
            }),
            ...(scopeResolved.availableBlocks || []).map((b) => {
              const o = el('option', { value: String(b.blockId), text: b.name });
              if (b.blockId === scopeResolved.blockId) o.selected = true;
              return o;
            }),
          ]
        );
        blockSel.value = String(scopeResolved.blockId || 0);
        blockSel.addEventListener('change', (e) => {
          const nextBlock = Number(e.target.value) || 0;
          state.partnerEquipBlockId = nextBlock;
          state.partnerEquipSelectedAccount = '';
          setPartnerEquipScopePref({
            locationId: state.partnerEquipLocationId,
            partnerId: state.partnerEquipPartnerId,
            blockId: nextBlock,
          });
          loadPartnerEquipRosterAndDebt();
        });

        sheetParts.push(
          el('div', { className: 'ri-peq-scope-panel' }, [locSel, partnerSel, blockSel])
        );
      }

      if (state.partnerEquipScopeLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading', 'aria-live': 'polite' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', { text: 'Đang đọc Khu vực / Đối tác / Khối trên Partner…' }),
          ])
        );
      } else if (state.partnerEquipScopeError) {
        const scopeErrBtns = [];
        if (state.partnerEquipScopeStatus === 'iam_expired' || state.partnerEquipDebtLoginUrl) {
          scopeErrBtns.push(
            el('button', {
              type: 'button',
              className: 'ri-primary-btn',
              text: 'Đăng nhập Partner',
              onClick: () =>
                openPortalCleanLogin('inside', {
                  fallbackUrl: state.partnerEquipDebtLoginUrl || PARTNER_EQUIP_ENDPOINTS.monitor,
                  title: 'Đăng nhập Partner Portal',
                  clearIamIdentity: false,
                }),
            })
          );
        }
        scopeErrBtns.push(
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Thử lại',
            onClick: () => loadPartnerEquipDebtModal({ forceRefresh: true }),
          })
        );
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error', 'aria-live': 'polite' }, [
            el('div', { text: state.partnerEquipScopeError }),
            el('div', { className: 'ri-result-actions' }, scopeErrBtns),
          ])
        );
      } else if (scope) {
        if (state.partnerEquipRosterLoading) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status is-loading', 'aria-live': 'polite' }, [
              el('span', { className: 'ri-spinner' }),
              el('span', { text: 'Đang tải danh sách KTV theo khối…' }),
            ])
          );
        } else if (state.partnerEquipRosterError) {
          const rBtns = [];
          if (state.partnerEquipDebtStatus === 'iam_expired' || state.partnerEquipDebtLoginUrl) {
            rBtns.push(
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Đăng nhập Partner',
                onClick: () =>
                  openPortalCleanLogin('inside', {
                    fallbackUrl: state.partnerEquipDebtLoginUrl || PARTNER_EQUIP_ENDPOINTS.monitor,
                    title: 'Đăng nhập Partner Portal',
                    clearIamIdentity: false,
                  }),
              })
            );
          }
          rBtns.push(
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Thử lại',
              onClick: () => loadPartnerEquipRosterAndDebt(),
            })
          );
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'error', 'aria-live': 'polite' }, [
              el('div', { text: state.partnerEquipRosterError }),
              el('div', { className: 'ri-result-actions' }, rBtns),
            ])
          );
        } else {
          const roster = Array.isArray(state.partnerEquipRoster) ? state.partnerEquipRoster : [];
          const staffSearchInput = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-peq-staff-search',
            'aria-label': 'Tìm nhanh KTV theo account hoặc mã nhân viên',
            placeholder: 'Tìm KTV (account, mã NV, tên khối)…',
            autocomplete: 'off',
            spellcheck: 'false',
            value: state.partnerEquipStaffSearch,
          });
          staffSearchInput.value = state.partnerEquipStaffSearch;

          const staffCountSpan = el('span', { className: 'ri-debt-match-count' });
          const staffSel = el('select', {
            className: 'ri-select',
            id: 'ri-peq-staff-select',
            'aria-label': 'Chọn KTV cần kiểm tra vật tư tạm ứng',
          });
          const manualLookupSlot = el('div', { className: 'ri-peq-manual-slot' });

          function populatePartnerStaffSelect() {
            const rawQ = String(state.partnerEquipStaffSearch || '').trim();
            const q = rawQ.toLowerCase();
            const filteredRoster = q
              ? roster.filter(
                  (r) =>
                    r.insideAccount.toLowerCase().includes(q) ||
                    (r.empCode && r.empCode.toLowerCase().includes(q)) ||
                    (r.fullName && r.fullName.toLowerCase().includes(q)) ||
                    (r.blockName && r.blockName.toLowerCase().includes(q))
                )
              : roster;

            staffCountSpan.textContent = `${filteredRoster.length} KTV`;
            staffSel.textContent = '';
            manualLookupSlot.textContent = '';

            if (filteredRoster.length === 0) {
              staffSel.appendChild(
                el('option', {
                  value: '',
                  text:
                    roster.length === 0
                      ? '-- Chưa có KTV trong khối đang chọn --'
                      : '-- Không thấy KTV khớp từ khóa --',
                })
              );
            } else {
              for (const r of filteredRoster) {
                const label = [
                  r.insideAccount,
                  r.blockName || '',
                  r.status === 'OFF' ? 'OFF' : '',
                ]
                  .filter(Boolean)
                  .join(' • ');
                const o = el('option', { value: r.insideAccount, text: label });
                if (
                  state.partnerEquipSelectedAccount &&
                  r.insideAccount.toLowerCase() === state.partnerEquipSelectedAccount.toLowerCase()
                ) {
                  o.selected = true;
                }
                staffSel.appendChild(o);
              }
              if (
                state.partnerEquipSelectedAccount &&
                filteredRoster.some(
                  (r) =>
                    r.insideAccount.toLowerCase() ===
                    state.partnerEquipSelectedAccount.toLowerCase()
                )
              ) {
                staffSel.value = state.partnerEquipSelectedAccount;
              } else {
                staffSel.value = filteredRoster[0].insideAccount;
              }
            }

            if (
              rawQ &&
              (!filteredRoster.some(
                (r) => r.insideAccount.toLowerCase() === rawQ.toLowerCase()
              ))
            ) {
              manualLookupSlot.appendChild(
                el('button', {
                  type: 'button',
                  className: 'ri-sheet-mini-btn',
                  text: `Tra trực tiếp "${rawQ}"`,
                  onClick: () =>
                    loadPartnerSelectedKtvDebt({ empAccount: rawQ, empCode: '', blockName: '' }),
                })
              );
            }
          }

          staffSearchInput.addEventListener('input', (e) => {
            state.partnerEquipStaffSearch = e.target.value;
            populatePartnerStaffSelect();
          });

          staffSel.addEventListener('change', (e) => {
            const acc = e.target.value;
            if (!acc) return;
            const found = roster.find(
              (r) => r.insideAccount.toLowerCase() === acc.toLowerCase()
            );
            loadPartnerSelectedKtvDebt({
              empAccount: found ? found.insideAccount : acc,
              empCode: found ? found.empCode : '',
              blockName: found ? found.blockName : '',
            });
          });

          populatePartnerStaffSelect();

          sheetParts.push(
            el('div', { className: 'ri-debt-picker' }, [
              el('div', { className: 'ri-debt-search-row' }, [staffSearchInput, staffCountSpan]),
              staffSel,
              manualLookupSlot,
            ])
          );
        }

        const peqNoticeSlot = el('div', { 'data-ri-slot': 'peq-notice', 'aria-live': 'polite' });
        function renderPartnerNoticeBanner() {
          peqNoticeSlot.textContent = '';
          if (!state.partnerEquipNotice) return;
          peqNoticeSlot.appendChild(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': state.partnerEquipNoticeTone || 'info',
            }, [el('div', { text: state.partnerEquipNotice })])
          );
        }
        renderPartnerNoticeBanner();
        sheetParts.push(peqNoticeSlot);

        if (state.partnerEquipDebtLoading) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status is-loading', 'aria-live': 'polite' }, [
              el('span', { className: 'ri-spinner' }),
              el('span', {
                text: `Đang tải vật tư tạm ứng của ${state.partnerEquipSelectedAccount || 'KTV'}…`,
              }),
            ])
          );
        } else if (state.partnerEquipDebtError) {
          const dBtns = [];
          if (state.partnerEquipDebtStatus === 'iam_expired' || state.partnerEquipDebtLoginUrl) {
            dBtns.push(
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Đăng nhập Partner',
                onClick: () =>
                  openPortalCleanLogin('inside', {
                    fallbackUrl: state.partnerEquipDebtLoginUrl || PARTNER_EQUIP_ENDPOINTS.monitor,
                    title: 'Đăng nhập Partner Portal',
                    clearIamIdentity: false,
                  }),
              })
            );
          }
          dBtns.push(
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Thử lại',
              onClick: () =>
                loadPartnerSelectedKtvDebt({
                  empAccount: state.partnerEquipSelectedAccount,
                  empCode: state.partnerEquipSelectedEmpCode,
                  blockName: state.partnerEquipSelectedBlockName,
                }),
            })
          );
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'error', 'aria-live': 'polite' }, [
              el('div', { text: state.partnerEquipDebtError }),
              el('div', { className: 'ri-result-actions' }, dBtns),
            ])
          );
        } else if (state.partnerEquipDebtStatus === 'ok' && state.partnerEquipDebtData) {
          const debt = state.partnerEquipDebtData;
          const summary = debt.summary || {};

          const headerSubParts = [];
          if (debt.empCode) headerSubParts.push(`Mã NV: ${debt.empCode}`);
          if (debt.blockName) headerSubParts.push(debt.blockName);
          headerSubParts.push(`${summary.totalEquipments || 0} đầu VT • ${summary.totalMacs || 0} MAC`);
          if (state.partnerEquipDebtMode === 'demo') headerSubParts.push('Dữ liệu mẫu');

          sheetParts.push(
            el('div', { className: 'ri-peq-staff-banner' }, [
              el('div', { className: 'ri-peq-staff-title', text: debt.empAccount || '-' }),
              el('div', { className: 'ri-peq-staff-sub', text: headerSubParts.join(' • ') }),
            ]),
            el('div', { className: 'ri-peq-kpi-grid' }, [
              el('div', { className: 'ri-peq-kpi is-new' }, [
                el('div', { className: 'ri-peq-kpi-val', text: String(summary.newCount || 0) }),
                el('div', { className: 'ri-peq-kpi-lbl', text: 'Hàng mới' }),
              ]),
              el('div', { className: 'ri-peq-kpi is-reused' }, [
                el('div', { className: 'ri-peq-kpi-val', text: String(summary.reusedCount || 0) }),
                el('div', { className: 'ri-peq-kpi-lbl', text: 'Tái sử dụng' }),
              ]),
              el('div', { className: 'ri-peq-kpi is-avail' }, [
                el('div', {
                  className: 'ri-peq-kpi-val',
                  text: String(summary.availableCount || 0),
                }),
                el('div', { className: 'ri-peq-kpi-lbl', text: 'Khả dụng' }),
              ]),
              el('div', {
                className: `ri-peq-kpi${summary.usedOrPendingCount > 0 ? ' is-used' : ''}`,
              }, [
                el('div', {
                  className: 'ri-peq-kpi-val',
                  text: String(summary.usedOrPendingCount || 0),
                }),
                el('div', { className: 'ri-peq-kpi-lbl', text: 'Chờ hoàn ứng' }),
              ]),
            ])
          );

          const filterTabs = [
            { id: 'all', label: `Tất cả (${summary.totalEquipments || 0})` },
            { id: 'new', label: `Hàng mới (${summary.newCount || 0})` },
            { id: 'reused', label: `Tái sử dụng (${summary.reusedCount || 0})` },
            { id: 'available', label: `Khả dụng (${summary.availableCount || 0})` },
            { id: 'used_pending', label: `Chờ hoàn ứng (${summary.usedOrPendingCount || 0})` },
          ];
          const activeFilterDef =
            filterTabs.find((t) => t.id === state.partnerEquipConditionFilter) || filterTabs[0];

          sheetParts.push(
            el(
              'div',
              {
                className: 'ri-sheet-tabs',
                role: 'tablist',
                'aria-label': 'Lọc vật tư tạm ứng theo tình trạng',
              },
              filterTabs.map((t) => {
                const isActive = state.partnerEquipConditionFilter === t.id;
                return el('button', {
                  type: 'button',
                  role: 'tab',
                  'data-peq-filter': t.id,
                  'aria-selected': isActive ? 'true' : 'false',
                  className: `ri-sheet-tab${isActive ? ' is-active' : ''}`,
                  text: t.label,
                  onClick: () => {
                    state.partnerEquipConditionFilter = t.id;
                    state.partnerEquipExpandedIds =
                      t.id === 'all' ? buildDefaultPartnerExpandedMap(debt) : {};
                    renderConfirm();
                  },
                });
              })
            )
          );

          const itemSearchInput = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-peq-item-search',
            'aria-label': 'Tìm tên vật tư, MAC hoặc Mã hợp đồng',
            placeholder: 'Tìm tên VT, MAC, Mã HĐ…',
            autocomplete: 'off',
            spellcheck: 'false',
            value: state.partnerEquipItemSearch,
          });
          itemSearchInput.value = state.partnerEquipItemSearch;

          const expandToggleBtn = el('button', {
            type: 'button',
            className: 'ri-debt-pill-btn',
            id: 'ri-peq-expand-toggle',
            text: 'Mở hết',
          });
          const copyDebtBtn = el('button', {
            type: 'button',
            className: 'ri-debt-pill-btn is-accent',
            id: 'ri-peq-copy-btn',
            text: 'Chép',
          });
          const peqResultsSlot = el('div', {
            'data-ri-slot': 'peq-results',
            'aria-live': 'polite',
          });

          function isPeqItemExpanded(item) {
            if (!item || !item.isMac || !item.filteredMacs || item.filteredMacs.length === 0) {
              return false;
            }
            const override = state.partnerEquipExpandedIds[item.key];
            if (override !== undefined) return Boolean(override);
            return Boolean(item.autoExpand);
          }

          function renderPartnerEquipResultsSlot() {
            const fRes = filterPartnerEmployeeEquipmentDebt(debt, {
              conditionFilter: state.partnerEquipConditionFilter,
              search: state.partnerEquipItemSearch,
            });
            peqResultsSlot.textContent = '';

            const expandableItems = fRes.items.filter(
              (i) => i.isMac && Array.isArray(i.filteredMacs) && i.filteredMacs.length > 0
            );
            const allExpanded =
              expandableItems.length > 0 && expandableItems.every((i) => isPeqItemExpanded(i));
            expandToggleBtn.disabled = expandableItems.length === 0;
            expandToggleBtn.textContent = allExpanded ? 'Thu gọn' : 'Mở hết';
            copyDebtBtn.disabled = fRes.items.length === 0;

            if (fRes.items.length === 0) {
              peqResultsSlot.appendChild(
                el('div', { className: 'ri-sheet-status' }, [
                  el('div', {
                    text:
                      (debt.items || []).length === 0
                        ? `KTV ${debt.empAccount} hiện chưa có vật tư tạm ứng nào.`
                        : 'Không có vật tư hoặc MAC khớp bộ lọc / từ khóa hiện tại.',
                  }),
                ])
              );
              return;
            }

            const cards = fRes.items.map((item) => {
              const hasMacs = item.isMac && item.filteredMacs.length > 0;
              const expanded = isPeqItemExpanded(item);
              const qtyLabel = `${item.quantity}${item.unitName ? ` ${item.unitName}` : ''}`;

              const metaBadges = [];
              if (hasMacs || item.isMac) {
                const macPool =
                  state.partnerEquipConditionFilter === 'all' && !state.partnerEquipItemSearch
                    ? item.macs
                    : item.filteredMacs;
                const mNew = macPool.filter((m) => m.conditionKey === 'new').length;
                const mReused = macPool.filter((m) => m.conditionKey === 'reused').length;
                const mUsed = macPool.filter((m) => m.isUsedOrPending).length;
                if (mNew > 0) {
                  metaBadges.push(el('span', { className: 'ri-peq-mini-tag is-new', text: `Mới: ${mNew}` }));
                }
                if (mReused > 0) {
                  metaBadges.push(el('span', { className: 'ri-peq-mini-tag is-reused', text: `TSD: ${mReused}` }));
                }
                if (mUsed > 0) {
                  metaBadges.push(el('span', { className: 'ri-peq-mini-tag is-used', text: `Chờ HƯ: ${mUsed}` }));
                }
              } else {
                metaBadges.push(
                  el('span', { className: 'ri-peq-mini-tag is-nonmac', text: 'Không theo MAC' })
                );
              }

              const headInner = [
                el('span', {
                  className: 'ri-peq-chevron',
                  text: hasMacs ? (expanded ? '▾' : '▸') : '•',
                }),
                el('div', { className: 'ri-peq-card-info' }, [
                  el('div', { className: 'ri-peq-card-title', text: item.equipmentName }),
                  metaBadges.length > 0
                    ? el('div', { className: 'ri-peq-card-meta' }, metaBadges)
                    : null,
                ].filter(Boolean)),
                el('span', { className: 'ri-peq-qty-pill', text: qtyLabel }),
              ];

              const cardParts = [
                hasMacs
                  ? el(
                      'button',
                      {
                        type: 'button',
                        className: 'ri-peq-card-head',
                        'aria-expanded': expanded ? 'true' : 'false',
                        onClick: () => {
                          state.partnerEquipExpandedIds[item.key] = !expanded;
                          renderPartnerEquipResultsSlot();
                        },
                      },
                      headInner
                    )
                  : el('div', { className: 'ri-peq-card-head is-static' }, headInner),
              ];

              if (hasMacs && expanded) {
                cardParts.push(
                  el(
                    'div',
                    { className: 'ri-peq-mac-list' },
                    item.filteredMacs.map((m) =>
                      el('div', { className: 'ri-peq-mac-row' }, [
                        el('div', { className: 'ri-peq-mac-top' }, [
                          el('button', {
                            type: 'button',
                            className: 'ri-peq-mac-code-btn',
                            title: `Chạm để chép MAC ${m.mac}`,
                            'aria-label': `Chép MAC ${m.mac}`,
                            text: m.mac,
                            onClick: async () => {
                              await copyTextSafe(m.mac);
                              state.partnerEquipNotice = `Đã chép MAC ${m.mac}.`;
                              state.partnerEquipNoticeTone = 'ok';
                              renderPartnerNoticeBanner();
                            },
                          }),
                          el('span', {
                            className: `ri-peq-usage-chip ${m.isUsedOrPending ? 'is-used' : 'is-avail'}`,
                            text: `${m.isUsedOrPending ? '●' : '✓'} ${m.useDesc}`,
                          }),
                        ]),
                        el('div', { className: 'ri-peq-mac-bottom' }, [
                          el('span', {
                            className: `ri-peq-cond-chip is-${m.conditionKey}`,
                            text: m.statusDesc,
                          }),
                          el('span', {
                            className: `ri-peq-contract-chip${m.hasContract ? ' is-bound' : ''}`,
                            text: m.hasContract ? `HĐ: ${m.contract}` : 'HĐ: -',
                          }),
                        ]),
                      ])
                    )
                  )
                );
              }

              return el('div', { className: 'ri-peq-card' }, cardParts);
            });

            peqResultsSlot.appendChild(el('div', { className: 'ri-peq-list' }, cards));
          }

          itemSearchInput.addEventListener('input', (e) => {
            state.partnerEquipItemSearch = e.target.value;
            renderPartnerEquipResultsSlot();
          });

          expandToggleBtn.addEventListener('click', () => {
            const fRes = filterPartnerEmployeeEquipmentDebt(debt, {
              conditionFilter: state.partnerEquipConditionFilter,
              search: state.partnerEquipItemSearch,
            });
            const expandableItems = fRes.items.filter(
              (i) => i.isMac && Array.isArray(i.filteredMacs) && i.filteredMacs.length > 0
            );
            const currentlyAllExpanded =
              expandableItems.length > 0 && expandableItems.every((i) => isPeqItemExpanded(i));
            const nextState = !currentlyAllExpanded;
            for (const item of expandableItems) {
              state.partnerEquipExpandedIds[item.key] = nextState;
            }
            renderPartnerEquipResultsSlot();
          });

          copyDebtBtn.addEventListener('click', async () => {
            const fRes = filterPartnerEmployeeEquipmentDebt(debt, {
              conditionFilter: state.partnerEquipConditionFilter,
              search: state.partnerEquipItemSearch,
            });
            const txt = formatPartnerEmployeeDebtClipboardText(debt, fRes, {
              filterLabel: activeFilterDef ? activeFilterDef.label : '',
            });
            if (!txt) return;
            await copyTextSafe(txt);
            state.partnerEquipNotice = `Đã chép vật tư tạm ứng của ${debt.empAccount}.`;
            state.partnerEquipNoticeTone = 'ok';
            renderPartnerNoticeBanner();
          });

          renderPartnerEquipResultsSlot();

          sheetParts.push(
            el('div', { className: 'ri-peq-tools-row' }, [
              itemSearchInput,
              expandToggleBtn,
              copyDebtBtn,
            ]),
            peqResultsSlot
          );
        }
      }
    } else if (isPortRelease) {
      confirmBtn.textContent = 'Xác nhận Thu hồi Port';

      if (state.portModalLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', { text: `Đang tải thông tin Port FTTH NEW của ${contractId}…` }),
          ])
        );
        confirmBtn.disabled = true;
      } else if (state.portModalError) {
        const errActions = [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Thử tải lại',
            onClick: () => loadPortReleaseModal(contractId),
          }),
        ];
        if (state.portModalLoginUrl && /hết hạn|iam|đăng nhập|chưa được kích hoạt/i.test(state.portModalError)) {
          errActions.push(createPortModalAuthButton(state.portModalLoginUrl));
        }
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.portModalError }),
            el('div', { className: 'ri-result-actions' }, errActions),
          ])
        );
        confirmBtn.disabled = true;
      } else if (state.portRecordMode !== 'existing' || !state.portDetail || !state.portDetail.id) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', {
              text: `Hợp đồng ${contractId} hiện chưa có bản ghi Port trên FTTH NEW (không thể thu hồi).`,
            }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Kiểm tra lại',
                onClick: () => loadPortReleaseModal(contractId),
              }),
            ]),
          ])
        );
        confirmBtn.disabled = true;
      } else {
        const d = state.portDetail;
        const infoRows = [];
        if (d.customer) infoRows.push(`Khách hàng: ${d.customer}`);
        if (d.address) infoRows.push(`Địa chỉ: ${d.address}`);
        if (d.tstc) infoRows.push(`Tập điểm / Port: ${d.tstc}`);
        if (d.pc) infoRows.push(`Thông số kết nối: ${d.pc}`);
        if (d.createBy || d.createDate) {
          infoRows.push(`Cấp Port: ${[d.createBy, d.createDate].filter(Boolean).join(' • ')}`);
        }
        if (d.updateBy || d.updateDate) {
          infoRows.push(`Cập nhật cuối: ${[d.updateBy, d.updateDate].filter(Boolean).join(' • ')}`);
        }

        sheetParts.push(
          el('div', { className: 'ri-modem-info' }, [
            el('div', { className: 'ri-inline-head' }, [
              el('span', { className: 'ri-confirm-label', text: 'Thông tin FTTH NEW hiện tại' }),
              el('button', {
                type: 'button',
                className: 'ri-text-btn',
                text: 'Tải lại',
                onClick: () => loadPortReleaseModal(contractId),
              }),
            ]),
            el('div', {
              className: 'ri-modem-mac',
              text: d.statusLabel || `Trạng thái: ${d.status || '—'}`,
            }),
            ...infoRows.map((line) => el('div', { className: 'ri-box-sub', text: line })),
          ])
        );

        if (d.status === '6') {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text: 'Hợp đồng này hiện đã ở trạng thái "Đã thu hồi port". Bạn vẫn có thể bấm xác nhận nếu cần cập nhật lại ghi chú.',
              }),
            ])
          );
        }

        const descEl = el('textarea', {
          className: 'ri-textarea',
          id: 'ri-port-release-desc',
          placeholder: 'Nhập ghi chú thu hồi (nếu có)…',
        });
        descEl.value = state.portDescription || '';
        descEl.addEventListener('input', (e) => {
          state.portDescription = e.target.value;
        });

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('label', {
              className: 'ri-confirm-label',
              for: 'ri-port-release-desc',
              text: 'Ghi chú (tùy chọn)',
            }),
            descEl,
          ])
        );

        const loadedReleaseContract = normalizeContractId((d && d.contractName) || '');
        const activeReleaseContract = normalizeContractId(contractId || state.contractInput);
        const releaseContractOk = Boolean(
          loadedReleaseContract && loadedReleaseContract === activeReleaseContract
        );
        if (!releaseContractOk) {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
              el('div', {
                text: `Bản ghi Port (${loadedReleaseContract || 'không rõ'}) không khớp hợp đồng ${activeReleaseContract}. Đã khóa nút Thu hồi.`,
              }),
            ])
          );
        }

        confirmBtn.disabled = !releaseContractOk;
        confirmBtn.addEventListener('click', () =>
          runConfirmedAction(act, {
            expectedContract: activeReleaseContract,
            contextStatus: state.portModalError ? 'error' : 'ok',
            detail: state.portDetail,
            statusPort: d.releaseStatusPortValue || '2',
            cardNumber: d.cardNumber || '',
            description: state.portDescription,
          })
        );
      }
    } else if (isPortAssign) {
      confirmBtn.textContent =
        state.portRecordMode === 'existing' ? 'Xác nhận Đổi Port' : 'Xác nhận Cấp Port';

      if (state.portModalLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', { text: `Đang tải thông tin hợp đồng & vùng miền cho ${contractId}…` }),
          ])
        );
        confirmBtn.disabled = true;
      } else if (state.portModalError) {
        const errActions = [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Thử tải lại',
            onClick: () => loadPortAssignModal(contractId),
          }),
        ];
        if (state.portModalLoginUrl && /hết hạn|iam|đăng nhập|chưa được kích hoạt/i.test(state.portModalError)) {
          errActions.push(createPortModalAuthButton(state.portModalLoginUrl));
        }
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.portModalError }),
            el('div', { className: 'ri-result-actions' }, errActions),
          ])
        );
        confirmBtn.disabled = true;
      } else {
        const d = state.portDetail || {};
        const typeOpts =
          Array.isArray(d.typeContractOptions) && d.typeContractOptions.length > 0
            ? d.typeContractOptions
            : [
                { value: '3', label: 'FTTH_New' },
                { value: '5', label: 'FTTH_NEW LeaseLine' },
              ];
        const typeSelect = el(
          'select',
          { className: 'ri-select', id: 'ri-port-type' },
          typeOpts.map((opt) => {
            const o = el('option', { value: opt.value, text: opt.label });
            if (opt.value === state.portTypeContract) o.selected = true;
            return o;
          })
        );
        typeSelect.value = state.portTypeContract;
        typeSelect.addEventListener('change', (e) => {
          const nextType = e.target.value;
          if (state.portRecordMode === 'existing') {
            state.portTypeContract = nextType;
          } else {
            loadPortAssignModal(contractId, nextType);
          }
        });

        sheetParts.push(
          el('div', { className: 'ri-confirm-input-wrap' }, [
            el('div', { className: 'ri-inline-head' }, [
              el('label', { className: 'ri-confirm-label', for: 'ri-port-type', text: 'Loại hợp đồng' }),
              el('button', {
                type: 'button',
                className: 'ri-text-btn',
                text: 'Tải lại HĐ',
                onClick: () => loadPortAssignModal(contractId),
              }),
            ]),
            typeSelect,
          ])
        );

        if (state.portRecordMode === 'not_found') {
          sheetParts.push(
            el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
              el('div', {
                text:
                  state.portDetailWarn ||
                  `Không tìm thấy ${contractId} ở Loại HĐ hiện tại. Hãy thử đổi sang FTTH_NEW LeaseLine hoặc kiểm tra lại Mã HĐ.`,
              }),
            ])
          );
          confirmBtn.disabled = true;
        } else {
          const summaryTitle =
            state.portRecordMode === 'existing'
              ? `Đổi / Cấp lại Port (ID ${d.id}) • ${d.customer || contractId}`
              : `Cấp Port mới • ${d.customer || contractId}`;
          const summarySub = [d.address, d.tstc ? `Hiện tại: ${d.tstc}` : '', d.statusLabel]
            .filter(Boolean)
            .join(' • ');
          sheetParts.push(
            el('div', { className: 'ri-olt-detected' }, [
              el('div', { className: 'ri-olt-detected-title', text: summaryTitle }),
              summarySub ? el('div', { className: 'ri-olt-detected-sub', text: summarySub }) : null,
            ])
          );

          if (state.portLocations.length > 0) {
            const locSelect = el(
              'select',
              { className: 'ri-select', id: 'ri-port-location' },
              state.portLocations.map((loc) => {
                const o = el('option', { value: loc.value, text: loc.label });
                if (loc.value === state.portLocationId) o.selected = true;
                return o;
              })
            );
            locSelect.value = state.portLocationId;
            locSelect.addEventListener('change', (e) => loadPortBranchesForModal(e.target.value));
            sheetParts.push(
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('label', { className: 'ri-confirm-label', for: 'ri-port-location', text: 'Vùng miền' }),
                locSelect,
              ])
            );
          }

          if (state.portBranches.length > 0) {
            const branchSelect = el(
              'select',
              { className: 'ri-select', id: 'ri-port-branch' },
              state.portBranches.map((br) => {
                const o = el('option', { value: br.value, text: br.label });
                if (br.value === state.portBranchId) o.selected = true;
                return o;
              })
            );
            branchSelect.value = state.portBranchId;
            branchSelect.addEventListener('change', (e) =>
              loadPortPopsForModal(state.portLocationId, e.target.value)
            );
            sheetParts.push(
              el('div', { className: 'ri-confirm-input-wrap' }, [
                el('label', { className: 'ri-confirm-label', for: 'ri-port-branch', text: 'Chi nhánh' }),
                branchSelect,
              ])
            );
          }

          const popCountSpan = el('span', { className: 'ri-text-btn' });
          const popSearchInput = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-port-pop-search',
            placeholder: 'Lọc nhanh POP (ví dụ: POP01…)',
            autocomplete: 'off',
            spellcheck: 'false',
            value: state.portPopSearch,
          });
          popSearchInput.value = state.portPopSearch;
          const popSelect = el('select', { className: 'ri-select', id: 'ri-port-pop' });

          function populatePopSelect(qText) {
            const q = String(qText || '').trim().toLowerCase();
            const filtered = q
              ? state.portPops.filter((p) => p.label.toLowerCase().includes(q))
              : state.portPops;
            popCountSpan.textContent = q
              ? `${filtered.length}/${state.portPops.length} POP`
              : `${state.portPops.length} POP`;
            popSelect.textContent = '';
            popSelect.appendChild(
              el('option', {
                value: '',
                text:
                  filtered.length > 0
                    ? `-- Chọn POP (${filtered.length}) --`
                    : state.portCascadeLoading
                    ? 'Đang tải POP…'
                    : '-- Không có POP khớp --',
              })
            );
            let hasSel = false;
            for (const item of filtered) {
              const o = el('option', { value: item.value, text: item.label });
              if (item.value === state.portPopId) {
                o.selected = true;
                hasSel = true;
              }
              popSelect.appendChild(o);
            }
            popSelect.value = hasSel ? state.portPopId : '';
          }
          populatePopSelect(state.portPopSearch);
          popSearchInput.addEventListener('input', (e) => {
            state.portPopSearch = e.target.value;
            populatePopSelect(state.portPopSearch);
          });
          popSelect.addEventListener('change', (e) => loadPortConboxesForModal(e.target.value));

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('label', { className: 'ri-confirm-label', for: 'ri-port-pop-search', text: 'POP' }),
                popCountSpan,
              ]),
              popSearchInput,
            ]),
            el('div', { className: 'ri-confirm-input-wrap' }, [popSelect])
          );

          const conboxCountSpan = el('span', { className: 'ri-text-btn' });
          const conboxSearchInput = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-port-conbox-search',
            placeholder: 'Lọc nhanh Hộp đấu nối / Tập điểm…',
            autocomplete: 'off',
            spellcheck: 'false',
            value: state.portConboxSearch,
          });
          conboxSearchInput.value = state.portConboxSearch;
          const conboxSelect = el('select', { className: 'ri-select', id: 'ri-port-conbox' });

          function populateConboxSelect(qText) {
            const q = String(qText || '').trim().toLowerCase();
            const filtered = q
              ? state.portConboxes.filter((c) => c.label.toLowerCase().includes(q))
              : state.portConboxes;
            conboxCountSpan.textContent = q
              ? `${filtered.length}/${state.portConboxes.length} Hộp`
              : `${state.portConboxes.length} Hộp`;
            conboxSelect.textContent = '';
            conboxSelect.appendChild(
              el('option', {
                value: '',
                text: !state.portPopId
                  ? '-- Chọn POP trước --'
                  : state.portCascadeLoading
                  ? 'Đang tải Hộp đấu nối…'
                  : filtered.length > 0
                  ? `-- Chọn Hộp đấu nối (${filtered.length}) --`
                  : '-- Không có Hộp đấu nối khớp --',
              })
            );
            let hasSel = false;
            for (const item of filtered) {
              const o = el('option', { value: item.value, text: item.label });
              if (item.value === state.portConboxId) {
                o.selected = true;
                hasSel = true;
              }
              conboxSelect.appendChild(o);
            }
            conboxSelect.value = hasSel ? state.portConboxId : '';
          }
          populateConboxSelect(state.portConboxSearch);
          conboxSearchInput.addEventListener('input', (e) => {
            state.portConboxSearch = e.target.value;
            populateConboxSelect(state.portConboxSearch);
          });
          conboxSelect.addEventListener('change', (e) => loadPortSlotsForModal(e.target.value));

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('div', { className: 'ri-inline-head' }, [
                el('label', {
                  className: 'ri-confirm-label',
                  for: 'ri-port-conbox-search',
                  text: 'Hộp đấu nối (Tập điểm)',
                }),
                conboxCountSpan,
              ]),
              conboxSearchInput,
            ]),
            el('div', { className: 'ri-confirm-input-wrap' }, [conboxSelect])
          );

          const slotTools = [];
          if (state.portConboxId) {
            slotTools.push(
              el('button', {
                type: 'button',
                className: 'ri-text-btn',
                text: state.portHistoryOpen ? 'Ẩn lịch sử Port' : 'Xem lịch sử Port',
                onClick: () => {
                  if (state.portHistoryOpen) {
                    state.portHistoryOpen = false;
                    renderConfirm();
                  } else {
                    loadPortHistoryForModal();
                  }
                },
              })
            );
          }

          if (state.portSlotsLoading) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status is-loading' }, [
                el('span', { className: 'ri-spinner' }),
                el('span', { text: 'Đang tải các Port trong Hộp đấu nối…' }),
              ])
            );
          } else if (state.portConboxId) {
            if (state.portSlots.length === 0) {
              sheetParts.push(
                el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
                  el('div', { text: 'Hộp đấu nối này chưa có Port khả dụng.' }),
                ])
              );
            } else {
              const slotGrid = el(
                'div',
                { className: 'ri-port-grid' },
                state.portSlots.map((slot) => {
                  const selected = state.portSelectedPortId === slot.portID;
                  const btn = el('button', {
                    type: 'button',
                    className: `ri-port-chip${selected ? ' is-selected' : ''}${
                      slot.disabled ? ' is-busy' : ''
                    }`,
                    disabled: Boolean(slot.disabled),
                    'aria-pressed': selected ? 'true' : 'false',
                    text: slot.disabled ? `${slot.port} (Bận)` : slot.port,
                    onClick: () => {
                      if (slot.disabled) return;
                      state.portSelectedPortId = slot.portID;
                      state.portSelectedPortLabel = slot.port;
                      renderConfirm();
                    },
                  });
                  return btn;
                })
              );

              sheetParts.push(
                el('div', { className: 'ri-confirm-input-wrap' }, [
                  el('div', { className: 'ri-inline-head' }, [
                    el('span', {
                      className: 'ri-confirm-label',
                      text: state.portSelectedPortLabel
                        ? `Port đã chọn: ${state.portSelectedPortLabel}`
                        : 'Chọn 1 Port còn trống',
                    }),
                    el('div', { className: 'ri-embed-toolbar-btns' }, slotTools),
                  ]),
                  slotGrid,
                ])
              );
            }
          }

          if (state.portHistoryOpen) {
            if (state.portHistoryLoading) {
              sheetParts.push(
                el('div', { className: 'ri-sheet-status is-loading' }, [
                  el('span', { className: 'ri-spinner' }),
                  el('span', { text: 'Đang tải Lịch sử Port tập điểm…' }),
                ])
              );
            } else if (state.portHistoryError) {
              sheetParts.push(
                el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
                  el('div', { text: state.portHistoryError }),
                ])
              );
            } else if (state.portHistoryRows.length === 0) {
              sheetParts.push(
                el('div', { className: 'ri-sheet-status' }, [
                  el('div', { text: 'Chưa có lịch sử thao tác Port cho hộp/port này.' }),
                ])
              );
            } else {
              sheetParts.push(
                el(
                  'div',
                  { className: 'ri-history-list' },
                  state.portHistoryRows.map((row) =>
                    el('div', { className: 'ri-history-card' }, [
                      el('div', {
                        className: 'ri-history-macs',
                        text: [row.port, row.action].filter(Boolean).join(' • ') || 'Lịch sử Port',
                      }),
                      row.contractName || row.createBy || row.actionDate
                        ? el('div', {
                            className: 'ri-history-meta',
                            text: [row.contractName, row.createBy, row.actionDate]
                              .filter(Boolean)
                              .join(' • '),
                          })
                        : null,
                      row.data ? el('div', { className: 'ri-history-meta', text: row.data }) : null,
                    ])
                  )
                )
              );
            }
          }

          const cardInput = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: 'ri-port-card',
            placeholder: 'Số thẻ (mặc định 1)',
            autocomplete: 'off',
            value: state.portCardNumber,
          });
          cardInput.value = state.portCardNumber;
          cardInput.addEventListener('input', (e) => {
            state.portCardNumber = e.target.value;
          });

          const descEl = el('textarea', {
            className: 'ri-textarea',
            id: 'ri-port-desc',
            placeholder: 'Ghi chú (nếu có)…',
          });
          descEl.value = state.portDescription || '';
          descEl.addEventListener('input', (e) => {
            state.portDescription = e.target.value;
          });

          sheetParts.push(
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', { className: 'ri-confirm-label', for: 'ri-port-card', text: 'Số thẻ' }),
              cardInput,
            ]),
            el('div', { className: 'ri-confirm-input-wrap' }, [
              el('label', { className: 'ri-confirm-label', for: 'ri-port-desc', text: 'Ghi chú' }),
              descEl,
            ])
          );

          const loadedAssignContract = normalizeContractId((d && d.contractName) || '');
          const activeAssignContract = normalizeContractId(contractId || state.contractInput);
          const assignContractOk = Boolean(
            loadedAssignContract && loadedAssignContract === activeAssignContract
          );
          if (!assignContractOk) {
            sheetParts.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
                el('div', {
                  text: `Ngữ cảnh Port (${loadedAssignContract || 'không rõ'}) không khớp hợp đồng ${activeAssignContract}. Đã khóa nút Xác nhận.`,
                }),
              ])
            );
          }

          confirmBtn.disabled =
            !assignContractOk ||
            !state.portSelectedPortId ||
            !state.portConboxId ||
            !state.portLocationId ||
            !state.portBranchId;

          confirmBtn.addEventListener('click', () => {
            const conboxObj = state.portConboxes.find((c) => c.value === state.portConboxId) || {};
            runConfirmedAction(act, {
              expectedContract: activeAssignContract,
              contextStatus: state.portModalError ? 'error' : 'ok',
              recordMode: state.portRecordMode,
              detail: state.portDetail,
              typeContract: state.portTypeContract,
              cardNumber: state.portCardNumber,
              description: state.portDescription,
              location: state.portLocationId,
              branch: state.portBranchId,
              deviceName: conboxObj.label || '',
              portID: state.portSelectedPortId,
              port: state.portSelectedPortLabel,
              statusPort: d.reassignStatusPortValue || '3',
            });
          });
        }
      }
    } else if (isRadiusEdit) {
      confirmBtn.textContent = 'Xác nhận lưu Radius';

      if (state.radiusLoading) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status is-loading' }, [
            el('span', { className: 'ri-spinner' }),
            el('span', { text: `Đang tải thông số Radius cho ${contractId}…` }),
          ])
        );
        confirmBtn.disabled = true;
      } else if (state.radiusError) {
        const errActions = [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Thử tải lại',
            onClick: () => loadRadiusModal(contractId, act.id),
          }),
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Đăng nhập Radius (IAM)',
            onClick: () => {
              openPortalCleanLogin('radius', {
                fallbackUrl: state.radiusLoginUrl || RADIUS_ENDPOINTS.PORTAL_URL,
                title: 'Đăng nhập Radius (IAM)',
                clearIamIdentity: false,
              });
            },
          }),
        ];
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'error' }, [
            el('div', { text: state.radiusError }),
            el('div', { className: 'ri-result-actions' }, errActions),
          ])
        );
        confirmBtn.disabled = true;
      } else if (!state.radiusRecord) {
        sheetParts.push(
          el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
            el('div', { text: `Chưa có dữ liệu kết nối Radius cho ${contractId}.` }),
            el('div', { className: 'ri-result-actions' }, [
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Tải lại',
                onClick: () => loadRadiusModal(contractId, act.id),
              }),
            ]),
          ])
        );
        confirmBtn.disabled = true;
      } else {
        const rec = state.radiusRecord;
        const ipv6OnlyLocked = Number(rec.ipV6Only) === 1;
        const metaLines = [
          `ObjID: ${rec.objID || '—'}`,
          `Tên truy nhập: ${rec.name || '—'}`,
          `Tình trạng HĐ: ${getRadiusContractStatusLabel(rec.status)}`,
          rec.ipAddress || rec.callerID
            ? `IP / MAC: ${[rec.ipAddress, rec.callerID].filter(Boolean).join(' / ')}`
            : '',
          rec.poolListName ? `Spam Pool: ${rec.poolListName}` : '',
          rec.locationName || rec.localTypeName
            ? `Vùng / Gói: ${[rec.locationName, rec.localTypeName].filter(Boolean).join(' • ')}`
            : '',
          `Hỗ trợ IPv6: ${rec.isIpv6Support ? 'Có' : 'Không'} • IPv6 Only: ${getRadiusIpv6OnlyLabel(
            rec.ipV6Only
          )}`,
        ].filter(Boolean);

        sheetParts.push(
          el('div', { className: 'ri-modem-info' }, [
            el('div', { className: 'ri-inline-head' }, [
              el('span', { className: 'ri-confirm-label', text: 'Thông số Radius hiện tại' }),
              el('button', {
                type: 'button',
                className: 'ri-text-btn',
                text: 'Tải lại',
                onClick: () => loadRadiusModal(contractId, act.id, null),
              }),
            ]),
            el('div', { className: 'ri-radius-badges' }, [
              el('span', {
                className: 'ri-recall-badge',
                'data-tone': String(rec.statusNAT) === '5' ? 'warn' : 'ok',
                text: `NAT: ${getRadiusNatLabel(rec.statusNAT)} (${rec.statusNAT})`,
              }),
              el('span', {
                className: 'ri-recall-badge',
                'data-tone':
                  Number(rec.statusIPv6) === RADIUS_IPV6_STATUS.DEACTIVATE ? 'danger' : 'ok',
                text: `IPv6: ${getRadiusIpv6Label(rec.statusIPv6)}`,
              }),
            ]),
            ...metaLines.map((line) => el('div', { className: 'ri-box-sub', text: line })),
          ])
        );

        if (state.radiusPresetApplied) {
          sheetParts.push(
            el('div', {
              className: 'ri-sheet-status',
              'data-tone': ipv6OnlyLocked && act.id === 'remove_ipv6' ? 'warn' : 'info',
            }, [el('div', { text: state.radiusPresetApplied })])
          );
        }

        function buildRadiusFieldSection({
          title,
          selectId,
          noteId,
          noteLabel,
          notePlaceholder,
          options,
          selectedValue,
          noteValue,
          presets,
          warnMessage = '',
          onSelectChange,
          onNoteChange,
        }) {
          const diffBadge = el('span', { className: 'ri-radius-diff' });
          const selectEl = el(
            'select',
            { className: 'ri-select', id: selectId },
            options.map((opt) => {
              const o = el('option', {
                value: String(opt.value),
                text: opt.optionText || opt.label,
              });
              if (opt.disabled) o.disabled = true;
              if (String(opt.value) === String(selectedValue)) o.selected = true;
              return o;
            })
          );
          selectEl.value = String(selectedValue);
          selectEl.addEventListener('change', (e) => {
            onSelectChange(e.target.value);
            syncRadiusValidationUi();
          });

          const noteInput = el('input', {
            type: 'text',
            className: 'ri-confirm-input',
            id: noteId,
            placeholder: notePlaceholder,
            autocomplete: 'off',
            value: noteValue || '',
          });
          noteInput.value = noteValue || '';

          const stripBtn = el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Bỏ dấu',
            title: 'Chuyển ghi chú sang tiếng Việt không dấu',
            onClick: () => {
              const clean = stripVietnameseDiacritics(noteInput.value);
              noteInput.value = clean;
              onNoteChange(clean);
              syncRadiusValidationUi();
            },
          });

          const errEl = el('div', { className: 'ri-radius-err' });

          const chipEls = presets.map((preset) => {
            const btn = el('button', {
              type: 'button',
              className: 'ri-radius-chip',
              text: preset,
              onClick: () => {
                noteInput.value = preset;
                onNoteChange(preset);
                syncRadiusValidationUi();
              },
            });
            return { preset, btn };
          });

          noteInput.addEventListener('input', (e) => {
            onNoteChange(e.target.value);
            syncRadiusValidationUi();
          });

          const cardChildren = [
            el('div', { className: 'ri-radius-card-head' }, [
              el('label', { className: 'ri-confirm-label', for: selectId, text: title }),
              diffBadge,
            ]),
            selectEl,
          ];
          if (warnMessage) {
            cardChildren.push(
              el('div', { className: 'ri-sheet-status', 'data-tone': 'warn' }, [
                el('div', { text: warnMessage }),
              ])
            );
          }
          cardChildren.push(
            el('label', { className: 'ri-confirm-label', for: noteId, text: noteLabel }),
            el('div', { className: 'ri-radius-note-row' }, [noteInput, stripBtn]),
            el(
              'div',
              { className: 'ri-radius-presets' },
              chipEls.map((c) => c.btn)
            ),
            errEl
          );

          return {
            card: el('div', { className: 'ri-radius-card' }, cardChildren),
            diffBadge,
            selectEl,
            noteInput,
            stripBtn,
            errEl,
            chipEls,
          };
        }

        const summaryTextEl = el('div', { text: '' });
        const summaryBox = el(
          'div',
          { className: 'ri-sheet-status', 'data-tone': 'info', 'aria-live': 'polite' },
          [summaryTextEl]
        );

        const natUi = buildRadiusFieldSection({
          title: 'Tình trạng NAT (IPNAT)',
          selectId: 'ri-radius-nat-select',
          noteId: 'ri-radius-nat-note',
          noteLabel: 'Ghi chú NAT (bắt buộc không dấu)',
          notePlaceholder: 'VD: KH yeu cau bo IPNAT',
          options: RADIUS_NAT_OPTIONS.map((o) => ({
            value: o.value,
            optionText: `${o.label} (${o.value})`,
          })),
          selectedValue: state.radiusNatStatus,
          noteValue: state.radiusNatNote,
          presets: RADIUS_NAT_NOTE_PRESETS,
          onSelectChange: (val) => {
            state.radiusNatStatus = String(val || '1');
          },
          onNoteChange: (val) => {
            state.radiusNatNote = val;
          },
        });

        const ipv6Ui = buildRadiusFieldSection({
          title: 'IPv6 Status',
          selectId: 'ri-radius-ipv6-select',
          noteId: 'ri-radius-ipv6-note',
          noteLabel: 'Ghi chú IPv6 (bắt buộc không dấu)',
          notePlaceholder: 'VD: Bo IPv6 cho KH',
          options: RADIUS_IPV6_OPTIONS.map((o) => ({
            value: o.value,
            optionText:
              ipv6OnlyLocked && Number(o.value) === RADIUS_IPV6_STATUS.DEACTIVATE
                ? `${o.label} (khóa do IPv6 Only)`
                : o.label,
            disabled: ipv6OnlyLocked && Number(o.value) === RADIUS_IPV6_STATUS.DEACTIVATE,
          })),
          selectedValue: state.radiusIpv6Status,
          noteValue: state.radiusIpv6Note,
          presets: RADIUS_IPV6_NOTE_PRESETS,
          warnMessage: ipv6OnlyLocked
            ? 'Thuê bao đang bật IPv6 Only — không thể chuyển IPv6 Status về Deactivate.'
            : '',
          onSelectChange: (val) => {
            state.radiusIpv6Status = Number(val);
          },
          onNoteChange: (val) => {
            state.radiusIpv6Note = val;
          },
        });

        const killYesBtn = el('button', {
          type: 'button',
          className: `ri-mode-btn${state.radiusKillSession ? ' is-active' : ''}`,
          'aria-pressed': state.radiusKillSession ? 'true' : 'false',
          text: 'Có — Ngắt phiên',
        });
        const killNoBtn = el('button', {
          type: 'button',
          className: `ri-mode-btn${!state.radiusKillSession ? ' is-active' : ''}`,
          'aria-pressed': !state.radiusKillSession ? 'true' : 'false',
          text: 'Không — Giữ phiên',
        });

        function updateKillButtons() {
          killYesBtn.classList.toggle('is-active', Boolean(state.radiusKillSession));
          killYesBtn.setAttribute('aria-pressed', state.radiusKillSession ? 'true' : 'false');
          killNoBtn.classList.toggle('is-active', !state.radiusKillSession);
          killNoBtn.setAttribute('aria-pressed', !state.radiusKillSession ? 'true' : 'false');
        }

        killYesBtn.addEventListener('click', () => {
          state.radiusKillSession = true;
          updateKillButtons();
          syncRadiusValidationUi();
        });
        killNoBtn.addEventListener('click', () => {
          state.radiusKillSession = false;
          updateKillButtons();
          syncRadiusValidationUi();
        });

        const killCard = el('div', { className: 'ri-radius-card' }, [
          el('div', { className: 'ri-radius-card-head' }, [
            el('span', { className: 'ri-confirm-label', text: 'Kill Session (Ngắt phiên kết nối)' }),
          ]),
          el('div', { className: 'ri-mode-row', role: 'group' }, [killYesBtn, killNoBtn]),
        ]);

        function syncRadiusValidationUi() {
          const draft = {
            natStatus: state.radiusNatStatus,
            natDescription: state.radiusNatNote,
            ipv6Status: state.radiusIpv6Status,
            ipv6Description: state.radiusIpv6Note,
            isKillSession: state.radiusKillSession,
          };

          const natChanged = String(draft.natStatus) !== String(rec.statusNAT);
          natUi.diffBadge.textContent = natChanged
            ? `Đổi -> ${getRadiusNatLabel(draft.natStatus)}`
            : 'Giữ nguyên';
          natUi.diffBadge.classList.toggle('is-changed', natChanged);
          natUi.stripBtn.style.display = /[^\u0000-\u007F]/.test(state.radiusNatNote || '')
            ? ''
            : 'none';
          const natNoteCheck = natChanged ? validateRadiusNote(state.radiusNatNote, 'NAT') : null;
          natUi.errEl.textContent = natNoteCheck && !natNoteCheck.valid ? natNoteCheck.error : '';
          natUi.errEl.style.display = natUi.errEl.textContent ? '' : 'none';
          for (const item of natUi.chipEls) {
            item.btn.classList.toggle(
              'is-active',
              String(state.radiusNatNote || '').trim() === item.preset
            );
          }

          const ipv6StatusChanged = Number(draft.ipv6Status) !== Number(rec.statusIPv6);
          const ipv6NoteTrim = String(state.radiusIpv6Note || '').trim();
          const ipv6Changed =
            ipv6StatusChanged ||
            (ipv6NoteTrim.length > 0 && ipv6NoteTrim !== String(rec.descriptionIPv6 || '').trim());
          ipv6Ui.diffBadge.textContent = ipv6StatusChanged
            ? `Đổi -> ${getRadiusIpv6Label(draft.ipv6Status)}`
            : ipv6Changed
            ? 'Sửa ghi chú'
            : 'Giữ nguyên';
          ipv6Ui.diffBadge.classList.toggle('is-changed', ipv6Changed);
          ipv6Ui.stripBtn.style.display = /[^\u0000-\u007F]/.test(state.radiusIpv6Note || '')
            ? ''
            : 'none';
          let ipv6Err = '';
          if (ipv6OnlyLocked && Number(draft.ipv6Status) === RADIUS_IPV6_STATUS.DEACTIVATE) {
            ipv6Err = 'Thuê bao đang bật IPv6 Only — không thể chọn Deactivate IPv6.';
          } else if (ipv6Changed) {
            const v6NoteCheck = validateRadiusNote(state.radiusIpv6Note, 'IPv6');
            if (!v6NoteCheck.valid) ipv6Err = v6NoteCheck.error;
          }
          ipv6Ui.errEl.textContent = ipv6Err;
          ipv6Ui.errEl.style.display = ipv6Err ? '' : 'none';
          for (const item of ipv6Ui.chipEls) {
            item.btn.classList.toggle(
              'is-active',
              String(state.radiusIpv6Note || '').trim() === item.preset
            );
          }

          const loadedRadiusContract = normalizeContractId((rec && rec.contract) || '');
          const activeRadiusContract = normalizeContractId(contractId || state.contractInput);
          const radiusContractOk = Boolean(
            loadedRadiusContract && loadedRadiusContract === activeRadiusContract
          );

          const check = buildRadiusChangePayload(rec, draft);
          if (!radiusContractOk) {
            summaryBox.setAttribute('data-tone', 'error');
            summaryTextEl.textContent = `Bản ghi Radius (${loadedRadiusContract || 'không rõ'}) không khớp hợp đồng ${activeRadiusContract}. Đã khóa nút Lưu.`;
          } else if (check.ok) {
            const parts = [];
            if (check.changes.nat) {
              parts.push(
                `NAT: ${getRadiusNatLabel(rec.statusNAT)} -> ${getRadiusNatLabel(
                  check.payload.changeNAT.natStatus
                )}`
              );
            }
            if (check.changes.ipv6) {
              parts.push(
                `IPv6: ${getRadiusIpv6Label(rec.statusIPv6)} -> ${getRadiusIpv6Label(
                  check.payload.changeIpv6.ipv6Status
                )}`
              );
            }
            parts.push(
              `Kill Session: ${check.payload.isKillSession ? 'Có (ngắt phiên)' : 'Không'}`
            );
            summaryBox.setAttribute('data-tone', 'info');
            summaryTextEl.textContent = `Sẵn sàng lưu: ${parts.join(' • ')}`;
          } else {
            summaryBox.setAttribute('data-tone', 'warn');
            summaryTextEl.textContent = check.error;
          }
          confirmBtn.disabled = !check.ok || !radiusContractOk;
        }

        sheetParts.push(natUi.card, ipv6Ui.card, killCard, summaryBox);
        syncRadiusValidationUi();

        confirmBtn.addEventListener('click', () =>
          runConfirmedAction(act, {
            expectedContract: normalizeContractId(contractId || state.contractInput),
            record: state.radiusRecord,
            natStatus: state.radiusNatStatus,
            natDescription: state.radiusNatNote,
            ipv6Status: state.radiusIpv6Status,
            ipv6Description: state.radiusIpv6Note,
            isKillSession: state.radiusKillSession,
          })
        );
      }
    } else {
      confirmBtn.addEventListener('click', () =>
        runConfirmedAction(act, { newMac: state.confirmNewMac })
      );
    }

    let finalSheetChildren = sheetParts;
    if (isInsideDeploy || isInsideMaint) {
      const renderedGen = Number(state.confirmGeneration) || 0;
      const renderedModalId = act.id;
      const ticketFieldset = el(
        'fieldset',
        {
          className: 'ri-ticket-fieldset',
          disabled: isAnyTicketWriteBusy(),
          style: 'border:0;padding:0;margin:0;min-width:0;',
        },
        sheetParts.slice(ticketBodyStartIdx)
      );
      for (const evtName of ['click', 'change', 'input', 'submit']) {
        ticketFieldset.addEventListener(
          evtName,
          (ev) => {
            const isDetachedOrStale =
              !state.confirmAction ||
              state.confirmAction.id !== renderedModalId ||
              (Number(state.confirmGeneration) || 0) !== renderedGen;
            if (isAnyTicketWriteBusy() || isDetachedOrStale) {
              if (typeof ev.preventDefault === 'function') ev.preventDefault();
              if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
              if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
            }
          },
          true
        );
      }
      finalSheetChildren = [...sheetParts.slice(0, ticketBodyStartIdx), ticketFieldset];
    }

    const sheetButtons = [cancelBtn];
    if (showConfirmBtn) {
      sheetButtons.push(confirmBtn);
    }
    finalSheetChildren.push(
      el('div', { className: `ri-sheet-buttons${showConfirmBtn ? '' : ' is-static'}` }, sheetButtons)
    );

    return el('div', {
      className: 'ri-sheet-backdrop',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'ri-sheet-title',
    }, [
      el('div', { className: 'ri-sheet' }, finalSheetChildren),
    ]);
  }

  function renderScannerSheet() {
    if (!state.scannerOpen) return null;

    const formCount = state.domSnapshot ? state.domSnapshot.forms.length : 0;
    const controlCount = state.domSnapshot ? state.domSnapshot.actionControls.length : 0;
    const reqCount = state.recordedEntries.length;
    const hasData = Boolean(state.domSnapshot) || reqCount > 0 || Boolean(state.deepScan);

    const scannerActionBtns = [
      el('button', {
        type: 'button',
        className: 'ri-secondary-btn',
        text: '1. Chụp nhanh giao diện trang hiện tại',
        onClick: handleTakeDomSnapshot,
      }),
      el('button', {
        type: 'button',
        className: 'ri-primary-btn',
        disabled: state.isDeepScanning,
        text: state.isDeepScanning
          ? 'Đang quét sâu trang hiện tại…'
          : '1b. Quét sâu trang đang mở (mã JS + mục chọn)',
        onClick: handleCurrentPageDeepScan,
      }),
      el('button', {
        type: 'button',
        className: state.isRecording ? 'ri-danger-btn' : 'ri-primary-btn',
        text: state.isRecording
          ? `Dừng ghi thao tác (${reqCount})`
          : '2. Bật ghi thao tác mạng',
        onClick: handleToggleRecording,
      }),
    ];
    if (state.activePortalId === 'inside') {
      scannerActionBtns.push(
        el('button', {
          type: 'button',
          className: 'ri-secondary-btn',
          disabled: state.isDeepScanning,
          text: state.isDeepScanning
            ? 'Đang quét 7 trang phụ…'
            : '3. Quét nhanh API 5 mục phụ + Reset MAC / Kill Session',
          onClick: handleDeepScan,
        }),
        el('button', {
          type: 'button',
          className: 'ri-primary-btn',
          disabled: state.isDeepScanning,
          text: state.isDeepScanning
            ? 'Đang đọc mã Kill Session & Radius…'
            : '4. Quét mã Kill Session (IP) & Thông số kết nối (OLT tự động)',
          onClick: handleOpsSignatureScan,
        })
      );
    } else if (state.activePortalId === 'port') {
      scannerActionBtns.push(
        el('button', {
          type: 'button',
          className: 'ri-primary-btn',
          disabled: state.isDeepScanning,
          text: state.isDeepScanning
            ? 'Đang quét chi tiết mã FTTH NEW…'
            : '3. Quét chi tiết mã FTTH NEW (Tìm kiếm / Cấp port / Thu hồi port)',
          onClick: handlePortDeepScan,
        })
      );
    }

    const scannerSubText =
      state.activePortalId === 'port'
        ? 'Bấm nút 3 bên dưới ngay trên tab port.fpt.net đang mở (hoặc tab Inside khi đã đăng nhập Port) — không cần F5 — để lấy đủ mã lệnh Tìm kiếm, Cấp port, Thu hồi port và Lịch sử port.'
        : 'Dùng công cụ này khi bạn đang mở trang gốc (ví dụ inside.fpt.net) để lấy đúng các nút và lệnh bên dưới về ghép chạy thật.';

    return el('div', { className: 'ri-sheet-backdrop', role: 'dialog', 'aria-modal': 'true' }, [
      el('div', { className: 'ri-sheet' }, [
        el('div', { className: 'ri-log-head' }, [
          el('h2', { className: 'ri-sheet-title', text: 'Quét cấu trúc trang' }),
          el('button', {
            type: 'button',
            className: 'ri-icon-btn',
            text: 'Đóng',
            onClick: () => {
              state.scannerOpen = false;
              renderScanner();
            },
          }),
        ]),
        el('p', {
          className: 'ri-sheet-sub',
          text: scannerSubText,
        }),
        el('div', { className: 'ri-privacy-note' }, [
          el('div', {
            text: 'Bảo vệ thông tin: Công cụ tự động bỏ qua mật khẩu, cookie, mã OTP và thông tin cá nhân khách hàng ([REDACTED]) trước khi tạo báo cáo.',
          }),
        ]),
        el('div', { className: 'ri-result-actions' }, scannerActionBtns),
        el('div', { className: 'ri-scan-stats' }, [
          el('div', {}, [el('strong', { text: String(formCount) }), el('span', { text: 'Form quét được' })]),
          el('div', {}, [el('strong', { text: String(controlCount) }), el('span', { text: 'Nút bấm' })]),
          el('div', {}, [el('strong', { text: String(reqCount) }), el('span', { text: 'Thao tác mạng' })]),
        ]),
        state.copyNotice
          ? el('p', { className: 'ri-result-hint', text: state.copyNotice })
          : null,
        hasData
          ? el('div', { className: 'ri-sheet-buttons' }, [
              el('button', {
                type: 'button',
                className: 'ri-primary-btn',
                text: 'Sao chép báo cáo gửi AI',
                onClick: handleCopyScanReport,
              }),
              el('button', {
                type: 'button',
                className: 'ri-secondary-btn',
                text: 'Tải file JSON',
                onClick: handleDownloadScanReport,
              }),
            ])
          : null,
      ]),
    ]);
  }

  function triggerNativeAppUpdate() {
    const win = pageWindow || (typeof window !== 'undefined' ? window : null);
    const nativeBridge = win ? win.RemoteInsideNative : null;
    if (!nativeBridge) return;
    if (
      !isIosAppEnv() &&
      typeof nativeBridge.checkForAppUpdate === 'function'
    ) {
      nativeBridge.checkForAppUpdate();
      return;
    }
    if (typeof nativeBridge.openExternalBrowser === 'function') {
      nativeBridge.openExternalBrowser(
        'https://github.com/lenamtest4-dot/remote-inside/releases'
      );
    }
  }

  function renderAndroidAppMenuSheet() {
    const versionStr =
      typeof __REMOTE_INSIDE_VERSION__ !== 'undefined' ? __REMOTE_INSIDE_VERSION__ : '0.10.0';
    const closeMenu = () => {
      state.appMenuOpen = false;
      renderScanner();
    };
    const openLogin = (url, title) => {
      state.appMenuOpen = false;
      renderScanner();
      openExternalOrPortalUrl(url, { mode: 'login', title, pageWindow });
    };

    return el('div', { className: 'ri-sheet-backdrop', role: 'dialog', 'aria-modal': 'true' }, [
      el('div', { className: 'ri-sheet' }, [
        el('div', { className: 'ri-log-head' }, [
          el('h2', { className: 'ri-sheet-title', text: 'Tiện ích Remote Inside App' }),
          el('button', {
            type: 'button',
            className: 'ri-icon-btn',
            text: 'Đóng',
            onClick: closeMenu,
          }),
        ]),
        el('p', {
          className: 'ri-sheet-sub',
          text: `Phiên bản v${versionStr} — Chỉ cần đăng nhập IAM (Azure AD) 1 lần trên điện thoại.`,
        }),
        el('div', { className: 'ri-privacy-note' }, [
          el('div', {
            text: 'Ứng dụng không lưu mật khẩu hay token. Chỉ cần đăng nhập IAM (Azure AD) 1 lần — ứng dụng tự đồng bộ phiên cho Inside, FOX-ERP/Partner, Port, Vật tư và Radius.',
          }),
        ]),
        el('div', { className: 'ri-result-actions' }, [
          el('button', {
            type: 'button',
            className: 'ri-primary-btn',
            text: 'Đăng nhập IAM (1 lần cho tất cả)',
            onClick: () =>
              openLogin(getUnifiedIamLoginUrl(), 'Đăng nhập IAM (Azure AD)'),
          }),
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            disabled: state.iamSyncing,
            text: state.iamSyncing ? 'Đang đồng bộ…' : 'Đồng bộ lại phiên tất cả cổng IAM',
            onClick: () => {
              state.appMenuOpen = false;
              renderScanner();
              runUnifiedIamSync({ force: true, announceResult: true });
            },
          }),
          el('button', {
            type: 'button',
            className: 'ri-primary-btn',
            text: 'Đăng nhập Vật tư (NextGen)',
            onClick: () =>
              openPortalCleanLogin('recall', {
                fallbackUrl: EQUIPMENT_ENDPOINTS.base,
                title: 'Đăng nhập Vật tư (NextGen)',
                clearIamIdentity: false,
              }),
          }),
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: isIosAppEnv() ? 'Kiểm tra / Tải bản mới (.ipa)' : 'Kiểm tra / Tải bản mới (.apk)',
            onClick: () => triggerNativeAppUpdate(),
          }),
          el('button', {
            type: 'button',
            className: 'ri-ghost-danger-btn',
            text: 'Đăng xuất & Đổi tài khoản FPT',
            onClick: () => handleAndroidLogout({ openLoginAfter: false }),
          }),
        ]),
        el('details', { className: 'ri-confirm-input-wrap' }, [
          el('summary', {
            className: 'ri-summary-toggle',
            text: 'Mở trang cổng riêng lẻ (khi cần)',
          }),
          el('label', { className: 'ri-menu-switch-toggle' }, [
            el('input', {
              type: 'checkbox',
              checked: Boolean(state.menuSwitchAccountMode),
              onChange: (ev) => {
                state.menuSwitchAccountMode = Boolean(ev && ev.target && ev.target.checked);
              },
            }),
            el('span', {
              text: 'Đổi tài khoản IAM riêng cho cổng bấm (giữ phiên cổng khác)',
            }),
          ]),
          el('div', { className: 'ri-result-actions' }, [
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Inside',
              onClick: () =>
                openPortalCleanLogin('inside', {
                  fallbackUrl: PORTALS.inside.url,
                  title: state.menuSwitchAccountMode
                    ? 'Đổi tài khoản IAM — Inside'
                    : 'Đăng nhập Inside',
                  clearIamIdentity: state.menuSwitchAccountMode,
                }),
            }),
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Port',
              onClick: () =>
                openPortalCleanLogin('port', {
                  fallbackUrl: PORTALS.port.loginUrl || PORTALS.port.url,
                  title: state.menuSwitchAccountMode
                    ? 'Đổi tài khoản IAM — Port'
                    : 'Đăng nhập Port (ẩn danh)',
                  clearIamIdentity: state.menuSwitchAccountMode,
                }),
            }),
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Vật tư',
              onClick: () =>
                openPortalCleanLogin('recall', {
                  fallbackUrl: PORTALS.recall.url,
                  title: state.menuSwitchAccountMode
                    ? 'Đổi tài khoản IAM — Vật tư'
                    : 'Mở cổng Vật tư',
                  clearIamIdentity: state.menuSwitchAccountMode,
                }),
            }),
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'FOX-ERP / Partner',
              onClick: () =>
                openPortalCleanLogin('inside', {
                  fallbackUrl: DEPLOYMENT_ENDPOINTS.partnerMonitor,
                  title: state.menuSwitchAccountMode
                    ? 'Đổi tài khoản IAM — FOX-ERP / Partner'
                    : 'Đăng nhập FOX-ERP / Partner',
                  clearIamIdentity: state.menuSwitchAccountMode,
                }),
            }),
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              disabled: true,
              'aria-disabled': 'true',
              text: '🔒 Camera (Chưa có dữ liệu)',
            }),
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Radius',
              onClick: () =>
                openPortalCleanLogin('radius', {
                  fallbackUrl: PORTALS.radius.url,
                  title: state.menuSwitchAccountMode
                    ? 'Đổi tài khoản IAM — Radius'
                    : 'Mở cổng Radius',
                  clearIamIdentity: state.menuSwitchAccountMode,
                }),
            }),
          ]),
        ]),
        el('div', { className: 'ri-sheet-buttons is-static' }, [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Đóng',
            onClick: closeMenu,
          }),
        ]),
      ]),
    ]);
  }

  function renderIosSafariMenuSheet() {
    const versionStr =
      typeof __REMOTE_INSIDE_VERSION__ !== 'undefined' ? __REMOTE_INSIDE_VERSION__ : '0.17.4';
    const closeMenu = () => {
      state.appMenuOpen = false;
      renderScanner();
    };
    const jumpToPortalTab = (url, portalId = '') => {
      const cleanContract = normalizeContractId(state.contractInput);
      if (cleanContract) {
        setState(STORAGE_KEYS.LAST_CONTRACT, cleanContract);
      }
      if (portalId && PORTALS[portalId] && !isPortalLocked(portalId)) {
        setState(STORAGE_KEYS.ACTIVE_PORTAL, portalId);
      }
      state.appMenuOpen = false;
      renderScanner();
      if (pageWindow && pageWindow.location) {
        pageWindow.location.href = url;
      } else {
        openExternalOrPortalUrl(url, { mode: 'portal', title: 'Remote Inside', pageWindow });
      }
    };

    return el('div', { className: 'ri-sheet-backdrop', role: 'dialog', 'aria-modal': 'true' }, [
      el('div', { className: 'ri-sheet' }, [
        el('div', { className: 'ri-log-head' }, [
          el('h2', { className: 'ri-sheet-title', text: 'Tiện ích Safari iPhone' }),
          el('button', {
            type: 'button',
            className: 'ri-icon-btn',
            text: 'Đóng',
            onClick: closeMenu,
          }),
        ]),
        el('p', {
          className: 'ri-sheet-sub',
          text: `Phiên bản v${versionStr} — Chạy trực tiếp trên Safari iPhone (không hết hạn 7 ngày).`,
        }),
        el('div', { className: 'ri-privacy-note' }, [
          el('div', {
            text: 'Trên Safari iPhone, bấm các nút bên dưới để nhảy thẳng sang đúng tab cổng — bảng điều khiển Remote Inside sẽ tự mở lại cùng Mã HĐ đang nhập.',
          }),
        ]),
        el('div', { className: 'ri-result-actions' }, [
          el('button', {
            type: 'button',
            className: 'ri-primary-btn',
            text: 'Inside (8 lệnh + FOX-ERP)',
            onClick: () =>
              jumpToPortalTab('http://inside.fpt.net/default.asp#remote-inside&portal=inside', 'inside'),
          }),
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Port (FTTH NEW)',
            onClick: () => jumpToPortalTab('http://port.fpt.net/', 'port'),
          }),
          el('button', {
            type: 'button',
            className: 'ri-primary-btn',
            text: 'Vật tư — Phiếu thu hồi',
            onClick: () =>
              jumpToPortalTab('https://nextgen.fpt.net/resource/recall#remote-inside&portal=recall', 'recall'),
          }),
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Vật tư — Tồn nợ KTV',
            onClick: () =>
              jumpToPortalTab(
                'https://nextgen.fpt.net/resource/equipment#remote-inside&portal=recall',
                'recall'
              ),
          }),
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Radius (IPNAT & IPv6)',
            onClick: () =>
              jumpToPortalTab(
                'http://radius-portal.fpt.net/networkConnection#remote-inside&portal=radius',
                'radius'
              ),
          }),
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            disabled: true,
            'aria-disabled': 'true',
            text: '🔒 Camera (Chưa có dữ liệu)',
          }),
        ]),
        el('div', { className: 'ri-result-actions' }, [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Trang cài đặt / Tạo Icon iPhone',
            onClick: () =>
              openExternalOrPortalUrl('https://lenamtest4-dot.github.io/remote-inside/ios.html', {
                mode: 'portal',
                title: 'Cài đặt Remote Inside iPhone',
                pageWindow,
              }),
          }),
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Quét cấu trúc (Nâng cao)',
            onClick: () => {
              state.appMenuOpen = false;
              state.scannerOpen = true;
              renderScanner();
            },
          }),
        ]),
        el('div', { className: 'ri-sheet-buttons is-static' }, [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn',
            text: 'Đóng',
            onClick: closeMenu,
          }),
        ]),
      ]),
    ]);
  }

  function renderAuthGatePanel() {
    const appVersion =
      typeof __REMOTE_INSIDE_VERSION__ !== 'undefined' ? __REMOTE_INSIDE_VERSION__ : '0.18.5';
    const isBusy = state.authGate === 'checking' || state.authGateSyncing;
    const isOffline = state.authGateReason === 'offline';
    const statusText = state.authGateSyncing
      ? state.iamSyncText || 'Đang đồng bộ phiên sang các cổng FPT…'
      : state.authGateDetail || 'Đang kiểm tra phiên đăng nhập cổng nội bộ FPT…';

    const updateButtonLabel = isIosAppEnv()
      ? 'Kiểm tra / Tải bản mới (.ipa)'
      : 'Kiểm tra / Tải bản mới (.apk)';

    const cardChildren = [];
    if (isBusy) {
      cardChildren.push(
        el('div', { className: 'ri-sheet-status is-loading', 'aria-live': 'polite' }, [
          el('span', { className: 'ri-spinner' }),
          el('span', { text: statusText }),
        ]),
        el('div', { className: 'ri-auth-gate-actions' }, [
          el('button', {
            type: 'button',
            className: 'ri-secondary-btn ri-update-surface-btn',
            text: 'Cập nhật ứng dụng',
            'aria-label': updateButtonLabel,
            onClick: () => triggerNativeAppUpdate(),
          }),
        ])
      );
    } else {
      cardChildren.push(
        el(
          'div',
          {
            className: 'ri-sheet-status',
            'data-tone': isOffline ? 'error' : 'warn',
            'aria-live': 'polite',
          },
          [
            el('div', {
              className: 'ri-auth-status-title',
              text: isOffline
                ? 'Chưa kết nối mạng nội bộ FPT'
                : 'Phiên đăng nhập IAM chưa sẵn sàng',
            }),
            el('div', {
              className: 'ri-auth-gate-detail',
              text:
                state.authGateDetail ||
                'Bật VPN công ty và đăng nhập tài khoản FPT chính chủ trên inside.fpt.net trước khi thao tác.',
            }),
          ]
        ),
        el('div', { className: 'ri-auth-gate-actions' }, [
          el('button', {
            type: 'button',
            className: 'ri-primary-btn',
            text: 'Đăng nhập cổng nội bộ FPT',
            onClick: () => openFptInternalLoginGate(),
          }),
          el('div', { className: 'ri-auth-secondary-row' }, [
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn',
              text: 'Kiểm tra lại phiên',
              onClick: () =>
                bootstrapAndroidAuthGate({ autoOpenLogin: false, allowSsoWarmup: true }),
            }),
            el('button', {
              type: 'button',
              className: 'ri-secondary-btn ri-update-surface-btn',
              text: 'Cập nhật ứng dụng',
              'aria-label': updateButtonLabel,
              onClick: () => triggerNativeAppUpdate(),
            }),
          ]),
        ])
      );
    }

    const bodyParts = [
      el('div', { className: 'ri-auth-gate-head' }, [
        el('div', { className: 'ri-auth-brand-row' }, [
          el('div', { className: 'ri-brand' }, [
            el('span', { className: 'ri-brand-mark' }),
            el('h1', { className: 'ri-brand-title', text: 'Remote Inside' }),
          ]),
          el('span', { className: 'ri-auth-ver-pill', text: `v${appVersion}` }),
        ]),
        el('div', {
          className: 'ri-auth-gate-sub',
          text: 'Bảng điều khiển KTV FPT • Đăng nhập nội bộ',
        }),
      ]),
      el('div', { className: 'ri-auth-card' }, cardChildren),
    ];

    if (!isBusy) {
      bodyParts.push(
        el('div', { className: 'ri-auth-gate-footer' }, [
          el('button', {
            type: 'button',
            className: 'ri-ghost-danger-btn',
            text: 'Xóa sạch phiên cũ & Đổi tài khoản',
            onClick: () => handleAndroidLogout({ openLoginAfter: true }),
          }),
          el('div', {
            className: 'ri-auth-privacy',
            text: 'Ứng dụng không lưu mật khẩu hay tài khoản mặc định — chỉ dùng phiên IAM chính chủ trên inside.fpt.net.',
          }),
        ])
      );
    }

    return el('div', { className: 'ri-auth-gate' }, bodyParts);
  }

  function renderMain() {
    mainLayer.textContent = '';

    if (standalone && isAndroidAppEnv() && state.authGate !== 'unlocked') {
      const gateShell = el(
        'div',
        { className: 'ri-shell ri-auth-gate-shell' },
        [renderAuthGatePanel()]
      );
      mainLayer.appendChild(
        el('div', { className: 'ri-standalone-wrap' }, [gateShell])
      );
      return;
    }

    if (!state.isOpen && !standalone) {
      const fabLabel = state.isRecording
        ? `Đang ghi mẫu (${state.recordedEntries.length}) — Bấm để dừng`
        : state.recallReturnPending
        ? 'Xong — Quay lại Phiếu thu hồi'
        : fabLabelDefault;

      const fabClasses = [
        'ri-fab',
        state.isRecording ? 'is-recording' : '',
        state.recallReturnPending ? 'is-return' : '',
        fabPosition === 'bottom-left' ? 'is-left' : '',
      ]
        .filter(Boolean)
        .join(' ');

      const fab = el(
        'button',
        {
          type: 'button',
          className: fabClasses,
          onClick: () => {
            if (state.isRecording) {
              handleToggleRecording();
            } else {
              openConsole();
            }
          },
        },
        [el('span', { className: 'ri-fab-dot' }), el('span', { text: fabLabel })]
      );
      mainLayer.appendChild(fab);
      return;
    }

    const main = el('main', { className: 'ri-main' }, [
      renderContractDock(),
      renderTabs(),
      renderActionDeck(),
      renderResultPanel(),
      renderActivityLog(),
    ]);

    const shell = el(
      'div',
      { className: `ri-shell${state.isWide ? ' is-wide' : ''}` },
      [renderTopBar(), main]
    );

    const frame = el(
      'div',
      { className: standalone ? 'ri-standalone-wrap' : 'ri-overlay' },
      [shell]
    );

    if (!standalone) {
      frame.addEventListener('click', (e) => {
        if (e.target === frame) {
          closeConsole();
        }
      });
    }

    mainLayer.appendChild(frame);
    scrollActiveTabIntoView(mainLayer, '.ri-tabs .ri-tab.is-active');
  }

  function renderConfirm() {
    if (!state.confirmAction || (!state.isOpen && !standalone)) {
      if (confirmLayer.childNodes.length > 0) {
        confirmLayer.textContent = '';
      }
      return;
    }

    const act = state.confirmAction;
    const portal = PORTALS[state.activePortalId];
    const contractId = normalizeContractId(state.contractInput);
    const isInsideOlt = portal.id === 'inside' && act.id === 'clear_osp';

    if (isInsideOlt) {
      const modalKey = `inside:clear_osp:${contractId}`;
      const { connCardEl, connStateKey } = buildClearOltConnCard(contractId);
      const formParts = buildClearOltFormParts(act, contractId);

      const existingSheet = confirmLayer.querySelector('.ri-sheet');
      if (existingSheet && existingSheet.dataset.riModalKey === modalKey) {
        const connSlot = existingSheet.querySelector('[data-ri-slot="olt-conn"]');
        const formSlot = existingSheet.querySelector('[data-ri-slot="olt-form"]');
        if (connSlot && formSlot) {
          if (connSlot.dataset.connStateKey !== connStateKey) {
            connSlot.dataset.connStateKey = connStateKey;
            connSlot.textContent = '';
            if (connCardEl) connSlot.appendChild(connCardEl);
          }
          formSlot.textContent = '';
          for (const node of formParts) {
            if (node) formSlot.appendChild(node);
          }
          return;
        }
      }

      const headerParts = [
        el('h2', {
          className: 'ri-sheet-title',
          text: `Xác nhận ${act.label}?`,
        }),
        el('p', {
          className: 'ri-sheet-sub',
          text: act.confirmNote || `Thao tác sẽ được gửi lên ${portal.fullName}.`,
        }),
        contractId
          ? el('div', { className: 'ri-confirm-contract' }, [
              el('span', { text: 'Hợp đồng tham chiếu (không bắt buộc)' }),
              el('span', { className: 'ri-confirm-code', text: contractId }),
            ])
          : el('div', {
              className: 'ri-confirm-meta',
              text: 'Chưa nhập Mã hợp đồng — chọn trực tiếp POP OLT & Port bên dưới (nếu nhập Mã HĐ sẽ hiện thêm Thông số kết nối tại đây).',
            }),
      ];

      const connSlot = el('div', {
        'data-ri-slot': 'olt-conn',
        'data-conn-state-key': connStateKey,
      });
      if (connCardEl) connSlot.appendChild(connCardEl);

      const formSlot = el('div', { 'data-ri-slot': 'olt-form' }, formParts);

      const sheetEl = el(
        'div',
        { className: 'ri-sheet', 'data-ri-modal-key': modalKey },
        [...headerParts, connSlot, formSlot]
      );

      confirmLayer.textContent = '';
      confirmLayer.appendChild(
        el('div', { className: 'ri-sheet-backdrop', role: 'dialog', 'aria-modal': 'true' }, [
          sheetEl,
        ])
      );
      return;
    }

    const prevSheet = confirmLayer.querySelector('.ri-sheet');
    const prevScroll = prevSheet ? prevSheet.scrollTop : 0;
    const confirmSheet = renderConfirmSheet();
    confirmLayer.textContent = '';
    if (confirmSheet) {
      confirmLayer.appendChild(confirmSheet);
      const nextSheet = confirmLayer.querySelector('.ri-sheet');
      if (nextSheet && prevScroll > 0) {
        nextSheet.scrollTop = prevScroll;
      }
      scrollActiveTabIntoView(confirmLayer, '.ri-sheet-tabs .ri-sheet-tab.is-active');
    }
  }

  function renderScanner() {
    if (
      (!state.scannerOpen && !state.appMenuOpen) ||
      (!state.isOpen && !standalone)
    ) {
      if (scannerLayer.childNodes.length > 0) {
        scannerLayer.textContent = '';
      }
      return;
    }
    const scannerSheet = state.appMenuOpen
      ? isAndroidAppEnv()
        ? renderAndroidAppMenuSheet()
        : renderIosSafariMenuSheet()
      : renderScannerSheet();
    scannerLayer.textContent = '';
    if (scannerSheet) {
      scannerLayer.appendChild(scannerSheet);
    }
  }

  function render() {
    renderMain();
    renderConfirm();
    renderScanner();
  }

  render();
  if (pageDocument && typeof pageDocument.addEventListener === 'function') {
    pageDocument.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      if (state.confirmAction) {
        resetConfirmState();
        render();
      } else if (state.appMenuOpen) {
        state.appMenuOpen = false;
        renderScanner();
      } else if (state.scannerOpen) {
        state.scannerOpen = false;
        renderScanner();
      }
    });
  }
  if (standalone) {
    if (isAndroidAppEnv()) {
      bootstrapAndroidAuthGate({ autoOpenLogin: true, allowSsoWarmup: true });
    } else {
      refreshSessionStatus();
    }
  } else if (isUserscriptEnv() && pageWindow && pageDocument) {
    const loc = pageWindow.location;
    const hostLower = String(loc.hostname || '').toLowerCase();
    const pathLower = String(loc.pathname || '').toLowerCase();

    // 1. Tren Fox-ERP: neu co y dinh mo NextGen Vat tu/Thu hoi -> tu cap SessionCode va chuyen thang
    if (hostLower === 'fox-erp.fpt.net' && !pathLower.startsWith('/app/tkbt')) {
      const pendingLaunch = peekNextGenLaunchIntent();
      if (pendingLaunch) {
        const targetKey =
          pendingLaunch.appCode === NEXTGEN_FOX_APPS.equipment.appCode
            ? 'equipment'
            : pendingLaunch.appCode === NEXTGEN_FOX_APPS.recall.appCode
            ? 'recall'
            : '';
        if (targetKey) {
          let foxAttempts = 0;
          let foxHandled = false;
          const foxTimer = setInterval(async () => {
            if (foxHandled) return;
            foxAttempts += 1;
            const launch = buildFoxErpNextGenLaunchUrlFromStorage(
              targetKey,
              pageWindow.localStorage
            );
            if (launch.ok && launch.url) {
              foxHandled = true;
              clearInterval(foxTimer);
              await Promise.race([
                triggerFoxErpPushUserSession(launch.appCode, launch.bearerToken),
                new Promise((r) => setTimeout(r, 800)),
              ]);
              pageWindow.location.href = launch.url;
            } else if (foxAttempts >= 25) {
              clearInterval(foxTimer);
            }
          }, 250);
        }
      }
    }

    // 2. Tren NextGen Quan ly vat tu: tu mo Ton no KTV & phuc vu cau noi cross-tab Desktop
    if (isEquipmentPortalLocation(loc) && !isNextGenSessionExpiredDocument(pageDocument)) {
      const equipIntent = consumeNextGenLaunchIntent(NEXTGEN_FOX_APPS.equipment.appCode);
      if (equipIntent && equipIntent.autoAction === 'equipment_debt') {
        state.activePortalId = 'recall';
        setState(STORAGE_KEYS.ACTIVE_PORTAL, 'recall');
        state.isOpen = true;
        render();
        const debtAction = PORTALS.recall.actions.find((a) => a.id === 'equipment_debt');
        if (debtAction) {
          triggerAction(debtAction);
        }
      }

      let lastHandledBridgeReqId = '';
      let isHandlingBridgeReq = false;
      setInterval(async () => {
        if (isHandlingBridgeReq) return;
        const req = getState(STORAGE_KEYS.EQUIP_BRIDGE_REQ, null);
        if (!req || typeof req !== 'object' || !req.reqId) return;
        if (req.reqId === lastHandledBridgeReqId) return;
        const ageMs = Date.now() - Number(req.ts || 0);
        if (!Number.isFinite(ageMs) || ageMs > 20000) return;

        lastHandledBridgeReqId = req.reqId;
        isHandlingBridgeReq = true;
        try {
          await handleEquipmentDebtDesktopBridgeRequest(pageDocument, req);
        } finally {
          isHandlingBridgeReq = false;
        }
      }, 700);
    }

    // 3. Tren NextGen Thu hoi vat tu: tu tim Ma HD (ke ca qua intent Fox-ERP)
    if (
      isRecallPortalLocation(loc) &&
      !isRecallTicketLocation(loc) &&
      !isNextGenSessionExpiredDocument(pageDocument)
    ) {
      const recallIntent = consumeNextGenLaunchIntent(NEXTGEN_FOX_APPS.recall.appCode);
      const pendingRecallContract =
        (recallIntent && recallIntent.contractId) || consumePendingRecallContract();
      if (pendingRecallContract) {
        state.contractInput = pendingRecallContract;
        setState(STORAGE_KEYS.LAST_CONTRACT, pendingRecallContract);
        let recallSearchAttempts = 0;
        const recallSearchTimer = setInterval(() => {
          recallSearchAttempts += 1;
          const ctrls = findRecallSearchControls(pageDocument);
          const inputVisible =
            ctrls.input &&
            (ctrls.input.offsetParent === undefined || ctrls.input.offsetParent !== null);
          if (inputVisible || (ctrls.input && recallSearchAttempts >= 4)) {
            clearInterval(recallSearchTimer);
            const sRes = triggerRecallSearchOnPage(pageDocument, pendingRecallContract);
            if (sRes.ok) {
              addLog('Vật tư', 'Tự tìm phiếu thu hồi', pendingRecallContract, 'ok');
            }
          } else if (recallSearchAttempts === 2) {
            const toggleBtn = findRecallMobileMenuToggle(pageDocument);
            if (toggleBtn && typeof toggleBtn.click === 'function') {
              toggleBtn.click();
            }
          } else if (recallSearchAttempts >= 20) {
            clearInterval(recallSearchTimer);
          }
        }, 400);
      }
    }
  }

  if (typeof window !== 'undefined' && isAndroidAppEnv()) {
    window.__riOnPortalBrowserClosed = async (completedHost = '', loginCompleted = false) => {
      clearWarmSessionCache();
      clearPortTokenCache();
      const isolatedPortalId = state.isolatedLoginPortalId;
      state.isolatedLoginPortalId = '';
      const cleanHost = String(completedHost || '').trim().toLowerCase();
      if (standalone && isAndroidAppEnv() && state.authGate !== 'unlocked') {
        if (loginCompleted) {
          state.authGateSyncing = true;
          renderMain();
          try {
            if (canWarmPortalSession() && cleanHost !== 'fli-mngt.fcam.vn') {
              await runUnifiedIamSync({ skipHost: cleanHost, announceResult: true });
            } else {
              await refreshSessionStatus();
            }
            let isInsideOk = Boolean(state.sessionStatus && state.sessionStatus.state === 'ok');
            if (!isInsideOk) {
              const verifyInside = await checkPortalSession(PORTALS.inside, {
                allowSsoWarmup: false,
              });
              if (verifyInside && verifyInside.state === 'ok') {
                isInsideOk = true;
              } else if (verifyInside) {
                state.authGateReason =
                  verifyInside.state === 'offline' ? 'offline' : 'iam_expired';
                state.authGateDetail = verifyInside.detail || '';
              }
            }
            if (isInsideOk) {
              state.authGate = 'unlocked';
              state.authGateReason = '';
              state.authGateDetail = '';
            } else {
              state.authGate = 'locked';
            }
          } finally {
            state.authGateSyncing = false;
            render();
          }
          return;
        }
        await bootstrapAndroidAuthGate({ autoOpenLogin: false, allowSsoWarmup: false });
        return;
      }

      if (loginCompleted && isolatedPortalId) {
        if (
          isolatedPortalId === 'port' ||
          cleanHost === 'port.fpt.net' ||
          cleanHost === 'mvcport.fpt.net'
        ) {
          await bootstrapMvcPortSession();
        }
        await refreshSessionStatus();
        const isolatedLabel =
          (PORTALS[isolatedPortalId] && PORTALS[isolatedPortalId].label) ||
          cleanHost ||
          isolatedPortalId;
        state.result = {
          status: 'ok',
          title: `Đã đổi tài khoản IAM riêng cho ${isolatedLabel}`,
          message:
            'Phiên các cổng còn lại được giữ nguyên. Nếu muốn đồng bộ lại tất cả cổng cùng 1 tài khoản, mở Menu → Đồng bộ lại phiên tất cả cổng IAM.',
        };
        renderMain();
        if (state.confirmAction && state.confirmAction.id === 'manage_recall') {
          loadRecallModal(state.contractInput);
        } else if (state.confirmAction && state.confirmAction.id === 'partner_equipment_debt') {
          loadPartnerEquipDebtModal({ forceRefresh: true });
        } else if (state.confirmAction && state.confirmAction.id === 'equipment_debt') {
          loadEquipmentDebtModal({ allowAutoSetup: true });
        }
        return;
      }

      if (loginCompleted && canWarmPortalSession() && cleanHost !== 'fli-mngt.fcam.vn') {
        if (cleanHost === 'port.fpt.net' || cleanHost === 'mvcport.fpt.net') {
          await bootstrapMvcPortSession();
          await refreshSessionStatus();
        }
        runUnifiedIamSync({ skipHost: cleanHost, announceResult: true });
        return;
      }
      refreshSessionStatus();
      if (state.confirmAction && state.confirmAction.id === 'manage_recall') {
        loadRecallModal(state.contractInput);
      } else if (state.confirmAction && state.confirmAction.id === 'partner_equipment_debt') {
        loadPartnerEquipDebtModal({ forceRefresh: true });
      } else if (state.confirmAction && state.confirmAction.id === 'equipment_debt') {
        loadEquipmentDebtModal({ allowAutoSetup: true });
      }
    };
    window.__riHandleBack = () => {
      if (state.confirmAction) {
        resetConfirmState();
        renderConfirm();
        return true;
      }
      if (state.appMenuOpen) {
        state.appMenuOpen = false;
        renderScanner();
        return true;
      }
      if (state.scannerOpen) {
        state.scannerOpen = false;
        renderScanner();
        return true;
      }
      return false;
    };
  }

  return {
    open: openConsole,
    close: closeConsole,
    refreshSessionStatus,
  };
}
