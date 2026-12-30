import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { runTicketSafetyTests } from './ticket-safety.mjs';
import { runTicketUiSafetyTests } from './ticket-ui-safety.mjs';

import {
  IAM_SSO_TARGETS,
  PORTALS,
  PORTAL_ORDER,
  isPortalLocked,
  normalizeContractId,
  validateContractId,
} from '../src/config/portals.js';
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
} from '../src/core/storage.js';
import {
  FOX_ERP_HOME_URL,
  NEXTGEN_FOX_APPS,
  bootstrapNextGenViaFoxErpAndroid,
  buildFoxErpNextGenLaunchUrlFromStorage,
  canClearPortalHostCookies,
  canControlAndroidPortal,
  canWarmPortalSession,
  checkPortalSession,
  clearPortalHostCookies,
  clearPortalSessionCookies,
  clearWarmSessionCache,
  detectIamRedirect,
  evalAndroidPortalJs,
  getNativeAppPlatform,
  getRuntimeEnv,
  isAndroidAppEnv,
  isIosAppEnv,
  isNextGenSessionExpiredDocument,
  isUserscriptEnv,
  loadAndroidPortalBackground,
  openExternalOrPortalUrl,
  readNativeClipboardAsync,
  requestPortal,
  showAndroidPortalOverlay,
  syncIamSsoSessions,
  warmPortalSession,
} from '../src/core/transport.js';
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
  extractMatchingFunctionsFromJs,
  extractNextAppChunkUrls,
  extractOpsMenuFromLeftAsp,
  extractSpaChunkUrls,
  redactHeaders,
  redactPayload,
  redactResponseStructure,
  scanPageStructure,
  summarizeSensitiveHeaders,
} from '../src/core/inspector.js';
import {
  BYPASS_CHOICE_OPTIONS,
  BYPASS_REASON_BY_TYPE,
  BYPASS_TYPE_OPTIONS,
  INSIDE_ENDPOINTS,
  extractHtmlTablePairs,
  extractJsAlertMessages,
  fetchInsideBoxMacLogs,
  fetchInsideByPassMeta,
  fetchInsideModemInfo,
  fetchInsideOnlineSessions,
  findMatchingOltOption,
  formatInsideTimestamp,
  getInsideOltHint,
  isExtendedPortOlt,
  isSameOltDetectedInfo,
  normalizeBoxMac,
  parseBoxMacLogItems,
  parseByPassDeleteResponse,
  parseByPassInsertResponse,
  parseByPassListRows,
  parseByPassPageMeta,
  parseByPassUpdateResponse,
  parseClearSerialResponse,
  parseInsideLookupPayload,
  parseInsideMutationResponse,
  parseKillSessionRows,
  parseLocationsFromMonitorHtml,
  parseOltListResponse,
  parseOltPortsFromHtml,
  parseRadiusOltFromText,
  parseReplaceMacBoxResponse,
  pickExactInsideDetailRow,
  runInsideAction,
  searchInsideByPass,
  setInsideOltHint,
  validateBoxNewMac,
  validateByPassPayload,
} from '../src/adapters/inside.js';
import {
  DEPLOYMENT_CAMERA_PHONE_TYPE,
  DEPLOYMENT_CATALOG_KEYS,
  DEPLOYMENT_ENDPOINTS,
  DEPLOYMENT_EQUIPMENT_TYPE,
  DEPLOYMENT_TICKET_STATUS,
  DEPLOYMENT_TICKET_STATUS_LABELS,
  buildCompletedPayload,
  canEditDeploymentCameraPhone,
  clearDeploymentTicketMac,
  completeDeploymentTicket,
  describeDeploymentCompletionState,
  describeDeploymentPhoneRow,
  evaluateDeploymentCameraPhoneReadiness,
  extractDeploymentTicketLink,
  extractHashFromLocation,
  fetchDeploymentAssignedEmps,
  fetchDeploymentEContracts,
  fetchDeploymentPartnerData,
  fetchDeploymentPayment,
  fetchDeploymentTicket,
  fetchDeploymentUserInfo,
  filterBlocksByPartner,
  filterEmployeesByBlock,
  findDataFilterText,
  findPartnerByDeptId,
  normalizeDeploymentRecords,
  normalizeEquipmentList,
  normalizeTicketSummary,
  parseDataFilterOptions,
  reassignDeploymentEmployee,
  resolveDefaultDeploymentLocationId,
  revealDeploymentPhone,
  searchDeploymentEmployees,
  syncDeploymentOnline,
  updateDeploymentCameraPhone,
  updateDeploymentConstruction,
  validateAndBuildReassignPayload,
  validateCameraPhoneNumber,
  validateConstructionUpdate,
} from '../src/adapters/deployment.js';
import {
  MAINT_CATALOG_KEYS,
  MAINT_CONTRACT_STATUS_LABELS,
  MAINT_DISCUSSION_CODES,
  MAINT_ENDPOINTS,
  MAINT_STATUS,
  addMaintenanceDiscussion,
  buildMaintenanceExportCatalogLookup,
  buildMaintenanceTicketNo,
  buildMaintenanceTicketUrls,
  buildMaintenanceUpdateAndCompletePayload,
  canReturnMaintenanceTicketStatus,
  enrichMaintenanceErrorCatalog,
  evaluateMaintenanceCameraCloud,
  extractMaintenanceHashFromLocation,
  extractMaintenanceTicketLink,
  fetchMaintenanceErrorCatalog,
  fetchMaintenanceMaterialCatalogs,
  fetchMaintenanceTicket,
  fetchMaintenanceTicketDetail,
  filterAllowedMaintenanceStatuses,
  maintMatchesErrorTreeAncestors,
  normalizeMaintenanceContract,
  normalizeMaintenanceMaterials,
  normalizeMaintenanceTicketList,
  parseMaintenanceComboOptions,
  returnMaintenanceTicketStatus,
  selectActiveMaintenanceTicket,
  swapMaintenanceLastTicket,
  updateMaintenanceEquipments,
  updateMaintenanceErrorComplete,
  updateMaintenanceServiceInit,
  updateMaintenanceTicketInfoAndStatus,
  validateMaintenanceMaterials,
  validateMaintenanceRepPhone,
} from '../src/adapters/maintenance.js';
import {
  PORT_ENDPOINTS,
  bootstrapMvcPortSession,
  buildPortUrl,
  clearPortCookiesIncognito,
  clearPortTokenCache,
  decodeHtmlEntities,
  detectPortSessionExpired,
  extractMvcPortTokenFromText,
  fetchPortContractContext,
  fetchPortHistory,
  fetchPortSlotList,
  parseConboxParamsFromLibJs,
  parseDropdownOptions,
  parseMvcPortTokenFromCookieString,
  parseMvcPortTokenFromSetCookieHeaders,
  parsePortContractDetailHtml,
  parsePortHistoryRows,
  parsePortMutationResponse,
  parsePortOptionsFromHtml,
  runPortAction,
  triggerPortFtthMenuAction,
  validatePortWriteContext,
} from '../src/adapters/port.js';
import {
  DEMO_RECALL_STAFF_LIST,
  RECALL_ENDPOINTS,
  buildDemoRecallSnapshot,
  closeRecallStaffEditor,
  findRecallDialogFieldInfo,
  findRecallOpenDialog,
  isRecallPortalLocation,
  isRecallTicketLocation,
  loadRecallTicketContext,
  openRecallStaffEditor,
  parseRecallEquipmentRow,
  parseRecallTicketCardElement,
  parseRecallTicketFromDocument,
  readRecallDialogStaffOptions,
  readRecallStaffDialogState,
  runRecallAction,
  searchRecallStaffOptions,
  submitRecallStaffUpdate,
  triggerRecallAddAccessory,
  triggerRecallAddEquipment,
  triggerRecallCloseEditDialog,
  triggerRecallCreateTicket,
  triggerRecallEditEquipment,
  triggerRecallFilterStaffDropdown,
  triggerRecallOpenStaffDropdown,
  triggerRecallPickStaffOption,
  triggerRecallPortalAction,
  triggerRecallSearchOnPage,
  triggerRecallSelectTicket,
  triggerRecallSubmitEditDialog,
  triggerRecallSubmitNote,
} from '../src/adapters/recall.js';
import {
  EQUIPMENT_ENDPOINTS,
  PARTNER_EQUIP_ENDPOINTS,
  applyEquipmentDebtFilterToPage,
  buildDemoEquipmentDebtDataset,
  buildDemoPartnerEmployeeEquipmentDebt,
  buildDemoPartnerEquipRoster,
  buildDemoPartnerEquipScope,
  buildEquipmentDebtDataset,
  classifyPartnerEquipCondition,
  classifyPartnerEquipUsage,
  collectEquipmentDebtFromDocument,
  fetchPartnerEmployeeEquipmentDebt,
  fetchPartnerEquipRoster,
  fetchPartnerEquipScope,
  filterPartnerEmployeeEquipmentDebt,
  findEquipmentDebtGrid,
  findEquipmentDebtPageControls,
  formatEquipmentDebtClipboardText,
  formatPartnerEmployeeDebtClipboardText,
  getEquipmentRealBodyRows,
  handleEquipmentDebtDesktopBridgeRequest,
  isEquipmentPortalLocation,
  loadEquipmentDebtContext,
  matchPartnerEquipStaff,
  normalizeEquipmentMatchKey,
  normalizePartnerEmployeeEquipmentDebt,
  normalizePartnerEquipRoster,
  normalizePartnerEquipScope,
  parseEquipmentDebtColumns,
  parseEquipmentDebtNumber,
  parseEquipmentDebtPageRows,
  parseEquipmentDebtPagerInfo,
  partnerEquipFoldText,
  queryEquipmentDebtByStaff,
  queryEquipmentDebtHolders,
  readEquipmentFilterOptions,
  readEquipmentFilterOptionsAsync,
  readEquipmentFilterState,
  resolvePartnerEquipDefaultScope,
  tryLoadEquipmentDebtViaDesktopBridge,
} from '../src/adapters/equipment.js';
import {
  RADIUS_ENDPOINTS,
  RADIUS_IPV6_OPTIONS,
  RADIUS_IPV6_STATUS,
  RADIUS_NAT_OPTIONS,
  buildRadiusChangePayload,
  buildRadiusSummaryFields,
  fetchRadiusConnection,
  getRadiusContractStatusLabel,
  getRadiusIpv6Label,
  getRadiusIpv6OnlyLabel,
  getRadiusNatLabel,
  normalizeRadiusRecord,
  parseRadiusChangeResponse,
  parseRadiusLookupResponse,
  parseRadiusTokenFromCookieString,
  runRadiusAction,
  stripVietnameseDiacritics,
  submitRadiusConnectionChange,
  validateRadiusNote,
  validateRadiusWriteContext,
} from '../src/adapters/radius.js';
import { executePortalAction } from '../src/adapters/portals.js';
import { parseRemoteInsideHashIntent } from '../src/main.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

async function runTests() {
  console.log('1. Checking built artifacts in dist/...');
  const pkgJson = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')
  );
  const expectedVersion = String(pkgJson.version || '').trim();
  assert.ok(expectedVersion.length > 0, 'package.json must contain a valid version');

  const userscriptPath = path.join(DIST_DIR, 'remote-inside.user.js');
  const metaPath = path.join(DIST_DIR, 'remote-inside.meta.js');
  const previewPath = path.join(DIST_DIR, 'preview.html');

  assert.ok(fs.existsSync(userscriptPath), 'dist/remote-inside.user.js must exist');
  assert.ok(fs.existsSync(metaPath), 'dist/remote-inside.meta.js must exist');
  assert.ok(fs.existsSync(previewPath), 'dist/preview.html must exist');

  const userscriptContent = fs.readFileSync(userscriptPath, 'utf8');
  const metaContent = fs.readFileSync(metaPath, 'utf8');
  const previewContent = fs.readFileSync(previewPath, 'utf8');

  // Verify required Userscript metadata headers
  const expectedDomains = [
    'inside.fpt.net',
    'mvc.inside.fpt.net',
    'port.fpt.net',
    'mvcport.fpt.net',
    'fli-mngt.fcam.vn',
    'nextgen.fpt.net',
    'radius-portal.fpt.net',
  ];
  for (const domain of expectedDomains) {
    assert.ok(
      userscriptContent.includes(`@match        https://${domain}/*`) ||
        userscriptContent.includes(`@match        http://${domain}/*`),
      `Userscript must include @match for ${domain}`
    );
    assert.ok(
      userscriptContent.includes(`@connect      ${domain}`),
      `Userscript must include @connect for ${domain}`
    );
  }
  assert.ok(
    userscriptContent.includes('@connect      radius-apigateway.fpt.net'),
    'Userscript must include @connect for radius-apigateway.fpt.net'
  );

  const expectedGrants = [
    'GM_xmlhttpRequest',
    'GM.xmlHttpRequest',
    'GM_getValue',
    'GM.getValue',
    'GM_setValue',
    'GM.setValue',
    'GM_setClipboard',
    'GM.setClipboard',
    'GM_registerMenuCommand',
    'GM.registerMenuCommand',
    'unsafeWindow',
  ];
  for (const grant of expectedGrants) {
    assert.ok(
      userscriptContent.includes(`@grant        ${grant}`),
      `Userscript must include @grant ${grant}`
    );
  }

  assert.ok(
    userscriptContent.includes(`@version      ${expectedVersion}`),
    `Userscript must match package.json @version ${expectedVersion}`
  );
  assert.ok(
    userscriptContent.includes('@homepageURL  https://github.com/lenamtest4-dot/remote-inside'),
    'Userscript must include @homepageURL'
  );
  assert.ok(
    userscriptContent.includes('@updateURL    ') && userscriptContent.includes('remote-inside.meta.js'),
    'Userscript must include @updateURL pointing to remote-inside.meta.js'
  );
  assert.ok(
    userscriptContent.includes('@downloadURL  ') && userscriptContent.includes('remote-inside.user.js'),
    'Userscript must include @downloadURL pointing to remote-inside.user.js'
  );
  assert.ok(
    metaContent.includes(`@version      ${expectedVersion}`) &&
      metaContent.includes('@updateURL    ') &&
      metaContent.includes('@downloadURL  ') &&
      metaContent.includes('@homepageURL  '),
    'dist/remote-inside.meta.js must contain complete auto-update header'
  );
  assert.ok(
    userscriptContent.startsWith(metaContent),
    'Userscript header must match dist/remote-inside.meta.js'
  );
  const forbiddenDemoDataRe =
    /phuongnam|namlp|thaopt|hoàng minh|hải đăng|vtaa[a-z0-9]+|ngoanht|vietnq|brup0|11\.72\.|432227|155123602/i;
  assert.equal(
    forbiddenDemoDataRe.test(userscriptContent) || forbiddenDemoDataRe.test(metaContent),
    false,
    'Built dist artifacts must not contain real personal/contract/IP demo fixtures'
  );

  // Parse JS syntax inside VM without executing
  new vm.Script(userscriptContent, { filename: 'remote-inside.user.js' });

  const scriptMatch = previewContent.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(scriptMatch && scriptMatch[1], 'dist/preview.html must contain embedded <script>');
  const embeddedJs = scriptMatch[1].replace(/<\\\/script/gi, '</script');
  new vm.Script(embeddedJs, { filename: 'preview-embedded.js' });
  console.log('   OK: Bundle syntax & Userscript headers valid.');

  console.log('2. Testing portals & contract ID normalization/validation...');
  assert.deepEqual(PORTAL_ORDER, ['inside', 'port', 'recall', 'radius', 'camera']);
  let seenPlannedPortal = false;
  for (const pid of PORTAL_ORDER) {
    const isPlanned = PORTALS[pid].status === 'planned';
    if (isPlanned) {
      seenPlannedPortal = true;
    } else {
      assert.equal(
        seenPlannedPortal,
        false,
        `Ready portal ${pid} must appear before planned portals in PORTAL_ORDER`
      );
    }
  }
  assert.equal(PORTALS.camera.locked, true, 'Camera portal must be locked until live data exists');
  assert.equal(isPortalLocked('camera'), true);
  assert.equal(isPortalLocked(PORTALS.camera), true);
  for (const unlockedPid of ['inside', 'port', 'recall', 'radius']) {
    assert.equal(isPortalLocked(unlockedPid), false, `${unlockedPid} must not be locked`);
    assert.ok(
      PORTALS[unlockedPid].sessionReset &&
        Array.isArray(PORTALS[unlockedPid].sessionReset.hosts) &&
        PORTALS[unlockedPid].sessionReset.hosts.length > 0,
      `${unlockedPid} must define sessionReset.hosts`
    );
  }
  assert.deepEqual(PORTALS.inside.sessionReset.sharedNames, []);
  assert.deepEqual(PORTALS.port.sessionReset.sharedNames, ['.ASPXAUTH']);
  assert.deepEqual(PORTALS.radius.sessionReset.sharedPrefixes, ['accesstoken_iam_radius']);
  assert.deepEqual(PORTALS.radius.sessionReset.sharedNames, []);
  assert.ok(
    PORTALS.recall.sessionReset.switchAccountHosts.includes('fox-erp.fpt.net'),
    'recall switchAccountHosts must include fox-erp.fpt.net for SessionCode handoff'
  );
  assert.equal(PORTALS.inside.actions[0].id, 'lookup');
  assert.equal(PORTALS.inside.actions[1].id, 'deploy_ticket');
  assert.equal(PORTALS.inside.status, 'priority');
  assert.ok(
    PORTALS.inside.url.startsWith('http://inside.fpt.net'),
    'PORTALS.inside.url must start with http://inside.fpt.net'
  );
  assert.ok(
    PORTALS.inside.hosts.includes('mvc.inside.fpt.net'),
    'PORTALS.inside.hosts must include mvc.inside.fpt.net'
  );
  const insideActions = Object.fromEntries(PORTALS.inside.actions.map((a) => [a.id, a.label]));
  assert.equal(insideActions.reset_mac, 'Reset MAC Modem');
  assert.equal(insideActions.reset_mac_box, 'Reset MAC Box');
  assert.ok(
    INSIDE_ENDPOINTS.reset_mac_box &&
      INSIDE_ENDPOINTS.reset_mac_box.list.includes('/Contract/IPTVReplaceMAC/ReplaceMAC/GetMacContract') &&
      INSIDE_ENDPOINTS.reset_mac_box.update.includes('/Contract/IPTVReplaceMAC/ReplaceMAC/UpdateMAC'),
    'INSIDE_ENDPOINTS.reset_mac_box must wire live list and update endpoints'
  );
  assert.ok(
    INSIDE_ENDPOINTS.clear_osp &&
      INSIDE_ENDPOINTS.clear_osp.oltList.includes('/MonitorOLT/GetOLTList.asp') &&
      INSIDE_ENDPOINTS.clear_osp.clearSerial.includes('/MonitorOLT/ClearSerial.asp') &&
      !INSIDE_ENDPOINTS.clear_osp.configDevice,
    'INSIDE_ENDPOINTS.clear_osp must wire Clear Serial without Config Device'
  );
  assert.equal(normalizeContractId('  sgn 123456\n '), 'SGN123456');
  assert.equal(normalizeContractId('hn-9988_1'), 'HN-9988_1');
  assert.equal(validateContractId('').valid, false);
  assert.equal(validateContractId('ab').valid, false);
  assert.equal(validateContractId('sgn123456').value, 'SGN123456');
  assert.equal(validateContractId('sgn123456').valid, true);
  console.log('   OK: Contract normalization & validation passed.');

  console.log('3. Testing storage recent contracts (dedupe, max 12, clear, secret block)...');
  const storeMap = new Map();
  const mockAdapter = {
    get: (k) => (storeMap.has(k) ? storeMap.get(k) : null),
    set: (k, v) => storeMap.set(k, v),
  };

  assert.equal(setState('user_password', '123456', mockAdapter), false);
  assert.equal(getState('auth_token', null, mockAdapter), null);

  for (let i = 1; i <= 15; i += 1) {
    addRecentContract(`sgn00${i}`, mockAdapter);
  }
  let recent = getRecentContracts(mockAdapter);
  assert.equal(recent.length, 12, 'Recent contracts must be capped at 12');
  assert.equal(recent[0], 'SGN0015', 'Most recent contract should be first');

  // Re-adding older item moves it to front without duplicate
  recent = addRecentContract(' sgn0010 ', mockAdapter);
  assert.equal(recent.length, 12);
  assert.equal(recent[0], 'SGN0010');
  assert.equal(recent.filter((x) => x === 'SGN0010').length, 1);

  assert.deepEqual(clearRecentContracts(mockAdapter), []);
  assert.equal(getRecentContracts(mockAdapter).length, 0);
  assert.equal(getState(STORAGE_KEYS.RECENT_CONTRACTS, [], mockAdapter).length, 0);
  console.log('   OK: Storage wrapper tests passed.');

  console.log('4. Testing IAM session redirect detection...');
  assert.equal(
    detectIamRedirect({ status: 401, requestedUrl: 'https://inside.fpt.net/' }).expired,
    true
  );
  assert.equal(
    detectIamRedirect({ status: 403, requestedUrl: 'https://inside.fpt.net/' }).expired,
    true
  );
  assert.equal(
    detectIamRedirect({
      status: 200,
      requestedUrl: 'https://inside.fpt.net/home',
      finalUrl: 'https://iam.fpt.net/auth/login',
    }).expired,
    true
  );
  assert.equal(
    detectIamRedirect({
      status: 200,
      requestedUrl: 'https://inside.fpt.net/home',
      finalUrl: 'https://inside.fpt.net/home',
      responseText: '<form><input type="password" name="pwd"/></form>',
    }).expired,
    true
  );
  assert.equal(
    detectIamRedirect({
      status: 200,
      requestedUrl: 'https://inside.fpt.net/home',
      finalUrl: 'https://inside.fpt.net/home',
      responseText: '<html><title>Inside Portal</title><body>OK</body></html>',
    }).expired,
    false
  );
  console.log('   OK: IAM detection tests passed.');

  console.log('5. Testing inspector sensitive data redaction...');
  const cleanedHeaders = redactHeaders({
    Cookie: 'SESSIONID=abc123secret',
    Authorization: 'Bearer eyJhbGciOi',
    'X-CSRF-Token': 'csrf-xyz',
    'Content-Type': 'application/json',
    Accept: 'application/json',
  });
  assert.equal('Cookie' in cleanedHeaders, false);
  assert.equal('Authorization' in cleanedHeaders, false);
  assert.equal('X-CSRF-Token' in cleanedHeaders, false);
  assert.equal(cleanedHeaders['Content-Type'], 'application/json');
  assert.equal(cleanedHeaders.Accept, 'application/json');

  const samplePayload = {
    action: 'reset_mac',
    contractCode: 'SGN123456',
    password: 'my-secret-password',
    token: 'tok-999',
    otp: '482910',
    phone: '0901234567',
    cmnd: '079099123456',
    ho_ten: 'Nguyen Van A',
    nested: {
      note: 'Check SGN123456 on OLT',
      customer_email: 'user@example.com',
    },
  };
  const redacted = redactPayload(samplePayload, 'SGN123456');
  assert.equal(redacted.action, 'reset_mac');
  assert.equal(redacted.contractCode, '<CONTRACT_ID>');
  assert.equal(redacted.password, '[REDACTED]');
  assert.equal(redacted.token, '[REDACTED]');
  assert.equal(redacted.otp, '[REDACTED]');
  assert.equal(redacted.phone, '[REDACTED]');
  assert.equal(redacted.cmnd, '[REDACTED]');
  assert.equal(redacted.ho_ten, '[REDACTED]');
  assert.equal(redacted.nested.note, 'Check <CONTRACT_ID> on OLT');
  assert.equal(redacted.nested.customer_email, '[REDACTED]');

  const shape = redactResponseStructure(
    JSON.stringify({
      ok: true,
      contractNo: 'SGN123456',
      phone: '0901234567',
      address: '123 Duong ABC, Quan 1',
      macAddress: 'AA:BB:CC:DD:EE:FF',
    }),
    'application/json',
    'SGN123456'
  );
  assert.equal(shape.ok, 'boolean');
  assert.equal(shape.contractNo, '<CONTRACT_ID>');
  assert.equal(shape.phone, '[REDACTED]');
  assert.equal(shape.address, '[REDACTED]');
  assert.equal(shape.macAddress, 'string(17)');

  const reportJson = buildScanReport({
    domSnapshot: { forms: [], actionControls: [] },
    networkEntries: [],
    portalId: 'inside',
  });
  const parsedReport = JSON.parse(reportJson);
  assert.equal(parsedReport.portalId, 'inside');
  assert.equal(parsedReport.reportVersion, 'remote-inside-scan-v1');

  // Verify Classic ASP javascript: href preservation + contract redaction + frame metadata
  const mockControlJs = {
    tagName: 'A',
    textContent: 'Reset MAC',
    id: 'btnReset',
    className: 'asp-link',
    attributes: [],
    getAttribute: (name) =>
      name === 'href' ? "javascript:resetMac('SGN123456')" : '',
  };
  const mockControlImg = {
    tagName: 'INPUT',
    textContent: '',
    id: 'btnSearch',
    className: '',
    attributes: [],
    getAttribute: (name) => (name === 'type' ? 'image' : name === 'title' ? 'Tìm' : ''),
  };
  const mockWin = {
    self: {},
    top: null,
  };
  mockWin.top = {
    frames: [
      {
        name: 'mainFrame',
        location: {
          pathname: '/contract.asp',
          href: 'http://inside.fpt.net/contract.asp?hd=SGN123456',
        },
        document: { title: 'Hop dong SGN123456' },
      },
    ],
  };
  const mockCrossOriginIframe = {
    tagName: 'IFRAME',
    id: 'mainContent',
    getAttribute: (name) => {
      if (name === 'name') return 'rightPane';
      if (name === 'src') {
        return 'https://inside-v5.fpt.net/contract/status?hd=SGN123456&token=secret123';
      }
      return '';
    },
  };
  const mockDoc = {
    title: 'Inside SGN123456',
    defaultView: mockWin,
    querySelectorAll: (sel) => {
      if (sel.includes('input[type="image"]')) return [mockControlJs, mockControlImg];
      if (sel === 'iframe, frame') return [mockCrossOriginIframe];
      return [];
    },
    querySelector: () => null,
  };
  const snap = scanPageStructure(
    mockDoc,
    { origin: 'http://inside.fpt.net', pathname: '/contract.asp', href: 'http://inside.fpt.net/contract.asp?id=SGN123456' },
    'SGN123456'
  );
  assert.equal(snap.isInFrame, true);
  assert.equal(snap.frameMap.length, 1);
  assert.equal(snap.frameMap[0].name, 'mainFrame');
  assert.equal(snap.frameMap[0].title, 'Hop dong <CONTRACT_ID>');
  assert.equal(snap.frameElements.length, 1);
  assert.equal(snap.frameElements[0].srcOrigin, 'https://inside-v5.fpt.net');
  assert.equal(snap.frameElements[0].srcPath, '/contract/status');
  assert.deepEqual(snap.frameElements[0].srcQueryParamNames, ['hd', 'token']);
  const serializedSnap = JSON.stringify(snap);
  assert.equal(serializedSnap.includes('secret123'), false, 'Snapshot must never leak token param values');
  assert.equal(serializedSnap.includes('SGN123456'), false, 'Snapshot must redact contract ID');
  const jsItem = snap.actionControls.find((c) => c.id === 'btnReset');
  assert.ok(jsItem, 'Must capture javascript: anchor control');
  assert.equal(jsItem.hrefPath, "javascript:resetMac('<CONTRACT_ID>')");
  assert.ok(
    snap.actionControls.some((c) => c.id === 'btnSearch'),
    'Must capture input[type="image"] control'
  );

  // Verify XHR network recorder captures setRequestHeader Content-Type while stripping secrets & restores on stop()
  class MockXHR {
    constructor() {
      this._listeners = {};
      this.status = 200;
      this.responseType = '';
      this.responseText = JSON.stringify({ ok: true, macAddress: 'AA:BB:CC:DD:EE:FF' });
    }
    addEventListener(evt, fn) {
      this._listeners[evt] = this._listeners[evt] || [];
      this._listeners[evt].push(fn);
    }
    getResponseHeader(name) {
      return name.toLowerCase() === 'content-type' ? 'application/json' : '';
    }
    open() {}
    setRequestHeader() {}
    send() {
      for (const fn of this._listeners.loadend || []) fn();
    }
  }
  const origOpenRef = MockXHR.prototype.open;
  const origSetHeaderRef = MockXHR.prototype.setRequestHeader;
  const origSendRef = MockXHR.prototype.send;
  const recorderWin = {
    location: { origin: 'http://mvc.inside.fpt.net' },
    XMLHttpRequest: MockXHR,
  };
  const rec = createNetworkRecorder(recorderWin, () => 'SGN123456');
  assert.equal(rec.start(), true);
  const xhr = new recorderWin.XMLHttpRequest();
  xhr.open('POST', '/contract/GetStatus?hd=SGN123456');
  xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
  xhr.setRequestHeader('Authorization', 'Bearer top-secret-jwt');
  xhr.setRequestHeader('Cookie', 'ASP.NET_SessionId=xyz');
  xhr.send('contract=SGN123456&password=123');

  const captured = rec.getEntries();
  assert.equal(captured.length, 1);
  assert.equal(captured[0].transport, 'xhr');
  assert.equal(captured[0].requestContentType, 'application/x-www-form-urlencoded');
  assert.equal('Authorization' in captured[0].requestHeaders, false);
  assert.equal('Cookie' in captured[0].requestHeaders, false);
  assert.equal(captured[0].requestSchema.contract, '<CONTRACT_ID>');
  assert.equal(captured[0].requestSchema.password, '[REDACTED]');

  assert.equal(rec.stop(), true);
  assert.equal(MockXHR.prototype.open, origOpenRef, 'Must restore original XHR.open');
  assert.equal(
    MockXHR.prototype.setRequestHeader,
    origSetHeaderRef,
    'Must restore original XHR.setRequestHeader'
  );
  assert.equal(MockXHR.prototype.send, origSendRef, 'Must restore original XHR.send');
  console.log('   OK: Inspector redaction, Classic ASP scan, XHR recorder & report tests passed.');

  console.log('6. Testing Inside live lookup parsers & HTML partial extraction...');
  assert.ok(INSIDE_ENDPOINTS.lookup && INSIDE_ENDPOINTS.lookup.detail.includes('/Contract/StatusNew/ViewReportDetail'));
  assert.ok(INSIDE_ENDPOINTS.reset_mac && INSIDE_ENDPOINTS.reset_mac.includes('/DSLLLine/ResetMAC/ChangeMAC'));
  assert.ok(
    INSIDE_ENDPOINTS.kill_session &&
      INSIDE_ENDPOINTS.kill_session.search &&
      INSIDE_ENDPOINTS.kill_session.search.includes('/KillSession/KillSession/SearchListForKillSession') &&
      INSIDE_ENDPOINTS.kill_session.delete &&
      INSIDE_ENDPOINTS.kill_session.delete.includes('/KillSession/KillSession/DeleteSession')
  );
  assert.ok(INSIDE_ENDPOINTS.reset_mac_box.list.includes('/Contract/IPTVReplaceMAC/ReplaceMAC/GetMacContract'));
  assert.ok(INSIDE_ENDPOINTS.reset_mac_box.update.includes('/Contract/IPTVReplaceMAC/ReplaceMAC/UpdateMAC'));
  assert.ok(INSIDE_ENDPOINTS.clear_osp.oltList.includes('/MonitorOLT/GetOLTList.asp'));
  assert.ok(INSIDE_ENDPOINTS.clear_osp.clearSerial.includes('/MonitorOLT/ClearSerial.asp'));
  assert.equal(INSIDE_ENDPOINTS.clear_osp.configDevice, undefined);

  const partialHtml =
    '<table><tr><th>IP WAN</th><td>118.70.1.2</td></tr><tr><th>IPNAT</th><td>Có</td></tr></table><script>alert(1)</script>';
  const pairs = extractHtmlTablePairs(partialHtml);
  assert.equal(pairs.length, 2);
  assert.deepEqual(pairs[0], { label: 'IP WAN', value: '118.70.1.2' });
  assert.deepEqual(pairs[1], { label: 'IPNAT', value: 'Có' });
  assert.equal(JSON.stringify(pairs).includes('alert(1)'), false);

  const parsedLookup = parseInsideLookupPayload({
    contractId: 'VTH011485',
    detailJson: {
      data: [
        {
          ID: 9876543,
          Name: 'vth_demo_user',
          FullName: 'Nguyen Van Test',
          StatusName: 'Bình thường',
          DesPromotion: 'KM 12T + 1',
          Address: '123 Duong So 1, P. Tan Phong, Q.7',
          MACAddress: 'AA:BB:CC:DD:EE:01',
        },
      ],
      msg: 'Success',
    },
    objectTypeJson: {
      data: {
        ObjId: 9876543,
        Contract: 'VTH011485',
        LoaiHinhC1: 'Cá nhân',
        LoaiHinhC2: 'Gia đình',
        DoiTuongKh: 'Hộ gia đình',
        GoiDv: 'Giga 300',
      },
      msg: 'Success',
    },
    deviceJson: { data: 'Modem Online', msg: 'Success' },
    radiusBool: true,
    infoJson: {
      data: {
        dtMain: [{ Warning: 'Không có cảnh báo', Phone: '0900000001' }],
        dtHiFPT: [{ Contract: 'VTH011485', Phone: '0900000001' }],
      },
    },
    connPartialHtml: partialHtml,
    sessionPartialHtml: '<table><tr><th>Phiên PPPoE</th><td>Online 2h</td></tr></table>',
  });

  assert.equal(parsedLookup.status, 'ok');
  assert.equal(parsedLookup.mode, 'live');
  assert.equal(parsedLookup.objID, 9876543);
  assert.equal(parsedLookup.accountName, 'vth_demo_user');
  const fieldMap = Object.fromEntries(parsedLookup.summaryFields.map((f) => [f.label, f.value]));
  assert.equal(fieldMap['Mã hợp đồng'], 'VTH011485');
  assert.equal(fieldMap['Gói cước'], 'Giga 300');
  assert.equal(fieldMap['Thiết bị / Modem'], 'Modem Online');
  assert.equal(fieldMap['Trạng thái Radius'], 'Có trên Radius');
  assert.equal(fieldMap['Địa chỉ lắp đặt'], '123 Duong So 1, P. Tan Phong, Q.7');
  assert.equal(parsedLookup.extraSections.length, 2);
  assert.equal(parsedLookup.extraSections[0].title, 'Thông số kết nối (Radius)');
  assert.equal(parsedLookup.extraSections[1].title, 'Phiên đang online (Radius)');
  assert.equal(parsedLookup.embeddedViews.length, 5);
  assert.deepEqual(
    parsedLookup.embeddedViews.map((v) => v.id),
    ['radius_params', 'radius_online', 'radius_errors', 'iptv', 'camera']
  );
  assert.deepEqual(
    parsedLookup.embeddedViews.map((v) => v.defaultOpen),
    [true, true, false, false, false]
  );
  assert.ok(parsedLookup.embeddedViews[0].url.includes('ObjID=9876543'));
  assert.ok(parsedLookup.embeddedViews[1].url.includes('query=vth_demo_user'));
  assert.ok(parsedLookup.embeddedViews[2].url.includes('query=vth_demo_user'));
  assert.ok(parsedLookup.embeddedViews[3].url.includes('objid=9876543'));
  assert.ok(parsedLookup.embeddedViews[4].url.includes('objid=9876543'));

  const numericAndFalseRadius = parseInsideLookupPayload({
    contractId: 'SGN123456',
    detailJson: { data: [{ ID: 123, Status: 1 }] },
    radiusBool: false,
  });
  const numMap = Object.fromEntries(numericAndFalseRadius.summaryFields.map((f) => [f.label, f.value]));
  assert.equal(numMap['Tình trạng HĐ'], 'Bình thường (1)');
  assert.equal('Trạng thái Radius' in numMap, false, 'Must omit misleading Offline label when radiusBool is false');
  console.log('   OK: Inside live lookup parsers passed.');

  console.log('7. Testing HTML & JS deep API hint extractors...');
  const sampleHtml = `
    <script src="/assets/jquery.min.js"></script>
    <script src="/static/js/app-radius.js?v=2"></script>
    <form method="POST" action="/DSLLLine/ResetMAC/Submit?token=secret123">
      <input type="text" id="txtContract" name="txtContract" value="SGN123456" />
      <button id="btnReset" onclick="resetNow('SGN123456')">Reset MAC</button>
    </form>
    <script>
      const ds = { transport: { read: { url: "/iptvinfo/GetListBox?token=secret123&objid=99" } } };
      $.post("/DSLLLine/ResetMAC/Execute", { contract: "SGN123456" });
    </script>
  `;
  const htmlHints = extractApiHintsFromHtml(sampleHtml, 'http://mvc.inside.fpt.net/iptvinfo/infobox', 'SGN123456');
  assert.deepEqual(htmlHints.scriptUrls, ['http://mvc.inside.fpt.net/static/js/app-radius.js']);
  assert.ok(
    htmlHints.apiHints.includes('/iptvinfo/GetListBox?token&objid'),
    'Must capture Kendo read URL with query param names only'
  );
  assert.ok(
    htmlHints.apiHints.includes('/DSLLLine/ResetMAC/Execute'),
    'Must capture $.post URL'
  );
  assert.equal(htmlHints.forms.length, 1);
  assert.equal(htmlHints.forms[0].actionPath, '/DSLLLine/ResetMAC/Submit');
  assert.equal(htmlHints.fields.length, 1);
  assert.equal(htmlHints.fields[0].name, 'txtContract');
  assert.equal(JSON.stringify(htmlHints).includes('secret123'), false, 'Must strip secret query values');
  assert.equal(JSON.stringify(htmlHints).includes('SGN123456'), false, 'Must redact contract ID & skip .value');

  const jsHints = extractApiHintsFromJs(
    'fetch("/api/v1/connection-parameters?ObjID=123&token=secret123"); axios.get("/api/v1/online-session");',
    'SGN123456'
  );
  assert.ok(jsHints.includes('/api/v1/connection-parameters?ObjID&token'));
  assert.ok(jsHints.includes('/api/v1/online-session'));
  assert.equal(JSON.stringify(jsHints).includes('secret123'), false);
  console.log('   OK: HTML & JS API hint extractors passed.');

  console.log('8. Testing AJAX signature & Left.Asp ops menu extractors...');
  const ajaxSampleHtml = `
    <select id="fSearchType" name="fSearchType">
      <option value="1">Số HĐ</option>
      <option value="2">Tên truy nhập</option>
    </select>
    <script>
      function ChangeSubmit() {
        $.ajax({
          type: 'POST',
          url: '/DSLLLine/ResetMAC/ChangeMAC?ObjID=' + objId,
          contentType: 'application/json; charset=utf-8',
          data: JSON.stringify({ ObjID: id, NewMAC: mac, secret: 'abc' })
        });
      }
      function DeleteSession() {
        $.post('/KillSession/KillSession/DeleteSession', { ObjID: x });
      }
    </script>
  `;
  const sigOut = extractAjaxSignaturesFromHtml(
    ajaxSampleHtml,
    'http://mvc.inside.fpt.net/DSLLLine/ResetMAC/',
    'SGN123456'
  );
  assert.equal(sigOut.ajaxCalls.length, 2);
  assert.equal(sigOut.ajaxCalls[0].fnHint, 'ChangeSubmit');
  assert.equal(sigOut.ajaxCalls[0].method, 'POST');
  assert.equal(sigOut.ajaxCalls[0].urlPath, '/DSLLLine/ResetMAC/ChangeMAC');
  assert.ok(sigOut.ajaxCalls[0].dataKeys.includes('ObjID'));
  assert.ok(sigOut.ajaxCalls[0].dataKeys.includes('NewMAC'));
  assert.equal(JSON.stringify(sigOut).includes("'abc'"), false, 'Must not leak data object literal values');
  assert.equal(sigOut.ajaxCalls[1].fnHint, 'DeleteSession');
  assert.equal(sigOut.ajaxCalls[1].method, 'POST');
  assert.equal(sigOut.ajaxCalls[1].urlPath, '/KillSession/KillSession/DeleteSession');
  assert.ok(sigOut.ajaxCalls[1].dataKeys.includes('ObjID'));
  assert.equal(sigOut.selects.length, 1);
  assert.equal(sigOut.selects[0].id, 'fSearchType');
  assert.deepEqual(sigOut.selects[0].options, [
    { value: '1', text: 'Số HĐ' },
    { value: '2', text: 'Tên truy nhập' },
  ]);

  const leftSample = `
    <a href="#" onclick="GoPage('http://mvc.inside.fpt.net/ClearOSP/Index?vUrl=secretVal', this); return false;">Clear OSP</a>
    <a href="#" onclick="GoPage('http://mvc.inside.fpt.net/Accounting/Bill', this); return false;">Hóa đơn</a>
  `;
  const leftOps = extractOpsMenuFromLeftAsp(leftSample, 'http://inside.fpt.net/Left.Asp');
  assert.equal(leftOps.length, 1);
  assert.equal(leftOps[0].text, 'Clear OSP');
  assert.equal(leftOps[0].targetOrigin, 'http://mvc.inside.fpt.net');
  assert.equal(leftOps[0].targetPath, '/ClearOSP/Index');
  assert.deepEqual(leftOps[0].targetQueryParamNames, ['vUrl']);
  assert.equal(JSON.stringify(leftOps).includes('secretVal'), false, 'Must never leak menu query values');
  console.log('   OK: AJAX signature & Left.Asp ops menu extractors passed.');

  console.log('9. Testing Inside live mutation response parser...');
  const mutOkJson = parseInsideMutationResponse({
    actionLabel: 'Kill Session',
    contractId: 'SGN123456',
    objID: 900000001,
    httpStatus: 200,
    responseText: JSON.stringify({ status: true, msg: 'Kill session thành công' }),
  });
  assert.equal(mutOkJson.status, 'ok');
  assert.equal(mutOkJson.title, 'Đã Kill Session cho SGN123456');
  assert.equal(mutOkJson.message, 'Kill session thành công');

  const mutFailJson = parseInsideMutationResponse({
    actionLabel: 'Reset MAC Modem',
    contractId: 'SGN123456',
    objID: 900000001,
    httpStatus: 200,
    responseText: JSON.stringify({ status: false, msg: 'Không tìm thấy phiên hợp lệ' }),
  });
  assert.equal(mutFailJson.status, 'error');
  assert.equal(mutFailJson.message, 'Không tìm thấy phiên hợp lệ');

  const mutFailText = parseInsideMutationResponse({
    actionLabel: 'Reset MAC Modem',
    contractId: 'SGN123456',
    objID: 900000001,
    httpStatus: 200,
    responseText: 'Lỗi hệ thống: Không có quyền thực hiện',
  });
  assert.equal(mutFailText.status, 'error');

  const mutOkPlain = parseInsideMutationResponse({
    actionLabel: 'Reset MAC Modem',
    contractId: 'SGN123456',
    objID: 900000001,
    httpStatus: 200,
    responseText: '"Cập nhật MAC thành công"',
    extraFields: [{ label: 'Chế độ Reset MAC', value: 'Xóa trắng MAC (NewMAC trống)' }],
  });
  assert.equal(mutOkPlain.status, 'ok');
  assert.equal(mutOkPlain.message, 'Cập nhật MAC thành công');

  const mutHttpErr = parseInsideMutationResponse({
    actionLabel: 'Kill Session',
    contractId: 'SGN123456',
    objID: 900000001,
    httpStatus: 500,
    responseText: 'Internal Server Error',
  });
  assert.equal(mutHttpErr.status, 'error');
  assert.ok(mutHttpErr.title.includes('500'));
  console.log('   OK: Inside live mutation response parser passed.');

  console.log('10. Testing sanitized inline scripts, form controls meta, and JS function extractors...');
  const sampleBoxOltHtml = `
    <script src="/Scripts/jquery.min.js"></script>
    <script src="/Scripts/jquery.isc.js"></script>
    <script src="/Functions/NetAdmin/PowerDSL/MonitorOLT/Library.js"></script>
    <input type="hidden" id="__VIEWSTATE" name="__VIEWSTATE" value="super-secret-viewstate" />
    <input type="hidden" id="fDeviceType" name="fDeviceType" value="GPON" />
    <select id="fOLT" name="fOLT" onchange="loadPort()">
      <option value="0">Tat ca</option>
      <option value="DEMO-OLT-01" selected>DEMO-OLT-01 (TP. HCM)</option>
      <option value="DEMO-OLT-02">DEMO-OLT-02</option>
    </select>
    <input type="checkbox" id="chkPort1" name="chkPort" class="pon-cb" value="0/1/1" onclick="togglePort(this)" />
    <script>
      function SaveSwapping() {
        const cfg = {
          contract: 'SGN123456',
          headers: { Authorization: 'Bearer top-secret-jwt' },
          password: 'pw123',
          contact: '0901234567',
          mail: 'tech@example.com',
          kendoTransport: { update: { url: '/Contract/IPTVReplaceMAC/SwappingMAC?token=secret123' } }
        };
        $.post('/Contract/IPTVReplaceMAC/SwappingMAC', cfg);
      }
      function ClearSerial() {
        var url = '/Functions/NetAdmin/PowerDSL/MonitorOLT/AjaxClearSerial.asp?contract=SGN123456';
        return url;
      }
    </script>
  `;

  const inlineScripts = extractInlineScriptsSanitized(sampleBoxOltHtml, 'SGN123456');
  assert.equal(inlineScripts.length, 1);
  const inlineCode = inlineScripts[0].code;
  assert.ok(inlineCode.includes('SaveSwapping'), 'Must preserve SaveSwapping function');
  assert.ok(inlineCode.includes('transport') || inlineCode.includes('SwappingMAC'), 'Must preserve Kendo transport update URL');
  assert.ok(inlineCode.includes('ClearSerial'), 'Must preserve ClearSerial function');
  assert.ok(inlineCode.includes('<CONTRACT_ID>'), 'Must replace contract ID with <CONTRACT_ID>');
  assert.equal(inlineCode.includes('SGN123456'), false, 'Must redact literal contract ID');
  assert.equal(inlineCode.includes('top-secret-jwt'), false, 'Must redact Bearer token');
  assert.equal(inlineCode.includes('secret123'), false, 'Must redact query token value');
  assert.equal(inlineCode.includes('pw123'), false, 'Must redact password literal');
  assert.equal(inlineCode.includes('0901234567'), false, 'Must redact mobile phone number');
  assert.equal(inlineCode.includes('tech@example.com'), false, 'Must redact email address');

  const controlsMeta = extractFormControlsMeta(sampleBoxOltHtml, 'SGN123456');
  assert.equal(controlsMeta.selects.length, 1);
  assert.equal(controlsMeta.selects[0].id, 'fOLT');
  assert.equal(controlsMeta.selects[0].onchange, 'loadPort()');
  assert.equal(controlsMeta.selects[0].optionCount, 3);
  assert.equal(controlsMeta.selects[0].selectedValue, 'DEMO-OLT-01');
  assert.equal(controlsMeta.selects[0].sampleOptions.length, 3);
  assert.equal(controlsMeta.selects[0].sampleOptions[1].selected, true);

  assert.equal(controlsMeta.checkboxes.length, 1);
  assert.equal(controlsMeta.checkboxes[0].value, '0/1/1');
  assert.equal(controlsMeta.checkboxes[0].onclick, 'togglePort(this)');

  const vsHidden = controlsMeta.hiddenInputs.find((h) => h.name === '__VIEWSTATE');
  const devHidden = controlsMeta.hiddenInputs.find((h) => h.name === 'fDeviceType');
  assert.equal(vsHidden.value, '[REDACTED]', 'Must redact __VIEWSTATE hidden input');
  assert.equal(devHidden.value, 'GPON', 'Must preserve safe fDeviceType hidden input');

  const externalJsSample = `
    function formatDate(d) { return String(d); }
    function ClearSerial(olt, portID) {
      $.post('/AjaxClear.asp?token=secret999', { olt: olt, portID: portID, contract: 'SGN123456' });
    }
    var loadPort = function(olt) {
      return '/ViewPortPON.Asp?fOLT=' + olt;
    };
    function unrelatedHelper() { return 42; }
  `;
  const matchedFns = extractMatchingFunctionsFromJs(externalJsSample, undefined, 'SGN123456');
  const fnNames = matchedFns.map((f) => f.name);
  assert.ok(fnNames.includes('ClearSerial'), 'Must extract ClearSerial function');
  assert.ok(fnNames.includes('loadPort'), 'Must extract var loadPort = function');
  assert.equal(fnNames.includes('formatDate'), false, 'Must ignore unrelated formatDate');
  assert.equal(fnNames.includes('unrelatedHelper'), false, 'Must ignore unrelatedHelper');
  const serializedFns = JSON.stringify(matchedFns);
  assert.equal(serializedFns.includes('secret999'), false, 'Must redact token in external JS');
  assert.equal(serializedFns.includes('SGN123456'), false, 'Must redact contract ID in external JS');

  const hintsWithIsc = extractApiHintsFromHtml(
    sampleBoxOltHtml,
    'http://inside.fpt.net/Functions/NetAdmin/PowerDSL/MonitorOLT/ViewPortPON.Asp',
    'SGN123456'
  );
  assert.equal(
    hintsWithIsc.scriptUrls.some((u) => u.includes('jquery.min.js')),
    false,
    'Must still skip jquery.min.js'
  );
  assert.ok(
    hintsWithIsc.scriptUrls.some((u) => u.includes('jquery.isc.js')),
    'Must keep FPT internal jquery.isc.js'
  );
  assert.ok(
    hintsWithIsc.scriptUrls.some((u) => u.includes('Library.js')),
    'Must keep MonitorOLT Library.js'
  );
  console.log('   OK: Sanitized inline scripts, form controls meta, and JS function extractors passed.');

  console.log('11. Testing Reset MAC Box & Clear OSP / MonitorOLT parsers and demo execution...');
  assert.equal(normalizeBoxMac(' aa:bb-cc 11:22:33 '), 'AABBCC112233');
  assert.equal(validateBoxNewMac('').valid, false);
  assert.equal(validateBoxNewMac('AABBCCDDEEFF').valid, true);
  assert.equal(validateBoxNewMac('FBOX12345678').valid, false, '12 chars starting with FBOX must fail');
  assert.equal(validateBoxNewMac('FBOX001122334455').valid, true);
  assert.equal(validateBoxNewMac('ABCD001122334455').valid, false, '16 chars without FBOX must fail');
  assert.equal(validateBoxNewMac('12345').valid, false);

  const boxOkRes = parseReplaceMacBoxResponse({
    contractId: 'SGN123456',
    oldMac: 'FBOXOLD123456789',
    newMac: 'AABBCCDDEEFF',
    idContract: '900000001',
    httpStatus: 200,
    responseText: JSON.stringify({ status: 9, msg: 'Thay thế MAC thành công!' }),
  });
  assert.equal(boxOkRes.status, 'ok');
  assert.equal(boxOkRes.message, 'Thay thế MAC thành công!');

  const boxFailZero = parseReplaceMacBoxResponse({
    contractId: 'SGN123456',
    oldMac: 'FBOXOLD123456789',
    newMac: 'AABBCCDDEEFF',
    httpStatus: 200,
    responseText: JSON.stringify({ status: 0, msg: 'Số hợp đồng chưa đúng...' }),
  });
  assert.equal(boxFailZero.status, 'error');

  const boxFailFive = parseReplaceMacBoxResponse({
    contractId: 'SGN123456',
    oldMac: 'FBOXOLD123456789',
    newMac: 'AABBCCDDEEFF',
    httpStatus: 200,
    responseText: JSON.stringify({
      status: 5,
      msg: 'Lỗi MAC cũ không thuộc HĐ hoặc HĐ đang bị khóa cước - ISC.',
    }),
  });
  assert.equal(boxFailFive.status, 'error');

  const parsedOlts = parseOltListResponse('0@Tat ca$101@DEMO-OLT-01GC16$102@DEMO-OLT-03GC14$103@DEMO-OLT-04GP08\n');
  assert.deepEqual(parsedOlts, [
    { id: '101', name: 'DEMO-OLT-01GC16' },
    { id: '102', name: 'DEMO-OLT-03GC14' },
    { id: '103', name: 'DEMO-OLT-04GP08' },
  ]);
  assert.equal(isExtendedPortOlt('DEMO-OLT-01GC16'), true);
  assert.equal(isExtendedPortOlt('DEMO-OLT-03GC14'), true);
  assert.equal(isExtendedPortOlt('DEMO-OLT-04GP08'), false);

  const monitorHtmlSample = `
    <select id="fLocationID" name="fLocationID" onchange="ChangeLocationID()">
      <option value="0">Tat ca</option>
      <option value="64">SGN - Khu vuc mau
      <option value="4">HCM - Ho Chi Minh</option>
    </select>
    <script>SetCurrentOption(document.forms[0].fLocationID, '64');</script>
  `;
  const parsedLocs = parseLocationsFromMonitorHtml(monitorHtmlSample);
  assert.equal(parsedLocs.defaultLocationId, '64');
  assert.equal(parsedLocs.locations.length, 2);
  assert.equal(parsedLocs.locations[0].selected, true);
  assert.equal(parsedLocs.locations[1].name, 'HCM - Ho Chi Minh');

  const viewportHtmlSample = `
    <ul>
      <li><input type="checkbox" class="checkbox" value="1" /><span>Port 1</span></li>
      <li class="type2"><input type="checkbox" class="checkbox" value="9" /><span>Port 9</span></li>
    </ul>
  `;
  const parsedPorts = parseOltPortsFromHtml(viewportHtmlSample);
  assert.deepEqual(parsedPorts, [
    { value: '1', label: 'Port 1', isType2: false },
    { value: '9', label: 'Port 9', isType2: true },
  ]);

  const fallbackPorts = parseOltPortsFromHtml('<div>no checkboxes</div>');
  assert.equal(fallbackPorts.length, 16);
  assert.equal(fallbackPorts[0].isType2, false);
  assert.equal(fallbackPorts[8].isType2, true);

  const alertHtml = `<script>alert('Clear serial port 1,2 thanh cong!');</script><table><tr><th>OLT</th><td>DEMO-OLT-01GC16</td></tr></table>`;
  assert.deepEqual(extractJsAlertMessages(alertHtml), ['Clear serial port 1,2 thanh cong!']);

  const clearOk = parseClearSerialResponse({
    mode: 'clear_serial',
    contractId: '',
    oltId: '101',
    oltName: 'DEMO-OLT-01GC16',
    portsCsv: '1,2',
    httpStatus: 200,
    responseText: alertHtml,
    sourceUrl: 'http://inside.fpt.net/Functions/NetAdmin/PowerDSL/MonitorOLT/ViewPortPON.Asp?fLocationID=64&fOLT=101',
  });
  assert.equal(clearOk.status, 'ok');
  assert.equal(clearOk.message, 'Clear serial port 1,2 thanh cong!');
  assert.equal(clearOk.extraSections.length, 1);

  const clearErr = parseClearSerialResponse({
    mode: 'clear_serial',
    oltId: '101',
    oltName: 'DEMO-OLT-01GC16',
    portsCsv: '1',
    httpStatus: 200,
    responseText: `<script>alert('Ban chua chon Port hoac loi ket noi OLT');</script>`,
  });
  assert.equal(clearErr.status, 'error');

  const demoClearNoContract = await runInsideAction('clear_osp', '', {
    forceDemo: true,
    oltId: '101',
    oltName: 'DEMO-OLT-01GC16',
    ports: ['1', '2'],
  });
  assert.equal(demoClearNoContract.status, 'ok', 'Clear OSP must work without Contract ID');
  assert.equal(demoClearNoContract.mode, 'demo');
  assert.ok(demoClearNoContract.title.includes('Clear Serial'));
  assert.ok(demoClearNoContract.title.includes('DEMO-OLT-01GC16'));
  console.log('   OK: Reset MAC Box & Clear OSP parsers and demo execution passed.');

  console.log('12. Testing Reset MAC Modem prefill, Box history logs, and Next.js chunk scan helpers...');
  assert.match(formatInsideTimestamp('/Date(1732345678000+0700)/'), /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}$/);
  assert.equal(formatInsideTimestamp('23/11/2026 09:00'), '23/11/2026 09:00');

  const logItemsBare = parseBoxMacLogItems([
    {
      OldMAC: 'FBOXOLD123456789',
      NewMAC: 'AABBCCDDEEFF',
      CreateDate: '/Date(1732345678000)/',
      CreateBy: 'ktv.test',
      Note: 'Đổi Box hỏng',
      Contract: 'SGN123456',
      FullName: 'Nguyen Van A',
      Phone: '0901234567',
      BranchCode: 'SGN',
    },
  ]);
  assert.equal(logItemsBare.length, 1);
  assert.equal(logItemsBare[0].oldMac, 'FBOXOLD123456789');
  assert.equal(logItemsBare[0].newMac, 'AABBCCDDEEFF');
  assert.match(logItemsBare[0].time, /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}$/);
  assert.equal(logItemsBare[0].actor, 'ktv.test');
  assert.equal(logItemsBare[0].note, 'Đổi Box hỏng');
  assert.equal(logItemsBare[0].extraFields.some((f) => f.label === 'BranchCode'), true);
  assert.equal(JSON.stringify(logItemsBare).includes('Nguyen Van A'), false, 'Must skip FullName PII');
  assert.equal(JSON.stringify(logItemsBare).includes('0901234567'), false, 'Must skip Phone PII');

  const logItemsWrapped = parseBoxMacLogItems({
    data: [{ old_mac: 'AA11', macNew: 'BB22', CreatedDate: '20/11/2026', User: 'admin' }],
  });
  assert.equal(logItemsWrapped.length, 1);
  assert.equal(logItemsWrapped[0].oldMac, 'AA11');
  assert.equal(logItemsWrapped[0].newMac, 'BB22');

  const demoModemInfo = await fetchInsideModemInfo('SGN123456', { forceDemo: true });
  assert.equal(demoModemInfo.status, 'ok');
  assert.equal(demoModemInfo.macAddress, 'A4:2B:8C:10:9E:4F');
  assert.ok(demoModemInfo.objID);

  const demoBoxLogs = await fetchInsideBoxMacLogs('SGN123456', { forceDemo: true });
  assert.equal(demoBoxLogs.status, 'ok');
  assert.ok(demoBoxLogs.logs.length >= 2);

  const nextHtmlSample = `
    <script>self.__next_f.push([1,"I[123,[\\"static\\/chunks\\/app\\/public\\/partial\\/connection-parameters\\/page-71e93fd835ecb778.js\\"]]"])</script>
    <script src="/_next/static/chunks/app/public/partial/online-session/page-abc12345.js"></script>
  `;
  const chunkUrls = extractNextAppChunkUrls(
    nextHtmlSample,
    'http://radius-portal.fpt.net/public/partial/connection-parameters?ObjID=123'
  );
  assert.deepEqual(chunkUrls, [
    'http://radius-portal.fpt.net/_next/static/chunks/app/public/partial/connection-parameters/page-71e93fd835ecb778.js',
    'http://radius-portal.fpt.net/_next/static/chunks/app/public/partial/online-session/page-abc12345.js',
  ]);

  const radiusChunkJs = `
    const s = () => fetch("https://radius-api.fpt.net/api/v1/connection-parameters?ObjID=" + e + "&token=topSecretVal", { headers: { Authorization: "Bearer secretJwt" } });
    function parseOlt() { return { oltName: "DEMO-OLT-01GC16", slot: 0, port: 5, contract: "SGN123456" }; }
  `;
  const jsContexts = extractCodeContextsFromJs(radiusChunkJs, undefined, 'SGN123456');
  assert.ok(jsContexts.length >= 1);
  const ctxJoined = jsContexts.join('\n');
  assert.ok(ctxJoined.includes('connection-parameters'));
  assert.equal(ctxJoined.includes('topSecretVal'), false, 'Must redact query token');
  assert.equal(ctxJoined.includes('secretJwt'), false, 'Must redact Bearer token');
  assert.equal(ctxJoined.includes('SGN123456'), false, 'Must redact contract ID');
  console.log('   OK: Modem prefill, Box history logs, and Next.js chunk helpers passed.');

  console.log('13. Testing Kill Session live rows, exact Box history schema, and Radius OLT auto-detect...');
  assert.deepEqual(parseKillSessionRows(null), []);
  const killRowsBare = parseKillSessionRows([
    {
      Date: '/Date(1795407390000)/',
      Name: 'demo-sgn123456',
      NASName: 'DEMO-BRAS-01',
      IPAddress: '10.0.0.100',
      CallerID: 'A4:2B:8C:10:9E:4F',
      ObjID: 900000001,
    },
  ]);
  assert.equal(killRowsBare.length, 1);
  assert.equal(killRowsBare[0].objID, '900000001');
  assert.equal(killRowsBare[0].ipAddress, '10.0.0.100');
  assert.equal(killRowsBare[0].nasName, 'DEMO-BRAS-01');
  assert.equal(killRowsBare[0].name, 'demo-sgn123456');
  assert.equal(killRowsBare[0].callerId, 'A4:2B:8C:10:9E:4F');
  assert.ok(killRowsBare[0].date.includes('/'));

  const killRowsWrapped = parseKillSessionRows({
    data: [{ ObjID: '9988', IPAddress: '10.1.2.3', NASName: 'BRAS-01' }],
  });
  assert.equal(killRowsWrapped.length, 1);
  assert.equal(killRowsWrapped[0].objID, '9988');

  const demoSessions = await fetchInsideOnlineSessions('SGN123456', { forceDemo: true });
  assert.equal(demoSessions.status, 'ok');
  assert.ok(demoSessions.sessions.length >= 1);
  assert.ok(demoSessions.sessions[0].ipAddress);

  const numOk = parseInsideMutationResponse({
    actionLabel: 'Kill session',
    contractId: 'SGN123456',
    httpStatus: 200,
    responseText: '1',
  });
  assert.equal(numOk.status, 'ok');
  const numErr = parseInsideMutationResponse({
    actionLabel: 'Kill session',
    contractId: 'SGN123456',
    httpStatus: 200,
    responseText: '0',
  });
  assert.equal(numErr.status, 'error');

  const exactBoxLogs = parseBoxMacLogItems([
    {
      ID: 101,
      ObjID: 900001001,
      Contract: 'SGN123456',
      OldMAC: 'C894D2B746C4',
      NewMAC: 'D46195A06E41',
      ModifyDate: '/Date(1732345678000)/',
      ModifyBy: 'ktv.mau01',
      OldBoxType: 12,
      NewBoxType: 14,
      OldBoxType_Name: 'FPT Play Box S550',
      NewBoxType_Name: 'FPT Play Box 650',
    },
  ]);
  assert.equal(exactBoxLogs.length, 1);
  assert.equal(exactBoxLogs[0].oldMac, 'C894D2B746C4');
  assert.equal(exactBoxLogs[0].newMac, 'D46195A06E41');
  assert.equal(exactBoxLogs[0].actor, 'ktv.mau01');
  assert.equal(exactBoxLogs[0].oldBoxType, 'FPT Play Box S550');
  assert.equal(exactBoxLogs[0].newBoxType, 'FPT Play Box 650');
  assert.equal(exactBoxLogs[0].extraFields.length, 0, 'BoxType fields must not duplicate into extraFields');

  const parsedSpaced = parseRadiusOltFromText(
    'OLT / SLOT / PORT / ONU DEMO-OLT-01GC16 [S:0 / P:5 / O:79] IP OLT 10.0.0.10'
  );
  assert.deepEqual(parsedSpaced, {
    oltPop: 'DEMO-OLT-01GC16',
    slot: '0',
    port: '5',
    onu: '79',
    ipOlt: '10.0.0.10',
  });

  const parsedGlued = parseRadiusOltFromText(
    'OLT / SLOT / PORT / ONUDEMOOLT01GC16 [S:0 / P: - / O:79]'
  );
  assert.deepEqual(parsedGlued, {
    oltPop: 'DEMOOLT01GC16',
    slot: '0',
    port: '',
    onu: '79',
    ipOlt: '',
  });
  assert.equal(parseRadiusOltFromText('Khong co thong tin OLT'), null);

  const sampleOltList = [
    { id: '101', name: 'DEMO-OLT-01GC16' },
    { id: '102', name: 'DEMO-OLT-03GC14 - Khu B' },
  ];
  assert.deepEqual(findMatchingOltOption(sampleOltList, 'DEMO-OLT-01GC16'), {
    id: '101',
    name: 'DEMO-OLT-01GC16',
  });
  assert.deepEqual(findMatchingOltOption(sampleOltList, 'DEMO-OLT-03GC14'), {
    id: '102',
    name: 'DEMO-OLT-03GC14 - Khu B',
  });
  assert.equal(findMatchingOltOption(sampleOltList, 'UNKNOWNOLT99'), null);

  setInsideOltHint('900001001', parsedSpaced);
  const cachedOltHint = getInsideOltHint('900001001');
  assert.equal(cachedOltHint.oltPop, 'DEMO-OLT-01GC16');
  assert.equal(cachedOltHint.port, '5');
  assert.equal(getInsideOltHint('999999999'), null);

  assert.equal(
    isSameOltDetectedInfo(
      { objId: '900001001', oltPop: 'DEMO-OLT-02GC16', slot: '0', port: '8', onu: '94', ipOlt: '10.0.0.74' },
      { objId: '900001001', oltPop: 'demo-olt-02gc16 ', slot: '0', port: '8', onu: '94', ipOlt: ' 10.0.0.74' }
    ),
    true
  );
  assert.equal(
    isSameOltDetectedInfo(
      { objId: '900001001', oltPop: 'DEMO-OLT-02GC16', slot: '0', port: '8', onu: '94', ipOlt: '10.0.0.74' },
      { objId: '900001001', oltPop: 'DEMO-OLT-02GC16', slot: '0', port: '9', onu: '94', ipOlt: '10.0.0.74' }
    ),
    false
  );
  assert.equal(
    isSameOltDetectedInfo(
      { objId: '900001001', oltPop: 'DEMO-OLT-02GC16', slot: '0', port: '8', onu: '94', ipOlt: '' },
      { objId: '900001001', oltPop: 'DEMO-OLT-02GC16', slot: '0', port: '8', onu: '94', ipOlt: '10.0.0.74' }
    ),
    false
  );
  assert.equal(
    isSameOltDetectedInfo(
      { objId: '900001001', oltPop: 'DEMO-OLT-02GC16', slot: '0', port: '8', onu: '94', ipOlt: '10.0.0.74' },
      { objId: '900001001', oltPop: 'DEMO-OLT-01GC16', slot: '0', port: '8', onu: '94', ipOlt: '10.0.0.74' }
    ),
    false
  );
  assert.equal(
    isSameOltDetectedInfo(null, { objId: '900001001', oltPop: 'DEMO-OLT-02GC16' }),
    false
  );

  assert.ok(userscriptContent.includes('isSameOltDetectedInfo'), 'Bundle must include isSameOltDetectedInfo');
  assert.ok(userscriptContent.includes('renderConfirm'), 'Bundle must include isolated renderConfirm');
  assert.ok(userscriptContent.includes('data-ri-slot'), 'Bundle must include persistent Clear OSP slots');
  assert.ok(userscriptContent.includes('oltConnManualOpen'), 'Bundle must include oltConnManualOpen');
  console.log('   OK: Kill Session rows, Box history schema, and Radius OLT auto-detect passed.');

  console.log('14. Testing port.fpt.net / mvcport.fpt.net FTTH NEW adapter & parsers...');
  assert.equal(PORTALS.port.status, 'priority');
  assert.equal(PORTALS.port.url, 'http://port.fpt.net/');
  assert.ok(
    PORTALS.port.sessionCheckUrl &&
      PORTALS.port.sessionCheckUrl.includes('/ftth_newport/contract/index'),
    'PORTALS.port.sessionCheckUrl must check mvcport contract index'
  );
  assert.ok(
    Array.isArray(PORTALS.port.hosts) &&
      PORTALS.port.hosts.includes('port.fpt.net') &&
      PORTALS.port.hosts.includes('mvcport.fpt.net'),
    'PORTALS.port.hosts must include port.fpt.net and mvcport.fpt.net'
  );
  assert.ok(
    PORT_ENDPOINTS.search.includes('/FTTH_NewPort/Contract/Index_Search') &&
      PORT_ENDPOINTS.insertContract.includes('/FTTH_NewPort/Contract/InsertContract') &&
      PORT_ENDPOINTS.updateContract.includes('/FTTH_NewPort/Contract/Insert_UpdateContact') &&
      PORT_ENDPOINTS.loadData.includes('/FTTH_NewPort/Contract/LoadData') &&
      PORT_ENDPOINTS.loadPort.includes('/Contract/Load_PortContract') &&
      PORT_ENDPOINTS.loadPortHistory.includes('/FTTH_NewPort/Contract/LoadPortHistoryList'),
    'PORT_ENDPOINTS must declare all live FTTH NEW endpoints'
  );
  assert.equal(
    decodeHtmlEntities('&#272;&#227; thu h&#7891;i port &amp; kiểm tra'),
    'Đã thu hồi port & kiểm tra'
  );
  assert.deepEqual(parseDropdownOptions([{ Value: '35', Text: 'SGN - TP. H&#7891; Ch&#237; Minh' }]), [
    { value: '35', label: 'SGN - TP. Hồ Chí Minh' },
  ]);

  const sampleLibJs = `
    function Load_ConnectingBox_ByName_DeployCapacity(NamePOp, type, status, htmlcontroller) {
      $.ajax({
        url: "/Location/Load_ConnectingBox_ByName_DeployCapacity",
        type: "POST",
        data: { popName: NamePOp, type: Number(type), isCheck: Number(status) }
      });
    }
  `;
  const conboxSpecs = parseConboxParamsFromLibJs(sampleLibJs);
  assert.deepEqual(conboxSpecs, [
    { key: 'popName', argIndex: 0 },
    { key: 'type', argIndex: 1 },
    { key: 'isCheck', argIndex: 2 },
  ]);

  const sampleInsertHtml = `
    <input type="hidden" id="h_id" value="900002002" />
    <input type="hidden" id="h_typeContract" value="3" />
    <input type="hidden" id="h_status" value="6" />
    <input type="hidden" id="h_valueStatusPort" value="2" />
    <select id="cbo_typeContract">
      <option value="3" selected>FTTH_New</option>
      <option value="5">FTTH_NEW LeaseLine</option>
    </select>
    <select id="cbo_Status">
      <option value="1">B&#236;nh th&#432;&#7901;ng</option>
      <option value="6" selected>&#272;&#227; thu h&#7891;i port</option>
    </select>
    <select id="cbo_statusPort">
      <option value="1">Bình thường</option>
      <option value="2" selected>Thu hồi port</option>
      <option value="3">Cấp lại port</option>
    </select>
    <input id="txtContact" value="SGN654321" />
    <input id="txtCustomer" value="Nguy&#7877;n V&#259;n M&#7851;u" />
    <input id="txtHomePhone" value="0900000001" />
    <input id="txtTelephone" value="0280000002" />
    <input id="txtCardNumber" value="1" />
    <input id="txtLocalType" value="188" />
    <input id="txtUpdateCreate" value="11/23/2026 11:38:42 AM" />
    <textarea id="txtDescription">Ghi ch&#250; m&#7851;u</textarea>
    <div id="dvTSTC"><lable><b>DEMO-POP-01 • Port 04</b></lable></div>
    <div id="dvPC"><lable>OLT PON 0/8</lable></div>
  `;
  const parsedDetail = parsePortContractDetailHtml(sampleInsertHtml);
  assert.equal(parsedDetail.id, '900002002');
  assert.equal(parsedDetail.customer, 'Nguyễn Văn Mẫu');
  assert.equal(parsedDetail.handphone, '0900000001', 'handphone must map from #txtHomePhone');
  assert.equal(parsedDetail.telephone, '0280000002', 'telephone must map from #txtTelephone');
  assert.equal(parsedDetail.status, '6');
  assert.equal(parsedDetail.statusLabel, 'Đã thu hồi port');
  assert.equal(parsedDetail.releaseStatusPortValue, '2');
  assert.equal(parsedDetail.reassignStatusPortValue, '3');
  assert.equal(parsedDetail.updateDate, '11/23/2026 11:38:42 AM');
  assert.equal(parsedDetail.description, 'Ghi chú mẫu');
  assert.equal(parsedDetail.tstc, 'DEMO-POP-01 • Port 04');
  assert.equal(parsedDetail.pc, 'OLT PON 0/8');

  const rawPortHtml =
    '<label><input type="radio" id="radPort" value="91" disabled /> Port 01</label>' +
    '<label><input type="radio" id="radPort" value="92" /> Port 02</label>';
  const slotsRaw = parsePortOptionsFromHtml(rawPortHtml);
  const slotsJsonStr = parsePortOptionsFromHtml(JSON.stringify(rawPortHtml));
  assert.equal(slotsRaw.length, 2);
  assert.deepEqual(slotsRaw[0], { portID: '91', port: 'Port 01', disabled: true, checked: false });
  assert.deepEqual(slotsRaw[1], { portID: '92', port: 'Port 02', disabled: false, checked: false });
  assert.deepEqual(slotsJsonStr, slotsRaw);

  const histRows = parsePortHistoryRows([
    { STT: 1, ActionDate: '11/23/2026', CreateBy: 'ktv.mau01', Port: 'Port 02', IP: '10.0.0.1', Action: 'Thu hồi', ContractName: 'SGN654321', Data: 'OK' },
  ]);
  assert.equal(histRows.length, 1);
  assert.equal(histRows[0].createBy, 'ktv.mau01');
  assert.equal(histRows[0].port, 'Port 02');

  const mutOk = parsePortMutationResponse(
    JSON.stringify(['1', 'Cập nhật thành công', 'DEMO-POP-01 • P02', 'OLT 0/8']),
    'Đổi Port',
    'SGN654321'
  );
  assert.equal(mutOk.status, 'ok');
  assert.equal(mutOk.tstc, 'DEMO-POP-01 • P02');
  const mutErr = parsePortMutationResponse(
    JSON.stringify(['2', 'Port đang được sử dụng']),
    'Cấp Port',
    'SGN654321'
  );
  assert.equal(mutErr.status, 'error');

  const demoPortCtx = await fetchPortContractContext('SGN654321', { forceDemo: true });
  assert.equal(demoPortCtx.status, 'ok');
  assert.ok(demoPortCtx.locations.length >= 1);
  const demoSlots = await fetchPortSlotList('55101', { forceDemo: true });
  assert.ok(demoSlots.slots.some((s) => !s.disabled) && demoSlots.slots.some((s) => s.disabled));
  const demoHistory = await fetchPortHistory({ pointName: 'DEMO-POP-01-SPL-01', forceDemo: true });
  assert.ok(demoHistory.rows.length >= 1);
  const portLookup = await runPortAction('lookup_port', ' sgn123456 ');
  assert.equal(portLookup.status, 'ok');
  assert.equal(portLookup.mode, 'demo');
  assert.ok(
    portLookup.summaryFields.some(
      (f) => f.label === 'Mã hợp đồng' && f.value === 'SGN123456'
    ),
    'Port lookup demo result must include normalized Mã hợp đồng'
  );
  assert.equal((await runPortAction('lookup_port', '')).status, 'validation_error');
  assert.equal((await runPortAction('unknown', 'SGN123456')).status, 'error');
  assert.equal((await runPortAction('assign_port', 'SGN123456')).status, 'ok');
  assert.equal((await runPortAction('release_port', 'SGN123456')).status, 'ok');
  const routedLookup = await executePortalAction('port', 'lookup_port', 'sgn123456');
  assert.ok(
    routedLookup.title.includes('Thông tin Port'),
    'executePortalAction must route port portal to port adapter'
  );
  assert.ok(userscriptContent.includes('runPortAction'), 'Userscript bundle must include runPortAction');
  assert.ok(userscriptContent.includes('mvcport.fpt.net'), 'Userscript bundle must include mvcport.fpt.net');
  assert.ok(userscriptContent.includes('matchedPortalId'), 'Userscript bundle must include host auto-detection');
  assert.ok(userscriptContent.includes('handlePortDeepScan'), 'Userscript bundle must include handlePortDeepScan');
  assert.ok(userscriptContent.includes('port_ftth_new_v2'), 'Userscript bundle must include port_ftth_new_v2');
  assert.ok(userscriptContent.includes('/ftth_newport/contract/index'), 'Userscript bundle must target /ftth_newport/contract/index');
  assert.ok(userscriptContent.includes('/FTTH_NewPort/Contract/Insert'), 'Userscript bundle must target /FTTH_NewPort/Contract/Insert');
  assert.ok(userscriptContent.includes('readMvcPortTokenFromCookie'), 'Userscript bundle must include readMvcPortTokenFromCookie');

  const portHtmlSample = `
    <html>
      <head><title>Quan ly Port SGN123456</title></head>
      <frameset>
        <frame id="leftFrame" name="left" src="Left.asp?token=secret123">
      </frameset>
      <body>
        <iframe id="ftthNew" name="main" src="http://mvcport.fpt.net/FTTH/Index?hd=SGN123456"></iframe>
        <a href="/Port/View?id=1" onclick="GoPage('/Port/Assign?token=abc')">Cấp Port SGN123456</a>
        <a href="mailto:a@b.c">mail</a>
      </body>
    </html>
  `;
  const portParsed = extractFramesAndLinksFromHtml(portHtmlSample, 'http://port.fpt.net/', 'SGN123456');
  assert.equal(portParsed.title, 'Quan ly Port <CONTRACT_ID>');
  assert.equal(portParsed.frames.length, 2);
  assert.equal(portParsed.frames[0].origin, 'http://port.fpt.net');
  assert.equal(portParsed.frames[0].pathname, '/Left.asp');
  assert.deepEqual(portParsed.frames[0].queryParamNames, ['token']);
  assert.equal(portParsed.frames[1].origin, 'http://mvcport.fpt.net');
  assert.equal(portParsed.frames[1].pathname, '/FTTH/Index');
  assert.deepEqual(portParsed.frames[1].queryParamNames, ['hd']);
  assert.equal(portParsed.links.length, 1);
  assert.equal(portParsed.links[0].pathname, '/Port/Assign');
  assert.equal(portParsed.links[0].text, 'Cấp Port <CONTRACT_ID>');
  assert.deepEqual(portParsed.links[0].queryParamNames, ['token']);
  const portSerialized = JSON.stringify(portParsed);
  assert.equal(portSerialized.includes('secret123'), false, 'Must strip frame query value');
  assert.equal(portSerialized.includes('SGN123456'), false, 'Must redact contract token');
  assert.equal(portSerialized.includes('abc'), false, 'Must strip link query value');

  const validMvcHtmlWithInlineError =
    '<html><body><input id="h_id" value="900002002" />' +
    '<script>Message("Hết thời gian làm việc. Vui lòng Refesh (hoặc F5) lại trang để tiếp tục", "Thông báo");</' +
    'script></body></html>';
  assert.equal(
    detectPortSessionExpired(
      {
        status: 200,
        finalUrl: 'http://mvcport.fpt.net/FTTH_NewPort/Contract/Insert/900002002',
        responseText: validMvcHtmlWithInlineError,
      },
      'http://mvcport.fpt.net/FTTH_NewPort/Contract/Insert/900002002'
    ).expired,
    false,
    'Valid mvcport HTML containing dormant inline JS timeout message must not flag expired'
  );
  assert.equal(
    detectPortSessionExpired(
      {
        status: 200,
        finalUrl: 'http://mvcport.fpt.net/FTTH_NewPort/Contract/Index_Search',
        responseText: '"Hết thời gian làm việc. Vui lòng Refesh"',
      },
      'http://mvcport.fpt.net/FTTH_NewPort/Contract/Index_Search'
    ).expired,
    true,
    'Short non-HTML timeout text response must flag expired'
  );
  assert.equal(
    detectPortSessionExpired(
      {
        status: 200,
        finalUrl: 'http://port.fpt.net/LoginPage.aspx',
        responseText: '<html></html>',
      },
      'http://mvcport.fpt.net/ftth_newport/contract/index'
    ).expired,
    true,
    'Redirect to LoginPage.aspx must flag expired'
  );
  assert.equal(
    detectPortSessionExpired(
      {
        status: 401,
        finalUrl: 'http://mvcport.fpt.net/Location/LocationID',
        responseText: '',
      },
      'http://mvcport.fpt.net/Location/LocationID'
    ).expired,
    true,
    'HTTP 401 on mvcport must flag expired'
  );
  assert.equal(
    detectPortSessionExpired(
      {
        status: 403,
        finalUrl: 'http://mvcport.fpt.net/Location/LocationID',
        responseText: '',
      },
      'http://mvcport.fpt.net/Location/LocationID'
    ).expired,
    true,
    'HTTP 403 on mvcport must flag expired'
  );
  assert.equal(
    detectIamRedirect({
      status: 200,
      finalUrl: 'http://port.fpt.net/LoginPage.aspx',
      requestedUrl: 'http://mvcport.fpt.net/ftth_newport/contract/index',
      responseText: '<html></html>',
    }).expired,
    true,
    'detectIamRedirect must flag redirect to /LoginPage.aspx'
  );
  assert.equal(
    parseMvcPortTokenFromCookieString('MVCPORT_COOKIE_V2_PROD=1; MVCPORT_TOKEN=oldTok; MVCPORT_TOKEN_PROD=new%2BTok'),
    'new+Tok'
  );
  assert.equal(
    parseMvcPortTokenFromCookieString('MVCPORT_COOKIE_V2=1; MVCPORT_TOKEN=legacyTok'),
    'legacyTok'
  );
  assert.equal(
    extractMvcPortTokenFromText('<a href="http://mvcport.fpt.net/ftth_newport/contract/index?Token=abc%2B123&x=1">Tìm kiếm</a>'),
    'abc+123'
  );
  assert.equal(
    extractMvcPortTokenFromText('<a href="http://other.fpt.net/?Token=shouldIgnore">x</a>'),
    ''
  );
  assert.equal(typeof buildPortUrl, 'function');
  assert.ok(userscriptContent.includes('looksHtmlPage'), 'Userscript bundle must include looksHtmlPage');
  assert.ok(
    userscriptContent.includes('parseMvcPortTokenFromCookieString'),
    'Userscript bundle must include parseMvcPortTokenFromCookieString'
  );
  assert.equal(
    PORT_ENDPOINTS.portIndexPage,
    'http://port.fpt.net/Index.aspx',
    'PORT_ENDPOINTS.portIndexPage must point to port.fpt.net/Index.aspx'
  );
  assert.equal(
    extractMvcPortTokenFromText(
      '<frame name="leftFrame" src="LeftMenu.aspx?mvct=tok%2B123%3D&amp;mvcu=http://mvcport.fpt.net" />'
    ),
    'tok+123='
  );
  assert.equal(
    extractMvcPortTokenFromText(
      '<a href="http://mvcport.fpt.net/ftth_newport/contract/index?a=1&amp;Token=abc%2Bxyz">Tìm kiếm</a>'
    ),
    'abc+xyz'
  );
  assert.equal(
    extractMvcPortTokenFromText('LeftMenu.aspx?mvcu=1&mvct=raw+plus=='),
    'raw+plus==',
    'Literal + in mvct token must be preserved without turning into space'
  );

  let calledMenuActionId = null;
  const mockPortTopWin = {
    top: {
      frames: [
        {
          name: 'leftFrame',
          location: { pathname: '/LeftMenu.aspx' },
          Action(id) {
            calledMenuActionId = id;
          },
        },
      ],
    },
  };
  assert.equal(
    triggerPortFtthMenuAction(mockPortTopWin),
    true,
    'triggerPortFtthMenuAction must find leftFrame and invoke Action(1322)'
  );
  assert.equal(calledMenuActionId, 1322);
  assert.equal(
    triggerPortFtthMenuAction({ top: { frames: [{ name: 'mainFrame', location: { pathname: '/Default1.aspx' } }] } }),
    false,
    'triggerPortFtthMenuAction must return false when leftFrame is missing'
  );
  assert.equal(
    (await bootstrapMvcPortSession()).ok,
    false,
    'bootstrapMvcPortSession must return { ok: false } in preview/Node env without throwing'
  );
  assert.ok(
    userscriptContent.includes('bootstrapMvcPortSession'),
    'Userscript bundle must include bootstrapMvcPortSession'
  );
  assert.ok(
    userscriptContent.includes('triggerPortFtthMenuAction'),
    'Userscript bundle must include triggerPortFtthMenuAction'
  );
  assert.ok(
    userscriptContent.toLowerCase().includes('leftmenu.aspx'),
    'Userscript bundle must reference LeftMenu.aspx'
  );

  const loggedInPortIndexHtml =
    '<html><head><title>Đăng nhập Hệ Thống Port</title></head>' +
    '<frameset cols="200,*">' +
    '<frame name="leftFrame" src="LeftMenu.aspx?mvct=tok%2B123&amp;mvcu=1" />' +
    '<frame name="mainFrame" src="Default1.aspx" />' +
    '</frameset></html>';
  assert.equal(
    detectIamRedirect({
      status: 200,
      finalUrl: 'http://port.fpt.net/Index.aspx',
      requestedUrl: 'http://port.fpt.net/Index.aspx',
      responseText: loggedInPortIndexHtml,
    }).expired,
    false,
    'Logged-in port.fpt.net/Index.aspx frameset with title "Đăng nhập Hệ Thống Port" must not trigger IAM expired'
  );
  assert.equal(
    detectPortSessionExpired(
      {
        status: 200,
        finalUrl: 'http://port.fpt.net/Index.aspx',
        responseText: loggedInPortIndexHtml,
      },
      'http://port.fpt.net/Index.aspx'
    ).expired,
    false,
    'detectPortSessionExpired must not flag logged-in port.fpt.net/Index.aspx frameset as expired'
  );
  assert.equal(
    detectIamRedirect({
      status: 200,
      finalUrl: 'http://port.fpt.net/Other.aspx',
      requestedUrl: 'http://port.fpt.net/Other.aspx',
      responseText: '<html><head><title>Đăng nhập Hệ Thống Port</title></head><body>Login</body></html>',
    }).expired,
    true,
    'Non-frameset HTML with login title must still trigger IAM expired'
  );
  assert.equal(
    extractMvcPortTokenFromText('src="/AnyMenu.aspx?foo=1&amp;mvct=tok%2B99"'),
    'tok+99'
  );
  assert.equal(
    extractMvcPortTokenFromText('<a href="http://other.fpt.net/?Token=shouldIgnore">x</a>'),
    ''
  );
  assert.ok(
    userscriptContent.includes('isPortLoggedInFrameset'),
    'Userscript bundle must include isPortLoggedInFrameset'
  );
  assert.ok(
    userscriptContent.includes('handleCurrentPageDeepScan'),
    'Userscript bundle must include handleCurrentPageDeepScan'
  );
  assert.ok(
    userscriptContent.includes('current_page_v1'),
    'Userscript bundle must include current_page_v1 scan kind'
  );
  assert.ok(
    PORT_ENDPOINTS.oidcSilentAuth.startsWith('https://iam.fpt.net/'),
    'PORT_ENDPOINTS.oidcSilentAuth must use https://iam.fpt.net/'
  );
  assert.ok(
    PORT_ENDPOINTS.oidcPromptLogin.startsWith('https://iam.fpt.net/'),
    'PORT_ENDPOINTS.oidcPromptLogin must use https://iam.fpt.net/'
  );
  assert.ok(
    String(PORTALS.port.loginUrl || '').startsWith('https://iam.fpt.net/'),
    'PORTALS.port.loginUrl must use https://iam.fpt.net/'
  );

  // Scoped incognito cookie clear & multi-stage mvcport recovery (Index + LeftMenu + WebView fallback)
  {
    const hadWin14 = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const prevWin14 = globalThis.window;
    const clearCalls14 = [];
    const httpCalls14 = [];
    const warmCalls14 = [];
    let mvcWarmCompleted = false;
    try {
      clearPortTokenCache();
      clearWarmSessionCache();
      globalThis.window = {
        RemoteInsideNative: {
          clearPortalCookies(payloadJson) {
            const parsed = JSON.parse(payloadJson || '{}');
            clearCalls14.push(parsed);
            queueMicrotask(() => {
              globalThis.window.__riNativeResolve(
                parsed.reqId,
                JSON.stringify({ ok: true, status: 'ok', value: 18 })
              );
            });
          },
          warmPortalSession(payloadJson) {
            const parsed = JSON.parse(payloadJson || '{}');
            warmCalls14.push(parsed);
            if (parsed.targetHost === 'mvcport.fpt.net') {
              mvcWarmCompleted = true;
            }
            queueMicrotask(() => {
              globalThis.window.__riNativeResolve(
                parsed.reqId,
                JSON.stringify({
                  ok: true,
                  status: 'ok',
                  finalUrl: parsed.url,
                  sawAuth: false,
                })
              );
            });
          },
          httpRequest(payloadJson) {
            const parsed = JSON.parse(payloadJson || '{}');
            httpCalls14.push(parsed);
            const urlStr = String(parsed.url || '');
            let resp = {
              ok: false,
              status: 404,
              finalUrl: urlStr,
              responseText: '',
              responseHeaders: '',
            };
            if (urlStr.startsWith('http://port.fpt.net/Index.aspx')) {
              resp = {
                ok: true,
                status: 200,
                finalUrl: 'http://port.fpt.net/Index.aspx',
                responseText:
                  '<frameset><frame name="leftFrame" src="LeftMenu.aspx?mvct=idx_tok&mvcu=1" /></frameset>',
                responseHeaders: '',
              };
            } else if (urlStr.startsWith('http://port.fpt.net/LeftMenu.aspx')) {
              resp = {
                ok: true,
                status: 200,
                finalUrl: urlStr,
                responseText:
                  '<a href="http://mvcport.fpt.net/ftth_newport/contract/index?Token=menu_tok">Tìm kiếm</a>',
                responseHeaders:
                  'Set-Cookie: MVCPORT_TOKEN_PROD=cookie_tok; path=/; domain=.fpt.net\r\n',
              };
            } else if (urlStr.startsWith('http://mvcport.fpt.net/ftth_newport/contract/index')) {
              if (mvcWarmCompleted) {
                resp = {
                  ok: true,
                  status: 200,
                  finalUrl: urlStr,
                  responseText: '<html><body><table id="Grid"></table></body></html>',
                  responseHeaders: '',
                };
              } else {
                resp = {
                  ok: false,
                  status: 401,
                  finalUrl: 'http://mvcport.fpt.net/FTTH_NEW/POP?ReturnUrl=%2Fftth_newport%2Fcontract%2Findex',
                  responseText: '401 - Unauthorized',
                  responseHeaders: '',
                };
              }
            }
            queueMicrotask(() => {
              globalThis.window.__riNativeResolve(parsed.reqId, JSON.stringify(resp));
            });
          },
        },
      };

      assert.equal(canClearPortalHostCookies(), true);
      const clrTest = await clearPortCookiesIncognito();
      assert.equal(clrTest.ok, true);
      assert.equal(clrTest.value, 18);

      clearCalls14.length = 0;
      httpCalls14.length = 0;
      warmCalls14.length = 0;
      mvcWarmCompleted = false;

      const bootRes = await bootstrapMvcPortSession();
      assert.equal(bootRes.ok, true, 'bootstrapMvcPortSession must recover via mvcport WebView fallback');
      assert.equal(bootRes.refreshedViaOidc, true);
      assert.equal(bootRes.warmedMvcWebView, true);
      assert.equal(bootRes.clearedCookies, true);
      assert.equal(clearCalls14.length, 1, 'bootstrapMvcPortSession must wipe Port cookies before OIDC warmup');
      assert.deepEqual(clearCalls14[0].hosts, ['port.fpt.net', 'mvcport.fpt.net']);
      assert.deepEqual(clearCalls14[0].clearSharedPrefixes, ['MVCPORT_', 'PORT_']);
      assert.deepEqual(clearCalls14[0].clearSharedNames, ['.ASPXAUTH']);
      assert.equal(clearCalls14[0].clearIamAuthTemp, true);
      assert.equal(clearCalls14[0].clearIamIdentity, false);

      clearCalls14.length = 0;
      await clearPortalSessionCookies('inside', { clearIamIdentity: true });
      await clearPortalSessionCookies('recall', { clearIamIdentity: false });
      await clearPortalSessionCookies('recall', { clearIamIdentity: true });
      await clearPortalSessionCookies('radius', { clearIamIdentity: true });
      assert.equal(clearCalls14.length, 4);
      assert.deepEqual(clearCalls14[0].hosts, [
        'inside.fpt.net',
        'mvc.inside.fpt.net',
        'fox-erp.fpt.net',
        'partner.fpt.net',
      ]);
      assert.deepEqual(clearCalls14[0].clearSharedNames, []);
      assert.equal(clearCalls14[0].clearIamIdentity, true);
      assert.deepEqual(clearCalls14[1].hosts, ['nextgen.fpt.net']);
      assert.equal(clearCalls14[1].clearIamIdentity, false);
      assert.deepEqual(clearCalls14[2].hosts, ['nextgen.fpt.net', 'fox-erp.fpt.net']);
      assert.equal(clearCalls14[2].clearIamIdentity, true);
      assert.deepEqual(clearCalls14[3].hosts, ['radius-portal.fpt.net']);
      assert.deepEqual(clearCalls14[3].clearSharedPrefixes, ['accesstoken_iam_radius']);
      assert.deepEqual(clearCalls14[3].clearSharedNames, []);
      assert.equal(clearCalls14[3].clearIamIdentity, true);

      const leftMenuCall = httpCalls14.find((c) => c.url.includes('LeftMenu.aspx'));
      assert.ok(leftMenuCall, 'fetchTokenFromPortIndex must always hydrate LeftMenu.aspx');
      assert.equal(leftMenuCall.headers.Referer, 'http://port.fpt.net/Index.aspx');
      assert.ok(
        warmCalls14.some((w) => w.url.startsWith('https://iam.fpt.net/') && w.targetHost === 'port.fpt.net'),
        'OIDC silent warmup must target port.fpt.net over https://iam.fpt.net/'
      );
      assert.ok(
        warmCalls14.some((w) => w.targetHost === 'mvcport.fpt.net' && w.url.includes('Token=menu_tok')),
        'mvcport WebView warmup must receive menu_tok from LeftMenu.aspx'
      );
    } finally {
      clearPortTokenCache();
      clearWarmSessionCache();
      if (hadWin14) {
        globalThis.window = prevWin14;
      } else {
        delete globalThis.window;
      }
    }
  }

  console.log('   OK: port.fpt.net adapter tests passed.');

  console.log('15. Testing Inside CheckList ByPass parsers, validators, and demo execution...');
  const bypassActionCfg = PORTALS.inside.actions.find((a) => a.id === 'bypass');
  assert.ok(bypassActionCfg, 'PORTALS.inside.actions must contain bypass action');
  assert.equal(bypassActionCfg.label, 'ByPass');
  assert.equal(bypassActionCfg.requiresContract, false);
  assert.ok(
    INSIDE_ENDPOINTS.bypass &&
      INSIDE_ENDPOINTS.bypass.insert.includes('/CheckListByPass/CLByPass/InsListByPass') &&
      INSIDE_ENDPOINTS.bypass.update.includes('/CheckListByPass/CLByPass/UpdateRowTableCL'),
    'INSIDE_ENDPOINTS.bypass must wire live CheckList ByPass endpoints'
  );
  assert.equal(BYPASS_CHOICE_OPTIONS.length, 2);
  assert.equal(BYPASS_TYPE_OPTIONS.length, 3);
  assert.equal(BYPASS_REASON_BY_TYPE.Gong.length, 0);
  assert.equal(BYPASS_REASON_BY_TYPE['Bo Gong'].length, 4);
  assert.equal(BYPASS_REASON_BY_TYPE['Bo Gong Tam va Phai Xu Ly Gong Lai'].length, 4);

  const bypassMetaNormal = parseByPassPageMeta(`
    <script>
      var UseCN = 'ktv.mau01';
      var isInsert = 'True';
      e["AccLeaderByPass"] = 'ktv.mau01';
      if (UseCN == 'admin.mau01' || UseCN == 'admin.mau02') { CN.push('destroy') }
      function LoadType() { $("#drpType").kendoDropDownList({ dataSource: [{ value: '', text: 'Tat ca' }] }); }
      function LoadTypeView() { $("#drpTypeView").kendoDropDownList({ dataSource: [{ value: 1, text: 'Hop dong' }] }); }
    </` + `script>
  `);
  assert.equal(bypassMetaNormal.currentUser, 'ktv.mau01');
  assert.equal(bypassMetaNormal.isInsert, true);
  assert.equal(bypassMetaNormal.canDelete, false);
  assert.deepEqual(bypassMetaNormal.deleteAllowedUsers, ['admin.mau01', 'admin.mau02']);
  assert.equal(bypassMetaNormal.defaultFlagByPass, '');
  assert.equal(bypassMetaNormal.contractTypeView, '1');

  const bypassMetaAdmin = parseByPassPageMeta(
    `var UseCN = 'admin.mau01'; var isInsert = 'False'; if (UseCN == 'admin.mau01' || UseCN == 'admin.mau02') { CN.push('destroy') }`
  );
  assert.equal(bypassMetaAdmin.currentUser, 'admin.mau01');
  assert.equal(bypassMetaAdmin.isInsert, false);
  assert.equal(bypassMetaAdmin.canDelete, true);

  assert.equal(
    validateByPassPayload({
      mode: 'create',
      choice: 'Hợp đồng',
      contract: 'SGN654321',
      accByPass: 'bad_email',
      typeByPass: 'Gong',
    }).valid,
    false,
    'Missing @ in AccByPass must fail validation'
  );
  assert.equal(
    validateByPassPayload({
      mode: 'create',
      choice: 'Hợp đồng',
      contract: 'SGN654321',
      accByPass: 'nvkt@fpt.com',
      typeByPass: 'Bo Gong',
      contentByPass: '',
    }).valid,
    false,
    'Missing ContentByPass for Bo Gong must fail validation'
  );
  assert.equal(
    validateByPassPayload({
      mode: 'create',
      choice: 'Hợp đồng',
      contract: 'SGN654321',
      accByPass: 'nvkt@fpt.com',
      typeByPass: 'Bo Gong Tam va Phai Xu Ly Gong Lai',
      contentByPass: '',
    }).valid,
    false,
    'Missing ContentByPass for Bo Gong Tam must fail validation'
  );
  const validGong = validateByPassPayload({
    mode: 'create',
    choice: 'Tập điểm',
    contract: 'DEMO-POP-01.0001/FO',
    accByPass: 'nvkt@fpt.com',
    typeByPass: 'Gong',
    contentByPass: 'should be cleared',
  });
  assert.equal(validGong.valid, true);
  assert.equal(validGong.contentByPass, '', 'Gong mode must clear ContentByPass');

  assert.equal(
    validateByPassPayload({
      mode: 'update',
      contract: 'SGN654321',
      accByPass: 'nvkt@fpt.com',
      typeByPass: 'Bo Gong',
      contentByPass: 'Ha tang doi tac',
      oldAccByPass: 'nvkt@fpt.com',
      oldTypeByPass: 'Bo Gong',
      oldContentByPass: 'Ha tang doi tac',
    }).valid,
    false,
    'Unchanged ByPass update payload must fail validation'
  );

  const parsedByPassRows = parseByPassListRows(
    JSON.stringify([
      {
        STT: 1,
        BillTo_District: 'Quan 1',
        Contract: 'SGN654321',
        AccCreateByPass: 'ktv.mau01',
        AccLeaderByPass: 'ktv.mau01',
        AccByPass: 'nvkt@fpt.com',
        FlagByPass: 'Bo Gong',
        Date: '23/11/2026',
        UpdateDate: '23/11/2026 16:30',
        Content: 'Ha tang doi tac',
      },
    ])
  );
  assert.equal(parsedByPassRows.length, 1);
  assert.equal(parsedByPassRows[0].contract, 'SGN654321');
  assert.equal(parsedByPassRows[0].flagByPass, 'Bo Gong');

  assert.equal(parseByPassInsertResponse('"Thanh cong 1 dong"', 'SGN654321').status, 'ok');
  assert.equal(
    parseByPassInsertResponse('"Bạn không có quyền thực hiện thao tác này!"', 'SGN654321').status,
    'error'
  );
  assert.equal(parseByPassUpdateResponse('-1', 'SGN654321').status, 'error');
  assert.ok(parseByPassUpdateResponse('-1', 'SGN654321').message.includes('RX'));
  assert.equal(parseByPassUpdateResponse('-2', 'DEMO-POP-01.0001/FO').status, 'error');
  assert.ok(parseByPassUpdateResponse('-2', 'DEMO-POP-01.0001/FO').message.includes('tập điểm'));
  assert.equal(parseByPassUpdateResponse('No permision!', 'SGN654321').status, 'error');
  assert.equal(parseByPassUpdateResponse('[]', 'SGN654321').status, 'error');
  const bpUpdOk = parseByPassUpdateResponse('[{"UpdateDate":"23/11/2026 16:30"}]', 'SGN654321');
  assert.equal(bpUpdOk.status, 'ok');
  assert.equal(bpUpdOk.updateDate, '23/11/2026 16:30');
  assert.equal(parseByPassDeleteResponse('1', 'SGN654321').status, 'ok');
  assert.equal(parseByPassDeleteResponse('0', 'SGN654321').status, 'error');

  const demoBpMeta = await fetchInsideByPassMeta({ forceDemo: true });
  assert.equal(demoBpMeta.status, 'ok');
  const demoBpSearch = await searchInsideByPass('SGN654321', { forceDemo: true });
  assert.equal(demoBpSearch.status, 'ok');
  assert.equal(demoBpSearch.rows[0].contract, 'SGN654321');

  const demoBpCreate = await runInsideAction('bypass', 'SGN654321', {
    mode: 'create',
    choice: 'Hợp đồng',
    contract: 'SGN654321',
    accByPass: 'nvkt@fpt.com',
    typeByPass: 'Bo Gong',
    contentByPass: 'Ha tang doi tac',
    forceDemo: true,
  });
  assert.equal(demoBpCreate.status, 'ok');
  assert.equal(demoBpCreate.mode, 'demo');

  const demoBpPointNoTopContract = await runInsideAction('bypass', '', {
    mode: 'create',
    choice: 'Tập điểm',
    contract: 'DEMO-POP-01.0001/FO',
    accByPass: 'nvkt@fpt.com',
    typeByPass: 'Gong',
    forceDemo: true,
  });
  assert.equal(demoBpPointNoTopContract.status, 'ok');
  assert.ok(
    demoBpPointNoTopContract.summaryFields.some((f) => f.value === 'DEMO-POP-01.0001/FO'),
    'ByPass in Tap diem mode must work without top contract input'
  );

  assert.ok(userscriptContent.includes('InsListByPass'), 'Userscript must include InsListByPass');
  assert.ok(userscriptContent.includes('UpdateRowTableCL'), 'Userscript must include UpdateRowTableCL');
  assert.ok(userscriptContent.includes('LoadListContract'), 'Userscript must include LoadListContract');
  assert.ok(
    userscriptContent.includes('loadInsideByPassModal'),
    'Userscript must include loadInsideByPassModal'
  );
  console.log('   OK: Inside CheckList ByPass adapter tests passed.');

  console.log('16. Testing Android App Native Bridge & Packaging...');
  assert.equal(isAndroidAppEnv(), false);
  assert.equal(getRuntimeEnv(), 'preview');

  const hadOwnWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window');
  const prevWindow = globalThis.window;
  const capturedHttpCalls = [];
  const capturedOpenCalls = [];
  const nativeStore = new Map();

  try {
    globalThis.window = {
      RemoteInsideNative: {
        httpRequest(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          capturedHttpCalls.push(parsed);
          nativeStore.set(
            parsed.reqId,
            JSON.stringify({
              ok: true,
              status: 200,
              finalUrl: `${parsed.url}?ok=1`,
              responseText: 'NATIVE_OK',
              responseHeaders: 'Content-Type: text/plain\r\n',
            })
          );
          queueMicrotask(() => {
            if (typeof globalThis.window.__riNativeResolve === 'function') {
              globalThis.window.__riNativeResolve(parsed.reqId);
            }
          });
        },
        consumeResponse(reqId) {
          const val = nativeStore.get(reqId) || '';
          nativeStore.delete(reqId);
          return val;
        },
        openPortal(url, mode, title) {
          capturedOpenCalls.push({ url, mode, title });
        },
      },
    };

    assert.equal(isAndroidAppEnv(), true);
    assert.equal(getRuntimeEnv(), 'android');
    assert.equal(isUserscriptEnv(), true);

    const nativeRes = await requestPortal({
      url: 'http://inside.fpt.net/CustomerService/Search',
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data: 'Contract=SGN123456',
      timeout: 5000,
    });
    assert.equal(capturedHttpCalls.length, 1);
    assert.equal(capturedHttpCalls[0].method, 'POST');
    assert.equal(
      capturedHttpCalls[0].headers['Content-Type'],
      'application/x-www-form-urlencoded'
    );
    assert.equal(capturedHttpCalls[0].data, 'Contract=SGN123456');
    assert.equal(nativeRes.ok, true);
    assert.equal(nativeRes.mode, 'android');
    assert.equal(nativeRes.status, 200);
    assert.equal(
      nativeRes.finalUrl,
      'http://inside.fpt.net/CustomerService/Search?ok=1'
    );
    assert.equal(nativeRes.responseText, 'NATIVE_OK');
    assert.equal(
      globalThis.window.__riNativePending.size,
      0,
      'Native bridge must clean up __riNativePending after resolve'
    );

    const openedNative = openExternalOrPortalUrl('http://port.fpt.net', {
      mode: 'login',
      title: 'Đăng nhập Port',
    });
    assert.equal(openedNative, true);
    assert.deepEqual(capturedOpenCalls, [
      { url: 'http://port.fpt.net', mode: 'login', title: 'Đăng nhập Port' },
    ]);
  } finally {
    if (hadOwnWindow) {
      globalThis.window = prevWindow;
    } else {
      delete globalThis.window;
    }
  }

  assert.equal(isAndroidAppEnv(), false);
  const fallbackOpenCalls = [];
  const openedFallback = openExternalOrPortalUrl('http://inside.fpt.net', {
    mode: 'portal',
    title: 'Inside',
    pageWindow: {
      open(u, t, f) {
        fallbackOpenCalls.push({ u, t, f });
      },
    },
  });
  assert.equal(openedFallback, true);
  assert.deepEqual(fallbackOpenCalls, [
    { u: 'http://inside.fpt.net', t: '_blank', f: 'noopener' },
  ]);

  const androidDistPath = path.join(DIST_DIR, 'android-app.html');
  const androidAssetPath = path.join(
    ROOT_DIR,
    'android',
    'app',
    'src',
    'main',
    'assets',
    'remote-inside.html'
  );
  assert.ok(fs.existsSync(androidDistPath), 'dist/android-app.html must exist');
  assert.ok(
    fs.existsSync(androidAssetPath),
    'android/app/src/main/assets/remote-inside.html must exist'
  );
  const androidDistContent = fs.readFileSync(androidDistPath, 'utf8');
  const androidAssetContent = fs.readFileSync(androidAssetPath, 'utf8');
  assert.equal(
    androidDistContent,
    androidAssetContent,
    'dist/android-app.html and Android WebView asset HTML must be byte-identical'
  );
  assert.equal(
    forbiddenDemoDataRe.test(androidAssetContent),
    false,
    'Android bundle asset must not contain personal/contract/IP demo fixtures'
  );
  const androidScriptMatch = androidAssetContent.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(
    androidScriptMatch && androidScriptMatch[1],
    'Android HTML asset must contain embedded <script>'
  );
  const androidEmbeddedJs = androidScriptMatch[1].replace(/<\\\/script/gi, '</script');
  new vm.Script(androidEmbeddedJs, { filename: 'android-embedded.js' });
  assert.ok(
    androidEmbeddedJs.includes('RemoteInsideNative'),
    'Android embedded JS must contain RemoteInsideNative bridge'
  );
  assert.ok(
    androidEmbeddedJs.includes('__REMOTE_INSIDE_VERSION__'),
    'Android embedded JS must contain __REMOTE_INSIDE_VERSION__'
  );

  const requiredAndroidFiles = [
    'android/settings.gradle.kts',
    'android/build.gradle.kts',
    'android/gradle.properties',
    'android/app/build.gradle.kts',
    'android/app/proguard-rules.pro',
    'android/app/src/main/AndroidManifest.xml',
    'android/app/src/main/res/xml/network_security_config.xml',
    'android/app/src/main/res/xml/apk_update_paths.xml',
    'android/app/src/main/res/values/colors.xml',
    'android/app/src/main/res/values/styles.xml',
    'android/app/src/main/res/drawable/bg_btn_primary.xml',
    'android/app/src/main/res/drawable/bg_btn_subtle.xml',
    'android/app/src/main/res/drawable/ic_launcher_background.xml',
    'android/app/src/main/res/drawable/ic_launcher_foreground.xml',
    'android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    'android/app/src/main/res/layout/activity_main.xml',
    'android/app/src/main/java/com/remoteinside/app/AppUpdatePolicy.kt',
    'android/app/src/main/java/com/remoteinside/app/MainActivity.kt',
    'android/app/src/test/java/com/remoteinside/app/AppUpdatePolicyTest.kt',
    '.github/workflows/android-apk.yml',
  ];
  for (const rel of requiredAndroidFiles) {
    assert.ok(
      fs.existsSync(path.join(ROOT_DIR, rel)),
      `Required Android/CI file must exist: ${rel}`
    );
  }
  const androidManifest16 = fs.readFileSync(
    path.join(ROOT_DIR, 'android/app/src/main/AndroidManifest.xml'),
    'utf8'
  );
  for (const manifestToken of [
    'android.permission.REQUEST_INSTALL_PACKAGES',
    'androidx.core.content.FileProvider',
    '${applicationId}.fileprovider',
    '@xml/apk_update_paths',
  ]) {
    assert.ok(
      androidManifest16.includes(manifestToken),
      `AndroidManifest.xml must include ${manifestToken}`
    );
  }
  const mainActivityKt16 = fs.readFileSync(
    path.join(ROOT_DIR, 'android/app/src/main/java/com/remoteinside/app/MainActivity.kt'),
    'utf8'
  );
  for (const ktToken of [
    'fun clearPortalCookies(payloadJson: String)',
    'fun checkForAppUpdate()',
    'AppUpdatePolicy.selectLatestReleaseUpdate',
    'AppUpdatePolicy.validateDownloadedArchive',
    'cleanupUpdateArtifactsOnStartup',
    'ACTION_MANAGE_UNKNOWN_APP_SOURCES',
    'FileProvider.getUriForFile',
    'MVCPORT_TOKEN_PROD',
    'AUTH_SESSION_ID',
    'KC_RESTART',
    'KEYCLOAK_IDENTITY',
    'login.microsoftonline.com',
    'clearSharedNames',
    'clearIamIdentity',
    'matchesSharedPrefix',
    '1400L else 900L',
  ]) {
    assert.ok(mainActivityKt16.includes(ktToken), `MainActivity.kt must include ${ktToken}`);
  }
  assert.ok(
    !mainActivityKt16.includes('EXTRA_NOT_UNKNOWN_SOURCE'),
    'MainActivity.kt must not spoof EXTRA_NOT_UNKNOWN_SOURCE'
  );
  console.log('   OK: Android App Native Bridge & Packaging checks passed.');

  console.log('17. Testing FOX-ERP / Partner SPA Scanner & Recorder...');
  assert.ok(
    PORTALS.inside.hosts.includes('fox-erp.fpt.net') &&
      PORTALS.inside.hosts.includes('partner.fpt.net'),
    'PORTALS.inside.hosts must include fox-erp.fpt.net and partner.fpt.net'
  );
  for (const spaDomain of ['fox-erp.fpt.net', 'partner.fpt.net']) {
    assert.ok(
      userscriptContent.includes(`@match        https://${spaDomain}/*`) &&
        userscriptContent.includes(`@match        http://${spaDomain}/*`),
      `Userscript must include @match for ${spaDomain}`
    );
    assert.ok(
      userscriptContent.includes(`@connect      ${spaDomain}`),
      `Userscript must include @connect for ${spaDomain}`
    );
  }

  const headerSummary = summarizeSensitiveHeaders({
    Authorization: 'Bearer super-secret-jwt-123',
    'X-Api-Key': 'abc',
    'Content-Type': 'application/json',
  });
  assert.deepEqual(headerSummary, {
    sensitiveHeaderNames: ['authorization', 'x-api-key'],
    authScheme: 'Bearer',
  });
  const headerSummaryText = JSON.stringify(headerSummary);
  assert.equal(
    headerSummaryText.includes('super-secret') || headerSummaryText.includes('abc'),
    false,
    'summarizeSensitiveHeaders must never expose header values'
  );

  function MockXhr() {
    this._listeners = {};
    this.responseType = 'json';
    this.status = 200;
    this.response = { ok: true, items: [{ ticketCode: 'TK1', phone: '0901234567' }] };
  }
  MockXhr.prototype.open = function open() {};
  MockXhr.prototype.setRequestHeader = function setRequestHeader() {};
  MockXhr.prototype.getResponseHeader = function getResponseHeader() {
    return 'application/json';
  };
  MockXhr.prototype.addEventListener = function addEventListener(evt, fn) {
    this._listeners[evt] = this._listeners[evt] || [];
    this._listeners[evt].push(fn);
  };
  MockXhr.prototype.send = function send() {
    for (const fn of this._listeners.loadend || []) {
      fn.call(this);
    }
  };

  const mockSpaWindow = {
    location: { origin: 'https://fox-erp.fpt.net' },
    XMLHttpRequest: MockXhr,
  };
  const spaRec = createNetworkRecorder(mockSpaWindow, () => 'SGN123456');
  assert.equal(spaRec.start(), true);
  const spaXhr = new mockSpaWindow.XMLHttpRequest();
  spaXhr.open('POST', 'https://api-erp.fpt.vn/tkbt/tk/ticket/detail');
  spaXhr.setRequestHeader('Authorization', 'Bearer ultra-secret-token-value');
  spaXhr.setRequestHeader('Content-Type', 'application/json');
  spaXhr.send(JSON.stringify({ contract: 'SGN123456', phone: '0909998888' }));
  spaRec.stop();

  const xhrEntries = spaRec.getEntries();
  assert.equal(xhrEntries.length, 1);
  assert.equal(xhrEntries[0].transport, 'xhr');
  assert.equal(xhrEntries[0].pathname, '/tkbt/tk/ticket/detail');
  assert.deepEqual(xhrEntries[0].authHints, {
    sensitiveHeaderNames: ['authorization'],
    authScheme: 'Bearer',
  });
  assert.equal(xhrEntries[0].responseSchema.ok, 'boolean');
  assert.equal(xhrEntries[0].responseSchema.items[1].phone, '[REDACTED]');
  const recJson = JSON.stringify(xhrEntries);
  assert.equal(
    recJson.includes('ultra-secret-token-value') || recJson.includes('0901234567'),
    false,
    'Recorder JSON must never expose tokens or sensitive field values'
  );

  const mockStorageWin = {
    localStorage: {
      length: 2,
      key: (i) => ['fox_user_prefs', 'access_token'][i],
      getItem: () => 'TOP_SECRET_VALUE',
    },
    sessionStorage: {
      length: 1,
      key: (i) => ['erp_tab_state'][i],
      getItem: () => 'TOP_SECRET_SESSION',
    },
  };
  const spaSnap = scanPageStructure(
    {
      title: 'Chi tiet phieu SGN123456',
      defaultView: mockStorageWin,
      querySelector: () => null,
      querySelectorAll: () => [],
    },
    {
      origin: 'https://fox-erp.fpt.net',
      pathname: '/app/tkbt/tk/ticket',
      href: 'https://fox-erp.fpt.net/app/tkbt/tk/ticket?q=opaque',
    },
    'SGN123456'
  );
  assert.deepEqual(spaSnap.storageKeyNames, {
    local: ['fox_user_prefs', 'access_token'],
    session: ['erp_tab_state'],
  });
  assert.equal(
    JSON.stringify(spaSnap).includes('TOP_SECRET'),
    false,
    'scanPageStructure must only collect storage key names, never values'
  );

  const redactedResourceHeaders = redactHeaders({
    'x-resource-grant': 'Fe26.2**secret-grant-value',
    accept: 'application/json',
  });
  assert.deepEqual(redactedResourceHeaders, { accept: 'application/json' });
  const resourceAuthHints = summarizeSensitiveHeaders({
    'x-resource-grant': 'Fe26.2**secret-grant-value',
    accept: 'application/json',
  });
  assert.deepEqual(resourceAuthHints, {
    sensitiveHeaderNames: ['x-resource-grant'],
    authScheme: '',
  });
  assert.equal(
    JSON.stringify({ redactedResourceHeaders, resourceAuthHints }).includes('secret-grant-value'),
    false,
    'x-resource-grant value must never appear in redacted headers or authHints'
  );

  const sampleMinifiedJs =
    'async function a(e){return fetch("/app/tkbt/tk/api/equipment/clear-mac",{method:"POST",headers:{"x-resource-grant":e},body:JSON.stringify({Contract:"SGN123456"})})}';
  const contextsFromOpts = extractCodeContextsFromJs(
    sampleMinifiedJs,
    /\/api\/|x-resource-grant/i,
    'SGN123456',
    { maxTotal: 4000, maxContexts: 10, radius: 180 }
  );
  assert.ok(
    contextsFromOpts.length >= 1,
    'extractCodeContextsFromJs must support options object and return contexts'
  );
  assert.ok(
    contextsFromOpts[0].includes('/api/equipment/clear-mac') &&
      contextsFromOpts[0].includes('x-resource-grant') &&
      !contextsFromOpts[0].includes('SGN123456'),
    'extractCodeContextsFromJs must preserve endpoint context and redact contractId'
  );

  const spaHtmlChunks = extractSpaChunkUrls(
    `
      <link rel="modulepreload" as="script" href="/app/tkbt/tk/_nuxt/ticket.js">
      <link href="/app/tkbt/tk/_nuxt/vuetify-core.js" rel="preload">
      <link rel="stylesheet" href="/app/tkbt/tk/_nuxt/main.css">
      <script src="/app/tkbt/tk/_nuxt/entry.js?v=123"></script>
      <script src="https://cdn.example.com/other-origin.js"></script>
    `,
    'https://fox-erp.fpt.net/app/tkbt/tk/ticket?q=1',
    [
      { name: 'https://fox-erp.fpt.net/app/tkbt/tk/_nuxt/ticket.js' },
      { name: 'https://fox-erp.fpt.net/app/tkbt/tk/_nuxt/complete-modal.mjs' },
      { name: 'https://other.fpt.net/app/cross-origin.js' },
    ]
  );
  assert.deepEqual(spaHtmlChunks, [
    'https://fox-erp.fpt.net/app/tkbt/tk/_nuxt/ticket.js',
    'https://fox-erp.fpt.net/app/tkbt/tk/_nuxt/entry.js?v=123',
    'https://fox-erp.fpt.net/app/tkbt/tk/_nuxt/complete-modal.mjs',
  ]);

  const radiusPerfEntries = [];
  for (let idx = 0; idx < 45; idx += 1) {
    radiusPerfEntries.push({ name: `http://radius-portal.fpt.net/_next/static/chunks/shared-${idx}.js` });
  }
  radiusPerfEntries.push({
    name: 'http://radius-portal.fpt.net/_next/static/chunks/app/networkConnection/page-abc123.js',
  });
  const radiusSpaChunks = extractSpaChunkUrls(
    '<script src="/_next/static/chunks/app/networkConnection/page-abc123.js"></script>',
    'http://radius-portal.fpt.net/networkConnection',
    radiusPerfEntries
  );
  assert.equal(
    radiusSpaChunks[0],
    'http://radius-portal.fpt.net/_next/static/chunks/app/networkConnection/page-abc123.js',
    'extractSpaChunkUrls must prioritize Next.js app route chunks first'
  );
  assert.ok(
    extractNextAppChunkUrls(
      '"static/chunks/app/networkConnection/page-abc123.js"',
      'http://radius-portal.fpt.net/networkConnection'
    ).includes('http://radius-portal.fpt.net/_next/static/chunks/app/networkConnection/page-abc123.js'),
    'extractNextAppChunkUrls must extract app/networkConnection/page-*.js chunks'
  );

  const largeRadiusPerfEntries = [];
  for (let idx = 1; idx <= 114; idx += 1) {
    largeRadiusPerfEntries.push({
      name: `http://radius-portal.fpt.net/_next/static/chunks/shared-${idx}.js`,
    });
  }
  largeRadiusPerfEntries.push({
    name: 'http://radius-portal.fpt.net/_next/static/chunks/app/(page)/networkConnection/page-1099c0cd1f45b478.js',
  });
  const largeRadiusSpaChunks = extractSpaChunkUrls(
    '',
    'http://radius-portal.fpt.net/networkConnection',
    largeRadiusPerfEntries
  );
  assert.equal(largeRadiusPerfEntries.length, 115);
  assert.equal(
    largeRadiusSpaChunks[0],
    'http://radius-portal.fpt.net/_next/static/chunks/app/(page)/networkConnection/page-1099c0cd1f45b478.js',
    'extractSpaChunkUrls must keep route chunk at index 0 even with 115 perfEntries'
  );
  assert.ok(
    largeRadiusSpaChunks.includes('http://radius-portal.fpt.net/_next/static/chunks/shared-114.js'),
    'extractSpaChunkUrls must retain tail chunks from 115 perfEntries'
  );

  const groupedNextUrls = extractNextAppChunkUrls(
    '"static/chunks/app/(page)/error-abc.js","static/chunks/app/(page)/layout-def.js","static/chunks/app/(page)/networkConnection/page-1099c0cd1f45b478.js"',
    'http://radius-portal.fpt.net/networkConnection'
  );
  const rawPageUrl =
    'http://radius-portal.fpt.net/_next/static/chunks/app/(page)/networkConnection/page-1099c0cd1f45b478.js';
  const encodedPageUrl =
    'http://radius-portal.fpt.net/_next/static/chunks/app/%28page%29/networkConnection/page-1099c0cd1f45b478.js';
  const layoutUrlIdx = groupedNextUrls.findIndex((u) => u.includes('layout-def.js'));
  const errorUrlIdx = groupedNextUrls.findIndex((u) => u.includes('error-abc.js'));
  assert.ok(groupedNextUrls.includes(rawPageUrl), 'Must extract raw (page) route chunk URL');
  assert.ok(groupedNextUrls.includes(encodedPageUrl), 'Must extract %28page%29 encoded route chunk URL');
  assert.ok(layoutUrlIdx > groupedNextUrls.indexOf(encodedPageUrl), 'page chunk must come before layout chunk');
  assert.ok(errorUrlIdx > groupedNextUrls.indexOf(encodedPageUrl), 'page chunk must come before error chunk');
  console.log('   OK: FOX-ERP / Partner SPA Scanner & Recorder checks passed.');

  console.log('18. Testing FOX-ERP Phiếu triển khai (Deployment Ticket) adapter & live bridge...');
  const deployActionCfg = PORTALS.inside.actions.find((a) => a.id === 'deploy_ticket');
  assert.ok(deployActionCfg, 'PORTALS.inside.actions must contain deploy_ticket');
  assert.equal(deployActionCfg.label, 'Phiếu triển khai');
  assert.equal(deployActionCfg.requiresContract, false);
  assert.equal(PORTALS.inside.statusLabel, 'Đủ 8 lệnh');

  const validLink = extractDeploymentTicketLink([
    { type: 'bt', url: 'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=btHash', isBackLog: false },
    { type: 'tk', url: 'https://fox-erp.fpt.net/app/tkbt/tk/ticket?q=abc+123%2Fxy', isBackLog: true },
  ]);
  assert.equal(validLink.found, true);
  assert.equal(validLink.hash, 'abc+123/xy');
  assert.equal(validLink.isBackLog, true);

  const maintOnlyLink = extractDeploymentTicketLink([
    { type: 'bt', url: 'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=onlybt', isBackLog: false },
  ]);
  assert.equal(maintOnlyLink.found, false);
  assert.equal(maintOnlyLink.reason, 'maintenance_only');
  assert.equal(extractDeploymentTicketLink([]).found, false);

  assert.equal(
    extractHashFromLocation({
      hostname: 'fox-erp.fpt.net',
      pathname: '/app/tkbt/tk/ticket',
      search: '?q=hash%2Bwith%2Fplus',
    }),
    'hash+with/plus'
  );
  assert.equal(
    extractHashFromLocation({
      hostname: 'inside.fpt.net',
      pathname: '/default.asp',
      search: '?q=ignored',
    }),
    ''
  );

  const sampleFilter = [
    {
      ParentName: DEPLOYMENT_CATALOG_KEYS.REASON_HIFPT,
      Datas: [
        { Code: 2, Tittle: 'Ly do 2', Position: 2 },
        { Code: 0, Tittle: 'Khong chon', Position: 1 },
      ],
    },
  ];
  assert.deepEqual(parseDataFilterOptions(sampleFilter, DEPLOYMENT_CATALOG_KEYS.REASON_HIFPT), [
    { id: '0', text: 'Khong chon', position: 1 },
    { id: '2', text: 'Ly do 2', position: 2 },
  ]);
  assert.equal(findDataFilterText(sampleFilter, DEPLOYMENT_CATALOG_KEYS.REASON_HIFPT, 2), 'Ly do 2');

  assert.equal(DEPLOYMENT_EQUIPMENT_TYPE.DEPLOY, 1);
  assert.equal(DEPLOYMENT_EQUIPMENT_TYPE.REVOKE, 2);
  assert.equal(DEPLOYMENT_EQUIPMENT_TYPE.EXTRA, 3);
  assert.equal(DEPLOYMENT_CAMERA_PHONE_TYPE, 96);

  const eqNorm = normalizeEquipmentList([
    { EfId: 1, IdCode: 500, Name: 'Day cap', Quantity: 50, TypeId: 3, IsMac: 0 },
    {
      EfId: 2,
      IdCode: 100,
      Name: 'Modem Demo',
      Quantity: 1,
      TypeId: 1,
      IsMac: 1,
      Mac: '001122334455',
      DeviceStatus: 103,
      DeviceTypeDesc: 'Mượn / Trang bị',
      PolicyName: 'Chính sách chuẩn',
      PolicyCode: 'POL-01',
      WarrantyPeriod: '12 tháng',
    },
    {
      EfId: 3,
      IdCode: 900,
      Name: 'Box Thu hoi',
      Quantity: 1,
      TypeId: 2,
      IsMac: 1,
      Mac: 'AABBCCDDEEFF',
      CauseReturn: 3,
      CauseReturnDesc: 'Khách hàng làm mất',
    },
  ]);
  assert.equal(eqNorm.importItems.length, 2, 'TypeId 1 and 3 must both stay in deployed importItems');
  assert.equal(eqNorm.importItems[0].name, 'Modem Demo', 'MAC equipments must sort first');
  assert.equal(eqNorm.importItems[0].deviceStatus, 103);
  assert.equal(eqNorm.importItems[0].deviceTypeDesc, 'Mượn / Trang bị');
  assert.equal(eqNorm.importItems[0].policyCode, 'POL-01');
  assert.equal(eqNorm.importItems[0].warrantyPeriod, '12 tháng');
  assert.equal(eqNorm.importItems[1].name, 'Day cap', 'Extra deployed materials (TypeId=3) must not become revoke');
  assert.equal(eqNorm.importItems[1].deviceTypeDesc, '');
  assert.equal(eqNorm.revokeItems.length, 1);
  assert.equal(eqNorm.revokeItems[0].name, 'Box Thu hoi');
  assert.equal(eqNorm.revokeItems[0].causeReturn, 3);
  assert.equal(eqNorm.revokeItems[0].causeReturnDesc, 'Khách hàng làm mất');
  assert.equal(eqNorm.macCount, 1);

  assert.match(describeDeploymentCompletionState({ status: 97 }), /Đã nhận ca.*kết quả thực tế có thể khác/);
  assert.match(describeDeploymentCompletionState({ status: 0 }), /Đang xử lý.*Hoàn tất phiếu TK/);
  assert.match(describeDeploymentCompletionState({ status: 2 }), /Đã Online.*Hoàn tất phiếu TK/);
  assert.doesNotMatch(describeDeploymentCompletionState({ status: 2 }), /Tạm khóa/);
  assert.match(describeDeploymentCompletionState({ status: 96 }), /Đang di chuyển.*Hoàn tất phiếu TK/);
  assert.doesNotMatch(describeDeploymentCompletionState({ status: 96 }), /Tạm khóa/);
  assert.doesNotMatch(describeDeploymentCompletionState({}), /Đang xử lý|Đã nhận ca|Tạm khóa/);
  assert.doesNotMatch(describeDeploymentCompletionState({ status: '' }), /Đang xử lý|Đã nhận ca|Tạm khóa/);
  assert.doesNotMatch(describeDeploymentCompletionState({ status: null }), /Đang xử lý|Đã nhận ca|Tạm khóa/);

  const realShapeSummary = normalizeTicketSummary({
    ObjId: 1000001,
    Contract: 'SGN123456',
    FullName: 'NGUYEN VAN MAU',
    StatusContract: 1,
    DataFilter: sampleFilter,
    SupportInfInfo: [
      {
        SupId: 900001,
        DepCode: 'TK.SGN123456.900001',
        Status: 1,
        StatusDesc: 'Đã xử lý hoàn tất',
        Flag: 1,
        Location: '123 Duong Mau, Quan 1',
        GroupPoints: 'HCM-ODC-01/HO',
        ODCCableType: 'HCM-ODC-01/HO-1/1-G',
        BlockDepName: 'Quan 1-001',
        PlotsName: 'L01',
        FinishDate: '23/11/2026 18:43:58',
        DescriptionCs: 'Ghi chu CS mau',
        CustypeDesc: 'Trien khai moi',
        AppointmentInfo: {
          Appointment: 2,
          TimeZoneBlue: '15:30 - 17:30',
          AppointmentDateBlue: '24/11/2026 17:30:00',
        },
      },
    ],
  });
  assert.equal(realShapeSummary.statusContract, 1);
  assert.equal(realShapeSummary.address, '123 Duong Mau, Quan 1');
  assert.equal(realShapeSummary.ticket.location, '123 Duong Mau, Quan 1');
  assert.equal(realShapeSummary.ticket.groupPoints, 'HCM-ODC-01/HO');
  assert.equal(realShapeSummary.ticket.odcCableType, 'HCM-ODC-01/HO-1/1-G');
  assert.equal(realShapeSummary.ticket.plotsName, 'L01');
  assert.equal(realShapeSummary.ticket.finishDate, '23/11/2026 18:43:58');
  assert.equal(realShapeSummary.ticket.descriptionCs, 'Ghi chu CS mau');
  assert.equal(realShapeSummary.ticket.depTypeDesc, 'Trien khai moi');
  assert.equal(realShapeSummary.ticket.appointmentDate, '15:30 - 17:30 • 24/11/2026 17:30:00 (2 lần)');

  assert.equal(validateCameraPhoneNumber('').valid, false);
  assert.equal(validateCameraPhoneNumber('090abc').valid, false);
  assert.deepEqual(validateCameraPhoneNumber(' 0901234567 '), {
    valid: true,
    value: '0901234567',
    error: '',
  });
  assert.equal(
    canEditDeploymentCameraPhone({ Type: 96, PhoneToken: 'tok_cmr' }, realShapeSummary),
    true
  );
  assert.equal(
    canEditDeploymentCameraPhone({ Type: 5, PhoneToken: 'tok_main' }, realShapeSummary),
    false
  );
  assert.equal(
    canEditDeploymentCameraPhone(
      { Type: 96, PhoneToken: 'tok_cmr' },
      { ...realShapeSummary, statusContract: 2 }
    ),
    false
  );

  // describeDeploymentPhoneRow & evaluateDeploymentCameraPhoneReadiness (2026-12-16 FOX-ERP TK sample)
  assert.deepEqual(describeDeploymentPhoneRow({ Type: 96, DescriptionVn: 'Số ĐT CMR', PhoneToken: 'tok_96' }), {
    type: 96,
    description: 'Số ĐT CMR',
    label: 'Số ĐT CMR',
    typeTag: 'Type=96',
    isCameraPhone: true,
    hasPhoneToken: true,
  });
  assert.deepEqual(describeDeploymentPhoneRow({ Type: 94, DescriptionVn: '', PhoneToken: 'tok_94' }), {
    type: 94,
    description: '',
    label: 'Chưa có mô tả',
    typeTag: 'Type=94',
    isCameraPhone: false,
    hasPhoneToken: true,
  });
  assert.equal(describeDeploymentPhoneRow({}).type, null);
  assert.equal(describeDeploymentPhoneRow({}).typeTag, 'Type=?');

  const cmrPhonesSample = [
    { ObjId: 1, Type: 5, DescriptionVn: 'so chinh chu', PhoneToken: 't5' },
    { ObjId: 1, Type: 94, DescriptionVn: '', PhoneToken: 't94' },
    { ObjId: 1, Type: 96, DescriptionVn: 'Số ĐT CMR', PhoneToken: 't96' },
    { ObjId: 1, Type: 97, DescriptionVn: 'Số ĐT FPT Play', PhoneToken: 't97' },
  ];
  const cmrReady = evaluateDeploymentCameraPhoneReadiness({
    phones: cmrPhonesSample,
    summary: realShapeSummary,
    eContracts: [{ Code: 'EC1', State: 'Signed' }],
    eContractsLoaded: true,
    userInfo: { canUpdateNumberPhone: true },
  });
  assert.equal(cmrReady.statusCode, 'ready');
  assert.equal(cmrReady.eligibleByObservedCriteria, true);
  assert.equal(cmrReady.eContractState, 'all_signed');
  assert.equal(cmrReady.permissionUpdatePhone, true);

  const cmrPermFalse = evaluateDeploymentCameraPhoneReadiness({
    phones: cmrPhonesSample,
    summary: realShapeSummary,
    eContracts: [{ Code: 'EC1', State: 'Signed' }],
    eContractsLoaded: true,
    userInfo: { canUpdateNumberPhone: false },
  });
  assert.equal(cmrPermFalse.statusCode, 'ready');
  assert.equal(cmrPermFalse.permissionUpdatePhone, false);
  assert.match(cmrPermFalse.hint, /IsUpdateNumberPhone=false.*tham khảo/);

  assert.equal(
    evaluateDeploymentCameraPhoneReadiness({
      phones: [{ Type: 5, PhoneToken: 't5' }],
      summary: realShapeSummary,
      eContracts: [{ State: 'Signed' }],
      eContractsLoaded: true,
    }).statusCode,
    'no_cmr_row'
  );
  assert.equal(
    evaluateDeploymentCameraPhoneReadiness({
      phones: [
        { Type: 96, PhoneToken: 't96a' },
        { Type: 96, PhoneToken: 't96b' },
      ],
      summary: realShapeSummary,
      eContracts: [{ State: 'Signed' }],
      eContractsLoaded: true,
    }).statusCode,
    'duplicate_cmr_row'
  );
  const cmrEcErr = evaluateDeploymentCameraPhoneReadiness({
    phones: cmrPhonesSample,
    summary: realShapeSummary,
    eContracts: [],
    eContractsLoaded: false,
    eContractsError: 'Lỗi tải BBĐT',
  });
  assert.equal(cmrEcErr.statusCode, 'econtract_error');
  assert.equal(cmrEcErr.eContractState, 'error');
  assert.equal(
    evaluateDeploymentCameraPhoneReadiness({
      phones: cmrPhonesSample,
      summary: realShapeSummary,
      eContracts: [],
      eContractsLoaded: false,
    }).statusCode,
    'loading'
  );
  assert.equal(
    evaluateDeploymentCameraPhoneReadiness({
      phones: cmrPhonesSample,
      summary: { ...realShapeSummary, statusContract: 2 },
      eContracts: [{ State: 'Pending' }],
      eContractsLoaded: true,
    }).statusCode,
    'incomplete'
  );

  assert.equal(validateConstructionUpdate({ outDoorReUsed: -1, descriptionRD: 'ok' }).valid, false);
  assert.equal(
    validateConstructionUpdate({ outDoorReUsed: 10, descriptionRD: 'a'.repeat(501) }).valid,
    false
  );
  assert.deepEqual(validateConstructionUpdate({ outDoorReUsed: ' 12 ', descriptionRD: '  ghi   chu ' }), {
    valid: true,
    error: '',
    outDoorReUsed: 12,
    descriptionRD: 'ghi chu',
  });

  assert.deepEqual(
    buildCompletedPayload({
      objId: 1000001,
      supId: 900001,
      outDoorReUsed: 5,
      descriptionRD: 'Da xu ly',
      reasonDelay: 1,
      reasonHiFPT: 2,
      notCompleteWifi: 0,
      reasonUnuseCapLan: 3,
    }),
    {
      ObjId: 1000001,
      SupId: 900001,
      OutDoorReUsed: 5,
      DescriptionRD: 'Da xu ly',
      ReasonDelay: 1,
      ReasonHiFPT: 2,
      ReasonUnuseCapLan: 3,
    }
  );

  // Full demo workflow
  const demoTicket = await fetchDeploymentTicket('SGN123456', { forceDemo: true });
  assert.equal(demoTicket.status, 'ok');
  assert.equal(demoTicket.mode, 'demo');
  assert.equal(demoTicket.summary.contract, 'SGN123456');
  assert.equal(demoTicket.equipments.importItems.length, 5);
  assert.equal(demoTicket.equipments.revokeItems.length, 0);
  assert.equal(demoTicket.equipments.macCount, 3);
  assert.equal(demoTicket.paymentInfo.sumMoneyPaid, 300000);
  assert.equal((await fetchDeploymentPayment({ forceDemo: true })).paymentInfo.sumMoneyPaid, 300000);
  assert.equal((await clearDeploymentTicketMac({ forceDemo: true })).status, 'ok');
  assert.equal((await revealDeploymentPhone({ forceDemo: true })).phone, '0901000001');
  assert.equal(
    (await updateDeploymentCameraPhone({ phoneNumber: '0901234567', forceDemo: true })).status,
    'ok'
  );
  assert.equal((await fetchDeploymentEContracts({ forceDemo: true })).rows.length, 2);
  assert.equal((await syncDeploymentOnline({ forceDemo: true })).status, 'ok');
  assert.equal((await updateDeploymentConstruction({ outDoorReUsed: 5, forceDemo: true })).status, 'ok');
  assert.equal((await completeDeploymentTicket({ outDoorReUsed: 0, forceDemo: true })).status, 'ok');

  // Live mocked bridge verifying Grant -> x-resource-grant propagation
  const hadWin18 = Object.prototype.hasOwnProperty.call(globalThis, 'window');
  const prevWin18 = globalThis.window;
  const grantStore = new Map();
  const capturedFoxRequests = [];
  let clearedMac18 = false;
  let updatedCmrPhone18 = false;
  let completedTicket18 = false;
  try {
    globalThis.window = {
      RemoteInsideNative: {
        httpRequest(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          capturedFoxRequests.push(parsed);
          let bodyObj = { Succeeded: false };
          if (parsed.url === DEPLOYMENT_ENDPOINTS.partnerGetContract) {
            bodyObj = {
              Succeeded: true,
              Data: [
                {
                  type: 'tk',
                  url: 'https://fox-erp.fpt.net/app/tkbt/tk/ticket?q=LIVE_HASH_TOKEN',
                  isBackLog: false,
                },
              ],
            };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getTicketInfo) {
            bodyObj = {
              Succeeded: true,
              Data: {
                ObjId: 1000001,
                Contract: 'SGN123456',
                FullName: 'NGUYEN VAN MAU',
                StatusContract: 1,
                Grant: 'Fe26.2**demo-grant-token',
                DataFilter: sampleFilter,
                SupportInfInfo: [
                  { SupId: 900001, DepCode: 'TK.SGN123456.900001', Status: completedTicket18 ? 1 : 0, Flag: 1, ConstrucInfo: { OutDoorReUsed: 0 } },
                ],
              },
            };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getEquipmentOnDep) {
            bodyObj = {
              Succeeded: true,
              Data: [
                {
                  EfId: 1,
                  IdCode: 33096,
                  Name: 'Modem Demo',
                  Quantity: 1,
                  TypeId: 1,
                  IsMac: 1,
                  Mac: clearedMac18 ? '' : '001122334455',
                },
              ],
            };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getModemMetrics) {
            bodyObj = { Succeeded: true, Data: { Ip: '192.0.2.10', MacAddress: '00:11:22:33:44:55', StatusByPass: false } };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getPaymentInfo) {
            bodyObj = {
              Succeeded: true,
              Data: { SumMoneyPaid: 300000, SumMoneyUnPaid: 0, PaymentStatus: true, PaymentStatusDesc: 'Đã thanh toán' },
            };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.clearEquipment) {
            clearedMac18 = true;
            bodyObj = { Succeeded: true, Data: 1, Message: 'Clear OK' };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getEContractRecord) {
            bodyObj = { Succeeded: true, Data: [{ Id: 1, Code: 'EC-18', State: 'Signed' }] };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getContractPhone) {
            bodyObj = {
              Succeeded: true,
              Data: [
                {
                  ObjId: 1000001,
                  Type: 96,
                  Phone: updatedCmrPhone18 ? '090****567' : '090****009',
                  PhoneToken: updatedCmrPhone18 ? 'tok_cmr_new' : 'tok_cmr',
                  DescriptionVn: 'Số ĐT CMR',
                },
              ],
            };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.revealPhone) {
            const reqBody = parsed.data ? JSON.parse(parsed.data) : {};
            bodyObj = {
              Succeeded: true,
              Data: reqBody.Token === 'tok_cmr_new' ? '0901234567' : '0901000009',
            };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.updateCameraPhone) {
            updatedCmrPhone18 = true;
            bodyObj = { Succeeded: true, Message: 'Phone updated OK' };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.syncOnline) {
            bodyObj = { Succeeded: true, Message: 'Sync OK' };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.statusCompleted) {
            completedTicket18 = true;
            bodyObj = { Succeeded: true, Data: 1, Message: 'Completed OK' };
          }
          grantStore.set(
            parsed.reqId,
            JSON.stringify({
              ok: true,
              status: 200,
              finalUrl: parsed.url,
              responseText: JSON.stringify(bodyObj),
              responseHeaders: 'Content-Type: application/json\r\n',
            })
          );
          queueMicrotask(() => {
            if (typeof globalThis.window.__riNativeResolve === 'function') {
              globalThis.window.__riNativeResolve(parsed.reqId);
            }
          });
        },
        consumeResponse(reqId) {
          const val = grantStore.get(reqId) || '';
          grantStore.delete(reqId);
          return val;
        },
      },
    };

    const liveTicket = await fetchDeploymentTicket('SGN123456');
    assert.equal(liveTicket.status, 'ok');
    assert.equal(liveTicket.mode, 'live');
    assert.equal(liveTicket.grant, 'Fe26.2**demo-grant-token');
    assert.equal(liveTicket.paymentInfo.sumMoneyPaid, 300000);

    const clearRes = await clearDeploymentTicketMac({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      expectedContract: 'SGN123456',
      grant: liveTicket.grant,
    });
    assert.equal(clearRes.status, 'ok');
    assert.equal(clearRes.verification, 'readback_matched');

    const revRes = await revealDeploymentPhone({ token: 'tok1', objId: 1000001, supId: 900001, grant: liveTicket.grant });
    assert.equal(revRes.phone, '0901000009');
    const updPhoneRes = await updateDeploymentCameraPhone({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      expectedContract: 'SGN123456',
      oldPhoneNumberToken: 'tok_cmr',
      phoneNumber: '0901234567',
      grant: liveTicket.grant,
      readbackDelayMs: 0,
    });
    assert.equal(updPhoneRes.status, 'ok');
    assert.equal(updPhoneRes.verification, 'readback_matched');
    assert.equal(updPhoneRes.phone, '0901234567');
    assert.equal(updPhoneRes.phoneToken, 'tok_cmr_new');
    assert.equal(updPhoneRes.mutationAttempted, true);

    const payRes = await fetchDeploymentPayment({ objId: 1000001, supId: 900001, grant: liveTicket.grant });
    assert.equal(payRes.paymentInfo.paymentStatusDesc, 'Đã thanh toán');
    const syncRes = await syncDeploymentOnline({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      expectedContract: 'SGN123456',
      grant: liveTicket.grant,
    });
    assert.equal(syncRes.status, 'unknown');
    assert.equal(syncRes.mutationAttempted, true);

    const compRes = await completeDeploymentTicket({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      expectedContract: 'SGN123456',
      outDoorReUsed: 2,
      reasonHiFPT: 2,
      grant: liveTicket.grant,
    });
    assert.equal(compRes.status, 'ok');
    assert.equal(compRes.outcome, 'succeeded');
    assert.equal(compRes.verification, 'readback_matched');
    assert.equal(compRes.mutationAttempted, true);

    for (const ep of [
      DEPLOYMENT_ENDPOINTS.getEquipmentOnDep,
      DEPLOYMENT_ENDPOINTS.getPaymentInfo,
      DEPLOYMENT_ENDPOINTS.clearEquipment,
      DEPLOYMENT_ENDPOINTS.revealPhone,
      DEPLOYMENT_ENDPOINTS.updateCameraPhone,
      DEPLOYMENT_ENDPOINTS.syncOnline,
      DEPLOYMENT_ENDPOINTS.statusCompleted,
    ]) {
      const req = capturedFoxRequests.find((r) => r.url === ep);
      assert.ok(req, `Expected request to ${ep}`);
      assert.equal(req.headers['x-resource-grant'], 'Fe26.2**demo-grant-token', `Expected x-resource-grant on ${ep}`);
    }
    assert.equal(
      capturedFoxRequests.filter((r) => r.url === DEPLOYMENT_ENDPOINTS.updateCameraPhone).length,
      1,
      'CMR phone update must make exactly 1 HTTP call (no retry)'
    );
    assert.equal(
      capturedFoxRequests.filter((r) => r.url === DEPLOYMENT_ENDPOINTS.statusCompleted).length,
      1,
      'Controlled deployment completion must make exactly 1 HTTP call (no retry)'
    );
  } finally {
    if (hadWin18) {
      globalThis.window = prevWin18;
    } else {
      delete globalThis.window;
    }
  }

  for (const token of [
    'deploy_ticket',
    '/api/ticket/get-ticket-info',
    '/api/equipment/clear-equipment',
    '/api/contract/sync-online',
    '/api/status/completed',
    '/api/contract/reveal-phone',
    '/api/contract/update-number-phone-camera',
    '/api/payment/get-payment-info',
    '/api/record/get-e-contract-record',
  ]) {
    assert.ok(userscriptContent.includes(token), `Userscript must include ${token}`);
    assert.ok(androidAssetContent.includes(token), `Android bundle must include ${token}`);
  }
  assert.equal(
    forbiddenDemoDataRe.test(userscriptContent) || forbiddenDemoDataRe.test(androidAssetContent),
    false,
    'Built deployment ticket bundles must pass forbiddenDemoDataRe with 0 matches'
  );
  console.log('   OK: FOX-ERP Phiếu triển khai tests passed.');

  console.log('19. Testing Unified 1-Time IAM + Azure AD SSO Warmup & Sync...');
  assert.equal(PORTALS.inside.iamSso, true);
  assert.equal(PORTALS.port.iamSso, true);
  assert.equal(PORTALS.recall.iamSso, true);
  assert.equal(PORTALS.radius.iamSso, true);
  assert.equal(PORTALS.camera.iamSso, false);
  assert.equal(IAM_SSO_TARGETS.length, 6);
  assert.equal(
    IAM_SSO_TARGETS.find((t) => t.id === 'partner').url,
    DEPLOYMENT_ENDPOINTS.partnerMonitor,
    'IAM_SSO_TARGETS partner URL must match DEPLOYMENT_ENDPOINTS.partnerMonitor'
  );
  assert.equal(
    IAM_SSO_TARGETS.some((t) => t.portalId === 'camera' || /fcam\.vn/.test(t.url)),
    false,
    'IAM_SSO_TARGETS must exclude Camera portal'
  );

  const prevWin19 = globalThis.window;
  const hadWin19 = 'window' in globalThis;
  try {
    clearWarmSessionCache();
    let warmCalls = [];
    let httpCalls = [];
    let warmOutcomes = {};
    let portalIndexCount = 0;
    let partnerAuthRecovered = false;
    let portalCookieWarmed = false;
    let mvcInsideRecovered = false;

    const fakePending = new Map();
    globalThis.window = {
      location: { hostname: 'appassets.androidplatform.net', pathname: '/assets/remote-inside.html' },
      __riNativePending: fakePending,
      RemoteInsideNative: {
        httpRequest(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          httpCalls.push(parsed.url);
          queueMicrotask(() => {
            let status = 200;
            let finalUrl = parsed.url;
            let responseText = '<html>OK</html>';

            if (parsed.url === PORT_ENDPOINTS.portIndexPage) {
              portalIndexCount += 1;
              if (!portalCookieWarmed) {
                finalUrl = 'http://port.fpt.net/LoginPage.aspx';
                responseText = '<html><title>Login</title></html>';
              } else {
                finalUrl = PORT_ENDPOINTS.portIndexPage;
                responseText = '<html><a href="http://mvcport.fpt.net/ftth_newport/contract/index?mvct=warmtoken19">FTTH</a></html>';
              }
            } else if (parsed.url.startsWith(PORT_ENDPOINTS.indexPage)) {
              finalUrl = parsed.url;
              responseText = '<html><div>FTTH NEW</div></html>';
            } else if (parsed.url === PORTALS.radius.url) {
              if (!warmCalls.includes(PORTALS.radius.url)) {
                finalUrl = 'http://iam.fpt.net/auth/realms/fpt/protocol/openid-connect/auth';
                responseText = '<html><title>IAM</title></html>';
              }
            } else if (parsed.url === PORTALS.camera.url) {
              finalUrl = 'https://fli-mngt.fcam.vn/login';
              responseText = '<html><input type="password" /></html>';
            } else if (parsed.url === DEPLOYMENT_ENDPOINTS.partnerGetContract) {
              if (!partnerAuthRecovered) {
                status = 401;
                finalUrl = 'http://iam.fpt.net/auth/realms/fpt';
                responseText = 'Unauthorized';
              } else {
                responseText = JSON.stringify({
                  Succeeded: true,
                  Data: [
                    {
                      type: 'tk',
                      url: 'https://fox-erp.fpt.net/app/tkbt/tk/ticket?q=h19',
                      isBackLog: false,
                    },
                  ],
                });
              }
            } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getTicketInfo) {
              responseText = JSON.stringify({
                Succeeded: true,
                Data: {
                  ObjId: 1000001,
                  Contract: 'SGN123456',
                  FullName: 'NGUYEN VAN MAU',
                  SupportInfInfo: [{ SupId: 900001, DepCode: 'TK.SGN123456.900001' }],
                },
              });
            } else if (parsed.url === INSIDE_ENDPOINTS.bypass.page) {
              if (!mvcInsideRecovered) {
                status = 401;
                finalUrl = 'http://iam.fpt.net/auth/realms/fpt';
                responseText = 'Unauthorized';
              } else {
                responseText = '<html><body><input id="hdUser" value="demo.user" /></body></html>';
              }
            } else {
              responseText = JSON.stringify({ Succeeded: true, Data: [] });
            }

            globalThis.window.__riNativeResolve(
              parsed.reqId,
              JSON.stringify({
                ok: status >= 200 && status < 400,
                status,
                finalUrl,
                responseText,
                responseHeaders: '',
              })
            );
          });
        },
        warmPortalSession(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          warmCalls.push(parsed.url);
          queueMicrotask(() => {
            const override = warmOutcomes[parsed.url];
            if (parsed.url === PORTALS.port.url && (!override || override.ok)) {
              portalCookieWarmed = true;
            }
            if (parsed.url === DEPLOYMENT_ENDPOINTS.partnerMonitor) {
              partnerAuthRecovered = true;
            }
            if (parsed.url === 'http://mvc.inside.fpt.net/') {
              mvcInsideRecovered = true;
            }
            const resObj = override || {
              ok: true,
              status: 'ok',
              finalUrl: parsed.url,
              sawAuth: true,
            };
            globalThis.window.__riNativeResolve(parsed.reqId, JSON.stringify(resObj));
          });
        },
      },
    };

    assert.equal(canWarmPortalSession(), true);

    const w1 = await warmPortalSession(PORTALS.inside.url, { timeout: 10000 });
    assert.equal(w1.ok, true);
    assert.equal(w1.status, 'ok');
    const w2 = await warmPortalSession(PORTALS.inside.url, { timeout: 10000 });
    assert.equal(w2.cached, true);
    assert.equal(warmCalls.filter((u) => u === PORTALS.inside.url).length, 1);

    clearWarmSessionCache();
    warmCalls = [];
    warmOutcomes[PORTALS.recall.url] = {
      ok: false,
      status: 'needs_login',
      finalUrl: 'http://iam.fpt.net/auth/realms/fpt',
      sawAuth: true,
    };
    let afterPortRan = false;
    let progressCount = 0;
    const syncRes = await syncIamSsoSessions({
      targets: IAM_SSO_TARGETS,
      skipHost: 'inside.fpt.net',
      force: true,
      afterTarget: async (target) => {
        if (target.id === 'port') afterPortRan = true;
      },
      onProgress: () => {
        progressCount += 1;
      },
    });
    assert.equal(progressCount, 6);
    assert.equal(afterPortRan, true);
    assert.equal(warmCalls.includes(PORTALS.inside.url), false, 'skipHost must skip redundant warmup on signed-in host');
    assert.equal(warmCalls.includes(PORTALS.port.url), true);
    assert.equal(syncRes.okTargets.length, 5);
    assert.equal(syncRes.needsLoginTargets.length, 1);
    assert.equal(syncRes.needsLoginTargets[0].id, 'recall');

    clearWarmSessionCache();
    warmCalls = [];
    const radiusSession = await checkPortalSession(PORTALS.radius);
    assert.equal(radiusSession.state, 'ok', 'checkPortalSession must auto-warm IAM portal on Android');
    assert.equal(warmCalls.includes(PORTALS.radius.url), true);

    const camCallsBefore = warmCalls.length;
    const camSession = await checkPortalSession(PORTALS.camera);
    assert.equal(camSession.state, 'iam_expired', 'Camera must stay separate from IAM warmup');
    assert.equal(warmCalls.length, camCallsBefore);

    clearWarmSessionCache();
    warmCalls = [];
    portalCookieWarmed = false;
    const bootRes = await bootstrapMvcPortSession();
    assert.equal(bootRes.ok, true, 'bootstrapMvcPortSession must recover Port session via warmPortalSession');
    assert.equal(warmCalls.includes(PORTALS.port.url), true);
    assert.ok(portalIndexCount >= 2);

    clearWarmSessionCache();
    warmCalls = [];
    partnerAuthRecovered = false;
    const recoveredDeploy = await fetchDeploymentTicket('SGN123456');
    assert.equal(recoveredDeploy.status, 'ok', 'fetchDeploymentTicket must warm Partner/FOX-ERP when expired');
    assert.equal(warmCalls.includes(DEPLOYMENT_ENDPOINTS.partnerMonitor), true);

    clearWarmSessionCache();
    warmCalls = [];
    mvcInsideRecovered = false;
    const recoveredBypass = await fetchInsideByPassMeta({ forceRefresh: true });
    assert.equal(recoveredBypass.status, 'ok', 'fetchInsideByPassMeta must warm mvc.inside when expired');
    assert.equal(warmCalls.includes('http://mvc.inside.fpt.net/'), true);
  } finally {
    clearWarmSessionCache();
    if (hadWin19) {
      globalThis.window = prevWin19;
    } else {
      delete globalThis.window;
    }
  }

  // Port 401 stale mvct token -> silent IAM OIDC recovery & syncIamSsoSessions hook failure tests
  assert.equal(
    parseMvcPortTokenFromSetCookieHeaders(
      'Content-Type: text/html\r\nSet-Cookie: MVCPORT_TOKEN=oldtok; path=/\r\nSet-Cookie: MVCPORT_TOKEN_PROD=newtok99; path=/'
    ),
    'newtok99',
    'parseMvcPortTokenFromSetCookieHeaders must prefer suffixed MVCPORT_TOKEN_<ENV>'
  );
  assert.equal(
    parseMvcPortTokenFromSetCookieHeaders('set-cookie: MVCPORT_TOKEN=onlybase; Path=/'),
    'onlybase'
  );
  assert.ok(
    PORTALS.port.loginUrl && PORTALS.port.loginUrl.includes('client_id=mvc-port') && PORTALS.port.loginUrl.includes('prompt=login'),
    'PORTALS.port.loginUrl must force fresh OIDC token exchange (prompt=login)'
  );

  const prevWinPortOidc = globalThis.window;
  const hadWinPortOidc = 'window' in globalThis;
  try {
    clearWarmSessionCache();
    let oidcRefreshed = false;
    let oidcShouldFail = false;
    let warmPayloads = [];

    globalThis.window = {
      location: { hostname: 'appassets.androidplatform.net', pathname: '/assets/remote-inside.html' },
      __riNativePending: new Map(),
      RemoteInsideNative: {
        httpRequest(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          queueMicrotask(() => {
            let status = 200;
            let finalUrl = parsed.url;
            let responseText = '<html>OK</html>';
            let responseHeaders = '';

            if (parsed.url === PORT_ENDPOINTS.portIndexPage) {
              const mvctVal = oidcRefreshed ? 'freshOidcTok' : 'staleTok401';
              responseText = `<html><frameset><frame src="LeftMenu.aspx?mvct=${mvctVal}&amp;mvcu=demo" /></frameset></html>`;
            } else if (parsed.url.startsWith(PORT_ENDPOINTS.indexPage)) {
              if (!parsed.url.includes('Token=freshOidcTok')) {
                status = 401;
                responseText = '401 - Unauthorized: Access is denied due to invalid credentials.';
              } else {
                responseText = '<html><div>FTTH NEW OK</div></html>';
              }
            }

            globalThis.window.__riNativeResolve(
              parsed.reqId,
              JSON.stringify({
                ok: status >= 200 && status < 400,
                status,
                finalUrl,
                responseText,
                responseHeaders,
              })
            );
          });
        },
        warmPortalSession(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          warmPayloads.push(parsed);
          queueMicrotask(() => {
            if (parsed.url === PORT_ENDPOINTS.oidcSilentAuth && !oidcShouldFail) {
              oidcRefreshed = true;
              globalThis.window.__riNativeResolve(
                parsed.reqId,
                JSON.stringify({
                  ok: true,
                  status: 'ok',
                  finalUrl: PORT_ENDPOINTS.portIndexPage,
                  sawAuth: true,
                })
              );
              return;
            }
            if (oidcShouldFail) {
              globalThis.window.__riNativeResolve(
                parsed.reqId,
                JSON.stringify({
                  ok: false,
                  status: 'needs_login',
                  finalUrl: 'http://iam.fpt.net/auth/realms/fpt/protocol/openid-connect/auth',
                  sawAuth: true,
                })
              );
              return;
            }
            globalThis.window.__riNativeResolve(
              parsed.reqId,
              JSON.stringify({ ok: true, status: 'ok', finalUrl: parsed.url, sawAuth: false })
            );
          });
        },
      },
    };

    const recoveredBoot = await bootstrapMvcPortSession();
    assert.equal(recoveredBoot.ok, true, 'bootstrapMvcPortSession must recover 401 via silent OIDC');
    assert.equal(recoveredBoot.refreshedViaOidc, true);
    assert.ok(
      warmPayloads.some(
        (p) => p.url === PORT_ENDPOINTS.oidcSilentAuth && p.targetHost === 'port.fpt.net'
      ),
      'Silent OIDC warmup must pass targetHost=port.fpt.net'
    );

    // Case 2: silent OIDC needs interactive login -> must return needs_login + prompt=login loginUrl & update syncIamSsoSessions
    oidcRefreshed = false;
    oidcShouldFail = true;
    const failedBoot = await bootstrapMvcPortSession();
    assert.equal(failedBoot.ok, false);
    assert.equal(failedBoot.reason, 'needs_login');
    assert.equal(failedBoot.loginUrl, PORT_ENDPOINTS.oidcPromptLogin);

    clearWarmSessionCache();
    oidcShouldFail = false;
    const portTargetOnly = IAM_SSO_TARGETS.filter((t) => t.id === 'port');
    const hookFailSync = await syncIamSsoSessions({
      targets: portTargetOnly,
      force: true,
      afterTarget: async () => ({
        ok: false,
        status: 'needs_login',
        loginUrl: PORT_ENDPOINTS.oidcPromptLogin,
      }),
    });
    assert.equal(hookFailSync.okTargets.length, 0, 'syncIamSsoSessions must NOT mark target ok when afterTarget returns ok:false');
    assert.equal(hookFailSync.needsLoginTargets.length, 1);
    assert.equal(hookFailSync.results[0].res.loginUrl, PORT_ENDPOINTS.oidcPromptLogin);
  } finally {
    clearWarmSessionCache();
    if (hadWinPortOidc) {
      globalThis.window = prevWinPortOidc;
    } else {
      delete globalThis.window;
    }
  }

  for (const host of ['iam.fpt.net', 'login.microsoftonline.com']) {
    assert.ok(
      userscriptContent.includes(`// @connect      ${host}`),
      `Userscript header must include @connect ${host}`
    );
  }
  const mainActivitySrc = fs.readFileSync(
    path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'java', 'com', 'remoteinside', 'app', 'MainActivity.kt'),
    'utf8'
  );
  const layoutXmlSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res', 'layout', 'activity_main.xml'),
    'utf8'
  );
  for (const token of [
    'ssoWebView',
    'fun warmPortalSession',
    'fun loadPortalBackground',
    'fun evalPortalJs',
    'fun showPortalOverlay',
    '(portalLoginActive || portalLoginSawAuthHost)',
    'private fun isAuthHost',
    'private fun isLoginPath',
    'window.__riOnPortalBrowserClosed',
    'WebStorage.getInstance()',
    'deleteOrigin',
    'WebViewDatabase.getInstance',
    'clearFormData',
    'clearHttpAuthUsernamePassword',
    'CountDownLatch',
    'saveFormData = false',
    'redirect_uri',
    'targetHost',
    'allowAuthEntry',
  ]) {
    assert.ok(mainActivitySrc.includes(token), `MainActivity.kt must contain ${token}`);
  }
  assert.ok(layoutXmlSrc.includes('android:id="@+id/ssoWebView"'), 'activity_main.xml must include ssoWebView');
  assert.ok(
    /android:id="@\+id\/portalOverlay"[\s\S]{0,260}android:visibility="invisible"/.test(layoutXmlSrc),
    'portalOverlay in activity_main.xml must use android:visibility="invisible" to preserve WebView layout dimensions'
  );
  for (const bundleToken of [
    'warmPortalSession',
    'syncIamSsoSessions',
    'Đăng nhập IAM (1 lần cho tất cả)',
    'bootstrapAndroidAuthGate',
    'renderAuthGatePanel',
    'handleAndroidLogout',
    'Đăng nhập cổng nội bộ FPT',
    'Đăng xuất & Đổi tài khoản FPT',
  ]) {
    assert.ok(androidAssetContent.includes(bundleToken), `Android bundle must include ${bundleToken}`);
    assert.ok(userscriptContent.includes(bundleToken), `Userscript bundle must include ${bundleToken}`);
  }
  console.log('   OK: Unified 1-Time IAM + Azure AD SSO tests passed.');

  console.log('20. Testing Vật tư thu hồi (NextGen Blazor DOM bridge) adapter & bundles...');
  assert.equal(PORTALS.recall.status, 'priority');
  assert.ok(PORTALS.recall.actions.some((a) => a.id === 'manage_recall'));
  assert.equal(
    isRecallPortalLocation({ hostname: 'nextgen.fpt.net', pathname: '/resource/recall/' }),
    true
  );
  assert.equal(
    isRecallTicketLocation({ hostname: 'nextgen.fpt.net', pathname: '/resource/recall/recall-ticket' }),
    true
  );
  assert.equal(
    isRecallTicketLocation({ hostname: 'nextgen.fpt.net', pathname: '/resource/recall/' }),
    false
  );

  // Pending recall contract storage handoff (set, consume once, expired rejected)
  const recallStore = new Map();
  const recallStorageAdapter = {
    get: (k) => (recallStore.has(k) ? recallStore.get(k) : null),
    set: (k, v) => recallStore.set(k, v),
  };
  assert.equal(setPendingRecallContract('  sgn 123456 ', recallStorageAdapter), true);
  assert.equal(consumePendingRecallContract(180000, recallStorageAdapter), 'SGN123456');
  assert.equal(consumePendingRecallContract(180000, recallStorageAdapter), '');
  recallStorageAdapter.set(STORAGE_KEYS.RECALL_PENDING_CONTRACT, {
    contractId: 'SGN123456',
    ts: Date.now() - 300000,
  });
  assert.equal(consumePendingRecallContract(180000, recallStorageAdapter), '');

  // Build lightweight mock Blazor DOM matching nextgen.fpt.net/resource/recall/recall-ticket
  const clicks = [];
  const makeMockBtn = (label, { ariaLabel = '', cls = 'rz-button', disabled = false, id = '' } = {}) => ({
    id,
    innerText: label,
    className: cls,
    disabled,
    getAttribute: (k) => (k === 'aria-label' ? ariaLabel : ''),
    click: () => clicks.push(id || label),
  });

  const makeMockRow = ({
    cells,
    editableName = '',
    hasAddSubBtn = false,
    rowIdx = 0,
  }) => {
    const tdNodes = cells.map((text) => ({ innerText: text }));
    const editableSpan = editableName
      ? {
          id: 'equipmentname',
          innerText: editableName,
          click: () => clicks.push(`edit:${rowIdx}:${editableName}`),
        }
      : null;
    const addSubBtn = hasAddSubBtn
      ? makeMockBtn('add Thêm thiết bị phụ', { id: `addSub:${rowIdx}` })
      : null;
    return {
      querySelectorAll: (sel) => {
        if (sel === 'td') return tdNodes;
        if (sel === 'button') return addSubBtn ? [addSubBtn] : [];
        return [];
      },
      querySelector: (sel) => {
        if (sel.includes('equipmentname')) return editableSpan;
        return null;
      },
    };
  };

  const ticket0Inner = {
    id: '900001',
    className: 'Card-Ticket Card-Ticket-Selected',
    click: () => clicks.push('ticket:0'),
  };
  const ticket1Inner = {
    id: '900002',
    className: 'Card-Ticket',
    click: () => clicks.push('ticket:1'),
  };
  const ticketCards = [
    {
      innerText:
        '1 TIN/PNC Ngày tạo phiếu: 09/11/2026 09:00:00 Người tạo phiếu: ktv.mau01 Ngày cập nhật:23/11/2026 10:30:00 Người cập nhật:ktv.mau02 Thông số thi công:HCM-ODC-01/HO/01-01-G',
      className: 'ticketinf Card-Ticket-Selected',
      querySelector: (sel) => {
        if (sel === '.Card-Ticket') return ticket0Inner;
        if (sel.includes('.rounded-full')) return { innerText: '1' };
        if (sel === '.text-base') return { innerText: 'TIN/PNC' };
        return null;
      },
    },
    {
      innerText:
        '2 TIN/PNC Ngày tạo phiếu: 23/11/2026 11:00:00 Người tạo phiếu: ktv.mau01 Ngày cập nhật:23/11/2026 11:05:00 Người cập nhật:ktv.mau01 Thông số thi công:HCM-ODC-01/HO/01-01-G',
      className: 'ticketinf',
      querySelector: (sel) => {
        if (sel === '.Card-Ticket') return ticket1Inner;
        if (sel.includes('.rounded-full')) return { innerText: '2' };
        if (sel === '.text-base') return { innerText: 'TIN/PNC' };
        return null;
      },
    },
  ];

  const mockRows = [
    makeMockRow({
      rowIdx: 0,
      editableName: '',
      hasAddSubBtn: true,
      cells: [
        'Access Point AX3000 (Mẫu)',
        'add Thêm thiết bị phụ',
        'Modem',
        '001122334455',
        '1',
        'Đã nhập kho',
        'Không đầy đủ',
        'ktv.mau02',
        '23/11/2026 10:30:00',
        'Thanh lý hợp đồng tại nhà',
        'Hàng tái sử dụng',
        'Hàng tái sử dụng Xem flow Tái-xuất',
        'Có',
        'SR',
      ],
    }),
    makeMockRow({
      rowIdx: 1,
      editableName: 'FPT Play Box 650 (Mẫu)',
      hasAddSubBtn: true,
      cells: [
        'FPT Play Box 650 (Mẫu)',
        'add Thêm thiết bị phụ',
        'Box OTT',
        '',
        '1',
        'Thu hồi không thành công',
        '',
        '',
        '',
        'Thanh lý hợp đồng tại nhà',
        'Hàng nhập lại',
        'Hàng tái sử dụng',
        'Có',
        'SR',
      ],
    }),
    makeMockRow({
      rowIdx: 2,
      editableName: 'HDMI',
      hasAddSubBtn: false,
      cells: [
        '',
        'HDMI',
        'Vật tư thu hồi khác',
        '',
        '1',
        'Thu hồi không thành công',
        '',
        '',
        '',
        'Thanh lý hợp đồng tại nhà',
        'Hàng nhập lại',
        'Hàng tái sử dụng',
        'Có',
        'SR',
      ],
    }),
    makeMockRow({
      rowIdx: 3,
      editableName: 'Nguồn Box 650',
      hasAddSubBtn: false,
      cells: [
        '',
        'Nguồn Box 650',
        'Vật tư thu hồi khác',
        '',
        '1',
        'Thu hồi không thành công',
        '',
        '',
        '',
        'Thanh lý hợp đồng tại nhà',
        'Hàng nhập lại',
        'Hàng tái sử dụng',
        'Có',
        'SR',
      ],
    }),
  ];

  const createTicketPlusBtn = makeMockBtn('add_circle_outline', {
    ariaLabel: 'Button',
    id: 'createPlus',
  });
  const createTicketMenuBtn = makeMockBtn('arrow_drop_down', {
    ariaLabel: 'Open',
    id: 'createMenu',
  });
  const addEquipBtn = makeMockBtn('Thêm thiết bị', {
    cls: 'mud-button-root',
    id: 'addEquip',
  });
  const sendNoteBtn = makeMockBtn('send', { id: 'sendNote' });
  const searchBtn = makeMockBtn('search', { cls: 'rz-button', id: 'searchSubmit' });

  const dispatchedEvents = [];
  const noteInput = {
    value: '',
    dispatchEvent: (e) => dispatchedEvents.push(`note:${e.type}`),
  };
  const searchInput = {
    value: '',
    parentElement: {
      querySelectorAll: (sel) => (sel === 'button' ? [searchBtn] : []),
    },
    dispatchEvent: (e) => dispatchedEvents.push(`search:${e.type}`),
  };

  const mockRecallDoc = {
    title: 'SGN123456',
    body: { innerText: 'DANH SÁCH PHIẾU THU HỒI - SGN123456' },
    querySelector: (sel) => {
      if (sel === '.rz-data-grid') {
        return {
          querySelectorAll: (sub) => (sub === 'tbody tr' ? mockRows : []),
        };
      }
      if (sel === '.rz-splitbutton') {
        return {
          querySelector: (sub) => (sub.includes('Button') ? createTicketPlusBtn : null),
          querySelectorAll: (sub) =>
            sub === 'button' ? [createTicketPlusBtn, createTicketMenuBtn] : [],
        };
      }
      if (sel.includes('Nhập số hợp đồng')) return searchInput;
      if (sel === '.rz-dialog.rz-open') return null;
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel.includes('h1')) return [{ innerText: 'Phiếu số 1' }];
      if (sel === '.ticketinf') return ticketCards;
      if (sel === '.rz-form-field') {
        return [
          {
            querySelector: (sub) => {
              if (sub.includes('label')) return { innerText: 'Thêm ghi chú mới..' };
              if (sub.includes('input')) return noteInput;
              return null;
            },
          },
        ];
      }
      if (sel === 'button') {
        return [createTicketPlusBtn, createTicketMenuBtn, addEquipBtn, sendNoteBtn, searchBtn];
      }
      return [];
    },
  };

  const parsedSnap = parseRecallTicketFromDocument(mockRecallDoc, {
    hostname: 'nextgen.fpt.net',
    pathname: '/resource/recall/recall-ticket',
  });
  assert.equal(parsedSnap.onRecallTicketPage, true);
  assert.equal(parsedSnap.contract, 'SGN123456');
  assert.equal(parsedSnap.activeTicketTitle, 'Phiếu số 1');
  assert.equal(parsedSnap.tickets.length, 2);
  assert.equal(parsedSnap.activeTicket.ticketNumber, '1');
  assert.equal(parsedSnap.activeTicket.constructionSpec, 'HCM-ODC-01/HO/01-01-G');
  assert.equal(parsedSnap.items.length, 4);
  assert.equal(parsedSnap.items[0].canEdit, false);
  assert.equal(parsedSnap.items[0].canAddAccessory, true);
  assert.equal(parsedSnap.items[0].ruleCondition, 'Hàng tái sử dụng');
  assert.equal(parsedSnap.items[1].canEdit, true);
  assert.equal(parsedSnap.items[1].isAccessory, false);
  assert.equal(parsedSnap.items[2].isAccessory, true);
  assert.equal(parsedSnap.items[2].canEdit, true);
  assert.equal(parsedSnap.items[2].canAddAccessory, false);
  assert.deepEqual(parsedSnap.stats, {
    totalItems: 4,
    importedCount: 1,
    editableCount: 3,
    pendingCount: 3,
  });

  // Trigger DOM bridge actions and verify exact elements clicked
  assert.equal(triggerRecallEditEquipment(mockRecallDoc, 0).ok, false, 'Must reject non-editable imported row');
  const editRes = triggerRecallEditEquipment(mockRecallDoc, 1);
  assert.equal(editRes.ok, true);
  assert.equal(editRes.itemName, 'FPT Play Box 650 (Mẫu)');
  assert.equal(triggerRecallEditEquipment(mockRecallDoc, 2).ok, true);
  assert.equal(triggerRecallAddEquipment(mockRecallDoc).ok, true);
  assert.equal(triggerRecallAddAccessory(mockRecallDoc, 0).ok, true);
  assert.equal(triggerRecallCreateTicket(mockRecallDoc).ok, true);
  assert.equal(triggerRecallSelectTicket(mockRecallDoc, 1).ok, true);
  assert.equal(triggerRecallSubmitNote(mockRecallDoc, '').ok, false);
  assert.equal(triggerRecallSubmitNote(mockRecallDoc, '  Khach hen chieu  ').ok, true);
  assert.equal(noteInput.value, 'Khach hen chieu');
  assert.equal(triggerRecallSearchOnPage(mockRecallDoc, ' sgn123456 ').ok, true);
  assert.equal(searchInput.value, 'SGN123456');

  assert.deepEqual(clicks, [
    'edit:1:FPT Play Box 650 (Mẫu)',
    'edit:2:HDMI',
    'addEquip',
    'addSub:0',
    'createPlus',
    'ticket:1',
    'sendNote',
    'searchSubmit',
  ]);
  assert.ok(dispatchedEvents.includes('note:input') && dispatchedEvents.includes('note:change'));
  assert.ok(dispatchedEvents.includes('search:input') && dispatchedEvents.includes('search:change'));

  // Demo mode checks
  const demoRecallSnap = buildDemoRecallSnapshot('sgn123456');
  assert.equal(demoRecallSnap.contract, 'SGN123456');
  assert.equal(demoRecallSnap.items.length, 4);
  const demoCtx = await loadRecallTicketContext('SGN123456', { forceDemo: true });
  assert.equal(demoCtx.status, 'ok');
  assert.equal(demoCtx.mode, 'demo');
  const demoSummaryRes = await executePortalAction('recall', 'lookup_recall', 'SGN123456', {
    forceDemo: true,
  });
  assert.equal(demoSummaryRes.status, 'ok');
  assert.equal(demoSummaryRes.mode, 'demo');
  const badRecallRes = await runRecallAction('lookup_recall', 'ab', { forceDemo: true });
  assert.equal(badRecallRes.status, 'validation_error');

  // Empty-ticket contract check ("Hợp đồng chưa có phiếu thu hồi.") + Android isolated VM bridge test
  const emptyTicketDoc = {
    title: 'SGN999999',
    body: { innerText: 'DANH SÁCH PHIẾU THU HỒI - SGN999999 Hợp đồng chưa có phiếu thu hồi.' },
    querySelectorAll: () => [],
    querySelector: () => null,
  };
  const emptySnap = parseRecallTicketFromDocument(emptyTicketDoc, {
    hostname: 'nextgen.fpt.net',
    pathname: '/resource/recall/recall-ticket',
  });
  assert.equal(emptySnap.contract, 'SGN999999');
  assert.equal(emptySnap.hasEmptyNotice, true);
  assert.equal(emptySnap.tickets.length, 0);

  const prevWin20 = globalThis.window;
  const hadWin20 = 'window' in globalThis;
  try {
    let mobileDrawerOpened = false;
    let searchedValue = '';
    let overlayShownTitle = '';
    let editClickedInVm = false;

    const vmRecallTicketDoc = {
      title: 'SGN123456',
      body: { innerText: 'DANH SÁCH PHIẾU THU HỒI - SGN123456 Phiếu số 1' },
      querySelector: (sel) => {
        if (sel === '.rz-data-grid') {
          return {
            querySelectorAll: (s) =>
              s === 'tbody tr'
                ? [
                    {
                      querySelectorAll: (q) =>
                        q === 'td'
                          ? [
                              { innerText: 'Modem AX3000' },
                              { innerText: '' },
                              { innerText: 'Modem' },
                              { innerText: 'AABBCCDDEEFF' },
                              { innerText: '1' },
                              { innerText: 'Thu hồi không thành công' },
                            ]
                          : [],
                      querySelector: (q) =>
                        q.includes('equipmentname')
                          ? {
                              innerText: 'Modem AX3000',
                              click: () => {
                                editClickedInVm = true;
                              },
                            }
                          : null,
                    },
                  ]
                : [],
          };
        }
        return null;
      },
      querySelectorAll: (sel) => {
        if (sel === 'h1,h2,h3,h4') return [{ innerText: 'Phiếu số 1' }];
        if (sel === '.ticketinf') {
          return [
            {
              id: '5001',
              className: 'ticketinf Card-Ticket-Selected',
              innerText: '1 TIN/PNC Ngày tạo phiếu: 24/11/2026',
              querySelector: () => null,
            },
          ];
        }
        return [];
      },
    };

    const vmSearchInput = {
      value: '',
      get offsetParent() {
        return mobileDrawerOpened ? {} : null;
      },
      dispatchEvent: () => {},
      parentElement: {
        querySelectorAll: () => [
          {
            innerText: 'search',
            className: 'rz-button',
            click: () => {
              searchedValue = vmSearchInput.value;
              setTimeout(() => {
                recallSandbox.location = {
                  href: 'https://nextgen.fpt.net/resource/recall/recall-ticket?q=vm1',
                  hostname: 'nextgen.fpt.net',
                  pathname: '/resource/recall/recall-ticket',
                };
                recallSandbox.document = vmRecallTicketDoc;
              }, 30);
            },
          },
        ],
      },
    };

    const vmRecallHomeDoc = {
      title: 'Quản lý vật tư thu hồi',
      body: { innerText: 'Quản lý vật tư thu hồi' },
      querySelector: (sel) => {
        if (sel.includes('hợp đồng')) return vmSearchInput;
        return null;
      },
      querySelectorAll: (sel) => {
        if (sel.includes('mud-icon-button')) {
          return [
            {
              innerText: 'menu',
              disabled: false,
              click: () => {
                mobileDrawerOpened = true;
              },
            },
          ];
        }
        return [];
      },
    };

    const recallSandbox = vm.createContext({
      location: {
        href: 'https://nextgen.fpt.net/resource/recall/',
        hostname: 'nextgen.fpt.net',
        pathname: '/resource/recall/',
      },
      document: vmRecallHomeDoc,
    });
    recallSandbox.window = recallSandbox;

    globalThis.window = {
      location: { hostname: 'appassets.androidplatform.net', pathname: '/assets/remote-inside.html' },
      __riNativePending: new Map(),
      RemoteInsideNative: {
        httpRequest() {},
        showPortalOverlay(title) {
          overlayShownTitle = title;
        },
        loadPortalBackground(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          recallSandbox.location = {
            href: 'https://nextgen.fpt.net/resource/recall/',
            hostname: 'nextgen.fpt.net',
            pathname: '/resource/recall/',
          };
          recallSandbox.document = vmRecallHomeDoc;
          delete recallSandbox.__riRecallDom;
          queueMicrotask(() => {
            globalThis.window.__riNativeResolve(
              parsed.reqId,
              JSON.stringify({ ok: true, status: 'ok', finalUrl: parsed.url })
            );
          });
        },
        evalPortalJs(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          const wrapped =
            '(function(){try{var __fn=function(){\n' +
            parsed.script +
            '\n};var __val=__fn();return JSON.stringify({ok:true,status:"ok",finalUrl:String(location.href||""),value:__val===undefined?null:__val});}catch(__err){return JSON.stringify({ok:false,status:"js_error",finalUrl:String(location.href||""),error:String(__err&&__err.message?__err.message:__err)});}})();';
          const outJson = vm.runInContext(wrapped, recallSandbox);
          queueMicrotask(() => {
            globalThis.window.__riNativeResolve(parsed.reqId, outJson);
          });
        },
      },
    };

    assert.equal(canControlAndroidPortal(), true);
    const androidRecallCtx = await loadRecallTicketContext('SGN123456', {
      pageLocation: globalThis.window.location,
      pageDocument: {},
    });
    assert.equal(mobileDrawerOpened, true, 'Android recall bridge must expand collapsed mobile search bar');
    assert.equal(searchedValue, 'SGN123456');
    assert.equal(androidRecallCtx.status, 'ok');
    assert.equal(androidRecallCtx.mode, 'live');
    assert.equal(androidRecallCtx.snapshot.contract, 'SGN123456');
    assert.equal(androidRecallCtx.snapshot.items.length, 1);

    const editPortalRes = await triggerRecallPortalAction(
      'edit_equipment',
      { rowIndex: 0 },
      { location: globalThis.window.location }
    );
    assert.equal(editPortalRes.ok, true);
    assert.equal(editClickedInVm, true);
    assert.equal(showAndroidPortalOverlay('Sửa vật tư'), true);
    assert.equal(overlayShownTitle, 'Sửa vật tư');

    // Also verify 0-ticket lookup_recall summary via live DOM
    recallSandbox.document = emptyTicketDoc;
    recallSandbox.location = {
      href: 'https://nextgen.fpt.net/resource/recall/recall-ticket?q=empty',
      hostname: 'nextgen.fpt.net',
      pathname: '/resource/recall/recall-ticket',
    };
    const emptyLookupRes = await runRecallAction('lookup_recall', 'SGN999999', {
      pageLocation: globalThis.window.location,
      pageDocument: {},
    });
    assert.equal(emptyLookupRes.status, 'ok');
    assert.ok(
      emptyLookupRes.message.includes('chưa có phiếu thu hồi'),
      '0-ticket contract summary must clearly report no recall tickets'
    );
  } finally {
    if (hadWin20) {
      globalThis.window = prevWin20;
    } else {
      delete globalThis.window;
    }
  }

  // Verify recall adapter & UI tokens in built bundles + 0 forbiddenDemoDataRe matches
  for (const token of [
    'RECALL_PENDING_CONTRACT',
    'manage_recall',
    'triggerRecallEditEquipment',
    'triggerRecallCreateTicket',
    'triggerRecallAddEquipment',
    'triggerRecallSubmitNote',
    'triggerRecallPortalAction',
    'findRecallMobileMenuToggle',
    'equipmentname',
    RECALL_ENDPOINTS.base,
  ]) {
    assert.ok(userscriptContent.includes(token), `Userscript must include ${token}`);
    assert.ok(androidAssetContent.includes(token), `Android bundle must include ${token}`);
  }
  assert.equal(
    forbiddenDemoDataRe.test(userscriptContent) || forbiddenDemoDataRe.test(androidAssetContent),
    false,
    'Built recall bundles must pass forbiddenDemoDataRe with 0 matches'
  );
  console.log('   OK: Vật tư thu hồi (NextGen Blazor DOM bridge) tests passed.');

  console.log('21. Testing Quản lý vật tư — Tồn công nợ theo NV adapter & multi-page collector...');
  assert.ok(PORTALS.recall.actions.some((a) => a.id === 'equipment_debt'));
  assert.equal(
    isEquipmentPortalLocation({ hostname: 'nextgen.fpt.net', pathname: '/resource/equipment/' }),
    true
  );
  assert.equal(
    isEquipmentPortalLocation({ hostname: 'nextgen.fpt.net', pathname: '/resource/recall/' }),
    false
  );
  assert.equal(parseEquipmentDebtNumber('2134'), 2134);
  assert.equal(parseEquipmentDebtNumber('0'), 0);
  assert.equal(parseEquipmentDebtNumber('12,5'), 12.5);
  assert.equal(parseEquipmentDebtNumber(''), 0);

  const mockSummaryHost = {
    querySelector: (sel) =>
      sel === '.rz-pager-summary' ? { innerText: 'Page 2 of 13 (121 items)' } : null,
  };
  assert.deepEqual(parseEquipmentDebtPagerInfo(mockSummaryHost), {
    currentPage: 2,
    totalPages: 13,
    totalItems: 121,
    rawText: 'Page 2 of 13 (121 items)',
  });

  // 2-page mock Blazor Radzen grid with grouped composite header (colSpan + rowSpan=2)
  let equipPageSize = 10;
  let equipPageIndex = 1;
  const equipAllRowsData = [
    ['KTV.MAU01', '500', '0', '2', '0', '0'],
    ['KTV.MAU02', '0', '10', '5', '0', '3'],
    ['KTV.MAU03', '250', '0', '0', '0', '1'],
    ['KTV.MAU04', '0', '0', '4', '0', '0'],
  ];
  const makeEquipCell = (txt, extra = {}) => ({
    innerText: txt,
    colSpan: extra.colSpan || 1,
    rowSpan: extra.rowSpan || 1,
    getAttribute: (k) => {
      if (k === 'colspan' && extra.colSpan) return String(extra.colSpan);
      if (k === 'rowspan' && extra.rowSpan) return String(extra.rowSpan);
      return null;
    },
  });
  const equipTheadRow0 = {
    querySelectorAll: () => [
      makeEquipCell('Nhân viên', { colSpan: 1, rowSpan: 2 }),
      makeEquipCell('Cap', { colSpan: 2 }),
      makeEquipCell('Modem', { colSpan: 2 }),
      makeEquipCell('FPT Camera', { colSpan: 1 }),
    ],
  };
  const equipTheadRow1 = {
    querySelectorAll: () => [
      makeEquipCell('Cap 1core'),
      makeEquipCell('Cap 5'),
      makeEquipCell('AX3000'),
      makeEquipCell('AC1000'),
      makeEquipCell('FCAM-IQ 4S'),
    ],
  };
  const makeEquipBodyTr = (arr) => ({
    querySelectorAll: () => arr.map((v) => ({ innerText: v })),
    querySelector: () => ({ innerText: arr[0] }),
  });
  const equipCurrentSlice = () => {
    const start = (equipPageIndex - 1) * (equipPageSize >= 100 ? 2 : 2);
    return equipAllRowsData.slice(start, start + 2);
  };
  const mockEquipTable = {
    className: 'rz-grid-table',
    querySelectorAll: (sel) => {
      if (sel === 'thead tr') return [equipTheadRow0, equipTheadRow1];
      if (sel === 'tbody tr') return equipCurrentSlice().map(makeEquipBodyTr);
      return [];
    },
  };
  const equipDdItem10 = { innerText: '10', click: () => { equipPageSize = 10; } };
  const equipDdItem25 = { innerText: '25', click: () => { equipPageSize = 25; } };
  const equipDdItem100 = { innerText: '100', click: () => { equipPageSize = 100; } };
  const equipDd = { id: 'mockdd', get innerText() { return String(equipPageSize); }, click: () => {} };
  const equipPagerNext = {
    get className() {
      return equipPageIndex >= 2 ? 'rz-pager-next rz-state-disabled' : 'rz-pager-next';
    },
    getAttribute: () => (equipPageIndex >= 2 ? '' : null),
    click: () => {
      if (equipPageIndex < 2) equipPageIndex += 1;
    },
  };
  const equipPagerFirst = {
    get className() {
      return equipPageIndex <= 1 ? 'rz-pager-first rz-state-disabled' : 'rz-pager-first';
    },
    getAttribute: () => (equipPageIndex <= 1 ? '' : null),
    click: () => {
      equipPageIndex = 1;
    },
  };
  const mockEquipPager = {
    querySelector: (sel) => {
      if (sel === '.rz-dropdown') return equipDd;
      if (sel === '.rz-pager-next') return equipPagerNext;
      if (sel === '.rz-pager-first') return equipPagerFirst;
      return null;
    },
  };
  const mockEquipGrid = {
    querySelectorAll: (sel) => {
      if (sel === 'thead th, thead td') return [makeEquipCell('Nhân viên')];
      return [];
    },
    querySelector: (sel) => {
      if (sel === 'table.rz-grid-table') return mockEquipTable;
      if (sel === '.rz-pager') return mockEquipPager;
      if (sel === '.rz-pager-summary') {
        return { innerText: `Page ${equipPageIndex} of 2 (4 items)` };
      }
      return null;
    },
  };
  const mockEquipDoc = {
    getElementById: (id) =>
      id === 'popup-mockdd'
        ? { querySelectorAll: () => [equipDdItem10, equipDdItem25, equipDdItem100] }
        : null,
    querySelectorAll: (sel) => {
      if (sel === '.rz-data-grid') return [mockEquipGrid];
      if (sel.includes('rz-tabview-nav')) {
        return [{ innerText: 'Tồn công nợ theo NV', className: 'rz-tabview-selected' }];
      }
      if (sel === 'button') return [{ innerText: 'Xem danh sách' }];
      return [];
    },
  };

  const equipProgressCalls = [];
  const collectedDebt = await collectEquipmentDebtFromDocument(mockEquipDoc, {
    onProgress: (p) => equipProgressCalls.push(p),
    waitMs: 500,
  });
  assert.equal(collectedDebt.status, 'ok');
  assert.equal(equipPageSize, 100, 'Collector must bump Radzen dropdown to max 100/page');
  assert.equal(collectedDebt.dataset.totalStaff, 4, 'Collector must gather all 4 KTV across 2 pages');
  assert.equal(collectedDebt.dataset.totalMaterials, 5);
  assert.equal(collectedDebt.dataset.activeMaterials, 4, 'AC1000 has 0 stock everywhere');
  assert.equal(collectedDebt.dataset.meta.pagesScanned, 2);
  assert.equal(equipProgressCalls.length, 2);

  // Check querying by material filters out 0-stock KTV and sorts qty_desc & name_asc
  const ax3000Query = queryEquipmentDebtHolders(collectedDebt.dataset, 'col_3', { sortBy: 'qty_desc' });
  assert.equal(ax3000Query.material.group, 'Modem');
  assert.equal(ax3000Query.material.name, 'AX3000');
  assert.equal(ax3000Query.totalQty, 11);
  assert.equal(ax3000Query.holderCount, 3, 'Must exclude KTV.MAU03 who has 0 AX3000');
  assert.deepEqual(ax3000Query.holders, [
    { staff: 'KTV.MAU02', qty: 5 },
    { staff: 'KTV.MAU04', qty: 4 },
    { staff: 'KTV.MAU01', qty: 2 },
  ]);
  const ax3000Alpha = queryEquipmentDebtHolders(collectedDebt.dataset, 'col_3', { sortBy: 'name_asc' });
  assert.deepEqual(
    ax3000Alpha.holders.map((h) => h.staff),
    ['KTV.MAU01', 'KTV.MAU02', 'KTV.MAU04']
  );
  const zeroMatQuery = queryEquipmentDebtHolders(collectedDebt.dataset, 'col_4');
  assert.equal(zeroMatQuery.totalQty, 0);
  assert.equal(zeroMatQuery.holderCount, 0);

  // Check querying by KTV and clipboard formatting
  const staff2Debt = queryEquipmentDebtByStaff(collectedDebt.dataset, 'KTV.MAU02');
  assert.equal(staff2Debt.itemCount, 3);
  assert.equal(staff2Debt.totalQty, 18);
  assert.equal(staff2Debt.items[0].name, 'Cap 5');

  const copiedDebtText = formatEquipmentDebtClipboardText(ax3000Query);
  assert.ok(copiedDebtText.includes('Tồn vật tư: AX3000 (Modem)'));
  assert.ok(copiedDebtText.includes('Tổng tồn: 11 • 3 KTV đang giữ'));
  assert.ok(copiedDebtText.includes('1. KTV.MAU02: 5'));

  // Demo mode check
  const demoEquipCtx = await loadEquipmentDebtContext({ forceDemo: true });
  assert.equal(demoEquipCtx.status, 'ok');
  assert.equal(demoEquipCtx.mode, 'demo');
  assert.equal(demoEquipCtx.dataset.totalStaff, 5);
  assert.equal(demoEquipCtx.dataset.activeMaterials, 5, '1 demo material intentionally has 0 stock');

  // Verify equipment tokens in built bundles & 0 PII matches
  const emptyPlaceholderTr = {
    className: 'rz-datatable-emptymessage-row',
    querySelectorAll: () => [{ innerText: 'No records to display.' }],
  };
  const emptyMockTable = {
    className: 'rz-grid-table',
    querySelectorAll: (sel) => {
      if (sel === 'thead tr') return [{ querySelectorAll: () => [makeEquipCell('Nhân viên')] }];
      if (sel === 'tbody tr') return [emptyPlaceholderTr];
      return [];
    },
  };
  assert.deepEqual(getEquipmentRealBodyRows(emptyMockTable), [], 'Must filter out Radzen empty placeholder row');
  const emptyMockGrid = {
    querySelectorAll: (sel) =>
      sel === 'thead th, thead td' ? [makeEquipCell('Nhân viên')] : [],
    querySelector: (sel) => {
      if (sel === 'table.rz-grid-table') return emptyMockTable;
      if (sel === '.rz-pager-summary') return { innerText: 'Page 1 of 1 (0 items)' };
      return null;
    },
  };
  const emptyMockDoc = {
    querySelectorAll: (sel) => {
      if (sel === '.rz-data-grid') return [emptyMockGrid];
      if (sel.includes('rz-tabview-nav')) return [{ innerText: 'Tồn công nợ theo NV', className: 'rz-tabview-selected' }];
      if (sel === 'button') return [{ innerText: 'Xem danh sách' }];
      if (sel === '.rz-form-field') {
        return [
          {
            querySelector: (s) =>
              s.includes('label') ? { innerText: 'Vùng' } : { className: 'rz-dropdown rz-state-empty', innerText: '' },
          },
          {
            querySelector: (s) =>
              s.includes('label') ? { innerText: 'Tỉnh thành' } : { className: 'rz-dropdown rz-state-empty', innerText: '' },
          },
          {
            querySelector: (s) =>
              s.includes('label') ? { innerText: 'Đối tác' } : { className: 'rz-dropdown rz-state-empty', innerText: '' },
          },
        ];
      }
      return [];
    },
  };
  assert.equal(readEquipmentFilterState(emptyMockDoc).missingRequired, true);
  const hadGm20 = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
  const prevGm20 = globalThis.GM_xmlhttpRequest;
  try {
    globalThis.GM_xmlhttpRequest = () => {};
    const emptyCtxRes = await loadEquipmentDebtContext({
      pageLocation: { hostname: 'nextgen.fpt.net', pathname: '/resource/equipment/' },
      pageDocument: emptyMockDoc,
    });
    assert.equal(
      emptyCtxRes.status,
      'needs_report_loaded',
      'Empty Radzen table with emptymessage row must NOT be treated as loaded data'
    );
    assert.equal(emptyCtxRes.filterMissing, true);
  } finally {
    if (hadGm20) {
      globalThis.GM_xmlhttpRequest = prevGm20;
    } else {
      delete globalThis.GM_xmlhttpRequest;
    }
  }

  // Test delayed tbody render after pager summary flips Page 1 -> Page 2
  let delayedSummaryPage = 1;
  let delayedTbodyPage = 1;
  const delayedNextBtn = {
    get className() {
      return delayedSummaryPage >= 2 ? 'rz-pager-next rz-state-disabled' : 'rz-pager-next';
    },
    getAttribute: () => null,
    click: () => {
      delayedSummaryPage = 2;
      setTimeout(() => {
        delayedTbodyPage = 2;
      }, 170);
    },
  };
  const delayedTable = {
    className: 'rz-grid-table',
    querySelectorAll: (sel) => {
      if (sel === 'thead tr') return [equipTheadRow0, equipTheadRow1];
      if (sel === 'tbody tr') {
        const rows = delayedTbodyPage === 1 ? equipAllRowsData.slice(0, 2) : equipAllRowsData.slice(2, 4);
        return rows.map(makeEquipBodyTr);
      }
      return [];
    },
  };
  const delayedGrid = {
    querySelectorAll: (sel) =>
      sel === 'thead th, thead td' ? [makeEquipCell('Nhân viên')] : [],
    querySelector: (sel) => {
      if (sel === 'table.rz-grid-table') return delayedTable;
      if (sel === '.rz-pager') {
        return {
          querySelector: (s) => (s === '.rz-pager-next' ? delayedNextBtn : null),
        };
      }
      if (sel === '.rz-pager-summary') {
        return { innerText: `Page ${delayedSummaryPage} of 2 (4 items)` };
      }
      return null;
    },
  };
  const delayedDoc = {
    querySelectorAll: (sel) => (sel === '.rz-data-grid' ? [delayedGrid] : []),
  };
  const delayedRes = await collectEquipmentDebtFromDocument(delayedDoc, { waitMs: 1200 });
  assert.equal(
    delayedRes.dataset.totalStaff,
    4,
    'Collector must wait for delayed tbody content change even after pager summary updates early'
  );

  // Regression: Danh muc vat tu landing grid (STT / Ma hang / Ten vat tu) must NEVER be mistaken for Bao cao no
  const catalogTable = {
    className: 'rz-grid-table',
    querySelectorAll: (sel) => {
      if (sel === 'thead tr') {
        return [
          {
            querySelectorAll: () => [
              makeEquipCell('STT filter_alt'),
              makeEquipCell('Mã hàng filter_alt'),
              makeEquipCell('Tên vật tư filter_alt'),
            ],
          },
        ];
      }
      if (sel === 'tbody tr') {
        return [
          makeEquipBodyTr(['2001', '20052487', 'Vat tu mau A']),
          makeEquipBodyTr(['2002', '20035677', 'Vat tu mau B']),
        ];
      }
      return [];
    },
  };
  const catalogGrid = {
    querySelectorAll: (sel) =>
      sel === 'thead th, thead td'
        ? [makeEquipCell('STT filter_alt'), makeEquipCell('Mã hàng filter_alt'), makeEquipCell('Tên vật tư filter_alt')]
        : [],
    querySelector: (sel) => {
      if (sel === 'table.rz-grid-table') return catalogTable;
      if (sel === '.rz-pager-summary') return { innerText: 'Page 5 of 5 (2289 items)' };
      return null;
    },
  };
  const catalogDoc = {
    querySelectorAll: (sel) => {
      if (sel === '.rz-data-grid') return [catalogGrid];
      if (sel === 'button') return [{ innerText: 'Báo cáo' }];
      return [];
    },
  };
  assert.equal(findEquipmentDebtGrid(catalogDoc), null, 'Must never match Danh muc vat tu grid');
  const hadGm20b = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
  const prevGm20b = globalThis.GM_xmlhttpRequest;
  try {
    globalThis.GM_xmlhttpRequest = () => {};
    const catalogCtxRes = await loadEquipmentDebtContext({
      pageLocation: { hostname: 'nextgen.fpt.net', pathname: '/resource/equipment/' },
      pageDocument: catalogDoc,
    });
    assert.equal(catalogCtxRes.status, 'needs_report_loaded');
    assert.equal(catalogCtxRes.hasDebtTab, false);
    assert.equal(catalogCtxRes.hasReportMenuBtn, true);
  } finally {
    if (hadGm20b) {
      globalThis.GM_xmlhttpRequest = prevGm20b;
    } else {
      delete globalThis.GM_xmlhttpRequest;
    }
  }

  // Saved fixed equipment filter storage + NFD/NFC match + live 3-dropdown cascade
  const filterStore = new Map();
  const filterAdapter = {
    get: (k) => (filterStore.has(k) ? filterStore.get(k) : null),
    set: (k, v) => filterStore.set(k, v),
  };
  assert.equal(getEquipmentDebtFilter(filterAdapter), null);
  assert.deepEqual(DEFAULT_EQUIPMENT_DEBT_FILTER, {
    region: '10.Vũng Tàu',
    province: 'Hồ Chí Minh - Bà Rịa - Vũng Tàu',
    partner: 'Phuong Nam VTU',
  });
  assert.deepEqual(
    getEffectiveEquipmentDebtFilter(filterAdapter),
    DEFAULT_EQUIPMENT_DEBT_FILTER,
    'Effective equipment debt filter must fall back to fixed default preset'
  );
  assert.equal(setEquipmentDebtFilter({ region: '01.Vung Mau' }, filterAdapter), false);
  assert.equal(
    setEquipmentDebtFilter(
      { region: '01.Vung Mau', province: 'Tinh Mau', partner: 'Doi Tac Mau' },
      filterAdapter
    ),
    true
  );
  assert.deepEqual(getEquipmentDebtFilter(filterAdapter), {
    region: '01.Vung Mau',
    province: 'Tinh Mau',
    partner: 'Doi Tac Mau',
  });
  assert.deepEqual(
    getEffectiveEquipmentDebtFilter(filterAdapter),
    {
      region: '01.Vung Mau',
      province: 'Tinh Mau',
      partner: 'Doi Tac Mau',
    },
    'Effective equipment debt filter must prefer custom saved override'
  );
  assert.equal(setEquipmentDebtFilter(null, filterAdapter), true);
  assert.equal(getEquipmentDebtFilter(filterAdapter), null);
  assert.deepEqual(
    getEffectiveEquipmentDebtFilter(filterAdapter),
    DEFAULT_EQUIPMENT_DEBT_FILTER,
    'Effective equipment debt filter must return default preset after clearing override'
  );

  // Regression: Radzen transient "Page 1 of 1 (1 items)" during page-size bump (2 -> 5) must NOT truncate rows
  const transientRowsData = [
    ['KTV.MAU01', '100', '0', '1', '0', '0'],
    ['KTV.MAU02', '200', '0', '2', '0', '0'],
    ['KTV.MAU03', '300', '0', '3', '0', '0'],
    ['KTV.MAU04', '400', '0', '4', '0', '0'],
    ['KTV.MAU05', '500', '0', '5', '0', '0'],
    ['KTV.MAU06', '600', '0', '6', '0', '0'],
  ];
  let trSummaryState = 'Page 1 of 3 (6 items)';
  let trVisibleSize = 2;
  let trPageIdx = 1;
  let trDdValue = '2';
  const trDdItem2 = { innerText: '2', click: () => {} };
  const trDdItem5 = {
    innerText: '5',
    click: () => {
      trDdValue = '5';
      trSummaryState = 'Page 1 of 1 (1 items)';
      setTimeout(() => {
        trVisibleSize = 5;
        trPageIdx = 1;
        trSummaryState = 'Page 1 of 2 (6 items)';
      }, 180);
    },
  };
  const trDdEl = {
    id: 'trdd',
    get innerText() {
      return trDdValue;
    },
    click: () => {},
  };
  const trNextBtn = {
    get className() {
      return trPageIdx >= 2 ? 'rz-pager-next rz-state-disabled' : 'rz-pager-next';
    },
    getAttribute: () => (trPageIdx >= 2 ? '' : null),
    click: () => {
      if (trPageIdx < 2) {
        trPageIdx += 1;
        trSummaryState = 'Page 2 of 2 (6 items)';
      }
    },
  };
  const trTable = {
    className: 'rz-grid-table',
    querySelectorAll: (sel) => {
      if (sel === 'thead tr') return [equipTheadRow0, equipTheadRow1];
      if (sel === 'tbody tr') {
        const start = (trPageIdx - 1) * trVisibleSize;
        return transientRowsData.slice(start, start + trVisibleSize).map(makeEquipBodyTr);
      }
      return [];
    },
  };
  const trGrid = {
    querySelectorAll: (sel) =>
      sel === 'thead th, thead td' ? [makeEquipCell('Nhân viên')] : [],
    querySelector: (sel) => {
      if (sel === 'table.rz-grid-table') return trTable;
      if (sel === '.rz-pager') {
        return {
          querySelector: (s) => {
            if (s === '.rz-dropdown') return trDdEl;
            if (s === '.rz-pager-next') return trNextBtn;
            return null;
          },
        };
      }
      if (sel === '.rz-pager-summary') {
        return { innerText: trSummaryState };
      }
      return null;
    },
  };
  const transientDoc = {
    getElementById: (id) =>
      id === 'popup-trdd' ? { querySelectorAll: () => [trDdItem2, trDdItem5] } : null,
    querySelectorAll: (sel) => {
      if (sel === '.rz-data-grid') return [trGrid];
      if (sel.includes('rz-tabview-nav')) {
        return [{ innerText: 'Tồn công nợ theo NV', className: 'rz-tabview-selected' }];
      }
      if (sel === 'button') return [{ innerText: 'Xem danh sách' }];
      return [];
    },
  };
  const transientRes = await collectEquipmentDebtFromDocument(transientDoc, { waitMs: 1500 });
  assert.equal(transientRes.status, 'ok');
  assert.equal(
    transientRes.dataset.totalStaff,
    6,
    'Collector must ignore transient Page 1 of 1 (1 items) summary and collect all 6 KTV across 2 pages'
  );
  assert.equal(transientRes.dataset.meta.pagesScanned, 2);

  assert.equal(
    normalizeEquipmentMatchKey('01.Vu\u0303ng M\u00e2\u0303u'),
    normalizeEquipmentMatchKey('01.Vũng Mẫu'),
    'Must normalize NFD vs NFC Vietnamese accents identically'
  );

  let cascadeReg = '';
  let cascadeProv = '';
  let cascadePartner = '';
  let provLoaded = false;
  let partnerLoaded = false;
  const makeCascadeField = (labelText, ddId, getCur, itemsFn) => ({
    querySelector: (sel) => {
      if (sel.includes('label')) return { innerText: labelText };
      if (sel.includes('rz-dropdown')) {
        return {
          id: ddId,
          get className() {
            return getCur() ? 'rz-dropdown rz-clear' : 'rz-dropdown rz-state-empty rz-clear';
          },
          get innerText() {
            return getCur();
          },
          querySelector: () => null,
          click: () => {},
        };
      }
      return null;
    },
  });
  const cascadeDoc = {
    querySelectorAll: (sel) => {
      if (sel === '.rz-form-field') {
        return [
          makeCascadeField('Vùng', 'cReg', () => cascadeReg),
          makeCascadeField('Tỉnh thành', 'cProv', () => cascadeProv),
          makeCascadeField('Đối tác', 'cPart', () => cascadePartner),
        ];
      }
      return [];
    },
    getElementById: (id) => {
      if (id === 'popup-cReg') {
        return {
          querySelectorAll: () => [
            {
              innerText: '01.V\u0169ng M\u00e2\u0303u',
              click: () => {
                cascadeReg = '01.V\u0169ng M\u00e2\u0303u';
                setTimeout(() => {
                  provLoaded = true;
                }, 40);
              },
            },
          ],
        };
      }
      if (id === 'popup-cProv') {
        return {
          querySelectorAll: () =>
            provLoaded
              ? [
                  {
                    innerText: 'Ti\u0309nh M\u00e2\u0303u',
                    click: () => {
                      cascadeProv = 'Ti\u0309nh M\u00e2\u0303u';
                      setTimeout(() => {
                        partnerLoaded = true;
                      }, 40);
                    },
                  },
                ]
              : [],
        };
      }
      if (id === 'popup-cPart') {
        return {
          querySelectorAll: () =>
            partnerLoaded
              ? [
                  {
                    innerText: 'Doi Tac Mau',
                    click: () => {
                      cascadePartner = 'Doi Tac Mau';
                    },
                  },
                ]
              : [],
        };
      }
      return null;
    },
  };
  const applyRes = await applyEquipmentDebtFilterToPage(cascadeDoc, {
    region: '01.Vũng Mẫu',
    province: 'Tỉnh Mẫu',
    partner: 'Doi Tac Mau',
  });
  assert.equal(applyRes.ok, true);
  assert.equal(cascadeReg.length > 0 && cascadeProv.length > 0 && cascadePartner === 'Doi Tac Mau', true);
  assert.equal(readEquipmentFilterOptions(cascadeDoc, 'partner').current, 'Doi Tac Mau');

  const appSourceText = fs.readFileSync(path.join(ROOT_DIR, 'src', 'ui', 'app.js'), 'utf8');
  assert.equal(
    appSourceText.includes('equipDebtHasDebtTab'),
    false,
    'src/ui/app.js must not reference misspelled state.equipDebtHasDebtTab'
  );

  // Android isolated VM bridge end-to-end test for Equipment Debt (Danh muc -> Bao cao no -> Fixed Filter -> 2-page scan)
  const prevWin21 = globalThis.window;
  const hadWin21 = 'window' in globalThis;
  try {
    let debtTabOpenVm = false;
    let regValVm = '';
    let provValVm = '';
    let partValVm = '';
    let provReadyVm = false;
    let partReadyVm = false;
    let reportLoadedVm = false;
    let vmPageSize = 2;
    let vmPageIdx = 1;
    let vmSummaryText = 'Page 1 of 1 (0 items)';

    const vmDebtRowsAll = [
      ['KTV.MAU01', '500', '0', '2', '0', '0'],
      ['KTV.MAU02', '0', '10', '5', '0', '3'],
      ['KTV.MAU03', '250', '0', '0', '0', '1'],
      ['KTV.MAU04', '0', '0', '4', '0', '0'],
    ];

    const makeVmFilterField = (lbl, ddId, getVal) => ({
      querySelector: (s) => {
        if (s.includes('label')) return { innerText: lbl };
        if (s.includes('rz-dropdown')) {
          return {
            id: ddId,
            get className() {
              return getVal() ? 'rz-dropdown rz-clear' : 'rz-dropdown rz-state-empty rz-clear';
            },
            get innerText() {
              return getVal();
            },
            querySelector: () => null,
            click: () => {},
          };
        }
        return null;
      },
    });

    const vmPagerDd = {
      id: 'vmpdd',
      get innerText() {
        return String(vmPageSize);
      },
      click: () => {},
    };
    const vmPagerNext = {
      get className() {
        return vmPageIdx >= 2 ? 'rz-pager-next rz-state-disabled' : 'rz-pager-next';
      },
      getAttribute: () => (vmPageIdx >= 2 ? '' : null),
      click: () => {
        if (vmPageIdx < 2) {
          vmPageIdx += 1;
          vmSummaryText = 'Page 2 of 2 (4 items)';
        }
      },
    };
    const vmDebtTable = {
      className: 'rz-grid-table',
      querySelectorAll: (sel) => {
        if (sel === 'thead tr') {
          return reportLoadedVm ? [equipTheadRow0, equipTheadRow1] : [{ querySelectorAll: () => [makeEquipCell('Nhân viên')] }];
        }
        if (sel === 'tbody tr') {
          if (!reportLoadedVm) return [emptyPlaceholderTr];
          const start = (vmPageIdx - 1) * vmPageSize;
          return vmDebtRowsAll.slice(start, start + vmPageSize).map(makeEquipBodyTr);
        }
        return [];
      },
    };
    const vmDebtGrid = {
      querySelectorAll: (sel) =>
        sel === 'thead th, thead td' ? [makeEquipCell('Nhân viên')] : [],
      querySelector: (sel) => {
        if (sel === 'table.rz-grid-table') return vmDebtTable;
        if (sel === '.rz-pager') {
          return {
            querySelector: (s) => {
              if (s === '.rz-dropdown') return vmPagerDd;
              if (s === '.rz-pager-next') return vmPagerNext;
              return null;
            },
          };
        }
        if (sel === '.rz-pager-summary') {
          return { innerText: vmSummaryText };
        }
        return null;
      },
    };

    let reportMenuPopoverOpenVm = false;
    const vmEquipDoc = {
      getElementById: (id) => {
        if (id === 'popup-vmReg') {
          return {
            querySelectorAll: () => [
              {
                innerText: '10.Vu\u0303ng Ta\u0300u',
                click: () => {
                  regValVm = '10.Vu\u0303ng Ta\u0300u';
                  provValVm = 'Hồ Chí Minh - Bà Rịa - Vũng Tàu';
                  setTimeout(() => {
                    provReadyVm = true;
                    partReadyVm = true;
                  }, 30);
                },
              },
            ],
          };
        }
        if (id === 'popup-vmProv') {
          return {
            querySelectorAll: () =>
              provReadyVm
                ? [
                    {
                      innerText: 'Hồ Chí Minh - Bà Rịa - Vũng Tàu',
                      click: () => {
                        provValVm = 'Hồ Chí Minh - Bà Rịa - Vũng Tàu';
                        partReadyVm = true;
                      },
                    },
                  ]
                : [],
          };
        }
        if (id === 'popup-vmPart') {
          return {
            querySelectorAll: () =>
              partReadyVm
                ? [
                    {
                      innerText: 'Phuong Nam VTU',
                      click: () => {
                        partValVm = 'Phuong Nam VTU';
                      },
                    },
                  ]
                : [],
          };
        }
        if (id === 'popup-vmpdd') {
          return {
            querySelectorAll: () => [
              { innerText: '2', click: () => {} },
              {
                innerText: '3',
                click: () => {
                  vmSummaryText = 'Page 1 of 1 (1 items)';
                  setTimeout(() => {
                    vmPageSize = 3;
                    vmPageIdx = 1;
                    vmSummaryText = 'Page 1 of 2 (4 items)';
                  }, 80);
                },
              },
            ],
          };
        }
        return null;
      },
      querySelectorAll: (sel) => {
        if (sel === '.rz-data-grid') return debtTabOpenVm ? [vmDebtGrid] : [catalogGrid];
        if (sel.includes('rz-tabview-nav')) {
          return debtTabOpenVm
            ? [{ innerText: 'Tồn công nợ theo NV', className: 'rz-tabview-selected' }]
            : [];
        }
        if (sel === 'button') {
          const btns = [
            {
              innerText: 'Báo cáo',
              click: () => {
                reportMenuPopoverOpenVm = true;
              },
            },
          ];
          if (debtTabOpenVm) {
            btns.push({
              innerText: 'Xem danh sách',
              click: () => {
                if (regValVm && provValVm && partValVm) {
                  setTimeout(() => {
                    reportLoadedVm = true;
                    vmPageSize = 2;
                    vmPageIdx = 1;
                    vmSummaryText = 'Page 1 of 2 (4 items)';
                  }, 60);
                }
              },
            });
          }
          return btns;
        }
        if (sel.includes('mud-list-item')) {
          return reportMenuPopoverOpenVm
            ? [
                {
                  innerText: 'Báo cáo nợ',
                  click: () => {
                    reportMenuPopoverOpenVm = false;
                    debtTabOpenVm = true;
                  },
                },
              ]
            : [];
        }
        if (sel === '.rz-form-field') {
          return debtTabOpenVm
            ? [
                makeVmFilterField('Vùng', 'vmReg', () => regValVm),
                makeVmFilterField('Tỉnh thành', 'vmProv', () => provValVm),
                makeVmFilterField('Đối tác', 'vmPart', () => partValVm),
              ]
            : [];
        }
        return [];
      },
    };

    const equipSandbox = vm.createContext({
      location: {
        href: 'https://nextgen.fpt.net/resource/equipment/',
        hostname: 'nextgen.fpt.net',
        pathname: '/resource/equipment/',
      },
      document: vmEquipDoc,
    });
    equipSandbox.window = equipSandbox;

    globalThis.window = {
      location: { hostname: 'appassets.androidplatform.net', pathname: '/assets/remote-inside.html' },
      __riNativePending: new Map(),
      RemoteInsideNative: {
        httpRequest() {},
        loadPortalBackground(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          queueMicrotask(() => {
            globalThis.window.__riNativeResolve(
              parsed.reqId,
              JSON.stringify({ ok: true, status: 'ok', finalUrl: parsed.url })
            );
          });
        },
        evalPortalJs(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          const wrapped =
            '(function(){try{var __fn=function(){\n' +
            parsed.script +
            '\n};var __val=__fn();return JSON.stringify({ok:true,status:"ok",finalUrl:String(location.href||""),value:__val===undefined?null:__val});}catch(__err){return JSON.stringify({ok:false,status:"js_error",finalUrl:String(location.href||""),error:String(__err&&__err.message?__err.message:__err)});}})();';
          const outJson = vm.runInContext(wrapped, equipSandbox);
          queueMicrotask(() => {
            globalThis.window.__riNativeResolve(parsed.reqId, outJson);
          });
        },
      },
    };

    const androidEquipProgress = [];
    const androidEquipRes = await loadEquipmentDebtContext({
      pageLocation: globalThis.window.location,
      pageDocument: {},
      onProgress: (p) => androidEquipProgress.push(p),
      waitMs: 1200,
    });
    assert.equal(androidEquipRes.status, 'ok', 'Android equipment debt bridge must auto-load report end-to-end');
    assert.equal(androidEquipRes.mode, 'live');
    assert.equal(androidEquipRes.dataset.totalStaff, 4, 'Android bridge must collect all 4 KTV across 2 pages');
    assert.equal(androidEquipRes.dataset.meta.pagesScanned, 2);
    assert.ok(androidEquipProgress.some((p) => p && p.phaseText), 'Must emit live phase progress on Android');
    const partnerOptsAndroid = await readEquipmentFilterOptionsAsync(null, 'partner');
    assert.deepEqual(partnerOptsAndroid.options, ['Phuong Nam VTU']);

    // Test Fox-ERP SessionCode auto-recovery when NextGen shows "Phiên đăng nhập hết hạn"
    let foxLaunchSeenUrl = '';
    const expiredNextGenDoc = {
      title: 'Phiên đăng nhập hết hạn – Fox-ERP',
      body: {
        innerText:
          'Phiên đăng nhập đã hết hạn Vui lòng thực hiện đăng xuất và đăng nhập lại Fox-ERP và truy cập lại ứng dụng Quản lý vật tư. Bắt buộc phải vào ứng dụng Quản lý vật tư trên Fox-ERP trước khi truy cập từ link ngoài.',
      },
      querySelectorAll: () => [],
      querySelector: () => null,
    };
    const foxMockStorage = {
      getItem: (k) =>
        k === 'auth'
          ? JSON.stringify({
              sessionCode: 'sess-demo-01',
              currentToken: 'tok-demo-01',
              currentUser: { userName: 'demo.ktv01' },
            })
          : null,
    };
    equipSandbox.document = expiredNextGenDoc;
    equipSandbox.fetch = () => Promise.resolve({ ok: true });
    equipSandbox.localStorage = foxMockStorage;
    equipSandbox.btoa = (s) => Buffer.from(String(s), 'latin1').toString('base64');
    globalThis.window.RemoteInsideNative.loadPortalBackground = (payloadJson) => {
      const parsed = JSON.parse(payloadJson);
      delete equipSandbox.__riEquipDom;
      if (parsed.url.startsWith(FOX_ERP_HOME_URL)) {
        equipSandbox.location = {
          href: FOX_ERP_HOME_URL,
          hostname: 'fox-erp.fpt.net',
          pathname: '/',
        };
      } else if (parsed.url.includes('SessionCode=')) {
        foxLaunchSeenUrl = parsed.url;
        equipSandbox.location = {
          href: parsed.url,
          hostname: 'nextgen.fpt.net',
          pathname: '/resource/equipment/',
        };
        equipSandbox.document = vmEquipDoc;
      }
      queueMicrotask(() => {
        globalThis.window.__riNativeResolve(
          parsed.reqId,
          JSON.stringify({ ok: true, status: 'ok', finalUrl: equipSandbox.location.href })
        );
      });
    };
    const recoveredEquipRes = await loadEquipmentDebtContext({
      pageLocation: globalThis.window.location,
      pageDocument: {},
      waitMs: 1200,
    });
    assert.equal(recoveredEquipRes.status, 'ok', 'Expired NextGen must auto-recover via Fox-ERP SessionCode');
    assert.ok(foxLaunchSeenUrl.includes('/resource/equipment/?SessionCode='));
  } finally {
    if (hadWin21) {
      globalThis.window = prevWin21;
    } else {
      delete globalThis.window;
    }
  }

  // Test NextGen Session Expired detection, Fox-ERP SessionCode builder, launch intent, & desktop cross-tab bridge
  assert.equal(
    isNextGenSessionExpiredDocument({
      title: 'Phiên đăng nhập hết hạn – Fox-ERP',
      body: { innerText: 'Bắt buộc phải vào ứng dụng Quản lý vật tư trên Fox-ERP' },
    }),
    true
  );
  assert.equal(
    isNextGenSessionExpiredDocument({
      title: 'Quản lý vật tư',
      body: { innerText: 'Tồn công nợ theo NV' },
    }),
    false
  );

  const mockFoxStorage = {
    getItem: (k) =>
      k === 'auth'
        ? JSON.stringify({
            sessionCode: 'sess-demo-99',
            accessToken: 'tok-demo-99',
            currentUser: { userName: 'demo.ktv99' },
          })
        : null,
  };
  const equipLaunch = buildFoxErpNextGenLaunchUrlFromStorage('equipment', mockFoxStorage);
  assert.equal(equipLaunch.ok, true);
  assert.equal(equipLaunch.appCode, 'FTEL.RE');
  assert.ok(equipLaunch.url.startsWith('https://nextgen.fpt.net/resource/equipment/?SessionCode='));
  const decodedPayload = JSON.parse(
    Buffer.from(equipLaunch.url.split('SessionCode=')[1], 'base64').toString('utf8')
  );
  assert.deepEqual(decodedPayload, {
    SessionCode: 'sess-demo-99',
    AppCode: 'FTEL.RE',
    UserName: 'demo.ktv99',
  });
  const recallLaunch = buildFoxErpNextGenLaunchUrlFromStorage('recall', mockFoxStorage);
  assert.equal(recallLaunch.ok, true);
  assert.equal(recallLaunch.appCode, 'FTEL.REM');
  assert.ok(recallLaunch.url.startsWith('https://nextgen.fpt.net/resource/recall/?SessionCode='));

  const intentStore = new Map();
  const intentAdapter = {
    get: (k) => (intentStore.has(k) ? intentStore.get(k) : null),
    set: (k, v) => intentStore.set(k, v),
  };
  assert.equal(
    setNextGenLaunchIntent(
      { appCode: 'FTEL.REM', autoAction: 'manage_recall', contractId: 'sgn123456' },
      intentAdapter
    ),
    true
  );
  assert.equal(peekNextGenLaunchIntent(180000, intentAdapter).appCode, 'FTEL.REM');
  assert.equal(consumeNextGenLaunchIntent('FTEL.RE', 180000, intentAdapter), null, 'Mismatched appCode must not consume intent');
  const consumedIntent = consumeNextGenLaunchIntent('FTEL.REM', 180000, intentAdapter);
  assert.equal(consumedIntent.contractId, 'SGN123456');
  assert.equal(peekNextGenLaunchIntent(180000, intentAdapter), null);

  // Desktop cross-tab bridge roundtrip (sender on inside.fpt.net <-> responder on nextgen.fpt.net/resource/equipment/)
  delayedSummaryPage = 1;
  delayedTbodyPage = 1;
  const bridgeStore = new Map();
  const bridgeAdapter = {
    get: (k) => (bridgeStore.has(k) ? bridgeStore.get(k) : null),
    set: (k, v) => bridgeStore.set(k, v),
  };
  let responderFired = false;
  const responderTimer = setInterval(() => {
    const req = getState(STORAGE_KEYS.EQUIP_BRIDGE_REQ, null, bridgeAdapter);
    if (req && !responderFired) {
      responderFired = true;
      handleEquipmentDebtDesktopBridgeRequest(delayedDoc, req, { storageAdapter: bridgeAdapter });
    }
  }, 50);
  const desktopBridgedRes = await tryLoadEquipmentDebtViaDesktopBridge({
    storageAdapter: bridgeAdapter,
    bridgeAckMs: 1000,
    bridgeTimeoutMs: 4000,
  });
  clearInterval(responderTimer);
  assert.ok(desktopBridgedRes && desktopBridgedRes.status === 'ok');
  assert.equal(desktopBridgedRes.viaBridge, true);
  assert.equal(desktopBridgedRes.dataset.totalStaff, 4);

  for (const token of [
    'equipment_debt',
    'collectEquipmentDebtFromDocument',
    'queryEquipmentDebtHolders',
    'formatEquipmentDebtClipboardText',
    'getEquipmentRealBodyRows',
    'waitForEquipmentDebtTabOpen',
    'EQUIPMENT_DEBT_FILTER',
    'DEFAULT_EQUIPMENT_DEBT_FILTER',
    'getEffectiveEquipmentDebtFilter',
    'applyEquipmentDebtFilterToPage',
    'canControlAndroidPortal',
    'loadAndroidPortalBackground',
    'evalAndroidPortalJs',
    'showAndroidPortalOverlay',
    'FOX_ERP_HOME_URL',
    'NEXTGEN_FOX_APPS',
    'isNextGenSessionExpiredDocument',
    'buildFoxErpNextGenLaunchUrlFromStorage',
    'bootstrapNextGenViaFoxErpAndroid',
    'handleEquipmentDebtDesktopBridgeRequest',
    'consumeNextGenLaunchIntent',
    'ri-tab-sep',
    'is-planned',
    'is-primary',
    'ri-planned-note',
    EQUIPMENT_ENDPOINTS.base,
  ]) {
    assert.ok(userscriptContent.includes(token), `Userscript must include ${token}`);
    assert.ok(androidAssetContent.includes(token), `Android bundle must include ${token}`);
  }
  assert.equal(
    forbiddenDemoDataRe.test(userscriptContent) || forbiddenDemoDataRe.test(androidAssetContent),
    false,
    'Built equipment debt bundles must pass forbiddenDemoDataRe with 0 matches'
  );
  const transportSourceText = fs.readFileSync(
    path.join(ROOT_DIR, 'src', 'core', 'transport.js'),
    'utf8'
  );
  assert.ok(
    /PushUserSession[\s\S]{0,220}keepalive:\s*true/.test(transportSourceText),
    'src/core/transport.js must use keepalive: true for Fox-ERP PushUserSession requests'
  );
  assert.ok(
    /if\s*\(\s*res\.status\s*===\s*'needs_scan'\s*\)\s*\{\s*if\s*\(\s*!isAndroidAppEnv\(\)\s*\)[\s\S]{0,220}Mở Quét cấu trúc/.test(
      appSourceText
    ),
    'src/ui/app.js must guard Mở Quét cấu trúc button on needs_scan with !isAndroidAppEnv()'
  );
  console.log('   OK: Quản lý vật tư — Tồn công nợ theo NV tests passed.');

  console.log('22. Testing Radius Portal IPNAT & IPv6 adapter, validators, and Android Bearer bridge...');
  assert.equal(PORTALS.radius.status, 'priority');
  assert.deepEqual(
    PORTALS.radius.actions.map((a) => a.id),
    ['edit_radius', 'check_radius', 'remove_ipnat', 'remove_ipv6']
  );
  assert.equal(getRadiusNatLabel('1'), 'Default NAT');
  assert.equal(getRadiusNatLabel('3'), 'Khách hàng dùng Camera');
  assert.equal(getRadiusNatLabel('5'), 'ByPass NAT');
  assert.equal(getRadiusIpv6Label(3), 'Deactivate');
  assert.equal(getRadiusIpv6Label(2), 'Active');
  assert.equal(getRadiusIpv6Label(0), 'Rule');
  assert.equal(getRadiusContractStatusLabel(1), 'Bình thường');
  assert.equal(getRadiusIpv6OnlyLabel(0), 'Deactivate');
  assert.equal(getRadiusIpv6OnlyLabel(1), 'Active');

  assert.equal(
    stripVietnameseDiacritics('  Khách hàng yêu cầu bỏ IPNAT Đặng  '),
    'Khach hang yeu cau bo IPNAT Dang'
  );
  assert.equal(validateRadiusNote('', 'NAT').valid, false);
  assert.equal(validateRadiusNote('Bỏ IPNAT cho khách', 'NAT').valid, false);
  assert.deepEqual(validateRadiusNote('  KH yeu cau bo IPNAT  ', 'NAT'), {
    valid: true,
    value: 'KH yeu cau bo IPNAT',
    error: '',
  });

  assert.equal(
    parseRadiusTokenFromCookieString('foo=bar; accesstoken_iam_radius=tok%20demo%2B1; baz=qux'),
    'tok demo+1'
  );
  assert.equal(parseRadiusTokenFromCookieString('foo=bar'), '');

  const baseRadRec = normalizeRadiusRecord({
    objID: 9012345,
    contract: 'SGN123456',
    name: 'sgn123456-demo',
    status: 1,
    statusNAT: '1',
    descriptionNAT: 'Default NAT',
    statusIPv6: 2,
    descriptionIPv6: 'Bat IPv6 cho KH',
    ipV6Only: 0,
    isIpv6Support: true,
    poolListName: 'DEFAULT_POOL',
    ipAddress: '100.64.20.10',
    callerID: 'AA:BB:CC:DD:EE:01',
    locationName: 'Khu vuc Demo',
    localTypeName: 'Giga',
  });
  assert.equal(baseRadRec.objID, 9012345);
  assert.equal(baseRadRec.statusNAT, '1');
  assert.equal(baseRadRec.statusIPv6, 2);
  assert.ok(buildRadiusSummaryFields(baseRadRec).some((f) => f.label === 'Tình trạng NAT'));

  // Reject no-op when neither NAT nor IPv6 changed
  assert.equal(
    buildRadiusChangePayload(baseRadRec, {
      natStatus: '1',
      natDescription: 'Default NAT',
      ipv6Status: 2,
      ipv6Description: 'Bat IPv6 cho KH',
      isKillSession: true,
    }).ok,
    false
  );
  // Reject accented note
  assert.equal(
    buildRadiusChangePayload(baseRadRec, {
      natStatus: '5',
      natDescription: 'Khách hàng bỏ NAT',
      ipv6Status: 2,
      ipv6Description: 'Bat IPv6 cho KH',
    }).ok,
    false
  );
  // NAT-only change -> omit changeIpv6
  const natOnlyBuilt = buildRadiusChangePayload(baseRadRec, {
    natStatus: '5',
    natDescription: 'KH yeu cau bo IPNAT',
    ipv6Status: 2,
    ipv6Description: 'Bat IPv6 cho KH',
    isKillSession: true,
  });
  assert.deepEqual(natOnlyBuilt.payload, {
    objID: 9012345,
    isKillSession: true,
    changeNAT: {
      natStatus: '5',
      natDescription: 'KH yeu cau bo IPNAT',
    },
  });
  assert.deepEqual(natOnlyBuilt.changes, { nat: true, ipv6: false });

  // IPv6-only change + KillSession false -> omit changeNAT
  const ipv6OnlyBuilt = buildRadiusChangePayload(baseRadRec, {
    natStatus: '1',
    natDescription: 'Default NAT',
    ipv6Status: RADIUS_IPV6_STATUS.DEACTIVATE,
    ipv6Description: 'Bo IPv6 cho KH',
    isKillSession: false,
  });
  assert.deepEqual(ipv6OnlyBuilt.payload, {
    objID: 9012345,
    isKillSession: false,
    changeIpv6: {
      ipv6Status: 3,
      ipv6Description: 'Bo IPv6 cho KH',
    },
  });
  assert.deepEqual(ipv6OnlyBuilt.changes, { nat: false, ipv6: true });

  // Combined NAT + IPv6 change -> exact casing & types
  const combinedBuilt = buildRadiusChangePayload(baseRadRec, {
    natStatus: '3',
    natDescription: 'KH su dung Camera',
    ipv6Status: RADIUS_IPV6_STATUS.RULE,
    ipv6Description: 'Chuyen IPv6 ve Rule',
    isKillSession: true,
  });
  assert.deepEqual(combinedBuilt.payload, {
    objID: 9012345,
    isKillSession: true,
    changeNAT: {
      natStatus: '3',
      natDescription: 'KH su dung Camera',
    },
    changeIpv6: {
      ipv6Status: 0,
      ipv6Description: 'Chuyen IPv6 ve Rule',
    },
  });

  // Guard: ipV6Only === 1 must block Deactivate IPv6 (3)
  assert.equal(
    buildRadiusChangePayload(
      { ...baseRadRec, ipV6Only: 1 },
      {
        natStatus: '1',
        natDescription: 'Default NAT',
        ipv6Status: 3,
        ipv6Description: 'Bo IPv6 cho KH',
      }
    ).ok,
    false
  );

  // Response parsers
  assert.equal(parseRadiusLookupResponse('', 401, 'SGN123456').authRequired, true);
  assert.equal(parseRadiusLookupResponse('', 403, 'SGN123456').forbidden, true);
  assert.equal(
    parseRadiusLookupResponse(
      JSON.stringify({ error_code: 0, status: 'Success', data: [] }),
      200,
      'SGN123456'
    ).notFound,
    true
  );
  const parsedChangeArr = parseRadiusChangeResponse(
    JSON.stringify({ error_code: 0, status: 'Success', message: ['NAT updated', { message: 'IPv6 updated' }] }),
    200
  );
  assert.equal(parsedChangeArr.ok, true);
  assert.equal(parsedChangeArr.message, 'NAT updated • IPv6 updated');
  assert.equal(parseRadiusChangeResponse('', 401).authRequired, true);

  // Demo end-to-end persistence
  const demoCheck1 = await executePortalAction('radius', 'check_radius', 'SGN998877', {
    forceDemo: true,
  });
  assert.equal(demoCheck1.status, 'ok');
  assert.equal(demoCheck1.mode, 'demo');
  assert.equal(demoCheck1.radiusRecord.statusNAT, '1');
  const demoEditRes = await executePortalAction('radius', 'edit_radius', 'SGN998877', {
    forceDemo: true,
    record: demoCheck1.radiusRecord,
    natStatus: '5',
    natDescription: 'KH yeu cau bo IPNAT',
    ipv6Status: 3,
    ipv6Description: 'Bo IPv6 cho KH',
    isKillSession: true,
  });
  assert.equal(demoEditRes.status, 'ok');
  assert.equal(demoEditRes.radiusRecord.statusNAT, '5');
  assert.equal(demoEditRes.radiusRecord.statusIPv6, 3);
  const demoCheck2 = await executePortalAction('radius', 'check_radius', 'SGN998877', {
    forceDemo: true,
  });
  assert.equal(demoCheck2.radiusRecord.statusNAT, '5');
  assert.equal(demoCheck2.radiusRecord.statusIPv6, 3);

  // Mocked Android Native Bridge live flow: useRadiusBearer + 401 warmPortalSession retry + Change
  const prevWin22 = globalThis.window;
  const prevGm22 = globalThis.GM_xmlhttpRequest;
  const prevDoc22 = globalThis.document;
  try {
    clearWarmSessionCache();
    delete globalThis.GM_xmlhttpRequest;
    globalThis.document = undefined;

    let tokenReady = false;
    let currentNat = '1';
    let currentIpv6 = 2;
    let currentNatNote = 'Default NAT';
    let currentIpv6Note = 'Bat IPv6 cho KH';
    const seenPayloads22 = [];
    const warmUrls22 = [];
    const clearCalls22 = [];

    globalThis.window = {
      RemoteInsideNative: {
        openPortal: () => {},
        clearPortalCookies: (raw) => {
          const parsed = JSON.parse(raw || '{}');
          clearCalls22.push(parsed);
          queueMicrotask(() => {
            globalThis.window.__riNativeResolve(
              parsed.reqId,
              JSON.stringify({ ok: true, status: 'ok', value: 3 })
            );
          });
        },
        warmPortalSession: (raw) => {
          const { reqId, url } = JSON.parse(raw);
          warmUrls22.push(url);
          queueMicrotask(() => {
            tokenReady = true;
            globalThis.window.__riNativeResolve(
              reqId,
              JSON.stringify({ ok: true, status: 'ok', finalUrl: url, sawAuth: true })
            );
          });
        },
        httpRequest: (raw) => {
          const req = JSON.parse(raw);
          seenPayloads22.push(req);
          queueMicrotask(() => {
            if (!req.useRadiusBearer || !tokenReady) {
              globalThis.window.__riNativeResolve(
                req.reqId,
                JSON.stringify({
                  ok: false,
                  status: 401,
                  finalUrl: req.url,
                  responseText: '',
                  responseHeaders: '',
                  error: 'RADIUS_TOKEN_MISSING',
                })
              );
              return;
            }
            if (req.url === RADIUS_ENDPOINTS.GET_BY_OBJ_ID) {
              globalThis.window.__riNativeResolve(
                req.reqId,
                JSON.stringify({
                  ok: true,
                  status: 200,
                  finalUrl: req.url,
                  responseText: JSON.stringify({
                    error_code: 0,
                    error_message: '',
                    status: 'Success',
                    data: [
                      {
                        objID: 9012345,
                        contract: 'SGN123456',
                        name: 'sgn123456-demo',
                        macAddress: 'AA:BB:CC:DD:EE:01',
                        status: 1,
                        statusNAT: currentNat,
                        descriptionNAT: currentNatNote,
                        statusIPv6: currentIpv6,
                        descriptionIPv6: currentIpv6Note,
                        ipV6Only: 0,
                        isIpv6Support: true,
                      },
                    ],
                  }),
                  responseHeaders: '',
                })
              );
              return;
            }
            if (req.url === RADIUS_ENDPOINTS.CHANGE) {
              const bodyObj = JSON.parse(req.data || '{}');
              if (bodyObj.changeNAT) {
                currentNat = bodyObj.changeNAT.natStatus;
                currentNatNote = bodyObj.changeNAT.natDescription;
              }
              if (bodyObj.changeIpv6) {
                currentIpv6 = bodyObj.changeIpv6.ipv6Status;
                currentIpv6Note = bodyObj.changeIpv6.ipv6Description;
              }
              globalThis.window.__riNativeResolve(
                req.reqId,
                JSON.stringify({
                  ok: true,
                  status: 200,
                  finalUrl: req.url,
                  responseText: JSON.stringify({
                    error_code: 0,
                    status: 'Success',
                    message: ['Cap nhat thanh cong'],
                  }),
                  responseHeaders: '',
                })
              );
            }
          });
        },
      },
    };

    const liveLookup = await fetchRadiusConnection('SGN123456');
    assert.equal(liveLookup.status, 'ok');
    assert.equal(liveLookup.mode, 'live');
    assert.equal(liveLookup.record.objID, 9012345);
    assert.equal(clearCalls22.length, 1, 'Radius 401 must clear radius cookies before warmup');
    assert.deepEqual(clearCalls22[0].hosts, ['radius-portal.fpt.net']);
    assert.deepEqual(clearCalls22[0].clearSharedPrefixes, ['accesstoken_iam_radius']);
    assert.equal(clearCalls22[0].clearIamAuthTemp, true);
    assert.deepEqual(warmUrls22, [RADIUS_ENDPOINTS.PORTAL_URL]);
    assert.equal(seenPayloads22.every((p) => p.useRadiusBearer === true), true);

    const liveChange = await submitRadiusConnectionChange(liveLookup.record, {
      natStatus: '5',
      natDescription: 'KH yeu cau bo IPNAT',
      ipv6Status: 3,
      ipv6Description: 'Bo IPv6 cho KH',
      isKillSession: true,
    });
    assert.equal(liveChange.status, 'ok');
    assert.equal(liveChange.mode, 'live');
    assert.equal(liveChange.record.statusNAT, '5');
    assert.equal(liveChange.record.statusIPv6, 3);
    const changeReq = seenPayloads22.find((p) => p.url === RADIUS_ENDPOINTS.CHANGE);
    assert.ok(changeReq && changeReq.useRadiusBearer === true);
    assert.deepEqual(JSON.parse(changeReq.data), {
      objID: 9012345,
      isKillSession: true,
      changeNAT: { natStatus: '5', natDescription: 'KH yeu cau bo IPNAT' },
      changeIpv6: { ipv6Status: 3, ipv6Description: 'Bo IPv6 cho KH' },
    });

    const quickCheck = await runRadiusAction('check_radius', 'SGN123456');
    assert.equal(quickCheck.status, 'ok');
    assert.equal(quickCheck.radiusRecord.statusNAT, '5');
  } finally {
    clearWarmSessionCache();
    globalThis.window = prevWin22;
    globalThis.GM_xmlhttpRequest = prevGm22;
    globalThis.document = prevDoc22;
  }

  for (const ktToken of [
    'extractRadiusAccessToken',
    'accesstoken_iam_radius',
    'useRadiusBearer',
    'radius-apigateway.fpt.net',
    'RADIUS_TOKEN_MISSING',
  ]) {
    assert.ok(mainActivitySrc.includes(ktToken), `MainActivity.kt must include ${ktToken}`);
  }
  for (const bundleToken of [
    RADIUS_ENDPOINTS.GET_BY_OBJ_ID,
    RADIUS_ENDPOINTS.CHANGE,
    'buildRadiusChangePayload',
    'stripVietnameseDiacritics',
    'ri-radius-card',
    'useRadiusBearer',
  ]) {
    assert.ok(userscriptContent.includes(bundleToken), `Userscript must include ${bundleToken}`);
    assert.ok(androidAssetContent.includes(bundleToken), `Android bundle must include ${bundleToken}`);
  }
  console.log('   OK: Radius Portal IPNAT & IPv6 tests passed.');

  console.log('23. Testing FOX-ERP Phân tuyến KTV (Deployment Reassignment)...');
  assert.equal(
    DEPLOYMENT_ENDPOINTS.getUserInfo,
    'https://fox-erp.fpt.net/app/tkbt/tk/api/user/info'
  );
  assert.equal(
    DEPLOYMENT_ENDPOINTS.getPartnerData,
    'https://fox-erp.fpt.net/app/tkbt/tk/api/assignment/get-partner-data'
  );
  assert.equal(
    DEPLOYMENT_ENDPOINTS.reAssignEmployee,
    'https://fox-erp.fpt.net/app/tkbt/tk/api/assignment/re-assign-employee'
  );
  assert.equal(
    DEPLOYMENT_ENDPOINTS.getAssignmentEmp,
    'https://fox-erp.fpt.net/app/tkbt/tk/api/assignment/get-assignment-emp'
  );
  assert.equal(DEPLOYMENT_CATALOG_KEYS.REASON_CHANGE_EMPLOYEE, 'ReasonChangeEmployee');

  const demoReassignUser = await fetchDeploymentUserInfo({ forceDemo: true });
  assert.equal(demoReassignUser.status, 'ok');
  assert.equal(demoReassignUser.userInfo.canAssign, true);
  assert.equal(demoReassignUser.userInfo.canUpdateNumberPhone, true);
  assert.equal(demoReassignUser.userInfo.canViewCustomerNumberPhone, true);
  assert.equal(demoReassignUser.userInfo.canRemoveCustomerNumberPhone, false);
  assert.equal(demoReassignUser.userInfo.locations.length, 2);

  const demoPartnerRes = await fetchDeploymentPartnerData({ locationId: 64, forceDemo: true });
  assert.equal(demoPartnerRes.status, 'ok');
  const demoPartnerData = demoPartnerRes.partnerData;
  assert.equal(demoPartnerData.Partners.length, 2);
  assert.equal(demoPartnerData.Blocks.length, 3);
  assert.equal(demoPartnerData.Employees.length, 4);

  const matchedPartner = findPartnerByDeptId(demoPartnerData.Partners, 101);
  assert.ok(matchedPartner, 'Must match partner where Partner.Code === ticket.DeptId');
  assert.equal(matchedPartner.Partner, 10);

  const partnerBlocks = filterBlocksByPartner(demoPartnerData, matchedPartner);
  assert.equal(partnerBlocks.length, 2);
  assert.equal(partnerBlocks.every((b) => b.PartnerId === 10), true);

  const blockEmps = filterEmployeesByBlock(demoPartnerData, partnerBlocks[0]);
  assert.equal(blockEmps.length, 2);
  assert.equal(blockEmps.every((e) => e.BlockId === 5001), true);

  assert.equal(
    resolveDefaultDeploymentLocationId(
      { addressLocationId: 48 },
      { locationId: 64 },
      demoReassignUser.userInfo.locations,
      64
    ),
    48,
    'Must prefer ticket.AddressInfo.LocationId when present in user allowed locations'
  );
  assert.equal(
    resolveDefaultDeploymentLocationId(
      { addressLocationId: 999 },
      { locationId: 64 },
      demoReassignUser.userInfo.locations,
      12
    ),
    64,
    'Must fall back to contract LocationId when address LocationId is not in allowed locations'
  );

  const quickHits = searchDeploymentEmployees(demoPartnerData, 'ktv.mau0', { partnerId: 20 });
  assert.equal(quickHits.length, 4);
  assert.equal(
    quickHits[0].employee.InsideAccount,
    'ktv.mau04',
    'Quick search should prioritize preferred partner employees first'
  );

  const demoReasons = parseDataFilterOptions(
    (await fetchDeploymentTicket('SGN123456', { forceDemo: true })).dataFilter,
    DEPLOYMENT_CATALOG_KEYS.REASON_CHANGE_EMPLOYEE
  );
  assert.ok(demoReasons.length >= 3);

  assert.equal(
    validateAndBuildReassignPayload({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      locationId: 0,
      partnerData: demoPartnerData,
      partner: matchedPartner,
      block: partnerBlocks[0],
      employee: blockEmps[1],
      reason: demoReasons[0],
    }).valid,
    false
  );
  assert.equal(
    validateAndBuildReassignPayload({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      locationId: 64,
      partnerData: demoPartnerData,
      partner: null,
      block: partnerBlocks[0],
      employee: blockEmps[1],
      reason: demoReasons[0],
    }).valid,
    false
  );
  assert.equal(
    validateAndBuildReassignPayload({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      locationId: 64,
      partnerData: demoPartnerData,
      partner: matchedPartner,
      block: null,
      employee: blockEmps[1],
      reason: demoReasons[0],
    }).valid,
    false
  );
  assert.equal(
    validateAndBuildReassignPayload({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      locationId: 64,
      partnerData: demoPartnerData,
      partner: matchedPartner,
      block: partnerBlocks[0],
      employee: null,
      reason: demoReasons[0],
    }).valid,
    false
  );
  assert.equal(
    validateAndBuildReassignPayload({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      locationId: 64,
      partnerData: demoPartnerData,
      partner: matchedPartner,
      block: partnerBlocks[0],
      employee: blockEmps[1],
      reason: null,
    }).valid,
    false
  );

  const builtReassign = validateAndBuildReassignPayload({
    objId: 1000001,
    supId: 900001,
    contract: 'sgn123456',
    locationId: 64,
    partnerData: demoPartnerData,
    partner: { Partner: 20 },
    block: demoPartnerData.Blocks[2],
    employee: demoPartnerData.Employees[3],
    reason: demoReasons[1],
  });
  assert.equal(builtReassign.valid, true);
  assert.deepEqual(builtReassign.payload, {
    ObjId: 1000001,
    SupId: 900001,
    Contract: 'SGN123456',
    LocationId: 64,
    DeptId: 102,
    EmpAccount: 'ktv.mau04',
    EmpCode: 'MAU0004',
    BlockId: 5003,
    CauseId: Number(demoReasons[1].id),
    CauseAssign: demoReasons[1].text,
  });

  const demoReassignSubmit = await reassignDeploymentEmployee({
    objId: 1000001,
    supId: 900001,
    contract: 'SGN123456',
    locationId: 64,
    partnerData: demoPartnerData,
    partner: matchedPartner,
    block: partnerBlocks[0],
    employee: blockEmps[1],
    reason: demoReasons[0],
    forceDemo: true,
  });
  assert.equal(demoReassignSubmit.status, 'ok');
  assert.equal(demoReassignSubmit.mode, 'demo');
  assert.equal(demoReassignSubmit.empCode, 'MAU0002');
  assert.equal((await fetchDeploymentAssignedEmps({ supId: 900001, objId: 1000001, forceDemo: true })).status, 'ok');

  // Mocked live flow for FOX-ERP Reassignment (/api/user/info direct JSON without Succeeded wrapper + get-partner-data + re-assign-employee + get-assignment-emp)
  const hadWin23 = Object.prototype.hasOwnProperty.call(globalThis, 'window');
  const prevWin23 = globalThis.window;
  const grantStore23 = new Map();
  const capturedReassignReqs = [];
  try {
    globalThis.window = {
      RemoteInsideNative: {
        httpRequest(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          capturedReassignReqs.push(parsed);
          let bodyObj = { Succeeded: false };
          if (parsed.url === DEPLOYMENT_ENDPOINTS.partnerGetContract) {
            bodyObj = {
              Succeeded: true,
              Data: [
                {
                  type: 'tk',
                  url: 'https://fox-erp.fpt.net/app/tkbt/tk/ticket?q=LIVE_HASH_23',
                  isBackLog: false,
                },
              ],
            };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getTicketInfo) {
            bodyObj = {
              Succeeded: true,
              Data: {
                ObjId: 1000001,
                Contract: 'SGN123456',
                FullName: 'NGUYEN VAN MAU',
                Grant: 'Fe26.2**demo-grant-23',
                SupportInfInfo: [{ SupId: 900001, ObjId: 1000001, Status: 0, Flag: 1 }],
              },
            };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getUserInfo) {
            bodyObj = {
              Info: { UserName: 'ktv.quanly.demo', LocationId: 64, SubParentDesc: '64. Demo' },
              Permissions: {
                Permission: { Deployment: { IsAssign: true, IsTransferPartner: false } },
                Locations: [{ LocationId: 64, LocationNameVn: 'Khu vuc Demo' }],
              },
            };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getPartnerData) {
            bodyObj = { Succeeded: true, Data: demoPartnerData };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.reAssignEmployee) {
            bodyObj = { Succeeded: true, Message: 'Phân tuyến thành công!' };
          } else if (parsed.url === DEPLOYMENT_ENDPOINTS.getAssignmentEmp) {
            bodyObj = {
              Succeeded: true,
              Data: [
                {
                  EmpStatus: 1,
                  EmpAccount: 'ktv.mau02',
                  EmpName: 'KTV Mau 02',
                  EmpPhone: '0900000008',
                  Empcode: 'MAU0002',
                },
              ],
            };
          }
          grantStore23.set(
            parsed.reqId,
            JSON.stringify({
              ok: true,
              status: 200,
              finalUrl: parsed.url,
              responseText: JSON.stringify(bodyObj),
              responseHeaders: 'Content-Type: application/json\r\n',
            })
          );
          queueMicrotask(() => {
            if (typeof globalThis.window.__riNativeResolve === 'function') {
              globalThis.window.__riNativeResolve(parsed.reqId);
            }
          });
        },
        consumeResponse(reqId) {
          const val = grantStore23.get(reqId) || '';
          grantStore23.delete(reqId);
          return val;
        },
      },
    };

    const liveUserRes = await fetchDeploymentUserInfo({ grant: 'Fe26.2**demo-grant-23' });
    assert.equal(liveUserRes.status, 'ok');
    assert.equal(liveUserRes.mode, 'live');
    assert.equal(liveUserRes.userInfo.canAssign, true);
    assert.equal(liveUserRes.userInfo.canUpdateNumberPhone, null);
    assert.equal(liveUserRes.userInfo.locations[0].LocationId, 64);

    const livePartnerRes = await fetchDeploymentPartnerData({
      locationId: 64,
      grant: 'Fe26.2**demo-grant-23',
    });
    assert.equal(livePartnerRes.status, 'ok');
    assert.equal(livePartnerRes.partnerData.Employees.length, 4);

    const liveSubmitRes = await reassignDeploymentEmployee({
      objId: 1000001,
      supId: 900001,
      contract: 'SGN123456',
      expectedContract: 'SGN123456',
      locationId: 64,
      partnerData: livePartnerRes.partnerData,
      partner: livePartnerRes.partnerData.Partners[0],
      block: livePartnerRes.partnerData.Blocks[0],
      employee: livePartnerRes.partnerData.Employees[1],
      reason: demoReasons[0],
      grant: 'Fe26.2**demo-grant-23',
    });
    assert.equal(liveSubmitRes.status, 'ok');
    assert.equal(liveSubmitRes.mode, 'live');

    const liveEmpRes = await fetchDeploymentAssignedEmps({
      supId: 900001,
      objId: 1000001,
      grant: 'Fe26.2**demo-grant-23',
    });
    assert.equal(liveEmpRes.status, 'ok');
    assert.equal(liveEmpRes.mainEmp.account, 'ktv.mau02');
    assert.equal(liveEmpRes.mainEmp.code, 'MAU0002');

    for (const ep of [
      DEPLOYMENT_ENDPOINTS.getUserInfo,
      DEPLOYMENT_ENDPOINTS.getPartnerData,
      DEPLOYMENT_ENDPOINTS.reAssignEmployee,
      DEPLOYMENT_ENDPOINTS.getAssignmentEmp,
    ]) {
      const req = capturedReassignReqs.find((r) => r.url === ep);
      assert.ok(req, `Expected FOX-ERP reassignment request to ${ep}`);
      assert.equal(req.headers['x-resource-grant'], 'Fe26.2**demo-grant-23');
    }
    const reassignReq = capturedReassignReqs.find(
      (r) => r.url === DEPLOYMENT_ENDPOINTS.reAssignEmployee
    );
    assert.deepEqual(JSON.parse(reassignReq.data), {
      ObjId: 1000001,
      SupId: 900001,
      Contract: 'SGN123456',
      LocationId: 64,
      DeptId: 101,
      EmpAccount: 'ktv.mau02',
      EmpCode: 'MAU0002',
      BlockId: 5001,
      CauseId: Number(demoReasons[0].id),
      CauseAssign: demoReasons[0].text,
    });
    const empReq = capturedReassignReqs.find(
      (r) => r.url === DEPLOYMENT_ENDPOINTS.getAssignmentEmp
    );
    assert.deepEqual(JSON.parse(empReq.data), {
      DeploymentId: 900001,
      ContractId: 1000001,
    });
  } finally {
    if (hadWin23) {
      globalThis.window = prevWin23;
    } else {
      delete globalThis.window;
    }
  }

  for (const token of [
    DEPLOYMENT_ENDPOINTS.getUserInfo,
    DEPLOYMENT_ENDPOINTS.getPartnerData,
    DEPLOYMENT_ENDPOINTS.reAssignEmployee,
    DEPLOYMENT_ENDPOINTS.getAssignmentEmp,
    'ReasonChangeEmployee',
    'Phân tuyến cho KTV khác',
    'ri-reassign-emp-btn',
  ]) {
    assert.ok(userscriptContent.includes(token), `Userscript must include ${token}`);
    assert.ok(androidAssetContent.includes(token), `Android bundle must include ${token}`);
  }
  assert.equal(
    forbiddenDemoDataRe.test(userscriptContent) || forbiddenDemoDataRe.test(androidAssetContent),
    false,
    'Built reassignment bundles must pass forbiddenDemoDataRe with 0 matches'
  );
  console.log('   OK: FOX-ERP Phân tuyến KTV tests passed.');

  console.log('24. Testing Vật tư thu hồi — Đổi / Cập nhật tên KTV (Radzen Blazor DOM + Android bridge)...');
  assert.ok(Array.isArray(DEMO_RECALL_STAFF_LIST) && DEMO_RECALL_STAFF_LIST.length >= 6);

  // Demo workflow
  const demoOpenStaff = await openRecallStaffEditor(
    { rowIndex: 1, itemName: 'FPT Play Box 650 (Mẫu)', currentCollector: '' },
    { forceDemo: true }
  );
  assert.equal(demoOpenStaff.status, 'ok');
  assert.equal(demoOpenStaff.mode, 'demo');
  assert.equal(demoOpenStaff.dialog.hasStaffField, true);
  assert.equal(demoOpenStaff.dialog.staffOptions.length, DEMO_RECALL_STAFF_LIST.length);

  const demoSearchStaff = await searchRecallStaffOptions('mau03', { forceDemo: true });
  assert.equal(demoSearchStaff.status, 'ok');
  assert.deepEqual(demoSearchStaff.options, ['KTV.MAU03']);

  const demoEmptySubmit = await submitRecallStaffUpdate({ targetStaff: '' }, { forceDemo: true });
  assert.equal(demoEmptySubmit.status, 'validation_error');

  const demoOkSubmit = await submitRecallStaffUpdate(
    { targetStaff: 'KTV.MAU03', rowIndex: 1 },
    { forceDemo: true }
  );
  assert.equal(demoOkSubmit.status, 'ok');
  assert.equal(demoOkSubmit.staff, 'KTV.MAU03');
  assert.equal((await closeRecallStaffEditor({ forceDemo: true })).ok, true);

  // Mock NextGen Radzen Blazor v4 edit dialog DOM (supports body-portaled #popup-<ddId>, OnFilterKeyPress keydown filter + async delay, validation & close on save)
  function createMockRadzenRecallSandbox({
    validationFailureMode = false,
    asyncDelayMs = 0,
  } = {}) {
    let dialogOpen = false;
    let staffPanelVisible = false;
    let searchFocused = false;
    let currentCollector = 'KTV.MAU01';
    let dialogStaff = 'KTV.MAU01';
    let filterQuery = '';
    let filterTimer = null;
    let filterEvents = [];
    let snackbarText = '';
    let validationMsgs = [];
    const allStaff = ['KTV.MAU01', 'KTV.MAU02', 'KTV.MAU03', 'ANHT22', 'HOALT39'];

    function filteredStaff() {
      const q = filterQuery.trim().toLowerCase();
      return q ? allStaff.filter((s) => s.toLowerCase().includes(q)) : allStaff.slice();
    }

    const searchInputEl = {
      id: 'search-staffDd',
      className: 'rz-dropdown-filter rz-inputtext',
      value: '',
      focus() {
        searchFocused = true;
      },
      dispatchEvent(evt) {
        const type = String((evt && evt.type) || '');
        const key = String((evt && evt.key) || '');
        const code = String((evt && evt.code) || '');
        filterEvents.push({ type, key, code });
        if (type === 'keydown') {
          const isNavOrControl =
            key === 'Enter' ||
            key === 'Escape' ||
            key === 'Tab' ||
            key.startsWith('Arrow') ||
            code === 'Enter';
          if (!isNavOrControl) {
            const nextVal = String(searchInputEl.value || '');
            if (filterTimer) clearTimeout(filterTimer);
            if (asyncDelayMs > 0) {
              filterTimer = setTimeout(() => {
                filterQuery = nextVal;
              }, asyncDelayMs);
            } else {
              filterQuery = nextVal;
            }
          }
        }
      },
    };

    const staffPopupEl = {
      id: 'popup-staffDd',
      className: 'rz-dropdown-panel',
      get style() {
        return { display: staffPanelVisible ? 'block' : 'none' };
      },
      querySelector(sel) {
        if (sel.includes('rz-dropdown-filter') || sel.includes('Search')) return searchInputEl;
        return null;
      },
      querySelectorAll(sel) {
        if (sel.includes('rz-dropdown-item') || sel.includes('option')) {
          return filteredStaff().map((name) => ({
            innerText: name,
            className: 'rz-dropdown-item',
            click() {
              dialogStaff = name;
              staffPanelVisible = false;
            },
          }));
        }
        return [];
      },
    };

    const staffTriggerEl = {
      className: 'rz-dropdown-trigger',
      click() {
        staffPanelVisible = !staffPanelVisible;
      },
    };

    const staffDropdownEl = {
      id: 'staffDd',
      className: 'rz-dropdown rz-clear',
      disabled: false,
      click() {
        staffPanelVisible = true;
      },
      querySelector(sel) {
        if (sel.includes('rz-dropdown-trigger')) return staffTriggerEl;
        if (sel.includes('rz-dropdown-label')) return { innerText: dialogStaff, className: 'rz-dropdown-label' };
        if (sel.includes('rz-dropdown-panel')) return null; // force body portal lookup via #popup-staffDd
        return null;
      },
    };

    function makeFormField(label, dd) {
      return {
        querySelector(sel) {
          if (sel.includes('label')) return { innerText: label };
          if (sel.includes('rz-dropdown')) return dd;
          return null;
        },
      };
    }

    const staticDd = (val) => ({
      id: '',
      className: 'rz-dropdown',
      disabled: false,
      querySelector(sel) {
        if (sel.includes('rz-dropdown-label')) return { innerText: val, className: 'rz-dropdown-label' };
        return null;
      },
    });

    const formFields = [
      makeFormField('Tỉnh thành thu hồi*', staticDd('Khu vực Mẫu 01')),
      makeFormField('Đối tác*', staticDd('DT Mau Khu Vuc A')),
      makeFormField('Chi nhánh', staticDd('Chi nhánh mẫu')),
      makeFormField('Nhân viên*', staffDropdownEl),
      makeFormField('Tình trạng thu hồi*', staticDd('Chưa thu hồi')),
      makeFormField('Nguyên nhân*', staticDd('')),
    ];

    const updateBtn = {
      innerText: 'Cập nhật',
      className: 'rz-button rz-primary',
      disabled: false,
      click() {
        if (validationFailureMode) {
          validationMsgs = ['Vui lòng chọn Nguyên nhân*'];
          snackbarText = 'Vui lòng chọn Nguyên nhân bắt buộc';
          return;
        }
        currentCollector = dialogStaff;
        dialogOpen = false;
        staffPanelVisible = false;
        validationMsgs = [];
        snackbarText = 'Cập nhật thành công';
      },
    };

    const closeBtn = {
      innerText: 'Đóng',
      className: 'rz-button rz-light',
      disabled: false,
      click() {
        dialogOpen = false;
        staffPanelVisible = false;
      },
    };

    const openDialogEl = {
      className: 'rz-dialog rz-open',
      querySelector(sel) {
        if (sel.includes('rz-dialog-title')) return { innerText: 'FPT Play Box 650 (Mẫu)' };
        return null;
      },
      querySelectorAll(sel) {
        if (sel.includes('rz-form-field')) return formFields;
        if (sel === 'button') return [updateBtn, closeBtn];
        if (sel.includes('validation-message') || sel.includes('rz-message')) {
          return validationMsgs.map((m) => ({ innerText: m }));
        }
        return [];
      },
    };

    const row0EditableSpan = {
      id: 'equipmentname',
      innerText: 'FPT Play Box 650 (Mẫu)',
      click() {
        dialogOpen = true;
        dialogStaff = currentCollector;
        validationMsgs = [];
        snackbarText = '';
      },
    };

    const gridRow0 = {
      querySelectorAll(sel) {
        if (sel === 'td') {
          return [
            'FPT Play Box 650 (Mẫu)',
            '',
            'Box OTT',
            'AABBCCDDEEFF',
            '1',
            'Chưa thu hồi',
            '',
            currentCollector,
            '',
            'Thanh lý hợp đồng tại nhà',
            'Hàng nhập lại',
            'Hàng tái sử dụng',
            'Có',
            'SR',
          ].map((tx) => ({ innerText: tx }));
        }
        if (sel === 'button') return [];
        return [];
      },
      querySelector(sel) {
        if (sel.includes('equipmentname')) return row0EditableSpan;
        return null;
      },
    };

    const gridEl = {
      querySelectorAll(sel) {
        if (sel === 'tbody tr') return [gridRow0];
        return [];
      },
    };

    const doc = {
      title: 'SGN123456',
      location: {
        href: 'https://nextgen.fpt.net/resource/recall/recall-ticket?q=demo',
        hostname: 'nextgen.fpt.net',
        pathname: '/resource/recall/recall-ticket',
      },
      body: { innerText: 'DANH SÁCH PHIẾU THU HỒI - SGN123456' },
      getElementById(id) {
        if (id === 'popup-staffDd' && dialogOpen) return staffPopupEl;
        if (id === 'search-staffDd' && dialogOpen) return searchInputEl;
        return null;
      },
      querySelector(sel) {
        if (sel === '.rz-dialog.rz-open' || sel === '.rz-dialog') return dialogOpen ? openDialogEl : null;
        if (sel === '.rz-data-grid') return gridEl;
        if (sel.includes('mud-snackbar')) return snackbarText ? { innerText: snackbarText } : null;
        return null;
      },
      querySelectorAll(sel) {
        if (sel === 'h1,h2,h3,h4') return [{ innerText: 'Phiếu số 1' }];
        if (sel === '.ticketinf') {
          return [
            {
              innerText:
                '1 TIN/PNC Ngày tạo phiếu: 23/11/2026 09:00:00 Người tạo phiếu: ktv.mau01',
              className: 'ticketinf Card-Ticket-Selected',
              querySelector: () => ({ id: '900001', className: 'Card-Ticket Card-Ticket-Selected' }),
            },
          ];
        }
        if (sel === 'button') return [];
        return [];
      },
    };

    return {
      doc,
      getCollector: () => currentCollector,
      getFilterEvents: () => filterEvents.slice(),
      isSearchFocused: () => searchFocused,
      isDialogOpen: () => dialogOpen,
    };
  }

  // Test low-level synchronous helpers directly against Desktop DOM (Radzen v4 OnFilterKeyPress)
  const desktopMock = createMockRadzenRecallSandbox();
  assert.equal(findRecallOpenDialog(desktopMock.doc), null);
  assert.equal(triggerRecallEditEquipment(desktopMock.doc, 0).ok, true);
  assert.ok(findRecallOpenDialog(desktopMock.doc));
  assert.equal(readRecallStaffDialogState(desktopMock.doc).currentStaff, 'KTV.MAU01');
  assert.equal(readRecallStaffDialogState(desktopMock.doc).staffPanelOpen, false);
  assert.equal(triggerRecallOpenStaffDropdown(desktopMock.doc).ok, true);
  assert.equal(readRecallStaffDialogState(desktopMock.doc).staffPanelOpen, true);
  assert.equal(
    readRecallDialogStaffOptions(
      findRecallDialogFieldInfo(desktopMock.doc, findRecallOpenDialog(desktopMock.doc), /^nhân\s*viên\*?$/i).panel
    ).length,
    5
  );
  assert.equal(triggerRecallFilterStaffDropdown(desktopMock.doc, 'MAU02').ok, true);
  assert.equal(
    desktopMock.isSearchFocused(),
    true,
    'Staff search filter must focus .rz-dropdown-filter input'
  );
  const desktopFilterEvents = desktopMock.getFilterEvents();
  assert.ok(
    desktopFilterEvents.some((e) => e.type === 'keydown' && e.key && e.key !== 'Enter'),
    'Staff search filter must dispatch non-Enter keydown for Radzen v4 OnFilterKeyPress'
  );
  assert.ok(desktopFilterEvents.some((e) => e.type === 'input'));
  assert.ok(
    desktopFilterEvents.some((e) => e.type === 'keyup' && e.key && e.key !== 'Enter'),
    'Staff search filter must dispatch non-Enter keyup'
  );
  assert.ok(desktopFilterEvents.some((e) => e.type === 'change'));
  assert.equal(
    desktopFilterEvents.some((e) => e.key === 'Enter' || e.code === 'Enter'),
    false,
    'Staff search filter must NEVER dispatch Enter on Radzen filter input'
  );
  assert.deepEqual(readRecallStaffDialogState(desktopMock.doc).staffOptions, ['KTV.MAU02']);
  assert.equal(triggerRecallPickStaffOption(desktopMock.doc, 'KTV.MAU02').picked, 'KTV.MAU02');
  assert.equal(triggerRecallSubmitEditDialog(desktopMock.doc).ok, true);
  assert.equal(desktopMock.getCollector(), 'KTV.MAU02');
  assert.equal(triggerRecallCloseEditDialog(desktopMock.doc).alreadyClosed, true);

  // Test Android portalWebView evalPortalJs bridge (serializes fnSource into VM context + runs end-to-end async flow)
  const hadWin24 = Object.prototype.hasOwnProperty.call(globalThis, 'window');
  const prevWin24 = globalThis.window;
  const androidMock = createMockRadzenRecallSandbox({ validationFailureMode: false });
  const androidErrMock = createMockRadzenRecallSandbox({ validationFailureMode: true });
  const androidAsyncMock = createMockRadzenRecallSandbox({ asyncDelayMs: 260 });
  try {
    const sandbox24 = vm.createContext({
      window: {},
      document: androidMock.doc,
      location: androidMock.doc.location,
      Event: class MockEvt {
        constructor(type, opts) {
          this.type = type;
          Object.assign(this, opts);
        }
      },
      InputEvent: class MockInputEvt {
        constructor(type, opts) {
          this.type = type;
          Object.assign(this, opts);
        }
      },
      KeyboardEvent: class MockKeyEvt {
        constructor(type, opts) {
          this.type = type;
          Object.assign(this, opts);
        }
      },
      console,
    });
    sandbox24.window = sandbox24;
    globalThis.window = {
      location: { href: 'https://appassets.androidplatform.net/assets/remote-inside.html', hostname: 'appassets.androidplatform.net', pathname: '/assets/remote-inside.html' },
      __riNativePending: new Map(),
      RemoteInsideNative: {
        httpRequest() {},
        loadPortalBackground(payloadJson) {
          const parsed = JSON.parse(payloadJson || '{}');
          sandbox24.__riRecallDom = null;
          sandbox24.__riRecallDomVersion = '';
          queueMicrotask(() => {
            globalThis.window.__riNativeResolve(
              parsed.reqId,
              JSON.stringify({ ok: true, status: 'ok', finalUrl: parsed.url || '' })
            );
          });
        },
        evalPortalJs(payloadJson) {
          const parsed = JSON.parse(payloadJson);
          const wrapped =
            '(function(){try{var __fn=function(){\n' +
            parsed.script +
            '\n};var __val=__fn();return JSON.stringify({ok:true,status:"ok",finalUrl:String(location.href||""),value:__val===undefined?null:__val});}catch(__err){return JSON.stringify({ok:false,status:"js_error",finalUrl:String(location.href||""),error:String(__err&&__err.message?__err.message:__err)});}})();';
          const outJson = vm.runInContext(wrapped, sandbox24);
          queueMicrotask(() => {
            globalThis.window.__riNativeResolve(parsed.reqId, outJson);
          });
        },
      },
    };

    const androidOpen = await openRecallStaffEditor(
      { rowIndex: 0, itemName: 'FPT Play Box 650 (Mẫu)', currentCollector: 'KTV.MAU01' },
      { pageDocument: {} }
    );
    assert.equal(androidOpen.status, 'ok');
    assert.equal(androidOpen.mode, 'live');
    assert.equal(androidOpen.dialog.currentStaff, 'KTV.MAU01');
    assert.equal(androidOpen.dialog.staffOptions.length, 5);

    const androidSearch = await searchRecallStaffOptions('mau03', { pageDocument: {} });
    assert.equal(androidSearch.status, 'ok');
    assert.deepEqual(androidSearch.options, ['KTV.MAU03']);

    const androidSave = await submitRecallStaffUpdate(
      { targetStaff: 'KTV.MAU03', rowIndex: 0 },
      { pageDocument: {} }
    );
    assert.equal(androidSave.status, 'ok');
    assert.equal(androidSave.staff, 'KTV.MAU03');
    assert.equal(androidMock.getCollector(), 'KTV.MAU03');
    assert.equal(androidSave.snapshot.items[0].collector, 'KTV.MAU03');

    // Now test validation-error path (dialog stays open with validation message)
    sandbox24.document = androidErrMock.doc;
    const errOpen = await openRecallStaffEditor({ rowIndex: 0 }, { pageDocument: {} });
    assert.equal(errOpen.status, 'ok');
    const errSubmit = await submitRecallStaffUpdate(
      { targetStaff: 'KTV.MAU02', rowIndex: 0 },
      { pageDocument: {} }
    );
    assert.equal(errSubmit.status, 'validation_error');
    assert.equal(errSubmit.dialogStillOpen, true);
    assert.ok(errSubmit.message.includes('Nguyên nhân'));
    const closeRes24 = await closeRecallStaffEditor({ pageDocument: {} });
    assert.equal(closeRes24.ok, true);
    assert.equal(androidErrMock.isDialogOpen(), false);

    // Bug #1 async Radzen filter & empty-query restore regression test
    sandbox24.document = androidAsyncMock.doc;
    const asyncOpen = await openRecallStaffEditor({ rowIndex: 0 }, { pageDocument: {} });
    assert.equal(asyncOpen.status, 'ok');
    const asyncFiltered = await searchRecallStaffOptions('mau03', {
      pageDocument: {},
      pollTimeoutMs: 2500,
      pollIntervalMs: 80,
    });
    assert.equal(asyncFiltered.status, 'ok');
    assert.deepEqual(asyncFiltered.options, ['KTV.MAU03']);
    const asyncCleared = await searchRecallStaffOptions('', {
      pageDocument: {},
      pollTimeoutMs: 2500,
      pollIntervalMs: 80,
    });
    assert.equal(asyncCleared.status, 'ok');
    assert.equal(
      asyncCleared.options.length,
      5,
      'Clearing staff filter must wait until Radzen async list restores all 5 options'
    );

    // Bug #2 delayed Blazor SignalR load regression test (banner renders before ticket cards + equipment grid)
    let delayedPhase = 'search';
    let delayedPollCount = 0;
    let delayedEmptyBanner = false;
    const delayedSearchInput = { value: '' };
    const delayedSearchBtn = {
      innerText: 'search',
      className: 'rz-button',
      click() {
        delayedPhase = 'ticket';
        delayedPollCount = 0;
        delayedSandboxDoc.location.href = 'https://nextgen.fpt.net/resource/recall/recall-ticket';
        delayedSandboxDoc.location.pathname = '/resource/recall/recall-ticket';
      },
    };
    const delayedTicketCard = {
      innerText:
        '1 TIN/PNC Ngày tạo phiếu: 23/11/2026 09:00:00 Người tạo phiếu: ktv.mau01',
      className: 'ticketinf Card-Ticket-Selected',
      querySelector: () => ({ id: '900888', className: 'Card-Ticket Card-Ticket-Selected' }),
    };
    const delayedItemRow = {
      querySelectorAll: (sel) =>
        sel === 'td'
          ? [
              'Box Mau 01',
              '',
              'Box OTT',
              'AABBCCDDEEFF',
              '1',
              'Chưa thu hồi',
              '',
              'KTV.MAU01',
              '',
              'Thanh lý hợp đồng tại nhà',
              'Hàng nhập lại',
              'Hàng tái sử dụng',
              'Có',
              'SR',
            ].map((tx) => ({ innerText: tx }))
          : [],
      querySelector: (sel) =>
        sel.includes('equipmentname') ? { id: 'equipmentname', innerText: 'Box Mau 01' } : null,
    };
    const delayedGrid = {
      querySelectorAll: (sel) => {
        if (sel === 'tbody tr') return delayedPollCount >= 4 ? [delayedItemRow] : [];
        return [];
      },
    };
    const delayedSandboxDoc = {
      title: 'SGN999888',
      location: {
        href: 'https://nextgen.fpt.net/resource/recall',
        hostname: 'nextgen.fpt.net',
        pathname: '/resource/recall',
      },
      body: {
        get innerText() {
          if (delayedPhase === 'search') return 'Tra cứu phiếu thu hồi';
          return delayedEmptyBanner
            ? 'DANH SÁCH PHIẾU THU HỒI - SGN999889 Hợp đồng hiện chưa có phiếu thu hồi'
            : 'DANH SÁCH PHIẾU THU HỒI - SGN999888';
        },
      },
      querySelector(sel) {
        if (delayedPhase === 'search' && sel.includes('placeholder') && sel.includes('hợp đồng')) {
          return delayedSearchInput;
        }
        if (delayedPhase === 'ticket' && sel === '.rz-data-grid') {
          return delayedPollCount >= 4 ? delayedGrid : null;
        }
        return null;
      },
      querySelectorAll(sel) {
        if (delayedPhase === 'search' && sel === 'button') return [delayedSearchBtn];
        if (delayedPhase === 'ticket') {
          if (sel === 'h1,h2,h3,h4') {
            delayedPollCount += 1;
            return delayedPollCount >= 4 ? [{ innerText: 'Phiếu số 1' }] : [];
          }
          if (sel === '.ticketinf') {
            return delayedPollCount >= 4 ? [delayedTicketCard] : [];
          }
        }
        return [];
      },
    };

    sandbox24.document = delayedSandboxDoc;
    sandbox24.location = delayedSandboxDoc.location;
    const delayedTicketRes = await loadRecallTicketContext('SGN999888', {
      forceReload: true,
      emptySettleMs: 1600,
      itemsSettleMs: 500,
    });
    assert.equal(delayedTicketRes.status, 'ok');
    assert.equal(
      delayedTicketRes.snapshot.tickets.length,
      1,
      'Must NOT falsely return 0 tickets while Blazor SignalR is still populating cards/rows'
    );
    assert.equal(delayedTicketRes.snapshot.items.length, 1);

    // Case 2: truly empty contract with hasEmptyNotice settles cleanly
    delayedPhase = 'search';
    delayedPollCount = 0;
    delayedEmptyBanner = true;
    delayedSandboxDoc.title = 'SGN999889';
    delayedSandboxDoc.location.href = 'https://nextgen.fpt.net/resource/recall';
    delayedSandboxDoc.location.pathname = '/resource/recall';
    delayedSearchBtn.click = () => {
      delayedPhase = 'ticket';
      delayedPollCount = -999; // stays empty
      delayedSandboxDoc.location.href = 'https://nextgen.fpt.net/resource/recall/recall-ticket';
      delayedSandboxDoc.location.pathname = '/resource/recall/recall-ticket';
    };
    const emptyTicketRes = await loadRecallTicketContext('SGN999889', {
      forceReload: true,
      emptySettleMs: 300,
    });
    assert.equal(emptyTicketRes.status, 'ok');
    assert.equal(emptyTicketRes.snapshot.tickets.length, 0);
    assert.equal(emptyTicketRes.snapshot.hasEmptyNotice, true);
  } finally {
    if (hadWin24) {
      globalThis.window = prevWin24;
    } else {
      delete globalThis.window;
    }
  }

  // Bug #3 static Android keyboard & WindowInsets checks
  const mainActivityKt = fs.readFileSync(
    path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'java', 'com', 'remoteinside', 'app', 'MainActivity.kt'),
    'utf8'
  );
  const activityMainXml = fs.readFileSync(
    path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'res', 'layout', 'activity_main.xml'),
    'utf8'
  );
  const androidManifestXml = fs.readFileSync(
    path.join(ROOT_DIR, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'),
    'utf8'
  );
  assert.ok(mainActivityKt.includes('WindowInsetsCompat.Type.ime()'));
  assert.ok(mainActivityKt.includes('ViewCompat.setOnApplyWindowInsetsListener'));
  assert.ok(mainActivityKt.includes('hideSoftInputFromWindow'));
  assert.ok(activityMainXml.includes('android:id="@+id/rootContainer"'));
  assert.equal(
    activityMainXml.includes('android:fitsSystemWindows="true"'),
    false,
    'activity_main.xml must delegate insets to MainActivity.kt without duplicate fitsSystemWindows'
  );
  assert.ok(androidManifestXml.includes('android:windowSoftInputMode="adjustResize"'));

  for (const token of [
    'openRecallStaffEditor',
    'searchRecallStaffOptions',
    'submitRecallStaffUpdate',
    'Đổi KTV',
    'ri-recall-staff-panel',
    '__riRecallDomVersion',
    "'v3'",
    'recallStaffSearchSeq',
    'emptySettleMs',
  ]) {
    assert.ok(userscriptContent.includes(token), `Userscript must include ${token}`);
    assert.ok(androidAssetContent.includes(token), `Android bundle must include ${token}`);
  }
  assert.equal(
    forbiddenDemoDataRe.test(userscriptContent) || forbiddenDemoDataRe.test(androidAssetContent),
    false,
    'Built recall staff editor bundles must pass forbiddenDemoDataRe with 0 matches'
  );
  console.log('   OK: Vật tư thu hồi — Đổi / Cập nhật tên KTV & Radzen v4 / Keyboard inset tests passed.');

  console.log('25. Testing iOS Native App (WKWebView bridge + IPA packaging) & Safari Userscript compatibility...');
  assert.equal(getNativeAppPlatform(), '');
  assert.equal(isIosAppEnv(), false);

  const hadWin25 = Object.prototype.hasOwnProperty.call(globalThis, 'window');
  const prevWin25 = globalThis.window;
  const hadGm25 = Object.prototype.hasOwnProperty.call(globalThis, 'GM');
  const prevGm25 = globalThis.GM;
  try {
    // 1. iOS WKWebView bridge platform detection & async clipboard
    globalThis.window = {
      location: { href: 'riapp://console/remote-inside.html', hostname: 'console', pathname: '/remote-inside.html' },
      __riNativePending: new Map(),
      RemoteInsideNative: {
        platform: 'ios',
        getPlatform: () => 'ios',
        httpRequest() {},
        readClipboardAsync(payloadJson) {
          const parsed = JSON.parse(payloadJson || '{}');
          queueMicrotask(() => {
            globalThis.window.__riNativeResolve(
              parsed.reqId,
              JSON.stringify({ ok: true, status: 'ok', value: 'SGN888999' })
            );
          });
        },
      },
    };
    assert.equal(isAndroidAppEnv(), true);
    assert.equal(getNativeAppPlatform(), 'ios');
    assert.equal(isIosAppEnv(), true);
    assert.equal(getRuntimeEnv(), 'ios');
    assert.equal(isUserscriptEnv(), true);
    assert.equal(await readNativeClipboardAsync(), 'SGN888999');

    // 2. Android bridge defaults cleanly to 'android'
    globalThis.window.RemoteInsideNative = { httpRequest() {} };
    assert.equal(getNativeAppPlatform(), 'android');
    assert.equal(isIosAppEnv(), false);
    assert.equal(getRuntimeEnv(), 'android');

    // 3. Safari Userscripts / Greasemonkey 4 GM.xmlHttpRequest fallback
    delete globalThis.window;
    let gm4CalledUrl = '';
    globalThis.GM = {
      xmlHttpRequest(opts) {
        gm4CalledUrl = opts.url;
        opts.onload({
          status: 200,
          finalUrl: opts.url,
          responseText: 'GM4_OK',
          responseHeaders: '',
        });
      },
    };
    assert.equal(getRuntimeEnv(), 'userscript');
    assert.equal(isUserscriptEnv(), true);
    const gm4Res = await requestPortal({ url: 'https://inside.fpt.net/test' });
    assert.equal(gm4Res.ok, true);
    assert.equal(gm4Res.mode, 'userscript');
    assert.equal(gm4Res.responseText, 'GM4_OK');
    assert.equal(gm4CalledUrl, 'https://inside.fpt.net/test');
  } finally {
    if (hadWin25) {
      globalThis.window = prevWin25;
    } else {
      delete globalThis.window;
    }
    if (hadGm25) {
      globalThis.GM = prevGm25;
    } else {
      delete globalThis.GM;
    }
  }

  // Verify synced iOS bundled HTML & Xcode project files
  const iosDir = path.join(ROOT_DIR, 'ios');
  const iosAssetPath = path.join(iosDir, 'RemoteInside', 'Resources', 'remote-inside.html');
  const androidDistHtml = fs.readFileSync(path.join(DIST_DIR, 'android-app.html'), 'utf8');
  assert.ok(fs.existsSync(iosAssetPath), 'ios/RemoteInside/Resources/remote-inside.html must exist');
  const iosAssetContent = fs.readFileSync(iosAssetPath, 'utf8');
  assert.equal(
    iosAssetContent,
    androidDistHtml,
    'ios/RemoteInside/Resources/remote-inside.html must stay synced with dist/android-app.html'
  );

  const iosProjectYml = fs.readFileSync(path.join(iosDir, 'project.yml'), 'utf8');
  assert.ok(iosProjectYml.includes('com.remoteinside.app'));
  assert.ok(iosProjectYml.includes('IPHONEOS_DEPLOYMENT_TARGET: "15.0"'));
  assert.ok(iosProjectYml.includes('INFOPLIST_FILE: RemoteInside/Info.plist'));
  assert.equal(
    iosProjectYml.includes('\n    info:\n'),
    false,
    'ios/project.yml must use INFOPLIST_FILE instead of info: so xcodegen does not overwrite Info.plist'
  );

  const iosInfoPlist = fs.readFileSync(path.join(iosDir, 'RemoteInside', 'Info.plist'), 'utf8');
  assert.ok(iosInfoPlist.includes('NSAllowsArbitraryLoads'));
  assert.ok(iosInfoPlist.includes('<key>fpt.net</key>'));
  assert.ok(iosInfoPlist.includes('<key>fcam.vn</key>'));

  const iosIconHeader = fs
    .readFileSync(
      path.join(iosDir, 'RemoteInside', 'Assets.xcassets', 'AppIcon.appiconset', 'AppIcon-1024.png')
    )
    .subarray(0, 4)
    .toString('hex');
  assert.equal(iosIconHeader, '89504e47', 'iOS AppIcon-1024.png must be a valid PNG');

  const iosWorkflow = fs.readFileSync(
    path.join(ROOT_DIR, '.github', 'workflows', 'ios-ipa.yml'),
    'utf8'
  );
  assert.ok(iosWorkflow.includes('xcodegen generate'));
  assert.ok(iosWorkflow.includes('generic/platform=iOS'));
  assert.ok(iosWorkflow.includes('-ios.ipa'));

  const swiftSourcesDir = path.join(iosDir, 'RemoteInside', 'Sources');
  const swiftFiles = [
    'AppDelegate.swift',
    'PortalPolicy.swift',
    'PortalHttpClient.swift',
    'MainViewController.swift',
  ];
  let combinedSwift = '';
  for (const sf of swiftFiles) {
    const sfPath = path.join(swiftSourcesDir, sf);
    assert.ok(fs.existsSync(sfPath), `iOS Swift source ${sf} must exist`);
    combinedSwift += '\n' + fs.readFileSync(sfPath, 'utf8');
  }
  for (const iosToken of [
    'WKURLSchemeHandler',
    'keyboardLayoutGuide',
    'accesstoken_iam_radius',
    'readClipboardAsync',
    'clearPortalCookies',
    'clearSessionCookies',
    'AUTH_SESSION_ID',
    'KC_RESTART',
    'KEYCLOAK_IDENTITY',
    'login.microsoftonline.com',
    'clearSharedNames',
    'clearIamIdentity',
    '1.4 : 0.9',
    'evalPortalJs',
    'loadPortalBackground',
    'warmPortalSession',
    'httpRequest',
    'redirect_uri',
    'targetHost',
    'allowAuthEntry',
  ]) {
    assert.ok(combinedSwift.includes(iosToken), `iOS Swift codebase must include ${iosToken}`);
  }
  const iosMvcSrc = fs.readFileSync(path.join(swiftSourcesDir, 'MainViewController.swift'), 'utf8');
  const clearPortalStart = iosMvcSrc.indexOf('private func handleClearPortalCookies');
  const clearPortalEnd = iosMvcSrc.indexOf('private func handleClearSessionCookies');
  assert.ok(
    clearPortalStart > 0 && clearPortalEnd > clearPortalStart,
    'MainViewController.swift must define handleClearPortalCookies before handleClearSessionCookies'
  );
  const clearPortalBody = iosMvcSrc.slice(clearPortalStart, clearPortalEnd);
  assert.ok(
    clearPortalBody.includes('httpCacheTypes') &&
      clearPortalBody.includes('WKWebsiteDataTypeDiskCache'),
    'handleClearPortalCookies must clear HTTP disk/memory cache only'
  );
  assert.equal(
    clearPortalBody.includes('WKWebsiteDataTypeLocalStorage') ||
      clearPortalBody.includes('WKWebsiteDataTypeSessionStorage'),
    false,
    'handleClearPortalCookies on iOS must NOT include WKWebsiteDataTypeLocalStorage/SessionStorage'
  );
  assert.equal(
    forbiddenDemoDataRe.test(combinedSwift) || forbiddenDemoDataRe.test(iosAssetContent),
    false,
    'iOS Swift sources and bundled HTML must pass forbiddenDemoDataRe with 0 matches'
  );

  assert.ok(
    userscriptContent.includes('@grant        GM.xmlHttpRequest'),
    'Userscript header must declare GM.xmlHttpRequest for Safari iOS compatibility'
  );
  for (const token of [
    'isIosAppEnv',
    'readNativeClipboardAsync',
    '-webkit-touch-callout',
    'openPortalCleanLogin',
    'isolatedLoginPortalId',
    'is-locked',
    '🔒 Camera (Chưa có dữ liệu)',
    'isIosSafariBrowser',
    'renderIosSafariMenuSheet',
    'parseRemoteInsideHashIntent',
  ]) {
    assert.ok(userscriptContent.includes(token), `Userscript must include ${token}`);
    assert.ok(androidAssetContent.includes(token), `Mobile bundle must include ${token}`);
    assert.ok(iosAssetContent.includes(token), `iOS bundle must include ${token}`);
  }

  assert.deepEqual(parseRemoteInsideHashIntent(''), {
    open: false,
    portalId: '',
    contractId: '',
  });
  assert.deepEqual(parseRemoteInsideHashIntent('#other-hash'), {
    open: false,
    portalId: '',
    contractId: '',
  });
  assert.deepEqual(parseRemoteInsideHashIntent('#remote-inside'), {
    open: true,
    portalId: '',
    contractId: '',
  });
  assert.deepEqual(
    parseRemoteInsideHashIntent('#remote-inside&portal=RADIUS&contract=%20sgn123456%20'),
    {
      open: true,
      portalId: 'radius',
      contractId: 'SGN123456',
    }
  );

  const docsDir = path.join(ROOT_DIR, 'docs');
  const distProfilePath = path.join(DIST_DIR, 'remote-inside-ios-icon.mobileconfig');
  const docsProfilePath = path.join(docsDir, 'remote-inside-ios-icon.mobileconfig');
  const distIosSetupPath = path.join(DIST_DIR, 'remote-inside-ios-setup.html');
  const docsIosSetupPath = path.join(docsDir, 'ios.html');
  const docsIndexPath = path.join(docsDir, 'index.html');
  const docsNoJekyllPath = path.join(docsDir, '.nojekyll');

  for (const requiredFile of [
    distProfilePath,
    docsProfilePath,
    distIosSetupPath,
    docsIosSetupPath,
    docsIndexPath,
    docsNoJekyllPath,
  ]) {
    assert.ok(fs.existsSync(requiredFile), `iOS Safari setup artifact must exist: ${requiredFile}`);
  }

  const distProfileContent = fs.readFileSync(distProfilePath, 'utf8');
  const docsProfileContent = fs.readFileSync(docsProfilePath, 'utf8');
  assert.equal(
    distProfileContent,
    docsProfileContent,
    'dist and docs .mobileconfig WebClip profiles must match identically'
  );
  assert.ok(distProfileContent.includes('com.apple.webClip.managed'));
  assert.ok(distProfileContent.includes('<key>FullScreen</key>\n\t\t\t<false/>'));
  assert.ok(distProfileContent.includes('http://inside.fpt.net/default.asp#remote-inside'));
  assert.ok(
    distProfileContent.includes('<data>') &&
      Buffer.from(
        distProfileContent.match(/<data>([\s\S]*?)<\/data>/)?.[1]?.replace(/\s+/g, '') || '',
        'base64'
      )
        .subarray(0, 4)
        .toString('hex') === '89504e47',
    '.mobileconfig Icon <data> must contain valid base64 PNG'
  );

  const distSetupHtml = fs.readFileSync(distIosSetupPath, 'utf8');
  const docsSetupHtml = fs.readFileSync(docsIosSetupPath, 'utf8');
  assert.equal(
    distSetupHtml,
    docsSetupHtml,
    'dist/remote-inside-ios-setup.html and docs/ios.html must match identically'
  );
  for (const setupToken of [
    `v${expectedVersion}`,
    'application/x-apple-aspen-config',
    'id1463298887',
    'id1591620171',
    'remote-inside.user.js',
    'com.apple.webClip.managed',
  ]) {
    assert.ok(docsSetupHtml.includes(setupToken), `docs/ios.html must include ${setupToken}`);
  }
  const setupScriptMatch = docsSetupHtml.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(setupScriptMatch && setupScriptMatch[1], 'docs/ios.html must have inline <script>');
  new vm.Script(setupScriptMatch[1].replace(/<\\\/script/gi, '</script'), {
    filename: 'docs-ios-setup.js',
  });
  const docsIndexHtml = fs.readFileSync(docsIndexPath, 'utf8');
  assert.ok(docsIndexHtml.includes('./ios.html'));
  assert.equal(
    forbiddenDemoDataRe.test(docsSetupHtml) ||
      forbiddenDemoDataRe.test(docsIndexHtml) ||
      forbiddenDemoDataRe.test(docsProfileContent),
    false,
    'iOS Safari setup pages & .mobileconfig must pass forbiddenDemoDataRe with 0 matches'
  );
  console.log('   OK: iOS Native App & Safari Userscript compatibility tests passed.');

  console.log('26. Testing FOX-ERP Phiếu bảo trì & Chuyển Cloud Camera workflow...');
  assert.equal(PORTALS.inside.actions[0].id, 'lookup');
  assert.equal(PORTALS.inside.actions[1].id, 'deploy_ticket');
  assert.equal(PORTALS.inside.actions[2].id, 'maint_ticket');
  assert.equal(PORTALS.inside.actions[2].label, 'Phiếu bảo trì');
  assert.equal(PORTALS.inside.actions[2].requiresContract, false);
  assert.equal(PORTALS.inside.statusLabel, 'Đủ 8 lệnh');
  assert.equal(IAM_SSO_TARGETS.length, 6);
  assert.equal(isPortalLocked('camera'), true);

  // URL / Hash extraction across both FOX-ERP and Partner
  const maintUrls = buildMaintenanceTicketUrls('abc+123/xy');
  assert.equal(
    maintUrls.foxUrl,
    'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=abc%2B123%2Fxy'
  );
  assert.equal(
    maintUrls.partnerUrl,
    'http://partner.fpt.net/tkbt/bt/ticket?q=abc%2B123%2Fxy'
  );
  const btLinkFox = extractMaintenanceTicketLink([
    { type: 'bt', url: 'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=btHash+1', isBackLog: true },
  ]);
  assert.equal(btLinkFox.found, true);
  assert.equal(btLinkFox.hash, 'btHash+1');
  assert.equal(btLinkFox.partnerUrl, 'http://partner.fpt.net/tkbt/bt/ticket?q=btHash%2B1');

  const btLinkPartner = extractMaintenanceTicketLink([
    { type: 'bt', url: 'http://partner.fpt.net/tkbt/bt/ticket?q=partnerHash%2F2', isBackLog: true },
  ]);
  assert.equal(btLinkPartner.found, true);
  assert.equal(btLinkPartner.hash, 'partnerHash/2');
  assert.equal(btLinkPartner.url, 'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=partnerHash%2F2');
  assert.equal(extractMaintenanceTicketLink([]).found, false);

  assert.equal(
    extractMaintenanceHashFromLocation({
      hostname: 'fox-erp.fpt.net',
      pathname: '/app/tkbt/bt/ticket',
      search: '?q=qFox123',
    }),
    'qFox123'
  );
  assert.equal(
    extractMaintenanceHashFromLocation({
      hostname: 'partner.fpt.net',
      pathname: '/tkbt/bt/ticket',
      search: '?q=qPartner456',
    }),
    'qPartner456'
  );
  assert.equal(
    extractMaintenanceHashFromLocation({
      hostname: 'fox-erp.fpt.net',
      pathname: '/app/tkbt/tk/ticket',
      search: '?q=wrongRoute',
    }),
    ''
  );

  // Ticket numbering, filtering lladdressid, sorting & active selection
  assert.equal(
    buildMaintenanceTicketNo('SGN123456', '2026-11-26T08:15:00', 2),
    'BT.SGN123456.2611260815-2'
  );
  const sampleComboCfg = [
    {
      ParentName: MAINT_CATALOG_KEYS.TICKET_STATUS,
      Datas: [
        { Code: 'Backlog', Value: 2, Tittle: 'Chưa phân công', Position: 1, Enabled: true },
        { Code: 'Backlog', Value: 6, Tittle: 'Đã nhận ca', Position: 2, Enabled: true },
        { Code: 'Backlog', Value: 10, Tittle: 'Đang xử lý', Position: 3, Enabled: true },
        { Code: 'Complete', Value: 1, Tittle: 'Đã xử lý', Position: 4, Enabled: true },
        {
          Code: 'Complete',
          Value: 5,
          Tittle: 'Đã xử lý và đang theo dõi',
          Position: 5,
          Enabled: true,
        },
        { Code: 'Complete', Value: 99, Tittle: 'Ẩn disabled', Position: 6, Enabled: false },
      ],
    },
  ];
  const sampleTicketList = normalizeMaintenanceTicketList(
    {
      splist: [
        {
          id: 901,
          objid: 20001,
          createdate: '2026-06-01T09:00:00',
          finishdate: '2026-06-01T12:00:00',
          finalstatus: 1,
          flag: 0,
          lladdressid: 0,
        },
        {
          id: 902,
          objid: 20001,
          createdate: '2026-11-26T08:15:00',
          finalstatus: 10,
          flag: 1,
          lladdressid: null,
        },
        {
          id: 999,
          objid: 20001,
          createdate: '2026-11-26T09:00:00',
          finalstatus: 10,
          flag: 0,
          lladdressid: 55,
        },
      ],
      splistdetail: [{ supportlistid: 902, locationid: 4, reprename: 'KH Mẫu' }],
      maintenance_appointment: [],
      maintenance_assignment: [{ supid: 902, empstatus: 1, accountemp: 'demo.ktv' }],
    },
    'SGN123456',
    sampleComboCfg
  );
  assert.equal(sampleTicketList.length, 2, 'must exclude rows with lladdressid > 0');
  assert.equal(sampleTicketList[0].supId, 902, 'newest ticket must sort first');
  assert.equal(sampleTicketList[0].no, 'BT.SGN123456.2611260815-2');
  assert.equal(sampleTicketList[1].no, 'BT.SGN123456.2606010900-1');
  assert.equal(selectActiveMaintenanceTicket(sampleTicketList).supId, 902);
  assert.equal(selectActiveMaintenanceTicket(sampleTicketList, 901).supId, 901);

  // Camera Cloud readiness states (none / incomplete / ready / transferred)
  assert.equal(evaluateMaintenanceCameraCloud([], []).statusCode, 'none');
  assert.equal(
    evaluateMaintenanceCameraCloud(
      [{ ParentName: 'FPT Camera', MacAddress: 'CAM-NEW-1', CheckReplace: 0 }],
      []
    ).statusCode,
    'incomplete'
  );
  const cloudReady = evaluateMaintenanceCameraCloud(
    [{ ParentName: 'FPT Camera', MacAddress: 'CAM-NEW-1', CheckReplace: 0 }],
    [{ ParentName: 'FPT Camera', MacAddress: 'CAM-OLD-1', CheckReplace: 0, CauseReturn: 0 }]
  );
  assert.equal(cloudReady.statusCode, 'ready');
  assert.equal(cloudReady.readyForPartnerCloud, true);
  const cloudDone = evaluateMaintenanceCameraCloud(
    [
      { ParentName: 'FPT Camera', MacAddress: 'CAM-NEW-1', CheckReplace: 2, AccountReplace: 'demo.ktv1' },
      { ParentName: 'Vat tu phu khac', Quantity: 2, CheckReplace: 0, AccountReplace: '' },
    ],
    [{ ParentName: 'FPT Camera', MacAddress: 'CAM-OLD-1', CheckReplace: 2, AccountReplace: 'demo.ktv1', CauseReturn: 0 }]
  );
  assert.equal(cloudDone.statusCode, 'transferred');
  assert.equal(cloudDone.allTransferred, true);
  assert.equal(cloudDone.readyForPartnerCloud, false);
  assert.deepEqual(cloudDone.replacedAccounts, ['demo.ktv1']);
  assert.equal(cloudDone.hasPartialTransfer, false);
  assert.match(cloudDone.hint, /AccountReplace: demo\.ktv1/);
  assert.match(cloudDone.hint, /người dùng nhận diện là hoàn tác, chưa bấm xác minh/);

  const cloudMixed = evaluateMaintenanceCameraCloud(
    [{ ParentName: 'FPT Camera', MacAddress: 'CAM-NEW-1', CheckReplace: 2, AccountReplace: 'demo.ktv1' }],
    [{ ParentName: 'FPT Camera', MacAddress: 'CAM-OLD-1', CheckReplace: 1, CauseReturn: 0 }]
  );
  assert.equal(cloudMixed.statusCode, 'incomplete');
  assert.equal(cloudMixed.hasPartialTransfer, true);
  assert.equal(cloudMixed.allTransferred, false);
  assert.equal(cloudMixed.readyForPartnerCloud, false);
  assert.equal(cloudMixed.pendingReplaceCount, 1);
  assert.equal(cloudMixed.statusLabel, 'Một số dòng có CheckReplace=2 (cần kiểm tra Partner)');
  assert.doesNotMatch(cloudMixed.statusLabel, /dở dang|chưa đồng bộ/);

  const cloudPending = evaluateMaintenanceCameraCloud(
    [{ ParentName: 'FPT Camera', MacAddress: 'CAM-NEW-1', CheckReplace: 1 }],
    [{ ParentName: 'FPT Camera', MacAddress: 'CAM-OLD-1', CheckReplace: 1, CauseReturn: 0 }]
  );
  assert.equal(cloudPending.statusCode, 'ready');
  assert.equal(cloudPending.pendingReplaceCount, 2);
  assert.deepEqual(cloudPending.replacedAccounts, []);

  const cloudSafeMissing = evaluateMaintenanceCameraCloud(null, undefined);
  assert.equal(cloudSafeMissing.statusCode, 'none');
  assert.deepEqual(cloudSafeMissing.replacedAccounts, []);

  // Material validation rules matching FOX-ERP BktM5k3v.js
  assert.equal(
    validateMaintenanceMaterials({
      lstUse: [{ FunctionName: 'Modem', IsMac: 0, MacAddress: 'X'.repeat(51) }],
      lstReturn: [],
    }).valid,
    false
  );
  assert.equal(
    validateMaintenanceMaterials({
      lstUse: [{ FunctionName: '', IsMac: 0, MacAddress: '' }],
      lstReturn: [],
    }).valid,
    false
  );
  assert.equal(
    validateMaintenanceMaterials({
      lstUse: [{ FunctionName: 'FPT Camera', IsMac: 1, MacAddress: '', ParentName: 'FPT Camera' }],
      lstReturn: [{ IsMac: 1, CauseReturn: 0, MacAddress: 'CAM-OLD-1', ParentName: 'FPT Camera' }],
    }).valid,
    false
  );
  assert.equal(
    validateMaintenanceMaterials({
      lstUse: [{ FunctionName: 'FPT Camera', IsMac: 1, MacAddress: 'SAME-MAC', ParentName: 'FPT Camera' }],
      lstReturn: [{ IsMac: 1, CauseReturn: 0, MacAddress: 'same-mac', ParentName: 'FPT Camera' }],
    }).valid,
    false
  );
  assert.equal(
    validateMaintenanceMaterials({
      lstUse: [{ FunctionName: 'Modem', IsMac: 0, MacAddress: '' }],
      lstReturn: [{ IsMac: 1, CauseReturn: 0, MacAddress: '', ParentName: 'Modem' }],
    }).valid,
    false
  );
  assert.equal(
    validateMaintenanceMaterials({
      lstUse: [
        { CodeID: 4906, FunctionName: 'FPT Camera', IsMac: 1, MacAddress: 'CAM-NEW-1', ParentName: 'FPT Camera' },
      ],
      lstReturn: [],
    }).valid,
    false
  );
  const validMatCheck = validateMaintenanceMaterials({
    objId: 20001,
    supId: 902,
    locationId: 4,
    logonUser: 'demo.ktv',
    lstUse: [
      {
        ID: 0,
        CodeID: 4906,
        EQuipmentName: 'FCAM-IQ 3S [1]',
        FunctionName: 'FPT Camera',
        Quantity: 1,
        MacAddress: 'CAM-NEW-1',
        Type: 96,
        ParentName: 'FPT Camera',
        IsMac: 1,
      },
    ],
    lstReturn: [
      {
        ID: 0,
        CodeID: 4907,
        EQuipmentName: 'FCAM-IQ 4S [1]',
        FunctionName: '',
        Quantity: 1,
        MacAddress: 'CAM-OLD-1',
        Type: 96,
        ParentName: 'FPT Camera',
        IsMac: 1,
        CauseReturn: 0,
      },
    ],
  });
  assert.equal(validMatCheck.valid, true);
  assert.equal(validMatCheck.payload.Equipment.length, 2);
  assert.equal(validMatCheck.payload.Equipment[0].IsReturn, 2);
  assert.equal(validMatCheck.payload.Equipment[0].ParentOrder, 1);
  assert.equal(validMatCheck.payload.Equipment[0].EQType, 96);
  assert.equal(validMatCheck.payload.Equipment[1].IsReturn, 1);
  assert.equal(validMatCheck.payload.Equipment[1].ParentOrder, 1);

  // Status filter, phone validation, UpdateAndComplete payload & ReturnFinalStatus gate
  assert.deepEqual(
    filterAllowedMaintenanceStatuses(sampleComboCfg, MAINT_STATUS.ChuaPhanCong).map((s) => s.value),
    [2]
  );
  assert.deepEqual(
    filterAllowedMaintenanceStatuses(sampleComboCfg, MAINT_STATUS.DangXuLy, false).map((s) => s.value),
    [10, 1]
  );
  assert.deepEqual(
    filterAllowedMaintenanceStatuses(sampleComboCfg, MAINT_STATUS.DangXuLy, true).map((s) => s.value),
    [10, 1, 5]
  );

  assert.equal(validateMaintenanceRepPhone('').valid, true);
  assert.equal(validateMaintenanceRepPhone('0901234567').valid, true);
  assert.equal(validateMaintenanceRepPhone('090.123.4567').cleaned, '0901234567');
  assert.equal(validateMaintenanceRepPhone('12345').valid, false);

  const nonCompletePayload = buildMaintenanceUpdateAndCompletePayload({
    contract: 'SGN123456',
    objId: 20001,
    supId: 902,
    accountModify: 'demo.ktv',
    finalStatus: 10,
    statusCode: 'Backlog',
    errorCompletes: [{ ServiceCode: '96', ErrorElementCode: 'EL_CAM' }],
  });
  assert.equal('ErrrorCompletes' in nonCompletePayload, false);

  const completePayload = buildMaintenanceUpdateAndCompletePayload({
    contract: 'SGN123456',
    objId: 20001,
    supId: 902,
    accountModify: 'demo.ktv',
    finalStatus: 1,
    statusCode: 'Complete',
    errorCompletes: [{ ServiceCode: '96', ErrorElementCode: 'EL_CAM' }],
  });
  assert.equal(completePayload.ErrrorCompletes.length, 1);
  assert.equal(completePayload.Request, 5);

  const nowSample = new Date('2026-11-26T09:00:00Z');
  assert.equal(
    canReturnMaintenanceTicketStatus({
      ticket: { statusBucket: 'complete', flag: 1, finishDate: '2026-11-05T10:00:00Z' },
      permissions: { IsReturnStatus: 1 },
      reimbursementStatus: 0,
      nowDate: nowSample,
    }),
    true
  );
  assert.equal(
    canReturnMaintenanceTicketStatus({
      ticket: { statusBucket: 'complete', flag: 1, finishDate: '2026-11-05T10:00:00Z' },
      permissions: { IsReturnStatus: 1 },
      reimbursementStatus: 1,
      nowDate: nowSample,
    }),
    false
  );
  assert.equal(
    canReturnMaintenanceTicketStatus({
      ticket: { statusBucket: 'complete', flag: 1, finishDate: '2026-10-05T10:00:00Z' },
      permissions: { IsReturnStatus: 1 },
      reimbursementStatus: 0,
      nowDate: nowSample,
    }),
    false
  );

  // Demo mode end-to-end
  const demoMaint = await fetchMaintenanceTicket('SGN123456', { forceDemo: true });
  assert.equal(demoMaint.status, 'ok');
  assert.equal(demoMaint.mode, 'demo');
  assert.equal(demoMaint.contract.contract, 'SGN123456');
  assert.equal(demoMaint.tickets.length, 2);
  assert.equal(demoMaint.materials.cameraCloudSummary.statusCode, 'ready');
  const demoCat = await fetchMaintenanceMaterialCatalogs({ forceDemo: true });
  assert.equal(demoCat.status, 'ok');
  assert.ok(demoCat.equipInfos.length >= 4);
  assert.equal((await fetchMaintenanceErrorCatalog({ forceDemo: true })).status, 'ok');
  assert.equal(
    (
      await updateMaintenanceEquipments({
        objId: 20001,
        supId: 902,
        lstUse: demoMaint.materials.lstUse,
        lstReturn: demoMaint.materials.lstReturn,
        forceDemo: true,
      })
    ).status,
    'ok'
  );
  assert.equal(
    (
      await updateMaintenanceServiceInit({
        supId: 902,
        dataUpdates: [{ ServiceCode: '96', InitStatusCode: '9601' }],
        forceDemo: true,
      })
    ).status,
    'ok'
  );
  assert.equal(
    (
      await updateMaintenanceErrorComplete({
        objId: 20001,
        supId: 902,
        dataUpdates: [{ ServiceCode: '96', InitStatusCode: '9601', ErrorElementCode: 'EL_CAM' }],
        forceDemo: true,
      })
    ).status,
    'ok'
  );
  assert.equal(
    (
      await addMaintenanceDiscussion({
        objId: 20001,
        supId: 902,
        newDescription: 'Kiểm tra mẫu',
        forceDemo: true,
      })
    ).status,
    'ok'
  );
  assert.equal(
    (
      await updateMaintenanceTicketInfoAndStatus({
        contract: 'SGN123456',
        objId: 20001,
        supId: 902,
        finalStatus: 1,
        statusCode: 'Complete',
        forceDemo: true,
      })
    ).status,
    'ok'
  );
  assert.equal(
    (await returnMaintenanceTicketStatus({ objId: 20001, supId: 902, forceDemo: true })).status,
    'ok'
  );
  assert.equal(
    (await swapMaintenanceLastTicket({ objId: 20001, supId: 902, forceDemo: true })).status,
    'ok'
  );

  // Mocked live HTTP mode (Path A: Partner hit + Path B: Micro/Encrypt fallback)
  const hadGmXhr26 = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
  const prevGmXhr26 = globalThis.GM_xmlhttpRequest;
  const maintLiveCalls = [];
  let partnerReturnsBt = true;
  let camOttGetShouldFail = false;
  const splistRow26 = {
    id: 5501,
    objid: 777888,
    createdate: '2026-11-26T08:00:00',
    finalstatus: 10,
    flag: 1,
    description: 'Phiếu bảo trì Camera Live Mẫu',
    urgentnew: 0,
    nonsethifpt: 0,
    link1: '',
    link2: '',
    lengthlink: 0,
  };
  const splistDetail26 = {
    supportlistid: 5501,
    locationid: 4,
    reprename: 'Nguyen Van Mau',
    reprerelation: 'Chu ho',
    reprephone: '0901234567',
    reasonincable: 0,
    reasonmybaounacceptance: 0,
  };
  const discussions26 = [];

  globalThis.GM_xmlhttpRequest = (opts) => {
    maintLiveCalls.push({
      url: opts.url,
      method: opts.method || 'GET',
      headers: opts.headers || {},
      body: opts.data ? JSON.parse(opts.data) : null,
    });
    const emit = (status, jsonObj) =>
      opts.onload({
        status,
        finalUrl: opts.url,
        responseText: JSON.stringify(jsonObj),
        responseHeaders: '',
      });

    if (opts.url === MAINT_ENDPOINTS.partnerGetContract) {
      return emit(200, {
        Succeeded: true,
        Data: partnerReturnsBt
          ? [{ type: 'bt', url: 'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=LIVE_BT_Q', isBackLog: true }]
          : [],
      });
    }
    if (opts.url === MAINT_ENDPOINTS.decryptRequest) {
      return emit(200, { Data: JSON.stringify({ Contract: 'SGN777888', ObjId: 777888 }) });
    }
    if (opts.url === MAINT_ENDPOINTS.encryptGeneral) {
      return emit(200, { Data: 'MINTED_BT_Q_777888' });
    }
    if (opts.url === MAINT_ENDPOINTS.getContractFromMicro) {
      return emit(200, {
        Data: {
          maintenancecontract: [
            {
              objid: 777888,
              contract: 'SGN777888',
              fullnamevn: 'KH Live Mẫu',
              location: '200 Đường Mẫu',
              status: 1,
              locationid: 4,
              localtypedesc: 'Camera Cloud',
            },
          ],
        },
      });
    }
    if (opts.url === MAINT_ENDPOINTS.userInfo) {
      return emit(200, {
        Info: { UserName: 'demo.ktv', LocationId: 4 },
        Permissions: { Permission: { Maintenance: { IsUpdateTicket: 1, IsReturnStatus: 1, IsUpdateCompleteAndFollowing: true } } },
      });
    }
    if (opts.url === MAINT_ENDPOINTS.loadComboConfig) {
      return emit(200, { Data: sampleComboCfg });
    }
    if (opts.url === MAINT_ENDPOINTS.getTicketStatus) {
      return emit(200, { Data: { Backlogs: [10], Completes: [1, 3, 5], Closes: [97], Others: [] } });
    }
    if (opts.url === MAINT_ENDPOINTS.getListContractInfo) {
      return emit(200, {
        Data: {
          splist: [splistRow26],
          splistdetail: [splistDetail26],
          maintenance_appointment: [],
          maintenance_assignment: [{ supid: 5501, empstatus: 1, accountemp: 'demo.ktv' }],
        },
      });
    }
    if (opts.url === MAINT_ENDPOINTS.catalogGetInfoInit) {
      return emit(200, { Data: { Service: { Infos: [] }, InitStatus: { Infos: [] } } });
    }
    if (opts.url === MAINT_ENDPOINTS.getContractProduct) {
      return emit(200, { data: { contractProducts: [{ contractId: 777888, productId: 96, productName: 'FPT Camera' }] } });
    }
    if (opts.url === MAINT_ENDPOINTS.getTicketEquipments) {
      return emit(200, {
        Data: {
          lstUse: [
            {
              ID: 1,
              CodeID: 4906,
              EQuipmentName: 'FCAM-IQ 3S [1]',
              FunctionName: 'FPT Camera',
              Quantity: 1,
              MacAddress: 'DEMO-NEW-CAM-99',
              Type: 96,
              ParentName: 'FPT Camera',
              IsMac: 1,
              CheckReplace: 0,
            },
          ],
          lstReturn: [
            {
              ID: 2,
              CodeID: 4907,
              EQuipmentName: 'FCAM-IQ 4S [1]',
              FunctionName: '',
              Quantity: 1,
              MacAddress: 'DEMO-OLD-CAM-88',
              Type: 96,
              ParentName: 'FPT Camera',
              IsMac: 1,
              CauseReturn: 0,
              CheckReplace: 0,
            },
          ],
        },
      });
    }
    if (opts.url === MAINT_ENDPOINTS.getInitAndErrorByTicket) return emit(200, { Data: [] });
    if (opts.url === MAINT_ENDPOINTS.getDiscussionByCode) return emit(200, { Data: discussions26 });
    if (opts.url === MAINT_ENDPOINTS.getReimbursementStatusNextGen) return emit(200, { data: 0 });
    if (opts.url === MAINT_ENDPOINTS.getListRecordTicket) return emit(200, { Data: [] });
    if (opts.url === MAINT_ENDPOINTS.getEquipmentInfos) {
      return emit(200, {
        data: [
          {
            id: 4906,
            name: 'FCAM-IQ 3S',
            description: 'FCAM-IQ 3S [1]',
            type: 96,
            parentName: 'FPT Camera',
            isMac: 1,
            enabled: 1,
          },
        ],
      });
    }
    if (opts.url === MAINT_ENDPOINTS.getEquipmentExport) {
      return emit(200, { data: { macPartners: [], macUseds: [] } });
    }
    if (opts.url === MAINT_ENDPOINTS.getEquipmentMac) {
      return emit(200, {
        data: {
          macPartners: [{ id: 4906, mac: 'DEMO-NEW-CAM-99' }],
          macUseds: [{ id: 4907, mac: 'DEMO-OLD-CAM-88' }],
        },
      });
    }
    if (opts.url.startsWith(MAINT_ENDPOINTS.getMacHistoryCameraOtt)) {
      if (camOttGetShouldFail && (opts.method || 'GET') === 'GET') {
        return emit(405, { message: 'Method Not Allowed' });
      }
      return emit(200, { data: ['DEMO-HIST-OTT-1'] });
    }
    if (opts.url.startsWith(MAINT_ENDPOINTS.getMacHistoryCameraCombo)) {
      return emit(200, { data: [{ SerialNumber: 'DEMO-HIST-COMBO-1' }] });
    }
    if (opts.url === MAINT_ENDPOINTS.checkOnlineSession) {
      return emit(200, { Data: [{ CallerID: 'AA:BB:CC:DD:EE:FF' }] });
    }
    if (opts.url === MAINT_ENDPOINTS.ticketUpdateAndComplete) {
      const b = opts.data ? JSON.parse(opts.data) : {};
      splistRow26.link1 = b.Link1 ?? splistRow26.link1;
      splistRow26.link2 = b.Link2 ?? splistRow26.link2;
      splistRow26.lengthlink = b.LengthLink ?? splistRow26.lengthlink;
      if (b.Final_Status !== undefined && b.Final_Status !== null) {
        splistRow26.finalstatus = Number(b.Final_Status);
      }
      return emit(200, { Succeeded: true, Data: 1, Message: 'OK' });
    }
    if (opts.url === MAINT_ENDPOINTS.updateDiscussion) {
      const b = opts.data ? JSON.parse(opts.data) : {};
      discussions26.push({ Code: b.Code, Note: b.NewDescription, CreateBy: b.LogonUser });
      return emit(200, { Succeeded: true, Data: 1, Message: 'OK' });
    }
    if (opts.url === MAINT_ENDPOINTS.updateEquipment) {
      return emit(200, { Succeeded: true, Data: 1, Message: 'OK' });
    }
    if (opts.url === MAINT_ENDPOINTS.returnFinalStatus) {
      splistRow26.finalstatus = 10;
      return emit(200, { Succeeded: true, Data: 1, Message: 'OK' });
    }
    return emit(404, {});
  };

  try {
    // Path A: Partner returns BT ticket URL
    const liveA = await fetchMaintenanceTicket('SGN777888');
    assert.equal(liveA.status, 'ok');
    assert.equal(liveA.mode, 'live');
    assert.equal(liveA.hash, 'LIVE_BT_Q');
    assert.equal(liveA.foxTicketUrl, 'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=LIVE_BT_Q');
    assert.equal(liveA.partnerTicketUrl, 'http://partner.fpt.net/tkbt/bt/ticket?q=LIVE_BT_Q');
    assert.equal(liveA.ticket.supId, 5501);
    assert.equal(liveA.materials.cameraCloudSummary.readyForPartnerCloud, true);

    // Path B: Partner has no /bt/ticket -> fallback Micro + generals/encrypt
    partnerReturnsBt = false;
    maintLiveCalls.length = 0;
    const liveB = await fetchMaintenanceTicket('SGN777888');
    assert.equal(liveB.status, 'ok');
    assert.equal(liveB.hash, 'MINTED_BT_Q_777888');
    assert.equal(liveB.partnerTicketUrl, 'http://partner.fpt.net/tkbt/bt/ticket?q=MINTED_BT_Q_777888');
    assert.ok(maintLiveCalls.some((c) => c.url === MAINT_ENDPOINTS.encryptGeneral));

    // Zero x-resource-grant header across all FOX-ERP BT calls
    assert.equal(
      maintLiveCalls.some((c) => Object.keys(c.headers || {}).some((h) => h.toLowerCase() === 'x-resource-grant')),
      false,
      'FOX-ERP BT API must not attach x-resource-grant header'
    );

    // Catalog load with GetEquipmentMac fallback + GetMacHistoryCameraOTT GET/POST fallback
    camOttGetShouldFail = true;
    const liveCats = await fetchMaintenanceMaterialCatalogs({
      objId: 777888,
      supId: 5501,
      locationId: 4,
      accountEmp: 'demo.ktv',
    });
    assert.equal(liveCats.status, 'ok');
    assert.ok(liveCats.camHistoryMacs.includes('DEMO-HIST-OTT-1'));
    assert.ok(liveCats.camHistoryMacs.includes('DEMO-HIST-COMBO-1'));
    assert.equal(liveCats.macPartners[0].mac, 'DEMO-NEW-CAM-99');
    assert.equal(liveCats.modemCallerId, 'AA:BB:CC:DD:EE:FF');

    // Controlled live mutations + verified readbacks (Materials, Complete, Return Status)
    maintLiveCalls.length = 0;
    const eqOk = await updateMaintenanceEquipments({
      objId: 777888,
      supId: 5501,
      contract: 'SGN777888',
      expectedContract: 'SGN777888',
      locationId: 4,
      logonUser: 'demo.ktv',
      lstUse: liveA.materials.lstUse,
      lstReturn: liveA.materials.lstReturn,
    });
    assert.equal(eqOk.status, 'ok');
    assert.equal(eqOk.outcome, 'succeeded');
    assert.equal(eqOk.verification, 'readback_matched');
    assert.equal(eqOk.mutationAttempted, true);
    assert.ok(maintLiveCalls.some((c) => c.url === MAINT_ENDPOINTS.updateEquipment));

    const completeOk = await updateMaintenanceTicketInfoAndStatus({
      contract: 'SGN777888',
      expectedContract: 'SGN777888',
      objId: 777888,
      supId: 5501,
      accountModify: 'demo.ktv',
      finalStatus: 1,
      statusCode: 'Complete',
      urgentType: 0,
      nonSetHiFpt: 0,
      reasonInCable: 0,
      reasonMyBao: 0,
      link1: '',
      link2: '',
      lengthLink: 0,
      errorCompletes: [{ ServiceCode: '96', InitStatusCode: '9601', ErrorElementCode: 'EL_CAM' }],
    });
    assert.equal(completeOk.status, 'ok');
    assert.equal(completeOk.outcome, 'succeeded');
    assert.equal(completeOk.verification, 'readback_matched');
    assert.equal(completeOk.ticket.finalStatus, 1);

    const retOk = await returnMaintenanceTicketStatus({
      objId: 777888,
      supId: 5501,
      contract: 'SGN777888',
      expectedContract: 'SGN777888',
      updateBy: 'demo.ktv',
    });
    assert.equal(retOk.status, 'ok');
    assert.equal(retOk.outcome, 'succeeded');
    assert.equal(retOk.verification, 'readback_matched');
    assert.equal(retOk.ticket.finalStatus, 10);
    assert.ok(maintLiveCalls.some((c) => c.url === MAINT_ENDPOINTS.returnFinalStatus));

    // Same-status info update + verified readback
    const infoOk = await updateMaintenanceTicketInfoAndStatus({
      contract: 'SGN777888',
      expectedContract: 'SGN777888',
      objId: 777888,
      supId: 5501,
      accountModify: 'demo.ktv',
      finalStatus: 10,
      urgentType: 0,
      nonSetHiFpt: 0,
      reasonInCable: 0,
      reasonMyBao: 0,
      link1: 'https://example.invalid/link1',
      link2: '',
      lengthLink: 5,
    });
    assert.equal(infoOk.status, 'ok');
    assert.equal(infoOk.outcome, 'succeeded');
    assert.equal(infoOk.verification, 'readback_matched');

    // Stateful note add + readback
    const noteOk = await addMaintenanceDiscussion({
      objId: 777888,
      supId: 5501,
      contract: 'SGN777888',
      expectedContract: 'SGN777888',
      logonUser: 'demo.ktv',
      newDescription: 'Đã đổi Camera & chuyển Cloud',
    });
    assert.equal(noteOk.status, 'ok');
    assert.equal(noteOk.outcome, 'succeeded');
    assert.equal(noteOk.verification, 'readback_matched');
  } finally {
    if (hadGmXhr26) {
      globalThis.GM_xmlhttpRequest = prevGmXhr26;
    } else {
      delete globalThis.GM_xmlhttpRequest;
    }
  }

  // Verify built bundles include Phiếu bảo trì & v0.18.0 with 0 PII hits
  for (const token of [
    'maint_ticket',
    'Phiếu bảo trì & Chuyển Cloud',
    'Mở Chuyển Cloud (Partner)',
    'evaluateMaintenanceCameraCloud',
    MAINT_ENDPOINTS.updateEquipment,
    MAINT_ENDPOINTS.ticketUpdateAndComplete,
    MAINT_ENDPOINTS.returnFinalStatus,
    MAINT_ENDPOINTS.replyDiscussion,
    MAINT_ENDPOINTS.updateAssignManualGwV2,
    MAINT_ENDPOINTS.getTimeZoneAbillity4DaysListGwAsync,
    MAINT_ENDPOINTS.updateAppointmentGw,
    MAINT_ENDPOINTS.getInfoBySupId,
    MAINT_ENDPOINTS.updatePriorityAssignmentGw,
    'get-info-errror-complete',
  ]) {
    assert.ok(userscriptContent.includes(token), `Userscript must include ${token}`);
    assert.ok(androidAssetContent.includes(token), `Android bundle must include ${token}`);
    assert.ok(iosAssetContent.includes(token), `iOS bundle must include ${token}`);
  }
  assert.equal(
    forbiddenDemoDataRe.test(userscriptContent) ||
      forbiddenDemoDataRe.test(androidAssetContent) ||
      forbiddenDemoDataRe.test(iosAssetContent),
    false,
    'Built v0.18.0 maintenance bundles must pass forbiddenDemoDataRe with 0 matches'
  );
  console.log('   OK: FOX-ERP Phiếu bảo trì & Chuyển Cloud Camera tests passed.');

  console.log('27. Running QA Audit Regression Tests (RI-01..RI-07 & C01..C03)...');

  // 27a. RI-01: Port contract mismatch, multi-ID ambiguity, no fallthrough to LoadData, write guard
  const prevGm27 = globalThis.GM_xmlhttpRequest;
  const hadGm27 = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
  try {
    let calledLoadData = false;
    let calledUpdateContract = false;
    globalThis.GM_xmlhttpRequest = (opts) => {
      if (opts.url.startsWith(PORT_ENDPOINTS.locations) || opts.url.startsWith(PORT_ENDPOINTS.branches)) {
        opts.onload({ status: 200, responseText: JSON.stringify([{ Value: '1', Text: 'Demo' }]), finalUrl: opts.url, responseHeaders: '' });
        return;
      }
      if (opts.url.startsWith(PORT_ENDPOINTS.search)) {
        opts.onload({
          status: 200,
          responseText: JSON.stringify([{ ID: 77, ContractName: 'DEMO000222', CusName: 'Demo' }]),
          finalUrl: opts.url,
          responseHeaders: '',
        });
        return;
      }
      if (opts.url.startsWith(PORT_ENDPOINTS.loadData)) {
        calledLoadData = true;
      }
      if (opts.url.startsWith(PORT_ENDPOINTS.updateContract)) {
        calledUpdateContract = true;
      }
      opts.onload({ status: 500, responseText: 'Unexpected endpoint', finalUrl: opts.url, responseHeaders: '' });
    };

    const mismatchPortCtx = await fetchPortContractContext('DEMO000111', { forceRefresh: true });
    assert.equal(mismatchPortCtx.status, 'contract_mismatch');
    assert.equal(calledLoadData, false, 'Port search mismatch must never fall through to LoadData');

    const blockedRelease1 = await runPortAction('release_port', 'DEMO000111', {
      detail: mismatchPortCtx.detail,
    });
    assert.equal(blockedRelease1.status, 'contract_mismatch');
    assert.equal(calledUpdateContract, false, 'Port release must not POST when context mismatched');

    const blockedRelease2 = await runPortAction('release_port', 'DEMO000111', {
      detail: { id: '77', contractName: 'DEMO000222' },
    });
    assert.equal(blockedRelease2.status, 'contract_mismatch');
    assert.equal(calledUpdateContract, false, 'Port release must block explicit wrong detail.contractName');

    const blockedAssign = await runPortAction('assign_port', 'DEMO000111', {
      portID: '1',
      port: 'P01',
      deviceName: 'DEMO-SPL-01',
      location: '1',
      branch: '1',
      recordMode: 'existing',
      detail: { id: '77', contractName: 'DEMO000222' },
    });
    assert.equal(blockedAssign.status, 'contract_mismatch');
    assert.equal(calledUpdateContract, false);

    assert.equal(
      validatePortWriteContext('DEMO000111', 'release_port', {
        detail: { id: '77', contractName: 'DEMO000222' },
      }).status,
      'contract_mismatch'
    );

    // Timeout on Port write -> unknown + mutationAttempted
    globalThis.GM_xmlhttpRequest = (opts) => {
      if (opts.url.startsWith(PORT_ENDPOINTS.updateContract)) {
        opts.ontimeout && opts.ontimeout({});
        return;
      }
      opts.onload({ status: 200, responseText: '[]', finalUrl: opts.url, responseHeaders: '' });
    };
    const portTimeoutRes = await runPortAction('release_port', 'DEMO000111', {
      detail: { id: '9101', contractName: 'DEMO000111', typeContract: '3' },
    });
    assert.equal(portTimeoutRes.status, 'unknown');
    assert.equal(portTimeoutRes.outcome, 'unknown');
    assert.equal(portTimeoutRes.mutationAttempted, true);
    assert.equal(portTimeoutRes.verification, 'timeout_recheck_required');
  } finally {
    if (hadGm27) {
      globalThis.GM_xmlhttpRequest = prevGm27;
    } else {
      delete globalThis.GM_xmlhttpRequest;
    }
  }

  // 27b. RI-01: Radius, Inside, Deployment, Maintenance context & ID guards
  const radMismatch = parseRadiusLookupResponse(
    JSON.stringify({
      error_code: 0,
      status: 'Success',
      data: [{ objID: 900111, contract: 'DEMO000222', statusNAT: '1', statusIPv6: 1 }],
    }),
    200,
    'DEMO000111'
  );
  assert.equal(radMismatch.ok, false);
  assert.equal(radMismatch.contractMismatch, true);

  const radMultiObjId = parseRadiusLookupResponse(
    JSON.stringify({
      error_code: 0,
      status: 'Success',
      data: [
        { objID: 900111, contract: 'DEMO000111' },
        { objID: 900222, contract: 'DEMO000111' },
      ],
    }),
    200,
    'DEMO000111'
  );
  assert.equal(radMultiObjId.ok, false);
  assert.equal(radMultiObjId.ambiguous, true);
  assert.equal(
    validateRadiusWriteContext('DEMO000111', { objID: 900111, contract: 'DEMO000222' }).status,
    'contract_mismatch'
  );

  assert.equal(
    pickExactInsideDetailRow(
      { data: [{ ID: 55, Contract: 'DEMO000222' }] },
      'DEMO000111'
    ).status,
    'contract_mismatch'
  );
  assert.equal(
    pickExactInsideDetailRow(
      {
        data: [
          { ID: 55, Contract: 'DEMO000111' },
          { ID: 56, Contract: 'DEMO000111' },
        ],
      },
      'DEMO000111'
    ).status,
    'ambiguous_multiple_records'
  );

  // Deployment & Maintenance live write missing-ID and mismatch guards
  const prevGm27b = globalThis.GM_xmlhttpRequest;
  const hadGm27b = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
  try {
    let foxOrMaintPosted = false;
    globalThis.GM_xmlhttpRequest = (opts) => {
      foxOrMaintPosted = true;
      opts.onload({ status: 200, responseText: '{}', finalUrl: opts.url, responseHeaders: '' });
    };
    const depMissingId = await clearDeploymentTicketMac({ objId: 0, supId: 100 });
    assert.equal(depMissingId.status, 'error');
    assert.equal(depMissingId.reason, 'missing_objid');

    const depContractMismatch = await syncDeploymentOnline({
      objId: 100,
      supId: 200,
      contract: 'DEMO000222',
      expectedContract: 'DEMO000111',
    });
    assert.equal(depContractMismatch.status, 'contract_mismatch');

    const maintMissingId = await addMaintenanceDiscussion({
      objId: 0,
      supId: 200,
      newDescription: 'Test guard',
    });
    assert.equal(maintMissingId.status, 'error');
    assert.equal(maintMissingId.reason, 'missing_objid');

    const maintContractMismatch = await updateMaintenanceTicketInfoAndStatus({
      objId: 100,
      supId: 200,
      contract: 'DEMO000222',
      expectedContract: 'DEMO000111',
    });
    assert.equal(maintContractMismatch.status, 'contract_mismatch');
    assert.equal(foxOrMaintPosted, false, 'Guarded Deployment/Maint writes must block before HTTP POST');
  } finally {
    if (hadGm27b) {
      globalThis.GM_xmlhttpRequest = prevGm27b;
    } else {
      delete globalThis.GM_xmlhttpRequest;
    }
  }

  // 27c. RI-02 & C03: False-success negation blocking + unknown semantics + benign phrases
  for (const negText of [
    'Không thành công',
    'Chưa thành công',
    'Cập nhật không thành công',
    'Permission denied',
    JSON.stringify({ success: false, message: 'Rejected' }),
  ]) {
    const rPort = parsePortMutationResponse(negText, 'Thu hồi Port', 'DEMO000123');
    assert.equal(rPort.status, 'error', `Port parser must reject: ${negText}`);
    assert.equal(rPort.outcome, 'failed');

    const rInside = parseInsideMutationResponse({
      actionLabel: 'Kill Session',
      contractId: 'DEMO000123',
      httpStatus: 200,
      responseText: negText,
    });
    assert.equal(rInside.status, 'error', `Inside parser must reject: ${negText}`);
    assert.equal(rInside.outcome, 'failed');
  }

  // Ambiguous / empty mutation responses -> status: 'unknown', outcome: 'unknown', mutationAttempted: true
  assert.equal(parsePortMutationResponse('', 'Thu hồi Port', 'DEMO000123').status, 'unknown');
  assert.equal(parsePortMutationResponse('OK', 'Thu hồi Port', 'DEMO000123').status, 'unknown');
  assert.equal(
    parsePortMutationResponse(JSON.stringify({ note: 'received' }), 'Thu hồi Port', 'DEMO000123').outcome,
    'unknown'
  );
  assert.equal(parseRadiusChangeResponse('', 200).unknown, true);
  assert.equal(parseRadiusChangeResponse('OK', 200).unknown, true);
  assert.equal(parseRadiusChangeResponse('Không thành công', 200).ok, false);
  assert.equal(
    parseInsideMutationResponse({
      actionLabel: 'Kill Session',
      contractId: 'DEMO000123',
      httpStatus: 200,
      responseText: '',
    }).status,
    'unknown'
  );
  assert.equal(
    parseReplaceMacBoxResponse({
      contractId: 'DEMO000123',
      httpStatus: 200,
      responseText: JSON.stringify({ note: 'ambiguous' }),
    }).status,
    'unknown'
  );
  assert.equal(
    parseClearSerialResponse({
      oltId: '101',
      portsCsv: '1',
      httpStatus: 200,
      responseText: '',
    }).status,
    'unknown'
  );
  assert.equal(parseByPassInsertResponse('"Lưu không thành công"', 'DEMO000123').status, 'error');

  // Benign confirmed phrases remain succeeded/ok
  const benignPortArr = parsePortMutationResponse(
    JSON.stringify(['1', 'Cập nhật thành công (không có lỗi)']),
    'Đổi Port',
    'DEMO000123'
  );
  assert.equal(benignPortArr.status, 'ok');
  assert.equal(benignPortArr.outcome, 'succeeded');

  // 27d. RI-04: Canary PII / grant redaction in payloads, headers, inline scripts, buildScanReport
  const freeTextPii =
    'Lien he demo.person@example.invalid hoac 0900000000 CCCD 079099000123 Bearer abc.def.ghi JWT eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJkZW1vIn0.signatureVal';
  const redactedObj = redactPayload({ description: freeTextPii, custom_grant: 'SECRET_CUSTOM_GRANT' }, 'DEMO000123');
  assert.equal(redactedObj.custom_grant, '[REDACTED]');
  assert.ok(!redactedObj.description.includes('demo.person@example.invalid'));
  assert.ok(!redactedObj.description.includes('0900000000'));
  assert.ok(!redactedObj.description.includes('abc.def.ghi'));

  const redactedHdr = redactHeaders({
    'x-resource-grant': 'SECRET_HDR_GRANT',
    Authorization: 'Bearer SECRET_HDR_AUTH',
    'X-Safe-Info': 'mailto demo.person@example.invalid',
  });
  assert.equal(redactedHdr['x-resource-grant'], undefined);
  assert.equal(redactedHdr.Authorization, undefined);
  assert.ok(!redactedHdr['X-Safe-Info'].includes('demo.person@example.invalid'));

  const sanitizedScripts = extractInlineScriptsSanitized(
    '<script>const headers={"x-resource-grant":"FAKE_GRANT_DO_NOT_USE","Authorization":"Bearer CANARY_JWT"};</script>'
  );
  assert.ok(!JSON.stringify(sanitizedScripts).includes('FAKE_GRANT_DO_NOT_USE'));
  assert.ok(!JSON.stringify(sanitizedScripts).includes('CANARY_JWT'));

  const scanJsonStr = buildScanReport({
    portalId: 'inside',
    contractId: 'DEMO000123',
    domSnapshot: { note: 'Khach demo@example.invalid SĐT 0900000123' },
    deepScan: { nested: { 'x-resource-grant': 'CANARY_GRANT_VALUE' } },
  });
  assert.ok(!scanJsonStr.includes('demo@example.invalid'));
  assert.ok(!scanJsonStr.includes('0900000123'));
  assert.ok(!scanJsonStr.includes('CANARY_GRANT_VALUE'));

  // 27e. RI-06: Stale Port POP cascade + modal close/reopen confirmGeneration guard in VM
  const appSource = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/app.js'), 'utf8');
  const popStart = appSource.indexOf('  async function loadPortPopsForModal(');
  const popEnd = appSource.indexOf('  async function loadPortBranchesForModal(', popStart);
  assert.ok(popStart >= 0 && popEnd > popStart, 'loadPortPopsForModal must remain directly before loadPortBranchesForModal');
  const popPending = new Map();
  const vmState = { confirmAction: { id: 'assign_port' }, confirmGeneration: 1 };
  const vmCtx = vm.createContext({
    state: vmState,
    renderConfirm: () => {},
    loadPortConboxesForModal: () => {},
    fetchPortPops: (location, branch) =>
      new Promise((resolve) => popPending.set(`${location}:${branch}:${popPending.size}`, resolve)),
  });
  vm.runInContext(
    `${appSource.slice(popStart, popEnd)}\nglobalThis.invokePop = loadPortPopsForModal;`,
    vmCtx
  );
  const reqA = vmCtx.invokePop('LOC-A', 'BRANCH-A');
  const reqB = vmCtx.invokePop('LOC-B', 'BRANCH-B');
  popPending.get('LOC-B:BRANCH-B:1')({ status: 'ok', pops: [{ value: 'POP-B1' }] });
  await reqB;
  popPending.get('LOC-A:BRANCH-A:0')({ status: 'ok', pops: [{ value: 'POP-A1' }] });
  await reqA;
  assert.equal(vmState.portBranchId, 'BRANCH-B');
  assert.equal(vmState.portPops[0]?.value, 'POP-B1');

  // Reopen modal increments confirmGeneration -> invalidates previous in-flight response even for same branch
  const reqC = vmCtx.invokePop('LOC-C', 'BRANCH-C');
  vmState.confirmGeneration = 2;
  vmState.portPops = [];
  popPending.get('LOC-C:BRANCH-C:2')({ status: 'ok', pops: [{ value: 'POP-C1' }] });
  await reqC;
  assert.equal(vmState.portPops.length, 0, 'Closed/reopened modal must ignore previous generation POP response');

  assert.ok(appSource.includes("res.status === 'unknown'"), 'app.js must handle unknown result tone cleanly');
  assert.ok(appSource.includes("res.status === 'contract_mismatch'"), 'app.js must handle contract_mismatch title cleanly');
  assert.ok(appSource.includes('!releaseContractOk') && appSource.includes('!assignContractOk') && appSource.includes('!radiusContractOk'), 'app.js must disable writes on contract mismatch');

  // 27f. RI-03 & RI-07: Native per-hop redirect policy + Android workflow checks
  const ktPolicy = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/remoteinside/app/PortalRedirectPolicy.kt'), 'utf8');
  const ktMain = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/main/java/com/remoteinside/app/MainActivity.kt'), 'utf8');
  const ktTest = fs.readFileSync(path.join(ROOT_DIR, 'android/app/src/test/java/com/remoteinside/app/PortalRedirectPolicyTest.kt'), 'utf8');
  const gradleKts = fs.readFileSync(path.join(ROOT_DIR, 'android/app/build.gradle.kts'), 'utf8');
  assert.ok(ktPolicy.includes('REDIRECT_HOST_BLOCKED') && ktPolicy.includes('CROSS_ORIGIN_REDIRECT_BODY_BLOCKED'));
  assert.ok(ktMain.includes('PortalRedirectPolicy.evaluateRedirect') && ktMain.includes('PortalRedirectPolicy.isAllowedRedirectHost'));
  assert.ok(ktTest.includes('HttpServer') && gradleKts.includes('junit:4.13.2'));

  const swiftPolicy = fs.readFileSync(path.join(ROOT_DIR, 'ios/RemoteInside/Sources/PortalPolicy.swift'), 'utf8');
  const swiftHttp = fs.readFileSync(path.join(ROOT_DIR, 'ios/RemoteInside/Sources/PortalHttpClient.swift'), 'utf8');
  const swiftTest = fs.readFileSync(path.join(ROOT_DIR, 'ios/RemoteInsideTests/PortalHttpClientRedirectTests.swift'), 'utf8');
  const iosYml = fs.readFileSync(path.join(ROOT_DIR, 'ios/project.yml'), 'utf8');
  assert.ok(swiftPolicy.includes('REDIRECT_HOST_BLOCKED') && swiftPolicy.includes('CROSS_ORIGIN_REDIRECT_BODY_BLOCKED'));
  assert.ok(swiftHttp.includes('PortalPolicy.evaluateRedirect') && swiftHttp.includes('PortalPolicy.isAllowedRedirectHost'));
  assert.ok(swiftTest.includes('MockRedirectURLProtocol'));
  assert.ok(iosYml.includes(`MARKETING_VERSION: "${expectedVersion}"`) && iosYml.includes('RemoteInsideTests'));

  const androidYml = fs.readFileSync(path.join(ROOT_DIR, '.github/workflows/android-apk.yml'), 'utf8');
  assert.ok(androidYml.includes('testDebugUnitTest'));
  assert.ok(androidYml.includes('CN=Android Debug'));
  assert.ok(androidYml.includes('EXPECTED_CERT_SHA256'));
  assert.ok(androidYml.includes('-debug.apk'));
  assert.ok(androidYml.includes("if: steps.signing.outputs.signed == 'true'"));

  // 27g. C01, C02/RI-05 & C03 Handoff specs + synthetic fixtures verification
  const c01Cases = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'docs/handoff/fixtures/c01/v1/cases.json'), 'utf8'));
  const camCases = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'docs/handoff/fixtures/camera/v1/cases.json'), 'utf8'));
  assert.equal(c01Cases.syntheticOnly, true);
  assert.ok(Array.isArray(c01Cases.cases) && c01Cases.cases.length >= 6);
  assert.equal(camCases.syntheticOnly, true);
  assert.equal(camCases.cases.length, 6);
  assert.equal(camCases.unverifiedBackendRules.length, 3);
  for (const fxCase of camCases.cases) {
    const val = validateMaintenanceMaterials({
      objId: fxCase.input.objId,
      supId: fxCase.input.supId,
      locationId: fxCase.input.locationId || 0,
      logonUser: fxCase.input.logonUser || '',
      lstUse: fxCase.input.lstUse,
      lstReturn: fxCase.input.lstReturn,
    });
    assert.equal(val.valid, fxCase.expected.valid, `Camera fixture ${fxCase.id} valid mismatch`);
    if (fxCase.expected.cloudStatusCode) {
      const cloud = evaluateMaintenanceCameraCloud(fxCase.input.lstUse, fxCase.input.lstReturn);
      assert.equal(cloud.statusCode, fxCase.expected.cloudStatusCode, `Camera fixture ${fxCase.id} statusCode mismatch`);
    }
  }
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'docs/handoff/c01-contract-matching-v1.md')));
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'docs/handoff/camera-contract-v1.md')));
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'docs/handoff/c03-outcome-mapping-v1.md')));
  console.log('   OK: QA Audit Regression Tests (RI-01..RI-07 & C01..C03) passed.');

  console.log('28. Testing Partner Portal — Vật tư tạm ứng KTV (read-only API, MAC classification & bundles)...');
  // 28a. Portal action registration & scope preference storage
  assert.ok(
    PORTALS.recall.actions.some((a) => a.id === 'partner_equipment_debt'),
    'PORTALS.recall must expose partner_equipment_debt action'
  );
  assert.ok(PORTALS.recall.actions.some((a) => a.id === 'manage_recall'));
  assert.ok(PORTALS.recall.actions.some((a) => a.id === 'equipment_debt'));
  assert.ok(PORTALS.recall.actions.some((a) => a.id === 'lookup_recall'));

  const memPrefMap = new Map();
  const memPrefStorage = {
    get: (k) => memPrefMap.get(k),
    set: (k, v) => memPrefMap.set(k, v),
  };
  assert.equal(getPartnerEquipScopePref(memPrefStorage), null);
  assert.equal(setPartnerEquipScopePref({ locationId: 80, partnerId: 501, blockId: 902 }, memPrefStorage), true);
  assert.deepEqual(getPartnerEquipScopePref(memPrefStorage), { locationId: 80, partnerId: 501, blockId: 902 });
  assert.equal(setPartnerEquipScopePref({ locationId: -1, partnerId: 501 }, memPrefStorage), false);
  assert.equal(setPartnerEquipScopePref(null, memPrefStorage), true);
  assert.equal(getPartnerEquipScopePref(memPrefStorage), null);

  // 28b. Scope, Partner OwnerType=1 filtering, Block join & Default resolution
  const rawScopeUser = {
    Info: { UserName: 'ktv.mau02', LocationId: 81, StaffId: '009002' },
    Permissions: {
      Locations: [
        { LocationId: 80, LocationNameVn: 'KV Mẫu 01', Code: 'K1' },
        { LocationId: 81, LocationNameVn: 'KV Mẫu 02', Code: 'K2' },
      ],
    },
  };
  const rawPartnersBlocks = {
    Partners: [
      { LocationId: 80, Partner: 999, OwnerType: 0, InfdivName: 'Non-Owner Ignored' },
      { LocationId: 80, Partner: 501, OwnerType: 1, InfdivName: 'Đối tác Alpha' },
      { LocationId: 81, Partner: 502, OwnerType: 1, InfdivName: 'Đối tác Beta' },
    ],
    Blocks: [
      { Id: 901, PartnerId: 501, LocationId: 80, SubName: 'Khối 1' },
      { Id: 902, PartnerId: 501, LocationId: 80, SubName: 'Khối 2' },
      { Id: 903, PartnerId: 502, LocationId: 81, SubName: 'Khối 3' },
    ],
    Employees: [
      { InsideAccount: 'ktv.mau02', EmpCode: '009002', FullName: 'KTV Mẫu Hai' },
    ],
  };
  const normScope = normalizePartnerEquipScope(rawScopeUser, rawPartnersBlocks);
  assert.equal(normScope.partners.length, 2, 'Only OwnerType == 1 partners must remain');
  assert.ok(!normScope.partners.some((p) => p.partnerId === 999));

  const defScope = resolvePartnerEquipDefaultScope(normScope, null);
  assert.equal(defScope.locationId, 81, 'Default scope prefers UserInfo.LocationId when valid');
  assert.equal(defScope.partnerId, 502);
  assert.deepEqual(defScope.blockIds, [903]);

  const overrideScope = resolvePartnerEquipDefaultScope(normScope, { locationId: 80, partnerId: 501, blockId: 0 });
  assert.equal(overrideScope.locationId, 80);
  assert.equal(overrideScope.partnerId, 501);
  assert.deepEqual(overrideScope.blockIds, [901, 902], 'blockId=0 expands to all blocks of selected partner');

  // 28c. Roster normalization, dedupe & NextGen staff matching
  const normRoster = normalizePartnerEquipRoster(
    {
      Resources: [
        { Id: 1, InsideAccount: 'ktv.mau03', EmpCode: '009003', Status: 'OFF', BlockId: 902, BlockName: 'Khối 2' },
        { Id: 2, InsideAccount: 'ktv.mau01', EmpCode: '009001', Status: 'ON', BlockId: 901, BlockName: 'Khối 1' },
        { Id: 3, InsideAccount: 'KTV.MAU02', EmpCode: '', Status: 'OFF', BlockId: 901, BlockName: 'Khối 1' },
        { Id: 4, InsideAccount: 'ktv.mau02', EmpCode: '', Status: 'ON', BlockId: 901, BlockName: 'Khối 1' },
      ],
    },
    normScope.fallbackEmployees
  );
  assert.equal(normRoster.length, 3, 'Duplicate InsideAccount case variants must dedupe cleanly');
  assert.equal(normRoster[0].insideAccount, 'ktv.mau01');
  assert.equal(normRoster[1].status, 'ON');
  assert.equal(normRoster[1].empCode, '009002', 'EmpCode missing on Resource should enrich from fallbackEmployees');
  assert.equal(normRoster[2].status, 'OFF');
  assert.equal(matchPartnerEquipStaff(normRoster, 'KTV.MAU01')?.insideAccount, 'ktv.mau01');
  assert.equal(matchPartnerEquipStaff(normRoster, 'Nguyễn Văn A (ktv.mau02)')?.insideAccount, 'ktv.mau02');
  assert.equal(matchPartnerEquipStaff(normRoster, '009003')?.insideAccount, 'ktv.mau03');

  // 28d. Condition/Usage classifiers, Equipment+MAC join, Orphan MACs & Non-MAC items
  assert.equal(classifyPartnerEquipCondition('Hàng mới'), 'new');
  assert.equal(classifyPartnerEquipCondition('Hàng tái sử dụng'), 'reused');
  assert.equal(classifyPartnerEquipCondition('Chưa phân loại'), 'other');
  assert.deepEqual(classifyPartnerEquipUsage(0, 'Khả dụng').useKey, 'available');
  assert.equal(classifyPartnerEquipUsage(1, 'Đã sử dụng - Chờ hoàn ứng').isUsedOrPending, true);
  assert.equal(classifyPartnerEquipUsage(1, '').useLabel, 'Đã sử dụng / Chờ hoàn ứng');

  const normDebt = normalizePartnerEmployeeEquipmentDebt(
    {
      Equipments: [
        { EquipmentId: 10, EquipmentName: 'Cáp 1core (Mẫu)', UnitName: 'Mét', Quantity: 120, Type: 2, IsMac: 0 },
        { EquipmentId: 20, EquipmentName: 'Router AX3000H (Mẫu)', UnitName: 'Chiếc', Quantity: 3, Type: 1, IsMac: 1 },
      ],
      EquipmentMacs: [
        { EquipmentId: 20, Mac: '00AA11BB0001', EquipmentStatusDesc: 'Hàng mới', EquipmentStatusUse: 0, EquipmentStatusUseDesc: 'Khả dụng', Contract: null },
        { EquipmentId: 20, Mac: '00AA11BB0002', EquipmentStatusDesc: 'Hàng tái sử dụng', EquipmentStatusUse: 0, EquipmentStatusUseDesc: 'Khả dụng', Contract: null },
        { EquipmentId: 20, Mac: '00AA11BB0003', EquipmentStatusDesc: 'Hàng tái sử dụng', EquipmentStatusUse: 1, EquipmentStatusUseDesc: 'Chờ hoàn ứng', Contract: 'SGN123456' },
        { EquipmentId: 99, Mac: '00AA11BB9999', EquipmentStatusDesc: 'Hàng mới', EquipmentStatusUse: 0, EquipmentStatusUseDesc: 'Khả dụng', Contract: null },
      ],
    },
    { empAccount: 'ktv.mau01', empCode: '009001', blockName: 'Khối 1' }
  );
  assert.equal(normDebt.items[0].equipmentId, 20, 'IsMac items must sort before non-MAC items');
  assert.equal(normDebt.items.some((i) => i.equipmentId === 99 && i.isMac), true, 'Orphan MAC bucket must be preserved');
  assert.equal(normDebt.items[2].isMac, false);
  assert.equal(normDebt.summary.totalMacs, 4);
  assert.equal(normDebt.summary.newCount, 2);
  assert.equal(normDebt.summary.reusedCount, 2);
  assert.equal(normDebt.summary.availableCount, 3);
  assert.equal(normDebt.summary.usedOrPendingCount, 1);
  assert.equal(normDebt.summary.contractBoundCount, 1);
  assert.equal(normDebt.items[0].macs[0].mac, '00AA11BB0003', 'Used/pending MAC should sort first inside equipment');

  // 28e. Filtering & Clipboard Formatting
  const fUsed = filterPartnerEmployeeEquipmentDebt(normDebt, { conditionFilter: 'used_pending' });
  assert.equal(fUsed.matchedEquipments, 1);
  assert.equal(fUsed.matchedMacs, 1);
  assert.equal(fUsed.items[0].filteredMacs[0].contract, 'SGN123456');

  const fContract = filterPartnerEmployeeEquipmentDebt(normDebt, { conditionFilter: 'all', search: 'SGN123456' });
  assert.equal(fContract.matchedEquipments, 1);
  assert.equal(fContract.items[0].autoExpand, true);

  const clipText = formatPartnerEmployeeDebtClipboardText(normDebt, fUsed, { filterLabel: 'Chờ hoàn ứng (1)' });
  assert.ok(clipText.includes('ktv.mau01') && clipText.includes('00AA11BB0003') && clipText.includes('SGN123456'));

  // 28f. Demo loaders & Live HTTP mock (read-only POSTs, IAM warmup retry, HTTP 502 & Succeeded:false handling)
  const demoDebtRes = await fetchPartnerEmployeeEquipmentDebt({ empAccount: 'ktv.mau01', forceDemo: true });
  assert.equal(demoDebtRes.status, 'ok');
  assert.equal(demoDebtRes.mode, 'demo');
  assert.equal(demoDebtRes.data.summary.newCount, 4);
  assert.equal(demoDebtRes.data.summary.reusedCount, 2);
  assert.equal(demoDebtRes.data.summary.usedOrPendingCount, 2);

  const prevGm28 = globalThis.GM_xmlhttpRequest;
  const hadGm28 = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
  try {
    let warmCount28 = 0;
    let debtCalls28 = 0;
    const seenPayloads28 = [];
    globalThis.GM_xmlhttpRequest = (opts) => {
      if (opts.url === PARTNER_EQUIP_ENDPOINTS.monitor && opts.method === 'GET') {
        warmCount28 += 1;
        opts.onload({ status: 200, responseText: '<html>monitor ok</html>', finalUrl: opts.url, responseHeaders: '' });
        return;
      }
      if (opts.url === PARTNER_EQUIP_ENDPOINTS.getUserInfo) {
        opts.onload({
          status: 200,
          responseText: JSON.stringify({ Succeeded: true, Data: rawScopeUser }),
          finalUrl: opts.url,
          responseHeaders: '',
        });
        return;
      }
      if (opts.url === PARTNER_EQUIP_ENDPOINTS.getPartnersBlocksByLocation) {
        opts.onload({
          status: 200,
          responseText: JSON.stringify({ Succeeded: true, Data: rawPartnersBlocks }),
          finalUrl: opts.url,
          responseHeaders: '',
        });
        return;
      }
      if (opts.url === PARTNER_EQUIP_ENDPOINTS.getEmployeeBacklogs) {
        seenPayloads28.push({ url: opts.url, body: JSON.parse(opts.data || '{}') });
        opts.onload({
          status: 200,
          responseText: JSON.stringify({
            Succeeded: true,
            Data: {
              Resources: [
                { Id: 1, InsideAccount: 'ktv.mau01', EmpCode: '009001', Status: 'ON', BlockId: 901, BlockName: 'Khối 1' },
              ],
            },
          }),
          finalUrl: opts.url,
          responseHeaders: '',
        });
        return;
      }
      if (opts.url === PARTNER_EQUIP_ENDPOINTS.getEmployeeEquipmentDebt) {
        debtCalls28 += 1;
        seenPayloads28.push({ url: opts.url, body: JSON.parse(opts.data || '{}') });
        if (debtCalls28 === 1) {
          opts.onload({
            status: 302,
            responseText: '<html>Sign in</html>',
            finalUrl: 'https://iam.fpt.net/auth',
            responseHeaders: '',
          });
          return;
        }
        opts.onload({
          status: 200,
          responseText: JSON.stringify({
            Succeeded: true,
            Data: buildDemoPartnerEmployeeEquipmentDebt('ktv.mau01'),
          }),
          finalUrl: opts.url,
          responseHeaders: '',
        });
        return;
      }
      opts.onload({ status: 404, responseText: 'not found', finalUrl: opts.url, responseHeaders: '' });
    };

    const liveScopeRes = await fetchPartnerEquipScope();
    assert.equal(liveScopeRes.status, 'ok');
    assert.equal(liveScopeRes.mode, 'live');
    assert.equal(liveScopeRes.scope.partners.length, 2);

    const liveRosterRes = await fetchPartnerEquipRoster({
      locationId: 80,
      partnerId: 501,
      blockIds: [901, 902],
    });
    assert.equal(liveRosterRes.status, 'ok');
    assert.equal(liveRosterRes.roster[0].empCode, '009001');
    assert.deepEqual(seenPayloads28[0].body, { LocationId: 80, PartnerId: 501, BlockIds: [901, 902] });

    const liveDebtRes = await fetchPartnerEmployeeEquipmentDebt({
      empAccount: 'ktv.mau01',
      empCode: '009001',
      blockName: 'Khối 1',
    });
    assert.equal(liveDebtRes.status, 'ok');
    assert.equal(warmCount28, 1, 'IAM redirect must trigger single warmup GET to Partner monitor');
    assert.equal(debtCalls28, 2);
    assert.deepEqual(seenPayloads28[1].body, { EmpAccount: 'ktv.mau01', EmpCode: '009001' });

    // HTTP 502 Bad Gateway & Succeeded:false negative envelope checks
    globalThis.GM_xmlhttpRequest = (opts) => {
      if (opts.url === PARTNER_EQUIP_ENDPOINTS.getEmployeeEquipmentDebt) {
        opts.onload({ status: 502, responseText: 'Bad Gateway', finalUrl: opts.url, responseHeaders: '' });
        return;
      }
      opts.onload({
        status: 200,
        responseText: JSON.stringify({ Succeeded: false, Message: 'Không đủ quyền xem khối khác', Data: null }),
        finalUrl: opts.url,
        responseHeaders: '',
      });
    };
    const err502Res = await fetchPartnerEmployeeEquipmentDebt({ empAccount: 'ktv.mau01', empCode: '009001' });
    assert.equal(err502Res.status, 'error');
    assert.ok(err502Res.message.includes('502'));

    const errNegRes = await fetchPartnerEquipRoster({ locationId: 80, partnerId: 501, blockIds: [901] });
    assert.equal(errNegRes.status, 'error');
    assert.ok(errNegRes.message.includes('Không đủ quyền'));
  } finally {
    if (hadGm28) {
      globalThis.GM_xmlhttpRequest = prevGm28;
    } else {
      delete globalThis.GM_xmlhttpRequest;
    }
  }

  // 28g. Built bundles include Partner Equipment Debt tokens with 0 PII matches
  for (const token of [
    'partner_equipment_debt',
    'Vật tư tạm ứng (Mới/TSD/HƯ)',
    'Vật tư tạm ứng KTV (Partner)',
    'getEmployeeEquipmentDebt',
    'getEmployeeBacklogs',
    'getPartnersBlocksByLocation',
    'ri-peq-kpi-grid',
  ]) {
    assert.ok(userscriptContent.includes(token), `Userscript must include ${token}`);
    assert.ok(androidAssetContent.includes(token), `Android bundle must include ${token}`);
    assert.ok(iosAssetContent.includes(token), `iOS bundle must include ${token}`);
  }
  assert.equal(
    forbiddenDemoDataRe.test(userscriptContent) ||
      forbiddenDemoDataRe.test(androidAssetContent) ||
      forbiddenDemoDataRe.test(iosAssetContent),
    false,
    'Built Partner Equipment Debt bundles must pass forbiddenDemoDataRe with 0 matches'
  );
  console.log('   OK: Partner Portal — Vật tư tạm ứng KTV tests passed.');

  console.log('29. Testing Synced FOX-ERP BT & TK Scanned Schemas (export-catalog, InfoBases, statuses)...');
  // 29a. BT statuses & contract statuses
  assert.equal(MAINT_STATUS.ChoXacMinh, 96);
  assert.equal(MAINT_CONTRACT_STATUS_LABELS[2], 'Ngưng vì lý do thanh toán');
  assert.equal(MAINT_CONTRACT_STATUS_LABELS[99], 'Chờ thanh lý');
  assert.equal(normalizeMaintenanceContract({ status: 6 }).statusName, 'Đã chấm dứt hợp đồng');

  const syncedBtCombo = [
    {
      ParentName: MAINT_CATALOG_KEYS.REQUEST_FROM,
      Datas: [{ Code: '55', Value: 55, Tittle: 'Tổng đài CSKH (Mẫu)', Position: 1, Enabled: true }],
    },
  ];
  const syncedBtList = normalizeMaintenanceTicketList(
    {
      splist: [
        { id: 101, objid: 10, createdate: '2026-12-18T01:00:00Z', finalstatus: 5, requestfrom: 55, flag: 1 },
        { id: 102, objid: 10, createdate: '2026-12-18T02:00:00Z', finalstatus: 96, requestfrom: 55, flag: 0 },
        { id: 103, objid: 10, createdate: '2026-12-18T03:00:00Z', finalstatus: 3, requestfrom: 55, flag: 0 },
        { id: 104, objid: 10, createdate: '2026-12-18T04:00:00Z', finalstatus: 97, requestfrom: 55, flag: 0 },
      ],
      splistdetail: [],
      maintenance_appointment: [],
      maintenance_assignment: [],
    },
    'SGN900111',
    syncedBtCombo,
    null
  );
  const bySup = Object.fromEntries(syncedBtList.map((t) => [t.supId, t]));
  assert.equal(bySup[101].statusBucket, 'backlog', 'BT status 5 belongs to Backlogs per live get-ticket-status');
  assert.equal(bySup[101].clSourceName, 'Tổng đài CSKH (Mẫu)');
  assert.equal(bySup[102].statusBucket, 'other');
  assert.equal(bySup[102].statusName, 'Chờ xác minh');
  assert.equal(bySup[103].statusBucket, 'complete');
  assert.equal(bySup[104].statusBucket, 'close');

  // 29b. export-catalog lookup + LevelId 5001..5005 sorting + InfoBases ancestor chain matching
  const exportRows = [
    { CategoryCode: 'ErrorElement_BK', Code: 'E1', Desc: 'Nhãn dự phòng cũ', Enabled: false },
    { CategoryCode: 'ErrorElement', Code: 'E1', Desc: 'Cáp thuê bao FTTH', Enabled: true },
    { CategoryCode: 'ErrorReason', Code: 'R1', Desc: 'Đứt cáp ngoài trời', Enabled: true },
    { CategoryCode: 'ProcessingDirection5002', Code: 'P2', Desc: 'Hướng mức 5002', Enabled: true },
    { CategoryCode: 'ProcessingDirection5001', Code: 'P1', Desc: 'Hướng mức 5001', Enabled: true },
  ];
  const enrichedCat = enrichMaintenanceErrorCatalog(
    {
      ErrorElement: { Infos: [{ Code: 'E1', Desc: '', InfoBases: [{ LevelId: 1, Code: '1' }, { LevelId: 2, Code: '1001' }] }] },
      ErrorReason: { Infos: [{ Code: 'R1', Desc: '', InfoBases: [{ LevelId: 1, Code: '1' }, { LevelId: 2, Code: '1001' }, { LevelId: 3, Code: 'E1' }] }] },
      ProcessingDiretions: {
        Infos: [
          { Code: 'P2', Desc: '', LevelId: 5002, InfoBases: [{ LevelId: 4, Code: 'R1' }] },
          { Code: 'P1', Desc: '', LevelId: 5001, InfoBases: [{ LevelId: 4, Code: 'R1' }] },
        ],
      },
    },
    exportRows
  );
  assert.equal(enrichedCat.ErrorElement.Infos[0].Desc, 'Cáp thuê bao FTTH');
  assert.equal(enrichedCat.ErrorReason.Infos[0].Desc, 'Đứt cáp ngoài trời');
  assert.equal(enrichedCat.ProcessingDiretions.Infos[0].LevelId, 5001, 'ProcessingDiretions must sort LevelId ascending');
  assert.equal(enrichedCat.ProcessingDiretions.Infos[0].Desc, 'Hướng mức 5001');
  assert.equal(enrichedCat.ProcessingDiretions.Infos[1].LevelId, 5002);
  assert.equal(enrichedCat.ProcessingDiretions.Infos[1].Desc, 'Hướng mức 5002');

  const multiParentBases = [
    { LevelId: 1, Code: '1' },
    { LevelId: 2, Code: '1001' },
    { LevelId: 3, Code: 'E1' },
  ];
  assert.equal(maintMatchesErrorTreeAncestors(multiParentBases, 3, ['1', '1001', 'E1']), true);
  assert.equal(maintMatchesErrorTreeAncestors(multiParentBases, 3, ['1', '1002', 'E1']), false, 'Mismatched ancestor InitStatus must be excluded');
  assert.equal(maintMatchesErrorTreeAncestors([{ LevelId: 3, Code: 'E1' }], 3, ['1', '1001', 'E1']), true, 'Legacy direct-parent-only InfoBases remain compatible');

  // 29c. Live fetchMaintenanceErrorCatalog 1x read retry + export-catalog hydration
  const prevGm29 = globalThis.GM_xmlhttpRequest;
  const hadGm29 = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
  try {
    let errCatCalls29 = 0;
    globalThis.GM_xmlhttpRequest = (opts) => {
      if (opts.url === MAINT_ENDPOINTS.getInfoErrorComplete) {
        errCatCalls29 += 1;
        if (errCatCalls29 === 1) {
          opts.onload({ status: 500, responseText: 'Transient error', finalUrl: opts.url, responseHeaders: '' });
          return;
        }
        opts.onload({
          status: 200,
          responseText: JSON.stringify({
            Succeeded: true,
            Data: {
              ErrorElement: { Infos: [{ Code: 'E1', Desc: '' }] },
              ErrorReason: { Infos: [{ Code: 'R1', Desc: '' }] },
              ProcessingDiretions: { Infos: [{ Code: 'P1', Desc: '', LevelId: 5001 }] },
            },
          }),
          finalUrl: opts.url,
          responseHeaders: '',
        });
        return;
      }
      if (opts.url === MAINT_ENDPOINTS.exportCatalog) {
        opts.onload({
          status: 200,
          responseText: JSON.stringify({ Succeeded: true, Data: exportRows }),
          finalUrl: opts.url,
          responseHeaders: '',
        });
        return;
      }
      opts.onload({ status: 404, responseText: 'not found', finalUrl: opts.url, responseHeaders: '' });
    };
    const catRetryRes = await fetchMaintenanceErrorCatalog({ objId: 10, supId: 20, serviceCodes: ['1'] });
    assert.equal(catRetryRes.status, 'ok');
    assert.equal(errCatCalls29, 2, 'Read-only error catalog fetch must retry once on transient 500');
    assert.equal(catRetryRes.data.ErrorElement.Infos[0].Desc, 'Cáp thuê bao FTTH');
    assert.equal(catRetryRes.data.ProcessingDiretions.Infos[0].Desc, 'Hướng mức 5001');
  } finally {
    if (hadGm29) {
      globalThis.GM_xmlhttpRequest = prevGm29;
    } else {
      delete globalThis.GM_xmlhttpRequest;
    }
  }

  // 29d. TK 14 live statuses, extended catalog keys & get-deployment-records normalizer
  assert.equal(DEPLOYMENT_TICKET_STATUS.ONLINE, 2);
  assert.equal(DEPLOYMENT_TICKET_STATUS.CANCELLED_WRONG_INFO, 3);
  assert.equal(DEPLOYMENT_TICKET_STATUS.CUSTOMER_CANCELLED_CONTRACT, 4);
  assert.equal(DEPLOYMENT_TICKET_STATUS.WAITING_DEPLOYMENT, 6);
  assert.equal(DEPLOYMENT_TICKET_STATUS_LABELS[6], 'Khách hàng chờ triển khai');
  assert.equal(DEPLOYMENT_CATALOG_KEYS.OBJECT_STATUS, 'Deloyment_ObjectStatus');
  assert.equal(DEPLOYMENT_CATALOG_KEYS.STATUS_SURVEY, 'StatusSurvey');

  const tkNormSummary = normalizeTicketSummary({
    Contract: 'SGN900222',
    ObjId: 900222,
    SupportInfInfo: [{ SupId: 777, Status: 6, Flag: 1 }],
  });
  assert.equal(tkNormSummary.ticket.statusDesc, 'Khách hàng chờ triển khai');

  const tkRecs = normalizeDeploymentRecords([
    {
      SupId: 777,
      ObjId: 900222,
      Code: 'BB-01',
      ContractNo: 'SGN900222',
      Confirm: true,
      StatusRender: 2,
      ServiceIds: [1, 96],
    },
  ]);
  assert.equal(tkRecs.length, 1);
  assert.equal(tkRecs[0].code, 'BB-01');
  assert.deepEqual(tkRecs[0].serviceIds, [1, 96]);

  for (const token of [
    'export-catalog',
    'maintMatchesErrorTreeAncestors',
    'Chờ xác minh',
    'Khách hàng chờ triển khai',
    'MAINT_CONTRACT_STATUS_LABELS',
    'normalizeDeploymentRecords',
  ]) {
    assert.ok(userscriptContent.includes(token), `Userscript must include ${token}`);
    assert.ok(androidAssetContent.includes(token), `Android bundle must include ${token}`);
    assert.ok(iosAssetContent.includes(token), `iOS bundle must include ${token}`);
  }
  assert.equal(
    forbiddenDemoDataRe.test(userscriptContent) ||
      forbiddenDemoDataRe.test(androidAssetContent) ||
      forbiddenDemoDataRe.test(iosAssetContent),
    false,
    'Built synced BT/TK bundles must pass forbiddenDemoDataRe with 0 matches'
  );
  console.log('   OK: Synced FOX-ERP BT & TK Scanned Schemas tests passed.');

  await runTicketSafetyTests();
  await runTicketUiSafetyTests();
  console.log('\nALL VERIFICATION CHECKS PASSED!');
}

await runTests();
