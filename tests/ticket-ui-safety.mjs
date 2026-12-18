import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import * as portalsConfig from '../src/config/portals.js';
import * as storageCore from '../src/core/storage.js';
import * as transportCore from '../src/core/transport.js';
import * as ticketSafetyCore from '../src/core/ticket-safety.js';
import * as inspectorCore from '../src/core/inspector.js';
import * as insideAdapter from '../src/adapters/inside.js';
import * as portAdapter from '../src/adapters/port.js';
import * as deploymentAdapter from '../src/adapters/deployment.js';
import * as maintenanceAdapter from '../src/adapters/maintenance.js';
import * as recallAdapter from '../src/adapters/recall.js';
import * as equipmentAdapter from '../src/adapters/equipment.js';
import * as radiusAdapter from '../src/adapters/radius.js';
import * as portalsAdapter from '../src/adapters/portals.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createFakeNode(tagName, ownerDoc) {
  const node = {
    tagName: String(tagName || 'div').toUpperCase(),
    nodeType: tagName === '#text' ? 3 : 1,
    parentNode: null,
    childNodes: [],
    attributes: {},
    listeners: new Map(),
    className: '',
    value: '',
    checked: false,
    disabled: false,
    id: '',
    scrollTop: 0,
    style: {},
    _textContent: '',
    querySelector(sel) {
      const s = String(sel || '').trim();
      if (!s) return null;
      if (s.startsWith('#')) {
        const targetId = s.slice(1);
        return findNodes(this, (n) => n !== this && n.id === targetId)[0] || null;
      }
      if (s.startsWith('.')) {
        const cls = s.slice(1);
        return (
          findNodes(
            this,
            (n) => n !== this && String(n.className || '').split(/\s+/).includes(cls)
          )[0] || null
        );
      }
      return null;
    },
    setAttribute(k, v) {
      this.attributes[String(k)] = String(v);
      if (k === 'id') this.id = String(v);
    },
    getAttribute(k) {
      return this.attributes[String(k)];
    },
    appendChild(child) {
      if (!child) return child;
      child.parentNode = this;
      this.childNodes.push(child);
      return child;
    },
    remove() {
      if (this.parentNode) {
        this.parentNode.childNodes = this.parentNode.childNodes.filter((c) => c !== this);
        this.parentNode = null;
      }
    },
    addEventListener(type, fn, capture = false) {
      const key = String(type).toLowerCase();
      if (!this.listeners.has(key)) this.listeners.set(key, []);
      this.listeners.get(key).push({ fn, capture: Boolean(capture) });
    },
    dispatchEvent(eventOrType) {
      const ev =
        typeof eventOrType === 'string'
          ? { type: eventOrType }
          : { ...(eventOrType || {}) };
      ev.type = String(ev.type || '').toLowerCase();
      ev.target = ev.target || node;
      ev.defaultPrevented = false;
      ev.propagationStopped = false;
      ev.immediatePropagationStopped = false;
      ev.preventDefault = () => {
        ev.defaultPrevented = true;
      };
      ev.stopPropagation = () => {
        ev.propagationStopped = true;
      };
      ev.stopImmediatePropagation = () => {
        ev.propagationStopped = true;
        ev.immediatePropagationStopped = true;
      };

      const ancestors = [];
      let cur = node.parentNode;
      while (cur) {
        ancestors.unshift(cur);
        cur = cur.parentNode;
      }

      const invokeListeners = (targetNode, wantCapture) => {
        const list = targetNode.listeners.get(ev.type) || [];
        for (const item of list) {
          if (item.capture !== wantCapture) continue;
          ev.currentTarget = targetNode;
          item.fn(ev);
          if (ev.immediatePropagationStopped) return true;
        }
        return false;
      };

      for (const anc of ancestors) {
        if (invokeListeners(anc, true) || ev.propagationStopped) return !ev.defaultPrevented;
      }
      if (invokeListeners(node, true) || ev.propagationStopped) return !ev.defaultPrevented;
      if (invokeListeners(node, false) || ev.propagationStopped) return !ev.defaultPrevented;
      for (let i = ancestors.length - 1; i >= 0; i--) {
        if (invokeListeners(ancestors[i], false) || ev.propagationStopped) {
          return !ev.defaultPrevented;
        }
      }
      return !ev.defaultPrevented;
    },
  };
  Object.defineProperty(node, 'textContent', {
    get() {
      return this._textContent;
    },
    set(val) {
      this._textContent = val == null ? '' : String(val);
      if (this._textContent === '') {
        this.childNodes = [];
      }
    },
  });
  Object.defineProperty(node, 'children', {
    get() {
      return this.childNodes.filter((c) => c.nodeType === 1);
    },
  });
  node.ownerDocument = ownerDoc;
  return node;
}

function findNodes(root, predicate, out = []) {
  if (!root) return out;
  if (predicate(root)) out.push(root);
  for (const ch of root.childNodes || []) {
    findNodes(ch, predicate, out);
  }
  return out;
}

function createFakeDocument() {
  const doc = {
    body: null,
    head: null,
    listeners: new Map(),
    createElement(tag) {
      return createFakeNode(tag, doc);
    },
    createTextNode(text) {
      const n = createFakeNode('#text', doc);
      n.textContent = text;
      return n;
    },
    addEventListener(type, fn, capture = false) {
      const key = String(type).toLowerCase();
      if (!this.listeners.has(key)) this.listeners.set(key, []);
      this.listeners.get(key).push({ fn, capture: Boolean(capture) });
    },
  };
  doc.body = createFakeNode('body', doc);
  doc.head = createFakeNode('head', doc);
  return doc;
}

function createTicketUiHarness(overrides = {}) {
  const appSource = fs.readFileSync(path.join(ROOT_DIR, 'src/ui/app.js'), 'utf8');
  const exportIdx = appSource.indexOf('export function mountRemoteInside(');
  const helpersPart = appSource
    .slice(appSource.indexOf('function formatVndAmount('), exportIdx)
    .replace(/^export\s+/gm, '');
  let bodyPart = appSource.slice(exportIdx).replace(/^export\s+function\s+mountRemoteInside/, 'function mountRemoteInside');
  const marker = '\n  render();\n';
  const markerIdx = bodyPart.lastIndexOf(marker);
  assert.ok(markerIdx > 0, 'Cannot find mountRemoteInside initial render() marker');

  const apiExposeSnippet = `\n  globalThis.__uiTestApi = {
    state,
    ticketOpRegistry,
    isAnyTicketWriteBusy,
    buildDeployWriteSnapshot,
    isDeploySnapshotCurrent,
    buildMaintWriteSnapshot,
    isMaintSnapshotCurrent,
    loadDeployTicketModal,
    switchDeployTicketSupId,
    loadDeployExtrasForModal,
    refreshDeployEquipmentsInModal,
    refreshDeployPaymentInModal,
    refreshDeployMetricsInModal,
    loadDeployReassignData,
    loadDeployAttributeInfoInModal,
    loadDeployLookupSection,
    loadDeployEquipLookupSection,
    invalidatePendingTicketLoaders,
    handleDeployRevealPhone,
    handleDeployClearMac,
    handleDeploySyncOnline,
    handleDeploySaveConstruction,
    handleDeployComplete,
    handleDeploySignEContract,
    handleDeployUpdateCameraPhone,
    handleDeployReassignSubmit,
    loadMaintTicketModal,
    switchMaintTicketSupId,
    refreshMaintDetailInModal,
    loadMaintMaterialCatalogs,
    handleMaintAddMaterial,
    loadMaintErrorCatalogForService,
    loadMaintLookupSection,
    loadMaintExtendsInModal,
    loadMaintEmployeeInfoInModal,
    handleMaintOpenBbntView,
    handleMaintPreviewUrgentReply,
    handleMaintSendUrgentReplyBlocked,
    handleMaintPreviewDemarcation,
    handleMaintSendDemarcationBlocked,
    handleMaintPreviewAppointment,
    handleMaintSendAppointmentBlocked,
    handleMaintPreviewPriority,
    handleMaintSendPriorityBlocked,
    handleMaintSaveMaterials,
    handleMaintSaveRep,
    handleMaintSaveErrors,
    handleMaintAddNote,
    handleMaintSaveInfoOrStatus,
    handleMaintReturnStatus,
    handleMaintSwapLastTicket,
    loadEquipmentDebtModal,
    loadPartnerEquipDebtModal,
    loadPartnerEquipRosterAndDebt,
    loadPartnerSelectedKtvDebt,
    handlePasteContract,
    setContractValue,
    triggerAction,
    resetConfirmState,
    renderConfirmSheet,
    renderScanner,
    render,
    uiTicketIsExactEContractSigned,
    uiTicketIsExactEContractPending,
  };\n`;
  bodyPart = bodyPart.slice(0, markerIdx) + apiExposeSnippet + bodyPart.slice(markerIdx);

  const fakeDoc = createFakeDocument();
  const rootContainer = fakeDoc.createElement('div');
  const storageMap = new Map();
  let userscriptMode = Boolean(overrides.userscriptMode);
  let clipboardImpl = overrides.clipboardReadText || (async () => '');

  const fakeWindow = {
    location: { hostname: 'fox-erp.fpt.net', pathname: '/app/tkbt/tk/ticket', href: 'https://fox-erp.fpt.net/app/tkbt/tk/ticket' },
    navigator: {
      clipboard: {
        readText: () => clipboardImpl(),
      },
    },
  };
  if (overrides.remoteInsideNative !== undefined) {
    fakeWindow.RemoteInsideNative = overrides.remoteInsideNative;
  }

  const ctxObj = {
    console,
    Date,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    Promise,
    JSON,
    RegExp,
    Error,
    URL,
    setTimeout,
    clearTimeout,
    setInterval: () => 0,
    clearInterval: () => {},
    document: fakeDoc,
    window: fakeWindow,
    navigator: fakeWindow.navigator,
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: (k) => storageMap.delete(k),
    },
    ...portalsConfig,
    ...storageCore,
    ...transportCore,
    ...ticketSafetyCore,
    ...inspectorCore,
    ...insideAdapter,
    ...portAdapter,
    ...deploymentAdapter,
    ...maintenanceAdapter,
    ...recallAdapter,
    ...equipmentAdapter,
    ...radiusAdapter,
    ...portalsAdapter,
    isUserscriptEnv: () => userscriptMode,
    isAndroidAppEnv: () => false,
    isIosAppEnv: () => false,
    checkPortalSession: async () => ({ status: 'ok', message: 'ok' }),
    createNetworkRecorder: () => ({ install: () => {}, clear: () => {} }),
    ...overrides.adapters,
  };

  const vmCtx = vm.createContext(ctxObj);
  vm.runInContext(`${helpersPart}\n${bodyPart}`, vmCtx);
  vmCtx.mountRemoteInside({
    rootContainer,
    standalone: Boolean(overrides.standalone),
    pageWindow: fakeWindow,
    pageDocument: fakeDoc,
  });

  const api = vmCtx.__uiTestApi;
  api.setUserscriptMode = (v) => {
    userscriptMode = Boolean(v);
  };
  api.setClipboardReadText = (fn) => {
    clipboardImpl = fn;
  };
  api.rootContainer = rootContainer;
  api.confirmLayer = rootContainer.children[0].children[1];
  return api;
}

function makeDeploySummary({ contract = 'HNIAA1111', objId = 1001, supId = 2001, depCode = 'TK.HNIAA1111.1', tickets = null } = {}) {
  const mainTicket = {
    supId,
    objId,
    depCode,
    status: 6,
    statusDesc: 'Đã nhận ca',
    outDoorReUsed: 0,
    descriptionRD: 'old-note',
    reasonDelay: 0,
    reasonHiFPT: 0,
    notCompleteWifi: 0,
    reasonUnuseCapLan: 0,
    deptId: 10,
    partnerId: 10,
    blockId: 20,
    blockDepName: 'Block A',
    mainEmp: { account: 'emp.old', name: 'Old Emp', phone: '0900000001', code: 'E01', status: 1 },
    supportEmps: [],
  };
  return {
    contract,
    objId,
    fullName: 'Khach Hang Test',
    address: 'Ha Noi',
    ticket: mainTicket,
    tickets: Array.isArray(tickets) ? tickets : [mainTicket],
  };
}

function makeMaintFixtures({ contract = 'HNIAA2222', objId = 3001, supId = 4001, no = 'BT.HNIAA2222.1', tickets = null } = {}) {
  const ticket = {
    supId,
    objId,
    no,
    finalStatus: 10,
    statusName: 'Đang xử lý',
    statusBucket: 'backlog',
    repreName: 'Nguyen Van A',
    repreRelation: 'Chu ho',
    reprePhone: '0900000002',
    link1: 'L1',
    link2: 'L2',
    lengthLink: 10,
  };
  return {
    maintContract: { contract, objId, locationId: 1 },
    maintUserInfo: { UserName: 'ktv.test', LocationId: 1 },
    maintTickets: Array.isArray(tickets) ? tickets : [ticket],
    maintTicket: ticket,
  };
}

function seedOpenDeploy(api, opts = {}) {
  const summary = makeDeploySummary(opts);
  api.state.confirmGeneration = opts.gen ?? 1;
  api.state.deployReqSeq = opts.reqSeq ?? 1;
  api.state.contractInput = opts.inputContract !== undefined ? opts.inputContract : summary.contract;
  api.state.confirmAction = { id: 'deploy_ticket', label: 'Phiếu triển khai FOX-ERP' };
  api.state.deploySummary = summary;
  api.state.deployGrant = 'test-grant';
  api.state.deployHash = 'test-hash';
  api.state.deployError = '';
  api.state.deployLoading = false;
  return summary;
}

function seedOpenMaint(api, opts = {}) {
  const fx = makeMaintFixtures(opts);
  api.state.confirmGeneration = opts.gen ?? 1;
  api.state.maintReqSeq = opts.reqSeq ?? 1;
  api.state.contractInput = opts.inputContract !== undefined ? opts.inputContract : fx.maintContract.contract;
  api.state.confirmAction = { id: 'maint_ticket', label: 'Phiếu bảo trì & Chuyển Cloud' };
  api.state.maintContract = fx.maintContract;
  api.state.maintUserInfo = fx.maintUserInfo;
  api.state.maintTickets = fx.maintTickets;
  api.state.maintTicket = fx.maintTicket;
  api.state.maintComboConfig = [
    { Name: 'StatusTicket', Infos: [{ Id: 1, Name: 'Hoàn tất', Code: 'COMPLETE' }, { Id: 10, Name: 'Đang xử lý', Code: 'PROCESSING' }] },
  ];
  api.state.maintError = '';
  api.state.maintLoading = false;
  api.state.maintLengthLink = '10';
  api.state.maintTargetStatus = '1';
  return fx;
}

