import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ticketSafetyClassifySelectedId,
  ticketSafetyEvaluateReadEnvelope,
  ticketSafetyEvaluateWriteAck,
  ticketSafetyIsPositiveSafeInt,
  ticketSafetyNormalizeOperatingInfo,
  ticketSafetyParseStrictInt,
  ticketSafetyRunBeforeDispatch,
} from '../src/core/ticket-safety.js';
import {
  DEPLOYMENT_ENDPOINTS,
  buildDeploymentServiceRows,
  clearDeploymentTicketMac,
  completeDeploymentTicket,
  fetchDeploymentAttributeInfo,
  fetchDeploymentDebtEquipmentInfo,
  fetchDeploymentEquipmentDebtMac,
  fetchDeploymentEquipmentHistory,
  fetchDeploymentEquipmentReimbursement,
  fetchDeploymentHistoryActivity,
  fetchDeploymentHistoryAppointment,
  fetchDeploymentHistoryInOut,
  fetchDeploymentHistoryReturnResult,
  fetchDeploymentOperatingInfo,
  fetchDeploymentTicketDiscussion,
  normalizeEquipmentList,
  normalizeTicketSummary,
  reassignDeploymentEmployee,
  signDeploymentEContract,
  updateDeploymentCameraPhone,
  updateDeploymentConstruction,
} from '../src/adapters/deployment.js';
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
  buildMaintenancePriorityPreview,
  buildMaintenanceUrgentReplyPreview,
  fetchMaintenanceAppointment4DaysSlots,
  fetchMaintenanceAppointmentHistory,
  fetchMaintenanceAppointmentSlots,
  fetchMaintenanceAssignHistory,
  fetchMaintenanceChecklistEs,
  fetchMaintenanceConnectionInfo,
  fetchMaintenanceDemarcationCatalog,
  fetchMaintenanceEmployeeInfo,
  fetchMaintenanceErrorEquipments,
  fetchMaintenanceHiFptHistory,
  fetchMaintenanceOperatingInfo,
  fetchMaintenancePriorityInfo,
  fetchMaintenanceTicket,
  fetchMaintenanceTicketExtends,
  fetchMaintenanceUrgentDetail,
  maintIsFinalStatusInBacklogs,
  normalizeMaintenanceTicketList,
  reassignMaintenanceTicket,
  replyMaintenanceUrgentDiscussion,
  returnMaintenanceTicketStatus,
  swapMaintenanceLastTicket,
  updateMaintenanceAppointment,
  updateMaintenanceEquipments,
  updateMaintenanceErrorComplete,
  updateMaintenancePriority,
  updateMaintenanceServiceInit,
  updateMaintenanceTicketInfoAndStatus,
} from '../src/adapters/maintenance.js';

function createGmMockEnv(handler) {
  const hadGm = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
  const prevGm = globalThis.GM_xmlhttpRequest;
  const calls = [];
  globalThis.GM_xmlhttpRequest = (opts) => {
    const req = {
      url: opts.url,
      method: opts.method || 'GET',
      headers: opts.headers || {},
      body: opts.data ? JSON.parse(opts.data) : null,
    };
    calls.push(req);
    const respond = (status, bodyObj, finalUrl = opts.url) => {
      opts.onload({
        status,
        finalUrl,
        responseText: typeof bodyObj === 'string' ? bodyObj : JSON.stringify(bodyObj),
        responseHeaders: 'Content-Type: application/json\r\n',
      });
    };
    Promise.resolve(handler(req, respond, calls)).catch((err) => {
      if (opts.onerror) opts.onerror(err);
    });
  };
  return {
    calls,
    restore() {
      if (hadGm) {
        globalThis.GM_xmlhttpRequest = prevGm;
      } else {
        delete globalThis.GM_xmlhttpRequest;
      }
    },
  };
}

