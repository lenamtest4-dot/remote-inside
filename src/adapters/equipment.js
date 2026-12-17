/**
 * Adapter doc Bao cao Ton cong no vat tu theo NV tren NextGen
 * (https://nextgen.fpt.net/resource/equipment/ -> Bao cao / Bao cao no -> Ton cong no theo NV).
 *
 * Bang Radzen co ~91 cot vat tu theo nhom va phan trang theo danh sach KTV (~10-100 dong/trang).
 * Adapter nay tu tang page-size len muc toi da (100/trang), duyet du tat ca cac trang,
 * va loc theo tung vat tu de chi hien thi cac KTV dang ton > 0.
 *
 * Luu y Single-IIFE bundle: moi ten ham/hang top-level phai doc nhat trong toan bo src/.
 */

import {
  STORAGE_KEYS,
  getEffectiveEquipmentDebtFilter,
  getState,
  setState,
} from '../core/storage.js';
import {
  ticketSafetyEvaluateReadEnvelope,
  ticketSafetySanitizeServerMessage,
} from '../core/ticket-safety.js';
import {
  FOX_ERP_HOME_URL,
  bootstrapNextGenViaFoxErpAndroid,
  canControlAndroidPortal,
  canWarmPortalSession,
  clearPortalSessionCookies,
  detectIamRedirect,
  evalAndroidPortalJs,
  isNextGenSessionExpiredDocument,
  isUserscriptEnv,
  loadAndroidPortalBackground,
  requestPortal,
  sleep,
  warmPortalSession,
} from '../core/transport.js';

export const PARTNER_EQUIP_ENDPOINTS = {
  monitor: 'http://partner.fpt.net/pt-portal/monitor',
  getUserInfo: 'http://partner.fpt.net/pt-portal/api/users/getUserInfo',
  getPartnersBlocksByLocation: 'http://partner.fpt.net/pt-portal/api/assignments/getPartnersBlocksByLocation',
  getEmployeeBacklogs: 'http://partner.fpt.net/pt-portal/api/portals/calendars/getEmployeeBacklogs',
  getEmployeeEquipmentDebt: 'http://partner.fpt.net/pt-portal/api/portals/calendars/getEmployeeEquipmentDebt',
};

export const EQUIPMENT_ENDPOINTS = {
  base: 'https://nextgen.fpt.net/resource/equipment/',
  rootPath: '/resource/equipment',
};

export function cleanEquipmentText(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeEquipmentMatchKey(raw) {
  const text = cleanEquipmentText(raw);
  try {
    return text.normalize('NFC').toLowerCase();
  } catch {
    return text.toLowerCase();
  }
}

function getEquipmentElText(el) {
  if (!el) return '';
  return cleanEquipmentText(el.innerText !== undefined ? el.innerText : el.textContent);
}

export function isEquipmentPortalLocation(loc) {
  if (!loc) return false;
  const host = String(loc.hostname || '').toLowerCase();
  const path = String(loc.pathname || '').toLowerCase();
  return host === 'nextgen.fpt.net' && path.startsWith(EQUIPMENT_ENDPOINTS.rootPath);
}

export function parseEquipmentDebtNumber(raw) {
  const s = cleanEquipmentText(raw).replace(/\s+/g, '');
  if (!s) return 0;
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  }
  if (/^-?\d+,\d+$/.test(s)) {
    const n = Number(s.replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }
  const stripped = s.replace(/[^0-9.-]/g, '');
  if (!stripped || stripped === '-' || stripped === '.') return 0;
  const fallback = Number(stripped);
  return Number.isFinite(fallback) ? fallback : 0;
}

export function findEquipmentDebtGrid(doc) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return null;
  const grids = Array.from(doc.querySelectorAll('.rz-data-grid'));
  for (const grid of grids) {
    if (typeof grid.querySelectorAll !== 'function') continue;
    const cells = Array.from(grid.querySelectorAll('thead th, thead td'));
    if (cells.some((cell) => /^nhân viên$/i.test(getEquipmentElText(cell)))) {
      return grid;
    }
  }
  return null;
}

function findEquipmentTableInGrid(grid) {
  if (!grid || typeof grid.querySelector !== 'function') return null;
  return grid.querySelector('table.rz-grid-table') || grid.querySelector('table') || null;
}

export function getEquipmentRealBodyRows(tableEl) {
  if (!tableEl || typeof tableEl.querySelectorAll !== 'function') return [];
  const allRows = Array.from(tableEl.querySelectorAll('tbody tr'));
  return allRows.filter((tr) => {
    if (!tr) return false;
    const cls = String(tr.className || '');
    if (/rz-datatable-emptymessage-row/i.test(cls)) return false;
    if (typeof tr.querySelectorAll === 'function') {
      const cells = Array.from(tr.querySelectorAll('td, th'));
      if (cells.length < 2) return false;
      const firstText = getEquipmentElText(cells[0]);
      if (!firstText || /^no records to display\.?$|^không có dữ liệu\.?$/i.test(firstText)) {
        return false;
      }
    }
    return true;
  });
}

function findEquipmentReportMenuBtn(doc) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return null;
  return (
    Array.from(doc.querySelectorAll('button')).find((b) =>
      /^báo cáo$/i.test(getEquipmentElText(b))
    ) || null
  );
}

function findEquipmentFilterField(doc, fieldKind) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return null;
  const labelRe =
    fieldKind === 'region'
      ? /^vùng$/i
      : fieldKind === 'province'
      ? /^tỉnh thành$/i
      : fieldKind === 'partner'
      ? /^đối tác$/i
      : null;
  if (!labelRe) return null;
  const fields = Array.from(doc.querySelectorAll('.rz-form-field'));
  for (const field of fields) {
    if (!field || typeof field.querySelector !== 'function') continue;
    const labelEl = field.querySelector('label, .rz-form-field-label');
    if (labelRe.test(getEquipmentElText(labelEl))) {
      return field;
    }
  }
  return null;
}

function findEquipmentFilterDropdownAndPanel(doc, fieldKind) {
  const field = findEquipmentFilterField(doc, fieldKind);
  if (!field || typeof field.querySelector !== 'function') {
    return { field: null, dd: null, panel: null };
  }
  const dd = field.querySelector('.rz-dropdown, .rz-multiselect');
  const ddId = dd && dd.id ? dd.id : '';
  let panel = null;
  if (ddId && typeof doc.getElementById === 'function') {
    panel = doc.getElementById(`popup-${ddId}`) || doc.getElementById(`popup${ddId}`);
  }
  return { field, dd, panel };
}

export function readEquipmentFilterState(doc) {
  const result = {
    region: '',
    province: '',
    partner: '',
    hasRegion: false,
    hasProvince: false,
    hasPartner: false,
    missingRequired: false,
  };
  if (!doc || typeof doc.querySelectorAll !== 'function') return result;
  const fields = Array.from(doc.querySelectorAll('.rz-form-field'));
  let sawAnyField = false;

  for (const field of fields) {
    if (!field || typeof field.querySelector !== 'function') continue;
    const labelEl = field.querySelector('label, .rz-form-field-label');
    const labelText = getEquipmentElText(labelEl);
    if (!/^(?:vùng|tỉnh thành|đối tác)$/i.test(labelText)) continue;
    sawAnyField = true;

    const dd = field.querySelector('.rz-dropdown, .rz-multiselect');
    const ddCls = String((dd && dd.className) || '');
    const ddText = dd ? getEquipmentElText(dd) : '';
    const hasVal = Boolean(ddText && !/rz-state-empty/i.test(ddCls));
    if (/^vùng$/i.test(labelText)) {
      result.hasRegion = hasVal;
      result.region = hasVal ? ddText : '';
    }
    if (/^tỉnh thành$/i.test(labelText)) {
      result.hasProvince = hasVal;
      result.province = hasVal ? ddText : '';
    }
    if (/^đối tác$/i.test(labelText)) {
      result.hasPartner = hasVal;
      result.partner = hasVal ? ddText : '';
    }
  }

  if (sawAnyField) {
    result.missingRequired = !(result.hasRegion && result.hasProvince && result.hasPartner);
  }
  return result;
}

export function readEquipmentFilterOptions(doc, fieldKind) {
  const { dd, panel } = findEquipmentFilterDropdownAndPanel(doc, fieldKind);
  if (!dd) {
    return { current: '', options: [] };
  }
  const ddCls = String(dd.className || '');
  const rawCurrent = getEquipmentElText(dd);
  const current = rawCurrent && !/rz-state-empty/i.test(ddCls) ? rawCurrent : '';

  const seen = new Set();
  const options = [];
  if (panel && typeof panel.querySelectorAll === 'function') {
    const items = Array.from(panel.querySelectorAll('.rz-dropdown-item, .rz-multiselect-item'));
    for (const item of items) {
      const txt = getEquipmentElText(item);
      if (!txt) continue;
      const norm = normalizeEquipmentMatchKey(txt);
      if (seen.has(norm)) continue;
      seen.add(norm);
      options.push(txt);
    }
  }
  return { current, options };
}

export async function selectEquipmentFilterOption(
  doc,
  fieldKind,
  targetText,
  { waitNextKind = '', waitTimeoutMs = 4500 } = {}
) {
  const targetNorm = normalizeEquipmentMatchKey(targetText);
  if (!targetNorm) {
    return { ok: false, error: 'Giá trị bộ lọc cần chọn đang trống.' };
  }

  const { dd, panel: initialPanel } = findEquipmentFilterDropdownAndPanel(doc, fieldKind);
  if (!dd && canControlAndroidPortal()) {
    return selectAndroidEquipmentFilterOption(fieldKind, targetText, {
      waitNextKind,
      waitTimeoutMs,
    });
  }
  if (!dd) {
    return { ok: false, error: `Không tìm thấy ô chọn "${fieldKind}" trên trang Báo cáo nợ.` };
  }

  const ddCls = String(dd.className || '');
  const curText = !/rz-state-empty/i.test(ddCls) ? getEquipmentElText(dd) : '';
  if (curText && normalizeEquipmentMatchKey(curText) === targetNorm) {
    if (waitNextKind) {
      let existingNext = readEquipmentFilterOptions(doc, waitNextKind);
      if (existingNext.options.length === 0) {
        const waitAlreadyPopulatingDeadline = Date.now() + 1200;
        while (Date.now() < waitAlreadyPopulatingDeadline) {
          await sleep(150);
          existingNext = readEquipmentFilterOptions(doc, waitNextKind);
          if (existingNext.options.length > 0) {
            break;
          }
        }
      }
      if (existingNext.options.length > 0) {
        return { ok: true, skipped: true, picked: curText };
      }
    } else {
      return { ok: true, skipped: true, picked: curText };
    }
  }

  const clearBtn =
    typeof dd.querySelector === 'function' ? dd.querySelector('.rz-dropdown-clear-icon') : null;
  if (curText && clearBtn && typeof clearBtn.click === 'function') {
    clearBtn.click();
    await sleep(200);
  }

  if (typeof dd.click === 'function') {
    dd.click();
    await sleep(180);
  }

  let panel = findEquipmentFilterDropdownAndPanel(doc, fieldKind).panel || initialPanel;
  let items =
    panel && typeof panel.querySelectorAll === 'function'
      ? Array.from(panel.querySelectorAll('.rz-dropdown-item, .rz-multiselect-item'))
      : [];
  if (items.length === 0) {
    const waitItemsDeadline = Date.now() + 2500;
    while (Date.now() < waitItemsDeadline) {
      await sleep(150);
      panel = findEquipmentFilterDropdownAndPanel(doc, fieldKind).panel || initialPanel;
      items =
        panel && typeof panel.querySelectorAll === 'function'
          ? Array.from(panel.querySelectorAll('.rz-dropdown-item, .rz-multiselect-item'))
          : [];
      if (items.length > 0) {
        break;
      }
    }
  }
  if (!panel || typeof panel.querySelectorAll !== 'function') {
    return { ok: false, error: `Không mở được danh sách chọn cho "${fieldKind}".` };
  }

  let match = items.find((el) => normalizeEquipmentMatchKey(getEquipmentElText(el)) === targetNorm);
  if (!match) {
    match = items.find((el) => normalizeEquipmentMatchKey(getEquipmentElText(el)).includes(targetNorm));
  }
  if (!match || typeof match.click !== 'function') {
    return { ok: false, error: `Không tìm thấy mục "${targetText}" trong danh sách "${fieldKind}".` };
  }

  const picked = getEquipmentElText(match);
  match.click();
  await sleep(150);

  // Neu Radzen multi-select popup van mo sau khi chon, dong gon lai
  try {
    if (
      typeof getComputedStyle === 'function' &&
      panel.offsetParent !== null &&
      getComputedStyle(panel).display !== 'none' &&
      typeof dd.click === 'function'
    ) {
      dd.click();
      await sleep(100);
    }
  } catch {
    // Bo qua trong moi truong mock Node
  }

  if (waitNextKind) {
    const deadline = Date.now() + waitTimeoutMs;
    while (Date.now() < deadline) {
      await sleep(150);
      const nextOpts = readEquipmentFilterOptions(doc, waitNextKind);
      if (nextOpts.options.length > 0) {
        await sleep(150);
        break;
      }
    }
  }

  return { ok: true, picked };
}

export async function applyEquipmentDebtFilterToPage(doc, filter, { onProgress = null } = {}) {
  const region = cleanEquipmentText(filter && filter.region);
  const province = cleanEquipmentText(filter && filter.province);
  const partner = cleanEquipmentText(filter && filter.partner);
  if (!region || !province || !partner) {
    return { ok: false, error: 'Bộ lọc cố định cần đủ Vùng, Tỉnh thành và Đối tác.' };
  }

  if (typeof onProgress === 'function') onProgress('Đang chọn Vùng cố định…');
  const rRes = await selectEquipmentFilterOption(doc, 'region', region, {
    waitNextKind: 'province',
  });
  if (!rRes.ok) return rRes;

  if (typeof onProgress === 'function') onProgress('Đang chọn Tỉnh thành cố định…');
  const pRes = await selectEquipmentFilterOption(doc, 'province', province, {
    waitNextKind: 'partner',
  });
  if (!pRes.ok) return pRes;

  if (typeof onProgress === 'function') onProgress('Đang chọn Đối tác cố định…');
  const prRes = await selectEquipmentFilterOption(doc, 'partner', partner);
  if (!prRes.ok) return prRes;

  return {
    ok: true,
    applied: {
      region: rRes.picked,
      province: pRes.picked,
      partner: prRes.picked,
    },
  };
}