export async function runTicketUiSafetyTests() {
  console.log('\n[T2] Running UI Ticket Lifecycle & Concurrency Tests...');

  // T2.1 & T2.8: Double-click & cross-action serialization + busy across readback & onOk
  {
    const clearDef = createDeferred();
    const eqRefreshDef = createDeferred();
    let clearCalls = 0;
    let syncCalls = 0;
    const api = createTicketUiHarness({
      adapters: {
        clearDeploymentTicketMac: async (args) => {
          clearCalls += 1;
          assert.equal(args.beforeDispatch(), true);
          return clearDef.promise;
        },
        fetchDeploymentEquipments: async () => eqRefreshDef.promise,
        syncDeploymentOnline: async () => {
          syncCalls += 1;
          return { status: 'ok', outcome: 'succeeded' };
        },
      },
    });
    seedOpenDeploy(api, { contract: 'HNIAA1111', objId: 101, supId: 201 });

    const p1 = api.handleDeployClearMac();
    assert.equal(api.isAnyTicketWriteBusy(), true);
    assert.equal(clearCalls, 1);

    // Second click & second action while in-flight
    const p2 = api.handleDeployClearMac();
    const p3 = api.handleDeploySyncOnline();
    assert.equal((await p2).reason, 'write_in_flight');
    assert.equal((await p3).reason, 'write_in_flight');
    assert.equal(clearCalls, 1);
    assert.equal(syncCalls, 0);

    // Resolve Clear MAC without equipments -> enters onOk equipment refresh; busy must stay true
    clearDef.resolve({ status: 'ok', outcome: 'succeeded', message: 'Clear xong' });
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(api.isAnyTicketWriteBusy(), true, 'Busy must persist while onOk readback/refresh is pending');

    eqRefreshDef.resolve({ status: 'ok', equipments: { importItems: [{ CodeID: 1 }], revokeItems: [], macCount: 1 } });
    const res1 = await p1;
    assert.equal(res1.status, 'ok');
    assert.equal(api.isAnyTicketWriteBusy(), false);
    assert.equal(api.state.deployEquipments.macCount, 1);
  }

  // T2.2: Busy survives modal close and blocks dock/nav/switch/addMaterial
  {
    const saveDef = createDeferred();
    let fetchCalls = 0;
    const api = createTicketUiHarness({
      adapters: {
        updateDeploymentConstruction: async () => saveDef.promise,
        fetchDeploymentTicket: async () => {
          fetchCalls += 1;
          return { status: 'ok', summary: makeDeploySummary() };
        },
      },
    });
    seedOpenDeploy(api, { contract: 'HNIAA1112', objId: 102, supId: 202 });
    const pendingWrite = api.handleDeploySaveConstruction();
    assert.equal(api.isAnyTicketWriteBusy(), true);

    api.resetConfirmState();
    assert.equal(api.state.confirmAction, null);
    assert.equal(api.isAnyTicketWriteBusy(), true, 'Closing modal must not clear in-flight busy');

    api.setContractValue('OTHER9999');
    assert.equal(api.state.contractInput, 'HNIAA1112');
    await api.handlePasteContract();
    assert.equal(api.state.contractInput, 'HNIAA1112');
    await api.triggerAction({ id: 'deploy_ticket', label: 'Phiếu TK' });
    await api.loadDeployTicketModal('HNIAA1112');
    await api.loadMaintTicketModal('HNIAA1112');
    await api.switchDeployTicketSupId(999);
    await api.switchMaintTicketSupId(999);
    api.handleMaintAddMaterial(2);
    assert.equal(fetchCalls, 0);

    saveDef.resolve({ status: 'ok', outcome: 'succeeded' });
    await pendingWrite;
    assert.equal(api.isAnyTicketWriteBusy(), false);
  }

  // T2.3: Session lock survives unknown & partial across close/reopen/reload
  {
    let syncCalls = 0;
    const api = createTicketUiHarness({
      adapters: {
        syncDeploymentOnline: async () => {
          syncCalls += 1;
          return { status: 'unknown', outcome: 'unknown', mutationAttempted: true, message: 'Chưa xác nhận' };
        },
      },
    });
    seedOpenDeploy(api, { contract: 'HNIAA1113', objId: 103, supId: 203 });
    const r1 = await api.handleDeploySyncOnline();
    assert.equal(r1.status, 'unknown');
    assert.equal(syncCalls, 1);

    // Close modal, reopen same ticket (simulates reload)
    api.resetConfirmState();
    seedOpenDeploy(api, { contract: 'HNIAA1113', objId: 103, supId: 203, gen: 2, reqSeq: 2 });
    const r2 = await api.handleDeployClearMac();
    assert.equal(r2.reason, 'persisted_unknown');
    assert.equal(syncCalls, 1);

    // Different supId on same contract is NOT locked by supId 203
    seedOpenDeploy(api, { contract: 'HNIAA1113', objId: 103, supId: 204, gen: 3, reqSeq: 3 });
    const rOther = await api.handleDeploySyncOnline();
    assert.equal(rOther.status, 'unknown');
    assert.equal(syncCalls, 2);
  }

  // T2.4 & T2.5: Invalid contract/IDs/duplicates -> 0 calls; beforeDispatch detects context change + duplicate row
  {
    let calls = 0;
    let beforeResult = null;
    const api = createTicketUiHarness({
      adapters: {
        syncDeploymentOnline: async (args) => {
          calls += 1;
          // Mutate duplicate row AFTER snapshot built but BEFORE beforeDispatch runs
          api.state.deploySummary.tickets.push({ ...api.state.deploySummary.ticket });
          beforeResult = args.beforeDispatch({ contract: args.contract, objId: args.objId, supId: args.supId });
          if (!beforeResult) {
            return { status: 'cancelled', outcome: 'cancelled', mutationAttempted: false };
          }
          return { status: 'ok', outcome: 'succeeded' };
        },
      },
    });
    seedOpenDeploy(api, { contract: 'HNIAA1114', objId: 104, supId: 204 });

    api.state.contractInput = '';
    assert.equal((await api.handleDeploySyncOnline()).status, 'contract_mismatch');
    assert.equal(calls, 0);

    api.state.contractInput = 'WRONG9999';
    assert.equal((await api.handleDeploySyncOnline()).status, 'contract_mismatch');
    assert.equal(calls, 0);

    api.state.contractInput = 'HNIAA1114';
    api.state.deploySummary.objId = -5;
    assert.equal((await api.handleDeploySyncOnline()).status, 'error');
    assert.equal(calls, 0);

    // Duplicate supId in initial list -> blocked before fn
    seedOpenDeploy(api, {
      contract: 'HNIAA1114',
      objId: 104,
      supId: 204,
      tickets: [
        makeDeploySummary({ contract: 'HNIAA1114', objId: 104, supId: 204 }).ticket,
        makeDeploySummary({ contract: 'HNIAA1114', objId: 104, supId: 204 }).ticket,
      ],
    });
    assert.equal((await api.handleDeploySyncOnline()).status, 'contract_mismatch');
    assert.equal(calls, 0);

    // Duplicate injected during preflight -> beforeDispatch returns false
    seedOpenDeploy(api, { contract: 'HNIAA1114', objId: 104, supId: 204 });
    const res = await api.handleDeploySyncOnline();
    assert.equal(beforeResult, false, 'beforeDispatch must reject duplicate row inserted after preflight');
    assert.equal(res.status, 'cancelled');
    assert.equal(calls, 1);

    // Close modal mid-flight -> beforeDispatch returns false
    const deferred = createDeferred();
    let lateBefore = true;
    const api2 = createTicketUiHarness({
      adapters: {
        syncDeploymentOnline: async (args) => {
          await deferred.promise;
          lateBefore = args.beforeDispatch({ contract: args.contract, objId: args.objId, supId: args.supId });
          return { status: 'cancelled', outcome: 'cancelled', mutationAttempted: false };
        },
      },
    });
    seedOpenDeploy(api2, { contract: 'HNIAA1115', objId: 105, supId: 205 });
    const opP = api2.handleDeploySyncOnline();
    api2.resetConfirmState();
    deferred.resolve();
    await opP;
    assert.equal(lateBefore, false);
  }

  // T2.6: Nested draft immutability across await (BT materials, BT errors, TK reassign, TK BBĐT)
  {
    const defMat = createDeferred();
    const defErr = createDeferred();
    const defReassign = createDeferred();
    const defSign = createDeferred();
    let capturedMatUse = null;
    let capturedErrRows = null;
    let capturedEmp = null;
    let capturedSignGuid = null;

    const api = createTicketUiHarness({
      adapters: {
        updateMaintenanceEquipments: async (args) => {
          await defMat.promise;
          capturedMatUse = args.lstUse;
          return { status: 'ok', mode: 'demo', outcome: 'succeeded' };
        },
        updateMaintenanceServiceInit: async () => ({ status: 'ok', mode: 'demo', outcome: 'succeeded' }),
        updateMaintenanceErrorComplete: async (args) => {
          await defErr.promise;
          capturedErrRows = args.dataUpdates;
          return { status: 'ok', mode: 'demo', outcome: 'succeeded' };
        },
        reassignDeploymentEmployee: async (args) => {
          await defReassign.promise;
          capturedEmp = args.employee;
          return { status: 'ok', mode: 'demo', outcome: 'succeeded' };
        },
        signDeploymentEContract: async (args) => {
          await defSign.promise;
          capturedSignGuid = args.guid;
          return { status: 'ok', mode: 'demo', outcome: 'succeeded', rows: [] };
        },
      },
    });

    // BT materials nested mutation after dispatch
    seedOpenMaint(api, { contract: 'HNIAA2222', objId: 301, supId: 401 });
    api.state.maintEditUse = [{ CodeID: 77, EQuipmentName: 'ONT', MacAddress: 'AA11' }];
    const pMat = api.handleMaintSaveMaterials();
    api.state.maintEditUse[0].MacAddress = 'TAMPERED';
    api.state.maintEditUse.push({ CodeID: 88 });
    defMat.resolve();
    await pMat;
    assert.equal(capturedMatUse.length, 1);
    assert.equal(capturedMatUse[0].MacAddress, 'AA11');

    // BT errors nested mutation
    api.state.maintEditErrors = [{
      ServiceCode: 'NET',
      InitStatusCode: 'I1',
      ErrorElementCode: 'E1',
      ErrorReasonCode: 'R1',
      ProcessingDiretions: [{ ProcessingDiretionCode: 'P1', LevelId: 4 }],
    }];
    const pErr = api.handleMaintSaveErrors();
    api.state.maintEditErrors[0].ProcessingDiretions[0].ProcessingDiretionCode = 'TAMPERED';
    defErr.resolve();
    await pErr;
    assert.equal(capturedErrRows[0].ProcessingDiretions[0].ProcessingDiretionCode, 'P1');

    // TK reassign partnerData/employee mutation
    seedOpenDeploy(api, { contract: 'HNIAA1116', objId: 106, supId: 206 });
    api.state.deployDataFilter = [
      { ParentName: 'ReasonChangeEmployee', Datas: [{ Code: 9, Tittle: 'Ly do 1' }] },
    ];
    api.state.deployReassignLocationId = '1';
    api.state.deployReassignPartnerData = {
      Partners: [{ Partner: 10, Code: 100, Name: 'Partner 10' }],
      Blocks: [{ Id: 20, PartnerId: 10, SubName: 'To 20' }],
      Employees: [{ BlockId: 20, CodeEmployee: 'NV01', InsideAccount: 'ktv.orig' }],
    };
    api.state.deployReassignPartnerId = '10';
    api.state.deployReassignBlockId = '20';
    api.state.deployReassignEmpCode = 'NV01';
    api.state.deployReassignReasonId = '9';
    const pReassign = api.handleDeployReassignSubmit();
    api.state.deployReassignPartnerData.Employees[0].InsideAccount = 'TAMPERED';
    defReassign.resolve();
    await pReassign;
    assert.equal(capturedEmp.InsideAccount, 'ktv.orig');

    // TK BBĐT clicked record mutation
    const rec = { Guid: 'GUID-ORIG', Name: 'BB1', Code: 'C1', State: 'Pending' };
    const pSign = api.handleDeploySignEContract(rec);
    rec.Guid = 'GUID-TAMPERED';
    defSign.resolve();
    await pSign;
    assert.equal(capturedSignGuid, 'GUID-ORIG');
  }

  // T2.7, T2.9 & T2.10: Stale finish cannot clobber new modal; onOk throw keeps succeeded; pre/post-dispatch catch
  {
    const oldOpDef = createDeferred();
    const newOpDef = createDeferred();
    let callNum = 0;
    const api = createTicketUiHarness({
      adapters: {
        syncDeploymentOnline: async () => {
          callNum += 1;
          return callNum === 1 ? oldOpDef.promise : newOpDef.promise;
        },
        updateDeploymentConstruction: async (args) => {
          if (args.descriptionRD === 'post_throw') {
            assert.equal(args.beforeDispatch(), true);
            throw new Error('CANARY_SECRET_TOKEN_123');
          }
          throw new Error('CANARY_SECRET_PRE_456');
        },
      },
    });

    // Old op on ticket 1, close & open ticket 2 while op1 still in-flight
    seedOpenDeploy(api, { contract: 'HNIAA1117', objId: 107, supId: 207, gen: 1, reqSeq: 1 });
    const pOld = api.handleDeploySyncOnline();
    assert.equal(api.isAnyTicketWriteBusy(), true);
    api.resetConfirmState();
    seedOpenDeploy(api, { contract: 'HNIAA1118', objId: 108, supId: 208, gen: 2, reqSeq: 2 });
    // Global busy from old op must also block starting op2 on ticket 2 until op1 finishes
    const blockedNew = await api.handleDeploySyncOnline();
    assert.equal(blockedNew.reason, 'write_in_flight');
    api.state.deployNotice = 'KEEP_NEW_MODAL_STATE';

    // Resolve old op as failed -> must settle old entry only, NOT touch new modal state/notice, and clear global busy
    oldOpDef.resolve({ status: 'error', outcome: 'failed', mutationAttempted: false, message: 'OLD_ERR' });
    await pOld;
    assert.equal(api.isAnyTicketWriteBusy(), false);
    assert.equal(api.state.deploySummary.contract, 'HNIAA1118');
    assert.equal(api.state.deployNotice, 'KEEP_NEW_MODAL_STATE');
    assert.ok(!api.state.deployNotice.includes('OLD_ERR'));
    const oldEntry = [...api.ticketOpRegistry.values()].find((e) => e.contract === 'HNIAA1117');
    assert.equal(oldEntry.state, 'failed');

    // Now ticket 2 op can proceed cleanly
    const pNew = api.handleDeploySyncOnline();
    assert.equal(api.state.deployBusyAction, 'sync_online');
    newOpDef.resolve({ status: 'ok', outcome: 'succeeded', message: 'NEW_OK' });
    await pNew;
    assert.equal(api.state.deployBusyAction, '');
    assert.equal(api.state.deployNotice, 'NEW_OK');

    // Pre-dispatch throw -> failed with fixed safe message, no raw error leak
    api.state.deployDescriptionRD = 'pre_throw';
    const rPre = await api.handleDeploySaveConstruction();
    assert.equal(rPre.outcome, 'failed');
    assert.ok(!rPre.message.includes('CANARY_SECRET_PRE_456'));

    // Post-dispatch throw -> unknown with fixed safe message + persisted session lock
    api.state.deployDescriptionRD = 'post_throw';
    const rPost = await api.handleDeploySaveConstruction();
    assert.equal(rPost.status, 'unknown');
    assert.ok(!rPost.message.includes('CANARY_SECRET_TOKEN_123'));
    assert.equal((await api.handleDeploySaveConstruction()).reason, 'persisted_unknown');

    // Live succeeded + onOk throw -> entry stays succeeded + fixed safe refresh warning
    const apiOnOk = createTicketUiHarness({
      adapters: {
        clearDeploymentTicketMac: async (args) => {
          args.beforeDispatch();
          return { status: 'ok', outcome: 'succeeded', message: 'Đã Clear MAC' };
        },
        fetchDeploymentEquipments: async () => {
          throw new Error('CANARY_SECRET_REFRESH_789');
        },
      },
    });
    seedOpenDeploy(apiOnOk, { contract: 'HNIAA1119', objId: 109, supId: 209 });
    const rOkWarn = await apiOnOk.handleDeployClearMac();
    assert.equal(rOkWarn.status, 'ok');
    assert.equal(apiOnOk.state.deployNoticeTone, 'warn');
    assert.ok(apiOnOk.state.deployNotice.includes('Đã Clear MAC'));
    assert.ok(!apiOnOk.state.deployNotice.includes('CANARY_SECRET_REFRESH_789'));
    const okEntry = [...apiOnOk.ticketOpRegistry.values()][0];
    assert.equal(okEntry.state, 'succeeded');

    // Stale succeeded must NOT invoke onOk at all, while settling registry entry as succeeded
    const staleClearDef = createDeferred();
    let staleEqFetchCalls = 0;
    const apiStaleOk = createTicketUiHarness({
      adapters: {
        clearDeploymentTicketMac: async (args) => {
          args.beforeDispatch();
          return staleClearDef.promise;
        },
        fetchDeploymentEquipments: async () => {
          staleEqFetchCalls += 1;
          return { status: 'ok', equipments: { importItems: [], revokeItems: [], macCount: 0 } };
        },
      },
    });
    seedOpenDeploy(apiStaleOk, { contract: 'HNIAA1120', objId: 110, supId: 210 });
    const pStaleOk = apiStaleOk.handleDeployClearMac();
    apiStaleOk.resetConfirmState();
    staleClearDef.resolve({ status: 'ok', outcome: 'succeeded', message: 'Clear xong' });
    await pStaleOk;
    assert.equal(staleEqFetchCalls, 0, 'Stale succeeded operation must skip onOk completely');
    assert.equal([...apiStaleOk.ticketOpRegistry.values()][0].state, 'succeeded');
  }

  // T2.11: Two-step handleMaintSaveErrors (step1 fail stops step2; stale before step2 -> partial; step2 throw -> partial)
  {
    let step2Calls = 0;
    const apiFail1 = createTicketUiHarness({
      adapters: {
        updateMaintenanceServiceInit: async () => ({ status: 'error', outcome: 'failed', message: 'Step 1 failed' }),
        updateMaintenanceErrorComplete: async () => {
          step2Calls += 1;
          return { status: 'ok', mode: 'demo', outcome: 'succeeded' };
        },
      },
    });
    seedOpenMaint(apiFail1);
    apiFail1.state.maintEditErrors = [{ ServiceCode: 'NET', InitStatusCode: 'I1', ProcessingDiretions: [{ ProcessingDiretionCode: 'P1', LevelId: 4 }] }];
    const res1 = await apiFail1.handleMaintSaveErrors();
    assert.equal(res1.status, 'error');
    assert.equal(step2Calls, 0);

    // Step 1 succeeds, context changes during step 1 -> beforeDispatch aborts step 2 -> partial
    const step1Def = createDeferred();
    let step2CountStale = 0;
    const apiStale2 = createTicketUiHarness({
      adapters: {
        updateMaintenanceServiceInit: async () => {
          await step1Def.promise;
          return { status: 'ok', mode: 'demo', outcome: 'succeeded' };
        },
        updateMaintenanceErrorComplete: async () => {
          step2CountStale += 1;
          return { status: 'ok', mode: 'demo', outcome: 'succeeded' };
        },
      },
    });
    seedOpenMaint(apiStale2);
    apiStale2.state.maintEditErrors = [{ ServiceCode: 'NET', InitStatusCode: 'I1', ProcessingDiretions: [{ ProcessingDiretionCode: 'P1', LevelId: 4 }] }];
    const pStale2 = apiStale2.handleMaintSaveErrors();
    apiStale2.state.confirmGeneration = 99; // context change while step1 awaiting
    step1Def.resolve();
    const resStale2 = await pStale2;
    assert.equal(resStale2.status, 'partial');
    assert.equal(step2CountStale, 0);
    const staleEntry = [...apiStale2.ticketOpRegistry.values()][0];
    assert.equal(staleEntry.state, 'partial');

    // Step 1 succeeds, step 2 throws -> partial without secret leak + locks subsequent write
    const apiThrow2 = createTicketUiHarness({
      adapters: {
        updateMaintenanceServiceInit: async () => ({ status: 'ok', mode: 'demo', outcome: 'succeeded' }),
        updateMaintenanceErrorComplete: async () => {
          throw new Error('CANARY_STEP2_SECRET');
        },
      },
    });
    seedOpenMaint(apiThrow2);
    apiThrow2.state.maintNoteDraft = 'note blocked check';
    apiThrow2.state.maintEditErrors = [{ ServiceCode: 'NET', InitStatusCode: 'I1', ProcessingDiretions: [{ ProcessingDiretionCode: 'P1', LevelId: 4 }] }];
    const resThrow2 = await apiThrow2.handleMaintSaveErrors();
    assert.equal(resThrow2.status, 'partial');
    assert.equal(resThrow2.completedStep, 'Ghi nhận ban đầu');
    assert.equal(resThrow2.remainingStep, 'Nguyên nhân lỗi');
    assert.ok(!resThrow2.message.includes('CANARY_STEP2_SECRET'));
    const nextRes = await apiThrow2.handleMaintAddNote();
    assert.equal(nextRes.reason, 'persisted_partial');
  }

  // T2.12 & T2.13: selectedSupId strict check + no contractInput auto-fill + input change during load aborts
  {
    let tkFetch = 0;
    let btFetch = 0;
    const tkDef = createDeferred();
    const api = createTicketUiHarness({
      adapters: {
        fetchDeploymentTicket: async () => {
          tkFetch += 1;
          return tkDef.promise;
        },
        fetchMaintenanceTicket: async () => {
          btFetch += 1;
          return {
            status: 'ok',
            contract: { contract: 'HNIAA7777', objId: 707 },
            tickets: [{ supId: 808, objId: 707, no: 'BT.1' }],
            ticket: { supId: 808, objId: 707, no: 'BT.1' },
          };
        },
      },
    });

    api.state.confirmAction = { id: 'deploy_ticket' };
    await api.loadDeployTicketModal('', 'abc');
    assert.equal(tkFetch, 0);
    assert.ok(api.state.deployError.includes('SupId'));

    api.state.confirmAction = { id: 'maint_ticket' };
    await api.loadMaintTicketModal('', -1);
    assert.equal(btFetch, 0);
    assert.ok(api.state.maintError.includes('SupId'));

    // Empty initial contractInput must NOT be overwritten on BT load
    api.state.contractInput = '';
    api.state.confirmAction = { id: 'maint_ticket' };
    await api.loadMaintTicketModal('', 0);
    assert.equal(api.state.contractInput, '', 'loadMaintTicketModal must not auto-fill empty contractInput');

    // Empty initial contractInput, user types new contract during TK await -> response discarded
    api.state.contractInput = '';
    api.state.confirmAction = { id: 'deploy_ticket' };
    const loadP = api.loadDeployTicketModal('', 0);
    api.state.contractInput = 'HNIAA9999';
    tkDef.resolve({ status: 'ok', summary: makeDeploySummary({ contract: 'HNIAA6666' }) });
    await loadP;
    assert.equal(api.state.deploySummary, null, 'Changing contractInput during initial load must discard old response');
  }

  // T2.14: Catalog out-of-order & pending read loader invalidated when write starts
  {
    const errSvc1Def = createDeferred();
    const errSvc2Def = createDeferred();
    const matCat1Def = createDeferred();
    const matCat2Def = createDeferred();
    const extrasDef = createDeferred();
    let matCall = 0;

    const api = createTicketUiHarness({
      adapters: {
        fetchMaintenanceErrorCatalog: async ({ serviceCodes }) => {
          return serviceCodes[0] === 'SVC1' ? errSvc1Def.promise : errSvc2Def.promise;
        },
        fetchMaintenanceMaterialCatalogs: async () => {
          matCall += 1;
          return matCall === 1 ? matCat1Def.promise : matCat2Def.promise;
        },
        fetchDeploymentPhones: async () => extrasDef.promise,
        fetchDeploymentEContracts: async () => ({ status: 'ok', rows: [{ Guid: 'OLD-G' }] }),
        syncDeploymentOnline: async (args) => {
          args.beforeDispatch();
          return { status: 'ok', outcome: 'succeeded' };
        },
      },
    });
    seedOpenMaint(api);
    api.state.maintErrServiceCode = 'SVC1';
    const pErr1 = api.loadMaintErrorCatalogForService('SVC1');
    api.state.maintErrServiceCode = 'SVC2';
    const pErr2 = api.loadMaintErrorCatalogForService('SVC2');
    errSvc2Def.resolve({ status: 'ok', data: { svc: 2 } });
    await pErr2;
    errSvc1Def.resolve({ status: 'ok', data: { svc: 1 } });
    await pErr1;
    assert.equal(api.state.maintErrorCatalog.SVC1, undefined, 'Stale service catalog response must be ignored');
    assert.deepEqual(api.state.maintErrorCatalog.SVC2, { svc: 2 });

    // Material catalog forceReload race
    const pMat1 = api.loadMaintMaterialCatalogs({ forceReload: true });
    const pMat2 = api.loadMaintMaterialCatalogs({ forceReload: true });
    matCat2Def.resolve({ status: 'ok', equipInfos: [{ IdCode: 2, Name: 'NEW' }] });
    await pMat2;
    matCat1Def.resolve({ status: 'ok', equipInfos: [{ IdCode: 1, Name: 'OLD' }] });
    await pMat1;
    assert.equal(api.state.maintEquipInfos[0].Name, 'NEW');

    // Pending extras read started BEFORE write is invalidated when write reserves op
    seedOpenDeploy(api);
    api.state.deployPhones = [{ PhoneToken: 'CUR' }];
    const pExtras = api.loadDeployExtrasForModal({ forceReload: true });
    await api.handleDeploySyncOnline();
    extrasDef.resolve({ status: 'ok', rows: [{ PhoneToken: 'STALE_PREWRITE' }] });
    await pExtras;
    assert.equal(api.state.deployPhones[0].PhoneToken, 'CUR');
  }

  // T2.15 & T2.16: Exact Signed/Pending + Live gates 0 calls + strict BT lengthLink/targetStatus
  {
    let gatedCalls = 0;
    const api = createTicketUiHarness({
      userscriptMode: true,
      adapters: {
        completeDeploymentTicket: async () => { gatedCalls += 1; return { status: 'ok', outcome: 'succeeded' }; },
        updateDeploymentCameraPhone: async () => { gatedCalls += 1; return { status: 'ok', outcome: 'succeeded' }; },
        updateMaintenanceEquipments: async () => { gatedCalls += 1; return { status: 'ok', outcome: 'succeeded' }; },
        updateMaintenanceServiceInit: async () => { gatedCalls += 1; return { status: 'ok', outcome: 'succeeded' }; },
        updateMaintenanceErrorComplete: async () => { gatedCalls += 1; return { status: 'ok', outcome: 'succeeded' }; },
        updateMaintenanceTicketInfoAndStatus: async () => { gatedCalls += 1; return { status: 'ok', outcome: 'succeeded' }; },
        returnMaintenanceTicketStatus: async () => { gatedCalls += 1; return { status: 'ok', outcome: 'succeeded' }; },
      },
    });
    assert.equal(api.uiTicketIsExactEContractSigned({ State: 'Signed' }), true);
    assert.equal(api.uiTicketIsExactEContractSigned({ State: 'Unsigned' }), false);
    assert.equal(api.uiTicketIsExactEContractPending({ State: 'Pending' }), true);
    assert.equal(api.uiTicketIsExactEContractPending({ State: 'NotPending' }), false);

    seedOpenDeploy(api);
    assert.equal((await api.handleDeployUpdateCameraPhone()).reason, 'missing_cmr_phone_item');
    assert.equal((await api.handleDeployComplete()).status, 'ok');
    assert.equal(gatedCalls, 1, 'Controlled Complete handler should call completeDeploymentTicket once');

    seedOpenMaint(api);
    assert.equal((await api.handleMaintSaveMaterials()).status, 'ok');
    api.state.maintEditErrors = [];
    assert.equal((await api.handleMaintSaveErrors()).status, 'validation_error'); // empty maintEditErrors blocks locally
    assert.equal((await api.handleMaintSaveInfoOrStatus(true)).status, 'ok');
    assert.equal((await api.handleMaintReturnStatus()).status, 'ok');

    // Non-status save_info must strictly reject invalid non-string lengthLink
    const callsBeforeInvalid = gatedCalls;
    api.state.maintLengthLink = { bad: 1 };
    const rBadLen = await api.handleMaintSaveInfoOrStatus(false);
    assert.equal(rBadLen.status, 'validation_error');
    assert.equal(gatedCalls, callsBeforeInvalid, 'Invalid draft must make 0 adapter calls');

    // Busy handlers invoked directly while busy must return write_in_flight without clobbering active notice
    api.state.deployBusyAction = 'sync_online';
    api.state.deployNotice = 'ACTIVE_NOTICE';
    assert.equal((await api.handleDeployComplete()).reason, 'write_in_flight');
    assert.equal((await api.handleDeployUpdateCameraPhone()).reason, 'write_in_flight');
    assert.equal(api.state.deployNotice, 'ACTIVE_NOTICE');
    api.state.deployBusyAction = '';

    api.state.maintBusyKey = 'add_note';
    api.state.maintNotice = 'ACTIVE_MAINT';
    assert.equal((await api.handleMaintSaveMaterials()).reason, 'write_in_flight');
    assert.equal((await api.handleMaintSaveErrors()).reason, 'write_in_flight');
    assert.equal((await api.handleMaintSaveInfoOrStatus(true)).reason, 'write_in_flight');
    assert.equal((await api.handleMaintReturnStatus()).reason, 'write_in_flight');
    assert.equal(api.state.maintNotice, 'ACTIVE_MAINT');
    api.state.maintBusyKey = '';
  }

  // T2.17: Real renderConfirmSheet fieldset disabled + Close outside fieldset + detached gen guard + async paste guard
  {
    let pastedClipboard = createDeferred();
    const api = createTicketUiHarness({
      clipboardReadText: () => pastedClipboard.promise,
    });
    seedOpenDeploy(api);
    api.state.deployBusyAction = 'sync_online';
    const sheetTree = api.renderConfirmSheet();
    const fieldsets = findNodes(sheetTree, (n) => n.tagName === 'FIELDSET');
    assert.equal(fieldsets.length, 1);
    assert.equal(fieldsets[0].disabled, true);

    // Capture listener inside busy fieldset stops propagation
    const innerBtn = findNodes(fieldsets[0], (n) => n.tagName === 'BUTTON')[0];
    let innerClicked = false;
    innerBtn.addEventListener('click', () => {
      innerClicked = true;
    });
    innerBtn.dispatchEvent('click');
    assert.equal(innerClicked, false, 'Capture guard on busy fieldset must block child clicks');

    // Close buttons in header & footer are OUTSIDE fieldset and remain clickable
    const closeBtns = findNodes(sheetTree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Đóng');
    assert.ok(closeBtns.length >= 2);
    closeBtns[0].dispatchEvent('click');
    assert.equal(api.state.confirmAction, null, 'Header Close outside fieldset must close modal even while busy');

    // Detached/old-generation fieldset blocks events even when no longer busy
    api.state.deployBusyAction = '';
    innerBtn.dispatchEvent('click');
    assert.equal(innerClicked, false, 'Stale-generation detached fieldset must block child events');

    // Async handlePasteContract discards result if modal opens during clipboard await
    api.state.contractInput = 'BEFORE111';
    const pasteP = api.handlePasteContract();
    api.state.confirmAction = { id: 'deploy_ticket' };
    pastedClipboard.resolve('AFTER222');
    await pasteP;
    assert.equal(api.state.contractInput, 'BEFORE111');

    // Persisted unknown lock renders banner text and disables write buttons (even if wrapper caller tried to clear disabled)
    const apiBlockedDom = createTicketUiHarness({
      adapters: {
        syncDeploymentOnline: async () => ({
          status: 'unknown',
          outcome: 'unknown',
          mutationAttempted: true,
          message: 'Chưa xác nhận',
        }),
      },
    });
    seedOpenDeploy(apiBlockedDom, { contract: 'HNIAA1121', objId: 111, supId: 211 });
    await apiBlockedDom.handleDeploySyncOnline();
    assert.equal(apiBlockedDom.isAnyTicketWriteBusy(), false);
    apiBlockedDom.state.deployTab = 'complete';
    const completeTree = apiBlockedDom.renderConfirmSheet();
    const bannerNodes = findNodes(completeTree, (n) => (n.textContent || '').includes('không tự mở khóa'));
    assert.ok(bannerNodes.length >= 1, 'Persisted unknown banner must explain reload does not unlock');
    const saveConstBtn = findNodes(
      completeTree,
      (n) => n.tagName === 'BUTTON' && /Lưu thông tin thi công/i.test(n.textContent || '')
    )[0];
    assert.ok(saveConstBtn && saveConstBtn.disabled === true, 'Construction write button must be disabled under persisted lock');
    apiBlockedDom.state.deployTab = 'equipment';
    const eqTree = apiBlockedDom.renderConfirmSheet();
    const clearMacBtn = findNodes(
      eqTree,
      (n) => n.tagName === 'BUTTON' && /Clear Mac/i.test(n.textContent || '')
    )[0];
    assert.ok(clearMacBtn && clearMacBtn.disabled === true, 'Clear Mac armed button must be disabled under persisted lock');
  }

  // T2.18: Stage 2A TK read-only lookup race/invalidation + real DOM render for history & equipment lookup tabs
  {
    const apptDef = createDeferred();
    const actDef = createDeferred();
    const eqHistDef = createDeferred();
    const api = createTicketUiHarness({
      adapters: {
        fetchDeploymentHistoryAppointment: async () => apptDef.promise,
        fetchDeploymentHistoryActivity: async () => actDef.promise,
        fetchDeploymentEquipmentHistory: async () => eqHistDef.promise,
        syncDeploymentOnline: async (args) => {
          args.beforeDispatch();
          return { status: 'ok', outcome: 'succeeded' };
        },
      },
    });
    const sum = seedOpenDeploy(api, { contract: 'HNIAA2026', objId: 505, supId: 606 });
    sum.ticket.ordersInfo = [
      {
        orderId: 99,
        orderCode: 'ORD-99',
        regCode: 'REG-99',
        orderStatus: 0,
        cusTypeName: 'Bán mới',
        createDate: '2026-12-11',
        createBy: 'sale.u',
        requestName: 'MobiSale',
        serviceInfos: [
          { serviceId: 10, serviceName: 'Internet', serviceStatus: 0, typeSaleName: 'Thường', packages: [] },
        ],
      },
    ];

    // Out-of-order sub-tab switch discards stale lookup response
    const pAppt = api.loadDeployLookupSection('appointment');
    const pAct = api.loadDeployLookupSection('activity');
    actDef.resolve({ status: 'ok', data: [{ description: 'ActNew', activityStatus: 'OK' }] });
    await pAct;
    apptDef.resolve({ status: 'ok', data: [{ contract: 'HNIAA2026', appointmentTimes: 9 }] });
    await pAppt;
    assert.equal(api.state.deployLookupKind, 'activity');
    assert.equal(api.state.deployLookupData.appointment, undefined);
    assert.equal(api.state.deployLookupData.activity[0].description, 'ActNew');

    // Pending equipment lookup started BEFORE write is invalidated when write starts
    const pEqHist = api.loadDeployEquipLookupSection('equip_history');
    await api.handleDeploySyncOnline();
    eqHistDef.resolve({ status: 'ok', data: [{ orderCode: 'STALE', equipments: [] }] });
    await pEqHist;
    assert.equal(api.state.deployEquipLookupData.equip_history, undefined);

    // Real DOM render of history tab (10-column service row + lookup tabs) and equipment tab (4 lookup buttons)
    api.state.deployTab = 'history';
    const historyTree = api.renderConfirmSheet();
    assert.ok(findNodes(historyTree, (n) => (n.textContent || '').includes('ORD-99')).length >= 1);
    assert.ok(findNodes(historyTree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Chờ xác minh').length === 1);

    api.state.deployTab = 'equipment';
    const equipmentTree = api.renderConfirmSheet();
    for (const label of ['Lịch sử vật tư', 'MAC tạm ứng', 'Vật tư nợ', 'Hoàn ứng VT']) {
      assert.equal(
        findNodes(equipmentTree, (n) => n.tagName === 'BUTTON' && n.textContent === label).length,
        1,
        `Missing read-only equipment lookup button: ${label}`
      );
    }
  }

  // T2.19: Stage 2B BT read-only lookup race/invalidation + real DOM render for lookup tab & notes
  {
    const apptDef = createDeferred();
    const esDef = createDeferred();
    const connDef = createDeferred();
    const api = createTicketUiHarness({
      adapters: {
        fetchMaintenanceAppointmentHistory: async () => apptDef.promise,
        fetchMaintenanceChecklistEs: async () => esDef.promise,
        fetchMaintenanceConnectionInfo: async () => connDef.promise,
        addMaintenanceDiscussion: async (args) => {
          args.beforeDispatch();
          return { status: 'ok', outcome: 'succeeded' };
        },
      },
    });
    seedOpenMaint(api, { contract: 'HNIAA3030', objId: 707, supId: 808 });

    // Out-of-order sub-tab switch discards stale response
    const pAppt = api.loadMaintLookupSection('appointment');
    const pEs = api.loadMaintLookupSection('checklist_es');
    esDef.resolve({ status: 'ok', data: [{ statusTitle: 'Chờ KT', createDate: '2026-12-11', createBy: 'cs', initDesc: 'ES' }] });
    await pEs;
    apptDef.resolve({ status: 'ok', data: [{ appointStt: 1 }] });
    await pAppt;
    assert.equal(api.state.maintLookupKind, 'checklist_es');
    assert.equal(api.state.maintLookupData.appointment, undefined);
    assert.equal(api.state.maintLookupData.checklist_es[0].statusTitle, 'Chờ KT');

    // Pending BT lookup started BEFORE write is invalidated when write reserves op
    const pConn = api.loadMaintLookupSection('connection');
    api.state.maintNoteDraft = 'Note test';
    await api.handleMaintAddNote();
    connDef.resolve({ status: 'ok', data: { ipAddress: 'STALE' } });
    await pConn;
    assert.equal(api.state.maintLookupData.connection, undefined);

    // Real DOM render of lookup tab displays all 6 buttons + transparent note on Checklist cu & Doctor T
    api.state.maintTab = 'lookup';
    const maintLookupTree = api.renderConfirmSheet();
    for (const label of ['Lịch sử hẹn', 'Lịch sử phân công', 'Checklist ES', 'Thiết bị lỗi', 'Thông số kết nối', 'Cài đặt HiFPT']) {
      assert.equal(
        findNodes(maintLookupTree, (n) => n.tagName === 'BUTTON' && n.textContent === label).length,
        1,
        `Missing BT read-only lookup button: ${label}`
      );
    }
    assert.ok(
      findNodes(maintLookupTree, (n) => (n.textContent || '').includes('Checklist cũ') && (n.textContent || '').includes('Doctor T')).length >= 1,
      'BT lookup tab must transparently note Checklist cu & Doctor T limitations'
    );
  }

  // T2.20: Stage 3A selectedSupId forwarding (number/string) & wrong/missing/duplicate response blocking
  {
    const deployForwarded = [];
    const maintForwarded = [];
    let deployMode = 'ok';
    let maintMode = 'ok';
    const api = createTicketUiHarness({
      adapters: {
        fetchDeploymentTicket: async (contractId, opts = {}) => {
          deployForwarded.push(opts.selectedSupId);
          const sum = makeDeploySummary({ contract: contractId || 'HNIAA1111', objId: 1001, supId: 2002 });
          if (deployMode === 'wrong_sup') {
            sum.ticket.supId = 2001;
          } else if (deployMode === 'dup_list') {
            sum.tickets = [
              { ...sum.ticket, supId: 2002 },
              { ...sum.ticket, supId: 2002 },
            ];
          } else if (deployMode === 'missing_ticket') {
            sum.ticket = null;
          } else if (deployMode === 'obj_mismatch') {
            sum.ticket.objId = 9999;
          }
          return { status: 'ok', summary: sum, equipments: {}, paymentInfo: null, modemMetrics: null };
        },
        fetchMaintenanceTicket: async (contractId, opts = {}) => {
          maintForwarded.push(opts.selectedSupId);
          const fx = makeMaintFixtures({ contract: contractId || 'HNIAA2222', objId: 3001, supId: 4002 });
          if (maintMode === 'wrong_sup') {
            fx.maintTicket.supId = 4001;
          } else if (maintMode === 'dup_list') {
            fx.maintTickets = [
              { ...fx.maintTicket, supId: 4002 },
              { ...fx.maintTicket, supId: 4002 },
            ];
          } else if (maintMode === 'missing_ticket') {
            fx.maintTicket = null;
          }
          return {
            status: 'ok',
            contract: fx.maintContract,
            userInfo: fx.maintUserInfo,
            comboConfig: [],
            ticketStatusCfg: { Backlogs: [10] },
            tickets: fx.maintTickets,
            ticket: fx.maintTicket,
          };
        },
      },
    });

    api.state.confirmAction = { id: 'deploy_ticket', label: 'TK' };
    api.state.contractInput = 'HNIAA1111';
    await api.loadDeployTicketModal('HNIAA1111', 2002);
    await api.loadDeployTicketModal('HNIAA1111', '2002');
    await api.loadDeployTicketModal('HNIAA1111', 0);
    assert.deepEqual(deployForwarded, [2002, 2002, 0]);
    assert.equal(api.state.deploySummary.ticket.supId, 2002);

    // Invalid selection blocked with zero adapter calls
    await api.loadDeployTicketModal('HNIAA1111', -5);
    assert.equal(deployForwarded.length, 3);
    assert.ok(api.state.deployError.includes('không hợp lệ'));
    assert.equal(api.state.deploySummary, null);

    for (const badMode of ['wrong_sup', 'dup_list', 'missing_ticket', 'obj_mismatch']) {
      deployMode = badMode;
      await api.loadDeployTicketModal('HNIAA1111', '2002');
      assert.equal(api.state.deploySummary, null, `TK must block bad selection mode ${badMode}`);
      assert.ok(api.state.deployError.includes('không khớp'));
    }

    api.state.confirmAction = { id: 'maint_ticket', label: 'BT' };
    api.state.contractInput = 'HNIAA2222';
    await api.loadMaintTicketModal('HNIAA2222', 4002);
    await api.loadMaintTicketModal('HNIAA2222', '4002');
    await api.loadMaintTicketModal('HNIAA2222', 0);
    assert.deepEqual(maintForwarded, [4002, 4002, 0]);
    assert.equal(api.state.maintTicket.supId, 4002);

    await api.loadMaintTicketModal('HNIAA2222', 'bad-id');
    assert.equal(maintForwarded.length, 3);
    assert.ok(api.state.maintError.includes('không hợp lệ'));
    assert.equal(api.state.maintTicket, null);

    for (const badMode of ['wrong_sup', 'dup_list', 'missing_ticket']) {
      maintMode = badMode;
      await api.loadMaintTicketModal('HNIAA2222', 4002);
      assert.equal(api.state.maintTicket, null, `BT must block bad selection mode ${badMode}`);
      assert.ok(api.state.maintError.includes('không khớp'));
    }
  }

  // T2.21: Stage 3A lookup race fixes (A -> cached B -> A, context change + spinner ownership, overlapping loading)
  {
    // Helper assertions across TK generic, TK equipment, and BT generic loaders
    let dApptDef = createDeferred();
    let dActDef = createDeferred();
    let dEqHistDef = createDeferred();
    let dDebtMacDef = createDeferred();
    let mApptDef = createDeferred();
    let mOperDef = createDeferred();

    const api = createTicketUiHarness({
      adapters: {
        fetchDeploymentHistoryAppointment: async () => dApptDef.promise,
        fetchDeploymentHistoryActivity: async () => dActDef.promise,
        fetchDeploymentEquipmentHistory: async () => dEqHistDef.promise,
        fetchDeploymentEquipmentDebtMac: async () => dDebtMacDef.promise,
        fetchMaintenanceAppointmentHistory: async () => mApptDef.promise,
        fetchMaintenanceOperatingInfo: async () => mOperDef.promise,
      },
    });

    // 1. TK generic lookup: cache B -> start A -> switch cached B -> resolve A (ignored); context mutation settles spinner; overlap keeps newer spinner
    seedOpenDeploy(api, { contract: 'HNIAA5001', objId: 501, supId: 601 });
    const pB1 = api.loadDeployLookupSection('activity');
    dActDef.resolve({ status: 'ok', data: [{ description: 'CachedB', activityStatus: 'OK' }] });
    await pB1;

    dApptDef = createDeferred();
    const pA1 = api.loadDeployLookupSection('appointment');
    assert.equal(api.state.deployLookupLoading, true);
    await api.loadDeployLookupSection('activity'); // cached hit resets seq & spinner
    assert.equal(api.state.deployLookupLoading, false);
    dApptDef.resolve({ status: 'ok', data: [{ appointmentTimes: 99 }] });
    await pA1;
    assert.equal(api.state.deployLookupData.appointment, undefined);
    assert.equal(api.state.deployLookupKind, 'activity');

    // Context input change settles same-owned spinner cleanly without committing stale data
    dApptDef = createDeferred();
    const pA2 = api.loadDeployLookupSection('appointment');
    assert.equal(api.state.deployLookupLoading, true);
    api.state.contractInput = 'OTHER999';
    dApptDef.resolve({ status: 'ok', data: [{ appointmentTimes: 77 }] });
    await pA2;
    assert.equal(api.state.deployLookupLoading, false);
    assert.equal(api.state.deployLookupData.appointment, undefined);

    // Overlapping: old A rejects AFTER new B starts -> B stays loading until B resolves
    api.state.contractInput = 'HNIAA5001';
    dApptDef = createDeferred();
    dActDef = createDeferred();
    const pOld = api.loadDeployLookupSection('appointment');
    const pNew = api.loadDeployLookupSection('activity', { forceReload: true });
    assert.equal(api.state.deployLookupLoading, true);
    dApptDef.reject(new Error('network abort'));
    await pOld;
    assert.equal(api.state.deployLookupLoading, true, 'Older request MUST NOT clear newer loading spinner');
    dActDef.resolve({ status: 'ok', data: [{ description: 'FreshAct' }] });
    await pNew;
    assert.equal(api.state.deployLookupLoading, false);
    assert.equal(api.state.deployLookupData.activity[0].description, 'FreshAct');

    // 2. TK equipment lookup: cache B -> start A -> switch cached B -> resolve A (ignored); objId mutation settles spinner
    const pEqB = api.loadDeployEquipLookupSection('debt_mac');
    dDebtMacDef.resolve({ status: 'ok', data: [{ mac: 'AA:BB' }] });
    await pEqB;

    const pEqA1 = api.loadDeployEquipLookupSection('equip_history');
    assert.equal(api.state.deployEquipLookupLoading, true);
    await api.loadDeployEquipLookupSection('debt_mac');
    assert.equal(api.state.deployEquipLookupLoading, false);
    dEqHistDef.resolve({ status: 'ok', data: [{ orderCode: 'STALE' }] });
    await pEqA1;
    assert.equal(api.state.deployEquipLookupData.equip_history, undefined);

    dEqHistDef = createDeferred();
    const pEqA2 = api.loadDeployEquipLookupSection('equip_history');
    api.state.deploySummary.objId = 9999; // ObjId mismatch
    dEqHistDef.resolve({ status: 'ok', data: [{ orderCode: 'STALE2' }] });
    await pEqA2;
    assert.equal(api.state.deployEquipLookupLoading, false);
    assert.equal(api.state.deployEquipLookupData.equip_history, undefined);

    // Older A settles after new B starts -> B keeps spinner until B resolves
    api.state.deploySummary.objId = 501;
    dEqHistDef = createDeferred();
    dDebtMacDef = createDeferred();
    const pEqOld = api.loadDeployEquipLookupSection('equip_history');
    const pEqNew = api.loadDeployEquipLookupSection('debt_mac', { forceReload: true });
    dEqHistDef.resolve({ status: 'ok', data: [] });
    await pEqOld;
    assert.equal(api.state.deployEquipLookupLoading, true);
    dDebtMacDef.resolve({ status: 'ok', data: [{ mac: 'NEW' }] });
    await pEqNew;
    assert.equal(api.state.deployEquipLookupLoading, false);
    assert.equal(api.state.deployEquipLookupData.debt_mac[0].mac, 'NEW');

    // 3. BT generic lookup: cache B -> start A -> switch cached B -> resolve A (ignored); close/reopen & overlap spinner safety
    seedOpenMaint(api, { contract: 'HNIAA5002', objId: 702, supId: 802 });
    const pMB = api.loadMaintLookupSection('appointment');
    mApptDef.resolve({ status: 'ok', data: [{ appointStt: 1 }] });
    await pMB;

    const pMA1 = api.loadMaintLookupSection('operating');
    assert.equal(api.state.maintLookupLoading, true);
    await api.loadMaintLookupSection('appointment'); // cached hit
    assert.equal(api.state.maintLookupLoading, false);
    mOperDef.resolve({ status: 'ok', data: [{ name: 'StaleOp', insideAccount: 's' }] });
    await pMA1;
    assert.equal(api.state.maintLookupData.operating, undefined);

    // Input change while pending settles spinner cleanly
    mOperDef = createDeferred();
    const pMA2 = api.loadMaintLookupSection('operating');
    api.state.contractInput = 'CHANGED99';
    mOperDef.resolve({ status: 'ok', data: [{ name: 'Stale2', insideAccount: 's2' }] });
    await pMA2;
    assert.equal(api.state.maintLookupLoading, false);
    assert.equal(api.state.maintLookupData.operating, undefined);

    // Close/reopen during pending request discards stale result
    api.state.contractInput = 'HNIAA5002';
    mOperDef = createDeferred();
    const pMAClose = api.loadMaintLookupSection('operating');
    api.resetConfirmState();
    seedOpenMaint(api, { contract: 'HNIAA5002', objId: 702, supId: 802, gen: api.state.confirmGeneration });
    mOperDef.resolve({ status: 'ok', data: [{ name: 'OldGen', insideAccount: 'o' }] });
    await pMAClose;
    assert.equal(api.state.maintLookupData.operating, undefined);
    assert.equal(api.state.maintLookupLoading, false);

    // Overlap: old operating resolves AFTER new appointment starts -> new stays loading until resolved
    mOperDef = createDeferred();
    mApptDef = createDeferred();
    const pMOpOld = api.loadMaintLookupSection('operating');
    const pMApNew = api.loadMaintLookupSection('appointment', { forceReload: true });
    mOperDef.resolve({ status: 'ok', data: [{ name: 'Old', insideAccount: 'o' }] });
    await pMOpOld;
    assert.equal(api.state.maintLookupLoading, true);
    mApptDef.resolve({ status: 'ok', data: [{ appointStt: 3 }] });
    await pMApNew;
    assert.equal(api.state.maintLookupLoading, false);
    assert.equal(api.state.maintLookupData.appointment[0].appointStt, 3);
  }

  // T2.22: Stage 3A Đội trưởng (operating) TK & BT buttons + 4 safe cards fields + empty state
  {
    const tkCalls = [];
    const btCalls = [];
    const api = createTicketUiHarness({
      adapters: {
        fetchDeploymentOperatingInfo: async (args) => {
          tkCalls.push(args);
          return {
            status: 'ok',
            data: [
              {
                name: '<img src=x onerror=alert(1)>Đội trưởng TK',
                insideAccount: 'dt.tk',
                insideEmail: 'dt.tk@example.invalid',
                empPhone: '0900000010',
              },
            ],
          };
        },
        fetchMaintenanceOperatingInfo: async (args) => {
          btCalls.push(args);
          return {
            status: 'ok',
            data: [
              {
                name: 'Đội trưởng BT',
                insideAccount: 'dt.bt',
                insideEmail: 'dt.bt@example.invalid',
                empPhone: '0900000011',
              },
            ],
          };
        },
      },
    });

    seedOpenDeploy(api, { contract: 'HNIAA6001', objId: 6001, supId: 7001 });
    api.state.deployTab = 'history';
    let tree = api.renderConfirmSheet();
    const tkBtn = findNodes(tree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Đội trưởng')[0];
    assert.ok(tkBtn, 'TK history tab must render Đội trưởng button');
    await api.loadDeployLookupSection('operating');
    assert.deepEqual(JSON.parse(JSON.stringify(tkCalls[0])), {
      contract: 'HNIAA6001',
      objId: 6001,
      supId: 7001,
      status: 6,
      grant: 'test-grant',
    });
    tree = api.renderConfirmSheet();
    for (const expectedText of ['<img src=x onerror=alert(1)>Đội trưởng TK', 'dt.tk', 'dt.tk@example.invalid', '0900000010']) {
      assert.ok(findNodes(tree, (n) => n.textContent === expectedText).length >= 1, `TK missing ${expectedText}`);
    }

    seedOpenMaint(api, { contract: 'HNIAA6002', objId: 6002, supId: 7002 });
    api.state.maintTab = 'lookup';
    let btTree = api.renderConfirmSheet();
    const btBtn = findNodes(btTree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Đội trưởng')[0];
    assert.ok(btBtn, 'BT lookup tab must render Đội trưởng button');
    await api.loadMaintLookupSection('operating');
    assert.deepEqual(JSON.parse(JSON.stringify(btCalls[0])), { objId: 6002, supId: 7002, userLogin: 'ktv.test' });
    btTree = api.renderConfirmSheet();
    for (const expectedText of ['Đội trưởng BT', 'dt.bt', 'dt.bt@example.invalid', '0900000011']) {
      assert.ok(findNodes(btTree, (n) => n.textContent === expectedText).length >= 1, `BT missing ${expectedText}`);
    }
  }

  // T2.23: Stage 3A Giục tiến độ history, local preview (demo & live mode, 0 writes, 0 opRegistry), disabled send & composerError on latest=null
  {
    const urgentCombo = [
      {
        ParentName: 'TicketUrgentProgressStatus',
        Datas: [
          { Value: 2, Tittle: 'Đang xử lý' },
          { Value: 1, Tittle: 'Đã xử lý' },
        ],
      },
    ];
    let netCalls = 0;
    const hadGm = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
    const prevGm = globalThis.GM_xmlhttpRequest;
    globalThis.GM_xmlhttpRequest = () => {
      netCalls += 1;
    };
    try {
      let fetchMode = 'open';
      const api = createTicketUiHarness({
        adapters: {
          fetchMaintenanceUrgentDetail: async () => {
            if (fetchMode === 'null_latest_err') {
              return {
                status: 'ok',
                data: {
                  items: [{ id: 901, urgentNumber: 2, status: 2, statusTitle: 'Đang xử lý', urgentTypeLabel: 'Khẩn cấp' }],
                  latest: null,
                  statusOptions: [
                    { value: 2, title: 'Đang xử lý', isDone: false },
                    { value: 1, title: 'Đã xử lý', isDone: true },
                  ],
                  composerError: 'Phát hiện 2 lần giục trùng UrgentNumber cao nhất (2); tạm khóa soạn phản hồi.',
                },
              };
            }
            return {
              status: 'ok',
              data: {
                items: [
                  {
                    id: 902,
                    urgentNumber: 2,
                    status: 2,
                    statusTitle: 'Đang xử lý',
                    isDone: false,
                    note: 'Khách giục lần 2',
                    urgentTypeLabel: 'Khẩn cấp',
                    department: 'CSKH',
                    createAt: '2026-12-11T09:00:00',
                    createBy: 'cskh.a',
                    latestReplyNote: 'Đã hẹn khách',
                    replyValid: true,
                    replyError: '',
                  },
                ],
                latest: {
                  id: 902,
                  urgentNumber: 2,
                  status: 2,
                  statusTitle: 'Đang xử lý',
                  isDone: false,
                  latestReplyNote: 'Đã hẹn khách',
                  replyValid: true,
                  replyError: '',
                },
                statusOptions: [
                  { value: 2, title: 'Đang xử lý', isDone: false },
                  { value: 1, title: 'Đã xử lý', isDone: true },
                ],
                composerError: '',
              },
            };
          },
        },
      });

      const fx = seedOpenMaint(api, { contract: 'HNIAA7001', objId: 7001, supId: 8001 });
      fx.maintTicket.srCode = 'SR-7001';
      api.state.maintComboConfig = urgentCombo;
      api.state.maintTicketStatusCfg = { Backlogs: [10] };
      api.state.maintTab = 'lookup';

      await api.loadMaintLookupSection('urgent');
      let tree = api.renderConfirmSheet();
      assert.ok(findNodes(tree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Giục tiến độ').length === 1);
      assert.ok(findNodes(tree, (n) => n.textContent === 'Khách giục lần 2').length >= 1);

      const previewBtn = findNodes(tree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Xem trước (không gửi)')[0];
      const sendBtn = findNodes(tree, (n) => n.tagName === 'BUTTON' && /Gửi lên FOX-ERP/.test(n.textContent || ''))[0];
      assert.ok(previewBtn && previewBtn.disabled === false);
      assert.ok(sendBtn && sendBtn.disabled === true, 'Send button MUST remain disabled');

      // Repeated preview clicks in both demo and live mode trigger ZERO network and ZERO opRegistry mutations
      previewBtn.dispatchEvent('click');
      api.setUserscriptMode(true);
      const livePreview = api.handleMaintPreviewUrgentReply();
      assert.equal(livePreview.status, 'ok');
      assert.equal(livePreview.mode, 'preview');
      assert.equal(livePreview.mutationAttempted, false);
      assert.equal(livePreview.payload.TicketCode, 'SR-7001');
      assert.equal(livePreview.payload.Account, 'ktv.test');
      assert.equal(livePreview.payload.ChatLevel, 2);
      assert.equal(livePreview.payload.ParentId, 902);
      assert.equal(api.ticketOpRegistry.size, 0);

      tree = api.renderConfirmSheet();
      const previewBanner = findNodes(tree, (n) => n.getAttribute && n.getAttribute('data-tone') === 'info')[0];
      assert.ok(previewBanner, 'Preview must render with info tone, not success');
      assert.ok(findNodes(previewBanner, (n) => n.textContent === 'Chỉ xem trước — chưa gửi FOX-ERP').length === 1);
      assert.ok(findNodes(previewBanner, (n) => n.textContent === 'Chưa gửi FOX-ERP (chỉ xem trước)').length === 1);

      // Direct blocked send handler (even when fake disabled click invoked or called directly)
      sendBtn.dispatchEvent('click');
      const blkRes = api.handleMaintSendUrgentReplyBlocked();
      assert.equal(blkRes.status, 'error');
      assert.equal(blkRes.reason, 'unverified_urgent_reply_readback');
      assert.equal(blkRes.mutationAttempted, false);
      assert.equal(netCalls, 0);
      assert.equal(api.ticketOpRegistry.size, 0);

      // Missing SrCode disables composer and direct preview fails
      fx.maintTicket.srCode = '';
      tree = api.renderConfirmSheet();
      const disabledPreviewBtn = findNodes(tree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Xem trước (không gửi)')[0];
      assert.equal(disabledPreviewBtn.disabled, true);
      assert.equal(api.handleMaintPreviewUrgentReply().reason, 'missing_srcode');

      // latest=null with composerError must render error banner visibly
      fx.maintTicket.srCode = 'SR-7001';
      fetchMode = 'null_latest_err';
      await api.loadMaintLookupSection('urgent', { forceReload: true });
      tree = api.renderConfirmSheet();
      assert.ok(
        findNodes(tree, (n) => (n.textContent || '').includes('trùng UrgentNumber cao nhất')).length >= 1,
        'composerError must display even when latest is null'
      );
      assert.equal(netCalls, 0);
    } finally {
      if (hadGm) globalThis.GM_xmlhttpRequest = prevGm;
      else delete globalThis.GM_xmlhttpRequest;
    }
  }

  // T2.24: Stage 3A urgent draft reset, stale callback detachment, off-tab/busy block, main input DOM clear, parent/catalog/ticket switch
  {
    const urgentCombo = [
      { ParentName: 'TicketUrgentProgressStatus', Datas: [{ Value: 2, Tittle: 'Đang xử lý' }, { Value: 1, Tittle: 'Đã xử lý' }] },
    ];
    let loadCount = 0;
    let mockDetailMode = 'normal';
    const api = createTicketUiHarness({
      adapters: {
        fetchMaintenanceTicketDetail: async () => ({
          status: 'ok',
          materials: [],
          initAndErrors: [],
          discussions: [],
          reimbursementStatus: 0,
          bbntRecords: [],
        }),
        fetchMaintenanceUrgentDetail: async ({ supId }) => {
          loadCount += 1;
          if (mockDetailMode === 'null_latest') {
            return {
              status: 'ok',
              data: {
                items: [{ id: 910 + supId, urgentNumber: 2, status: 2, replyValid: true, statusTitle: 'Đang xử lý', urgentTypeLabel: 'Khẩn cấp' }],
                latest: null,
                statusOptions: [{ value: 2, title: 'Đang xử lý', isDone: false }],
                composerError: 'Bản ghi lỗi cấu trúc; khóa soạn.',
              },
            };
          }
          const num = mockDetailMode === 'next_parent' ? 3 : 2;
          const idBase = mockDetailMode === 'next_parent' ? 990 : 910;
          return {
            status: 'ok',
            data: {
              items: [{ id: idBase + supId, urgentNumber: num, status: 2, replyValid: true, statusTitle: 'Đang xử lý', urgentTypeLabel: 'Khẩn cấp' }],
              latest: { id: idBase + supId, urgentNumber: num, status: 2, isDone: false, latestReplyNote: 'Prefill ' + loadCount, replyValid: true },
              statusOptions: [{ value: 2, title: 'Đang xử lý', isDone: false }, { value: 1, title: 'Đã xử lý', isDone: true }],
              composerError: '',
            },
          };
        },
      },
    });
    const fx = seedOpenMaint(api, { contract: 'HNIAA7002', objId: 7002, supId: 8002 });
    const secondTicket = { ...fx.maintTicket, supId: 8003, srCode: 'SR-7003', no: 'BT.HNIAA7002.2' };
    fx.maintTicket.srCode = 'SR-7002';
    api.state.maintTickets = [fx.maintTicket, secondTicket];
    api.state.maintComboConfig = urgentCombo;
    api.state.maintTicketStatusCfg = { Backlogs: [10] };
    api.state.maintTab = 'lookup';
    api.state.isOpen = true;

    await api.loadMaintLookupSection('urgent');
    api.render();
    const oldNote = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-urgent-notes')[0];
    const oldSelect = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-urgent-status')[0];
    const oldPreviewBtn = findNodes(api.confirmLayer, (n) => n.tagName === 'BUTTON' && n.textContent === 'Xem trước (không gửi)')[0];

    // Preview works on mounted DOM; raw main-input edit clears preview state & confirmLayer DOM WITHOUT redrawing mainInput
    assert.equal(api.handleMaintPreviewUrgentReply().status, 'ok');
    api.render();
    const mainInput = findNodes(api.rootContainer, (n) => n.id === 'ri-contract-field')[0];
    assert.ok(mainInput && mainInput.value === 'HNIAA7002');
    assert.equal(findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-urgent-feedback')[0].childNodes.length, 1);

    mainInput.value = 'OTHER999';
    mainInput.dispatchEvent('input');
    assert.equal(findNodes(api.rootContainer, (n) => n.id === 'ri-contract-field')[0], mainInput, 'Raw input edit must only redraw confirmLayer, not main input');
    assert.equal(mainInput.value, 'OTHER999');
    assert.equal(api.state.maintUrgentReplyPreview, null);
    assert.equal(findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-urgent-feedback')[0].childNodes.length, 0);

    // Restore contractInput and re-preview -> note input clears BOTH preview state & feedback DOM without re-rendering textarea
    api.state.contractInput = 'HNIAA7002';
    assert.equal(api.handleMaintPreviewUrgentReply().status, 'ok');
    api.render();
    const feedbackBefore = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-urgent-feedback')[0];
    assert.ok(feedbackBefore && feedbackBefore.childNodes.length === 1);
    const liveNote = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-urgent-notes')[0];
    liveNote.value = 'Ghi chú mới';
    liveNote.dispatchEvent('input');
    assert.equal(api.state.maintUrgentReplyPreview, null);
    assert.equal(api.state.maintUrgentReplyDraft.notes, 'Ghi chú mới');
    assert.equal(feedbackBefore.textContent, '');
    assert.equal(feedbackBefore.childNodes.length, 0);

    // Status select change clears preview cleanly
    assert.equal(api.handleMaintPreviewUrgentReply().status, 'ok');
    api.render();
    const liveSelect = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-urgent-status')[0];
    liveSelect.value = '1';
    liveSelect.dispatchEvent('change');
    assert.equal(api.state.maintUrgentReplyPreview, null);
    assert.equal(api.state.maintUrgentReplyDraft.status, '1');
    assert.equal(findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-urgent-feedback')[0].childNodes.length, 0);

    // Re-rendering SAME parent invalidates old detached callbacks (oldTree listeners)
    oldNote.value = 'HIJACKED';
    oldNote.dispatchEvent('input');
    oldSelect.value = '2';
    oldSelect.dispatchEvent('change');
    oldPreviewBtn.dispatchEvent('click');
    assert.equal(api.state.maintUrgentReplyDraft.notes, 'Ghi chú mới');
    assert.equal(api.state.maintUrgentReplyDraft.status, '1');
    assert.equal(api.state.maintUrgentReplyPreview, null);

    // Direct preview blocked when off-tab, wrong lookup kind, loading, or write-busy; clears stale preview
    api.state.maintUrgentReplyDraft.status = '2';
    api.handleMaintPreviewUrgentReply();
    assert.equal(api.state.maintUrgentReplyPreview.status, 'ok');
    api.state.maintTab = 'overview';
    assert.equal(api.handleMaintPreviewUrgentReply().reason, 'urgent_preview_not_active');
    assert.equal(api.state.maintUrgentReplyPreview, null);
    api.state.maintTab = 'lookup';
    api.state.maintLookupKind = 'appointment';
    assert.equal(api.handleMaintPreviewUrgentReply().reason, 'urgent_preview_not_active');
    api.state.maintLookupKind = 'urgent';
    api.state.maintLookupLoading = true;
    assert.equal(api.handleMaintPreviewUrgentReply().reason, 'urgent_lookup_loading');
    api.state.maintLookupLoading = false;

    api.handleMaintPreviewUrgentReply();
    assert.equal(api.state.maintUrgentReplyPreview.status, 'ok');
    api.state.maintBusyKey = 'saving';
    const busyRes = api.handleMaintPreviewUrgentReply();
    assert.equal(busyRes.reason, 'write_in_flight');
    assert.equal(busyRes.mutationAttempted, false);
    assert.equal(api.state.maintUrgentReplyPreview, null);
    api.state.maintBusyKey = '';

    // Catalog/backlog becoming invalid clears/hides prior preview
    api.handleMaintPreviewUrgentReply();
    assert.equal(api.state.maintUrgentReplyPreview.status, 'ok');
    api.state.maintTicketStatusCfg = { Backlogs: [999] };
    const noBacklogTree = api.renderConfirmSheet();
    assert.equal(api.state.maintUrgentReplyPreview, null);
    assert.equal(findNodes(noBacklogTree, (n) => n.id === 'ri-maint-urgent-feedback')[0].childNodes.length, 0);
    api.state.maintTicketStatusCfg = { Backlogs: [10] };

    // Parent ID / ChatLevel change invalidates preview & stale callbacks; latest=null clears preview too
    api.handleMaintPreviewUrgentReply();
    assert.equal(api.state.maintUrgentReplyPreview.status, 'ok');
    const treeBeforeParentChange = api.renderConfirmSheet();
    const parent1Note = findNodes(treeBeforeParentChange, (n) => n.id === 'ri-maint-urgent-notes')[0];
    mockDetailMode = 'next_parent';
    await api.loadMaintLookupSection('urgent', { forceReload: true });
    assert.equal(api.state.maintUrgentReplyPreview, null);
    assert.equal(api.state.maintLookupData.urgent.latest.urgentNumber, 3);
    parent1Note.value = 'OLD_PARENT_MUTATION';
    parent1Note.dispatchEvent('input');
    assert.notEqual(api.state.maintUrgentReplyDraft.notes, 'OLD_PARENT_MUTATION');

    mockDetailMode = 'null_latest';
    api.handleMaintPreviewUrgentReply();
    assert.equal(api.state.maintUrgentReplyPreview.status, 'ok');
    await api.loadMaintLookupSection('urgent', { forceReload: true });
    assert.equal(api.state.maintUrgentReplyPreview, null);
    assert.equal(api.state.maintUrgentReplyDraft, null);
    const nullLatestTree = api.renderConfirmSheet();
    assert.ok(findNodes(nullLatestTree, (n) => (n.textContent || '').includes('Bản ghi lỗi cấu trúc')).length >= 1);
    parent1Note.dispatchEvent('input');
    assert.equal(api.state.maintUrgentReplyDraft, null);

    // invalidatePendingTicketLoaders('bt') deletes ONLY urgent cache (keeps appointment cache), clears draft, & renderConfirm NEVER revives draft
    mockDetailMode = 'normal';
    await api.loadMaintLookupSection('urgent', { forceReload: true });
    api.state.maintLookupData.appointment = [{ appointStt: 1 }];
    api.invalidatePendingTicketLoaders('bt');
    assert.equal(api.state.maintLookupData.urgent, undefined);
    assert.equal(api.state.maintLookupData.appointment[0].appointStt, 1);
    assert.equal(api.state.maintUrgentReplyDraft, null);
    const postInvalidateTree = api.renderConfirmSheet();
    assert.equal(api.state.maintUrgentReplyDraft, null, 'renderConfirm MUST NOT revive invalidated urgent draft');
    assert.ok(findNodes(postInvalidateTree, (n) => (n.textContent || '').includes('Chưa có dữ liệu giục tiến độ')).length >= 1);

    // Actual ticket switch (keep maintTab='overview' to avoid extra lookup) clears urgent draft/preview/cache and invalidates old callbacks
    api.state.maintTab = 'lookup';
    await api.loadMaintLookupSection('urgent', { forceReload: true });
    api.handleMaintPreviewUrgentReply();
    const switchPreTree = api.renderConfirmSheet();
    const preSwitchNote = findNodes(switchPreTree, (n) => n.id === 'ri-maint-urgent-notes')[0];
    api.state.maintTab = 'overview';
    await api.switchMaintTicketSupId(8003);
    assert.equal(api.state.maintTicket.supId, 8003);
    assert.equal(api.state.maintLookupData.urgent, undefined);
    assert.equal(api.state.maintUrgentReplyDraft, null);
    assert.equal(api.state.maintUrgentReplyPreview, null);
    preSwitchNote.value = 'STALE_SWITCH';
    preSwitchNote.dispatchEvent('input');
    assert.equal(api.state.maintUrgentReplyDraft, null);

    // resetConfirmState clears urgent state & cache
    api.state.maintTab = 'lookup';
    await api.loadMaintLookupSection('urgent', { forceReload: true });
    api.handleMaintPreviewUrgentReply();
    api.resetConfirmState();
    assert.equal(api.state.maintUrgentReplyDraft, null);
    assert.equal(api.state.maintUrgentReplyPreview, null);
    assert.equal(api.state.maintLookupData.urgent, undefined);
  }

  // T2.25: Table-driven same-kind return race (preload B -> pending A(old) -> cached B -> A(new) -> resolve A(old) while A(new) pending -> resolve A(new)) across all 3 loaders
  {
    const raceCases = [
      {
        name: 'TK generic lookup (appointment -> activity -> appointment)',
        adapterA: 'fetchDeploymentHistoryAppointment',
        adapterB: 'fetchDeploymentHistoryActivity',
        kindA: 'appointment',
        kindB: 'activity',
        loadingKey: 'deployLookupLoading',
        dataKey: 'deployLookupData',
        seed: (api) => seedOpenDeploy(api, { contract: 'HNIAA8001', objId: 8001, supId: 9001 }),
        load: (api, k, opts) => api.loadDeployLookupSection(k, opts),
        dataB: [{ description: 'CachedB' }],
        dataAOld: [{ contract: 'STALE_OLD', appointmentTimes: 1 }],
        dataANew: [{ contract: 'FRESH_NEW', appointmentTimes: 9 }],
        verifyNew: (val) => val && val[0] && val[0].appointmentTimes === 9,
      },
      {
        name: 'TK equip lookup (equip_history -> debt_mac -> equip_history)',
        adapterA: 'fetchDeploymentEquipmentHistory',
        adapterB: 'fetchDeploymentEquipmentDebtMac',
        kindA: 'equip_history',
        kindB: 'debt_mac',
        loadingKey: 'deployEquipLookupLoading',
        dataKey: 'deployEquipLookupData',
        seed: (api) => seedOpenDeploy(api, { contract: 'HNIAA8002', objId: 8002, supId: 9002 }),
        load: (api, k, opts) => api.loadDeployEquipLookupSection(k, opts),
        dataB: [{ mac: 'BB:CC' }],
        dataAOld: [{ orderCode: 'OLD_EQ' }],
        dataANew: [{ orderCode: 'NEW_EQ' }],
        verifyNew: (val) => val && val[0] && val[0].orderCode === 'NEW_EQ',
      },
      {
        name: 'BT generic lookup (operating -> appointment -> operating)',
        adapterA: 'fetchMaintenanceOperatingInfo',
        adapterB: 'fetchMaintenanceAppointmentHistory',
        kindA: 'operating',
        kindB: 'appointment',
        loadingKey: 'maintLookupLoading',
        dataKey: 'maintLookupData',
        seed: (api) => seedOpenMaint(api, { contract: 'HNIAA8003', objId: 8003, supId: 9003 }),
        load: (api, k, opts) => api.loadMaintLookupSection(k, opts),
        dataB: [{ appointStt: 1 }],
        dataAOld: [{ name: 'OldOp', insideAccount: 'old' }],
        dataANew: [{ name: 'NewOp', insideAccount: 'new' }],
        verifyNew: (val) => val && val[0] && val[0].insideAccount === 'new',
      },
    ];

    for (const tc of raceCases) {
      let aCount = 0;
      const defB = createDeferred();
      const defAOld = createDeferred();
      const defANew = createDeferred();
      const api = createTicketUiHarness({
        adapters: {
          [tc.adapterB]: async () => defB.promise,
          [tc.adapterA]: async () => {
            aCount += 1;
            return aCount === 1 ? defAOld.promise : defANew.promise;
          },
        },
      });
      tc.seed(api);

      // 1. Preload cache B
      const pB = tc.load(api, tc.kindB);
      defB.resolve({ status: 'ok', data: tc.dataB });
      await pB;

      // 2. Start pending A(old), switch to cached B, then return to A(new)
      const pAOld = tc.load(api, tc.kindA);
      assert.equal(api.state[tc.loadingKey], true, `${tc.name}: A(old) pending`);
      await tc.load(api, tc.kindB);
      assert.equal(api.state[tc.loadingKey], false, `${tc.name}: cached B settles loading`);

      const pANew = tc.load(api, tc.kindA);
      assert.equal(api.state[tc.loadingKey], true, `${tc.name}: A(new) pending`);

      // 3. Resolve A(old) WHILE A(new) still pending -> A data stays undefined and A(new) keeps spinner true
      defAOld.resolve({ status: 'ok', data: tc.dataAOld });
      await pAOld;
      assert.equal(api.state[tc.dataKey][tc.kindA], undefined, `${tc.name}: stale A(old) must be discarded`);
      assert.equal(api.state[tc.loadingKey], true, `${tc.name}: A(old) must not clear A(new) loading`);

      // 4. Resolve A(new) -> ONLY A(new) committed and loading settles false
      defANew.resolve({ status: 'ok', data: tc.dataANew });
      await pANew;
      assert.equal(api.state[tc.loadingKey], false, `${tc.name}: A(new) settles loading`);
      assert.ok(tc.verifyNew(api.state[tc.dataKey][tc.kindA]), `${tc.name}: A(new) must commit exact new data`);
    }
  }

  // T2.26: Stage 3B BT Phân tuyến (read-only catalog + cascading UI + local preview + locked send + stale/race/reset)
  {
    const demarcCombo = [
      {
        ParentName: 'MaintenanceReasonAssignManual',
        Datas: [
          { Value: 1, Tittle: 'Điều phối KTV bảo trì' },
          { Value: 2, Tittle: 'KTV bận / chuyển ca hỗ trợ' },
        ],
      },
    ];
    let ccoMode = 'ok';
    let deferredMode = false;
    let pendingDefs = [];
    let catalogCallCount = 0;

    const buildMockCatalog = (supporter) => {
      if (!String(supporter || '').trim()) {
        return {
          status: 'ok',
          mode: 'live',
          data: {
            canLoad: false,
            blockedReason: 'missing_partner',
            composerError:
              'Phiếu chưa có thông tin đối tác (Partner), vui lòng dùng chức năng "Chuyển đối tác" trước khi phân tuyến!',
            locationId: 79,
            supporter: '',
            partners: [],
            blocks: [],
            employees: [],
            reasonOptions: [{ value: 1, title: 'Điều phối KTV bảo trì' }, { value: 2, title: 'KTV bận / chuyển ca hỗ trợ' }],
            composerReason: '',
          },
        };
      }
      if (ccoMode === 'malformed') {
        return {
          status: 'ok',
          mode: 'live',
          data: {
            canLoad: true,
            blockedReason: '',
            locationId: 79,
            supporter: String(supporter),
            partners: [{ partnerId: '22', title: 'TIN-HCM' }],
            blocks: [{ id: '55', partnerId: '22', title: 'Block 55' }],
            employees: [{ codeEmployee: 'EMP900', insideAccount: 'ktv.a', partnerId: '22', blockId: '55' }],
            reasonOptions: [{ value: 1, title: 'Điều phối KTV bảo trì' }],
            composerError: 'Danh mục phân tuyến chứa bản ghi sai cấu trúc; tạm khóa soạn xem trước.',
            composerReason: 'invalid_assign_catalog_schema',
          },
        };
      }
      return {
        status: 'ok',
        mode: 'live',
        data: {
          canLoad: true,
          blockedReason: '',
          locationId: 79,
          supporter: String(supporter),
          partners: [
            { partnerId: '11', title: 'FPT-B' },
            { partnerId: '22', title: 'TIN-HCM' },
          ],
          blocks: [
            { id: '60', partnerId: '11', title: 'Block FPT-B' },
            { id: '55', partnerId: '22', title: 'Block 55' },
            { id: '56', partnerId: '22', title: 'Block 56' },
          ],
          employees: [
            { codeEmployee: 'EMP999', insideAccount: 'ktv.fpt', partnerId: '11', blockId: '60' },
            { codeEmployee: 'EMP900', insideAccount: 'ktv.a', partnerId: '22', blockId: '55' },
            { codeEmployee: 'EMP901', insideAccount: 'ktv.b', partnerId: '22', blockId: '56' },
          ],
          reasonOptions: [
            { value: 1, title: 'Điều phối KTV bảo trì' },
            { value: 2, title: 'KTV bận / chuyển ca hỗ trợ' },
          ],
          composerError: '',
          composerReason: '',
        },
      };
    };

    let netCalls = 0;
    const hadGm = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
    const prevGm = globalThis.GM_xmlhttpRequest;
    globalThis.GM_xmlhttpRequest = () => {
      netCalls += 1;
      throw new Error('Unexpected network call during demarcation preview/locked send');
    };

    try {
      const api = createTicketUiHarness({
        adapters: {
          fetchMaintenanceTicketDetail: async () => ({
            status: 'ok',
            materials: [],
            initAndErrors: [],
            discussions: [],
            reimbursementStatus: 0,
            bbntRecords: [],
          }),
          fetchMaintenanceAppointmentHistory: async () => ({ status: 'ok', data: [{ appointStt: 1 }] }),
          fetchMaintenanceDemarcationCatalog: async ({ supporter }) => {
            catalogCallCount += 1;
            if (deferredMode) {
              const def = createDeferred();
              pendingDefs.push(def);
              return def.promise;
            }
            return buildMockCatalog(supporter);
          },
        },
      });

      const fx = seedOpenMaint(api, { contract: 'HNIAA9001', objId: 9001, supId: 9101 });
      fx.maintContract.locationId = 79;
      fx.maintTicket.locationId = 79;
      fx.maintTicket.supporter = 'TIN-HCM';
      fx.maintTicket.partnerId = 22;
      fx.maintTicket.mainEmp = { account: 'ktv.a', code: 'EMP900', blockId: 55, blockName: 'Block 55' };
      const secondTicket = {
        ...fx.maintTicket,
        supId: 9102,
        no: 'BT.HNIAA9001.2',
        supporter: 'TIN-HCM',
        partnerId: 11,
        mainEmp: { account: 'ktv.fpt', code: 'EMP999', blockId: 60, blockName: 'Block FPT-B' },
      };
      const noPartnerTicket = {
        ...fx.maintTicket,
        supId: 9103,
        no: 'BT.HNIAA9001.3',
        supporter: '',
        partnerId: 0,
        mainEmp: { account: '', code: '', blockId: 0, blockName: '' },
      };
      api.state.maintTickets = [fx.maintTicket, secondTicket, noPartnerTicket];
      api.state.maintComboConfig = demarcCombo;
      api.state.maintTab = 'lookup';
      api.state.isOpen = true;

      // 1. Load demarcation section -> prefill partner 22 / block 55 / emp EMP900, cascading UI & disabled send
      await api.loadMaintLookupSection('demarcation');
      api.render();
      assert.equal(api.state.maintDemarcationDraft.partnerId, '22');
      assert.equal(api.state.maintDemarcationDraft.blockId, '55');
      assert.equal(api.state.maintDemarcationDraft.employeeCode, 'EMP900');

      let tree = api.confirmLayer;
      assert.equal(findNodes(tree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Phân tuyến').length, 1);
      const sendBtn = findNodes(tree, (n) => n.tagName === 'BUTTON' && /Gửi lên FOX-ERP/.test(n.textContent || ''))[0];
      assert.ok(sendBtn && sendBtn.disabled === true, 'Demarcation send button MUST remain disabled');

      // 2. Cascading select: switch partner 22 -> 11 clears block & emp and filters block options
      const oldPartnerSel = findNodes(tree, (n) => n.id === 'ri-maint-demarc-partner')[0];
      const oldPreviewBtn = findNodes(tree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Xem trước (không gửi)')[0];
      oldPartnerSel.value = '11';
      oldPartnerSel.dispatchEvent('change');
      assert.equal(api.state.maintDemarcationDraft.partnerId, '11');
      assert.equal(api.state.maintDemarcationDraft.blockId, '');
      assert.equal(api.state.maintDemarcationDraft.employeeCode, '');

      const blockSelAfterPartner = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-block')[0];
      const empSelAfterPartner = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-emp')[0];
      assert.equal(blockSelAfterPartner.disabled, false);
      assert.equal(empSelAfterPartner.disabled, true, 'Employee select disabled until block chosen');
      const blockValues = blockSelAfterPartner.childNodes.map((o) => o.attributes.value).filter(Boolean);
      assert.deepEqual(blockValues, ['60'], 'Only blocks for partner 11 rendered');

      // Select block 60 -> enables employee select and filters to EMP999
      blockSelAfterPartner.value = '60';
      blockSelAfterPartner.dispatchEvent('change');
      const empSelAfterBlock = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-emp')[0];
      assert.equal(empSelAfterBlock.disabled, false);
      const empValues = empSelAfterBlock.childNodes.map((o) => o.attributes.value).filter(Boolean);
      assert.deepEqual(empValues, ['EMP999'], 'Only employees for partner 11 + block 60 rendered');

      // Pick employee EMP999 and cause 2, preview in live mode -> zero network calls & zero opRegistry mutations
      empSelAfterBlock.value = 'EMP999';
      empSelAfterBlock.dispatchEvent('change');
      const causeSel = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-cause')[0];
      causeSel.value = '2';
      causeSel.dispatchEvent('change');
      const noteEl = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-note')[0];
      noteEl.value = '  Chuyển   tuyến mẫu ';
      noteEl.dispatchEvent('input');

      api.setUserscriptMode(true);
      const previewBtn = findNodes(api.confirmLayer, (n) => n.tagName === 'BUTTON' && n.textContent === 'Xem trước (không gửi)')[0];
      previewBtn.dispatchEvent('click');
      const previewRes = api.state.maintDemarcationPreview;
      assert.ok(previewRes && previewRes.status === 'ok');
      assert.equal(previewRes.mode, 'preview');
      assert.equal(previewRes.mutationAttempted, false);
      assert.equal(previewRes.gateReason, 'unverified_maint_reassign_write');
      assert.deepEqual(previewRes.payload, {
        RequestId: 9101,
        TypeId: 2,
        EmployeeCode: 'EMP999',
        CauseId: 2,
        CauseDes: 'KTV bận / chuyển ca hỗ trợ',
        LoginUser: 'ktv.test',
        RequestFrom: 3,
      });
      assert.equal(netCalls, 0);
      assert.equal(api.ticketOpRegistry.size, 0);

      // Blocked send handler returns unverified_maint_reassign_write without network/opRegistry mutation
      sendBtn.dispatchEvent('click');
      const blkRes = api.handleMaintSendDemarcationBlocked();
      assert.equal(blkRes.status, 'error');
      assert.equal(blkRes.reason, 'unverified_maint_reassign_write');
      assert.equal(blkRes.mutationAttempted, false);
      assert.equal(netCalls, 0);
      assert.equal(api.ticketOpRegistry.size, 0);

      // 3. Stale detached callbacks after rerender cannot hijack draft or preview
      oldPartnerSel.value = '22';
      oldPartnerSel.dispatchEvent('change');
      oldPreviewBtn.dispatchEvent('click');
      assert.equal(api.state.maintDemarcationDraft.partnerId, '11');

      // 4. Raw main-input edit clears demarcation preview & feedback DOM WITHOUT redrawing mainInput
      api.handleMaintPreviewDemarcation();
      assert.equal(api.state.maintDemarcationPreview.status, 'ok');
      const mainInput = findNodes(api.rootContainer, (n) => n.id === 'ri-contract-field')[0];
      assert.ok(mainInput && mainInput.value === 'HNIAA9001');
      assert.equal(findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-feedback')[0].childNodes.length, 1);
      mainInput.value = 'OTHER999';
      mainInput.dispatchEvent('input');
      assert.equal(findNodes(api.rootContainer, (n) => n.id === 'ri-contract-field')[0], mainInput);
      assert.equal(api.state.maintDemarcationPreview, null);
      assert.equal(findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-feedback')[0].childNodes.length, 0);

      // Restore contractInput, re-preview, and edit note -> clears preview & feedback DOM
      api.state.contractInput = 'HNIAA9001';
      assert.equal(api.handleMaintPreviewDemarcation().status, 'ok');
      const feedbackBox = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-feedback')[0];
      assert.equal(feedbackBox.childNodes.length, 1);
      const liveNote = findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-note')[0];
      liveNote.value = 'Sửa ghi chú';
      liveNote.dispatchEvent('input');
      assert.equal(api.state.maintDemarcationPreview, null);
      assert.equal(feedbackBox.childNodes.length, 0);

      // 5. Off-tab / wrong kind / loading / write-busy block direct preview & clear stale preview
      assert.equal(api.handleMaintPreviewDemarcation().status, 'ok');
      api.state.maintTab = 'overview';
      assert.equal(api.handleMaintPreviewDemarcation().reason, 'demarcation_preview_not_active');
      assert.equal(api.state.maintDemarcationPreview, null);
      api.state.maintTab = 'lookup';
      api.state.maintLookupKind = 'appointment';
      assert.equal(api.handleMaintPreviewDemarcation().reason, 'demarcation_preview_not_active');
      api.state.maintLookupKind = 'demarcation';
      api.state.maintLookupLoading = true;
      assert.equal(api.handleMaintPreviewDemarcation().reason, 'demarcation_lookup_loading');
      api.state.maintLookupLoading = false;
      api.handleMaintPreviewDemarcation();
      assert.equal(api.state.maintDemarcationPreview.status, 'ok');
      api.state.maintBusyKey = 'saving';
      const busyRes = api.handleMaintPreviewDemarcation();
      assert.equal(busyRes.reason, 'write_in_flight');
      assert.equal(busyRes.mutationAttempted, false);
      assert.equal(api.state.maintDemarcationPreview, null);
      api.state.maintBusyKey = '';

      // 6. Malformed catalog blocks composer; missing Partner blocks catalog & composer cleanly
      ccoMode = 'malformed';
      await api.loadMaintLookupSection('demarcation', { forceReload: true });
      assert.equal(api.handleMaintPreviewDemarcation().reason, 'invalid_assign_catalog_schema');
      ccoMode = 'ok';

      api.state.maintTab = 'overview';
      await api.switchMaintTicketSupId(9103);
      api.state.maintTab = 'lookup';
      await api.loadMaintLookupSection('demarcation');
      assert.equal(api.state.maintLookupData.demarcation.canLoad, false);
      assert.equal(api.state.maintDemarcationDraft, null);
      assert.equal(api.handleMaintPreviewDemarcation().reason, 'missing_partner');
      assert.equal(findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-demarc-partner').length, 0);

      // 7. Race / stale response on demarcation loader: forceReload discards older in-flight catalog response
      api.state.maintTab = 'overview';
      await api.switchMaintTicketSupId(9101);
      api.state.maintTab = 'lookup';
      deferredMode = true;
      const pOldCat = api.loadMaintLookupSection('demarcation', { forceReload: true });
      const defOld = pendingDefs[0];
      assert.equal(api.state.maintLookupLoading, true);
      const pNewCat = api.loadMaintLookupSection('demarcation', { forceReload: true });
      const defNew = pendingDefs[1];
      assert.equal(catalogCallCount > 0, true);
      defOld.resolve(buildMockCatalog('STALE-PARTNER'));
      await pOldCat;
      assert.equal(api.state.maintLookupData.demarcation, undefined, 'Stale demarcation catalog must be discarded');
      assert.equal(api.state.maintLookupLoading, true, 'Stale resolve must not clear loading for newer load');
      defNew.resolve(buildMockCatalog('TIN-HCM'));
      await pNewCat;
      assert.equal(api.state.maintLookupLoading, false);
      assert.equal(api.state.maintLookupData.demarcation.supporter, 'TIN-HCM');
      deferredMode = false;

      // 8. invalidatePendingTicketLoaders('bt') removes ONLY demarcation cache (keeps appointment), clears draft, & render NEVER revives draft
      await api.loadMaintLookupSection('appointment');
      await api.loadMaintLookupSection('demarcation');
      api.invalidatePendingTicketLoaders('bt');
      assert.equal(api.state.maintLookupData.demarcation, undefined);
      assert.equal(api.state.maintLookupData.appointment[0].appointStt, 1);
      assert.equal(api.state.maintDemarcationDraft, null);
      api.renderConfirmSheet();
      assert.equal(api.state.maintDemarcationDraft, null);

      // 9. switchMaintTicketSupId & resetConfirmState clear demarcation state & cache
      await api.loadMaintLookupSection('demarcation', { forceReload: true });
      api.handleMaintPreviewDemarcation();
      api.state.maintTab = 'overview';
      await api.switchMaintTicketSupId(9102);
      assert.equal(api.state.maintTicket.supId, 9102);
      assert.equal(api.state.maintLookupData.demarcation, undefined);
      assert.equal(api.state.maintDemarcationDraft, null);
      assert.equal(api.state.maintDemarcationPreview, null);

      api.state.maintTab = 'lookup';
      await api.loadMaintLookupSection('demarcation', { forceReload: true });
      api.handleMaintPreviewDemarcation();
      api.resetConfirmState();
      assert.equal(api.state.maintDemarcationDraft, null);
      assert.equal(api.state.maintDemarcationPreview, null);
      assert.equal(api.state.maintLookupData.demarcation, undefined);
    } finally {
      if (hadGm) globalThis.GM_xmlhttpRequest = prevGm;
      else delete globalThis.GM_xmlhttpRequest;
    }
  }

  // T2.27: BT Tích hẹn (múi 1 ngày + khóa múi đỏ/khóa + xem trước cục bộ) & Ưu tiên (đọc quota + chỉ phiếu tồn + chống race/stale)
  {
    const hadGm = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
    const prevGm = globalThis.GM_xmlhttpRequest;
    let netCalls = 0;
    let deferredApptMode = false;
    const pendingApptDefs = [];
    let apptCallCount = 0;

    const buildMockApptRes = (dateStr, labelPrefix = '') => ({
      Succeeded: true,
      Data: [
        {
          Timezone: `${labelPrefix}08:00 - 10:00`,
          TimeCount: 1,
          TimezoneAbility: 4,
          AbilityDesc: 1,
          ColorCode: '#16a34a',
          Reason: '',
          BlueDescCoreAI: 2,
          IsShow: true,
        },
        {
          Timezone: `${labelPrefix}13:30 - 15:30`,
          TimeCount: 4,
          TimezoneAbility: 4,
          AbilityDesc: 0,
          ColorCode: '#dc2626',
          Reason: 'Múi đỏ',
          BlueDescCoreAI: 0,
          IsShow: true,
        },
        {
          Timezone: `${labelPrefix}21:30 - 23:30`,
          TimeCount: 0,
          TimezoneAbility: 0,
          AbilityDesc: -1,
          ColorCode: '#9ca3af',
          Reason: `Khóa (${dateStr})`,
          BlueDescCoreAI: 0,
          IsShow: true,
        },
      ],
    });

    globalThis.GM_xmlhttpRequest = (opts) => {
      netCalls += 1;
      const body = opts.data ? JSON.parse(opts.data) : {};
      if (opts.url.includes('optimal-assign-get-sub-teamId-main')) {
        opts.onload({
          status: 200,
          finalUrl: opts.url,
          responseText: JSON.stringify({
            Succeeded: true,
            Data: {
              BlockID: 101,
              BlockName: 'Block Demo 1',
              DeptID: 10,
              InfDivname: 'TIN-HCM',
              LocationIDBlock: 79,
              OwnerType: 1,
              Partner: 22,
              PlotsId: 501,
              PlotsName: 'Tổ 1',
              PlotsFullName: 'Tổ 1 - Demo',
              Subid: 'SUB1',
              Supporter: 'TIN-HCM',
            },
          }),
          responseHeaders: 'Content-Type: application/json\r\n',
        });
        return;
      }
      if (opts.url.includes('get-time-zone-abillity-list-gwAsync')) {
        apptCallCount += 1;
        if (deferredApptMode) {
          const def = createDeferred();
          pendingApptDefs.push(def);
          def.promise.then((res) => {
            opts.onload({
              status: 200,
              finalUrl: opts.url,
              responseText: JSON.stringify(res),
              responseHeaders: 'Content-Type: application/json\r\n',
            });
          });
          return;
        }
        opts.onload({
          status: 200,
          finalUrl: opts.url,
          responseText: JSON.stringify(buildMockApptRes(String(body.appointmentDate || ''))),
          responseHeaders: 'Content-Type: application/json\r\n',
        });
        return;
      }
      if (opts.url.includes('get-priority-assigns-gw')) {
        opts.onload({
          status: 200,
          finalUrl: opts.url,
          responseText: JSON.stringify({
            Succeeded: true,
            Data: [
              {
                deptId: 10,
                partner: 22,
                infDivName: 'TIN-HCM',
                quotaPriorityUsed: 2,
                QuotaPriorityTotal: 5,
                quotaHandleAssignUsed: 3,
                quotaHandleAssignUsedTotal: 10,
              },
            ],
          }),
          responseHeaders: 'Content-Type: application/json\r\n',
        });
        return;
      }
      opts.onload({
        status: 500,
        finalUrl: opts.url,
        responseText: JSON.stringify({ Message: `Unexpected network write/call: ${opts.url}` }),
        responseHeaders: 'Content-Type: application/json\r\n',
      });
    };

    try {
      const apptAndPrioCombo = [
        {
          ParentName: 'MaintenanceServices',
          Datas: [{ Code: '1', Tittle: 'Internet', Position: 1 }],
        },
        {
          ParentName: 'MaintenanceReasonTransferAppointment',
          Datas: [{ Value: 1, Tittle: 'KH bận đột xuất', Position: 1 }],
        },
      ];
      const api = createTicketUiHarness({
        adapters: {
          fetchMaintenanceTicketDetail: async () => ({
            status: 'ok',
            materials: [],
            initAndErrors: [],
            discussions: [],
            reimbursementStatus: 0,
            bbntRecords: [],
          }),
          fetchMaintenanceAppointmentHistory: async () => ({ status: 'ok', data: [{ appointStt: 1 }] }),
        },
      });

      const fx = seedOpenMaint(api, { contract: 'HNIAA9002', objId: 9002, supId: 9201 });
      fx.maintContract.locationId = 79;
      fx.maintTicket.locationId = 79;
      fx.maintTicket.deptId = 10;
      fx.maintTicket.statusBucket = 'backlog';
      fx.maintTicket.finalStatus = 10;
      const doneTicket = {
        ...fx.maintTicket,
        supId: 9202,
        no: 'BT.HNIAA9002.2',
        statusBucket: 'complete',
        finalStatus: 1,
      };
      api.state.maintTickets = [fx.maintTicket, doneTicket];
      api.state.maintComboConfig = apptAndPrioCombo;
      api.state.maintTicketStatusCfg = { Backlogs: [2, 0, 6, 7, 10, 5] };
      api.state.maintTab = 'lookup';
      api.state.isOpen = true;
      api.setUserscriptMode(true);

      // Live appointment lookup is blocked before any request.
      const beforeAppt = netCalls;
      await api.loadMaintLookupSection('appointment_tick', { appointmentDate: '2026-12-12' });
      assert.equal(netCalls, beforeAppt);
      assert.equal(api.state.maintLookupData.appointment_tick, undefined);
      assert.equal(api.handleMaintSendAppointmentBlocked().mutationAttempted, false);
      assert.equal(netCalls, beforeAppt);

      // 2. Load Ưu tiên -> preview on backlog succeeds (0 net calls), non-backlog ticket blocked cleanly
      await api.loadMaintLookupSection('priority');
      api.render();
      const prioSendBtn = findNodes(api.confirmLayer, (n) => n.tagName === 'BUTTON' && /Gửi lên FOX-ERP/.test(n.textContent || ''))[0];
      assert.ok(prioSendBtn && prioSendBtn.disabled === true, 'Priority send button MUST remain disabled');
      const callsBeforePrioPreview = netCalls;
      const prioPreview = api.handleMaintPreviewPriority();
      assert.equal(prioPreview.status, 'ok');
      assert.equal(prioPreview.gateReason, 'unverified_maint_priority_write');
      assert.equal(prioPreview.payload.RequestForm, 9);
      assert.equal(netCalls, callsBeforePrioPreview);

      const blkPrio = api.handleMaintSendPriorityBlocked();
      assert.equal(blkPrio.reason, 'unverified_maint_priority_write');
      assert.equal(blkPrio.mutationAttempted, false);

      // Off-tab / write-busy blocks direct preview calls & clears preview
      api.state.maintBusyKey = 'saving';
      assert.equal(api.handleMaintPreviewPriority().reason, 'write_in_flight');
      assert.equal(api.state.maintPriorityPreview, null);
      api.state.maintBusyKey = '';

      // Raw contractInput edit clears priority preview too WITHOUT redrawing mainInput
      api.handleMaintPreviewPriority();
      const prioMainInput = findNodes(api.rootContainer, (n) => n.id === 'ri-contract-field')[0];
      assert.equal(findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-priority-feedback')[0].childNodes.length, 1);
      prioMainInput.value = 'OTHER777';
      prioMainInput.dispatchEvent('input');
      assert.equal(findNodes(api.rootContainer, (n) => n.id === 'ri-contract-field')[0], prioMainInput);
      assert.equal(api.state.maintPriorityPreview, null);
      assert.equal(findNodes(api.confirmLayer, (n) => n.id === 'ri-maint-priority-feedback')[0].childNodes.length, 0);
      api.state.contractInput = 'HNIAA9002';

      // Switch to completed ticket -> Priority preview blocked (`not_backlog_ticket`)
      api.state.maintTab = 'overview';
      await api.switchMaintTicketSupId(9202);
      api.state.maintTab = 'lookup';
      await api.loadMaintLookupSection('priority');
      assert.equal(api.handleMaintPreviewPriority().reason, 'not_backlog_ticket');

      // 4. invalidatePendingTicketLoaders('bt') preserves Lịch sử hẹn ('appointment'), clears 'appointment_tick' & 'priority'
      await api.loadMaintLookupSection('appointment');
      await api.loadMaintLookupSection('priority');
      api.invalidatePendingTicketLoaders('bt');
      assert.equal(api.state.maintLookupData.appointment[0].appointStt, 1);
      assert.equal(api.state.maintLookupData.appointment_tick, undefined);
      assert.equal(api.state.maintLookupData.priority, undefined);
      assert.equal(api.state.maintAppointmentDraft, null);
      assert.equal(api.state.maintAppointmentPreview, null);
      assert.equal(api.state.maintPriorityPreview, null);
      api.renderConfirmSheet();
      assert.equal(api.state.maintAppointmentDraft, null);

      // 5. resetConfirmState clears appointment_tick & priority caches/drafts/previews
      await api.loadMaintLookupSection('appointment_tick', { forceReload: true, appointmentDate: '2026-12-12' });
      api.resetConfirmState();
      assert.equal(api.state.maintAppointmentDraft, null);
      assert.equal(api.state.maintAppointmentPreview, null);
      assert.equal(api.state.maintPriorityPreview, null);
      assert.equal(api.state.maintLookupData.appointment_tick, undefined);
      assert.equal(api.state.maintLookupData.priority, undefined);
    } finally {
      if (hadGm) globalThis.GM_xmlhttpRequest = prevGm;
      else delete globalThis.GM_xmlhttpRequest;
    }
  }

  // Case 10: Native Android in-app update button vs iOS & legacy Android fallback
  {
    const runAppUpdateButtonTest = ({ isIos, hasCheckFn }) => {
      let checkCalls = 0;
      const openedUrls = [];
      const fakeBridge = {
        openExternalBrowser(url) {
          openedUrls.push(String(url || ''));
        },
      };
      if (hasCheckFn) {
        fakeBridge.checkForAppUpdate = (...args) => {
          assert.equal(args.length, 0, 'checkForAppUpdate must not accept arbitrary URL args');
          checkCalls += 1;
        };
      }
      const api = createTicketUiHarness({
        remoteInsideNative: fakeBridge,
        adapters: {
          isAndroidAppEnv: () => true,
          isIosAppEnv: () => Boolean(isIos),
        },
      });
      api.state.isOpen = true;
      api.state.appMenuOpen = true;
      api.renderScanner();
      const expectedLabel = isIos
        ? 'Kiểm tra / Tải bản mới (.ipa)'
        : 'Kiểm tra / Tải bản mới (.apk)';
      const btn = findNodes(
        api.rootContainer,
        (n) => n.tagName === 'BUTTON' && (n.textContent || '').trim() === expectedLabel
      )[0];
      assert.ok(btn, `Update button "${expectedLabel}" must render in native app menu`);
      btn.dispatchEvent('click');
      return { checkCalls, openedUrls };
    };

    const androidNew = runAppUpdateButtonTest({ isIos: false, hasCheckFn: true });
    assert.equal(androidNew.checkCalls, 1);
    assert.deepEqual(androidNew.openedUrls, []);

    const androidLegacy = runAppUpdateButtonTest({ isIos: false, hasCheckFn: false });
    assert.equal(androidLegacy.checkCalls, 0);
    assert.deepEqual(androidLegacy.openedUrls, [
      'https://github.com/lenamtest4-dot/remote-inside/releases',
    ]);

    const iosApp = runAppUpdateButtonTest({ isIos: true, hasCheckFn: true });
    assert.equal(iosApp.checkCalls, 0);
    assert.deepEqual(iosApp.openedUrls, [
      'https://github.com/lenamtest4-dot/remote-inside/releases',
    ]);
  }

  // T2.28: Read-only BT Camera CheckReplace=2 / AccountReplace / CheckReplace=1 / accessory independence + TK equipment/complete read-only displays & write locks
  {
    let maintEqWriteCalls = 0;
    let deployCompleteCalls = 0;
    const api = createTicketUiHarness({
      adapters: {
        isUserscriptEnv: () => true,
        updateMaintenanceEquipments: async () => {
          maintEqWriteCalls += 1;
          return {
            status: 'ok',
            outcome: 'succeeded',
            mode: 'live',
            materials: maintenanceAdapter.normalizeMaintenanceMaterials({}),
          };
        },
        completeDeploymentTicket: async () => {
          deployCompleteCalls += 1;
          return { status: 'ok', outcome: 'succeeded', mode: 'live' };
        },
      },
    });

    // BT CheckReplace=2 pair + CheckReplace=0 accessory
    seedOpenMaint(api, { contract: 'SGN991001', objId: 1001, supId: 2001 });
    const matNormDone = maintenanceAdapter.normalizeMaintenanceMaterials({
      lstUse: [
        {
          ID: 1,
          CodeID: 4906,
          EQuipmentName: 'FCAM-Play 4',
          FunctionName: 'FPT Camera',
          ParentName: 'FPT Camera',
          Quantity: 1,
          IsMac: 1,
          MacAddress: 'CAM-NEW-2',
          Type: 103,
          CheckReplace: 2,
          AccountReplace: 'demo.ktv1',
        },
        {
          ID: 2,
          CodeID: 99,
          EQuipmentName: 'Day rut',
          FunctionName: 'Vat tu phu khac',
          ParentName: 'Vat tu phu khac',
          Quantity: 2,
          IsMac: 0,
          MacAddress: '',
          Type: 3,
          CheckReplace: 0,
          AccountReplace: '',
        },
      ],
      lstReturn: [
        {
          ID: 3,
          CodeID: 4907,
          EQuipmentName: 'FCAM-Play 4',
          ParentName: 'FPT Camera',
          Quantity: 1,
          IsMac: 1,
          MacAddress: 'CAM-OLD-2',
          Type: 0,
          CauseReturn: 0,
          CheckReplace: 2,
          AccountReplace: 'demo.ktv1',
        },
      ],
    });
    api.state.maintMaterials = matNormDone;
    api.state.maintEditUse = matNormDone.lstUse.map((r) => ({ ...r }));
    api.state.maintEditReturn = matNormDone.lstReturn.map((r) => ({ ...r }));
    api.state.maintMacPartners = [
      { id: 4906, mac: 'CAM-NEW-2', deviceStatus: 103 },
      { id: 4906, mac: 'CAM-STOCK-3', deviceStatus: 3 },
    ];
    api.state.maintTab = 'overview';
    const maintOverviewTree = api.renderConfirmSheet();
    assert.ok(
      findNodes(maintOverviewTree, (n) => (n.textContent || '').includes('demo.ktv1')).length >= 1,
      'BT overview must show AccountReplace when Camera CheckReplace=2'
    );

    api.state.maintTab = 'materials';
    const maintMatTree = api.renderConfirmSheet();
    assert.ok(
      findNodes(maintMatTree, (n) => (n.textContent || '').includes('AccountReplace: demo.ktv1')).length >= 1,
      'BT materials tab must show AccountReplace'
    );
    assert.ok(
      findNodes(maintMatTree, (n) => (n.textContent || '').includes('người dùng nhận diện là hoàn tác, chưa xác minh')).length >= 1,
      'BT return Camera CheckReplace=2 card must qualify Partner minus icon honestly'
    );
    assert.ok(
      findNodes(maintMatTree, (n) => (n.textContent || '').includes('Vật tư không thuộc FPT Camera (CheckReplace=0, không khóa theo Camera)')).length >= 1,
      'Non-camera accessory must show independent status when Camera is CheckReplace=2'
    );

    const matCards = findNodes(maintMatTree, (n) => String(n.className || '').split(/\s+/).includes('ri-mat-card'));
    assert.equal(matCards.length, 3);
    // Card 0: Camera use (locked)
    const camUseSelects = findNodes(matCards[0], (n) => n.tagName === 'SELECT');
    const camUseInputs = findNodes(matCards[0], (n) => n.tagName === 'INPUT');
    assert.ok(camUseSelects.every((s) => s.disabled === true), 'CheckReplace=2 use selects must be disabled');
    assert.ok(camUseInputs.every((i) => i.disabled === true), 'CheckReplace=2 use MAC input must be disabled');
    const macOptions = findNodes(camUseSelects[1], (n) => n.tagName === 'OPTION').map((o) => o.textContent || '');
    assert.ok(
      macOptions.some((t) => t === 'CAM-STOCK-3') && !macOptions.some((t) => /Tồn kho|Đang gắn phiếu/.test(t)),
      'MAC dropdown must not add unverified deviceStatus labels'
    );
    // Card 1: Accessory (unlocked)
    const accInputs = findNodes(matCards[1], (n) => n.tagName === 'INPUT');
    const accDeleteBtn = findNodes(matCards[1], (n) => n.tagName === 'BUTTON' && n.textContent === 'Xóa')[0];
    assert.ok(accInputs[0] && accInputs[0].disabled === false, 'Non-camera accessory quantity must stay unlocked');
    assert.ok(accDeleteBtn, 'Non-camera accessory must keep Xóa button');
    // Card 2: Camera return (locked including CauseReturn)
    const camRetSelects = findNodes(matCards[2], (n) => n.tagName === 'SELECT');
    assert.ok(camRetSelects.every((s) => s.disabled === true), 'CheckReplace=2 return selects including CauseReturn must be disabled');

    const saveMatBtn = findNodes(
      maintMatTree,
      (n) => n.tagName === 'BUTTON' && /Lưu vật tư sử dụng & thu hồi/.test(n.textContent || '')
    )[0];
    assert.ok(saveMatBtn && saveMatBtn.disabled === false, 'Controlled material save button must be enabled');
    const matWriteRes = await api.handleMaintSaveMaterials();
    assert.equal(matWriteRes.status, 'ok');
    assert.equal(maintEqWriteCalls, 1);

    // BT CheckReplace=1 & mixed state
    const matNormPending = maintenanceAdapter.normalizeMaintenanceMaterials({
      lstUse: [{ ID: 11, CodeID: 4906, EQuipmentName: 'FCAM-Play 4', ParentName: 'FPT Camera', IsMac: 1, MacAddress: 'CAM-1', CheckReplace: 1 }],
      lstReturn: [{ ID: 12, CodeID: 4907, EQuipmentName: 'FCAM-Play 4', ParentName: 'FPT Camera', IsMac: 1, MacAddress: 'CAM-2', CheckReplace: 2 }],
    });
    api.state.maintMaterials = matNormPending;
    api.state.maintEditUse = matNormPending.lstUse.map((r) => ({ ...r }));
    api.state.maintEditReturn = matNormPending.lstReturn.map((r) => ({ ...r }));
    const mixedMatTree = api.renderConfirmSheet();
    assert.ok(
      findNodes(mixedMatTree, (n) => (n.textContent || '').includes('Một số dòng có CheckReplace=2 (cần kiểm tra Partner)')).length >= 1,
      'Mixed CheckReplace state must display factual Partner check label'
    );
    assert.ok(
      findNodes(mixedMatTree, (n) => (n.textContent || '').includes('CheckReplace=1')).length >= 1 &&
        findNodes(mixedMatTree, (n) => /Chờ replace/i.test(n.textContent || '')).length === 0,
      'CheckReplace=1 must render code without claiming pending status'
    );

    // TK read-only equipment (deviceTypeDesc / policyName / causeReturnDesc / missing fields) & complete state hint
    const deploySum = seedOpenDeploy(api, { contract: 'SGN991002', objId: 1002, supId: 2002 });
    deploySum.ticket.status = 97;
    api.state.deployEquipments = deploymentAdapter.normalizeEquipmentList([
      { Name: 'Router Demo', Quantity: 1, TypeId: 1, IsMac: 1, Mac: 'AA11', DeviceTypeDesc: 'Trang bị', PolicyName: 'Chính sách A' },
      { Name: 'Box Thu hồi', Quantity: 1, TypeId: 2, IsMac: 1, Mac: '', CauseReturn: 3, CauseReturnDesc: 'Hỏng' },
      { Name: 'Dây cáp', Quantity: 5, TypeId: 3, IsMac: 0 },
    ]);
    api.state.deployTab = 'equipment';
    const deployEqTree = api.renderConfirmSheet();
    assert.ok(findNodes(deployEqTree, (n) => (n.textContent || '').includes('Trang bị')).length >= 1);
    assert.ok(findNodes(deployEqTree, (n) => (n.textContent || '').includes('Chính sách: Chính sách A')).length >= 1);
    assert.ok(findNodes(deployEqTree, (n) => (n.textContent || '').includes('Nguyên nhân không thu hồi: Hỏng')).length >= 1);

    api.state.deployTab = 'complete';
    const deployCompReceivedTree = api.renderConfirmSheet();
    assert.ok(
      findNodes(deployCompReceivedTree, (n) => (n.textContent || '').includes('Đã nhận ca') && (n.textContent || '').includes('kết quả thực tế có thể khác')).length >= 1
    );
    const activeCompBtn = findNodes(
      deployCompReceivedTree,
      (n) => n.tagName === 'BUTTON' && n.textContent === 'Hoàn tất phiếu TK'
    )[0];
    assert.ok(activeCompBtn && activeCompBtn.disabled === false, 'TK complete button must be enabled for active status');

    deploySum.ticket.status = 1;
    const deployCompDoneTree = api.renderConfirmSheet();
    const doneCompBtn = findNodes(
      deployCompDoneTree,
      (n) => n.tagName === 'BUTTON' && n.textContent === 'Hoàn tất phiếu TK'
    )[0];
    assert.ok(doneCompBtn && doneCompBtn.disabled === true, 'TK complete button must disable on terminal status=1');

    deploySum.ticket.status = undefined;
    const deployCompMissingTree = api.renderConfirmSheet();
    assert.equal(
      findNodes(deployCompMissingTree, (n) => /Đã quan sát trên mẫu trạng thái/.test(n.textContent || '')).length,
      0,
      'Missing TK status must not fall back to status=0 hint'
    );
    const completeBtn = findNodes(
      deployCompMissingTree,
      (n) => n.tagName === 'BUTTON' && n.textContent === 'Hoàn tất phiếu TK'
    )[0];
    assert.ok(completeBtn && completeBtn.disabled === false);
    const compRes = await api.handleDeployComplete();
    assert.equal(compRes.status, 'ok');
    assert.equal(deployCompleteCalls, 1);
  }

  // T2.29: TK Type=96 CMR phone single-dispatch safe edit, BBĐT Signed/Error distinction, userInfo stale guard & unknown lock + BT IsReturnStatus=false hint
  {
    let cmrWriteCalls = 0;
    let userFetchCount = 0;
    let cmrReturnUnknown = false;
    const staleExtrasDef = createDeferred();
    let eContractsShouldErr = false;
    let eContractsPending = false;
    const api = createTicketUiHarness({
      userscriptMode: true,
      adapters: {
        isUserscriptEnv: () => true,
        fetchDeploymentPhones: async () => ({
          status: 'ok',
          rows: [
            { ObjId: 3001, Type: 5, Phone: '090****111', PhoneToken: 'tok_5', DescriptionVn: 'so chinh chu' },
            { ObjId: 3001, Type: 94, Phone: '090****222', PhoneToken: 'tok_94', DescriptionVn: '' },
            { ObjId: 3001, Type: 96, Phone: '090****333', PhoneToken: 'tok_96', DescriptionVn: 'Số ĐT CMR' },
            { ObjId: 3001, Type: 97, Phone: '090****444', PhoneToken: 'tok_97', DescriptionVn: 'Số ĐT FPT Play' },
          ],
        }),
        fetchDeploymentEContracts: async () =>
          eContractsShouldErr
            ? { status: 'error', message: 'Lỗi mạng BBĐT' }
            : {
                status: 'ok',
                rows: [{ Id: 1, Code: 'EC-3001', State: eContractsPending ? 'Pending' : 'Signed', Name: 'BBĐT' }],
              },
        fetchDeploymentUserInfo: async () => {
          userFetchCount += 1;
          if (userFetchCount === 2) return staleExtrasDef.promise;
          return { status: 'ok', userInfo: { canUpdateNumberPhone: true, locations: [] } };
        },
        updateDeploymentCameraPhone: async (args) => {
          cmrWriteCalls += 1;
          if (args.beforeDispatch && !args.beforeDispatch({ contract: args.contract, objId: args.objId, supId: args.supId })) {
            return { status: 'cancelled', outcome: 'cancelled', mutationAttempted: false };
          }
          if (cmrReturnUnknown) {
            return {
              status: 'unknown',
              outcome: 'unknown',
              reason: 'readback_mismatch',
              mutationAttempted: true,
              message: 'Số đọc lại chưa khớp.',
            };
          }
          return {
            status: 'ok',
            outcome: 'succeeded',
            verification: 'readback_matched',
            mutationAttempted: true,
            phone: args.phoneNumber,
            phoneToken: 'tok_96_new',
            rows: [
              { ObjId: 3001, Type: 5, Phone: '090****111', PhoneToken: 'tok_5', DescriptionVn: 'so chinh chu' },
              { ObjId: 3001, Type: 94, Phone: '090****222', PhoneToken: 'tok_94', DescriptionVn: '' },
              { ObjId: 3001, Type: 96, Phone: '090****776', PhoneToken: 'tok_96_new', DescriptionVn: 'Số ĐT CMR' },
              { ObjId: 3001, Type: 97, Phone: '090****444', PhoneToken: 'tok_97', DescriptionVn: 'Số ĐT FPT Play' },
            ],
            message: `Đã cập nhật và đối chiếu SĐT CMR: ${args.phoneNumber}.`,
          };
        },
      },
    });

    const sum29 = seedOpenDeploy(api, { contract: 'SGN300100', objId: 3001, supId: 4001 });
    sum29.statusContract = 1;
    await api.loadDeployExtrasForModal({ forceReload: true });
    assert.equal(api.state.deployPhonesLoaded, true);
    assert.equal(api.state.deployEContractsLoaded, true);
    assert.equal(api.state.deployUserInfo.canUpdateNumberPhone, true);

    api.state.deployTab = 'extras';
    const extrasTree = api.renderConfirmSheet();
    assert.ok(findNodes(extrasTree, (n) => (n.textContent || '').includes('Type=96 • Dòng SĐT CMR')).length === 1);
    assert.ok(findNodes(extrasTree, (n) => (n.textContent || '').includes('Type=94')).length === 1);
    assert.ok(findNodes(extrasTree, (n) => (n.textContent || '').includes('Chưa có mô tả')).length >= 1);
    assert.ok(
      findNodes(extrasTree, (n) => (n.textContent || '').includes('Đủ điều kiện nền (Có thể sửa SĐT CMR)')).length >= 1
    );
    assert.ok(findNodes(extrasTree, (n) => (n.textContent || '').includes('Đã ký (Signed)')).length >= 1);
    assert.ok(findNodes(extrasTree, (n) => (n.textContent || '').includes('Có (true — tham khảo)')).length >= 1);

    // Without statusContract = 1, must report incomplete rather than ready and disable button
    sum29.statusContract = undefined;
    const extrasNoContractTree = api.renderConfirmSheet();
    assert.ok(
      findNodes(extrasNoContractTree, (n) => (n.textContent || '').includes('Chưa đủ điều kiện nền sửa SĐT CMR')).length >= 1
    );
    const noContractBtn = findNodes(
      extrasNoContractTree,
      (n) => n.tagName === 'BUTTON' && (n.textContent || '').includes('Sửa SĐT CMR (Chưa đủ điều kiện)')
    )[0];
    assert.ok(noContractBtn && noContractBtn.disabled === true);
    api.state.deployEditingPhoneValue = '0908887776';
    const blockedNoContract = await api.handleDeployUpdateCameraPhone(api.state.deployPhones[2]);
    assert.equal(blockedNoContract.reason, 'cmr_phone_not_ready');
    assert.equal(blockedNoContract.mutationAttempted, false);
    assert.equal(cmrWriteCalls, 0);
    sum29.statusContract = 1;

    // Ready state: open CMR editor, submit 2-step arm -> 1 write call & readback update
    const readyEditBtn = findNodes(
      extrasTree,
      (n) => n.tagName === 'BUTTON' && (n.textContent || '').trim() === 'Sửa SĐT CMR'
    )[0];
    assert.ok(readyEditBtn && readyEditBtn.disabled === false, 'Ready Sửa SĐT CMR button must be enabled');
    readyEditBtn.dispatchEvent('click');
    const editingTree = api.renderConfirmSheet();
    const saveArmBtn = findNodes(
      editingTree,
      (n) => n.tagName === 'BUTTON' && (n.textContent || '').trim() === 'Lưu SĐT CMR'
    )[0];
    assert.ok(saveArmBtn && saveArmBtn.disabled === false);
    saveArmBtn.dispatchEvent('click');
    const armedTree = api.renderConfirmSheet();
    const confirmCmrBtn = findNodes(
      armedTree,
      (n) => n.tagName === 'BUTTON' && (n.textContent || '').includes('Xác nhận đổi SĐT CMR (1 lần)')
    )[0];
    assert.ok(confirmCmrBtn && confirmCmrBtn.disabled === false);
    api.state.deployEditingPhoneValue = '0908887776';
    confirmCmrBtn.dispatchEvent('click');
    for (let i = 0; i < 6; i += 1) await Promise.resolve();
    assert.equal(cmrWriteCalls, 1);
    assert.equal(api.state.deployRevealedPhones.tok_96_new, '0908887776');
    assert.equal(api.state.deployEditingPhoneToken, '');

    // Pending eContract blocks UI edit & handler with 0 extra calls
    eContractsPending = true;
    await api.loadDeployExtrasForModal({ forceReload: true });
    api.state.deployEditingPhoneValue = '0908887776';
    const pendingRes = await api.handleDeployUpdateCameraPhone(api.state.deployPhones[2]);
    assert.equal(pendingRes.reason, 'cmr_phone_not_ready');
    assert.equal(cmrWriteCalls, 1);
    eContractsPending = false;

    // Error loading eContracts must NOT look like Signed or empty
    eContractsShouldErr = true;
    await api.loadDeployExtrasForModal({ forceReload: true });
    assert.equal(api.state.deployEContractsLoaded, false);
    const extrasErrTree = api.renderConfirmSheet();
    assert.ok(
      findNodes(extrasErrTree, (n) => (n.textContent || '').includes('Lỗi tải Biên bản điện tử — chưa đủ dữ liệu kiểm tra')).length >= 1
    );

    // Unknown outcome locks session & blocks retry with 0 adapter calls
    eContractsShouldErr = false;
    await api.loadDeployExtrasForModal({ forceReload: true });
    cmrReturnUnknown = true;
    api.state.deployEditingPhoneValue = '0907776665';
    const unkRes = await api.handleDeployUpdateCameraPhone(api.state.deployPhones[2]);
    assert.equal(unkRes.status, 'unknown');
    assert.equal(cmrWriteCalls, 2);
    const blockedRetry = await api.handleDeployUpdateCameraPhone(api.state.deployPhones[2]);
    assert.equal(blockedRetry.reason, 'persisted_unknown');
    assert.equal(blockedRetry.mutationAttempted, false);
    assert.equal(cmrWriteCalls, 2);

    // Stale userInfo from previous contract must not overwrite new context
    api.state.deployUserInfo = null;
    eContractsShouldErr = false;
    const pStale = api.loadDeployExtrasForModal({ forceReload: true });
    seedOpenDeploy(api, { contract: 'SGN300200', objId: 3002, supId: 4002 });
    staleExtrasDef.resolve({ status: 'ok', userInfo: { canUpdateNumberPhone: false, locations: [] } });
    await pStale;
    assert.equal(api.state.deployUserInfo, null, 'Stale userInfo must not apply to switched ticket context');

    // BT complete tab shows IsReturnStatus=false hint accurately
    const maintFx = seedOpenMaint(api, { contract: 'SGN300300', objId: 3003, supId: 4003 });
    maintFx.maintTicket.statusBucket = 'complete';
    maintFx.maintTicket.finalStatus = 1;
    api.state.maintPermissions = { IsReturnStatus: 0, IsUpdateCompleteAndFollowing: true };
    api.state.maintReimbursementStatus = 0;
    api.state.maintTab = 'complete';
    const maintCompTree = api.renderConfirmSheet();
    assert.ok(
      findNodes(maintCompTree, (n) => (n.textContent || '').includes('IsReturnStatus=false')).length >= 1,
      'BT complete tab must explicitly mention lack of IsReturnStatus permission'
    );
  }

  // T2.30: Exposed update buttons on Auth Gate (locked + checking) and main Top Bar (Android/iOS vs Desktop)
  {
    const runExposedUpdateScenario = async ({ isIos, hasCheckFn, standalone = true, isAndroidEnv = true }) => {
      let checkCalls = 0;
      const openedUrls = [];
      const fakeBridge = {
        openExternalBrowser(url) {
          openedUrls.push(String(url || ''));
        },
      };
      if (hasCheckFn) {
        fakeBridge.checkForAppUpdate = (...args) => {
          assert.equal(args.length, 0, 'Exposed checkForAppUpdate must remain zero-arg');
          checkCalls += 1;
        };
      }
      const api = createTicketUiHarness({
        standalone,
        remoteInsideNative: isAndroidEnv ? fakeBridge : undefined,
        adapters: {
          isAndroidAppEnv: () => Boolean(isAndroidEnv),
          isIosAppEnv: () => Boolean(isIos),
          checkPortalSession: async () => ({
            state: 'offline',
            label: 'Offline',
            detail: 'Không chạm tới được inside.fpt.net.',
          }),
        },
      });
      // Let initial standalone bootstrapAndroidAuthGate promise settle
      await new Promise((r) => setTimeout(r, 0));

      if (standalone && isAndroidEnv) {
        // 1) Auth Gate locked state
        api.state.authGate = 'locked';
        api.state.authGateReason = 'offline';
        api.render();
        const gateUpdateBtn = findNodes(
          api.rootContainer,
          (n) => n.tagName === 'BUTTON' && (n.textContent || '').trim() === 'Cập nhật ứng dụng'
        )[0];
        assert.ok(gateUpdateBtn, 'Auth Gate locked screen must expose "Cập nhật ứng dụng" button');
        assert.ok(
          findNodes(
            api.rootContainer,
            (n) => n.tagName === 'BUTTON' && (n.textContent || '').trim() === 'Đăng nhập cổng nội bộ FPT'
          ).length >= 1,
          'Auth Gate must preserve primary login CTA'
        );
        assert.ok(
          findNodes(
            api.rootContainer,
            (n) => n.tagName === 'BUTTON' && (n.className || '').includes('ri-ghost-danger-btn')
          ).length >= 1,
          'Auth Gate session reset button must use calm ghost danger style'
        );
        gateUpdateBtn.dispatchEvent('click');

        // 2) Auth Gate checking/busy state still exposes update
        api.state.authGate = 'checking';
        api.render();
        const busyUpdateBtn = findNodes(
          api.rootContainer,
          (n) => n.tagName === 'BUTTON' && (n.textContent || '').trim() === 'Cập nhật ứng dụng'
        )[0];
        assert.ok(busyUpdateBtn, 'Auth Gate checking state must still expose "Cập nhật ứng dụng"');
        busyUpdateBtn.dispatchEvent('click');
      }

      // 3) Main Top Bar when unlocked
      api.state.authGate = 'unlocked';
      api.state.isOpen = true;
      api.render();
      const topbarUpdateBtn = findNodes(
        api.rootContainer,
        (n) =>
          n.tagName === 'BUTTON' &&
          (n.className || '').includes('ri-update-btn') &&
          (n.textContent || '').trim() === 'Cập nhật'
      )[0];

      if (isAndroidEnv) {
        assert.ok(topbarUpdateBtn, 'Main Top Bar must expose "Cập nhật" button in native Android/iOS env');
        topbarUpdateBtn.dispatchEvent('click');
      } else {
        assert.equal(topbarUpdateBtn, undefined, 'Desktop userscript Top Bar must not render native update button');
      }

      return { checkCalls, openedUrls };
    };

    const androidExposed = await runExposedUpdateScenario({ isIos: false, hasCheckFn: true });
    assert.equal(androidExposed.checkCalls, 3);
    assert.deepEqual(androidExposed.openedUrls, []);

    const legacyExposed = await runExposedUpdateScenario({ isIos: false, hasCheckFn: false });
    assert.equal(legacyExposed.checkCalls, 0);
    assert.equal(legacyExposed.openedUrls.length, 3);
    assert.ok(
      legacyExposed.openedUrls.every((u) => u === 'https://github.com/lenamtest4-dot/remote-inside/releases')
    );

    const iosExposed = await runExposedUpdateScenario({ isIos: true, hasCheckFn: true });
    assert.equal(iosExposed.checkCalls, 0);
    assert.equal(iosExposed.openedUrls.length, 3);

    const desktopBar = await runExposedUpdateScenario({
      isIos: false,
      hasCheckFn: false,
      standalone: false,
      isAndroidEnv: false,
    });
    assert.equal(desktopBar.checkCalls, 0);
    assert.deepEqual(desktopBar.openedUrls, []);
  }

  // T2.31: TK/BT 1-row sheet sub-tabs, utility pills, updated TK copy, non-sticky single-Đóng footer, and safe scroll helpers
  {
    const api = createTicketUiHarness();

    // Calling triggerAction without contract sets validation error cleanly when scrollIntoView/RAF are absent
    api.state.isOpen = true;
    api.state.activePortalId = 'inside';
    api.state.contractInput = '';
    await api.triggerAction({ id: 'lookup', label: 'Tra thông tin HĐ', requiresConfirm: false });
    assert.equal(api.state.result && api.state.result.status, 'validation_error');

    // TK modal assertions
    seedOpenDeploy(api, { contract: 'SGN301000', objId: 3010, supId: 4010 });
    api.state.deployTicketUrl = 'https://fox-erp.fpt.net/app/tkbt/tk/ticket?q=demo';
    const tkTree = api.renderConfirmSheet();
    const tkSub = findNodes(tkTree, (n) => (n.className || '').includes('ri-sheet-sub'))[0];
    assert.ok(tkSub, 'TK modal must render subtitle');
    assert.ok(
      (tkSub.textContent || '').includes('sửa SĐT CMR (có kiểm soát)'),
      'TK subtitle must reflect guarded CMR phone edit support'
    );
    assert.ok(
      !(tkSub.textContent || '').includes('Hoàn tất và sửa SĐT CMR đang tạm khóa'),
      'TK subtitle must not claim CMR phone edit is still locked'
    );

    const hasClass = (node, cls) =>
      String((node && node.className) || '')
        .split(/\s+/)
        .includes(cls);

    const tkTabList = findNodes(
      tkTree,
      (n) => hasClass(n, 'ri-sheet-tabs') && n.getAttribute('role') === 'tablist'
    )[0];
    assert.ok(tkTabList, 'TK modal must use compact horizontal .ri-sheet-tabs tablist');
    const tkTabs = findNodes(tkTabList, (n) => n.tagName === 'BUTTON' && hasClass(n, 'ri-sheet-tab'));
    assert.equal(tkTabs.length, 6, 'TK modal must preserve all 6 tabs inside .ri-sheet-tabs');

    const tkMiniBtns = findNodes(tkTree, (n) => n.tagName === 'BUTTON' && hasClass(n, 'ri-sheet-mini-btn'));
    assert.equal(tkMiniBtns.length, 2, 'TK modal header must render pill utility buttons');
    assert.ok(
      tkMiniBtns.some((b) => hasClass(b, 'is-accent') && (b.textContent || '').trim() === 'Mở phiếu gốc'),
      'TK "Mở phiếu gốc" pill button must have accent styling'
    );

    const tkFooter = findNodes(tkTree, (n) => hasClass(n, 'ri-sheet-buttons'))[0];
    assert.ok(
      tkFooter && hasClass(tkFooter, 'is-static'),
      'Single-Close TK modal footer must use .is-static so it does not cover scrolling content'
    );
    const tkCloseBtns = findNodes(tkTree, (n) => n.tagName === 'BUTTON' && n.textContent === 'Đóng');
    assert.ok(tkCloseBtns.length >= 2, 'TK modal must keep both header and footer Đóng buttons in DOM');

    // BT modal assertions
    seedOpenMaint(api, { contract: 'SGN301001', objId: 3011, supId: 4011 });
    api.state.maintPartnerUrl = 'https://partner.fpt.net/tkbt/bt/ticket?q=demo';
    api.state.maintFoxUrl = 'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=demo';
    const btTree = api.renderConfirmSheet();
    const btTabList = findNodes(
      btTree,
      (n) => hasClass(n, 'ri-sheet-tabs') && n.getAttribute('role') === 'tablist'
    )[0];
    assert.ok(btTabList, 'BT modal must use compact horizontal .ri-sheet-tabs tablist');
    const btTabs = findNodes(btTabList, (n) => n.tagName === 'BUTTON' && hasClass(n, 'ri-sheet-tab'));
    assert.equal(btTabs.length, 5, 'BT modal must preserve all 5 tabs inside .ri-sheet-tabs');

    const btMiniBtns = findNodes(btTree, (n) => n.tagName === 'BUTTON' && hasClass(n, 'ri-sheet-mini-btn'));
    assert.equal(btMiniBtns.length, 3, 'BT modal header must render Partner/FOX-ERP/Reload pill utility buttons');
    assert.ok(
      btMiniBtns.some(
        (b) => hasClass(b, 'is-accent') && (b.textContent || '').trim() === 'Mở Chuyển Cloud (Partner)'
      ),
      'BT "Mở Chuyển Cloud (Partner)" pill button must have accent styling'
    );

    const btFooter = findNodes(btTree, (n) => hasClass(n, 'ri-sheet-buttons'))[0];
    assert.ok(
      btFooter && hasClass(btFooter, 'is-static'),
      'Single-Close BT modal footer must use .is-static'
    );
  }

  // T2.32: Partner Equipment Debt modal (KPI strip, 5 filter tabs, green/red MAC chips, concurrency guard & NextGen cross-link)
  {
    const hasClass = (node, cls) =>
      String((node && node.className) || '')
        .split(/\s+/)
        .includes(cls);

    const api = createTicketUiHarness();
    api.state.isOpen = true;
    api.state.activePortalId = 'recall';
    const peqAct = portalsConfig.PORTALS.recall.actions.find((a) => a.id === 'partner_equipment_debt');
    assert.ok(peqAct, 'partner_equipment_debt action must exist on PORTALS.recall');

    await api.triggerAction(peqAct);
    await api.loadPartnerEquipDebtModal({ forceRefresh: true });

    assert.equal(api.state.confirmAction && api.state.confirmAction.id, 'partner_equipment_debt');
    assert.equal(api.state.partnerEquipDebtStatus, 'ok');
    assert.equal(api.state.partnerEquipSelectedAccount, 'ktv.mau01');

    const tree1 = api.renderConfirmSheet();
    const titleEl = findNodes(tree1, (n) => n.id === 'ri-sheet-title')[0];
    assert.equal(titleEl && titleEl.textContent, 'Vật tư tạm ứng KTV (Partner)');

    const kpiNodes = findNodes(tree1, (n) => hasClass(n, 'ri-peq-kpi'));
    assert.equal(kpiNodes.length, 4, 'Partner debt modal must render 4 KPI cells');
    const kpiText = kpiNodes.map((k) => findNodes(k, (c) => c.textContent).map((c) => c.textContent).join(':')).join('|');
    assert.ok(kpiText.includes('Hàng mới') && kpiText.includes('Tái sử dụng') && kpiText.includes('Khả dụng') && kpiText.includes('Chờ hoàn ứng'));

    const tabList = findNodes(
      tree1,
      (n) => hasClass(n, 'ri-sheet-tabs') && n.getAttribute('role') === 'tablist'
    )[0];
    const filterTabs = findNodes(tabList, (n) => n.tagName === 'BUTTON' && hasClass(n, 'ri-sheet-tab'));
    assert.equal(filterTabs.length, 5, 'Partner debt modal must render 5 condition filter tabs');

    const footer1 = findNodes(tree1, (n) => hasClass(n, 'ri-sheet-buttons'))[0];
    assert.ok(footer1 && hasClass(footer1, 'is-static'), 'Single-Close Partner debt footer must use .is-static');

    const availChips = findNodes(tree1, (n) => hasClass(n, 'ri-peq-usage-chip') && hasClass(n, 'is-avail'));
    const usedChips = findNodes(tree1, (n) => hasClass(n, 'ri-peq-usage-chip') && hasClass(n, 'is-used'));
    assert.ok(availChips.length >= 1, 'Expanded view must render green Khả dụng chips');
    assert.ok(usedChips.length >= 1, 'Expanded view must render red Chờ hoàn ứng chips');
    const contractBadges = findNodes(tree1, (n) => hasClass(n, 'ri-peq-contract-chip') && hasClass(n, 'is-bound'));
    assert.ok(
      contractBadges.some((b) => (b.textContent || '').includes('HĐ: SGN123456')),
      'Expanded MAC row must display bound Contract ID'
    );
    const nonMacTags = findNodes(tree1, (n) => hasClass(n, 'ri-peq-mini-tag') && hasClass(n, 'is-nonmac'));
    assert.ok(nonMacTags.length >= 1, 'All-view must show non-MAC items such as cable/connectors');

    // Switch filter tab to Chờ hoàn ứng
    const usedTab = filterTabs.find((t) => t.getAttribute('data-peq-filter') === 'used_pending');
    assert.ok(usedTab, 'used_pending tab must exist');
    usedTab.dispatchEvent('click');

    const treeUsed = api.renderConfirmSheet();
    assert.equal(
      findNodes(treeUsed, (n) => hasClass(n, 'ri-peq-mini-tag') && hasClass(n, 'is-nonmac')).length,
      0,
      'used_pending filter must hide non-MAC items'
    );
    assert.equal(
      findNodes(treeUsed, (n) => hasClass(n, 'ri-peq-usage-chip') && hasClass(n, 'is-avail')).length,
      0,
      'used_pending filter must hide Khả dụng MACs'
    );
    assert.equal(
      findNodes(treeUsed, (n) => hasClass(n, 'ri-peq-usage-chip') && hasClass(n, 'is-used')).length,
      2,
      'used_pending filter must show all 2 Chờ hoàn ứng MACs for ktv.mau01'
    );

    // Switch filter tab to Tái sử dụng & test live item search
    const reusedTab = findNodes(treeUsed, (n) => n.getAttribute('data-peq-filter') === 'reused')[0];
    reusedTab.dispatchEvent('click');
    const treeReused = api.renderConfirmSheet();
    assert.ok(
      findNodes(treeReused, (n) => hasClass(n, 'ri-peq-cond-chip') && hasClass(n, 'is-reused')).length >= 2,
      'reused tab must show Hàng tái sử dụng MACs'
    );
    assert.equal(
      findNodes(treeReused, (n) => hasClass(n, 'ri-peq-cond-chip') && hasClass(n, 'is-new')).length,
      0,
      'reused tab must exclude Hàng mới MACs'
    );

    const searchInput = findNodes(treeReused, (n) => n.id === 'ri-peq-item-search')[0];
    searchInput.value = 'SGN654321';
    searchInput.dispatchEvent({ type: 'input', target: searchInput });
    const macButtonsAfterSearch = findNodes(treeReused, (n) => hasClass(n, 'ri-peq-mac-code-btn'));
    assert.equal(macButtonsAfterSearch.length, 1, 'Search by Contract must narrow MACs in-place');

    // Concurrency guard: closing modal discards late response
    const deferredDebt = createDeferred();
    const apiAsync = createTicketUiHarness({
      adapters: {
        fetchPartnerEquipScope: async () => ({
          status: 'ok',
          mode: 'demo',
          scope: equipmentAdapter.buildDemoPartnerEquipScope(),
        }),
        fetchPartnerEquipRoster: async () => ({
          status: 'ok',
          mode: 'demo',
          roster: equipmentAdapter.buildDemoPartnerEquipRoster(),
        }),
        fetchPartnerEmployeeEquipmentDebt: () => deferredDebt.promise,
      },
    });
    apiAsync.state.isOpen = true;
    apiAsync.state.activePortalId = 'recall';
    apiAsync.state.confirmAction = peqAct;
    const pendingLoad = apiAsync.loadPartnerEquipDebtModal({ forceRefresh: true });
    await Promise.resolve();
    await Promise.resolve();
    apiAsync.resetConfirmState();
    deferredDebt.resolve({
      status: 'ok',
      mode: 'live',
      data: equipmentAdapter.normalizePartnerEmployeeEquipmentDebt(
        equipmentAdapter.buildDemoPartnerEmployeeEquipmentDebt('ktv.mau01'),
        { empAccount: 'ktv.mau01' }
      ),
    });
    await pendingLoad;
    assert.equal(apiAsync.state.partnerEquipDebtData, null, 'Closed modal must ignore late Partner equipment debt response');

    // Cross-link from NextGen Tồn nợ vật tư (Theo KTV) -> Partner Vật tư tạm ứng KTV
    const apiCross = createTicketUiHarness();
    apiCross.state.isOpen = true;
    apiCross.state.activePortalId = 'recall';
    const nextGenDebtAct = portalsConfig.PORTALS.recall.actions.find((a) => a.id === 'equipment_debt');
    apiCross.state.confirmAction = nextGenDebtAct;
    await apiCross.loadEquipmentDebtModal();
    apiCross.state.equipDebtViewMode = 'by_staff';
    apiCross.state.equipDebtSelectedStaff = 'KTV.MAU01';
    const ngStaffTree = apiCross.renderConfirmSheet();
    const crossBtn = findNodes(
      ngStaffTree,
      (n) => n.tagName === 'BUTTON' && hasClass(n, 'ri-debt-pill-btn') && (n.textContent || '').includes('Mới / TSD / HƯ')
    )[0];
    assert.ok(crossBtn, 'NextGen Theo KTV card must expose 1-tap Mới / TSD / HƯ cross-link button');
    crossBtn.dispatchEvent('click');
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(apiCross.state.confirmAction && apiCross.state.confirmAction.id, 'partner_equipment_debt');
    assert.equal(apiCross.state.partnerEquipSelectedAccount, 'ktv.mau01');
  }

  // T2.33: BT Service tab 5-level ancestor InfoBases filter, export-catalog Vietnamese labels, LevelId 5001..5005 ordering
  {
    const api = createTicketUiHarness();
    seedOpenMaint(api, { contract: 'SGN302000', objId: 3020, supId: 4020 });
    api.state.maintTab = 'service';
    api.state.maintCatalogInit = {
      Service: { Infos: [{ Code: '1', Desc: 'Internet', Enabled: true }] },
      InitStatus: {
        Infos: [
          { Code: '1001', Desc: 'Mất kết nối LOS', Enabled: true, InfoBases: [{ LevelId: 1, Code: '1' }] },
          { Code: '1002', Desc: 'Chậm / chập chờn', Enabled: true, InfoBases: [{ LevelId: 1, Code: '1' }] },
        ],
      },
    };
    api.state.maintExportCatalog = [
      { CategoryCode: 'ErrorElement', Code: 'EL1', Desc: 'Cáp thuê bao ngoài trời', Enabled: true },
      { CategoryCode: 'ErrorReason', Code: 'RS1', Desc: 'Đứt cáp quang', Enabled: true },
      { CategoryCode: 'ProcessingDirection5002', Code: 'PR5002', Desc: 'Thay mới đoạn cáp', Enabled: true },
      { CategoryCode: 'ProcessingDirection5001', Code: 'PR5001', Desc: 'Hàn nối lại cáp', Enabled: true },
    ];
    api.state.maintErrorCatalog = {
      1: {
        ErrorElement: {
          Infos: [
            { Code: 'EL1', Desc: '', Enabled: true, InfoBases: [{ LevelId: 1, Code: '1' }, { LevelId: 2, Code: '1001' }] },
            { Code: 'EL_OTHER', Desc: 'Lỗi Init khác', Enabled: true, InfoBases: [{ LevelId: 1, Code: '1' }, { LevelId: 2, Code: '1002' }] },
          ],
        },
        ErrorReason: {
          Infos: [
            { Code: 'RS1', Desc: '', Enabled: true, InfoBases: [{ LevelId: 1, Code: '1' }, { LevelId: 2, Code: '1001' }, { LevelId: 3, Code: 'EL1' }] },
            { Code: 'RS_LEAK', Desc: 'Lý do rò rỉ Init 1002', Enabled: true, InfoBases: [{ LevelId: 1, Code: '1' }, { LevelId: 2, Code: '1002' }, { LevelId: 3, Code: 'EL1' }] },
          ],
        },
        ProcessingDiretions: {
          Infos: [
            { Code: 'PR5002', Desc: '', LevelId: 5002, Enabled: true, InfoBases: [{ LevelId: 1, Code: '1' }, { LevelId: 2, Code: '1001' }, { LevelId: 3, Code: 'EL1' }, { LevelId: 4, Code: 'RS1' }] },
            { Code: 'PR5001', Desc: '', LevelId: 5001, Enabled: true, InfoBases: [{ LevelId: 1, Code: '1' }, { LevelId: 2, Code: '1001' }, { LevelId: 3, Code: 'EL1' }, { LevelId: 4, Code: 'RS1' }] },
          ],
        },
      },
    };
    api.state.maintErrServiceCode = '1';
    api.state.maintErrInitCode = '1001';
    api.state.maintErrElementCode = 'EL1';
    api.state.maintErrReasonCode = 'RS1';
    api.state.maintErrProcCode = 'PR5001';
    api.state.maintEditErrors = [
      {
        ServiceCode: '1',
        InitStatusCode: '1001',
        ErrorElementCode: 'EL1',
        ErrorReasonCode: 'RS1',
        ProcessingDiretions: [{ ProcessingDiretionCode: 'PR5002', LevelId: 5002 }],
      },
    ];

    const tree = api.renderConfirmSheet();
    const elSel = findNodes(tree, (n) => n.id === 'ri-maint-err-el')[0];
    const rsSel = findNodes(tree, (n) => n.id === 'ri-maint-err-rs')[0];
    const procSel = findNodes(tree, (n) => n.id === 'ri-maint-err-proc')[0];
    assert.ok(elSel && rsSel && procSel);

    const elOpts = findNodes(elSel, (n) => n.tagName === 'OPTION').map((o) => o.textContent);
    assert.ok(elOpts.includes('Cáp thuê bao ngoài trời'));
    assert.equal(elOpts.includes('Lỗi Init khác'), false);

    const rsOpts = findNodes(rsSel, (n) => n.tagName === 'OPTION').map((o) => o.textContent);
    assert.ok(rsOpts.includes('Đứt cáp quang'));
    assert.equal(rsOpts.includes('Lý do rò rỉ Init 1002'), false, 'Ancestor check must block EL1 row belonging to InitStatus 1002');

    const procOpts = findNodes(procSel, (n) => n.tagName === 'OPTION').map((o) => o.textContent);
    assert.equal(procOpts[1], 'Hàn nối lại cáp', 'LevelId 5001 must sort before 5002');
    assert.equal(procOpts[2], 'Thay mới đoạn cáp');

    const savedMeta = findNodes(tree, (n) => (n.className || '').includes('ri-history-meta')).map((n) => n.textContent);
    assert.ok(
      savedMeta.some((txt) => txt.includes('Cáp thuê bao ngoài trời') && txt.includes('Đứt cáp quang') && txt.includes('Thay mới đoạn cáp')),
      'Saved error cards must display Vietnamese labels hydrated from export-catalog'
    );

    const addErrBtn = findNodes(tree, (n) => n.tagName === 'BUTTON' && n.textContent === '+ Thêm dòng lỗi')[0];
    assert.ok(addErrBtn);
    addErrBtn.dispatchEvent('click');
    assert.equal(api.state.maintEditErrors.length, 2);
    assert.equal(api.state.maintEditErrors[1].ProcessingDiretions[0].LevelId, 5001, 'Added row must preserve catalog LevelId 5001');
  }

  console.log('   OK: UI Ticket Lifecycle & Concurrency Tests (T2) passed.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  await runTicketUiSafetyTests();
}
