/**
 * Luu trang thai cuc bo tren may (chi luu Ma HD gan day va tab dang chon).
 * Tuyet doi khong luu mat khau, cookie hay token dang nhap.
 */

import { normalizeContractId } from '../config/portals.js';

export const STORAGE_KEYS = {
  RECENT_CONTRACTS: 'ri_recent_contracts',
  ACTIVE_PORTAL: 'ri_active_portal',
  LAST_CONTRACT: 'ri_last_contract',
  RECALL_PENDING_CONTRACT: 'ri_recall_pending_contract',
  EQUIPMENT_DEBT_FILTER: 'ri_equip_debt_filter',
  PARTNER_EQUIP_SCOPE: 'ri_partner_equip_scope',
  NEXTGEN_LAUNCH_INTENT: 'ri_nextgen_launch_intent',
  EQUIP_BRIDGE_REQ: 'ri_equip_bridge_req',
  EQUIP_BRIDGE_RES: 'ri_equip_bridge_res',
};

const MAX_RECENT_CONTRACTS = 12;
const FORBIDDEN_KEY_RE = /(pass|pwd|secret|token|cookie|auth|otp|pin)/i;
const memoryFallback = new Map();

function hasGmStorage() {
  return typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
}

function hasLocalStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

export function getState(key, fallback = null, storageAdapter = null) {
  if (FORBIDDEN_KEY_RE.test(String(key))) {
    return fallback;
  }

  try {
    if (storageAdapter && typeof storageAdapter.get === 'function') {
      const val = storageAdapter.get(key);
      return val === undefined || val === null ? fallback : val;
    }

    if (hasGmStorage()) {
      const raw = GM_getValue(key, null);
      if (raw === null || raw === undefined) {
        return fallback;
      }
      return typeof raw === 'string' ? safeJsonParse(raw, raw) : raw;
    }

    if (hasLocalStorage()) {
      const raw = localStorage.getItem(key);
      if (raw === null) {
        return fallback;
      }
      return safeJsonParse(raw, raw);
    }

    return memoryFallback.has(key) ? memoryFallback.get(key) : fallback;
  } catch {
    return fallback;
  }
}