export function parseEquipmentDebtPagerInfo(scopeEl) {
  const fallback = { currentPage: 1, totalPages: 1, totalItems: 0, rawText: '' };
  if (!scopeEl || typeof scopeEl.querySelector !== 'function') return fallback;
  const summaryEl = scopeEl.querySelector('.rz-pager-summary');
  const rawText = getEquipmentElText(summaryEl);
  if (!rawText) return fallback;

  const enMatch = rawText.match(/Page\s+(\d+)\s+of\s+(\d+)\s*(?:\((\d+)\s+items?\))?/i);
  if (enMatch) {
    return {
      currentPage: Math.max(1, Number(enMatch[1]) || 1),
      totalPages: Math.max(1, Number(enMatch[2]) || 1),
      totalItems: Number(enMatch[3]) || 0,
      rawText,
    };
  }

  const viMatch = rawText.match(/Trang\s+(\d+)\s*(?:\/|trên|của)\s*(\d+)/i);
  if (viMatch) {
    const countMatch = rawText.match(/\((\d+)/);
    return {
      currentPage: Math.max(1, Number(viMatch[1]) || 1),
      totalPages: Math.max(1, Number(viMatch[2]) || 1),
      totalItems: countMatch ? Number(countMatch[1]) || 0 : 0,
      rawText,
    };
  }

  return fallback;
}

export function findEquipmentDebtPageControls(doc) {
  if (!doc || typeof doc.querySelectorAll !== 'function') {
    return {
      hasDebtTab: false,
      isDebtTabActive: false,
      tabEl: null,
      viewListBtn: null,
      grid: null,
    };
  }
  const tabs = Array.from(doc.querySelectorAll('.rz-tabview-nav li, [role="tab"]'));
  const tabEl =
    tabs.find((el) => /^tồn công nợ theo nv$/i.test(getEquipmentElText(el))) || null;
  const isDebtTabActive = Boolean(
    tabEl &&
      (/rz-tabview-selected/i.test(String(tabEl.className || '')) ||
        (typeof tabEl.getAttribute === 'function' && tabEl.getAttribute('aria-selected') === 'true'))
  );

  const viewListBtn =
    Array.from(doc.querySelectorAll('button')).find((b) =>
      /xem danh sách/i.test(getEquipmentElText(b))
    ) || null;

  const grid = findEquipmentDebtGrid(doc);
  return {
    hasDebtTab: Boolean(tabEl),
    isDebtTabActive,
    tabEl,
    viewListBtn,
    grid,
  };
}

export function parseEquipmentDebtColumns(tableEl) {
  if (!tableEl || typeof tableEl.querySelectorAll !== 'function') {
    return { staffColIndex: 0, materials: [] };
  }
  const theadRows = Array.from(tableEl.querySelectorAll('thead tr'));
  if (theadRows.length === 0) {
    return { staffColIndex: 0, materials: [] };
  }

  let staffColIndex = 0;
  const materials = [];

  if (theadRows.length >= 2) {
    const topCells = Array.from(theadRows[0].querySelectorAll('th, td'));
    const groupBySubIdx = [];
    let leadingFixedCount = 0;

    for (let idx = 0; idx < topCells.length; idx += 1) {
      const cell = topCells[idx];
      const text = getEquipmentElText(cell);
      const rSpan = Math.max(1, Number(cell.rowSpan || (cell.getAttribute && cell.getAttribute('rowspan')) || 1));
      const cSpan = Math.max(1, Number(cell.colSpan || (cell.getAttribute && cell.getAttribute('colspan')) || 1));

      if (/^nhân viên$/i.test(text) || rSpan >= 2) {
        if (/^nhân viên$/i.test(text)) {
          staffColIndex = leadingFixedCount;
        }
        leadingFixedCount += cSpan;
        continue;
      }

      for (let k = 0; k < cSpan; k += 1) {
        groupBySubIdx.push(text || 'Khác');
      }
    }

    const subCells = Array.from(theadRows[1].querySelectorAll('th, td'));
    for (let i = 0; i < subCells.length; i += 1) {
      const colIndex = i + leadingFixedCount;
      const matName = getEquipmentElText(subCells[i]) || `Vật tư #${colIndex}`;
      materials.push({
        key: `col_${colIndex}`,
        colIndex,
        group: groupBySubIdx[i] || 'Khác',
        name: matName,
      });
    }

    return { staffColIndex, materials };
  }

  const singleCells = Array.from(theadRows[0].querySelectorAll('th, td'));
  for (let i = 0; i < singleCells.length; i += 1) {
    const text = getEquipmentElText(singleCells[i]);
    if (i === 0 || /^nhân viên$/i.test(text)) {
      if (/^nhân viên$/i.test(text)) staffColIndex = i;
      continue;
    }
    materials.push({
      key: `col_${i}`,
      colIndex: i,
      group: 'Vật tư',
      name: text || `Vật tư #${i}`,
    });
  }

  return { staffColIndex, materials };
}

export function parseEquipmentDebtPageRows(tableEl, columnsInfo) {
  if (!tableEl || typeof tableEl.querySelectorAll !== 'function') return [];
  const staffIdx = columnsInfo && Number.isFinite(columnsInfo.staffColIndex)
    ? columnsInfo.staffColIndex
    : 0;
  const materials = (columnsInfo && Array.isArray(columnsInfo.materials) && columnsInfo.materials) || [];
  const trList = getEquipmentRealBodyRows(tableEl);
  const parsed = [];

  for (const tr of trList) {
    if (!tr || typeof tr.querySelectorAll !== 'function') continue;
    const cells = Array.from(tr.querySelectorAll('td, th'));
    if (cells.length < 2) continue;
    const staff = getEquipmentElText(cells[staffIdx]);
    if (!staff) continue;

    const stocks = {};
    for (const mat of materials) {
      const cell = cells[mat.colIndex];
      if (!cell) continue;
      const qty = parseEquipmentDebtNumber(getEquipmentElText(cell));
      if (qty > 0) {
        stocks[mat.key] = qty;
      }
    }
    parsed.push({ staff, stocks });
  }

  return parsed;
}

export function buildEquipmentDebtDataset(materials = [], rowsInput = [], meta = {}) {
  const rowMap = new Map();
  for (const r of rowsInput) {
    if (!r || !r.staff) continue;
    rowMap.set(r.staff, {
      staff: r.staff,
      stocks: r.stocks && typeof r.stocks === 'object' ? { ...r.stocks } : {},
    });
  }
  const rows = Array.from(rowMap.values());

  const matTotals = new Map();
  const matCounts = new Map();
  for (const row of rows) {
    for (const [key, val] of Object.entries(row.stocks)) {
      const qty = Number(val || 0);
      if (qty > 0) {
        matTotals.set(key, (matTotals.get(key) || 0) + qty);
        matCounts.set(key, (matCounts.get(key) || 0) + 1);
      }
    }
  }

  const enrichedMaterials = materials.map((mat) => ({
    ...mat,
    totalQty: matTotals.get(mat.key) || 0,
    holderCount: matCounts.get(mat.key) || 0,
  }));

  const groupMap = new Map();
  for (const mat of enrichedMaterials) {
    const gName = mat.group || 'Khác';
    if (!groupMap.has(gName)) {
      groupMap.set(gName, { name: gName, materialCount: 0, activeMaterialCount: 0 });
    }
    const gObj = groupMap.get(gName);
    gObj.materialCount += 1;
    if (mat.holderCount > 0) {
      gObj.activeMaterialCount += 1;
    }
  }

  return {
    materials: enrichedMaterials,
    groups: Array.from(groupMap.values()),
    rows,
    totalStaff: rows.length,
    totalMaterials: enrichedMaterials.length,
    activeMaterials: enrichedMaterials.filter((m) => m.holderCount > 0).length,
    meta,
  };
}

export function queryEquipmentDebtHolders(
  dataset,
  materialKey,
  { sortBy = 'qty_desc', staffSearch = '' } = {}
) {
  if (!dataset || !materialKey) {
    return { material: null, holders: [], totalQty: 0, holderCount: 0 };
  }
  const material = (dataset.materials || []).find((m) => m.key === materialKey) || null;
  const q = cleanEquipmentText(staffSearch).toLowerCase();
  const holders = [];
  let totalQty = 0;

  for (const row of dataset.rows || []) {
    const qty = Number((row.stocks && row.stocks[materialKey]) || 0);
    if (!(qty > 0)) continue;
    totalQty += qty;
    if (q && !row.staff.toLowerCase().includes(q)) continue;
    holders.push({ staff: row.staff, qty });
  }

  if (sortBy === 'name_asc') {
    holders.sort((a, b) => a.staff.localeCompare(b.staff));
  } else {
    holders.sort((a, b) => b.qty - a.qty || a.staff.localeCompare(b.staff));
  }

  return {
    material,
    holders,
    totalQty,
    holderCount: holders.length,
  };
}

export function queryEquipmentDebtByStaff(dataset, staffName) {
  const target = cleanEquipmentText(staffName);
  if (!dataset || !target) {
    return { staff: target, items: [], totalQty: 0, itemCount: 0 };
  }
  const row = (dataset.rows || []).find((r) => r.staff === target);
  if (!row) {
    return { staff: target, items: [], totalQty: 0, itemCount: 0 };
  }

  const items = [];
  let totalQty = 0;
  for (const mat of dataset.materials || []) {
    const qty = Number((row.stocks && row.stocks[mat.key]) || 0);
    if (!(qty > 0)) continue;
    totalQty += qty;
    items.push({
      key: mat.key,
      group: mat.group || 'Khác',
      name: mat.name,
      qty,
    });
  }
  items.sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name));

  return {
    staff: row.staff,
    items,
    totalQty,
    itemCount: items.length,
  };
}

export function formatEquipmentDebtClipboardText(queryResult) {
  if (!queryResult || !queryResult.material) return '';
  const { material, holders = [], totalQty = 0, holderCount = holders.length } = queryResult;
  const header = `Tồn vật tư: ${material.name}${material.group ? ` (${material.group})` : ''}`;
  const summary = `Tổng tồn: ${totalQty} • ${holderCount} KTV đang giữ`;
  if (holders.length === 0) {
    return `${header}\n${summary}\n(Không có KTV đang tồn)`;
  }
  const lines = holders.map((h, i) => `${i + 1}. ${h.staff}: ${h.qty}`);
  return `${header}\n${summary}\n${lines.join('\n')}`;
}

function isEquipmentPagerDisabled(el) {
  if (!el) return true;
  if (el.disabled) return true;
  const cls = String(el.className || '');
  if (/rz-state-disabled|disabled/i.test(cls)) return true;
  if (typeof el.getAttribute === 'function') {
    const disAttr = el.getAttribute('disabled');
    if (disAttr !== null && disAttr !== undefined && disAttr !== 'false') {
      return true;
    }
    if (el.getAttribute('aria-disabled') === 'true') {
      return true;
    }
  }
  return false;
}

function readEquipmentGridSnapshotState(grid) {
  const pager = parseEquipmentDebtPagerInfo(grid);
  const table = findEquipmentTableInGrid(grid);
  const rows = getEquipmentRealBodyRows(table);
  const firstCell =
    rows[0] && typeof rows[0].querySelector === 'function'
      ? rows[0].querySelector('td, th')
      : null;
  const lastRow = rows.length > 0 ? rows[rows.length - 1] : null;
  const lastCell =
    lastRow && typeof lastRow.querySelector === 'function'
      ? lastRow.querySelector('td, th')
      : null;
  return {
    currentPage: pager.currentPage,
    totalPages: pager.totalPages,
    totalItems: pager.totalItems,
    rowCount: rows.length,
    firstStaff: getEquipmentElText(firstCell),
    lastStaff: getEquipmentElText(lastCell),
  };
}

async function waitForEquipmentPageContentChange(
  grid,
  prevState,
  { mode = 'page', targetPageSize = 0, timeoutMs = 5500 } = {}
) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await sleep(150);
    const next = readEquipmentGridSnapshotState(grid);
    if (next.rowCount === 0) continue;

    // Bo qua trang thai tam cua Radzen Blazor khi dang nap lai ("Page 1 of 1 (1 items)")
    const isTransientSummary =
      prevState.totalItems > 1 && next.totalItems > 0 && next.totalItems < prevState.totalItems;
    if (isTransientSummary) continue;

    if (mode === 'pagesize') {
      const expectedRows =
        targetPageSize > 0 && prevState.totalItems > 0
          ? Math.min(targetPageSize, prevState.totalItems)
          : 0;
      const pageSizeChanged =
        expectedRows > prevState.rowCount
          ? next.rowCount >= expectedRows
          : prevState.rowCount === 0
          ? next.rowCount !== prevState.rowCount
          : next.rowCount > prevState.rowCount;
      if (pageSizeChanged) {
        await sleep(220);
        return true;
      }
      continue;
    }

    const contentChanged =
      next.firstStaff !== prevState.firstStaff ||
      next.lastStaff !== prevState.lastStaff ||
      next.rowCount !== prevState.rowCount;
    if (contentChanged) {
      await sleep(180);
      return true;
    }
  }
  return false;
}