export async function runTicketSafetyTests() {
  console.log('T1. Running strict primitives, envelope, beforeDispatch & target-safety regressions...');

  // 1. Strict integer & selection parsing
  assert.equal(ticketSafetyParseStrictInt(0), 0);
  assert.equal(ticketSafetyParseStrictInt(' 42 '), 42);
  assert.equal(ticketSafetyParseStrictInt(-7), -7);
  assert.equal(ticketSafetyIsPositiveSafeInt(' 42 '), true);
  assert.equal(ticketSafetyIsPositiveSafeInt(0), false);
  assert.equal(ticketSafetyIsPositiveSafeInt(-1), false);
  for (const bad of [
    true,
    false,
    null,
    undefined,
    '',
    '   ',
    [],
    [1],
    {},
    1.5,
    '1.5',
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
    '9007199254740992',
  ]) {
    assert.equal(ticketSafetyParseStrictInt(bad), null, `ParseStrictInt must reject ${JSON.stringify(bad)}`);
    assert.equal(ticketSafetyIsPositiveSafeInt(bad), false, `IsPositiveSafeInt must reject ${JSON.stringify(bad)}`);
  }

  for (const none of [0, '0', null, undefined, '', '   ']) {
    assert.deepEqual(ticketSafetyClassifySelectedId(none), {
      hasSelection: false,
      valid: true,
      value: 0,
    });
  }
  for (const invalidSel of [' 0 ', [], false, true, {}, 'abc', 1.5, -1]) {
    const c = ticketSafetyClassifySelectedId(invalidSel);
    assert.equal(c.hasSelection, true);
    assert.equal(c.valid, false);
  }
  assert.deepEqual(ticketSafetyClassifySelectedId(' 55 '), {
    hasSelection: true,
    valid: true,
    value: 55,
  });

  // 2. Literal synchronous true beforeDispatch (+ Promise rejection safety & untrusted thenable non-invocation)
  assert.equal(ticketSafetyRunBeforeDispatch(null, 'Test').ok, true);
  assert.equal(ticketSafetyRunBeforeDispatch(() => true, 'Test').ok, true);
  let thenableCalled = false;
  const untrustedThenable = {
    then() {
      thenableCalled = true;
    },
  };
  for (const cb of [
    () => false,
    () => undefined,
    () => 1,
    () => 'true',
    () => {
      throw new Error('sync boom');
    },
    () => Promise.resolve(true),
    () => Promise.reject(new Error('rejected promise must not crash node')),
    () => untrustedThenable,
  ]) {
    const res = ticketSafetyRunBeforeDispatch(cb, 'Test');
    assert.equal(res.ok, false);
    assert.equal(res.status, 'cancelled');
    assert.equal(res.mutationAttempted, false);
  }
  assert.equal(thenableCalled, false, 'Must never invoke untrusted custom thenable.then()');

  // 3. Read envelope & ack evaluation (HTTP mismatch, false business flags, benign vs negative phrases)
  for (const badStatus of [500, 404, 0, 'bad', false]) {
    assert.equal(
      ticketSafetyEvaluateReadEnvelope({
        status: 'ok',
        httpStatus: badStatus,
        json: { Succeeded: true, Data: { ok: true } },
      }).ok,
      false
    );
  }
  assert.equal(
    ticketSafetyEvaluateReadEnvelope({ status: 'ok', json: { Data: { ok: true } } }, { requireData: true }).ok,
    true
  );
  for (const badJson of [
    { Succeeded: false, Data: { ok: true } },
    { succeeded: false, Data: [] },
    { error: true, Data: [] },
    { errors: [{ message: 'GraphQL error' }], Data: {} },
    { Data: [], Message: 'Cập nhật không thành công' },
    { Data: [], Message: 'Lệch hợp đồng' },
  ]) {
    assert.equal(ticketSafetyEvaluateReadEnvelope({ status: 'ok', json: badJson }).ok, false);
  }
  assert.equal(
    ticketSafetyEvaluateReadEnvelope({
      status: 'ok',
      json: { Succeeded: true, Data: [], Message: 'Cập nhật thành công (không có lỗi)' },
    }).ok,
    true
  );
  assert.equal(
    ticketSafetyEvaluateWriteAck(
      { Succeeded: true, Message: 'Cập nhật thành công (không có lỗi)' },
      'Test',
      'Err'
    ).ack,
    'positive'
  );
  assert.equal(
    ticketSafetyEvaluateWriteAck({ Succeeded: true, Message: 'Không thành công' }, 'Test', 'Err').ack,
    'failed'
  );

  // 4. TK null/malformed display normalization does not throw + explicit invalid selection returns null
  const safeNorm = normalizeTicketSummary({
    Contract: 'SGN123456',
    ObjId: 1000001,
    SupportInfInfo: [null, undefined, 123, ['bad'], { SupId: 900001, Flag: 1 }],
  });
  assert.equal(safeNorm.ticket.supId, 900001);
  assert.equal(normalizeTicketSummary({ Contract: 'SGN123456', ObjId: 1000001, SupportInfInfo: [{ SupId: 900001 }] }, ' 0 ').ticket, null);
  assert.equal(normalizeTicketSummary({ Contract: 'SGN123456', ObjId: 1000001, SupportInfInfo: [{ SupId: 900001 }] }, []).ticket, null);

  // 5. BT Micro missing/null/non-array stops before Core fallback; actual empty [] falls back to exact valid Core
  {
    let microResponse = { Data: {} };
    let coreResponse = { Data: { contractInfo: { contractId: 777888, contractNo: 'SGN777888' } } };
    const env = createGmMockEnv((req, respond) => {
      if (req.url === MAINT_ENDPOINTS.partnerGetContract) {
        return respond(200, { Succeeded: false, Data: [{ type: 'bt', url: 'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=EVIL' }] });
      }
      if (req.url === MAINT_ENDPOINTS.getContractFromMicro) return respond(200, microResponse);
      if (req.url === MAINT_ENDPOINTS.getContractInfo) return respond(200, coreResponse);
      if (req.url === MAINT_ENDPOINTS.encryptGeneral) return respond(200, { Data: 'BT_Q' });
      if (req.url === MAINT_ENDPOINTS.userInfo) return respond(200, { Info: { UserName: 'ktv' } });
      if (req.url === MAINT_ENDPOINTS.loadComboConfig) return respond(200, { Data: [] });
      if (req.url === MAINT_ENDPOINTS.getTicketStatus) return respond(200, { Data: {} });
      if (req.url === MAINT_ENDPOINTS.catalogGetInfoInit) return respond(200, { Data: {} });
      if (req.url === MAINT_ENDPOINTS.getContractProduct) return respond(200, { data: { contractProducts: [] } });
      if (req.url === MAINT_ENDPOINTS.getListContractInfo) {
        return respond(200, {
          Data: {
            splist: [{ id: 5501, objid: 777888, finalstatus: 10, flag: 1, createdate: '2026-11-26T08:00:00' }],
            splistdetail: [{ supportlistid: 5501 }],
          },
        });
      }
      if (req.url === MAINT_ENDPOINTS.getTicketEquipments) return respond(200, { Data: { lstUse: [], lstReturn: [] } });
      if (req.url === MAINT_ENDPOINTS.getInitAndErrorByTicket) return respond(200, { Data: [] });
      if (req.url === MAINT_ENDPOINTS.getDiscussionByCode) return respond(200, { Data: [] });
      if (req.url === MAINT_ENDPOINTS.getReimbursementStatusNextGen) return respond(200, { data: 0 });
      if (req.url === MAINT_ENDPOINTS.getListRecordTicket) return respond(200, { Data: [] });
      return respond(404, {});
    });
    try {
      for (const badMicro of [{ Data: {} }, { Data: { maintenancecontract: null } }, { Data: { maintenancecontract: {} } }]) {
        env.calls.length = 0;
        microResponse = badMicro;
        const r = await fetchMaintenanceTicket('SGN777888');
        assert.equal(r.status, 'error');
        assert.equal(r.reason, 'invalid_micro_schema');
        assert.equal(env.calls.some((c) => c.url === MAINT_ENDPOINTS.getContractInfo), false);
        assert.equal(env.calls.some((c) => c.url === MAINT_ENDPOINTS.decryptRequest), false);
      }

      env.calls.length = 0;
      microResponse = { Data: { maintenancecontract: [] } };
      coreResponse = { Data: { contractInfo: { contractId: 777888, contractNo: 'OTHER999' } } };
      const rMismatch = await fetchMaintenanceTicket('SGN777888');
      assert.equal(rMismatch.status, 'contract_mismatch');

      env.calls.length = 0;
      coreResponse = { Data: { contractInfo: { contractId: 777888, contractNo: 'SGN777888' } } };
      const rOk = await fetchMaintenanceTicket('SGN777888');
      assert.equal(rOk.status, 'ok');
      assert.equal(rOk.contract.authoritativeObjId, 777888);
      assert.equal(env.calls.some((c) => c.url === MAINT_ENDPOINTS.getContractInfo), true);
    } finally {
      env.restore();
    }
  }

  // 6. TK target safety, Clear MAC baseline/identity/beforeDispatch/readback, and gated writes
  {
    const TK_MUTATION_URLS = new Set([
      DEPLOYMENT_ENDPOINTS.clearEquipment,
      DEPLOYMENT_ENDPOINTS.signEContract,
      DEPLOYMENT_ENDPOINTS.updateDeploymentInfo,
      DEPLOYMENT_ENDPOINTS.reAssignEmployee,
      DEPLOYMENT_ENDPOINTS.updateCameraPhone,
      DEPLOYMENT_ENDPOINTS.statusCompleted,
    ]);
    let eqRows = [{ EfId: 1, IdCode: 33096, TypeId: 1, IsMac: 1, Mac: '001122334455' }];
    let supportRows = [{ SupId: 900001, ObjId: 1000001, Contract: 'SGN123456', Flag: 1, Status: 0 }];
    let clearPostMode = 'ok';
    let tkCompletedPostMode = 'ok';
    let ecMode = 'signed';
    let phonesMode = 'single_cmr';
    let cmrRevealAfter = '0901234567';
    let cmrPostOk = true;
    let cmrUpdated = false;
    const env = createGmMockEnv((req, respond) => {
      if (req.url === DEPLOYMENT_ENDPOINTS.partnerGetContract) {
        return respond(200, { Succeeded: true, Data: [{ type: 'tk', url: 'https://fox-erp.fpt.net/app/tkbt/tk/ticket?q=Q1', isBackLog: false }] });
      }
      if (req.url === DEPLOYMENT_ENDPOINTS.getTicketInfo) {
        return respond(200, { Succeeded: true, Data: { ObjId: 1000001, Contract: 'SGN123456', SupportInfInfo: supportRows } });
      }
      if (req.url === DEPLOYMENT_ENDPOINTS.getEquipmentOnDep) {
        return respond(200, { Succeeded: true, Data: eqRows });
      }
      if (req.url === DEPLOYMENT_ENDPOINTS.getEContractRecord) {
        if (ecMode === 'error') return respond(500, { Succeeded: false, Message: 'Err EC' });
        if (ecMode === 'empty') return respond(200, { Succeeded: true, Data: [] });
        if (ecMode === 'pending') return respond(200, { Succeeded: true, Data: [{ Guid: 'G1', State: 'Pending' }] });
        return respond(200, { Succeeded: true, Data: [{ Guid: 'G1', State: 'Signed' }] });
      }
      if (req.url === DEPLOYMENT_ENDPOINTS.getContractPhone) {
        if (phonesMode === 'none') return respond(200, { Succeeded: true, Data: [{ ObjId: 1000001, Type: 5, PhoneToken: 'tok_5' }] });
        if (phonesMode === 'dup') {
          return respond(200, {
            Succeeded: true,
            Data: [
              { ObjId: 1000001, Type: 96, PhoneToken: 'tok_cmr_1' },
              { ObjId: 1000001, Type: 96, PhoneToken: 'tok_cmr_2' },
            ],
          });
        }
        return respond(200, {
          Succeeded: true,
          Data: [
            { ObjId: 1000001, Type: 5, PhoneToken: 'tok_5' },
            { ObjId: 1000001, Type: 96, PhoneToken: cmrUpdated ? 'tok_cmr_new' : 'tok_cmr' },
          ],
        });
      }
      if (req.url === DEPLOYMENT_ENDPOINTS.updateCameraPhone) {
        cmrUpdated = true;
        return cmrPostOk
          ? respond(200, { Succeeded: true, Message: 'OK' })
          : respond(200, { Succeeded: false, Message: 'Denied' });
      }
      if (req.url === DEPLOYMENT_ENDPOINTS.revealPhone) {
        if (cmrRevealAfter === 'error') return respond(500, { Succeeded: false, Message: 'Reveal err' });
        return respond(200, { Succeeded: true, Data: cmrRevealAfter });
      }
      if (req.url === DEPLOYMENT_ENDPOINTS.clearEquipment) {
        if (clearPostMode === 'ok') {
          eqRows = [{ EfId: 1, IdCode: 33096, TypeId: 1, IsMac: 1, Mac: '' }];
        } else if (clearPostMode === 'empty_post') {
          eqRows = [];
        } else if (clearPostMode === 'null_post') {
          eqRows = [null];
        } else if (clearPostMode === 'changed_id') {
          eqRows = [{ EfId: 99, IdCode: 33096, TypeId: 1, IsMac: 1, Mac: '' }];
        }
        return respond(200, { Succeeded: true, Data: 1 });
      }
      if (req.url === DEPLOYMENT_ENDPOINTS.statusCompleted) {
        if (tkCompletedPostMode === 'ok') {
          supportRows = supportRows.map((row) => ({ ...row, Status: 1 }));
        }
        return respond(200, { Succeeded: true, Data: 1 });
      }
      return respond(404, {});
    });
    try {
      // Wrong contract / duplicate SupId / malformed ObjId / invalid Contract type -> 0 mutation calls
      supportRows = [
        { SupId: 900001, ObjId: 1000001, Contract: 'SGN123456', Flag: 1 },
        { SupId: 900001, ObjId: 1000001, Contract: 'SGN123456', Flag: 0 },
      ];
      const dupRes = await updateDeploymentConstruction({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(dupRes.mutationAttempted, false);

      supportRows = [{ SupId: 900001, ObjId: null, Contract: 'SGN123456', Flag: 1 }];
      const nullObjRowRes = await signDeploymentEContract({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
        guid: 'G-1',
      });
      assert.equal(nullObjRowRes.mutationAttempted, false);

      supportRows = [{ SupId: 900001, ObjId: 1000001, Contract: { bad: true }, Flag: 1 }];
      const badRowContractRes = await reassignDeploymentEmployee({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
        locationId: 64,
        partner: { Partner: 10, Code: 101 },
        block: { Id: 5001, SubName: 'B1' },
        employee: { InsideAccount: 'ktv.1', CodeEmployee: 'C1' },
        reason: { id: 1, text: 'Ly do' },
      });
      assert.equal(badRowContractRes.mutationAttempted, false);

      // Malformed equipment rows (null/array/non-object): normalize safely without throwing, block pre-dispatch, unknown post-dispatch
      const safeEqNorm = normalizeEquipmentList([
        null,
        undefined,
        ['bad'],
        { EfId: 1, IdCode: 33096, TypeId: 1, IsMac: 1, Mac: '001122334455' },
      ]);
      assert.equal(safeEqNorm.importItems.length, 1);

      supportRows = [{ SupId: 900001, ObjId: 1000001, Contract: 'SGN123456', Flag: 1 }];
      eqRows = [null];
      const nullPreEq = await clearDeploymentTicketMac({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(nullPreEq.reason, 'invalid_equipment_schema');
      assert.equal(nullPreEq.mutationAttempted, false);

      // Clear MAC: empty pre-read blocked
      supportRows = [{ SupId: 900001, ObjId: 1000001, Contract: 'SGN123456', Flag: 1 }];
      eqRows = [];
      const emptyPre = await clearDeploymentTicketMac({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(emptyPre.reason, 'empty_equipment_list');
      assert.equal(emptyPre.mutationAttempted, false);

      // Clear MAC: beforeDispatch invalidated AFTER pre-equipment await -> cancelled, 0 mutations
      eqRows = [{ EfId: 1, IdCode: 33096, TypeId: 1, IsMac: 1, Mac: '001122334455' }];
      let sawEqPreflight = false;
      const abortedAfterEq = await clearDeploymentTicketMac({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
        beforeDispatch: () => {
          sawEqPreflight = env.calls.some((c) => c.url === DEPLOYMENT_ENDPOINTS.getEquipmentOnDep);
          return false;
        },
      });
      assert.equal(sawEqPreflight, true, 'beforeDispatch must run AFTER pre-equipment read await');
      assert.equal(abortedAfterEq.status, 'cancelled');
      assert.equal(abortedAfterEq.mutationAttempted, false);

      // CMR preflight gates (BBĐT Pending/empty/error, missing/dup Type=96, stale token, beforeDispatch cancel) & gated Complete -> 0 mutation calls
      const cmrBaseArgs = {
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
        oldPhoneNumberToken: 'tok_cmr',
        phoneNumber: '0901234567',
        readbackDelayMs: 0,
      };
      ecMode = 'pending';
      assert.equal(
        (await updateDeploymentCameraPhone({ ...cmrBaseArgs, oldPhoneNumberToken: '' })).reason,
        'missing_old_phone_token'
      );
      const cmrEcPending = await updateDeploymentCameraPhone(cmrBaseArgs);
      assert.equal(cmrEcPending.reason, 'econtract_not_signed');
      assert.equal(cmrEcPending.mutationAttempted, false);

      ecMode = 'empty';
      assert.equal((await updateDeploymentCameraPhone(cmrBaseArgs)).reason, 'econtract_not_signed');

      ecMode = 'error';
      assert.equal((await updateDeploymentCameraPhone(cmrBaseArgs)).reason, 'preflight_econtract_failed');

      ecMode = 'signed';
      phonesMode = 'none';
      assert.equal((await updateDeploymentCameraPhone(cmrBaseArgs)).reason, 'cmr_phone_not_found');

      phonesMode = 'dup';
      assert.equal((await updateDeploymentCameraPhone(cmrBaseArgs)).reason, 'ambiguous_cmr_phone');

      phonesMode = 'single_cmr';
      assert.equal(
        (await updateDeploymentCameraPhone({ ...cmrBaseArgs, oldPhoneNumberToken: 'tok_old_stale' })).reason,
        'stale_cmr_phone_token'
      );

      let sawCmrPreflight = false;
      const abortedCmr = await updateDeploymentCameraPhone({
        ...cmrBaseArgs,
        beforeDispatch: () => {
          sawCmrPreflight = env.calls.some((c) => c.url === DEPLOYMENT_ENDPOINTS.getContractPhone);
          return false;
        },
      });
      assert.equal(sawCmrPreflight, true);
      assert.equal(abortedCmr.status, 'cancelled');
      assert.equal(abortedCmr.mutationAttempted, false);

      const cancelledComplete = await completeDeploymentTicket({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
        beforeDispatch: () => false,
      });
      assert.equal(cancelledComplete.status, 'cancelled');
      assert.equal(cancelledComplete.mutationAttempted, false);

      supportRows = [{ SupId: 900001, ObjId: 1000001, Contract: 'SGN123456', Flag: 1, Status: 1 }];
      const terminalComplete = await completeDeploymentTicket({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(terminalComplete.reason, 'terminal_status_blocked');
      assert.equal(terminalComplete.mutationAttempted, false);

      assert.equal(
        env.calls.filter((c) => TK_MUTATION_URLS.has(c.url)).length,
        0,
        'No TK mutation endpoint may be called across blocked/cancelled scenarios'
      );

      // TK Hoàn tất phiếu: mismatch -> unknown, Status=1 readback -> succeeded (1 write call, 0 retry)
      env.calls.length = 0;
      supportRows = [{ SupId: 900001, ObjId: 1000001, Contract: 'SGN123456', Flag: 1, Status: 0 }];
      tkCompletedPostMode = 'mismatch';
      const completeMismatch = await completeDeploymentTicket({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(completeMismatch.status, 'unknown');
      assert.equal(completeMismatch.outcome, 'unknown');
      assert.equal(completeMismatch.mutationAttempted, true);
      assert.equal(env.calls.filter((c) => c.url === DEPLOYMENT_ENDPOINTS.statusCompleted).length, 1);

      env.calls.length = 0;
      supportRows = [{ SupId: 900001, ObjId: 1000001, Contract: 'SGN123456', Flag: 1, Status: 0 }];
      tkCompletedPostMode = 'ok';
      const completeOk = await completeDeploymentTicket({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(completeOk.status, 'ok');
      assert.equal(completeOk.outcome, 'succeeded');
      assert.equal(completeOk.verification, 'readback_matched');
      assert.equal(env.calls.filter((c) => c.url === DEPLOYMENT_ENDPOINTS.statusCompleted).length, 1);
      supportRows = [{ SupId: 900001, ObjId: 1000001, Contract: 'SGN123456', Flag: 1, Status: 0 }];
      env.calls.length = 0;

      // CMR single dispatch + readback match -> succeeded (1 write call)
      cmrUpdated = false;
      cmrRevealAfter = '0901234567';
      const cmrOk = await updateDeploymentCameraPhone(cmrBaseArgs);
      assert.equal(cmrOk.status, 'ok');
      assert.equal(cmrOk.outcome, 'succeeded');
      assert.equal(cmrOk.verification, 'readback_matched');
      assert.equal(cmrOk.phone, '0901234567');
      assert.equal(cmrOk.phoneToken, 'tok_cmr_new');
      assert.equal(
        env.calls.filter((c) => c.url === DEPLOYMENT_ENDPOINTS.updateCameraPhone).length,
        1,
        'CMR update must dispatch exactly once without retry'
      );

      // CMR readback mismatch & reveal error -> unknown (0 retry)
      env.calls.length = 0;
      cmrUpdated = false;
      cmrRevealAfter = '0909999999';
      const cmrMismatch = await updateDeploymentCameraPhone(cmrBaseArgs);
      assert.equal(cmrMismatch.status, 'unknown');
      assert.equal(cmrMismatch.verification, 'readback_mismatch');
      assert.equal(cmrMismatch.mutationAttempted, true);
      assert.equal(
        env.calls.filter((c) => c.url === DEPLOYMENT_ENDPOINTS.updateCameraPhone).length,
        1,
        'CMR mismatch must never auto-retry'
      );

      env.calls.length = 0;
      cmrUpdated = false;
      cmrRevealAfter = 'error';
      const cmrRevealErr = await updateDeploymentCameraPhone(cmrBaseArgs);
      assert.equal(cmrRevealErr.status, 'unknown');
      assert.equal(cmrRevealErr.verification, 'readback_reveal_failed');
      assert.equal(cmrRevealErr.mutationAttempted, true);
      assert.equal(
        env.calls.filter((c) => c.url === DEPLOYMENT_ENDPOINTS.updateCameraPhone).length,
        1
      );

      // Clear MAC: empty post-read -> unknown
      clearPostMode = 'empty_post';
      const emptyPost = await clearDeploymentTicketMac({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(emptyPost.status, 'unknown');
      assert.equal(emptyPost.mutationAttempted, true);

      // Clear MAC: changed row identity -> unknown
      eqRows = [{ EfId: 1, IdCode: 33096, TypeId: 1, IsMac: 1, Mac: '001122334455' }];
      clearPostMode = 'changed_id';
      const changedPost = await clearDeploymentTicketMac({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(changedPost.status, 'unknown');
      assert.equal(changedPost.mutationAttempted, true);

      // Clear MAC: null row post-read -> unknown (no TypeError, no false ok)
      eqRows = [{ EfId: 1, IdCode: 33096, TypeId: 1, IsMac: 1, Mac: '001122334455' }];
      clearPostMode = 'null_post';
      const nullPost = await clearDeploymentTicketMac({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(nullPost.status, 'unknown');
      assert.equal(nullPost.mutationAttempted, true);

      // Clear MAC: stateful matching identity cleared -> succeeded
      eqRows = [{ EfId: 1, IdCode: 33096, TypeId: 1, IsMac: 1, Mac: '001122334455' }];
      clearPostMode = 'ok';
      const clearOk = await clearDeploymentTicketMac({
        objId: 1000001,
        supId: 900001,
        contract: 'SGN123456',
        expectedContract: 'SGN123456',
      });
      assert.equal(clearOk.status, 'ok');
      assert.equal(clearOk.outcome, 'succeeded');
      assert.equal(clearOk.verification, 'readback_matched');
    } finally {
      env.restore();
    }
  }

  // 7. BT strict schema, note, error/direction, info/rep status, swap flag & gated writes
  {
    const BT_MUTATION_URLS = new Set([
      MAINT_ENDPOINTS.updateEquipment,
      MAINT_ENDPOINTS.updateServiceInit,
      MAINT_ENDPOINTS.ticketUpdateErrorComplete,
      MAINT_ENDPOINTS.updateDiscussion,
      MAINT_ENDPOINTS.ticketUpdateAndComplete,
      MAINT_ENDPOINTS.returnFinalStatus,
      MAINT_ENDPOINTS.updateFlag,
    ]);
    let splistRows = [];
    let splistDetails = [];
    let discussions = [];
    let errorRows = [];
    let eqState = { lstUse: [], lstReturn: [] };
    let onUpdateDiscussion = null;
    let onUpdateError = null;
    let onUpdateFlag = null;
    let onUpdateInfo = null;
    let onUpdateEquip = null;
    let onReturnStatus = null;

    const resetValidState = () => {
      splistRows = [
        {
          id: 5501,
          objid: 777888,
          finalstatus: 10,
          flag: 1,
          urgentnew: 0,
          nonsethifpt: 0,
          link1: '',
          link2: '',
          lengthlink: 0,
          createdate: '2026-11-26T08:00:00',
        },
        {
          id: 5502,
          objid: 777888,
          finalstatus: 1,
          flag: 0,
          createdate: '2026-10-01T08:00:00',
        },
      ];
      splistDetails = [
        {
          supportlistid: 5501,
          locationid: 4,
          reprename: 'A',
          reprerelation: 'Chu ho',
          reprephone: '0901234567',
          reasonincable: 0,
          reasonmybaounacceptance: 0,
        },
      ];
      discussions = [];
      errorRows = [];
      eqState = { lstUse: [], lstReturn: [] };
      onUpdateDiscussion = null;
      onUpdateError = null;
      onUpdateFlag = null;
      onUpdateInfo = null;
      onUpdateEquip = null;
      onReturnStatus = null;
    };

    const env = createGmMockEnv((req, respond) => {
      if (req.url === MAINT_ENDPOINTS.getContractFromMicro) {
        return respond(200, { Data: { maintenancecontract: [{ objid: 777888, contract: 'SGN777888' }] } });
      }
      if (req.url === MAINT_ENDPOINTS.loadComboConfig) return respond(200, { Data: [] });
      if (req.url === MAINT_ENDPOINTS.getTicketStatus) {
        return respond(200, { Data: { Backlogs: [10], Completes: [1], Closes: [97], Others: [] } });
      }
      if (req.url === MAINT_ENDPOINTS.getListContractInfo) {
        return respond(200, { Data: { splist: splistRows, splistdetail: splistDetails } });
      }
      if (req.url === MAINT_ENDPOINTS.getDiscussionByCode) return respond(200, { Data: discussions });
      if (req.url === MAINT_ENDPOINTS.getInitAndErrorByTicket) return respond(200, { Data: errorRows });
      if (req.url === MAINT_ENDPOINTS.getTicketEquipments) return respond(200, { Data: eqState });
      if (req.url === MAINT_ENDPOINTS.updateDiscussion) {
        if (onUpdateDiscussion) onUpdateDiscussion(req.body);
        return respond(200, { Succeeded: true, Data: 1 });
      }
      if (req.url === MAINT_ENDPOINTS.ticketUpdateErrorComplete) {
        if (onUpdateError) onUpdateError(req.body);
        return respond(200, { Succeeded: true, Data: 1 });
      }
      if (req.url === MAINT_ENDPOINTS.updateFlag) {
        if (onUpdateFlag) onUpdateFlag(req.body);
        return respond(200, { Succeeded: true, Data: 1 });
      }
      if (req.url === MAINT_ENDPOINTS.ticketUpdateAndComplete) {
        if (onUpdateInfo) onUpdateInfo(req.body);
        return respond(200, { Succeeded: true, Data: 1 });
      }
      if (req.url === MAINT_ENDPOINTS.updateEquipment) {
        if (onUpdateEquip) onUpdateEquip(req.body);
        return respond(200, { Succeeded: true, Data: 1 });
      }
      if (req.url === MAINT_ENDPOINTS.returnFinalStatus) {
        if (onReturnStatus) onReturnStatus(req.body);
        return respond(200, { Succeeded: true, Data: 1 });
      }
      return respond(404, {});
    });

    try {
      // Blocked list/detail bindings & inactive selected ticket -> 0 mutations
      resetValidState();
      splistRows.push({ id: 5502, objid: 777888, finalstatus: 1, flag: 0 });
      assert.equal(
        (
          await addMaintenanceDiscussion({
            objId: 777888,
            supId: 5501,
            contract: 'SGN777888',
            expectedContract: 'SGN777888',
            newDescription: 'Note',
          })
        ).mutationAttempted,
        false
      );

      resetValidState();
      splistRows[1].lladdressid = 'bad';
      assert.equal(
        (
          await swapMaintenanceLastTicket({
            objId: 777888,
            supId: 5501,
            contract: 'SGN777888',
            expectedContract: 'SGN777888',
          })
        ).mutationAttempted,
        false
      );

      resetValidState();
      splistRows[1].lladdressid = 1; // filtered inactive ticket cannot be selected or silently substituted
      assert.equal(
        (
          await addMaintenanceDiscussion({
            objId: 777888,
            supId: 5502,
            contract: 'SGN777888',
            expectedContract: 'SGN777888',
            newDescription: 'Note',
          })
        ).mutationAttempted,
        false
      );

      resetValidState();
      splistDetails[0].objid = 999999; // conflicting detail objid
      assert.equal(
        (
          await updateMaintenanceTicketInfoAndStatus({
            objId: 777888,
            supId: 5501,
            contract: 'SGN777888',
            expectedContract: 'SGN777888',
            finalStatus: 10,
          })
        ).mutationAttempted,
        false
      );

      // Malformed pre-discussion blocks with 0 mutation calls
      resetValidState();
      discussions = [{ Note: 'Thieu Code' }];
      const preBadNote = await addMaintenanceDiscussion({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        newDescription: 'Ghi chu hop le',
      });
      assert.equal(preBadNote.reason, 'invalid_discussion_schema');
      assert.equal(preBadNote.mutationAttempted, false);

      // Invalid outbound error/direction & info/rep numeric inputs block with 0 mutation calls
      resetValidState();
      const emptySvcErr = await updateMaintenanceErrorComplete({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        dataUpdates: [{ ServiceCode: '', InitStatusCode: '9601' }],
      });
      assert.equal(emptySvcErr.status, 'validation_error');
      assert.equal(emptySvcErr.mutationAttempted, false);

      for (const badDir of [
        { ProcessingDiretions: 'not_array' },
        { ProcessingDiretions: null },
        { ProcessingDiretions: undefined },
        { ProcessingDiretions: [{ Code: '', LevelId: 4 }] },
        { ProcessingDiretions: [{ ProcessingDiretionCode: undefined, LevelId: 4 }] },
        { ProcessingDiretions: [{ ProcessingDiretionCode: 'DIR_1', Code: 'DIR_2', LevelId: 4 }] },
        { ProcessingDiretions: [{ Code: 'DIR_1', LevelId: true }] },
        { ProcessingDiretions: [{ Code: 'DIR_1', LevelId: [] }] },
        { ProcessingDiretions: [{ Code: 'DIR_1', Value: 1.5 }] },
        { ProcessingDiretions: [{ Code: 'DIR_1', LevelId: null }] },
        { ProcessingDiretions: [{ Code: 'DIR_1', LevelId: undefined }] },
        { ProcessingDiretions: [{ Code: 'DIR_1', Value: undefined }] },
        { ProcessingDiretions: [{ Code: 'DIR_1', LevelId: 4, Value: 'bad' }] },
        { ProcessingDiretions: [{ Code: 'DIR_1', LevelId: 4, Value: 2 }] },
      ]) {
        const badErrRes = await updateMaintenanceErrorComplete({
          objId: 777888,
          supId: 5501,
          contract: 'SGN777888',
          expectedContract: 'SGN777888',
          dataUpdates: [{ ServiceCode: '96', InitStatusCode: '9601', ...badDir }],
        });
        assert.equal(badErrRes.status, 'validation_error');
        assert.equal(badErrRes.mutationAttempted, false);
      }

      for (const badInfo of [
        { finalStatus: true },
        { finalStatus: [] },
        { finalStatus: '' },
        { finalStatus: 1.5 },
        { finalStatus: 10, lengthLink: true },
        { finalStatus: 10, lengthLink: [] },
        { finalStatus: 10, lengthLink: null },
        { finalStatus: 10, lengthLink: undefined },
        { finalStatus: 10, lengthLink: '' },
        { finalStatus: 10, lengthLink: '   ' },
        { finalStatus: 10, lengthLink: -1 },
      ]) {
        const badInfoRes = await updateMaintenanceTicketInfoAndStatus({
          objId: 777888,
          supId: 5501,
          contract: 'SGN777888',
          expectedContract: 'SGN777888',
          ...badInfo,
        });
        assert.equal(badInfoRes.status, 'validation_error');
        assert.equal(badInfoRes.mutationAttempted, false);
      }

      // Controlled BT writes -> 0 mutation calls when cancelled beforeDispatch
      resetValidState();
      assert.equal(
        (
          await updateMaintenanceEquipments({
            objId: 777888,
            supId: 5501,
            contract: 'SGN777888',
            expectedContract: 'SGN777888',
            lstUse: [{ CodeID: 10, FunctionName: 'Modem', ParentName: 'Modem', Type: 1, IsMac: 0, Quantity: 1 }],
            lstReturn: [],
            beforeDispatch: () => false,
          })
        ).status,
        'cancelled'
      );
      assert.equal(
        (
          await updateMaintenanceTicketInfoAndStatus({
            objId: 777888,
            supId: 5501,
            contract: 'SGN777888',
            expectedContract: 'SGN777888',
            finalStatus: 1,
            statusCode: 'Complete',
            beforeDispatch: () => false,
          })
        ).status,
        'cancelled'
      );
      assert.equal(
        (
          await returnMaintenanceTicketStatus({
            objId: 777888,
            supId: 5501,
            contract: 'SGN777888',
            expectedContract: 'SGN777888',
            beforeDispatch: () => false,
          })
        ).status,
        'cancelled'
      );

      assert.equal(
        env.calls.filter((c) => BT_MUTATION_URLS.has(c.url)).length,
        0,
        'No BT mutation endpoint may be called across blocked/validation/gated scenarios'
      );

      // Post-write BT materials -> unknown on mismatch; succeeded on readback match (1 call)
      resetValidState();
      env.calls.length = 0;
      const matMismatch = await updateMaintenanceEquipments({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        lstUse: [{ CodeID: 10, FunctionName: 'Modem', ParentName: 'Modem', Type: 1, IsMac: 0, Quantity: 1 }],
        lstReturn: [],
      });
      assert.equal(matMismatch.status, 'unknown');
      assert.equal(env.calls.filter((c) => c.url === MAINT_ENDPOINTS.updateEquipment).length, 1);

      resetValidState();
      env.calls.length = 0;
      onUpdateEquip = () => {
        eqState = {
          lstUse: [{ CodeID: 10, FunctionName: 'Modem', ParentName: 'Modem', Type: 1, IsMac: 0, Quantity: 1 }],
          lstReturn: [],
        };
      };
      const matOk = await updateMaintenanceEquipments({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        lstUse: [{ CodeID: 10, FunctionName: 'Modem', ParentName: 'Modem', Type: 1, IsMac: 0, Quantity: 1 }],
        lstReturn: [],
      });
      assert.equal(matOk.status, 'ok');
      assert.equal(matOk.outcome, 'succeeded');
      assert.equal(matOk.verification, 'readback_matched');
      assert.equal(env.calls.filter((c) => c.url === MAINT_ENDPOINTS.updateEquipment).length, 1);

      // Post-write BT Complete transition -> unknown on mismatch; succeeded when finalstatus=1
      resetValidState();
      env.calls.length = 0;
      const completeStatusMismatch = await updateMaintenanceTicketInfoAndStatus({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        urgentType: 0,
        nonSetHiFpt: 0,
        reasonInCable: 0,
        reasonMyBao: 0,
        finalStatus: 1,
        statusCode: 'Complete',
      });
      assert.equal(completeStatusMismatch.status, 'unknown');
      assert.equal(env.calls.filter((c) => c.url === MAINT_ENDPOINTS.ticketUpdateAndComplete).length, 1);

      resetValidState();
      env.calls.length = 0;
      onUpdateInfo = () => {
        splistRows[0].finalstatus = 1;
      };
      const completeStatusOk = await updateMaintenanceTicketInfoAndStatus({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        urgentType: 0,
        nonSetHiFpt: 0,
        reasonInCable: 0,
        reasonMyBao: 0,
        finalStatus: 1,
        statusCode: 'Complete',
      });
      assert.equal(completeStatusOk.status, 'ok');
      assert.equal(completeStatusOk.outcome, 'succeeded');
      assert.equal(completeStatusOk.verification, 'readback_matched');
      assert.equal(env.calls.filter((c) => c.url === MAINT_ENDPOINTS.ticketUpdateAndComplete).length, 1);

      // Post-write BT return-final-status -> unknown if still terminal; succeeded when returned to backlog
      resetValidState();
      env.calls.length = 0;
      splistRows[0].finalstatus = 97;
      const returnMismatch = await returnMaintenanceTicketStatus({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
      });
      assert.equal(returnMismatch.status, 'unknown');
      assert.equal(env.calls.filter((c) => c.url === MAINT_ENDPOINTS.returnFinalStatus).length, 1);

      resetValidState();
      env.calls.length = 0;
      splistRows[0].finalstatus = 97;
      onReturnStatus = () => {
        splistRows[0].finalstatus = 10;
      };
      const returnOk = await returnMaintenanceTicketStatus({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
      });
      assert.equal(returnOk.status, 'ok');
      assert.equal(returnOk.outcome, 'succeeded');
      assert.equal(returnOk.verification, 'readback_matched');
      assert.equal(env.calls.filter((c) => c.url === MAINT_ENDPOINTS.returnFinalStatus).length, 1);
      resetValidState();
      env.calls.length = 0;

      // Post-write missing Code on note -> unknown
      resetValidState();
      onUpdateDiscussion = () => {
        discussions = [{ Note: 'Ghi chu thieu Code' }];
      };
      const badPostNote = await addMaintenanceDiscussion({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        newDescription: 'Ghi chu thieu Code',
      });
      assert.equal(badPostNote.status, 'unknown');
      assert.equal(badPostNote.mutationAttempted, true);

      // Post-write valid note -> succeeded
      resetValidState();
      onUpdateDiscussion = () => {
        discussions = [{ Code: MAINT_DISCUSSION_CODES.TICKET_NOTE, Note: 'Ghi chu hop le' }];
      };
      const okNote = await addMaintenanceDiscussion({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        newDescription: 'Ghi chu hop le',
      });
      assert.equal(okNote.status, 'ok');
      assert.equal(okNote.outcome, 'succeeded');

      // Post-write swap flag missing on other row -> unknown; explicit 0/1 -> succeeded
      resetValidState();
      onUpdateFlag = () => {
        delete splistRows[1].flag;
      };
      const missingFlagSwap = await swapMaintenanceLastTicket({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
      });
      assert.equal(missingFlagSwap.status, 'unknown');

      resetValidState();
      splistRows[0].flag = 0;
      splistRows[1].flag = 1;
      onUpdateFlag = () => {
        splistRows[0].flag = 1;
        splistRows[1].flag = 0;
      };
      const okSwap = await swapMaintenanceLastTicket({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
      });
      assert.equal(okSwap.status, 'ok');
      assert.equal(okSwap.outcome, 'succeeded');

      // Post-write direction missing LevelId -> unknown; matching LevelId:4 -> succeeded
      resetValidState();
      onUpdateError = () => {
        errorRows = [
          {
            ServiceCode: '96',
            InitStatusCode: '9601',
            ErrorElementCode: 'EL_1',
            ErrorReasonCode: '',
            ProcessingDiretions: [{ ProcessingDiretionCode: 'DIR_1' }],
          },
        ];
      };
      const missingLvlErr = await updateMaintenanceErrorComplete({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        dataUpdates: [
          {
            ServiceCode: '96',
            InitStatusCode: '9601',
            ErrorElementCode: 'EL_1',
            ProcessingDiretions: [{ ProcessingDiretionCode: 'DIR_1' }],
          },
        ],
      });
      assert.equal(missingLvlErr.status, 'unknown');

      resetValidState();
      onUpdateError = () => {
        errorRows = [
          {
            ServiceCode: '96',
            InitStatusCode: '9601',
            ErrorElementCode: 'EL_1',
            ErrorReasonCode: '',
            ProcessingDiretions: [{ ProcessingDiretionCode: 'DIR_1', LevelId: 5001 }],
          },
        ];
      };
      const okErr = await updateMaintenanceErrorComplete({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        dataUpdates: [
          {
            ServiceCode: '96',
            InitStatusCode: '9601',
            ErrorElementCode: 'EL_1',
            ProcessingDiretions: [{ ProcessingDiretionCode: 'DIR_1' }],
          },
        ],
      });
      assert.equal(okErr.status, 'ok');
      assert.equal(okErr.outcome, 'succeeded');

      // Representative edit where server finalstatus drifted -> unknown
      resetValidState();
      onUpdateInfo = () => {
        splistDetails[0].reprename = 'B';
        splistDetails[0].reprerelation = 'Vo/Chong';
        splistDetails[0].reprephone = '0909998888';
        splistRows[0].finalstatus = 1;
      };
      const repDrift = await updateMaintenanceTicketInfoAndStatus({
        objId: 777888,
        supId: 5501,
        contract: 'SGN777888',
        expectedContract: 'SGN777888',
        finalStatus: 10,
        repreName: 'B',
        repreRelation: 'Vo/Chong',
        reprePhone: '0909998888',
      });
      assert.equal(repDrift.status, 'unknown');
    } finally {
      env.restore();
    }
  }

  // 8. HTTP 400/500 contradictory success, timeout, IAM redirect, empty/non-JSON after write dispatch -> unknown, no raw leaks
  {
    const hadGm = Object.prototype.hasOwnProperty.call(globalThis, 'GM_xmlhttpRequest');
    const prevGm = globalThis.GM_xmlhttpRequest;
    let mode = 'http500_contradictory';
    globalThis.GM_xmlhttpRequest = (opts) => {
      const readReply = (obj) =>
        opts.onload({
          status: 200,
          finalUrl: opts.url,
          responseText: JSON.stringify(obj),
          responseHeaders: 'Content-Type: application/json\r\n',
        });
      if (opts.url === MAINT_ENDPOINTS.getContractFromMicro) {
        return readReply({ Data: { maintenancecontract: [{ objid: 777888, contract: 'SGN777888' }] } });
      }
      if (opts.url === MAINT_ENDPOINTS.getListContractInfo) {
        return readReply({
          Data: {
            splist: [{ id: 5501, objid: 777888, finalstatus: 10, flag: 1, createdate: '2026-11-26T08:00:00' }],
            splistdetail: [{ supportlistid: 5501 }],
          },
        });
      }
      if (opts.url === MAINT_ENDPOINTS.getDiscussionByCode) return readReply({ Data: [] });
      if (opts.url === MAINT_ENDPOINTS.updateDiscussion) {
        if (mode === 'http500_contradictory') {
          return opts.onload({
            status: 500,
            finalUrl: opts.url,
            responseText: JSON.stringify({ Succeeded: true, Data: 1, Message: 'secret@example.invalid 0909998888' }),
            responseHeaders: '',
          });
        }
        if (mode === 'http400_contradictory') {
          return opts.onload({
            status: 400,
            finalUrl: opts.url,
            responseText: JSON.stringify({ Succeeded: true, Data: 1 }),
            responseHeaders: '',
          });
        }
        if (mode === 'timeout') {
          return opts.ontimeout && opts.ontimeout();
        }
        if (mode === 'iam') {
          return opts.onload({
            status: 200,
            finalUrl: 'https://iam.fpt.net/auth/login',
            responseText: '<html>login</html>',
            responseHeaders: '',
          });
        }
        if (mode === 'empty') {
          return opts.onload({ status: 200, finalUrl: opts.url, responseText: '', responseHeaders: '' });
        }
        return opts.onload({
          status: 200,
          finalUrl: opts.url,
          responseText: 'plain server notice 0909998888',
          responseHeaders: '',
        });
      }
      return readReply({});
    };
    try {
      for (const m of ['http500_contradictory', 'http400_contradictory', 'timeout', 'iam', 'empty', 'nonjson']) {
        mode = m;
        const r = await addMaintenanceDiscussion({
          objId: 777888,
          supId: 5501,
          contract: 'SGN777888',
          expectedContract: 'SGN777888',
          newDescription: `Test ${m}`,
        });
        assert.equal(r.status, 'unknown', `Write mode ${m} must return unknown`);
        assert.equal(r.outcome, 'unknown');
        assert.equal(r.mutationAttempted, true);
        assert.ok(!String(r.message || '').includes('0909998888'), `Raw phone leaked in ${m}`);
        assert.ok(!String(r.message || '').includes('secret@example.invalid'), `Raw email leaked in ${m}`);
      }
    } finally {
      if (hadGm) {
        globalThis.GM_xmlhttpRequest = prevGm;
      } else {
        delete globalThis.GM_xmlhttpRequest;
      }
    }
  }

  // 9. Stage 2A TK Read-Only helpers, service rows, KTC detection & 10 read-only endpoints
  {
    const sum = normalizeTicketSummary({
      ObjId: 1000001,
      Contract: 'SGN123456',
      SupportInfInfo: [
        {
          SupId: 900001,
          DepCode: 'TK.SGN123456.1',
          Status: 97,
          Flag: 1,
          IsVIP247: true,
          OrdersInfo: [
            {
              OrderId: 11,
              OrderCode: 'ORD-01',
              RegCode: 'REG-01',
              OrderStatus: 0,
              CusTypeName: 'Bán mới',
              CreateDate: '2026-12-11',
              CreateBy: 'sale.demo',
              RequestName: 'MobiSale',
              ServiceInfos: [
                {
                  ServiceId: 5,
                  ServiceName: 'Internet',
                  ServiceStatus: 0,
                  TypeSaleName: 'Thường',
                  ServicePackageInfos: [{ PackageName: 'Giga', PackageQuantity: 1 }],
                },
                {
                  ServiceId: 6,
                  ServiceName: 'Canceled Svc',
                  ServiceStatus: -1,
                },
              ],
            },
            {
              OrderId: 12,
              OrderCode: 'ORD-CANCEL',
              OrderStatus: -1,
              ServiceInfos: [{ ServiceId: 7, ServiceName: 'Ignored', ServiceStatus: 0 }],
            },
          ],
        },
        {
          SupId: 900002,
          DepCode: 'TK.SGN123456.2',
          Status: 100,
          Flag: 0,
        },
      ],
    });
    assert.equal(sum.tickets[0].isKtc, false);
    assert.equal(sum.tickets[0].isVip247, true);
    assert.equal(sum.tickets[1].isKtc, true);
    const eqNorm = normalizeEquipmentList([
      { EfId: 1, IdCode: 50, Description: 'ONT 6', EquipmentName: 'ONT 6', Quantity: 1, TypeId: 1, TranId: 11, ServiceId: 5 },
      { EfId: 2, IdCode: 50, Description: 'ONT 6', EquipmentName: 'ONT 6', Quantity: 2, TypeId: 1, TranId: 11, ServiceId: 5 },
      { EfId: 3, IdCode: 51, Description: 'Other', EquipmentName: 'Other', Quantity: 1, TypeId: 2, TranId: 11, ServiceId: 5 },
    ]);
    const svcRows = buildDeploymentServiceRows(sum.tickets[0], eqNorm.importItems);
    assert.equal(svcRows.length, 1);
    assert.equal(svcRows[0].orderCode, 'ORD-01');
    assert.equal(svcRows[0].packagesText, 'Giga (SL: 1)');
    assert.equal(svcRows[0].equipmentsText, 'ONT 6 (SL:3)');

    let failMode = false;
    const seen = [];
    const env = createGmMockEnv((req, respond) => {
      seen.push({ url: req.url, body: req.body });
      if (failMode) {
        respond(500, { Succeeded: false, Message: 'Err' });
        return;
      }
      if (req.url === DEPLOYMENT_ENDPOINTS.getAttributeInfo) {
        respond(200, { Succeeded: true, Data: { IsVIP247: true, OrginGroupPoints: 'GP1' } });
      } else if (req.url === DEPLOYMENT_ENDPOINTS.getTicketDiscussion) {
        respond(200, { Succeeded: true, Data: { DeploymentNote: [{ CreateBy: 'a', ChatContent: 'ok' }] } });
      } else if (req.url === DEPLOYMENT_ENDPOINTS.getHistoryAppointment) {
        respond(200, { Succeeded: true, Data: [{ Contract: 'SGN123456', APPOINTMENTTIMES: 2 }] });
      } else if (req.url === DEPLOYMENT_ENDPOINTS.getHistoryInOut) {
        respond(200, { Succeeded: true, Data: [{ Contract: 'SGN123456', AccountEMP: 'ktv.a' }] });
      } else if (req.url === DEPLOYMENT_ENDPOINTS.getHistoryActivity) {
        respond(200, { Succeeded: true, Data: [{ Description: 'Nhận tuyến', ActivityStatus: 'OK' }] });
      } else if (req.url === DEPLOYMENT_ENDPOINTS.getHistoryReturnResult) {
        respond(200, { Succeeded: true, Data: null });
      } else if (req.url === DEPLOYMENT_ENDPOINTS.getEquipmentHistory) {
        respond(200, { Succeeded: true, Data: [{ OrderCode: 'O1', Equipments: [{ EquipmentName: 'Cable', Quantity: 5 }] }] });
      } else if (req.url === DEPLOYMENT_ENDPOINTS.getEquipmentDebtMac) {
        respond(200, { Succeeded: true, Data: { MacPartners: [{ Mac: 'AABB', DeviceStatus: 1 }], MacUseds: [] } });
      } else if (req.url === DEPLOYMENT_ENDPOINTS.getDebtEquipmentInfo) {
        respond(200, { Succeeded: true, Data: { Equipments: [{ EquipmentName: 'LAN', Quantity: 10 }], EquipmentMacs: [] } });
      } else if (req.url === DEPLOYMENT_ENDPOINTS.getEquipmentReimbursement) {
        respond(200, { Succeeded: true, Data: null });
      }
    });
    try {
      const a1 = await fetchDeploymentAttributeInfo({ objId: 101, supId: 201 });
      const a2 = await fetchDeploymentTicketDiscussion({ objId: 101, supId: 201 });
      const a3 = await fetchDeploymentHistoryAppointment({ contract: 'SGN123456', objId: 101, supId: 201 });
      const a4 = await fetchDeploymentHistoryInOut({ contract: 'SGN123456', objId: 101, supId: 201, status: 97 });
      const a5 = await fetchDeploymentHistoryActivity({ objId: 101, supId: 201 });
      const a6 = await fetchDeploymentHistoryReturnResult({ objId: 101, supId: 201 });
      const a7 = await fetchDeploymentEquipmentHistory({ objId: 101, supId: 201 });
      const a8 = await fetchDeploymentEquipmentDebtMac({ accountEmp: 'ktv.a', locationId: 1, objId: 101, supId: 201 });
      const a9 = await fetchDeploymentDebtEquipmentInfo({ objId: 101, supId: 201, insideAccount: 'ktv.a' });
      const a10 = await fetchDeploymentEquipmentReimbursement({ objId: 101, supId: 201 });

      assert.equal(a1.data.isVip247, true);
      assert.equal(a2.data.length, 1);
      assert.equal(a3.data[0].appointmentTimes, 2);
      assert.equal(a4.data[0].accountEmp, 'ktv.a');
      assert.equal(a5.data[0].description, 'Nhận tuyến');
      assert.deepEqual(a6.data, []);
      assert.equal(a7.data[0].equipments[0].quantity, 5);
      assert.equal(a8.data.macPartners[0].mac, 'AABB');
      assert.equal(a9.data.equipments[0].equipmentName, 'LAN');
      assert.deepEqual(a10.data, { reimbursementInfo: [], reimbursementImplementInfo: [] });

      assert.equal(seen[2].body.RequestFrom, 1);
      assert.equal(seen[3].body.RequestFrom, 1);
      assert.equal(seen[3].body.TypeId, 1);
      assert.equal(seen[7].body.RequestFrom, 100);
      assert.equal(seen[1].body.ContractId, 101);
      assert.equal(seen[1].body.DeploymentId, 201);

      const badIdRes = await fetchDeploymentAttributeInfo({ objId: -1, supId: 201 });
      assert.equal(badIdRes.status, 'error');
      failMode = true;
      const failRes = await fetchDeploymentHistoryActivity({ objId: 101, supId: 201 });
      assert.notEqual(failRes.status, 'ok');
    } finally {
      env.restore();
    }
  }

  // 10. Stage 2B BT Read-Only normalizer extensions, 8 read-only fetchers & BBNT view link builder
  {
    const listNorm = normalizeMaintenanceTicketList(
      {
        splist: [{ id: 8801, objid: 6601, createdate: '2026-12-11T08:00:00', finalstatus: 10, thirtyrepeat: 2 }],
        splistdetail: [
          {
            supportlistid: 8801,
            thirtycount: 3,
            sixtycount: 5,
            sixtyrepeat: 2,
            phatsinh7ngaybt: 'Yes',
            phatsinh7ngaytk: 'No',
          },
        ],
        maintenance_assignment: [{ supid: 8801, empstatus: 1, accountemp: 'ktv.so', accountso: true }],
      },
      'SGN6601'
    );
    assert.equal(listNorm[0].thirtyCount, 3);
    assert.equal(listNorm[0].sixtyCount, 5);
    assert.equal(listNorm[0].sixtyRepeat, 2);
    assert.equal(listNorm[0].phatSinh7NgayBt, 'Yes');
    assert.equal(listNorm[0].phatSinh7NgayTk, 'No');
    assert.equal(listNorm[0].mainEmp.accountSO, true);

    const comboCfg = [
      { ParentName: 'ChecklistESStatus', Datas: [{ Value: 2, Tittle: 'Đang kiểm tra' }] },
      { ParentName: 'TicketReleaseOutCause', Datas: [{ Value: 7, Tittle: 'Quá tải' }] },
      { ParentName: 'TicketCheckInLateCause', Datas: [{ Value: 9, Tittle: 'Kẹt đường' }] },
      { ParentName: 'MaintenanceServices', Datas: [{ Value: 1, Tittle: 'Internet' }] },
    ];
    let mode2b = 'ok';
    const seen2b = [];
    const env = createGmMockEnv((req, respond) => {
      seen2b.push({ url: req.url, body: req.body });
      if (mode2b === 'fail_all') {
        respond(500, { Succeeded: false, Message: 'Server error' });
        return;
      }
      if (req.url === MAINT_ENDPOINTS.getEsChecklistBacklog) {
        respond(200, { Succeeded: true, Data: [{ CreateDate: '2026-12-11T08:00:00', CreateBy: 'cs', Status: 2, Init_Desc: 'ES1' }] });
      } else if (req.url === MAINT_ENDPOINTS.getAppointmentHistory) {
        respond(200, {
          Succeeded: true,
          Data: [
            { AppointSTT: 1, IsDesire: 0, AppointmentDate: '2026-12-11 09:00', AppointmentDateBlue: '2026-12-11 10:00', IsBlue: 0, Account: 'cs.a' },
            { AppointSTT: 2, IsDesire: 1, IsBlue: 1, AppointmentDate: '2026-12-11 14:00', Account: 'ktv.b' },
          ],
        });
      } else if (req.url === MAINT_ENDPOINTS.getHistoryReleaseOnline) {
        respond(200, { Succeeded: true, Data: [{ Contract: 'SGN6601', AccountEMP: 'ktv.b', ReleaseOutCause: 7, CauseCheckIn: 9 }] });
      } else if (req.url === MAINT_ENDPOINTS.getExtends) {
        respond(200, {
          Succeeded: true,
          Data: [
            { ExtCode: 'user_create_department', ExtDetails: [{ Key: 'ExtValue', Value: 'CSKH' }] },
            { ExtCode: 'TICKET_OTHER_BACKLOGS', ExtDetails: [{ Key: 'ExtValue', Value: 1 }] },
            { ExtCode: 'DEP_BACKLOG_SWAP_7D', ExtDetails: [{ Key: 'ExtValue', Value: 1 }] },
            { ExtCode: 'contract_residencetype', ExtEnabled: true, ExtDetails: [{ Key: 'Description', Value: 'Chung cư' }] },
          ],
        });
      } else if (req.url === MAINT_ENDPOINTS.getErrorEquipments) {
        respond(200, { Succeeded: true, Data: [{ ServiceId: 1, EquipmentName: 'ONT', MacAddress: 'AABB', ErrorReason: 'Los' }] });
      } else if (req.url === MAINT_ENDPOINTS.checkOnlineSession) {
        if (mode2b === 'partial_conn') {
          respond(500, { Succeeded: false, Message: 'Session down' });
        } else {
          respond(200, { Succeeded: true, Data: [{ Date: '2026-12-11', IPAddress: '10.0.0.1', CallerID: 'AABB' }] });
        }
      } else if (req.url === MAINT_ENDPOINTS.scanInstantMetrics) {
        respond(200, {
          success: true,
          data: {
            properties: [
              { name: 'TX', status: 'SUCCESS', value: 2.345 },
              { name: 'RX', status: 'SUCCESS', value: -18.5 },
              { name: 'Temperature', status: 'FAILED', value: 99 },
            ],
            meta: { lastMile: 12.5 },
          },
        });
      } else if (req.url === MAINT_ENDPOINTS.getActiveHiFptV2) {
        respond(200, { Succeeded: true, data: { dateCreated: '2026-12-01', contractPhone: '0900000000' } });
      } else if (req.url === MAINT_ENDPOINTS.getInfoEmployee) {
        respond(200, { Succeeded: true, Data: [{ EmployeeCode: 'NV99', Name: 'KTV B', MobilePhone: '0901', SeniorityYears: 4, InsideEmail: 'b@example.invalid' }] });
      } else if (req.url === MAINT_ENDPOINTS.encryptGeneral) {
        respond(200, { Succeeded: true, Data: 'ENC_TOKEN+1/2' });
      }
    });
    try {
      const b1 = await fetchMaintenanceChecklistEs({ objId: 6601, comboConfig: comboCfg });
      const b2 = await fetchMaintenanceAppointmentHistory({ contract: 'SGN6601', objId: 6601, supId: 8801, userLogin: 'u1' });
      const b3 = await fetchMaintenanceAssignHistory({ contract: 'SGN6601', objId: 6601, supId: 8801, userLogin: 'u1', comboConfig: comboCfg });
      const b4 = await fetchMaintenanceTicketExtends({ objId: 6601, supId: 8801 });
      const b5 = await fetchMaintenanceErrorEquipments({ objId: 6601, supId: 8801, comboConfig: comboCfg });
      const b6 = await fetchMaintenanceConnectionInfo({ contract: 'SGN6601', objId: 6601 });
      const b7 = await fetchMaintenanceHiFptHistory({ contract: 'SGN6601' });
      const b8 = await fetchMaintenanceEmployeeInfo({ employeeCode: 'NV99' });
      const b9 = await buildMaintenanceBbntViewUrl({ contract: 'SGN6601', objId: 6601, supId: 8801 });

      assert.equal(b1.data[0].statusTitle, 'Đang kiểm tra');
      assert.equal(b2.data[0].redAccount, 'cs.a');
      assert.equal(b2.data[0].blueAccount, 'System');
      assert.equal(b2.data[1].blueAccount, 'ktv.b');
      assert.equal(b3.data[0].releaseOutCauseTitle, 'Quá tải');
      assert.equal(b3.data[0].causeCheckInTitle, 'Kẹt đường');
      assert.equal(b4.data.creatorDepartment, 'CSKH');
      assert.equal(b4.data.hasOtherBacklogs, true);
      assert.equal(b4.data.isSwap7d, true);
      assert.equal(b4.data.residenceVerifiedDesc, 'Chung cư');
      assert.equal(b5.data[0].serviceName, 'Internet');
      assert.equal(b6.data.onuTx, '2.35');
      assert.equal(b6.data.onuTemp, '');
      assert.equal(b6.data.lastMile, '12.50');
      assert.equal(b7.data.dateCreated, '2026-12-01');
      assert.equal(b8.data.name, 'KTV B');
      assert.ok(b9.url.includes('?q=ENC_TOKEN%2B1%2F2'));

      assert.equal(seen2b[0].body.objID, 6601);
      assert.equal(seen2b[1].body.requestFrom, 9);
      assert.equal(seen2b[2].body.typeId, 2);
      assert.equal(seen2b[9].body.Id, 8801);

      mode2b = 'partial_conn';
      const partialConn = await fetchMaintenanceConnectionInfo({ contract: 'SGN6601', objId: 6601 });
      assert.equal(partialConn.status, 'ok');
      assert.ok(partialConn.data.partialWarning.includes('Phiên online'));

      mode2b = 'fail_all';
      assert.equal((await fetchMaintenanceChecklistEs({ objId: -1 })).status, 'error');
      assert.notEqual((await fetchMaintenanceConnectionInfo({ contract: 'SGN6601', objId: 6601 })).status, 'ok');
      assert.notEqual((await buildMaintenanceBbntViewUrl({ contract: 'SGN6601', objId: 6601, supId: 8801 })).status, 'ok');
    } finally {
      env.restore();
    }
  }

  // Group 28: Shared operating-info normalizer + TK/BT read-only Operating Info adapters (Stage 3A)
  {
    assert.equal(ticketSafetyNormalizeOperatingInfo(null, 'X').ok, false);
    assert.equal(ticketSafetyNormalizeOperatingInfo([], 'X').ok, false);
    assert.equal(ticketSafetyNormalizeOperatingInfo({ InsideAccount: 123 }, 'X').ok, false);
    assert.equal(ticketSafetyNormalizeOperatingInfo({ Name: { bad: 1 }, InsideAccount: 'a' }, 'X').ok, false);
    assert.deepEqual(ticketSafetyNormalizeOperatingInfo({}, 'X'), { ok: true, rows: [] });
    assert.deepEqual(
      ticketSafetyNormalizeOperatingInfo(
        { Name: ' <b>A</b> ', InsideAccount: ' dt.1 ', InsideEmail: null, EmpPhone: undefined },
        'X'
      ),
      { ok: true, rows: [{ name: '<b>A</b>', insideAccount: 'dt.1', insideEmail: '', empPhone: '' }] }
    );

    // Demo mode before GM mock
    const demoTkOp = await fetchDeploymentOperatingInfo({ contract: 'SGN6601', objId: 6601, supId: 8801, status: 6 });
    assert.equal(demoTkOp.status, 'ok');
    assert.equal(demoTkOp.mode, 'demo');
    assert.equal(demoTkOp.data.length, 1);

    const demoBtOp = await fetchMaintenanceOperatingInfo({ objId: 6601, supId: 8801, userLogin: 'ktv.u1' });
    assert.equal(demoBtOp.status, 'ok');
    assert.equal(demoBtOp.mode, 'demo');
    assert.equal(demoBtOp.data.length, 1);

    let tkOpMode = 'ok';
    let btOpMode = 'ok';
    const seenOp = [];
    const env = createGmMockEnv((req, respond) => {
      seenOp.push(req);
      if (req.url === DEPLOYMENT_ENDPOINTS.getOperatingInfo) {
        if (tkOpMode === 'missing_succeeded') {
          respond(200, { Data: { Name: 'A', InsideAccount: 'dt.tk' } });
        } else if (tkOpMode === 'empty_obj') {
          respond(200, { Succeeded: true, Data: {} });
        } else if (tkOpMode === 'array_data') {
          respond(200, { Succeeded: true, Data: [] });
        } else if (tkOpMode === 'bad_field') {
          respond(200, { Succeeded: true, Data: { InsideAccount: 'dt.tk', EmpPhone: 901 } });
        } else {
          respond(200, {
            Succeeded: true,
            Data: {
              Name: '<script>alert(1)</script>Đội trưởng TK',
              InsideAccount: 'dt.tk.live',
              InsideEmail: 'dt@example.invalid',
              EmpPhone: '0900000010',
            },
          });
        }
        return;
      }
      if (req.url === MAINT_ENDPOINTS.getOperatingInfo) {
        if (btOpMode === 'neg_flag') {
          respond(200, { Succeeded: false, Message: 'Denied', Data: { InsideAccount: 'dt.bt' } });
        } else if (btOpMode === 'null_data') {
          respond(200, { Succeeded: true, Data: null });
        } else if (btOpMode === 'array_data') {
          respond(200, { Data: [] });
        } else if (btOpMode === 'empty_obj') {
          respond(200, { Data: {} });
        } else {
          respond(200, {
            Data: {
              Name: 'Đội trưởng BT',
              InsideAccount: 'dt.bt.live',
              InsideEmail: null,
              EmpPhone: '0900000011',
            },
          });
        }
        return;
      }
      respond(500, { Succeeded: false, Message: 'Unexpected endpoint' });
    });

    try {
      // Invalid inputs produce zero requests
      assert.equal((await fetchDeploymentOperatingInfo({ contract: '', objId: 6601, supId: 8801, status: 6 })).status, 'error');
      assert.equal((await fetchDeploymentOperatingInfo({ contract: 'SGN6601', objId: 0, supId: 8801, status: 6 })).status, 'error');
      assert.equal((await fetchDeploymentOperatingInfo({ contract: 'SGN6601', objId: 6601, supId: -1, status: 6 })).status, 'error');
      assert.equal((await fetchDeploymentOperatingInfo({ contract: 'SGN6601', objId: 6601, supId: 8801, status: 'bad' })).status, 'error');
      assert.equal((await fetchMaintenanceOperatingInfo({ objId: 0, supId: 8801, userLogin: 'u1' })).status, 'error');
      assert.equal((await fetchMaintenanceOperatingInfo({ objId: 6601, supId: 8801, userLogin: '   ' })).status, 'error');
      assert.equal(seenOp.length, 0);

      // Valid live requests check exact casing, types, headers
      const tkRes = await fetchDeploymentOperatingInfo({
        contract: 'sgn6601',
        objId: '6601',
        supId: '8801',
        status: '6',
        grant: 'grant-xyz',
      });
      assert.equal(tkRes.status, 'ok');
      assert.equal(tkRes.data[0].insideAccount, 'dt.tk.live');
      assert.equal(tkRes.data[0].name, '<script>alert(1)</script>Đội trưởng TK');
      assert.equal(seenOp[0].method, 'POST');
      assert.equal(seenOp[0].headers['x-resource-grant'], 'grant-xyz');
      assert.deepEqual(seenOp[0].body, {
        RequestFrom: 1,
        Contract: 'SGN6601',
        ObjId: 6601,
        SupId: 8801,
        TypeId: 1,
        Status: 6,
      });

      const btRes = await fetchMaintenanceOperatingInfo({
        objId: '6601',
        supId: '8801',
        userLogin: ' ktv.u1 ',
      });
      assert.equal(btRes.status, 'ok');
      assert.equal(btRes.data[0].insideAccount, 'dt.bt.live');
      assert.equal(btRes.data[0].insideEmail, '');
      assert.equal(seenOp[1].method, 'POST');
      assert.deepEqual(seenOp[1].body, {
        ObjID: 6601,
        RequestFrom: 9,
        Status: 0,
        SupID: 8801,
        TypeId: 2,
        UserLogin: 'ktv.u1',
      });

      tkOpMode = 'empty_obj';
      assert.deepEqual((await fetchDeploymentOperatingInfo({ contract: 'SGN6601', objId: 6601, supId: 8801, status: 6 })).data, []);
      tkOpMode = 'missing_succeeded';
      assert.equal((await fetchDeploymentOperatingInfo({ contract: 'SGN6601', objId: 6601, supId: 8801, status: 6 })).status, 'error');
      tkOpMode = 'array_data';
      assert.equal((await fetchDeploymentOperatingInfo({ contract: 'SGN6601', objId: 6601, supId: 8801, status: 6 })).status, 'error');
      tkOpMode = 'bad_field';
      assert.equal((await fetchDeploymentOperatingInfo({ contract: 'SGN6601', objId: 6601, supId: 8801, status: 6 })).status, 'error');

      btOpMode = 'empty_obj';
      assert.deepEqual((await fetchMaintenanceOperatingInfo({ objId: 6601, supId: 8801, userLogin: 'u1' })).data, []);
      btOpMode = 'neg_flag';
      assert.equal((await fetchMaintenanceOperatingInfo({ objId: 6601, supId: 8801, userLogin: 'u1' })).status, 'error');
      btOpMode = 'null_data';
      assert.equal((await fetchMaintenanceOperatingInfo({ objId: 6601, supId: 8801, userLogin: 'u1' })).status, 'error');
      btOpMode = 'array_data';
      assert.equal((await fetchMaintenanceOperatingInfo({ objId: 6601, supId: 8801, userLogin: 'u1' })).status, 'error');
    } finally {
      env.restore();
    }
  }

  // Group 29: BT Giục tiến độ read-only schema, catalog/Backlogs/SrCode strictness & pure preview (Stage 3A)
  {
    assert.equal(
      Object.values(MAINT_ENDPOINTS).some((u) => /reply-discussion/i.test(String(u))),
      true,
      'reply-discussion controlled endpoint must be wired in MAINT_ENDPOINTS'
    );

    // SrCode must come ONLY from unique matching splistdetail[].srcode
    const srSingle = normalizeMaintenanceTicketList(
      {
        splist: [{ id: 8801, objid: 6601, finalstatus: 10, createdate: '2026-12-11T08:00:00' }],
        splistdetail: [{ supportlistid: 8801, srcode: ' SR-8801 ' }],
      },
      'SGN6601'
    );
    assert.equal(srSingle[0].srCode, 'SR-8801');
    assert.equal(srSingle[0].raw.SrCode, 'SR-8801');

    const srDup = normalizeMaintenanceTicketList(
      {
        splist: [{ id: 8801, objid: 6601, finalstatus: 10, createdate: '2026-12-11T08:00:00' }],
        splistdetail: [
          { supportlistid: 8801, srcode: 'SR-A' },
          { supportlistid: 8801, srcode: 'SR-B' },
        ],
      },
      'SGN6601'
    );
    assert.equal(srDup[0].srCode, '');

    const srNonStr = normalizeMaintenanceTicketList(
      {
        splist: [{ id: 8801, objid: 6601, finalstatus: 10, createdate: '2026-12-11T08:00:00' }],
        splistdetail: [{ supportlistid: 8801, srcode: 12345 }],
      },
      'SGN6601'
    );
    assert.equal(srNonStr[0].srCode, '');

    // maintIsFinalStatusInBacklogs rejects objects/booleans/malformed arrays
    assert.equal(maintIsFinalStatusInBacklogs(10, [10, '20']), true);
    assert.equal(maintIsFinalStatusInBacklogs('20', [10, '20']), true);
    assert.equal(maintIsFinalStatusInBacklogs(10, []), false);
    assert.equal(maintIsFinalStatusInBacklogs(10, null), false);
    assert.equal(maintIsFinalStatusInBacklogs(10, [{ Value: 10 }]), false);
    assert.equal(maintIsFinalStatusInBacklogs(10, [10, { Id: 20 }]), false);
    assert.equal(maintIsFinalStatusInBacklogs(10, [10, true]), false);
    assert.equal(maintIsFinalStatusInBacklogs(true, [1, 10]), false);

    const exactCombo = [
      {
        ParentName: 'TicketUrgentProgressStatus',
        Datas: [
          { Value: 2, Tittle: 'Đang xử lý', Position: 99 },
          { Value: 1, Tittle: 'Đã xử lý', Position: 1 },
        ],
      },
    ];

    // Demo read without GM mock preserves Datas order (not Position)
    const demoUrgent = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo });
    assert.equal(demoUrgent.status, 'ok');
    assert.equal(demoUrgent.mode, 'demo');
    assert.deepEqual(
      demoUrgent.data.statusOptions.map((o) => o.value),
      [2, 1]
    );
    assert.equal(demoUrgent.data.latest.urgentNumber, 2);

    let urgentResp = { status: 200, body: { Data: [] } };
    const urgentSeen = [];
    const env = createGmMockEnv((req, respond) => {
      urgentSeen.push(req);
      respond(urgentResp.status, urgentResp.body);
    });
    try {
      assert.equal((await fetchMaintenanceUrgentDetail({ objId: 0, supId: 8801, comboConfig: exactCombo })).status, 'error');
      assert.equal((await fetchMaintenanceUrgentDetail({ objId: 6601, supId: -5, comboConfig: exactCombo })).status, 'error');
      assert.equal(urgentSeen.length, 0);

      // Empty array Data:[] is legitimate empty history
      const emptyRes = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo });
      assert.equal(emptyRes.status, 'ok');
      assert.deepEqual(emptyRes.data.items, []);
      assert.equal(emptyRes.data.latest, null);
      assert.equal(emptyRes.data.composerError, '');
      assert.equal(urgentSeen[0].url, MAINT_ENDPOINTS.getCustomerUrgentDetail);
      assert.deepEqual(urgentSeen[0].body, { objId: 6601, supId: 8801, codes: ['CUSTOMER_URGENT'] });

      // Invalid/missing/non-array Data or Succeeded:false fails
      urgentResp = { status: 200, body: { Data: null } };
      assert.equal((await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo })).status, 'error');
      urgentResp = { status: 200, body: { Data: undefined } };
      assert.equal((await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo })).status, 'error');
      urgentResp = { status: 200, body: { Data: { items: [] } } };
      assert.equal((await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo })).status, 'error');
      urgentResp = { status: 200, body: { Succeeded: false, Data: [] } };
      assert.equal((await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo })).status, 'error');

      // Conflicting echo ObjId/SupId or Code fails
      urgentResp = { status: 200, body: { Data: [{ Id: 10, UrgentNumber: 1, Status: 2, ObjId: 9999 }] } };
      assert.equal((await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo })).status, 'error');
      urgentResp = { status: 200, body: { Data: [{ Id: 10, UrgentNumber: 1, Status: 2, supId: 9999 }] } };
      assert.equal((await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo })).status, 'error');
      urgentResp = { status: 200, body: { Data: [{ Id: 10, UrgentNumber: 1, Status: 2, Code: 'OTHER' }] } };
      assert.equal((await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo })).status, 'error');

      // Valid sorted rows + HTML Note prefill from unique highest ReplyInfos
      urgentResp = {
        status: 200,
        body: {
          Data: [
            {
              Id: 501,
              UrgentNumber: 1,
              Status: 2,
              UrgentType: 3,
              Note: 'Nhắc 1',
              ReplyInfos: null,
            },
            {
              Id: 502,
              UrgentNumber: 2,
              Status: 2,
              UrgentType: 2,
              Note: 'Nhắc 2',
              ReplyInfos: [
                { UrgentNumber: 1, Note: 'Cũ', Notes: 'IgnoredPlural' },
                { UrgentNumber: 3, Note: '<p>Đã &amp; đang <b>liên hệ</b></p>', Notes: 'IgnoredPlural' },
              ],
            },
          ],
        },
      };
      const goodUrgent = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo });
      assert.equal(goodUrgent.status, 'ok');
      assert.equal(goodUrgent.data.composerError, '');
      assert.equal(goodUrgent.data.latest.id, 502);
      assert.equal(goodUrgent.data.latest.urgentNumber, 2);
      assert.equal(goodUrgent.data.latest.urgentTypeLabel, 'Khẩn cấp');
      assert.equal(goodUrgent.data.latest.latestReplyNote, 'Đã & đang liên hệ');
      assert.equal(goodUrgent.data.items[1].urgentTypeLabel, 'Cao');

      // Reject arbitrary UrgentType string + keep valid row visible in history while latest=null & composerError set
      urgentResp = {
        status: 200,
        body: {
          Data: [
            { Id: 501, UrgentNumber: 1, Status: 2, Note: 'Hợp lệ' },
            { Id: 502, UrgentNumber: 2, Status: 2, UrgentType: 'Khẩn' },
          ],
        },
      };
      const partialBad = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo });
      assert.equal(partialBad.status, 'ok');
      assert.equal(partialBad.data.items.length, 1);
      assert.equal(partialBad.data.latest, null);
      assert.ok(partialBad.data.composerError.length > 0);

      // Tied max UrgentNumber -> latest=null & composerError
      urgentResp = {
        status: 200,
        body: {
          Data: [
            { Id: 501, UrgentNumber: 2, Status: 2 },
            { Id: 502, UrgentNumber: 2, Status: 2 },
          ],
        },
      };
      const tiedMax = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo });
      assert.equal(tiedMax.status, 'ok');
      assert.equal(tiedMax.data.latest, null);
      assert.ok(tiedMax.data.composerError.includes('trùng UrgentNumber'));

      // Duplicate parent Id -> latest=null & composerError
      urgentResp = {
        status: 200,
        body: {
          Data: [
            { Id: 501, UrgentNumber: 1, Status: 2 },
            { Id: 501, UrgentNumber: 2, Status: 2 },
          ],
        },
      };
      const dupId = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo });
      assert.equal(dupId.data.latest, null);
      assert.ok(dupId.data.composerError.includes('trùng Id'));

      // Notes plural without Note must NOT be read as alias (no invented child aliases)
      urgentResp = {
        status: 200,
        body: { Data: [{ Id: 600, UrgentNumber: 2, Status: 2, ReplyInfos: [{ UrgentNumber: 1, Notes: 'plural-only' }] }] },
      };
      const pluralIgnored = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo });
      assert.equal(pluralIgnored.status, 'ok');
      assert.equal(pluralIgnored.data.latest.latestReplyNote, '');

      // Malformed ReplyInfos / non-string Note / tied ReplyInfos child -> composer blocked
      for (const badReplies of [
        'not-array',
        [{ UrgentNumber: 0, Note: 'x' }],
        [{ UrgentNumber: 1, Note: 123 }],
        [
          { UrgentNumber: 2, Note: 'A' },
          { UrgentNumber: 2, Note: 'B' },
        ],
      ]) {
        urgentResp = {
          status: 200,
          body: { Data: [{ Id: 600, UrgentNumber: 2, Status: 2, ReplyInfos: badReplies }] },
        };
        const rBad = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo });
        assert.equal(rBad.status, 'ok');
        assert.equal(rBad.data.latest.replyValid, false);
        assert.ok(rBad.data.composerError.length > 0);
      }

      // Note: strict catalog variants (missing, Name/Infos alias, duplicate group, duplicate Value, bool Value, unknown status)
      urgentResp = { status: 200, body: { Data: [{ Id: 700, UrgentNumber: 1, Status: 2, ReplyInfos: [] }] } };
      for (const badCombo of [
        [],
        [{ Name: 'TicketUrgentProgressStatus', Infos: [{ Code: 2, Name: 'Đang xử lý' }] }],
        [
          { ParentName: 'TicketUrgentProgressStatus', Datas: [{ Value: 2, Tittle: 'A' }] },
          { ParentName: 'TicketUrgentProgressStatus', Datas: [{ Value: 1, Tittle: 'B' }] },
        ],
        [
          {
            ParentName: 'TicketUrgentProgressStatus',
            Datas: [
              { Value: 2, Tittle: 'A' },
              { Value: 2, Tittle: 'B' },
            ],
          },
        ],
        [{ ParentName: 'TicketUrgentProgressStatus', Datas: [{ Value: true, Tittle: 'A' }] }],
        [{ ParentName: 'TicketUrgentProgressStatus', Datas: [{ Value: 2, Tittle: '   ' }] }],
      ]) {
        const badCatRes = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: badCombo });
        assert.equal(badCatRes.status, 'ok');
        assert.equal(badCatRes.data.statusOptions.length, 0);
        assert.equal(badCatRes.data.items[0].statusTitle, '2');
        assert.ok(badCatRes.data.composerError.length > 0);
      }

      // Current status absent from valid catalog sets composerError while preserving history item
      urgentResp = { status: 200, body: { Data: [{ Id: 701, UrgentNumber: 1, Status: 99, ReplyInfos: [] }] } };
      const unknownStatusRes = await fetchMaintenanceUrgentDetail({ objId: 6601, supId: 8801, comboConfig: exactCombo });
      assert.equal(unknownStatusRes.data.items[0].statusTitle, '99');
      assert.ok(unknownStatusRes.data.composerError.includes('99'));

      // Pure preview builder: zero network requests across valid & ALL blocked cases
      const seenBeforePreview = urgentSeen.length;
      const baseItems = [
        { id: 502, urgentNumber: 2, status: 2, replyValid: true },
        { id: 501, urgentNumber: 1, status: 2, replyValid: true },
      ];
      const basePreviewArgs = {
        contract: 'sgn6601',
        expectedContract: 'SGN6601',
        objId: 6601,
        supId: 8801,
        ticketCode: 'SR-6601',
        account: 'ktv.test',
        latest: baseItems[0],
        urgentItems: baseItems,
        status: '2',
        notes: '  Đã hẹn\n\tkhách  lúc 15h  ',
        comboConfig: exactCombo,
        backlogs: [10],
        finalStatus: 10,
      };
      const okPrev = buildMaintenanceUrgentReplyPreview(basePreviewArgs);
      assert.equal(okPrev.status, 'ok');
      assert.equal(okPrev.mode, 'preview');
      assert.equal(okPrev.mutationAttempted, false);
      assert.equal(okPrev.gateReason, 'unverified_urgent_reply_readback');
      assert.equal(okPrev.message, 'Chỉ xem trước — chưa gửi FOX-ERP');
      assert.deepEqual(okPrev.payload, {
        ObjId: 6601,
        SupId: 8801,
        TicketCode: 'SR-6601',
        Account: 'ktv.test',
        Code: 'CUSTOMER_URGENT',
        ChatLevel: 2,
        ParentId: 502,
        Notes: 'Đã hẹn khách lúc 15h',
        Request: 'Inside',
        Status: 2,
      });

      const doneSpoofCombo = [
        {
          ParentName: 'TicketUrgentProgressStatus',
          Datas: [
            { Value: 2, Tittle: '  Đã Xử Lý  ' },
            { Value: 1, Tittle: 'Đang xử lý' },
          ],
        },
      ];
      const invalidPreviewCases = [
        { ...basePreviewArgs, objId: 0 },
        { ...basePreviewArgs, objId: 'bad' },
        { ...basePreviewArgs, supId: -1 },
        { ...basePreviewArgs, supId: 1.5 },
        { ...basePreviewArgs, supId: true },
        { ...basePreviewArgs, expectedContract: 'SGN9999' },
        { ...basePreviewArgs, backlogs: [] },
        { ...basePreviewArgs, backlogs: [{ Value: 10 }] },
        { ...basePreviewArgs, finalStatus: 9 },
        { ...basePreviewArgs, ticketCode: '   ' },
        { ...basePreviewArgs, account: '' },
        { ...basePreviewArgs, urgentItems: null },
        { ...basePreviewArgs, urgentItems: [] },
        { ...basePreviewArgs, urgentItems: [{ id: 502, urgentNumber: 2, status: 2, replyValid: true }, { id: 0, urgentNumber: 1, status: 2 }] },
        { ...basePreviewArgs, urgentItems: [{ id: 502, urgentNumber: 2, status: 2, replyValid: true }, { id: 501, urgentNumber: 1, status: null }] },
        { ...basePreviewArgs, urgentItems: [{ id: 502, urgentNumber: 2, status: 2 }] }, // missing replyValid===true
        { ...basePreviewArgs, urgentItems: [...baseItems, { id: 502, urgentNumber: 1, status: 2, replyValid: true }] }, // dup id
        { ...basePreviewArgs, urgentItems: [...baseItems, { id: 503, urgentNumber: 2, status: 2, replyValid: true }] }, // tie
        { ...basePreviewArgs, latest: { ...baseItems[0], id: 999 } }, // mismatch
        { ...basePreviewArgs, latest: { ...baseItems[0], replyValid: undefined } },
        { ...basePreviewArgs, latest: { ...baseItems[0], status: 99 }, urgentItems: [{ id: 502, urgentNumber: 2, status: 99, replyValid: true }] },
        { ...basePreviewArgs, comboConfig: [] },
        { ...basePreviewArgs, comboConfig: [{ ParentName: 'TicketUrgentProgressStatus', Datas: [{ Code: 2, Tittle: 'Đang xử lý' }] }] },
        { ...basePreviewArgs, comboConfig: doneSpoofCombo, latest: { ...baseItems[0], isDone: false, statusTitle: 'Fake Open' } },
        { ...basePreviewArgs, status: 999 },
        { ...basePreviewArgs, notes: '' },
        { ...basePreviewArgs, notes: '   \n\t ' },
        { ...basePreviewArgs, notes: '<script>alert(1)</script>' },
        { ...basePreviewArgs, notes: '<b>test</b>' },
        { ...basePreviewArgs, notes: 123 },
      ];
      for (const badArgs of invalidPreviewCases) {
        const res = buildMaintenanceUrgentReplyPreview(badArgs);
        assert.notEqual(res.status, 'ok');
        assert.equal(res.mutationAttempted, false);
      }
      assert.equal(urgentSeen.length, seenBeforePreview, 'Preview builder must trigger ZERO network requests');
    } finally {
      env.restore();
    }
  }

  // 30. BT Phân tuyến (Giai đoạn 3B read-only catalog + local preview only, live write locked)
  {
    assert.equal(
      Object.values(MAINT_ENDPOINTS).some((u) => String(u).includes('update-assign-manual-gw-v2')),
      true,
      'MAINT_ENDPOINTS must wire verified update-assign-manual-gw-v2 endpoint'
    );
    assert.equal(MAINT_DEMARCATION_LOCK_REASON, 'unverified_maint_reassign_write');

    const mappedTickets = normalizeMaintenanceTicketList(
      {
        splist: [
          {
            id: 7101,
            objid: 3101,
            supporter: 'TIN-HCM',
            createdate: '2026-12-12T08:00:00',
            finalstatus: 10,
            flag: 1,
          },
          {
            id: 7100,
            objid: 3101,
            supporter: '',
            createdate: '2026-12-11T08:00:00',
            finalstatus: 1,
            flag: 0,
          },
        ],
        splistdetail: [
          { supportlistid: 7101, locationid: 79, partnerid: 22, srcode: 'SR-7101' },
          { supportlistid: 7100, locationid: 79, partnerid: 0, srcode: 'SR-7100' },
        ],
        maintenance_assignment: [
          {
            supid: 7101,
            empstatus: 1,
            accountemp: 'ktv.main',
            codeemployee: 'EMP900',
            blockidemp: 55,
            partnername: 'TIN-HCM',
            deptid: 12,
          },
        ],
      },
      'SGN310100'
    );
    const activeTicket = mappedTickets.find((t) => t.supId === 7101);
    assert.equal(activeTicket.supporter, 'TIN-HCM');
    assert.equal(activeTicket.mainEmp.code, 'EMP900');
    assert.equal(activeTicket.mainEmp.blockId, 55);
    assert.equal(activeTicket.raw.Partner, 'TIN-HCM');
    assert.equal(activeTicket.raw.PartnerId, 22);
    assert.equal(activeTicket.raw.AssignmentBlockIdEmp, 55);
    assert.equal(activeTicket.raw.AssignmentCodeEmp, 'EMP900');

    const assignCombo = [
      {
        ParentName: MAINT_CATALOG_KEYS.REASON_ASSIGN_MANUAL,
        Datas: [
          { Value: 1, Tittle: 'Điều phối KTV bảo trì', Position: 1 },
          { Value: 2, Tittle: 'Chuyển ca hỗ trợ', Position: 2 },
        ],
      },
    ];

    const demarcCalls = [];
    let ccoMode = 'ok';
    const env = createGmMockEnv((req, respond) => {
      demarcCalls.push({ url: req.url, body: req.body });
      if (ccoMode === 'unauthorized') {
        respond(401, 'Unauthorized');
        return;
      }
      if (ccoMode === 'bad_schema') {
        respond(200, { Succeeded: true, Data: [] });
        return;
      }
      if (ccoMode === 'malformed_row') {
        respond(200, {
          Succeeded: true,
          Data: {
            Partners: [{ Partner: 22, InfdivName: 'TIN-HCM', OwnerType: 1 }, { Partner: 99, OwnerType: 1 }],
            Blocks: [{ Id: 55, PartnerId: 22, SubName: 'Block A' }],
            Employees: [{ PartnerId: 22, BlockId: 55, CodeEmployee: 'EMP900', InsideAccount: 'ktv.main' }],
          },
        });
        return;
      }
      if (ccoMode === 'dup_row') {
        respond(200, {
          Succeeded: true,
          Data: {
            Partners: [{ Partner: 22, InfdivName: 'TIN-HCM', OwnerType: 1 }],
            Blocks: [
              { Id: 55, PartnerId: 22, SubName: 'Block A' },
              { Id: 55, PartnerId: 22, SubName: 'Block A dup' },
            ],
            Employees: [{ PartnerId: 22, BlockId: 55, CodeEmployee: 'EMP900', InsideAccount: 'ktv.main' }],
          },
        });
        return;
      }
      respond(200, {
        Succeeded: true,
        Data: {
          Partners: [
            { Partner: 30, InfdivName: 'Đối tác khác (OwnerType=2)', OwnerType: 2 },
            { Partner: 22, InfdivName: 'TIN-HCM', OwnerType: 1 },
            { Partner: 11, InfdivName: 'FPT-B', OwnerType: 1 },
          ],
          Blocks: [
            { Id: 56, PartnerId: 22, SubName: 'Block 10' },
            { Id: 55, PartnerId: 22, SubName: 'Block 2' },
            { Id: 60, PartnerId: 11, SubName: 'Block FPT-B' },
          ],
          Employees: [
            { PartnerId: 22, BlockId: 55, CodeEmployee: 'EMP901', InsideAccount: 'ktv.z' },
            { PartnerId: 22, BlockId: 55, CodeEmployee: 'EMP900', InsideAccount: 'ktv.a' },
            { PartnerId: 11, BlockId: 60, CodeEmployee: 'EMP999', InsideAccount: 'ktv.other' },
          ],
        },
      });
    });

    try {
      // Missing Partner blocks BEFORE network call
      const noPartnerRes = await fetchMaintenanceDemarcationCatalog({
        ticketLocationId: 79,
        contractLocationId: 4,
        supporter: '',
        comboConfig: assignCombo,
      });
      assert.equal(noPartnerRes.status, 'ok');
      assert.equal(noPartnerRes.data.canLoad, false);
      assert.equal(noPartnerRes.data.blockedReason, 'missing_partner');
      assert.equal(demarcCalls.length, 0, 'Missing Partner must not call get-info-assign-cco');

      // Missing LocationId errors cleanly
      const noLocRes = await fetchMaintenanceDemarcationCatalog({
        ticketLocationId: 0,
        contractLocationId: 0,
        supporter: 'TIN-HCM',
        comboConfig: assignCombo,
      });
      assert.equal(noLocRes.status, 'error');
      assert.equal(noLocRes.reason, 'invalid_location_id');
      assert.equal(demarcCalls.length, 0);

      // Live fetch sends { LocationId: 79, IsSO: false }, filters OwnerType===1, sorts vi numeric
      const liveRes = await fetchMaintenanceDemarcationCatalog({
        ticketLocationId: 79,
        contractLocationId: 4,
        supporter: 'TIN-HCM',
        comboConfig: assignCombo,
      });
      assert.equal(liveRes.status, 'ok');
      assert.equal(liveRes.mode, 'live');
      assert.equal(demarcCalls.length, 1);
      assert.equal(demarcCalls[0].url, MAINT_ENDPOINTS.getInfoAssignCco);
      assert.deepEqual(demarcCalls[0].body, { LocationId: 79, IsSO: false });
      assert.deepEqual(
        liveRes.data.partners.map((p) => p.partnerId),
        ['11', '22'],
        'Only OwnerType=1 partners sorted alphabetically'
      );
      assert.deepEqual(
        liveRes.data.blocks.filter((b) => b.partnerId === '22').map((b) => b.title),
        ['Block 2', 'Block 10']
      );
      assert.deepEqual(
        liveRes.data.employees.filter((e) => e.partnerId === '22' && e.blockId === '55').map((e) => e.insideAccount),
        ['ktv.a', 'ktv.z']
      );

      ccoMode = 'unauthorized';
      const unauthRes = await fetchMaintenanceDemarcationCatalog({
        ticketLocationId: 79,
        supporter: 'TIN-HCM',
        comboConfig: assignCombo,
      });
      assert.equal(unauthRes.status, 'iam_expired');

      ccoMode = 'bad_schema';
      const badSchemaRes = await fetchMaintenanceDemarcationCatalog({
        ticketLocationId: 79,
        supporter: 'TIN-HCM',
        comboConfig: assignCombo,
      });
      assert.equal(badSchemaRes.status, 'error');
      assert.equal(badSchemaRes.reason, 'invalid_assign_catalog_schema');

      ccoMode = 'malformed_row';
      const malRowRes = await fetchMaintenanceDemarcationCatalog({
        ticketLocationId: 79,
        supporter: 'TIN-HCM',
        comboConfig: assignCombo,
      });
      assert.equal(malRowRes.status, 'ok');
      assert.equal(malRowRes.data.composerReason, 'invalid_assign_catalog_schema');
      assert.ok(malRowRes.data.composerError);

      ccoMode = 'dup_row';
      const dupRowRes = await fetchMaintenanceDemarcationCatalog({
        ticketLocationId: 79,
        supporter: 'TIN-HCM',
        comboConfig: assignCombo,
      });
      assert.equal(dupRowRes.status, 'ok');
      assert.equal(dupRowRes.data.composerReason, 'ambiguous_assign_catalog');

      const seenBeforePreview = demarcCalls.length;
      const validArgs = {
        contract: 'SGN310100',
        expectedContract: 'SGN310100',
        objId: 3101,
        supId: 7101,
        supporter: 'TIN-HCM',
        account: 'demo.ktv',
        partnerId: '22',
        blockId: '55',
        employeeCode: 'EMP900',
        causeId: 1,
        note: '  Phân tuyến   kiểm tra  ',
        catalogData: liveRes.data,
        comboConfig: assignCombo,
      };
      const okPreview = buildMaintenanceDemarcationPreview(validArgs);
      assert.equal(okPreview.status, 'ok');
      assert.equal(okPreview.mode, 'preview');
      assert.equal(okPreview.mutationAttempted, false);
      assert.equal(okPreview.gateReason, MAINT_DEMARCATION_LOCK_REASON);
      assert.equal(okPreview.notePreview, 'Phân tuyến kiểm tra');
      assert.deepEqual(okPreview.payload, {
        RequestId: 7101,
        TypeId: 2,
        EmployeeCode: 'EMP900',
        CauseId: 1,
        CauseDes: 'Điều phối KTV bảo trì',
        LoginUser: 'demo.ktv',
        RequestFrom: 3,
      });

      const invalidCases = [
        { ...validArgs, expectedContract: 'OTHER999' },
        { ...validArgs, objId: 0 },
        { ...validArgs, supId: -1 },
        { ...validArgs, supporter: '' },
        { ...validArgs, account: '' },
        { ...validArgs, catalogData: noPartnerRes.data },
        { ...validArgs, catalogData: malRowRes.data },
        { ...validArgs, partnerId: '30' }, // OwnerType=2 excluded
        { ...validArgs, blockId: '60' }, // Block belongs to partner 11, not 22
        { ...validArgs, employeeCode: 'EMP999' }, // Employee belongs to partner 11 / block 60
        { ...validArgs, causeId: 99 },
        { ...validArgs, comboConfig: [] },
        { ...validArgs, note: '<img src=x onerror=alert(1)>' },
        { ...validArgs, note: 123 },
      ];
      for (const bad of invalidCases) {
        const res = buildMaintenanceDemarcationPreview(bad);
        assert.notEqual(res.status, 'ok');
        assert.equal(res.mutationAttempted, false);
      }
      assert.equal(demarcCalls.length, seenBeforePreview, 'Demarcation preview must send ZERO network requests');
    } finally {
      env.restore();
    }
  }

  // 31. Tích hẹn BT: đọc Subteam + bảng múi 1 ngày & xem trước cục bộ (khóa múi đỏ 4 ngày & khóa gửi thật)
  {
    const demoAppt = await fetchMaintenanceAppointmentSlots({
      contract: { objId: 2000001, contract: 'SGN123456', locationId: 4 },
      ticket: { objId: 2000001, supId: 880202, deptId: 10, locationId: 4, statusBucket: 'backlog' },
      userLogin: 'demo.ktv',
      appointmentDate: '2026-12-12',
      forceDemo: true,
    });
    assert.equal(demoAppt.status, 'ok');
    assert.equal(demoAppt.mode, 'demo');
    assert.ok(demoAppt.data.slots.some((s) => s.abilityDesc === 1));
    assert.ok(demoAppt.data.slots.some((s) => s.abilityDesc === 0));
    assert.ok(demoAppt.data.slots.some((s) => s.abilityDesc === -1));

    const apptCombo = [
      {
        ParentName: MAINT_CATALOG_KEYS.SERVICES,
        Datas: [{ Code: '1', Tittle: 'Internet', Position: 1 }],
      },
      {
        ParentName: MAINT_CATALOG_KEYS.REASON_TRANSFER_APPOINTMENT,
        Datas: [
          { Value: 1, Tittle: 'Khách hàng bận đột xuất', Position: 1 },
          { Value: 2, Tittle: 'Đổi khung giờ theo yêu cầu', Position: 2 },
        ],
      },
    ];
    const apptCalls = [];
    let apptSubTeamMode = 'ok';
    let apptSlotsMode = 'ok';
    let appt4DaysMode = 'ok';
    let apptWriteMode = 'ok';
    let apptReadbackTz = '08:00 - 10:00';
    const env = createGmMockEnv((req, respond) => {
      apptCalls.push(req);
      if (req.url === MAINT_ENDPOINTS.optimalAssignGetSubTeamIdMain) {
        if (apptSubTeamMode === 'ok') {
          return respond(200, {
            Data: {
              BlockID: 101,
              BlockName: 'Block Live 1',
              DeptID: 10,
              InfDivname: 'TIN-HCM',
              LocationIDBlock: 79,
              OwnerType: 1,
              Partner: 10,
              PlotsId: 501,
              PlotsName: 'Tổ 1',
              PlotsFullName: 'Tổ 1 - HCM',
              Subid: 'SUB1',
              Supporter: 'TIN-HCM',
            },
          });
        }
        return respond(500, { Message: 'Subteam error' });
      }
      if (req.url === MAINT_ENDPOINTS.getTimeZoneAbillityListGwAsync) {
        if (apptSlotsMode === 'ok') {
          return respond(200, {
            Data: [
              { Timezone: '08:00 - 10:00', TimeCount: 1, TimezoneAbility: 3, AbilityDesc: 1, ColorCode: '#16a34a', Reason: '', BlueDescCoreAI: 1, IsShow: true },
              { Timezone: '13:30 - 15:30', TimeCount: 4, TimezoneAbility: 4, AbilityDesc: 0, ColorCode: '#dc2626', Reason: 'Múi đỏ', BlueDescCoreAI: 0, IsShow: true },
              { Timezone: '21:30 - 23:30', TimeCount: 0, TimezoneAbility: 0, AbilityDesc: -1, ColorCode: '#9ca3af', Reason: 'Khóa', BlueDescCoreAI: 0, IsShow: true },
            ],
          });
        }
        return respond(500, { Message: 'Slots error' });
      }
      if (req.url === MAINT_ENDPOINTS.getTimeZoneAbillity4DaysListGwAsync) {
        if (appt4DaysMode === 'ok') {
          return respond(200, {
            Data: [
              { Timezone: '10:00 - 12:00', Date: '13-12-2026', DateForBinding: '13-12-2026', AbilityDesc: 1, BlueDescCoreAI: 1 },
              { Timezone: '15:30 - 17:30', Date: '14-12-2026', DateForBinding: '14-12-2026', AbilityDesc: 0, BlueDescCoreAI: 0 },
            ],
          });
        }
        return respond(500, { Message: '4days error' });
      }
      if (req.url === MAINT_ENDPOINTS.getContractFromMicro) {
        return respond(200, { Data: { maintenancecontract: [{ objid: 3201, contract: 'SGN320100' }] } });
      }
      if (req.url === MAINT_ENDPOINTS.getListContractInfo) {
        return respond(200, {
          Data: {
            splist: [{ id: 7201, objid: 3201, finalstatus: 10, flag: 1, timezoneblue: apptReadbackTz }],
            splistdetail: [{ supportlistid: 7201 }],
          },
        });
      }
      if (req.url === MAINT_ENDPOINTS.getAppointmentHistory) {
        return respond(200, { Data: [] });
      }
      if (req.url === MAINT_ENDPOINTS.updateAppointmentGw) {
        return respond(200, {
          Succeeded: apptWriteMode === 'ok',
          Data: { Appointment_Result: apptWriteMode === 'ok' ? 1 : 0, Message: apptWriteMode === 'ok' ? 'OK' : 'Denied' },
        });
      }
      respond(500, { Message: 'Unexpected appointment request' });
    });

    try {
      const sampleContract = {
        objId: 3201,
        contract: 'SGN320100',
        locationId: 79,
        localType: 12,
        groupPoints: 'GP-DEMO',
        locationDistrict: 'Quận 1',
        locationWard: 'Phường Bến Nghé',
        typeVip: 0,
      };
      const sampleTicket = {
        objId: 3201,
        supId: 7201,
        deptId: 10,
        locationId: 79,
        initStatus: 1,
        clSource: 0,
        supportDistrict: 'Quận 1',
        supportWard: 'Phường Bến Nghé',
        addressUse: '100 Đường Demo',
        popCode: 'POP1',
        supporter: 'TIN-HCM',
        statusBucket: 'backlog',
        finalStatus: 10,
        urgentNew: 0,
      };
      const sampleInits = [{ ServiceCode: '1', InitStatusCode: '101', InitStatusDesc: 'Mất kết nối' }];

      const badDate = await fetchMaintenanceAppointmentSlots({
        contract: sampleContract,
        ticket: sampleTicket,
        userLogin: 'demo.ktv',
        appointmentDate: '2026-02-30',
      });
      assert.equal(badDate.status, 'error');
      assert.equal(badDate.reason, 'invalid_appointment_date');

      const badLoc = await fetchMaintenanceAppointmentSlots({
        contract: { ...sampleContract, locationId: 0 },
        ticket: { ...sampleTicket, locationId: 0 },
        userLogin: 'demo.ktv',
        appointmentDate: '2026-12-12',
      });
      assert.equal(badLoc.status, 'error');
      assert.equal(badLoc.reason, 'invalid_location_id');

      const mismatchIds = await fetchMaintenanceAppointmentSlots({
        contract: sampleContract,
        ticket: { ...sampleTicket, objId: 9999 },
        userLogin: 'demo.ktv',
        appointmentDate: '2026-12-12',
      });
      assert.equal(mismatchIds.status, 'error');
      assert.equal(mismatchIds.reason, 'invalid_target_ids');
      assert.equal(apptCalls.length, 0);

      // Live 2-step appointment read (SubTeam + 1-day slots) and 4-day blue2 read
      const liveAppt = await fetchMaintenanceAppointmentSlots({
        contract: sampleContract, ticket: sampleTicket, initAndErrors: sampleInits,
        comboConfig: apptCombo, permissions: { IsTINPNC: false },
        userLogin: 'demo.ktv', appointmentDate: '2026-12-12',
      });
      assert.equal(liveAppt.status, 'ok');
      assert.equal(liveAppt.mode, 'live');
      assert.equal(apptCalls.some((c) => c.url === MAINT_ENDPOINTS.optimalAssignGetSubTeamIdMain), true);
      assert.equal(apptCalls.some((c) => c.url === MAINT_ENDPOINTS.getTimeZoneAbillityListGwAsync), true);

      const live4Days = await fetchMaintenanceAppointment4DaysSlots({
        contract: sampleContract, ticket: sampleTicket, subTeam: liveAppt.data.subTeam,
        initAndErrors: sampleInits, comboConfig: apptCombo, permissions: { IsTINPNC: false },
        userLogin: 'demo.ktv', appointmentDate: '2026-12-12',
      });
      assert.equal(live4Days.status, 'ok');
      assert.equal(live4Days.data.length, 1);
      assert.equal(live4Days.data[0].timezone, '10:00 - 12:00');
      const req4Days = apptCalls.find((c) => c.url === MAINT_ENDPOINTS.getTimeZoneAbillity4DaysListGwAsync);
      assert.equal(req4Days.body.apiType, 0);

      const sampleAppt = await fetchMaintenanceAppointmentSlots({
        contract: sampleContract, ticket: sampleTicket, comboConfig: apptCombo,
        userLogin: 'demo.ktv', appointmentDate: '2026-12-12', forceDemo: true,
      });
      assert.equal(sampleAppt.mode, 'demo');

      const callsBeforePreview = apptCalls.length;
      const validApptArgs = {
        contract: 'SGN320100',
        expectedContract: 'SGN320100',
        objId: 3201,
        supId: 7201,
        account: 'demo.ktv',
        ticket: sampleTicket,
        contractObj: sampleContract,
        permissions: { IsTINPNC: false },
        initAndErrors: sampleInits,
        comboConfig: apptCombo,
        appointmentData: liveAppt.data,
        appointmentDate: '2026-12-12',
        timezone: '08:00 - 10:00',
        causeId: '1',
      };
      const okApptPreview = buildMaintenanceAppointmentPreview(validApptArgs);
      assert.equal(okApptPreview.status, 'ok');
      assert.equal(okApptPreview.mode, 'preview');
      assert.equal(okApptPreview.mutationAttempted, false);
      assert.equal(okApptPreview.gateReason, MAINT_APPOINTMENT_LOCK_REASON);
      assert.equal(okApptPreview.payload.TimeZone, '08:00 - 10:00');
      assert.equal(okApptPreview.payload.AppointmentDate, '12-12-2026 00:00:00');
      assert.equal(okApptPreview.payload.Cause, 1);

      const missingCatZeroCause = buildMaintenanceAppointmentPreview({
        ...validApptArgs,
        comboConfig: [],
        causeId: '',
      });
      assert.equal(missingCatZeroCause.reason, 'missing_appointment_reason_catalog');

      const redSlotBlocked = buildMaintenanceAppointmentPreview({
        ...validApptArgs,
        timezone: '13:30 - 15:30',
      });
      assert.equal(redSlotBlocked.status, 'validation_error');
      assert.equal(redSlotBlocked.reason, 'missing_red_slot_blue2');
      assert.equal(redSlotBlocked.mutationAttempted, false);

      const redSlotOk = buildMaintenanceAppointmentPreview({
        ...validApptArgs,
        timezone: '13:30 - 15:30',
        blue2Slot: live4Days.data[0],
      });
      assert.equal(redSlotOk.status, 'ok');
      assert.equal(redSlotOk.payload.IsBlue, 1);
      assert.equal(redSlotOk.payload.TimezoneBlue2, '10:00 - 12:00');
      assert.equal(redSlotOk.payload.AppointmentDateBlue2, '13-12-2026');

      const lockedSlotBlocked = buildMaintenanceAppointmentPreview({
        ...validApptArgs,
        timezone: '21:30 - 23:30',
      });
      assert.equal(lockedSlotBlocked.status, 'error');
      assert.equal(lockedSlotBlocked.reason, 'invalid_appointment_slot');

      const badApptCases = [
        { ...validApptArgs, expectedContract: 'OTHER999' },
        { ...validApptArgs, ticket: { ...sampleTicket, statusBucket: 'complete' } },
        { ...validApptArgs, appointmentDate: '2026-12-13' },
        { ...validApptArgs, appointmentData: { ...liveAppt.data, mode: 'other' } },
        { ...validApptArgs, timezone: '' },
        { ...validApptArgs, permissions: null },
        { ...validApptArgs, comboConfig: [], causeId: '1' },
      ];
      for (const bad of badApptCases) {
        const res = buildMaintenanceAppointmentPreview(bad);
        assert.notEqual(res.status, 'ok');
        assert.equal(res.mutationAttempted, false);
      }
      assert.equal(apptCalls.length, callsBeforePreview, 'Appointment preview must send ZERO network requests');

      // Controlled live updateMaintenanceAppointment: cancelled, mismatch -> unknown, match -> succeeded
      const cancelAppt = await updateMaintenanceAppointment({ ...validApptArgs, beforeDispatch: () => false });
      assert.equal(cancelAppt.status, 'cancelled');
      assert.equal(apptCalls.filter((c) => c.url === MAINT_ENDPOINTS.updateAppointmentGw).length, 0);

      apptReadbackTz = '17:30 - 19:30';
      const mismatchAppt = await updateMaintenanceAppointment(validApptArgs);
      assert.equal(mismatchAppt.status, 'unknown');
      assert.equal(apptCalls.filter((c) => c.url === MAINT_ENDPOINTS.updateAppointmentGw).length, 1);

      apptCalls.length = 0;
      apptReadbackTz = '08:00 - 10:00';
      const okAppt = await updateMaintenanceAppointment(validApptArgs);
      assert.equal(okAppt.status, 'ok');
      assert.equal(okAppt.outcome, 'succeeded');
      assert.equal(okAppt.verification, 'readback_matched');
      assert.equal(apptCalls.filter((c) => c.url === MAINT_ENDPOINTS.updateAppointmentGw).length, 1);
    } finally {
      env.restore();
    }
  }

  // 32. Ưu tiên BT: đọc get-priority-assigns-gw & xem trước cục bộ (chỉ phiếu tồn, khóa gửi thật)
  {
    const demoPrio = await fetchMaintenancePriorityInfo({
      deptId: 10,
      account: 'demo.ktv',
      forceDemo: true,
    });
    assert.equal(demoPrio.status, 'ok');
    assert.equal(demoPrio.mode, 'demo');
    assert.equal(demoPrio.data.item.deptId, 10);

    let prioMode = 'ok';
    const prioCalls = [];
    const env = createGmMockEnv((req, respond) => {
      prioCalls.push(req);
      if (prioMode === 'unauth') {
        respond(401, { Message: 'Unauthorized' });
        return;
      }
      if (req.url === MAINT_ENDPOINTS.getPriorityAssignsGw) {
        if (prioMode === 'bad_schema') {
          respond(200, { Succeeded: true, Data: { notArray: true } });
          return;
        }
        if (prioMode === 'malformed_row') {
          respond(200, {
            Succeeded: true,
            Data: [{ deptId: 10, partner: 22, quotaPriorityUsed: 'bad', QuotaPriorityTotal: 5 }],
          });
          return;
        }
        if (prioMode.startsWith('quota_')) {
          const row = { deptId: 10, partner: 22, quotaPriorityUsed: 1, QuotaPriorityTotal: 5, quotaHandleAssignUsed: 2, quotaHandleAssignUsedTotal: 4 };
          if (prioMode === 'quota_missing') delete row.quotaHandleAssignUsed;
          if (prioMode === 'quota_null') row.QuotaPriorityTotal = null;
          if (prioMode === 'quota_bad') row.quotaPriorityUsed = 'bad';
          respond(200, { Succeeded: true, Data: [row] });
          return;
        }
        if (prioMode === 'dup_dept') {
          respond(200, {
            Succeeded: true,
            Data: [
              { deptId: 10, partner: 22, infDivName: 'TIN-1', quotaPriorityUsed: 1, QuotaPriorityTotal: 5, quotaHandleAssignUsed: 1, quotaHandleAssignUsedTotal: 5 },
              { deptId: 10, partner: 22, infDivName: 'TIN-2', quotaPriorityUsed: 2, QuotaPriorityTotal: 5, quotaHandleAssignUsed: 1, quotaHandleAssignUsedTotal: 5 },
            ],
          });
          return;
        }
        if (prioMode === 'empty_match') {
          respond(200, { Succeeded: true, Data: [] });
          return;
        }
        respond(200, {
          Succeeded: true,
          Message: null,
          Errors: null,
          Data: [
            {
              QuotaPriorityTotal: 5,
              deptId: 10,
              infDivName: 'TIN-HCM',
              partner: 22,
              quotaHandleAssignUsed: 4,
              quotaHandleAssignUsedTotal: 10,
              quotaPriorityUsed: 5,
            },
          ],
        });
        return;
      }
      respond(500, { Message: `Unexpected URL: ${req.url}` });
    });

    try {
      const badDept = await fetchMaintenancePriorityInfo({ deptId: 0, account: 'demo.ktv' });
      assert.equal(badDept.status, 'error');
      assert.equal(badDept.reason, 'invalid_dept_id');
      const noAcct = await fetchMaintenancePriorityInfo({ deptId: 10, account: '' });
      assert.equal(noAcct.status, 'error');
      assert.equal(noAcct.reason, 'missing_user_login');
      assert.equal(prioCalls.length, 0);

      const livePrio = await fetchMaintenancePriorityInfo({ deptId: 10, account: 'demo.ktv' });
      assert.equal(livePrio.status, 'ok');
      assert.equal(livePrio.mode, 'live');
      assert.equal(livePrio.data.item.infDivName, 'TIN-HCM');
      assert.equal(prioCalls.length, 1);
      assert.deepEqual(prioCalls[0].body, { deptId: 10, typeId: 2, loginUser: 'demo.ktv' });

      prioMode = 'unauth';
      assert.equal((await fetchMaintenancePriorityInfo({ deptId: 10, account: 'demo.ktv' })).status, 'iam_expired');
      prioMode = 'bad_schema';
      assert.equal(
        (await fetchMaintenancePriorityInfo({ deptId: 10, account: 'demo.ktv' })).reason,
        'invalid_priority_catalog_schema'
      );
      prioMode = 'malformed_row';
      assert.equal(
        (await fetchMaintenancePriorityInfo({ deptId: 10, account: 'demo.ktv' })).reason,
        'invalid_priority_catalog_schema'
      );
      for (const mode of ['quota_missing', 'quota_null', 'quota_bad']) {
        prioMode = mode;
        assert.equal((await fetchMaintenancePriorityInfo({ deptId: 10, account: 'demo.ktv' })).reason, 'invalid_priority_catalog_schema');
      }
      prioMode = 'dup_dept';
      assert.equal(
        (await fetchMaintenancePriorityInfo({ deptId: 10, account: 'demo.ktv' })).reason,
        'ambiguous_priority_quota'
      );
      prioMode = 'empty_match';
      const emptyPrio = await fetchMaintenancePriorityInfo({ deptId: 10, account: 'demo.ktv' });
      assert.equal(emptyPrio.status, 'ok');
      assert.equal(emptyPrio.data.composerReason, 'missing_priority_quota');

      const callsBeforePrioPreview = prioCalls.length;
      const validPrioArgs = {
        contract: 'SGN320100',
        expectedContract: 'SGN320100',
        objId: 3201,
        supId: 7201,
        deptId: 10,
        finalStatus: 10,
        backlogs: [2, 0, 6, 7, 10, 5],
        account: 'demo.ktv',
        priorityData: livePrio.data,
      };
      const okPrioPreview = buildMaintenancePriorityPreview(validPrioArgs);
      assert.equal(okPrioPreview.status, 'ok');
      assert.equal(okPrioPreview.mode, 'preview');
      assert.equal(okPrioPreview.mutationAttempted, false);
      assert.equal(okPrioPreview.gateReason, MAINT_PRIORITY_LOCK_REASON);
      assert.ok(okPrioPreview.quotaWarning.length > 0);
      assert.deepEqual(okPrioPreview.payload, {
        ObjId: 3201,
        Contract: 'SGN320100',
        SupId: 7201,
        FinalStatus: 10,
        DeptId: 10,
        TypeId: 2,
        TypeUrgent: 2,
        Urgent: 0,
        UrgentNew: 4,
        LoginUser: 'demo.ktv',
        RequestForm: 9,
      });

      const badPrioCases = [
        { ...validPrioArgs, expectedContract: 'OTHER999' },
        { ...validPrioArgs, backlogs: [1] },
        { ...validPrioArgs, backlogs: null },
        { ...validPrioArgs, backlogs: [10, null] },
        { ...validPrioArgs, deptId: 99 },
        { ...validPrioArgs, finalStatus: null },
        { ...validPrioArgs, priorityData: emptyPrio.data },
        { ...validPrioArgs, priorityData: { item: { ...livePrio.data.item, quotaPriorityUsed: null } } },
      ];
      for (const bad of badPrioCases) {
        const res = buildMaintenancePriorityPreview(bad);
        assert.notEqual(res.status, 'ok');
        assert.equal(res.mutationAttempted, false);
      }
      assert.equal(prioCalls.length, callsBeforePrioPreview, 'Priority preview must send ZERO network requests');
    } finally {
      env.restore();
    }
  }

  // 33. BT mở phiếu khi decrypt trả ObjId = 0 (PT-Portal) & Micro trả lỗi chung ISC-OSU04 -> fallback Core (chỉ đọc)
  {
    const writeUrls = new Set([
      MAINT_ENDPOINTS.updateTicketInfo,
      MAINT_ENDPOINTS.updateEquipment,
      MAINT_ENDPOINTS.saveErrors,
      MAINT_ENDPOINTS.updateDiscussion,
      MAINT_ENDPOINTS.returnFinalStatus,
      MAINT_ENDPOINTS.replyDiscussion,
      MAINT_ENDPOINTS.updateAssignManualGwV2,
      MAINT_ENDPOINTS.updateAppointmentGw,
      MAINT_ENDPOINTS.updatePriorityAssignmentGw,
    ]);
    let decryptHandler = () => ({
      Succeeded: true,
      Data: JSON.stringify({
        Contract: 'SGN889900',
        ObjId: 0,
        SupId: 0,
        RedirectFrom: 'PT-Portal',
        AccountLogin: 'demo.ktv',
        ModeLogin: 'IAM',
        Token: '',
      }),
    });
    let microHandler = (_req, respond) =>
      respond(200, {
        Succeeded: false,
        Message: 'Có lỗi phát sinh, vui lòng liên hệ ISC-OSU04 để được hỗ trợ',
        Data: null,
      });
    let coreHandler = (_req, respond) =>
      respond(200, {
        success: true,
        data: { contractInfo: { contractId: 889900, contractNo: 'SGN889900', status: 1, locationId: 79 } },
      });
    let listObjId = 889900;

    const env = createGmMockEnv((req, respond) => {
      if (writeUrls.has(req.url)) return respond(500, { Message: `Unexpected write: ${req.url}` });
      if (req.url === MAINT_ENDPOINTS.partnerGetContract) {
        return respond(200, {
          Succeeded: true,
          Data: [{ type: 'bt', url: 'https://fox-erp.fpt.net/app/tkbt/bt/ticket?q=Q_PT_PORTAL', isBackLog: true }],
        });
      }
      if (req.url === MAINT_ENDPOINTS.decryptRequest) return respond(200, decryptHandler(req));
      if (req.url === MAINT_ENDPOINTS.getContractFromMicro) return microHandler(req, respond);
      if (req.url === MAINT_ENDPOINTS.getContractInfo) return coreHandler(req, respond);
      if (req.url === MAINT_ENDPOINTS.getListContractInfo) {
        return respond(200, {
          Succeeded: true,
          Data: {
            splist: [{ id: 6601, objid: listObjId, finalstatus: 10, flag: 1, createdate: '2026-12-12T08:00:00' }],
            splistdetail: [{ supportlistid: 6601, objid: listObjId }],
          },
        });
      }
      if (req.url === MAINT_ENDPOINTS.userInfo) return respond(200, { Info: { UserName: 'demo.ktv' } });
      if (req.url === MAINT_ENDPOINTS.loadComboConfig) return respond(200, { Data: [] });
      if (req.url === MAINT_ENDPOINTS.getTicketStatus) return respond(200, { Data: { Backlogs: [10] } });
      if (req.url === MAINT_ENDPOINTS.catalogGetInfoInit) return respond(200, { Data: {} });
      if (req.url === MAINT_ENDPOINTS.getContractProduct) return respond(200, { data: { contractProducts: [] } });
      if (req.url === MAINT_ENDPOINTS.getTicketEquipments) return respond(200, { Data: { lstUse: [], lstReturn: [] } });
      if (req.url === MAINT_ENDPOINTS.getInitAndErrorByTicket) return respond(200, { Data: [] });
      if (req.url === MAINT_ENDPOINTS.getDiscussionByCode) return respond(200, { Data: [] });
      if (req.url === MAINT_ENDPOINTS.getReimbursementStatusNextGen) return respond(200, { data: 0 });
      if (req.url === MAINT_ENDPOINTS.getListRecordTicket) return respond(200, { Data: [] });
      return respond(404, {});
    });
    try {
      // Nhánh nhập hợp đồng: ObjId = 0 & '0' với Contract khớp + Micro ISC-OSU04 -> thành công qua Core
      for (const zeroVal of [0, '0']) {
        env.calls.length = 0;
        decryptHandler = () => ({
          Succeeded: true,
          Data: JSON.stringify({ Contract: 'SGN889900', ObjId: zeroVal, SupId: 0 }),
        });
        const res = await fetchMaintenanceTicket('SGN889900');
        assert.equal(res.status, 'ok', `Expected ok for ObjId=${String(zeroVal)}, got ${res.status}: ${res.message}`);
        assert.equal(res.contract.objId, 889900);
        assert.equal(res.contract.authoritativeObjId, 889900);
        assert.equal(res.ticket.supId, 6601);
        assert.equal(env.calls.some((c) => writeUrls.has(c.url)), false);
      }

      // Giữ cachedObjId dương khi decrypt trả ObjId = 0 -> đối chiếu khớp Core & lệch Core
      const withMatchingCache = await fetchMaintenanceTicket('SGN889900', { cachedObjId: 889900 });
      assert.equal(withMatchingCache.status, 'ok');
      const withMismatchCache = await fetchMaintenanceTicket('SGN889900', { cachedObjId: 999999 });
      assert.equal(withMismatchCache.status, 'contract_mismatch');
      assert.equal(withMismatchCache.reason, 'objid_mismatch');
      const withBadCache = await fetchMaintenanceTicket('SGN889900', { cachedObjId: -1 });
      assert.equal(withBadCache.status, 'error');
      assert.equal(withBadCache.reason, 'invalid_objid');

      // Nhánh mở trực tiếp từ ?q= (hash): ObjId = 0 & Contract hợp lệ -> thành công qua Core
      const hashLoc = {
        hostname: 'fox-erp.fpt.net',
        pathname: '/app/tkbt/bt/ticket',
        search: '?q=Q_PT_PORTAL',
      };
      const hashRes = await fetchMaintenanceTicket('', { pageLocation: hashLoc });
      assert.equal(hashRes.status, 'ok');
      assert.equal(hashRes.contract.contract, 'SGN889900');
      assert.equal(hashRes.contract.objId, 889900);

      // Các ObjId âm, null, malformed, -0 phải bị chặn trên cả 2 nhánh; lệch Contract/ObjId bị chặn
      for (const badObjId of [-1, '-1', '-0', null, 'bad', false, {}]) {
        decryptHandler = () => ({
          Succeeded: true,
          Data: JSON.stringify({ Contract: 'SGN889900', ObjId: badObjId }),
        });
        assert.equal((await fetchMaintenanceTicket('SGN889900')).status, 'error');
        assert.equal((await fetchMaintenanceTicket('', { pageLocation: hashLoc })).status, 'error');
      }

      // Nhánh hash thiếu Contract hoặc ObjId undefined phải bị chặn
      for (const badHashPayload of [{ ObjId: 0 }, { Contract: '', ObjId: 0 }, { Contract: 'SGN889900' }]) {
        decryptHandler = () => ({ Succeeded: true, Data: JSON.stringify(badHashPayload) });
        assert.equal((await fetchMaintenanceTicket('', { pageLocation: hashLoc })).status, 'error');
      }

      // Nhánh nhập hợp đồng: ObjId=0 thiếu Contract hoặc lệch Contract, hoặc ObjId dương lệch cachedObjId phải chặn
      for (const badContractPayload of [{ ObjId: 0 }, { Contract: '', ObjId: 0 }, { Contract: 'OTHER999', ObjId: 0 }]) {
        decryptHandler = () => ({ Succeeded: true, Data: JSON.stringify(badContractPayload) });
        assert.equal((await fetchMaintenanceTicket('SGN889900')).status, 'contract_mismatch');
      }
      decryptHandler = () => ({ Succeeded: true, Data: JSON.stringify({ Contract: 'SGN889900', ObjId: 889900 }) });
      assert.equal((await fetchMaintenanceTicket('SGN889900', { cachedObjId: 111 })).reason, 'objid_mismatch');

      // Core sai/thiếu & List sai ObjId phải fail closed
      decryptHandler = () => ({ Succeeded: true, Data: JSON.stringify({ Contract: 'SGN889900', ObjId: 0 }) });
      coreHandler = (_req, respond) => respond(200, { success: true, data: { contractInfo: null } });
      assert.equal((await fetchMaintenanceTicket('SGN889900')).status, 'contract_mismatch');

      coreHandler = (_req, respond) =>
        respond(200, { success: true, data: { contractInfo: { contractId: 889900, contractNo: 'OTHER999' } } });
      assert.equal((await fetchMaintenanceTicket('SGN889900')).status, 'contract_mismatch');

      coreHandler = (_req, respond) =>
        respond(200, { success: true, data: { contractInfo: { contractId: 0, contractNo: 'SGN889900' } } });
      assert.equal((await fetchMaintenanceTicket('SGN889900')).reason, 'missing_objid');

      decryptHandler = () => ({ Succeeded: true, Data: JSON.stringify({ Contract: 'SGN889900', ObjId: 889900 }) });
      coreHandler = (_req, respond) =>
        respond(200, { success: true, data: { contractInfo: { contractId: 999999, contractNo: 'SGN889900' } } });
      assert.equal((await fetchMaintenanceTicket('SGN889900')).reason, 'objid_mismatch');

      decryptHandler = () => ({ Succeeded: true, Data: JSON.stringify({ Contract: 'SGN889900', ObjId: 0 }) });
      coreHandler = (_req, respond) =>
        respond(200, { success: true, data: { contractInfo: { contractId: 889900, contractNo: 'SGN889900', status: 1, locationId: 79 } } });
      listObjId = 999999;
      assert.equal((await fetchMaintenanceTicket('SGN889900')).status, 'contract_mismatch');
      listObjId = 889900;

      // Micro auth/offline/quyền/GraphQL/Data!=null/message khác/malformed KHÔNG được fallback Core
      const nonFallbackMicros = [
        (_req, respond) => respond(401, { Message: 'Unauthorized' }),
        (_req, respond) => respond(500, { Message: 'Server Error' }),
        (_req, respond) => respond(200, { Succeeded: false, Message: 'Permission denied', Data: null }),
        (_req, respond) => respond(200, { Succeeded: false, Message: 'Không có quyền truy cập', Data: null }),
        (_req, respond) =>
          respond(200, {
            errors: [{ message: 'GraphQL error' }],
            Succeeded: false,
            Message: 'Có lỗi phát sinh, vui lòng liên hệ ISC-OSU04 để được hỗ trợ',
            Data: null,
          }),
        (_req, respond) =>
          respond(200, {
            Succeeded: false,
            Message: 'Có lỗi phát sinh, vui lòng liên hệ ISC-OSU04 để được hỗ trợ',
            Data: { unexpected: true },
          }),
        (_req, respond) => respond(200, { Succeeded: false, Message: 'Lỗi nghiệp vụ khác', Data: null }),
        (_req, respond) => respond(200, null),
        (_req, respond) => respond(200, 'not-json'),
        () => {
          throw new Error('offline');
        },
      ];
      for (const fn of nonFallbackMicros) {
        env.calls.length = 0;
        microHandler = fn;
        const r = await fetchMaintenanceTicket('SGN889900');
        assert.notEqual(r.status, 'ok');
        assert.equal(env.calls.some((c) => c.url === MAINT_ENDPOINTS.getContractInfo), false);
      }

      // Tiền kiểm write (addMaintenanceDiscussion -> maintReadAuthoritativeTarget) phải giữ fail-closed khi Micro trả ISC-OSU04
      env.calls.length = 0;
      microHandler = (_req, respond) =>
        respond(200, {
          Succeeded: false,
          Message: 'Có lỗi phát sinh, vui lòng liên hệ ISC-OSU04 để được hỗ trợ',
          Data: null,
        });
      const writeBlocked = await addMaintenanceDiscussion({
        objId: 889900,
        supId: 6601,
        contract: 'SGN889900',
        expectedContract: 'SGN889900',
        logonUser: 'demo.ktv',
        note: 'Kiểm tra preflight fail-closed',
        code: MAINT_DISCUSSION_CODES.TICKET_NOTE,
      });
      assert.notEqual(writeBlocked.status, 'ok');
      assert.equal(writeBlocked.mutationAttempted, false);
      assert.equal(env.calls.some((c) => c.url === MAINT_ENDPOINTS.getContractInfo), false);
      assert.equal(env.calls.some((c) => c.url === MAINT_ENDPOINTS.updateDiscussion), false);
    } finally {
      env.restore();
    }
  }

  // 34. Controlled live write verification for BT Urgent Reply, Demarcation Reassign & Priority
  {
    let urgentStatusAfter = 2;
    let urgentNoteAfter = 'Đã hẹn khách lúc 15h';
    let empAfter = 'EMP900';
    let prioGroupStatus = 2;
    let prioUrgentNewAfter = 0;
    const calls34 = [];
    const env34 = createGmMockEnv((req, respond) => {
      calls34.push(req);
      if (req.url === MAINT_ENDPOINTS.getContractFromMicro) {
        return respond(200, { Data: { maintenancecontract: [{ objid: 6601, contract: 'SGN660100' }] } });
      }
      if (req.url === MAINT_ENDPOINTS.getListContractInfo) {
        return respond(200, {
          Data: {
            splist: [{ id: 8801, objid: 6601, finalstatus: 10, flag: 1, urgentnew: prioUrgentNewAfter, assignmentcodeemp: empAfter }],
            splistdetail: [{ supportlistid: 8801, reprename: 'A' }],
          },
        });
      }
      if (req.url === MAINT_ENDPOINTS.replyDiscussion) {
        return respond(200, { Succeeded: true, Data: 1 });
      }
      if (req.url === MAINT_ENDPOINTS.getCustomerUrgentDetail) {
        return respond(200, {
          Data: [{
            Id: 502,
            UrgentNumber: 2,
            Status: urgentStatusAfter,
            UrgentType: 2,
            Department: 'CSKH',
            CreateAt: '2026-12-11T09:00:00',
            CreateBy: 'cskh.demo',
            Note: 'Gấp',
            ReplyInfos: [{ UrgentNumber: 1, Note: urgentNoteAfter }],
          }],
        });
      }
      if (req.url === MAINT_ENDPOINTS.updateAssignManualGwV2) {
        return respond(200, { Succeeded: true, Data: { Result: 1, ResultDes: 'OK' } });
      }
      if (req.url === MAINT_ENDPOINTS.getHistoryReleaseOnline) {
        return respond(200, { Data: [] });
      }
      if (req.url === MAINT_ENDPOINTS.getInfoBySupId) {
        return respond(200, { Data: { GroupIdStatus: prioGroupStatus } });
      }
      if (req.url === MAINT_ENDPOINTS.updatePriorityAssignmentGw) {
        return respond(200, { Succeeded: true, Data: { Result: 1, ResultDesc: 'OK' } });
      }
      return respond(404, {});
    });
    try {
      const urgentArgs = {
        contract: 'SGN660100',
        expectedContract: 'SGN660100',
        objId: 6601,
        supId: 8801,
        ticketCode: 'SR-6601',
        account: 'ktv.test',
        latest: { id: 502, urgentNumber: 2, status: 1, replyValid: true },
        urgentItems: [{ id: 502, urgentNumber: 2, status: 1, replyValid: true }],
        status: 2,
        notes: 'Đã hẹn khách lúc 15h',
        comboConfig: [{ ParentName: 'TicketUrgentProgressStatus', Datas: [{ Value: 1, Tittle: 'Đang xử lý' }, { Value: 2, Tittle: 'Đã xử lý' }] }],
        backlogs: [10],
        finalStatus: 10,
      };
      assert.equal((await replyMaintenanceUrgentDiscussion({ ...urgentArgs, beforeDispatch: () => false })).status, 'cancelled');
      urgentStatusAfter = 1;
      assert.equal((await replyMaintenanceUrgentDiscussion(urgentArgs)).status, 'unknown');
      urgentStatusAfter = 2;
      const urgentOk = await replyMaintenanceUrgentDiscussion(urgentArgs);
      assert.equal(urgentOk.status, 'ok');
      assert.equal(urgentOk.verification, 'readback_matched');

      const demarcArgs = {
        contract: 'SGN660100',
        expectedContract: 'SGN660100',
        objId: 6601,
        supId: 8801,
        supporter: 'TIN',
        account: 'ktv.test',
        partnerId: '22',
        blockId: '55',
        employeeCode: 'EMP900',
        causeId: 1,
        catalogData: {
          canLoad: true,
          partners: [{ partnerId: '22', title: 'TIN', ownerType: 1 }],
          blocks: [{ partnerId: '22', id: '55', title: 'Block 55' }],
          employees: [{ partnerId: '22', blockId: '55', codeEmployee: 'EMP900', insideAccount: 'ktv.emp' }],
        },
        comboConfig: [{ ParentName: 'MaintenanceReasonAssignManual', Datas: [{ Value: 1, Tittle: 'Điều phối' }] }],
      };
      assert.equal((await reassignMaintenanceTicket({ ...demarcArgs, beforeDispatch: () => false })).status, 'cancelled');
      empAfter = 'EMP000';
      assert.equal((await reassignMaintenanceTicket(demarcArgs)).status, 'unknown');
      empAfter = 'EMP900';
      const demarcOk = await reassignMaintenanceTicket(demarcArgs);
      assert.equal(demarcOk.status, 'ok');
      assert.equal(demarcOk.verification, 'readback_matched');

      const prioArgs = {
        contract: 'SGN660100',
        expectedContract: 'SGN660100',
        objId: 6601,
        supId: 8801,
        deptId: 10,
        finalStatus: 10,
        backlogs: [10],
        account: 'ktv.test',
        priorityData: {
          item: { deptId: 10, infDivName: 'TIN', quotaPriorityUsed: 1, quotaPriorityTotal: 5, quotaHandleAssignUsed: 0, quotaHandleAssignUsedTotal: 10 },
        },
      };
      calls34.length = 0;
      prioGroupStatus = 2;
      const prioNotBacklog = await updateMaintenancePriority(prioArgs);
      assert.equal(prioNotBacklog.reason, 'not_backlog_ticket');
      assert.equal(calls34.filter((c) => c.url === MAINT_ENDPOINTS.updatePriorityAssignmentGw).length, 0);

      prioGroupStatus = 1;
      prioUrgentNewAfter = 0;
      assert.equal((await updateMaintenancePriority(prioArgs)).status, 'unknown');
      prioUrgentNewAfter = 4;
      const prioOk = await updateMaintenancePriority(prioArgs);
      assert.equal(prioOk.status, 'ok');
      assert.equal(prioOk.verification, 'readback_matched');
    } finally {
      env34.restore();
    }
  }

  console.log('   OK: strict primitives, envelope, beforeDispatch & target-safety regressions passed.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await runTicketSafetyTests();
}