export function setState(key, value, storageAdapter = null) {
  if (FORBIDDEN_KEY_RE.test(String(key))) {
    return false;
  }

  try {
    if (storageAdapter && typeof storageAdapter.set === 'function') {
      storageAdapter.set(key, value);
      return true;
    }

    const serialized = JSON.stringify(value);
    if (hasGmStorage()) {
      GM_setValue(key, serialized);
      return true;
    }

    if (hasLocalStorage()) {
      localStorage.setItem(key, serialized);
      return true;
    }

    memoryFallback.set(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeJsonParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function getRecentContracts(storageAdapter = null) {
  const list = getState(STORAGE_KEYS.RECENT_CONTRACTS, [], storageAdapter);
  if (!Array.isArray(list)) {
    return [];
  }
  return list
    .map((item) => normalizeContractId(String(item || '')))
    .filter(Boolean)
    .slice(0, MAX_RECENT_CONTRACTS);
}

export function addRecentContract(rawId, storageAdapter = null) {
  const cleanId = normalizeContractId(rawId);
  if (!cleanId || cleanId.length < 3) {
    return getRecentContracts(storageAdapter);
  }

  const current = getRecentContracts(storageAdapter);
  const next = [cleanId, ...current.filter((item) => item !== cleanId)].slice(
    0,
    MAX_RECENT_CONTRACTS
  );
  setState(STORAGE_KEYS.RECENT_CONTRACTS, next, storageAdapter);
  setState(STORAGE_KEYS.LAST_CONTRACT, cleanId, storageAdapter);
  return next;
}

export function clearRecentContracts(storageAdapter = null) {
  setState(STORAGE_KEYS.RECENT_CONTRACTS, [], storageAdapter);
  return [];
}

/**
 * Luu tam Ma Hop Dong cho trang Thu hoi vat tu (chuyen trang tu dong tim).
 */
export function setPendingRecallContract(rawId, storageAdapter = null) {
  const cleanId = normalizeContractId(rawId);
  if (!cleanId) {
    return false;
  }
  return setState(
    STORAGE_KEYS.RECALL_PENDING_CONTRACT,
    { contractId: cleanId, ts: Date.now() },
    storageAdapter
  );
}

/**
 * Doc va xoa ngay Ma Hop Dong cho trang Thu hoi vat tu neu con trong thoi han hop le.
 */
export function consumePendingRecallContract(maxAgeMs = 180000, storageAdapter = null) {
  const entry = getState(STORAGE_KEYS.RECALL_PENDING_CONTRACT, null, storageAdapter);
  setState(STORAGE_KEYS.RECALL_PENDING_CONTRACT, null, storageAdapter);
  if (!entry || typeof entry !== 'object') {
    return '';
  }
  const cleanId = normalizeContractId(String(entry.contractId || ''));
  if (!cleanId) {
    return '';
  }
  const ts = Number(entry.ts || 0);
  if (!Number.isFinite(ts) || Date.now() - ts > maxAgeMs) {
    return '';
  }
  return cleanId;
}

export const DEFAULT_EQUIPMENT_DEBT_FILTER = Object.freeze({
  region: '10.Vũng Tàu',
  province: 'Hồ Chí Minh - Bà Rịa - Vũng Tàu',
  partner: 'Phuong Nam VTU',
});

/**
 * Doc bo loc co dinh (Vung / Tinh thanh / Doi tac) cho Bao cao ton no vat tu KTV.
 */
export function getEquipmentDebtFilter(storageAdapter = null) {
  const saved = getState(STORAGE_KEYS.EQUIPMENT_DEBT_FILTER, null, storageAdapter);
  if (!saved || typeof saved !== 'object') {
    return null;
  }
  const region = String(saved.region || '').trim();
  const province = String(saved.province || '').trim();
  const partner = String(saved.partner || '').trim();
  if (!region || !province || !partner) {
    return null;
  }
  return { region, province, partner };
}

/**
 * Tra ve bo loc co dinh tuy chinh hoac bo loc mac dinh duoc cau hinh san.
 */
export function getEffectiveEquipmentDebtFilter(storageAdapter = null) {
  return getEquipmentDebtFilter(storageAdapter) || { ...DEFAULT_EQUIPMENT_DEBT_FILTER };
}

/**
 * Luu hoac xoa bo loc co dinh cho Bao cao ton no vat tu KTV.
 */
export function setEquipmentDebtFilter(filter, storageAdapter = null) {
  if (!filter) {
    return setState(STORAGE_KEYS.EQUIPMENT_DEBT_FILTER, null, storageAdapter);
  }
  const region = String(filter.region || '').trim();
  const province = String(filter.province || '').trim();
  const partner = String(filter.partner || '').trim();
  if (!region || !province || !partner) {
    return false;
  }
  return setState(
    STORAGE_KEYS.EQUIPMENT_DEBT_FILTER,
    { region, province, partner },
    storageAdapter
  );
}

/**
 * Luu y dinh mo ung dung NextGen qua Fox-ERP (khong luu token hay SessionCode).
 */
export function setNextGenLaunchIntent(
  { appCode = '', autoAction = '', contractId = '' } = {},
  storageAdapter = null
) {
  const cleanCode = String(appCode || '').trim().toUpperCase();
  if (!cleanCode) {
    return false;
  }
  return setState(
    STORAGE_KEYS.NEXTGEN_LAUNCH_INTENT,
    {
      appCode: cleanCode,
      autoAction: String(autoAction || '').trim(),
      contractId: normalizeContractId(String(contractId || '')),
      ts: Date.now(),
    },
    storageAdapter
  );
}

/**
 * Đọc tùy chọn Khu vực / Đối tác / Khối gần nhất cho Vật tư tạm ứng KTV (Partner).
 * Chỉ lưu ID số không chứa thông tin cá nhân; blockId = 0 nghĩa là chọn tất cả khối.
 */
export function getPartnerEquipScopePref(storageAdapter = null) {
  const saved = getState(STORAGE_KEYS.PARTNER_EQUIP_SCOPE, null, storageAdapter);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    return null;
  }
  const toNonNegInt = (val) => {
    if (typeof val === 'boolean' || val === null || val === undefined || val === '') return -1;
    const n = Number(val);
    return Number.isSafeInteger(n) && n >= 0 ? n : -1;
  };
  const locationId = toNonNegInt(saved.locationId);
  const partnerId = toNonNegInt(saved.partnerId);
  const blockId = saved.blockId === undefined || saved.blockId === null || saved.blockId === '' ? 0 : toNonNegInt(saved.blockId);
  if (locationId < 0 || partnerId < 0 || blockId < 0) {
    return null;
  }
  return { locationId, partnerId, blockId };
}

/**
 * Lưu hoặc xóa tùy chọn Khu vực / Đối tác / Khối cho Vật tư tạm ứng KTV (Partner).
 */
export function setPartnerEquipScopePref(scope, storageAdapter = null) {
  if (!scope) {
    return setState(STORAGE_KEYS.PARTNER_EQUIP_SCOPE, null, storageAdapter);
  }
  if (typeof scope !== 'object' || Array.isArray(scope)) {
    return false;
  }
  const toNonNegInt = (val) => {
    if (typeof val === 'boolean' || val === null || val === undefined || val === '') return -1;
    const n = Number(val);
    return Number.isSafeInteger(n) && n >= 0 ? n : -1;
  };
  const locationId = toNonNegInt(scope.locationId);
  const partnerId = toNonNegInt(scope.partnerId);
  const blockId =
    scope.blockId === undefined || scope.blockId === null || scope.blockId === ''
      ? 0
      : toNonNegInt(scope.blockId);
  if (locationId < 0 || partnerId < 0 || blockId < 0) {
    return false;
  }
  return setState(
    STORAGE_KEYS.PARTNER_EQUIP_SCOPE,
    { locationId, partnerId, blockId },
    storageAdapter
  );
}

/**
 * Doc y dinh mo NextGen neu con trong thoi han hop le (khong xoa).
 */
export function peekNextGenLaunchIntent(maxAgeMs = 180000, storageAdapter = null) {
  const entry = getState(STORAGE_KEYS.NEXTGEN_LAUNCH_INTENT, null, storageAdapter);
  if (!entry || typeof entry !== 'object') {
    return null;
  }
  const appCode = String(entry.appCode || '').trim().toUpperCase();
  const ts = Number(entry.ts || 0);
  if (!appCode || !Number.isFinite(ts) || Date.now() - ts > maxAgeMs) {
    return null;
  }
  return {
    appCode,
    autoAction: String(entry.autoAction || '').trim(),
    contractId: normalizeContractId(String(entry.contractId || '')),
    ts,
  };
}

/**
 * Doc va xoa ngay y dinh mo NextGen khi da toi dung trang dich.
 */
export function consumeNextGenLaunchIntent(
  expectedAppCode = '',
  maxAgeMs = 180000,
  storageAdapter = null
) {
  const intent = peekNextGenLaunchIntent(maxAgeMs, storageAdapter);
  if (!intent) {
    return null;
  }
  const cleanExpected = String(expectedAppCode || '').trim().toUpperCase();
  if (cleanExpected && intent.appCode !== cleanExpected) {
    return null;
  }
  setState(STORAGE_KEYS.NEXTGEN_LAUNCH_INTENT, null, storageAdapter);
  return intent;
}