export async function collectEquipmentDebtFromDocument(
  doc,
  { onProgress = null, maxPages = 30, waitMs = 5500 } = {}
) {
  const ctrls = findEquipmentDebtPageControls(doc);
  const grid = ctrls.grid;
  if (!grid) {
    return {
      status: 'needs_report_loaded',
      hasDebtTab: ctrls.hasDebtTab,
      isDebtTabActive: ctrls.isDebtTabActive,
      hasViewListBtn: Boolean(ctrls.viewListBtn),
      hasReportMenuBtn: Boolean(findEquipmentReportMenuBtn(doc)),
      filterMissing: readEquipmentFilterState(doc).missingRequired,
      message:
        'Chưa thấy bảng "Tồn công nợ theo NV" trên trang. Hãy vào Báo cáo → Báo cáo nợ → Xem danh sách.',
    };
  }

  let table = findEquipmentTableInGrid(grid);
  let pagerInfo = parseEquipmentDebtPagerInfo(grid);

  // Step A: Tang page size len muc lon nhat (thuong la 100/trang) de giam so trang can quet
  if (pagerInfo.totalPages > 1 && typeof grid.querySelector === 'function') {
    const pagerEl = grid.querySelector('.rz-pager');
    const dd = pagerEl && typeof pagerEl.querySelector === 'function'
      ? pagerEl.querySelector('.rz-dropdown')
      : null;
    if (dd) {
      const currentSize = parseEquipmentDebtNumber(getEquipmentElText(dd));
      const ddId = dd.id || '';
      let panel = null;
      if (ddId && typeof doc.getElementById === 'function') {
        panel = doc.getElementById(`popup-${ddId}`) || doc.getElementById(`popup${ddId}`);
      }
      if (!panel && typeof doc.querySelectorAll === 'function') {
        panel =
          Array.from(doc.querySelectorAll('.rz-dropdown-panel')).find((p) => {
            const items = Array.from(p.querySelectorAll('.rz-dropdown-item')).map((x) =>
              getEquipmentElText(x)
            );
            return items.includes('100') || items.includes('50') || items.includes('25');
          }) || null;
      }

      if (panel && typeof panel.querySelectorAll === 'function') {
        const numericItems = Array.from(panel.querySelectorAll('.rz-dropdown-item'))
          .map((item) => ({
            el: item,
            size: parseEquipmentDebtNumber(getEquipmentElText(item)),
          }))
          .filter((x) => x.size > 0);
        numericItems.sort((a, b) => b.size - a.size);
        const best = numericItems[0];
        if (best && best.size > currentSize && typeof best.el.click === 'function') {
          const prevSnap = readEquipmentGridSnapshotState(grid);
          if (typeof dd.click === 'function') {
            dd.click();
            await sleep(80);
          }
          best.el.click();
          await waitForEquipmentPageContentChange(grid, prevSnap, {
            mode: 'pagesize',
            targetPageSize: best.size,
            timeoutMs: Math.max(waitMs, 6500),
          });
          pagerInfo = parseEquipmentDebtPagerInfo(grid);
        }
      }
    }
  }

  // Step B: Neu dang khong o trang 1, quay ve trang 1 truoc khi quet
  if (pagerInfo.currentPage > 1 && typeof grid.querySelector === 'function') {
    const pagerEl = grid.querySelector('.rz-pager');
    const firstBtn =
      pagerEl && typeof pagerEl.querySelector === 'function'
        ? pagerEl.querySelector('.rz-pager-first')
        : null;
    if (firstBtn && !isEquipmentPagerDisabled(firstBtn) && typeof firstBtn.click === 'function') {
      const prevSnap = readEquipmentGridSnapshotState(grid);
      firstBtn.click();
      await waitForEquipmentPageContentChange(grid, prevSnap, {
        mode: 'page',
        timeoutMs: waitMs,
      });
      pagerInfo = parseEquipmentDebtPagerInfo(grid);
    }
  }

  // Step C: Duyet qua toan bo cac trang va gop danh sach KTV
  let columnsInfo = null;
  const staffMap = new Map();
  let pagesScanned = 0;

  for (let step = 0; step < maxPages; step += 1) {
    table = findEquipmentTableInGrid(grid);
    pagerInfo = parseEquipmentDebtPagerInfo(grid);
    if (!table) break;

    if (!columnsInfo) {
      columnsInfo = parseEquipmentDebtColumns(table);
    }
    const pageRows = parseEquipmentDebtPageRows(table, columnsInfo);
    for (const row of pageRows) {
      staffMap.set(row.staff, row);
    }
    pagesScanned += 1;

    if (typeof onProgress === 'function') {
      onProgress({
        currentPage: pagerInfo.currentPage,
        totalPages: pagerInfo.totalPages,
        collectedStaff: staffMap.size,
        totalItems: pagerInfo.totalItems,
      });
    }

    if (pagerInfo.currentPage >= pagerInfo.totalPages) {
      break;
    }

    const pagerEl = typeof grid.querySelector === 'function' ? grid.querySelector('.rz-pager') : null;
    const nextBtn =
      pagerEl && typeof pagerEl.querySelector === 'function'
        ? pagerEl.querySelector('.rz-pager-next')
        : null;
    if (!nextBtn || isEquipmentPagerDisabled(nextBtn) || typeof nextBtn.click !== 'function') {
      break;
    }

    const prevSnap = readEquipmentGridSnapshotState(grid);
    nextBtn.click();
    const changed = await waitForEquipmentPageContentChange(grid, prevSnap, {
      mode: 'page',
      timeoutMs: waitMs,
    });
    if (!changed) {
      break;
    }
  }

  const finalMaterials = (columnsInfo && columnsInfo.materials) || [];
  const dataset = buildEquipmentDebtDataset(finalMaterials, Array.from(staffMap.values()), {
    pagesScanned,
    totalPages: pagerInfo.totalPages,
    expectedItems: pagerInfo.totalItems,
  });

  return {
    status: 'ok',
    mode: 'live',
    dataset,
  };
}

export async function triggerEquipmentOpenDebtReportMenu(doc) {
  const reportBtn = findEquipmentReportMenuBtn(doc);
  if (!reportBtn || typeof reportBtn.click !== 'function') {
    return { ok: false, error: 'Không tìm thấy menu "Báo cáo" trên trang Quản lý vật tư.' };
  }
  reportBtn.click();
  await sleep(280);
  if (!doc || typeof doc.querySelectorAll !== 'function') {
    return { ok: false, error: 'Không mở được danh sách menu Báo cáo.' };
  }
  const items = Array.from(
    doc.querySelectorAll('.mud-popover-open .mud-list-item, .mud-list-item, .mud-menu-item')
  );
  const debtItem = items.find((el) => /^báo cáo nợ$/i.test(getEquipmentElText(el))) || null;
  if (!debtItem || typeof debtItem.click !== 'function') {
    return { ok: false, error: 'Không tìm thấy mục "Báo cáo nợ" trong menu Báo cáo.' };
  }
  debtItem.click();
  return { ok: true };
}

export async function waitForEquipmentDebtTabOpen(doc, { timeoutMs = 4500 } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await sleep(200);
    if (findEquipmentDebtPageControls(doc).hasDebtTab) {
      return true;
    }
  }
  return false;
}

export async function waitForEquipmentReportLoad(doc, { timeoutMs = 15000, onTick = null } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await sleep(300);
    const grid = findEquipmentDebtGrid(doc);
    const table = findEquipmentTableInGrid(grid);
    const realRows = getEquipmentRealBodyRows(table);
    const cols = table ? parseEquipmentDebtColumns(table) : { materials: [] };
    if (typeof onTick === 'function') {
      onTick({ rows: realRows.length, cols: cols.materials.length });
    }
    if (realRows.length > 0 && cols.materials.length > 0) {
      await sleep(200);
      return true;
    }
  }
  return false;
}

export function triggerEquipmentDebtTab(doc) {
  const ctrls = findEquipmentDebtPageControls(doc);
  if (!ctrls.tabEl) {
    return { ok: false, error: 'Không tìm thấy tab "Tồn công nợ theo NV" trên trang.' };
  }
  const target =
    typeof ctrls.tabEl.querySelector === 'function'
      ? ctrls.tabEl.querySelector('a') || ctrls.tabEl
      : ctrls.tabEl;
  if (!target || typeof target.click !== 'function') {
    return { ok: false, error: 'Không bấm được tab "Tồn công nợ theo NV".' };
  }
  target.click();
  return { ok: true };
}

export function triggerEquipmentDebtViewList(doc) {
  const ctrls = findEquipmentDebtPageControls(doc);
  if (!ctrls.viewListBtn || typeof ctrls.viewListBtn.click !== 'function') {
    return { ok: false, error: 'Không tìm thấy nút "Xem danh sách" trên trang Báo cáo nợ.' };
  }
  ctrls.viewListBtn.click();
  return { ok: true };
}

export function buildDemoEquipmentDebtDataset() {
  const materials = [
    { key: 'col_1', colIndex: 1, group: 'Cap', name: 'Day thue bao quang dem chat FTTH 1core (Mẫu)' },
    { key: 'col_2', colIndex: 2, group: 'Cap', name: 'Cap ben chat (Mẫu)' },
    { key: 'col_3', colIndex: 3, group: 'Modem', name: 'Access Point AX3000CV2 (Mẫu)' },
    { key: 'col_4', colIndex: 4, group: 'Modem', name: 'Internet Hub AX3000GZV3 (Mẫu)' },
    { key: 'col_5', colIndex: 5, group: 'Vat tu FPT Play box', name: 'FPT Play Box 650 (Mẫu)' },
    { key: 'col_6', colIndex: 6, group: 'FPT Camera', name: 'FCAM-IQ 4S (Mẫu)' },
  ];
  const rows = [
    { staff: 'KTV.MAU01', stocks: { col_1: 1200, col_3: 2, col_5: 1 } },
    { staff: 'KTV.MAU02', stocks: { col_1: 650, col_4: 3, col_6: 2 } },
    { staff: 'KTV.MAU03', stocks: { col_1: 480, col_3: 1 } },
    { staff: 'KTV.MAU04', stocks: { col_4: 1, col_5: 2, col_6: 1 } },
    { staff: 'KTV.MAU05', stocks: { col_6: 4 } },
  ];
  return buildEquipmentDebtDataset(materials, rows, {
    pagesScanned: 1,
    totalPages: 1,
    expectedItems: rows.length,
  });
}

function buildEquipmentPortalBootstrapJs() {
  const fnSource = [
    cleanEquipmentText,
    normalizeEquipmentMatchKey,
    getEquipmentElText,
    isEquipmentPortalLocation,
    isNextGenSessionExpiredDocument,
    parseEquipmentDebtNumber,
    findEquipmentDebtGrid,
    findEquipmentTableInGrid,
    getEquipmentRealBodyRows,
    findEquipmentReportMenuBtn,
    findEquipmentFilterField,
    findEquipmentFilterDropdownAndPanel,
    readEquipmentFilterState,
    readEquipmentFilterOptions,
    parseEquipmentDebtPagerInfo,
    findEquipmentDebtPageControls,
    parseEquipmentDebtColumns,
    parseEquipmentDebtPageRows,
    isEquipmentPagerDisabled,
    readEquipmentGridSnapshotState,
    triggerEquipmentDebtTab,
    triggerEquipmentDebtViewList,
  ]
    .map((fn) => fn.toString())
    .join('\n');

  return `
    if (!window.__riEquipDom) {
      window.__riEquipDom = (function() {
        var EQUIPMENT_ENDPOINTS = ${JSON.stringify(EQUIPMENT_ENDPOINTS)};
        ${fnSource}
        return {
          inspectState: function() {
            var ctrls = findEquipmentDebtPageControls(document);
            var table = ctrls.grid ? findEquipmentTableInGrid(ctrls.grid) : null;
            var realRows = getEquipmentRealBodyRows(table);
            var cols = table ? parseEquipmentDebtColumns(table) : { materials: [] };
            var filterState = readEquipmentFilterState(document);
            var gridSnap = ctrls.grid ? readEquipmentGridSnapshotState(ctrls.grid) : null;
            return {
              href: String(location.href || ''),
              onEquipPage: isEquipmentPortalLocation(location),
              sessionExpired: isNextGenSessionExpiredDocument(document),
              hasReportMenuBtn: Boolean(findEquipmentReportMenuBtn(document)),
              hasDebtTab: ctrls.hasDebtTab,
              isDebtTabActive: ctrls.isDebtTabActive,
              hasViewListBtn: Boolean(ctrls.viewListBtn),
              hasGrid: Boolean(ctrls.grid),
              realRowCount: realRows.length,
              materialCount: cols.materials.length,
              filterState: filterState,
              gridSnap: gridSnap
            };
          },
          clickReportMenuBtn: function() {
            var btn = findEquipmentReportMenuBtn(document);
            if (!btn || typeof btn.click !== 'function') return { ok: false };
            btn.click();
            return { ok: true };
          },
          clickDebtReportItem: function() {
            var items = Array.from(document.querySelectorAll('.mud-popover-open .mud-list-item, .mud-list-item, .mud-menu-item'));
            var item = items.find(function(el) { return /^báo cáo nợ$/i.test(getEquipmentElText(el)); }) || null;
            if (!item || typeof item.click !== 'function') return { ok: false };
            item.click();
            return { ok: true };
          },
          clickDebtTab: function() {
            return triggerEquipmentDebtTab(document);
          },
          clickViewList: function() {
            return triggerEquipmentDebtViewList(document);
          },
          readFilterOptions: function(fieldKind) {
            return readEquipmentFilterOptions(document, fieldKind);
          },
          openFilterDropdown: function(fieldKind, clearFirst) {
            var found = findEquipmentFilterDropdownAndPanel(document, fieldKind);
            var dd = found.dd;
            if (!dd) return { ok: false, error: 'Không tìm thấy ô chọn "' + fieldKind + '" trên trang Báo cáo nợ.' };
            var ddCls = String(dd.className || '');
            var curText = !/rz-state-empty/i.test(ddCls) ? getEquipmentElText(dd) : '';
            if (clearFirst && curText) {
              var clearBtn = typeof dd.querySelector === 'function' ? dd.querySelector('.rz-dropdown-clear-icon') : null;
              if (clearBtn && typeof clearBtn.click !== 'undefined') clearBtn.click();
            }
            if (typeof dd.click === 'function') dd.click();
            return { ok: true, curText: curText };
          },
          pickFilterDropdownItem: function(fieldKind, targetText) {
            var targetNorm = normalizeEquipmentMatchKey(targetText);
            var found = findEquipmentFilterDropdownAndPanel(document, fieldKind);
            var dd = found.dd;
            var panel = found.panel;
            if (!panel || typeof panel.querySelectorAll !== 'function') {
              return { ok: false, itemCount: 0 };
            }
            var items = Array.from(panel.querySelectorAll('.rz-dropdown-item, .rz-multiselect-item'));
            if (items.length === 0) return { ok: false, itemCount: 0 };
            var match = items.find(function(el) { return normalizeEquipmentMatchKey(getEquipmentElText(el)) === targetNorm; });
            if (!match) {
              match = items.find(function(el) { return normalizeEquipmentMatchKey(getEquipmentElText(el)).includes(targetNorm); });
            }
            if (!match || typeof match.click !== 'function') {
              return { ok: false, itemCount: items.length, notFound: true };
            }
            var picked = getEquipmentElText(match);
            match.click();
            try {
              if (typeof getComputedStyle === 'function' && panel.offsetParent !== null && getComputedStyle(panel).display !== 'none' && dd && typeof dd.click === 'function') {
                dd.click();
              }
            } catch (e) {}
            return { ok: true, picked: picked, itemCount: items.length };
          },
          bumpMaxPageSize: function() {
            var grid = findEquipmentDebtGrid(document);
            if (!grid) return { changed: false, targetSize: 0 };
            var pagerEl = grid.querySelector('.rz-pager');
            var dd = pagerEl ? pagerEl.querySelector('.rz-dropdown') : null;
            if (!dd) return { changed: false, targetSize: 0 };
            var currentSize = parseEquipmentDebtNumber(getEquipmentElText(dd));
            var ddId = dd.id || '';
            var panel = ddId ? (document.getElementById('popup-' + ddId) || document.getElementById('popup' + ddId)) : null;
            if (!panel) {
              panel = Array.from(document.querySelectorAll('.rz-dropdown-panel')).find(function(p) {
                var texts = Array.from(p.querySelectorAll('.rz-dropdown-item')).map(function(x) { return getEquipmentElText(x); });
                return texts.indexOf('100') >= 0 || texts.indexOf('50') >= 0 || texts.indexOf('25') >= 0;
              }) || null;
            }
            if (!panel) return { changed: false, targetSize: currentSize };
            var numericItems = Array.from(panel.querySelectorAll('.rz-dropdown-item')).map(function(item) {
              return { el: item, size: parseEquipmentDebtNumber(getEquipmentElText(item)) };
            }).filter(function(x) { return x.size > 0; });
            numericItems.sort(function(a, b) { return b.size - a.size; });
            var best = numericItems[0];
            if (!best || best.size <= currentSize || typeof best.el.click !== 'function') {
              return { changed: false, targetSize: currentSize };
            }
            var prevSnap = readEquipmentGridSnapshotState(grid);
            if (typeof dd.click === 'function') dd.click();
            best.el.click();
            return { changed: true, targetSize: best.size, prevSnap: prevSnap };
          },
          clickFirstPage: function() {
            var grid = findEquipmentDebtGrid(document);
            var pagerEl = grid ? grid.querySelector('.rz-pager') : null;
            var firstBtn = pagerEl ? pagerEl.querySelector('.rz-pager-first') : null;
            if (!firstBtn || isEquipmentPagerDisabled(firstBtn) || typeof firstBtn.click !== 'function') return { ok: false };
            var prevSnap = readEquipmentGridSnapshotState(grid);
            firstBtn.click();
            return { ok: true, prevSnap: prevSnap };
          },
          clickNextPage: function() {
            var grid = findEquipmentDebtGrid(document);
            var pagerEl = grid ? grid.querySelector('.rz-pager') : null;
            var nextBtn = pagerEl ? pagerEl.querySelector('.rz-pager-next') : null;
            if (!nextBtn || isEquipmentPagerDisabled(nextBtn) || typeof nextBtn.click !== 'function') return { ok: false };
            var prevSnap = readEquipmentGridSnapshotState(grid);
            nextBtn.click();
            return { ok: true, prevSnap: prevSnap };
          },
          readCurrentPage: function(needColumns) {
            var grid = findEquipmentDebtGrid(document);
            if (!grid) return null;
            var table = findEquipmentTableInGrid(grid);
            if (!table) return null;
            var pagerInfo = parseEquipmentDebtPagerInfo(grid);
            var columnsInfo = parseEquipmentDebtColumns(table);
            var pageRows = parseEquipmentDebtPageRows(table, columnsInfo);
            return {
              pagerInfo: pagerInfo,
              columnsInfo: needColumns ? columnsInfo : null,
              pageRows: pageRows
            };
          }
        };
      })();
    }
  `;
}

async function evalEquipDom(expr) {
  const boot = buildEquipmentPortalBootstrapJs();
  return evalAndroidPortalJs(`${boot}\nreturn (${expr});`);
}

export async function readEquipmentFilterOptionsAsync(doc, fieldKind) {
  if (doc && findEquipmentFilterDropdownAndPanel(doc, fieldKind).dd) {
    return readEquipmentFilterOptions(doc, fieldKind);
  }
  if (canControlAndroidPortal()) {
    const r = await evalEquipDom(
      `window.__riEquipDom.readFilterOptions(${JSON.stringify(fieldKind)})`
    );
    if (r.ok && r.value) {
      return r.value;
    }
  }
  return { current: '', options: [] };
}

async function selectAndroidEquipmentFilterOption(
  fieldKind,
  targetText,
  { waitNextKind = '', waitTimeoutMs = 5000 } = {}
) {
  const targetNorm = normalizeEquipmentMatchKey(targetText);
  if (!targetNorm) {
    return { ok: false, error: 'Giá trị bộ lọc cần chọn đang trống.' };
  }

  const curRes = await evalEquipDom(
    `window.__riEquipDom.readFilterOptions(${JSON.stringify(fieldKind)})`
  );
  const curText = (curRes.ok && curRes.value && curRes.value.current) || '';

  if (curText && normalizeEquipmentMatchKey(curText) === targetNorm) {
    if (!waitNextKind) {
      return { ok: true, skipped: true, picked: curText };
    }
    const checkNextDeadline = Date.now() + 1200;
    while (Date.now() < checkNextDeadline) {
      const nextRes = await evalEquipDom(
        `window.__riEquipDom.readFilterOptions(${JSON.stringify(waitNextKind)})`
      );
      if (nextRes.ok && nextRes.value && Array.isArray(nextRes.value.options) && nextRes.value.options.length > 0) {
        return { ok: true, skipped: true, picked: curText };
      }
      await sleep(160);
    }
  }

  const openRes = await evalEquipDom(
    `window.__riEquipDom.openFilterDropdown(${JSON.stringify(fieldKind)}, true)`
  );
  if (!openRes.ok || !openRes.value || !openRes.value.ok) {
    return {
      ok: false,
      error: (openRes.value && openRes.value.error) || `Không mở được danh sách chọn "${fieldKind}".`,
    };
  }
  await sleep(180);

  let picked = '';
  const pickDeadline = Date.now() + 3000;
  while (Date.now() < pickDeadline) {
    const pRes = await evalEquipDom(
      `window.__riEquipDom.pickFilterDropdownItem(${JSON.stringify(fieldKind)}, ${JSON.stringify(
        targetText
      )})`
    );
    if (pRes.ok && pRes.value) {
      if (pRes.value.ok) {
        picked = pRes.value.picked || targetText;
        break;
      }
      if (pRes.value.notFound && pRes.value.itemCount > 0) {
        return {
          ok: false,
          error: `Không tìm thấy mục "${targetText}" trong danh sách "${fieldKind}".`,
        };
      }
    }
    await sleep(160);
  }
  if (!picked) {
    return {
      ok: false,
      error: `Không tìm thấy mục "${targetText}" trong danh sách "${fieldKind}".`,
    };
  }

  if (waitNextKind) {
    const nextDeadline = Date.now() + waitTimeoutMs;
    while (Date.now() < nextDeadline) {
      await sleep(180);
      const nextRes = await evalEquipDom(
        `window.__riEquipDom.readFilterOptions(${JSON.stringify(waitNextKind)})`
      );
      if (nextRes.ok && nextRes.value && Array.isArray(nextRes.value.options) && nextRes.value.options.length > 0) {
        await sleep(150);
        break;
      }
    }
  }

  return { ok: true, picked };
}

async function waitForAndroidEquipmentGridChange(
  prevSnap,
  { mode = 'page', targetPageSize = 0, timeoutMs = 6500 } = {}
) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await sleep(180);
    const stRes = await evalEquipDom('window.__riEquipDom.inspectState()');
    const next = stRes.ok && stRes.value ? stRes.value.gridSnap : null;
    if (!next || next.rowCount === 0) continue;

    const isTransientSummary =
      prevSnap.totalItems > 1 && next.totalItems > 0 && next.totalItems < prevSnap.totalItems;
    if (isTransientSummary) continue;

    if (mode === 'pagesize') {
      const expectedRows =
        targetPageSize > 0 && prevSnap.totalItems > 0
          ? Math.min(targetPageSize, prevSnap.totalItems)
          : 0;
      const pageSizeChanged =
        expectedRows > prevSnap.rowCount
          ? next.rowCount >= expectedRows
          : prevSnap.rowCount === 0
          ? next.rowCount !== prevSnap.rowCount
          : next.rowCount > prevSnap.rowCount;
      if (pageSizeChanged) {
        await sleep(220);
        return true;
      }
      continue;
    }

    const contentChanged =
      next.firstStaff !== prevSnap.firstStaff ||
      next.lastStaff !== prevSnap.lastStaff ||
      next.rowCount !== prevSnap.rowCount;
    if (contentChanged) {
      await sleep(180);
      return true;
    }
  }
  return false;
}

async function loadEquipmentDebtViaAndroidPortal({
  activeFilter,
  forceApplyFilter = false,
  onProgress = null,
  maxPages = 30,
  waitMs = 6500,
} = {}) {
  const notifyStatus = (text) => {
    if (typeof onProgress === 'function') {
      onProgress({ phaseText: text });
    }
  };

  notifyStatus('Đang kết nối Quản lý vật tư NextGen…');
  let didFoxBootstrap = false;
  let bgRes = await loadAndroidPortalBackground(EQUIPMENT_ENDPOINTS.base, {
    reusePrefix: 'https://nextgen.fpt.net/resource/equipment',
    timeout: 18000,
  });
  if (!bgRes.ok && bgRes.status === 'needs_login') {
    notifyStatus('Đang làm sạch phiên cũ & đồng bộ IAM cho Quản lý vật tư…');
    await clearPortalSessionCookies('recall', {
      clearIamAuthTemp: true,
      clearCache: true,
    });
    const warmRes = await warmPortalSession(EQUIPMENT_ENDPOINTS.base, {
      timeout: 12000,
      force: true,
    });
    if (warmRes.ok) {
      bgRes = await loadAndroidPortalBackground(EQUIPMENT_ENDPOINTS.base, {
        reusePrefix: 'https://nextgen.fpt.net/resource/equipment',
        timeout: 18000,
      });
    }
  }
  if (!bgRes.ok && bgRes.status === 'needs_login') {
    didFoxBootstrap = true;
    bgRes = await bootstrapNextGenViaFoxErpAndroid('equipment', {
      onProgress: notifyStatus,
    });
  }
  if (!bgRes.ok) {
    if (bgRes.status === 'needs_login') {
      return {
        status: 'iam_expired',
        mode: 'live',
        loginUrl: bgRes.loginUrl || FOX_ERP_HOME_URL,
        message:
          'Phiên đăng nhập IAM trên Fox-ERP / Quản lý vật tư đã hết hạn. Bấm "Đăng nhập IAM" bên dưới rồi thử lại.',
      };
    }
    return {
      status: 'error',
      mode: 'live',
      message: 'Không kết nối được Quản lý vật tư NextGen (kiểm tra VPN / mạng nội bộ).',
    };
  }

  let st = null;
  let readyDeadline = Date.now() + 8500;
  while (Date.now() < readyDeadline) {
    const r = await evalEquipDom('window.__riEquipDom.inspectState()');
    if (r.status === 'needs_login') {
      return {
        status: 'iam_expired',
        mode: 'live',
        loginUrl: FOX_ERP_HOME_URL,
        message:
          'Phiên đăng nhập IAM trên Quản lý vật tư đã hết hạn. Bấm "Đăng nhập IAM" bên dưới rồi thử lại.',
      };
    }
    if (r.ok && r.value && r.value.sessionExpired) {
      if (didFoxBootstrap) {
        return {
          status: 'iam_expired',
          mode: 'live',
          loginUrl: FOX_ERP_HOME_URL,
          message:
            'Phiên Quản lý vật tư NextGen báo hết hạn. Hãy bấm "Đăng nhập IAM" trên Fox-ERP rồi thử lại.',
        };
      }
      didFoxBootstrap = true;
      const foxRes = await bootstrapNextGenViaFoxErpAndroid('equipment', {
        onProgress: notifyStatus,
      });
      if (!foxRes.ok) {
        return {
          status: foxRes.status === 'needs_login' ? 'iam_expired' : 'error',
          mode: 'live',
          loginUrl: foxRes.loginUrl || FOX_ERP_HOME_URL,
          message:
            foxRes.error ||
            'Phiên Quản lý vật tư NextGen đã hết hạn. Bấm "Đăng nhập IAM" trên Fox-ERP rồi thử lại.',
        };
      }
      readyDeadline = Date.now() + 8500;
      continue;
    }
    if (r.ok && r.value && (r.value.hasDebtTab || r.value.hasReportMenuBtn)) {
      st = r.value;
      break;
    }
    await sleep(280);
  }
  if (!st) {
    return {
      status: 'error',
      mode: 'live',
      message: 'Trang Quản lý vật tư chưa tải xong menu Blazor. Bấm Thử lại sau vài giây.',
    };
  }

  if (!st.hasDebtTab) {
    notifyStatus('Đang tự mở Báo cáo → Báo cáo nợ…');
    const mBtn = await evalEquipDom('window.__riEquipDom.clickReportMenuBtn()');
    if (!mBtn.ok || !mBtn.value || !mBtn.value.ok) {
      return {
        status: 'error',
        mode: 'live',
        message: 'Không tìm thấy menu "Báo cáo" trên Quản lý vật tư.',
      };
    }
    let clickedDebtItem = false;
    const menuDeadline = Date.now() + 2500;
    while (Date.now() < menuDeadline) {
      await sleep(220);
      const dItem = await evalEquipDom('window.__riEquipDom.clickDebtReportItem()');
      if (dItem.ok && dItem.value && dItem.value.ok) {
        clickedDebtItem = true;
        break;
      }
    }
    if (!clickedDebtItem) {
      return {
        status: 'error',
        mode: 'live',
        message: 'Không mở được mục "Báo cáo nợ" trong menu Báo cáo.',
      };
    }

    const tabOpenDeadline = Date.now() + 6500;
    while (Date.now() < tabOpenDeadline) {
      await sleep(250);
      const r = await evalEquipDom('window.__riEquipDom.inspectState()');
      if (r.ok && r.value && r.value.hasDebtTab) {
        st = r.value;
        break;
      }
    }
  }

  if (!st.hasDebtTab) {
    return {
      status: 'error',
      mode: 'live',
      message: 'Chưa mở được trang Báo cáo nợ trên NextGen.',
    };
  }

  if (!st.isDebtTabActive) {
    notifyStatus('Đang chuyển sang tab Tồn công nợ theo NV…');
    await evalEquipDom('window.__riEquipDom.clickDebtTab()');
    await sleep(700);
    const r = await evalEquipDom('window.__riEquipDom.inspectState()');
    if (r.ok && r.value) st = r.value;
  }

  const filterToUse = activeFilter || getEffectiveEquipmentDebtFilter();
  if (forceApplyFilter || st.realRowCount === 0 || st.materialCount === 0) {
    const fs = st.filterState || {};
    if (forceApplyFilter || fs.missingRequired) {
      notifyStatus('Đang chọn Vùng cố định…');
      const r1 = await selectAndroidEquipmentFilterOption('region', filterToUse.region, {
        waitNextKind: 'province',
      });
      if (!r1.ok) {
        return {
          status: 'needs_report_loaded',
          mode: 'live',
          hasDebtTab: true,
          isDebtTabActive: true,
          hasViewListBtn: true,
          filterMissing: true,
          message: `${r1.error} Hãy chọn lại bộ lọc cố định bên dưới.`,
        };
      }

      notifyStatus('Đang chọn Tỉnh thành cố định…');
      const r2 = await selectAndroidEquipmentFilterOption('province', filterToUse.province, {
        waitNextKind: 'partner',
      });
      if (!r2.ok) {
        return {
          status: 'needs_report_loaded',
          mode: 'live',
          hasDebtTab: true,
          isDebtTabActive: true,
          hasViewListBtn: true,
          filterMissing: true,
          message: `${r2.error} Hãy chọn lại bộ lọc cố định bên dưới.`,
        };
      }

      notifyStatus('Đang chọn Đối tác cố định…');
      const r3 = await selectAndroidEquipmentFilterOption('partner', filterToUse.partner);
      if (!r3.ok) {
        return {
          status: 'needs_report_loaded',
          mode: 'live',
          hasDebtTab: true,
          isDebtTabActive: true,
          hasViewListBtn: true,
          filterMissing: true,
          message: `${r3.error} Hãy chọn lại bộ lọc cố định bên dưới.`,
        };
      }
    }

    notifyStatus('Đang bấm "Xem danh sách" & chờ bảng tải…');
    await evalEquipDom('window.__riEquipDom.clickViewList()');
    let loaded = false;
    const loadDeadline = Date.now() + 22000;
    while (Date.now() < loadDeadline) {
      await sleep(350);
      const r = await evalEquipDom('window.__riEquipDom.inspectState()');
      if (r.ok && r.value && r.value.realRowCount > 0 && r.value.materialCount > 0) {
        st = r.value;
        loaded = true;
        await sleep(200);
        break;
      }
    }
    if (!loaded) {
      return {
        status: 'needs_report_loaded',
        mode: 'live',
        hasDebtTab: true,
        isDebtTabActive: true,
        hasViewListBtn: true,
        filterMissing: false,
        message:
          'Đã bấm "Xem danh sách" nhưng bảng chưa trả dữ liệu kịp. Bấm Đọc lại dữ liệu để thử tiếp.',
      };
    }
  }

  if (st.gridSnap && st.gridSnap.totalPages > 1) {
    const bumpRes = await evalEquipDom('window.__riEquipDom.bumpMaxPageSize()');
    if (bumpRes.ok && bumpRes.value && bumpRes.value.changed && bumpRes.value.prevSnap) {
      notifyStatus('Đang mở rộng 100 KTV/trang để gom nhanh…');
      await waitForAndroidEquipmentGridChange(bumpRes.value.prevSnap, {
        mode: 'pagesize',
        targetPageSize: bumpRes.value.targetSize || 100,
        timeoutMs: Math.max(waitMs, 6500),
      });
    }
  }

  const postBump = await evalEquipDom('window.__riEquipDom.inspectState()');
  if (postBump.ok && postBump.value && postBump.value.gridSnap && postBump.value.gridSnap.currentPage > 1) {
    const firstRes = await evalEquipDom('window.__riEquipDom.clickFirstPage()');
    if (firstRes.ok && firstRes.value && firstRes.value.ok && firstRes.value.prevSnap) {
      await waitForAndroidEquipmentGridChange(firstRes.value.prevSnap, {
        mode: 'page',
        timeoutMs: waitMs,
      });
    }
  }

  let columnsInfo = null;
  let lastPager = { currentPage: 1, totalPages: 1, totalItems: 0 };
  const staffMap = new Map();
  let pagesScanned = 0;

  for (let step = 0; step < maxPages; step += 1) {
    const pageRes = await evalEquipDom(
      `window.__riEquipDom.readCurrentPage(${columnsInfo ? 'false' : 'true'})`
    );
    if (!pageRes.ok || !pageRes.value) break;
    const { pagerInfo, columnsInfo: cols, pageRows } = pageRes.value;
    if (!columnsInfo && cols) {
      columnsInfo = cols;
    }
    if (pagerInfo) {
      lastPager = pagerInfo;
    }
    for (const row of pageRows || []) {
      if (row && row.staff) {
        staffMap.set(row.staff, row);
      }
    }
    pagesScanned += 1;

    if (typeof onProgress === 'function') {
      onProgress({
        currentPage: lastPager.currentPage,
        totalPages: lastPager.totalPages,
        collectedStaff: staffMap.size,
        totalItems: lastPager.totalItems,
      });
    }

    if (lastPager.currentPage >= lastPager.totalPages) {
      break;
    }

    const nextClick = await evalEquipDom('window.__riEquipDom.clickNextPage()');
    if (!nextClick.ok || !nextClick.value || !nextClick.value.ok || !nextClick.value.prevSnap) {
      break;
    }
    const changed = await waitForAndroidEquipmentGridChange(nextClick.value.prevSnap, {
      mode: 'page',
      timeoutMs: waitMs,
    });
    if (!changed) {
      break;
    }
  }

  const finalInspect = await evalEquipDom('window.__riEquipDom.inspectState()');
  const fsEnd = (finalInspect.ok && finalInspect.value && finalInspect.value.filterState) || {};
  const currentFilter = {
    region: fsEnd.region || filterToUse.region,
    province: fsEnd.province || filterToUse.province,
    partner: fsEnd.partner || filterToUse.partner,
  };

  const finalMaterials = (columnsInfo && columnsInfo.materials) || [];
  const dataset = buildEquipmentDebtDataset(finalMaterials, Array.from(staffMap.values()), {
    pagesScanned,
    totalPages: lastPager.totalPages,
    expectedItems: lastPager.totalItems,
  });

  return {
    status: 'ok',
    mode: 'live',
    dataset,
    currentFilter,
  };
}

export async function tryLoadEquipmentDebtViaDesktopBridge(ctx = {}) {
  const storageAdapter = ctx.storageAdapter || null;
  const hasGmBridge =
    typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
  if (!storageAdapter && !hasGmBridge) {
    return null;
  }

  const reqId = `eqb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const activeFilter = ctx.activeFilter || getEffectiveEquipmentDebtFilter(storageAdapter);
  setState(STORAGE_KEYS.EQUIP_BRIDGE_RES, null, storageAdapter);
  setState(
    STORAGE_KEYS.EQUIP_BRIDGE_REQ,
    {
      reqId,
      activeFilter,
      forceApplyFilter: Boolean(ctx.forceApplyFilter),
      ts: Date.now(),
    },
    storageAdapter
  );

  const ackTimeoutMs = Math.max(400, Number(ctx.bridgeAckMs) || 1600);
  const fullTimeoutMs = Math.max(ackTimeoutMs + 1000, Number(ctx.bridgeTimeoutMs) || 32000);
  const startedAt = Date.now();
  let acked = false;

  while (true) {
    const elapsed = Date.now() - startedAt;
    if (!acked && elapsed > ackTimeoutMs) {
      setState(STORAGE_KEYS.EQUIP_BRIDGE_REQ, null, storageAdapter);
      return null;
    }
    if (elapsed > fullTimeoutMs) {
      setState(STORAGE_KEYS.EQUIP_BRIDGE_REQ, null, storageAdapter);
      return null;
    }

    await sleep(180);
    const res = getState(STORAGE_KEYS.EQUIP_BRIDGE_RES, null, storageAdapter);
    if (!res || typeof res !== 'object' || res.reqId !== reqId) {
      continue;
    }

    acked = true;
    if (res.status === 'working') {
      if (typeof ctx.onProgress === 'function' && res.progress) {
        ctx.onProgress(res.progress);
      }
      continue;
    }

    setState(STORAGE_KEYS.EQUIP_BRIDGE_REQ, null, storageAdapter);
    setState(STORAGE_KEYS.EQUIP_BRIDGE_RES, null, storageAdapter);

    if (res.status === 'ok' && res.dataset) {
      return {
        status: 'ok',
        mode: 'live',
        dataset: res.dataset,
        currentFilter: res.currentFilter || activeFilter,
        viaBridge: true,
      };
    }

    if (res.status === 'nextgen_session_expired') {
      return {
        status: 'nextgen_session_expired',
        mode: 'live',
        foxErpUrl: FOX_ERP_HOME_URL,
        message:
          res.message ||
          'Tab Quản lý vật tư đang mở đã hết phiên NextGen. Bấm nút bên dưới để cấp lại phiên qua Fox-ERP.',
      };
    }

    return null;
  }
}

export async function handleEquipmentDebtDesktopBridgeRequest(
  doc,
  req,
  { storageAdapter = null } = {}
) {
  if (!doc || !req || !req.reqId) return false;
  const writeRes = (payload) =>
    setState(STORAGE_KEYS.EQUIP_BRIDGE_RES, { reqId: req.reqId, ...payload }, storageAdapter);

  if (isNextGenSessionExpiredDocument(doc)) {
    writeRes({
      status: 'nextgen_session_expired',
      message: 'Tab Quản lý vật tư đang mở đã hết phiên NextGen.',
    });
    return false;
  }

  const filterToUse = req.activeFilter || getEffectiveEquipmentDebtFilter(storageAdapter);
  writeRes({
    status: 'working',
    progress: { phaseText: 'Đang đọc trên tab Quản lý vật tư đang mở…' },
  });

  try {
    let ctrls = findEquipmentDebtPageControls(doc);
    if (!ctrls.hasDebtTab && findEquipmentReportMenuBtn(doc)) {
      writeRes({ status: 'working', progress: { phaseText: 'Đang tự mở Báo cáo → Báo cáo nợ…' } });
      const mRes = await triggerEquipmentOpenDebtReportMenu(doc);
      if (mRes.ok) {
        await waitForEquipmentDebtTabOpen(doc, { timeoutMs: 4500 });
        ctrls = findEquipmentDebtPageControls(doc);
      }
    }

    if (ctrls.hasDebtTab && !ctrls.isDebtTabActive) {
      writeRes({ status: 'working', progress: { phaseText: 'Đang chuyển tab Tồn công nợ theo NV…' } });
      triggerEquipmentDebtTab(doc);
      await sleep(700);
      ctrls = findEquipmentDebtPageControls(doc);
    }

    const table = ctrls.grid ? findEquipmentTableInGrid(ctrls.grid) : null;
    const realRows = getEquipmentRealBodyRows(table);
    const cols = table ? parseEquipmentDebtColumns(table) : { materials: [] };
    const filterState = readEquipmentFilterState(doc);

    if (
      req.forceApplyFilter ||
      realRows.length === 0 ||
      cols.materials.length === 0
    ) {
      if (req.forceApplyFilter || filterState.missingRequired) {
        const aRes = await applyEquipmentDebtFilterToPage(doc, filterToUse, {
          onProgress: (m) => writeRes({ status: 'working', progress: { phaseText: m } }),
        });
        if (!aRes.ok) {
          writeRes({ status: 'error', message: aRes.error });
          return false;
        }
      }
      if (ctrls.viewListBtn) {
        writeRes({
          status: 'working',
          progress: { phaseText: 'Đang bấm "Xem danh sách" & chờ bảng tải…' },
        });
        triggerEquipmentDebtViewList(doc);
        await waitForEquipmentReportLoad(doc, { timeoutMs: 20000 });
      }
    }

    const collected = await collectEquipmentDebtFromDocument(doc, {
      waitMs: 6500,
      onProgress: (p) => writeRes({ status: 'working', progress: p }),
    });
    if (collected.status === 'ok' && collected.dataset) {
      const endFilter = readEquipmentFilterState(doc);
      writeRes({
        status: 'ok',
        dataset: collected.dataset,
        currentFilter: {
          region: endFilter.region || filterToUse.region,
          province: endFilter.province || filterToUse.province,
          partner: endFilter.partner || filterToUse.partner,
        },
      });
      return true;
    }
    writeRes({ status: 'error', message: collected.message || 'Chưa đọc được bảng tồn nợ.' });
    return false;
  } catch (err) {
    writeRes({
      status: 'error',
      message: err && err.message ? err.message : 'Lỗi đọc dữ liệu qua cầu nối tab.',
    });
    return false;
  }
}

export async function loadEquipmentDebtContext(ctx = {}) {
  if (!isUserscriptEnv() || ctx.forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      dataset: buildDemoEquipmentDebtDataset(),
    };
  }

  const loc = ctx.pageLocation || null;
  const doc = ctx.pageDocument || null;

  if ((!isEquipmentPortalLocation(loc) || !doc) && canControlAndroidPortal()) {
    return loadEquipmentDebtViaAndroidPortal({
      activeFilter: ctx.activeFilter || getEffectiveEquipmentDebtFilter(),
      forceApplyFilter: Boolean(ctx.forceApplyFilter),
      onProgress: ctx.onProgress || null,
      maxPages: ctx.maxPages || 30,
      waitMs: ctx.waitMs || 6500,
    });
  }

  if (!isEquipmentPortalLocation(loc) || !doc) {
    if (!ctx.skipDesktopBridge) {
      const bridged = await tryLoadEquipmentDebtViaDesktopBridge(ctx);
      if (bridged) {
        return bridged;
      }
    }
    return {
      status: 'needs_equipment_page',
      mode: 'live',
      url: EQUIPMENT_ENDPOINTS.base,
      foxErpUrl: FOX_ERP_HOME_URL,
      message:
        'Chưa có tab Quản lý vật tư đang mở hợp lệ. Bấm nút bên dưới để mở qua Fox-ERP (tự cấp phiên đăng nhập và tự tải tồn nợ KTV).',
    };
  }

  if (isNextGenSessionExpiredDocument(doc)) {
    return {
      status: 'nextgen_session_expired',
      mode: 'live',
      foxErpUrl: FOX_ERP_HOME_URL,
      message:
        'Phiên Quản lý vật tư (NextGen) đã hết hạn do mở link ngoài hoặc hết giờ. Bấm "Cấp lại phiên qua Fox-ERP" bên dưới để mở lại đúng luồng và tự tải tồn nợ.',
    };
  }

  const ctrls = findEquipmentDebtPageControls(doc);
  const table = ctrls.grid ? findEquipmentTableInGrid(ctrls.grid) : null;
  const realRows = getEquipmentRealBodyRows(table);
  const columns = table ? parseEquipmentDebtColumns(table) : { materials: [] };
  const filterState = readEquipmentFilterState(doc);
  const currentFilter = {
    region: filterState.region,
    province: filterState.province,
    partner: filterState.partner,
  };

  if (
    !ctrls.hasDebtTab ||
    !ctrls.isDebtTabActive ||
    !ctrls.grid ||
    !table ||
    realRows.length === 0 ||
    columns.materials.length === 0
  ) {
    const hasReportMenuBtn = Boolean(findEquipmentReportMenuBtn(doc));
    const regionOptions = readEquipmentFilterOptions(doc, 'region').options;
    let message =
      'Bạn đang ở màn hình khác trên Quản lý vật tư (chưa mở Báo cáo → Báo cáo nợ). Bấm nút bên dưới để mở đúng trang Báo cáo nợ.';
    if (ctrls.hasDebtTab && !ctrls.isDebtTabActive) {
      message = 'Đang ở Báo cáo nợ nhưng chưa chọn tab "Tồn công nợ theo NV". Bấm chuyển tab bên dưới.';
    } else if (ctrls.hasDebtTab && filterState.missingRequired) {
      message =
        'Chọn Vùng / Tỉnh thành / Đối tác 1 lần bên dưới — Remote Inside sẽ lưu cố định và tự chọn ở những lần sau.';
    } else if (ctrls.hasDebtTab && ctrls.viewListBtn) {
      message =
        'Bảng "Tồn công nợ theo NV" chưa có dữ liệu. Bấm nút bên dưới để chạy "Xem danh sách" và gom KTV.';
    }

    return {
      status: 'needs_report_loaded',
      mode: 'live',
      hasDebtTab: ctrls.hasDebtTab,
      isDebtTabActive: ctrls.isDebtTabActive,
      hasViewListBtn: Boolean(ctrls.viewListBtn),
      hasReportMenuBtn,
      filterMissing: filterState.missingRequired,
      currentFilter,
      regionOptions,
      message,
    };
  }

  const collected = await collectEquipmentDebtFromDocument(doc, {
    onProgress: ctx.onProgress,
    maxPages: ctx.maxPages || 30,
    waitMs: ctx.waitMs || 5500,
  });
  return {
    ...collected,
    currentFilter,
  };
}

// ============================================================================
// Partner Portal — Vật tư tạm ứng KTV (100% chỉ đọc, cookie SSO + JSON POST)
// ============================================================================

/**
 * Bỏ dấu tiếng Việt và đưa về chữ thường để tìm kiếm / phân loại linh hoạt.
 */
export function partnerEquipFoldText(raw) {
  const text = cleanEquipmentText(raw);
  if (!text) return '';
  try {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase();
  } catch {
    return text.toLowerCase();
  }
}

async function postPartnerEquipJson(
  url,
  bodyObj = null,
  { timeout = 15000, loginUrl = PARTNER_EQUIP_ENDPOINTS.monitor } = {}
) {
  const headers = {
    Accept: 'application/json',
  };
  let data = null;
  if (bodyObj !== null && bodyObj !== undefined) {
    headers['Content-Type'] = 'application/json';
    data = JSON.stringify(bodyObj);
  }

  const res = await requestPortal({
    url,
    method: 'POST',
    headers,
    data,
    timeout,
  });

  if (res.error === 'NETWORK_ERROR' || res.error === 'TIMEOUT' || res.status === 0) {
    return {
      status: 'offline',
      isTimeout: res.error === 'TIMEOUT',
      errorCode: res.error || '',
      message: 'Không kết nối được tới Partner Portal. Hãy kiểm tra lại VPN công ty.',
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
      message: iamCheck.reason || 'Phiên đăng nhập Partner Portal chưa sẵn sàng hoặc đã hết hạn.',
      loginUrl,
    };
  }

  const rawText = String(res.responseText || '').trim();
  if (rawText.startsWith('<')) {
    return {
      status: 'iam_expired',
      httpStatus: Number(res.status || 0),
      message: 'Partner trả về trang đăng nhập thay vì dữ liệu JSON. Vui lòng đăng nhập lại Partner.',
      loginUrl,
    };
  }

  const httpStatus = Number(res.status || 0);
  const isHttp2xx = httpStatus >= 200 && httpStatus < 300;
  let json = null;
  try {
    json = rawText ? JSON.parse(rawText) : null;
  } catch {
    json = null;
  }
  const hasJsonObj = Boolean(json && typeof json === 'object');

  if (!isHttp2xx) {
    const serverMsg =
      hasJsonObj && !Array.isArray(json)
        ? ticketSafetySanitizeServerMessage(json.Message || json.message || json.error || '', '')
        : '';
    return {
      status: 'error',
      httpStatus,
      json: hasJsonObj ? json : null,
      message: serverMsg || `Máy chủ Partner trả về lỗi HTTP ${httpStatus}.`,
      loginUrl,
    };
  }

  if (!rawText) {
    return {
      status: 'error',
      httpStatus,
      json: null,
      message: `Partner trả về phản hồi rỗng (HTTP ${httpStatus}).`,
      loginUrl,
    };
  }

  if (!hasJsonObj) {
    return {
      status: 'error',
      httpStatus,
      json: null,
      message: `Partner trả về dữ liệu không đúng JSON (HTTP ${httpStatus}).`,
      loginUrl,
    };
  }

  return {
    status: 'ok',
    httpStatus,
    json,
    rawText,
    loginUrl,
  };
}

async function warmupAndRetryPartnerEquipJson(url, bodyObj = null, opts = {}) {
  const first = await postPartnerEquipJson(url, bodyObj, opts);
  if (first.status !== 'iam_expired') {
    return first;
  }
  const warmupUrl = opts.loginUrl || PARTNER_EQUIP_ENDPOINTS.monitor;
  if (canWarmPortalSession()) {
    await warmPortalSession(warmupUrl, { timeout: 12000 });
  } else {
    await requestPortal({ url: warmupUrl, method: 'GET', timeout: 10000 });
  }
  return postPartnerEquipJson(url, bodyObj, opts);
}

function evaluatePartnerEquipEnvelope(res, fallbackMessage, { requirePositiveFlag = true, requireData = true } = {}) {
  if (!res || res.status !== 'ok') {
    return {
      ok: false,
      status: (res && res.status) || 'error',
      message: (res && res.message) || fallbackMessage,
      loginUrl: (res && res.loginUrl) || PARTNER_EQUIP_ENDPOINTS.monitor,
    };
  }
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    fallbackMessage,
    requirePositiveFlag,
    requireData,
  });
  if (!env.ok) {
    const serverMsg =
      res.json && !Array.isArray(res.json)
        ? ticketSafetySanitizeServerMessage(res.json.Message || res.json.message || '', '')
        : '';
    return {
      ok: false,
      status: env.status || 'error',
      message: serverMsg || env.message || fallbackMessage,
      loginUrl: env.loginUrl || res.loginUrl || PARTNER_EQUIP_ENDPOINTS.monitor,
    };
  }
  return { ok: true, data: env.data, json: env.json };
}

function partnerToSafePositiveInt(val) {
  const n = Number(val);
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

/**
 * Chuẩn hóa phạm vi Khu vực / Đối tác / Khối từ getUserInfo và getPartnersBlocksByLocation.
 */
export function normalizePartnerEquipScope(userInfoData = {}, partnerBlocksData = {}) {
  const uInfoRaw = (userInfoData && userInfoData.Info) || userInfoData || {};
  const permsRaw = (userInfoData && userInfoData.Permissions) || {};
  const userInfo = {
    userName: cleanEquipmentText(uInfoRaw.UserName || uInfoRaw.InsideAccount || ''),
    userNameId: partnerToSafePositiveInt(uInfoRaw.UserNameID || uInfoRaw.UserId),
    locationId: partnerToSafePositiveInt(uInfoRaw.LocationId),
    staffId: cleanEquipmentText(uInfoRaw.StaffId || uInfoRaw.EmpCode || ''),
    subParentDesc: cleanEquipmentText(uInfoRaw.SubParentDesc || ''),
  };

  const locMap = new Map();
  const rawLocations = Array.isArray(permsRaw.Locations) ? permsRaw.Locations : [];
  for (const l of rawLocations) {
    if (!l || typeof l !== 'object') continue;
    const locationId = partnerToSafePositiveInt(l.LocationId || l.Id);
    if (!locationId || locMap.has(locationId)) continue;
    locMap.set(locationId, {
      locationId,
      name: cleanEquipmentText(l.LocationNameVn || l.SubParentDescVn || l.SubParentDesc || l.Code || `KV #${locationId}`),
      code: cleanEquipmentText(l.Code || ''),
      parent: partnerToSafePositiveInt(l.Parent),
    });
  }

  const rawPartners = Array.isArray(partnerBlocksData && partnerBlocksData.Partners)
    ? partnerBlocksData.Partners
    : [];
  const hasOwnerType1 = rawPartners.some((p) => p && Number(p.OwnerType) === 1);
  const partnerSource = hasOwnerType1
    ? rawPartners.filter((p) => p && Number(p.OwnerType) === 1)
    : rawPartners;

  const partnerMap = new Map();
  const partners = [];
  for (const p of partnerSource) {
    if (!p || typeof p !== 'object') continue;
    const partnerId = partnerToSafePositiveInt(p.Partner !== undefined ? p.Partner : p.PartnerId || p.Id);
    if (!partnerId) continue;
    const locationId = partnerToSafePositiveInt(p.LocationId);
    const dedupeKey = `${locationId}:${partnerId}`;
    if (partnerMap.has(dedupeKey)) continue;
    const name = cleanEquipmentText(p.InfdivName || p.SubParentDesc || p.Code || `Đối tác #${partnerId}`);
    const entry = {
      partnerId,
      locationId,
      code: cleanEquipmentText(p.Code || ''),
      name,
      supporter: cleanEquipmentText(p.Supporter || ''),
      orderBy: Number.isFinite(Number(p.OrderBy)) ? Number(p.OrderBy) : 9999,
      isSo: Boolean(p.IsSO),
    };
    partnerMap.set(dedupeKey, entry);
    partners.push(entry);
    if (locationId && !locMap.has(locationId)) {
      locMap.set(locationId, {
        locationId,
        name: `Khu vực #${locationId}`,
        code: '',
        parent: 0,
      });
    }
  }
  partners.sort((a, b) => a.orderBy - b.orderBy || a.name.localeCompare(b.name, 'vi'));

  const rawBlocks = Array.isArray(partnerBlocksData && partnerBlocksData.Blocks)
    ? partnerBlocksData.Blocks
    : [];
  const blockMap = new Map();
  const blocks = [];
  for (const b of rawBlocks) {
    if (!b || typeof b !== 'object') continue;
    const blockId = partnerToSafePositiveInt(b.Id !== undefined ? b.Id : b.BlockId);
    const partnerId = partnerToSafePositiveInt(b.PartnerId);
    if (!blockId) continue;
    const dedupeKey = `${partnerId}:${blockId}`;
    if (blockMap.has(dedupeKey)) continue;
    const entry = {
      blockId,
      partnerId,
      locationId: partnerToSafePositiveInt(b.LocationId),
      name: cleanEquipmentText(b.SubName || b.BlockName || b.InfdivName || `Khối #${blockId}`),
      deptId: partnerToSafePositiveInt(b.DeptId),
    };
    blockMap.set(dedupeKey, entry);
    blocks.push(entry);
  }
  blocks.sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  const rawEmployees = Array.isArray(partnerBlocksData && partnerBlocksData.Employees)
    ? partnerBlocksData.Employees
    : [];
  const fallbackEmployees = [];
  for (const e of rawEmployees) {
    if (!e || typeof e !== 'object') continue;
    const insideAccount = cleanEquipmentText(e.InsideAccount || e.UserName || e.EmpAccount || '');
    if (!insideAccount) continue;
    fallbackEmployees.push({
      insideAccount,
      empCode: cleanEquipmentText(e.EmpCode || e.StaffCode || ''),
      fullName: cleanEquipmentText(e.FullName || e.EmpName || e.Name || ''),
      partnerId: partnerToSafePositiveInt(e.PartnerId),
      blockId: partnerToSafePositiveInt(e.BlockId),
    });
  }

  const locations = Array.from(locMap.values()).sort((a, b) => a.locationId - b.locationId);
  return {
    userInfo,
    locations,
    partners,
    blocks,
    fallbackEmployees,
  };
}

/**
 * Chọn Location / Partner / Block mặc định hợp lệ từ tùy chọn đã lưu hoặc ngữ cảnh đăng nhập.
 */
export function resolvePartnerEquipDefaultScope(scope, savedPref = null) {
  const safeScope = scope || { userInfo: {}, locations: [], partners: [], blocks: [] };
  const locations = Array.isArray(safeScope.locations) ? safeScope.locations : [];
  const partners = Array.isArray(safeScope.partners) ? safeScope.partners : [];
  const blocks = Array.isArray(safeScope.blocks) ? safeScope.blocks : [];

  const prefLocId = partnerToSafePositiveInt(savedPref && savedPref.locationId);
  const userLocId = partnerToSafePositiveInt(safeScope.userInfo && safeScope.userInfo.locationId);
  const hasLoc = (id) => id > 0 && locations.some((l) => l.locationId === id);

  let locationId = 0;
  if (hasLoc(prefLocId)) {
    locationId = prefLocId;
  } else if (hasLoc(userLocId)) {
    locationId = userLocId;
  } else {
    const locWithPartners = locations.find((l) => partners.some((p) => p.locationId === l.locationId));
    locationId = locWithPartners
      ? locWithPartners.locationId
      : locations[0]
      ? locations[0].locationId
      : 0;
  }

  const partnersForLoc = partners.filter((p) => !locationId || !p.locationId || p.locationId === locationId);
  const availablePartners = partnersForLoc.length > 0 ? partnersForLoc : partners;

  const prefPartnerId = partnerToSafePositiveInt(savedPref && savedPref.partnerId);
  const partnerId = availablePartners.some((p) => p.partnerId === prefPartnerId)
    ? prefPartnerId
    : availablePartners[0]
    ? availablePartners[0].partnerId
    : 0;

  const blocksForPartner = blocks.filter(
    (b) => (!partnerId || b.partnerId === partnerId) && (!locationId || !b.locationId || b.locationId === locationId)
  );
  const availableBlocks =
    blocksForPartner.length > 0
      ? blocksForPartner
      : blocks.filter((b) => !partnerId || b.partnerId === partnerId);

  const prefBlockId = partnerToSafePositiveInt(savedPref && savedPref.blockId);
  const blockId =
    prefBlockId > 0 && availableBlocks.some((b) => b.blockId === prefBlockId) ? prefBlockId : 0;

  const blockIds =
    blockId > 0
      ? [blockId]
      : availableBlocks.map((b) => b.blockId).filter((id) => id > 0);

  return {
    locationId,
    partnerId,
    blockId,
    availablePartners,
    availableBlocks,
    blockIds,
  };
}

/**
 * Chuẩn hóa danh sách KTV từ getEmployeeBacklogs (kèm làm giàu EmpCode từ Employees dự phòng).
 */
export function normalizePartnerEquipRoster(backlogsData = {}, fallbackEmployees = []) {
  const resources = Array.isArray(backlogsData && backlogsData.Resources) ? backlogsData.Resources : [];
  const empLookup = new Map();
  for (const e of Array.isArray(fallbackEmployees) ? fallbackEmployees : []) {
    if (!e || !e.insideAccount) continue;
    empLookup.set(e.insideAccount.toLowerCase(), e);
  }

  const dedupe = new Map();
  for (const r of resources) {
    if (!r || typeof r !== 'object') continue;
    const insideAccount = cleanEquipmentText(r.InsideAccount || r.EmpAccount || r.UserName || '');
    if (!insideAccount) continue;
    const key = insideAccount.toLowerCase();
    const extra = empLookup.get(key) || null;
    const empCode = cleanEquipmentText(r.EmpCode || r.StaffCode || (extra && extra.empCode) || '');
    const fullName = cleanEquipmentText(r.FullName || r.EmpName || (extra && extra.fullName) || '');
    const statusRaw = cleanEquipmentText(r.Status || '').toUpperCase();
    const status = statusRaw === 'ON' || statusRaw === 'OFF' ? statusRaw : statusRaw || 'ON';
    const candidate = {
      id: partnerToSafePositiveInt(r.Id),
      insideAccount,
      empCode,
      fullName,
      status,
      positionDesc: cleanEquipmentText(r.PositionDesc || ''),
      partnerId: partnerToSafePositiveInt(r.PartnerId),
      blockId: partnerToSafePositiveInt(r.BlockId),
      blockName: cleanEquipmentText(r.BlockName || ''),
    };

    const existing = dedupe.get(key);
    if (!existing) {
      dedupe.set(key, candidate);
    } else {
      const existingScore = (existing.status === 'ON' ? 2 : 0) + (existing.empCode ? 1 : 0);
      const nextScore = (candidate.status === 'ON' ? 2 : 0) + (candidate.empCode ? 1 : 0);
      if (nextScore > existingScore) {
        dedupe.set(key, candidate);
      }
    }
  }

  return Array.from(dedupe.values()).sort((a, b) => {
    const aOn = a.status === 'ON' ? 0 : 1;
    const bOn = b.status === 'ON' ? 0 : 1;
    if (aOn !== bOn) return aOn - bOn;
    return a.insideAccount.localeCompare(b.insideAccount, 'vi');
  });
}

/**
 * Tìm KTV khớp trong roster Partner từ chuỗi tên/account ở NextGen hoặc người dùng nhập.
 */
export function matchPartnerEquipStaff(roster = [], rawStaffText = '') {
  const list = Array.isArray(roster) ? roster : [];
  const clean = cleanEquipmentText(rawStaffText);
  if (!clean || list.length === 0) return null;

  const lower = clean.toLowerCase();
  const exact = list.find((s) => s.insideAccount.toLowerCase() === lower);
  if (exact) return exact;

  const parenMatches = clean.match(/\(([^)]+)\)/g) || [];
  for (const rawParen of parenMatches) {
    const inner = cleanEquipmentText(rawParen.slice(1, -1)).toLowerCase();
    const hit = list.find((s) => s.insideAccount.toLowerCase() === inner);
    if (hit) return hit;
  }

  const tokens = clean.split(/[\s\-|/(),;:]+/).map((t) => t.trim().toLowerCase()).filter(Boolean);
  for (const tok of tokens) {
    const byAcc = list.find((s) => s.insideAccount.toLowerCase() === tok);
    if (byAcc) return byAcc;
  }

  const byCode = list.find((s) => s.empCode && s.empCode.toLowerCase() === lower);
  if (byCode) return byCode;

  return (
    list.find((s) => {
      const acc = s.insideAccount.toLowerCase();
      const name = (s.fullName || '').toLowerCase();
      return acc.includes(lower) || lower.includes(acc) || (name && name.includes(lower));
    }) || null
  );
}

/**
 * Phân loại Tình trạng thiết bị (Hàng mới / Hàng tái sử dụng / Khác).
 */
export function classifyPartnerEquipCondition(statusDesc) {
  const raw = cleanEquipmentText(statusDesc);
  const folded = partnerEquipFoldText(raw);
  if (!folded) return 'other';
  if (/tai su dung|\btsd\b|thu hoi|reused|\bcu\b/.test(folded)) {
    return 'reused';
  }
  if (/hang moi|\bmoi\b|\bnew\b/.test(folded)) {
    return 'new';
  }
  return 'other';
}

/**
 * Phân loại Tình trạng sử dụng (Khả dụng vs Đã sử dụng / Chờ hoàn ứng) theo đúng quy tắc Partner SPA.
 */
export function classifyPartnerEquipUsage(statusUse, statusUseDesc) {
  const hasExplicitNum =
    statusUse !== null &&
    statusUse !== undefined &&
    statusUse !== '' &&
    typeof statusUse !== 'boolean';
  const parsed = hasExplicitNum ? Number(statusUse) : 0;
  const useCode = Number.isFinite(parsed) ? parsed : 0;
  const rawDesc = cleanEquipmentText(statusUseDesc);
  const folded = partnerEquipFoldText(rawDesc);

  const isUsedOrPending =
    useCode === 1 ||
    useCode > 0 ||
    /da su dung|cho hoan|hoan ung/.test(folded);
  const isAvailable = !isUsedOrPending;
  const useLabel = rawDesc || (isUsedOrPending ? 'Đã sử dụng / Chờ hoàn ứng' : 'Khả dụng');

  return {
    useCode,
    isAvailable,
    isUsedOrPending,
    useKey: isUsedOrPending ? 'used_pending' : 'available',
    useLabel,
  };
}

/**
 * Ghép EquipmentMacs vào Equipments theo EquipmentId, sắp xếp IsMac giảm dần và tính tổng hợp.
 */
export function normalizePartnerEmployeeEquipmentDebt(
  rawData = {},
  { empAccount = '', empCode = '', blockName = '' } = {}
) {
  const eqRaw = Array.isArray(rawData && rawData.Equipments) ? rawData.Equipments : [];
  const macRaw = Array.isArray(rawData && rawData.EquipmentMacs) ? rawData.EquipmentMacs : [];

  const macByEqId = new Map();
  for (const m of macRaw) {
    if (!m || typeof m !== 'object') continue;
    const equipmentId = Number(m.EquipmentId || 0);
    const mac = cleanEquipmentText(m.Mac || m.MAC || m.Serial || '');
    const statusDescRaw = cleanEquipmentText(m.EquipmentStatusDesc || '');
    const conditionKey = classifyPartnerEquipCondition(statusDescRaw);
    const usage = classifyPartnerEquipUsage(m.EquipmentStatusUse, m.EquipmentStatusUseDesc);
    const rawContract = cleanEquipmentText(m.Contract || '');
    const contract = rawContract === '-' ? '' : rawContract;
    const normMac = {
      equipmentId,
      mac: mac || '-',
      statusDesc: statusDescRaw || '-',
      conditionKey,
      useCode: usage.useCode,
      useDesc: usage.useLabel,
      useKey: usage.useKey,
      isAvailable: usage.isAvailable,
      isUsedOrPending: usage.isUsedOrPending,
      contract,
      hasContract: Boolean(contract),
      objId: Number(m.ObjId || 0) || 0,
      typeId: Number(m.TypeId || 0) || 0,
    };
    if (!macByEqId.has(equipmentId)) {
      macByEqId.set(equipmentId, []);
    }
    macByEqId.get(equipmentId).push(normMac);
  }

  const condOrder = { new: 0, reused: 1, other: 2 };
  const sortMacList = (list) =>
    list.sort((a, b) => {
      const aUsed = a.isUsedOrPending ? 0 : 1;
      const bUsed = b.isUsedOrPending ? 0 : 1;
      if (aUsed !== bUsed) return aUsed - bUsed;
      const cDiff = (condOrder[a.conditionKey] ?? 9) - (condOrder[b.conditionKey] ?? 9);
      if (cDiff !== 0) return cDiff;
      return a.mac.localeCompare(b.mac);
    });

  const seenEqIds = new Set();
  const buildBucket = (baseEq, index) => {
    const eqId = Number(baseEq.EquipmentId || 0);
    const macs = sortMacList([...(macByEqId.get(eqId) || [])]);
    seenEqIds.add(eqId);

    const newCount = macs.filter((m) => m.conditionKey === 'new').length;
    const reusedCount = macs.filter((m) => m.conditionKey === 'reused').length;
    const otherConditionCount = macs.filter((m) => m.conditionKey === 'other').length;
    const availableCount = macs.filter((m) => m.isAvailable).length;
    const usedOrPendingCount = macs.filter((m) => m.isUsedOrPending).length;
    const contractBoundCount = macs.filter((m) => m.hasContract).length;
    const isMac = Number(baseEq.IsMac) === 1 || macs.length > 0;
    const parsedQty = Number(baseEq.Quantity);
    const quantity = Number.isFinite(parsedQty) ? parsedQty : macs.length;

    return {
      key: `${eqId || 'row'}_${index}`,
      equipmentId: eqId,
      equipmentName: cleanEquipmentText(baseEq.EquipmentName || baseEq.Name || `Thiết bị #${eqId || index + 1}`),
      unitName: cleanEquipmentText(baseEq.UnitName || ''),
      quantity,
      type: Number(baseEq.Type || 0) || 0,
      isMac,
      macs,
      newCount,
      reusedCount,
      otherConditionCount,
      availableCount,
      usedOrPendingCount,
      contractBoundCount,
    };
  };

  const items = eqRaw
    .filter((e) => e && typeof e === 'object')
    .map((e, idx) => buildBucket(e, idx));

  let extraIdx = items.length;
  for (const [eqId, orphanMacs] of macByEqId.entries()) {
    if (seenEqIds.has(eqId) || orphanMacs.length === 0) continue;
    items.push(
      buildBucket(
        {
          EquipmentId: eqId,
          EquipmentName: `Thiết bị #${eqId}`,
          UnitName: 'Chiếc',
          Quantity: orphanMacs.length,
          IsMac: 1,
        },
        extraIdx++
      )
    );
  }

  // Partner SPA sap xep IsMac giam dan (thiet bi co MAC len truoc)
  items.sort((a, b) => {
    const aMac = a.isMac ? 1 : 0;
    const bMac = b.isMac ? 1 : 0;
    if (aMac !== bMac) return bMac - aMac;
    return 0;
  });

  const summary = {
    totalEquipments: items.length,
    macEquipmentCount: items.filter((i) => i.isMac).length,
    nonMacEquipmentCount: items.filter((i) => !i.isMac).length,
    totalQuantity: items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0),
    totalMacs: items.reduce((sum, i) => sum + i.macs.length, 0),
    newCount: items.reduce((sum, i) => sum + i.newCount, 0),
    reusedCount: items.reduce((sum, i) => sum + i.reusedCount, 0),
    otherConditionCount: items.reduce((sum, i) => sum + i.otherConditionCount, 0),
    availableCount: items.reduce((sum, i) => sum + i.availableCount, 0),
    usedOrPendingCount: items.reduce((sum, i) => sum + i.usedOrPendingCount, 0),
    contractBoundCount: items.reduce((sum, i) => sum + i.contractBoundCount, 0),
  };

  return {
    empAccount: cleanEquipmentText(empAccount),
    empCode: cleanEquipmentText(empCode),
    blockName: cleanEquipmentText(blockName),
    items,
    summary,
  };
}

/**
 * Lọc danh sách vật tư tạm ứng KTV theo tab tình trạng và từ khóa (tên VT / MAC / Mã HĐ).
 */
export function filterPartnerEmployeeEquipmentDebt(
  normalized,
  { conditionFilter = 'all', search = '' } = {}
) {
  const sourceItems = normalized && Array.isArray(normalized.items) ? normalized.items : [];
  const activeFilter = conditionFilter || 'all';
  const q = partnerEquipFoldText(search);

  const macMatchesCondition = (m) => {
    if (activeFilter === 'new') return m.conditionKey === 'new';
    if (activeFilter === 'reused') return m.conditionKey === 'reused';
    if (activeFilter === 'available') return m.isAvailable;
    if (activeFilter === 'used_pending') return m.isUsedOrPending;
    return true;
  };

  const macMatchesQuery = (m) => {
    if (!q) return true;
    return (
      partnerEquipFoldText(m.mac).includes(q) ||
      partnerEquipFoldText(m.contract).includes(q) ||
      partnerEquipFoldText(m.statusDesc).includes(q) ||
      partnerEquipFoldText(m.useDesc).includes(q)
    );
  };

  const filteredItems = [];
  let matchedMacs = 0;

  for (const item of sourceItems) {
    const nameMatches = !q || partnerEquipFoldText(item.equipmentName).includes(q);
    if (item.isMac || item.macs.length > 0) {
      const macs = item.macs.filter(
        (m) => macMatchesCondition(m) && (nameMatches || macMatchesQuery(m))
      );
      if (macs.length > 0 || (activeFilter === 'all' && nameMatches && item.macs.length === 0)) {
        matchedMacs += macs.length;
        filteredItems.push({
          ...item,
          filteredMacs: macs,
          autoExpand: Boolean((q && !nameMatches && macs.length > 0) || activeFilter !== 'all'),
        });
      }
    } else if (activeFilter === 'all' && nameMatches) {
      filteredItems.push({
        ...item,
        filteredMacs: [],
        autoExpand: false,
      });
    }
  }

  return {
    items: filteredItems,
    matchedEquipments: filteredItems.length,
    matchedMacs,
  };
}

/**
 * Tạo nội dung tóm tắt Vật tư tạm ứng KTV sẵn sàng dán Zalo.
 */
export function formatPartnerEmployeeDebtClipboardText(
  normalized,
  filterResult = null,
  { filterLabel = '' } = {}
) {
  if (!normalized || !normalized.empAccount) return '';
  const s = normalized.summary || {};
  const list =
    filterResult && Array.isArray(filterResult.items)
      ? filterResult.items
      : Array.isArray(normalized.items)
      ? normalized.items.map((i) => ({ ...i, filteredMacs: i.macs }))
      : [];

  const headerParts = [normalized.empAccount];
  if (normalized.empCode) headerParts.push(`(${normalized.empCode})`);
  if (normalized.blockName) headerParts.push(`- ${normalized.blockName}`);

  const lines = [
    `[VẬT TƯ TẠM ỨNG KTV] ${headerParts.join(' ')}`,
    `Tổng hợp MAC: Mới ${s.newCount || 0} | TSD ${s.reusedCount || 0} | Khả dụng ${s.availableCount || 0} | Chờ hoàn ứng ${s.usedOrPendingCount || 0}`,
  ];
  if (filterLabel && filterLabel !== 'Tất cả') {
    lines.push(`Bộ lọc đang xem: ${filterLabel}`);
  }
  if (list.length === 0) {
    lines.push('(Không có vật tư khớp bộ lọc)');
    return lines.join('\n');
  }

  lines.push('');
  for (const item of list) {
    const unit = item.unitName ? ` ${item.unitName}` : '';
    lines.push(`• ${item.equipmentName}: ${item.quantity}${unit}`);
    const macs = Array.isArray(item.filteredMacs) ? item.filteredMacs : item.macs || [];
    for (const m of macs) {
      const contractPart = m.hasContract ? ` | HĐ: ${m.contract}` : '';
      lines.push(`  - ${m.mac} | ${m.statusDesc} | ${m.useDesc}${contractPart}`);
    }
  }
  return lines.join('\n');
}

/**
 * Dữ liệu mẫu mô phỏng Partner (100% phi thực tế, 0 PII).
 */
export function buildDemoPartnerEquipScope() {
  return normalizePartnerEquipScope(
    {
      Info: {
        UserName: 'ktv.mau01',
        UserNameID: 90001,
        LocationId: 80,
        StaffId: '009001',
        SubParentDesc: 'Khối Demo A',
      },
      Permissions: {
        Locations: [
          { LocationId: 80, LocationNameVn: 'Khu vực Mẫu 01', Code: 'KV01' },
          { LocationId: 81, LocationNameVn: 'Khu vực Mẫu 02', Code: 'KV02' },
        ],
      },
    },
    {
      Partners: [
        { LocationId: 80, Partner: 501, OwnerType: 1, InfdivName: 'Đối tác Kỹ thuật Mẫu', Code: 'DT501', OrderBy: 1 },
        { LocationId: 81, Partner: 502, OwnerType: 1, InfdivName: 'Đối tác Khu vực Mẫu 02', Code: 'DT502', OrderBy: 2 },
      ],
      Blocks: [
        { Id: 901, PartnerId: 501, LocationId: 80, SubName: 'Khối Demo A', DeptId: 10 },
        { Id: 902, PartnerId: 501, LocationId: 80, SubName: 'Khối Demo B', DeptId: 11 },
        { Id: 903, PartnerId: 502, LocationId: 81, SubName: 'Khối Demo C', DeptId: 12 },
      ],
    }
  );
}

export function buildDemoPartnerEquipRoster(blockIds = []) {
  const all = normalizePartnerEquipRoster({
    Resources: [
      { Id: 1, InsideAccount: 'ktv.mau01', EmpCode: '009001', Status: 'ON', PositionDesc: 'KTV Triển khai', PartnerId: 501, BlockId: 901, BlockName: 'Khối Demo A' },
      { Id: 2, InsideAccount: 'ktv.mau02', EmpCode: '009002', Status: 'ON', PositionDesc: 'KTV Bảo trì', PartnerId: 501, BlockId: 901, BlockName: 'Khối Demo A' },
      { Id: 3, InsideAccount: 'ktv.mau03', EmpCode: '009003', Status: 'OFF', PositionDesc: 'KTV Cơ hữu', PartnerId: 501, BlockId: 902, BlockName: 'Khối Demo B' },
      { Id: 4, InsideAccount: 'ktv.mau04', EmpCode: '009004', Status: 'ON', PositionDesc: 'KTV Khu vực', PartnerId: 502, BlockId: 903, BlockName: 'Khối Demo C' },
    ],
  });
  const filterIds = Array.isArray(blockIds) ? blockIds.map(Number).filter((n) => n > 0) : [];
  if (filterIds.length === 0) return all;
  return all.filter((r) => filterIds.includes(r.blockId));
}

export function buildDemoPartnerEmployeeEquipmentDebt(empAccount = 'ktv.mau01') {
  const key = cleanEquipmentText(empAccount).toLowerCase();
  if (key === 'ktv.mau02') {
    return {
      Equipments: [
        { EquipmentId: 201, EquipmentName: 'Access Point AX3000CV2 (Mẫu)', UnitName: 'Chiếc', Quantity: 2, Type: 1, IsMac: 1 },
        { EquipmentId: 202, EquipmentName: 'FCAM-IQ 4S (Mẫu)', UnitName: 'Chiếc', Quantity: 1, Type: 1, IsMac: 1 },
        { EquipmentId: 203, EquipmentName: 'Dây thuê bao quang 1core (Mẫu)', UnitName: 'Mét', Quantity: 200, Type: 2, IsMac: 0 },
      ],
      EquipmentMacs: [
        { EquipmentId: 201, Mac: '00AA22CC1101', EquipmentStatusDesc: 'Hàng tái sử dụng', EquipmentStatusUse: 0, EquipmentStatusUseDesc: 'Khả dụng', Contract: null },
        { EquipmentId: 201, Mac: '00AA22CC1102', EquipmentStatusDesc: 'Hàng mới', EquipmentStatusUse: 0, EquipmentStatusUseDesc: 'Khả dụng', Contract: null },
        { EquipmentId: 202, Mac: '00AA22DD9901', EquipmentStatusDesc: 'Hàng mới', EquipmentStatusUse: 1, EquipmentStatusUseDesc: 'Đã sử dụng - Chờ hoàn ứng', Contract: 'SGN789012' },
      ],
    };
  }
  if (key === 'ktv.mau03') {
    return { Equipments: [], EquipmentMacs: [] };
  }
  return {
    Equipments: [
      { EquipmentId: 101, EquipmentName: 'Mesh Router AX3000H (Mẫu)', UnitName: 'Chiếc', Quantity: 3, Type: 1, IsMac: 1 },
      { EquipmentId: 102, EquipmentName: 'ONT Wifi 6 AX3000GZ (Mẫu)', UnitName: 'Chiếc', Quantity: 2, Type: 1, IsMac: 1 },
      { EquipmentId: 103, EquipmentName: 'FPT Play Box T650 (Mẫu)', UnitName: 'Chiếc', Quantity: 1, Type: 1, IsMac: 1 },
      { EquipmentId: 104, EquipmentName: 'Dây thuê bao quang FTTH 1core (Mẫu)', UnitName: 'Mét', Quantity: 150, Type: 2, IsMac: 0 },
      { EquipmentId: 105, EquipmentName: 'Đầu nối nhanh Fast Connector (Mẫu)', UnitName: 'Cái', Quantity: 12, Type: 2, IsMac: 0 },
    ],
    EquipmentMacs: [
      { EquipmentId: 101, Mac: '00AA11BB2201', EquipmentStatusDesc: 'Hàng mới', EquipmentStatusUse: 0, EquipmentStatusUseDesc: 'Khả dụng', Contract: null },
      { EquipmentId: 101, Mac: '00AA11BB2202', EquipmentStatusDesc: 'Hàng mới', EquipmentStatusUse: 0, EquipmentStatusUseDesc: 'Khả dụng', Contract: null },
      { EquipmentId: 101, Mac: '00AA11BB2203', EquipmentStatusDesc: 'Hàng mới', EquipmentStatusUse: 1, EquipmentStatusUseDesc: 'Đã sử dụng - Chờ hoàn ứng', Contract: 'SGN123456' },
      { EquipmentId: 102, Mac: '00AA11BB3301', EquipmentStatusDesc: 'Hàng tái sử dụng', EquipmentStatusUse: 0, EquipmentStatusUseDesc: 'Khả dụng', Contract: null },
      { EquipmentId: 102, Mac: '00AA11BB3302', EquipmentStatusDesc: 'Hàng tái sử dụng', EquipmentStatusUse: 1, EquipmentStatusUseDesc: 'Đã sử dụng - Chờ hoàn ứng', Contract: 'SGN654321' },
      { EquipmentId: 103, Mac: '00AA11BB4401', EquipmentStatusDesc: 'Hàng mới', EquipmentStatusUse: 0, EquipmentStatusUseDesc: 'Khả dụng', Contract: null },
    ],
  };
}

/**
 * Đọc phạm vi Khu vực / Đối tác / Khối từ Partner Portal (chỉ đọc).
 */
export async function fetchPartnerEquipScope({ forceDemo = false } = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      scope: buildDemoPartnerEquipScope(),
    };
  }

  const userRes = await warmupAndRetryPartnerEquipJson(PARTNER_EQUIP_ENDPOINTS.getUserInfo, null);
  const userEnv = evaluatePartnerEquipEnvelope(
    userRes,
    'Không đọc được thông tin tài khoản Partner Portal.'
  );
  if (!userEnv.ok) {
    return {
      status: userEnv.status,
      mode: 'live',
      message: userEnv.message,
      loginUrl: userEnv.loginUrl,
    };
  }

  const pbRes = await warmupAndRetryPartnerEquipJson(
    PARTNER_EQUIP_ENDPOINTS.getPartnersBlocksByLocation,
    null
  );
  const pbEnv = evaluatePartnerEquipEnvelope(
    pbRes,
    'Không đọc được danh sách Đối tác / Khối trên Partner Portal.'
  );
  if (!pbEnv.ok) {
    return {
      status: pbEnv.status,
      mode: 'live',
      message: pbEnv.message,
      loginUrl: pbEnv.loginUrl,
    };
  }

  return {
    status: 'ok',
    mode: 'live',
    scope: normalizePartnerEquipScope(userEnv.data, pbEnv.data),
  };
}

/**
 * Đọc danh sách KTV theo Khu vực / Đối tác / Khối từ getEmployeeBacklogs (chỉ đọc).
 */
export async function fetchPartnerEquipRoster({
  locationId,
  partnerId,
  blockIds = [],
  fallbackEmployees = [],
  forceDemo = false,
} = {}) {
  const cleanLoc = partnerToSafePositiveInt(locationId);
  const cleanPartner = partnerToSafePositiveInt(partnerId);
  const cleanBlocks = (Array.isArray(blockIds) ? blockIds : [])
    .map((id) => partnerToSafePositiveInt(id))
    .filter((id) => id > 0);

  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      roster: buildDemoPartnerEquipRoster(cleanBlocks),
    };
  }

  if (!cleanLoc || !cleanPartner) {
    return {
      status: 'error',
      mode: 'live',
      message: 'Thiếu Khu vực hoặc Đối tác hợp lệ để tải danh sách KTV Partner.',
    };
  }

  const res = await warmupAndRetryPartnerEquipJson(PARTNER_EQUIP_ENDPOINTS.getEmployeeBacklogs, {
    LocationId: cleanLoc,
    PartnerId: cleanPartner,
    BlockIds: cleanBlocks,
  });
  const env = evaluatePartnerEquipEnvelope(
    res,
    'Không tải được danh sách KTV từ Partner Portal.'
  );
  if (!env.ok) {
    return {
      status: env.status,
      mode: 'live',
      message: env.message,
      loginUrl: env.loginUrl,
    };
  }

  return {
    status: 'ok',
    mode: 'live',
    roster: normalizePartnerEquipRoster(env.data, fallbackEmployees),
  };
}

/**
 * Đọc chi tiết vật tư tạm ứng + từng MAC của 1 KTV từ getEmployeeEquipmentDebt (100% chỉ đọc).
 */
export async function fetchPartnerEmployeeEquipmentDebt({
  empAccount,
  empCode = '',
  blockName = '',
  forceDemo = false,
} = {}) {
  const cleanAccount = cleanEquipmentText(empAccount);
  const cleanEmpCode = cleanEquipmentText(empCode);
  const cleanBlock = cleanEquipmentText(blockName);

  if (!cleanAccount) {
    return {
      status: 'validation_error',
      message: 'Vui lòng chọn hoặc nhập tài khoản KTV cần kiểm tra vật tư tạm ứng.',
    };
  }

  if (!isUserscriptEnv() || forceDemo) {
    const rawDemo = buildDemoPartnerEmployeeEquipmentDebt(cleanAccount);
    return {
      status: 'ok',
      mode: 'demo',
      data: normalizePartnerEmployeeEquipmentDebt(rawDemo, {
        empAccount: cleanAccount,
        empCode: cleanEmpCode || '009001',
        blockName: cleanBlock || 'Khối Demo A',
      }),
    };
  }

  const res = await warmupAndRetryPartnerEquipJson(
    PARTNER_EQUIP_ENDPOINTS.getEmployeeEquipmentDebt,
    {
      EmpAccount: cleanAccount,
      EmpCode: cleanEmpCode,
    }
  );
  const env = evaluatePartnerEquipEnvelope(
    res,
    `Không đọc được vật tư tạm ứng của ${cleanAccount} trên Partner Portal.`,
    { requirePositiveFlag: true, requireData: true }
  );
  if (!env.ok) {
    return {
      status: env.status,
      mode: 'live',
      message: env.message,
      loginUrl: env.loginUrl,
    };
  }

  return {
    status: 'ok',
    mode: 'live',
    data: normalizePartnerEmployeeEquipmentDebt(env.data, {
      empAccount: cleanAccount,
      empCode: cleanEmpCode,
      blockName: cleanBlock,
    }),
  };
}
