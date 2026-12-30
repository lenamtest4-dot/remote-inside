/**
 * Adapter thao tac Phieu trien khai FOX-ERP (fox-erp.fpt.net & partner.fpt.net).
 * Chay truc tiep qua VPN & phien IAM hien tai, khong luu mat khau hay x-resource-grant xuong bo nho.
 */

import { normalizeContractId } from '../config/portals.js';
import {
  ticketSafetyBuildBlockedResult,
  ticketSafetyBuildUnknownResult,
  ticketSafetyClassifySelectedId,
  ticketSafetyEvaluateReadEnvelope,
  ticketSafetyEvaluateWriteAck,
  ticketSafetyHandleHttpWriteFailure,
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

export const DEPLOYMENT_ENDPOINTS = {
  partnerMonitor: 'http://partner.fpt.net/pt-portal/monitor',
  partnerGetContract: 'http://partner.fpt.net/pt-portal/api/portals/configs/getContract',
  foxBase: 'https://fox-erp.fpt.net/app/tkbt/tk',
  foxTicketPage: 'https://fox-erp.fpt.net/app/tkbt/tk/ticket',
  getTicketInfo: 'https://fox-erp.fpt.net/app/tkbt/tk/api/ticket/get-ticket-info',
  getConfigByParent: 'https://fox-erp.fpt.net/app/tkbt/tk/api/config/get-config-by-parent',
  getEquipmentOnDep: 'https://fox-erp.fpt.net/app/tkbt/tk/api/equipment/get-equipment-on-dep',
  clearEquipment: 'https://fox-erp.fpt.net/app/tkbt/tk/api/equipment/clear-equipment',
  getContractPhone: 'https://fox-erp.fpt.net/app/tkbt/tk/api/contract/get-contract-phone',
  revealPhone: 'https://fox-erp.fpt.net/app/tkbt/tk/api/contract/reveal-phone',
  getEContractRecord: 'https://fox-erp.fpt.net/app/tkbt/tk/api/record/get-e-contract-record',
  getDeploymentRecords: 'https://fox-erp.fpt.net/app/tkbt/tk/api/record/get-deployment-records',
  getCustomerDuplicates: 'https://fox-erp.fpt.net/app/tkbt/tk/api/contract/get-customer-duplicates',
  signEContract: 'https://fox-erp.fpt.net/app/tkbt/tk/api/record/sign-econtract',
  getModemMetrics: 'https://fox-erp.fpt.net/app/tkbt/tk/api/product-service/internet/get-modem-metrics',
  syncOnline: 'https://fox-erp.fpt.net/app/tkbt/tk/api/contract/sync-online',
  updateDeploymentInfo: 'https://fox-erp.fpt.net/app/tkbt/tk/api/ticket/update-deployment-info',
  statusCompleted: 'https://fox-erp.fpt.net/app/tkbt/tk/api/status/completed',
  getPaymentInfo: 'https://fox-erp.fpt.net/app/tkbt/tk/api/payment/get-payment-info',
  updateCameraPhone: 'https://fox-erp.fpt.net/app/tkbt/tk/api/contract/update-number-phone-camera',
  getUserInfo: 'https://fox-erp.fpt.net/app/tkbt/tk/api/user/info',
  getPartnerData: 'https://fox-erp.fpt.net/app/tkbt/tk/api/assignment/get-partner-data',
  reAssignEmployee: 'https://fox-erp.fpt.net/app/tkbt/tk/api/assignment/re-assign-employee',
  getAssignmentEmp: 'https://fox-erp.fpt.net/app/tkbt/tk/api/assignment/get-assignment-emp',
  getAttributeInfo: 'https://fox-erp.fpt.net/app/tkbt/tk/api/ticket/get-attribute-info',
  getHistoryAppointment: 'https://fox-erp.fpt.net/app/tkbt/tk/api/assignment/get-history-appointment',
  getHistoryInOut: 'https://fox-erp.fpt.net/app/tkbt/tk/api/assignment/get-history-in-out',
  getEquipmentHistory: 'https://fox-erp.fpt.net/app/tkbt/tk/api/equipment/get-equipment-history',
  getEquipmentDebtMac: 'https://fox-erp.fpt.net/app/tkbt/tk/api/equipment/get-equipment-debt-mac',
  getDebtEquipmentInfo: 'https://fox-erp.fpt.net/app/tkbt/tk/api/equipment/get-debt-equipment-info',
  getHistoryActivity: 'https://fox-erp.fpt.net/app/tkbt/tk/api/ticket/get-history-activity',
  getTicketDiscussion: 'https://fox-erp.fpt.net/app/tkbt/tk/api/discussion/get-ticket-discussion',
  getHistoryReturnResult: 'https://fox-erp.fpt.net/app/tkbt/tk/api/cancel/get-history-return-result',
  getEquipmentReimbursement: 'https://fox-erp.fpt.net/app/tkbt/tk/api/equipment/get-equipment-reimbursement',
  getOperatingInfo: 'https://fox-erp.fpt.net/app/tkbt/tk/api/assignment/get-operating-info',
};

export const DEPLOYMENT_TICKET_STATUS = {
  NOT_CREATED: 100,
  UNASSIGNED: 99,
  ASSIGNED: 98,
  RECEIVED: 97,
  IN_TRANSIT: 96,
  WAITING_DEPLOYMENT: 6,
  PROCESSING: 0,
  ONLINE: 2,
  CANCELLED_WRONG_INFO: 3,
  CUSTOMER_CANCELLED_CONTRACT: 4,
  FOLLOWING: 5,
  COMPLETED: 1,
  PENDING_VERIFICATION: -1,
  CANCELLED: -2,
  DELETED: -3,
};

export const DEPLOYMENT_TICKET_STATUS_LABELS = Object.freeze({
  100: 'Chưa tạo phiếu',
  99: 'Chưa phân công',
  98: 'Đã phân công',
  97: 'Đã nhận ca',
  96: 'Đang di chuyển',
  6: 'Khách hàng chờ triển khai',
  0: 'Đang xử lý',
  1: 'Đã xử lý hoàn tất',
  2: 'Đã Online',
  3: 'Hủy vì sai thông tin',
  4: 'Khách hàng đã hủy hđ',
  5: 'Đã xử lý đang theo dõi',
  [-1]: 'Chờ xác minh',
  [-2]: 'Hủy thi công',
  [-3]: 'Đã xóa',
});

export const DEPLOYMENT_ORDER_STATUS = {
  NORMAL: 0,
  CANCELLED: -1,
  PENDING_CANCEL: 2,
};

export const DEPLOYMENT_REQUEST_FROM = {
  DEFAULT: 1,
  INSIDE: 100,
};

export const DEPLOYMENT_HISTORY_TYPE_ID = 1;

export const DEPLOYMENT_EQUIPMENT_TYPE = {
  DEPLOY: 1,
  REVOKE: 2,
  EXTRA: 3,
};

export const DEPLOYMENT_CAMERA_PHONE_TYPE = 96;

export const DEPLOYMENT_CATALOG_KEYS = {
  SUPPORT_STATUS: 'Deloyment_SupportINFStatus',
  OBJECT_STATUS: 'Deloyment_ObjectStatus',
  REASON_DELAY: 'ReasonCheckInLate',
  REASON_HIFPT: 'ReasonNonSetHiFPT',
  NOT_COMPLETE_WIFI: 'NoneCompleteWifi',
  REASON_UNUSE_CAP_LAN: 'ReasonUnuseCapLan',
  REASON_CHANGE_EMPLOYEE: 'ReasonChangeEmployee',
  CABLE_TYPE: 'SupportINF_CableType',
  STATUS_SURVEY: 'StatusSurvey',
  STATUS_RECOVERY: 'StatusRecovery',
  NOT_OK_CAUSE: 'NotOkCause',
  REASON_OUT_RELEASE: 'ReasonOutRelease',
  REASON_TRANSFER_APPOINTMENT: 'ReasonTranferAppointment',
  STATUS_REASON_RESULT: 'StatusReasonResult',
  EQUIPMENT_FUNCTION: 'EQuipmentFunction',
  EQUIPMENT_STATUS: 'EQuipmentStatus',
  EQUIPMENT_STATUS_2: 'EQuipmentStatus2',
  TYPE_CONNECTION: 'TypeConnection',
  SERVICE_TYPE: 'ServiceType',
  TRANSACTION_TYPE: 'TransactionType',
};

const DEMO_DATA_FILTER = [
  {
    ParentName: DEPLOYMENT_CATALOG_KEYS.SUPPORT_STATUS,
    Datas: [
      { Code: 0, Tittle: 'Đang xử lý', Position: 1 },
      { Code: 1, Tittle: 'Hoàn tất', Position: 2 },
    ],
  },
  {
    ParentName: DEPLOYMENT_CATALOG_KEYS.REASON_DELAY,
    Datas: [
      { Code: 0, Tittle: 'Không xác định', Position: 1 },
      { Code: 1, Tittle: 'Khách hàng hẹn lại giờ', Position: 2 },
      { Code: 2, Tittle: 'Kẹt hạ tầng tập điểm', Position: 3 },
    ],
  },
  {
    ParentName: DEPLOYMENT_CATALOG_KEYS.REASON_HIFPT,
    Datas: [
      { Code: 0, Tittle: 'Không chọn', Position: 1 },
      { Code: 1, Tittle: 'Không gặp chủ hợp đồng', Position: 2 },
      { Code: 2, Tittle: 'Không dùng smartphone', Position: 3 },
      { Code: 3, Tittle: 'Lý do khác', Position: 4 },
    ],
  },
  {
    ParentName: DEPLOYMENT_CATALOG_KEYS.NOT_COMPLETE_WIFI,
    Datas: [
      { Code: 0, Tittle: 'Không chọn', Position: 1 },
      { Code: 1, Tittle: 'Vật tư/thiết bị đang chờ đồng bộ', Position: 2 },
      { Code: 2, Tittle: 'Khách hàng yêu cầu tự cấu hình', Position: 3 },
    ],
  },
  {
    ParentName: DEPLOYMENT_CATALOG_KEYS.REASON_UNUSE_CAP_LAN,
    Datas: [
      { Code: 0, Tittle: 'Không chọn', Position: 1 },
      { Code: 1, Tittle: 'KH không đồng ý đi dây LAN do mất thẩm mỹ nhà', Position: 2 },
      { Code: 2, Tittle: 'KH muốn sử dụng wifi để di chuyển các vị trí khác nhau', Position: 3 },
    ],
  },
  {
    ParentName: DEPLOYMENT_CATALOG_KEYS.REASON_CHANGE_EMPLOYEE,
    Datas: [
      { Code: 1, Tittle: 'Điều phối tối ưu theo tuyến địa bàn', Position: 1 },
      { Code: 2, Tittle: 'KTV cũ bận ca vụ / quá tải lịch hẹn', Position: 2 },
      { Code: 3, Tittle: 'Chuyển KTV chuyên trách khu vực', Position: 3 },
    ],
  },
];

function decodeSafeQueryParam(rawVal) {
  if (!rawVal) return '';
  try {
    return decodeURIComponent(String(rawVal));
  } catch {
    return String(rawVal);
  }
}

/**
 * Lay tham so q tu URL ticket ma van giu nguyen ky tu + hoac base64url.
 */
function extractQueryQFromUrl(rawUrl) {
  const m = String(rawUrl || '').match(/[?&]q=([^&#]+)/i);
  return m && m[1] ? decodeSafeQueryParam(m[1]).trim() : '';
}

export function extractDeploymentTicketLink(partnerData) {
  const list = Array.isArray(partnerData) ? partnerData : [];
  if (list.length === 0) {
    return {
      found: false,
      reason: 'not_found',
      message: 'Không tìm thấy phiếu đang mở trên Partner cho hợp đồng này.',
    };
  }

  for (const item of list) {
    if (!item || typeof item.url !== 'string') continue;
    const rawUrl = item.url.trim();
    if (/\/app\/tkbt\/tk\/ticket/i.test(rawUrl)) {
      const hash = extractQueryQFromUrl(rawUrl);
      if (hash) {
        const normalizedUrl = /^https?:\/\//i.test(rawUrl)
          ? rawUrl
          : rawUrl.startsWith('/')
          ? `https://fox-erp.fpt.net${rawUrl}`
          : `${DEPLOYMENT_ENDPOINTS.foxTicketPage}?q=${encodeURIComponent(hash)}`;
        return {
          found: true,
          url: normalizedUrl,
          hash,
          isBackLog: Boolean(item.isBackLog),
          type: String(item.type || ''),
        };
      }
    }
  }

  const hasMaintenanceOnly = list.some(
    (item) => item && typeof item.url === 'string' && /\/app\/tkbt\/bt\/ticket/i.test(item.url)
  );
  if (hasMaintenanceOnly) {
    return {
      found: false,
      reason: 'maintenance_only',
      message: 'Hợp đồng này chỉ thấy phiếu Bảo trì (/bt/ticket), chưa có phiếu Triển khai (/tk/ticket).',
    };
  }

  return {
    found: false,
    reason: 'not_found',
    message: 'Partner chưa trả về đường dẫn phiếu triển khai (/app/tkbt/tk/ticket) hợp lệ.',
  };
}

export function extractHashFromLocation(loc) {
  if (!loc) return '';
  try {
    const hostname = String(loc.hostname || '').toLowerCase();
    const pathname = String(loc.pathname || '').toLowerCase();
    if (hostname !== 'fox-erp.fpt.net' || !pathname.startsWith('/app/tkbt/tk/ticket')) {
      return '';
    }
    const rawSearch = String(loc.search || loc.href || '');
    return extractQueryQFromUrl(rawSearch);
  } catch {
    return '';
  }
}

export function parseDataFilterOptions(dataFilter, parentName) {
  if (!Array.isArray(dataFilter) || !parentName) {
    return [];
  }
  const group = dataFilter.find((g) => g && g.ParentName === parentName);
  const datas = group && Array.isArray(group.Datas) ? group.Datas : [];
  return datas
    .filter((item) => item && item.Code !== null && item.Code !== undefined && item.Tittle != null)
    .map((item) => ({
      id: String(item.Code),
      text: String(item.Tittle),
      position: Number(item.Position ?? 0),
    }))
    .sort((a, b) => a.position - b.position);
}

export function findDataFilterText(dataFilter, parentName, code) {
  const opts = parseDataFilterOptions(dataFilter, parentName);
  const numCode = Number(code);
  const hit = opts.find((o) =>
    Number.isFinite(numCode) && o.id !== '' ? Number(o.id) === numCode : o.id === String(code ?? '')
  );
  return hit ? hit.text : '';
}

function mapAssignedEmployee(emp) {
  if (!emp || typeof emp !== 'object') return null;
  return {
    account: String(emp.EmpAccount || emp.InsideAccount || emp.Account || '').trim(),
    name: String(emp.EmpName || emp.Name || '').trim(),
    phone: String(emp.EmpPhone || emp.Phone || '').trim(),
    code: String(emp.Empcode || emp.EmpCode || emp.EmployeeCode || '').trim(),
    status: Number(emp.EmpStatus ?? 0),
  };
}

function formatDeploymentAppointment(ticketObj) {
  if (!ticketObj || typeof ticketObj !== 'object') return '';
  const direct = String(ticketObj.AppointmentDate || ticketObj.TimeAppointment || '').trim();
  if (direct) return direct;

  const info =
    ticketObj.AppointmentInfo && typeof ticketObj.AppointmentInfo === 'object'
      ? ticketObj.AppointmentInfo
      : null;
  if (!info) return '';

  const pairs = [
    [info.TimeZoneRed, info.AppointmentDateRed],
    [info.TimeZoneBlue, info.AppointmentDateBlue],
    [info.TimeZone, info.AppointmentDate],
  ];
  let chosen = '';
  for (const [tz, dt] of pairs) {
    const parts = [String(tz || '').trim(), String(dt || '').trim()].filter(Boolean);
    if (parts.length > 0) {
      chosen = parts.join(' • ');
      break;
    }
  }
  if (!chosen) return '';
  const count = Number(info.Appointment ?? 0);
  return count > 0 ? `${chosen} (${count} lần)` : chosen;
}

export function normalizeTicketSummary(contractData, selectedSupId = 0) {
  const src = contractData && typeof contractData === 'object' && !Array.isArray(contractData) ? contractData : {};
  const contract = String(src.Contract || '').trim();
  const dataFilter = Array.isArray(src.DataFilter) ? src.DataFilter : [];
  const rawTickets = Array.isArray(src.SupportInfInfo)
    ? src.SupportInfInfo.filter((t) => t && typeof t === 'object' && !Array.isArray(t))
    : [];

  const tickets = rawTickets.map((t) => {
    const parsedSupId = ticketSafetyParseStrictInt(t && t.SupId);
    const supId = parsedSupId !== null && parsedSupId > 0 ? parsedSupId : 0;
    const assignList = Array.isArray(t.AssignEmpInfo) ? t.AssignEmpInfo : [];
    const mainRaw = assignList.find((e) => Number(e && e.EmpStatus) === 1) || null;
    const supportRaws = assignList.filter((e) => Number(e && e.EmpStatus) === 2);
    const construc = t && t.ConstrucInfo && typeof t.ConstrucInfo === 'object' ? t.ConstrucInfo : {};
    const status = Number(t.Status ?? 0);
    const statusDesc =
      String(t.StatusDesc || '').trim() ||
      findDataFilterText(dataFilter, DEPLOYMENT_CATALOG_KEYS.SUPPORT_STATUS, status) ||
      DEPLOYMENT_TICKET_STATUS_LABELS[status] ||
      (status === 1 ? 'Hoàn tất' : 'Đang xử lý');

    return {
      supId,
      depCode: String(t.DepCode || (contract && supId ? `TK.${contract}.${supId}` : '')).trim(),
      status,
      statusDesc,
      flag: Number(t.Flag ?? 0),
      location: String(t.Location || '').trim(),
      groupPoints: String(t.GroupPoints || '').trim(),
      odcCableType: String(t.ODCCableType || '').trim(),
      blockDepName: String(t.BlockDepName || t.BlockName || '').trim(),
      plotsName: String(t.PlotsName || '').trim(),
      deptId: Number(t.DeptId ?? 0),
      partnerId: Number(t.PartnerId ?? 0),
      blockId: Number(t.BlockId ?? t.BlockDepId ?? 0),
      addressLocationId: Number((t.AddressInfo && t.AddressInfo.LocationId) ?? t.LocationId ?? 0),
      isGsafe:
        Array.isArray(t.OrdersInfo) &&
        t.OrdersInfo.some(
          (o) =>
            Array.isArray(o && o.ServiceInfos) &&
            o.ServiceInfos.some((sv) => /gsafe/i.test(String((sv && (sv.ServiceName || sv.Name)) || '')))
        ),
      finishDate: String(t.FinishDate || '').trim(),
      descriptionCs: String(t.DescriptionCs || '').trim(),
      mainEmp: mapAssignedEmployee(mainRaw),
      supportEmps: supportRaws.map(mapAssignedEmployee).filter(Boolean),
      reasonDelay: String(t.ReasonDelay ?? 0),
      descriptionRd: String(t.DescriptionRd ?? ''),
      outDoorReUsed: Number(construc.OutDoorReUsed ?? 0),
      indoor: String(construc.Indoor || ''),
      outdoor: String(construc.Outdoor || ''),
      reasonHiFPT: String(t.ReasonHiFPT ?? 0),
      notCompleteWifi: String(t.NotCompleteWifi ?? 0),
      reasonUnuseCapLan: String(t.ReasonUnuseCapLan ?? 0),
      ordersCount: Array.isArray(t.OrdersInfo) ? t.OrdersInfo.length : 0,
      appointmentDate: formatDeploymentAppointment(t),
      depTypeDesc: String(t.CustypeDesc || t.DepTypeDesc || t.TypeDesc || '').trim(),
      isKtc: status === DEPLOYMENT_TICKET_STATUS.NOT_CREATED,
      createDate: String(t.CreateDate || '').trim(),
      description: String(t.Description || '').trim(),
      descriptionMoOmni: String(t.DescriptionMoOmni || '').trim(),
      isConfirmDigiDocument: Boolean(t.IsConfirmDigiDocument),
      isCitizenId: Boolean(t.IsCitizenId),
      isUploadedCitizenId: Boolean(t.IsUploadedCitizenId),
      isVip247: Boolean(t.IsVIP247),
      isTicketOtherBacklogs: Boolean(t.IsTicketOtherBacklogs),
      isFakeGroupPoints: Boolean(t.IsFakeGroupPoints),
      isUrgentServiceRequest: Boolean(t.IsUrgentServiceRequest),
      originGroupPoints: String(t.OrginGroupPoints || '').trim(),
      ordersInfo: (Array.isArray(t.OrdersInfo) ? t.OrdersInfo : [])
        .filter((o) => o && typeof o === 'object')
        .map((o) => ({
          orderId: Number(o.OrderId ?? 0),
          orderCode: String(o.OrderCode || '').trim(),
          regId: Number(o.RegId ?? 0),
          regCode: String(o.RegCode || '').trim(),
          orderStatus: Number(o.OrderStatus ?? 0),
          cusTypeName: String(o.CusTypeName || '').trim(),
          createDate: String(o.CreateDate || '').trim(),
          createBy: String(o.CreateBy || '').trim(),
          requestName: String(o.RequestName || '').trim(),
          serviceInfos: (Array.isArray(o.ServiceInfos) ? o.ServiceInfos : [])
            .filter((sv) => sv && typeof sv === 'object')
            .map((sv) => ({
              serviceId: Number(sv.ServiceId ?? 0),
              serviceName: String(sv.ServiceName || sv.Name || '').trim(),
              serviceStatus: Number(sv.ServiceStatus ?? 0),
              typeSaleName: String(sv.TypeSaleName || '').trim(),
              packages: (Array.isArray(sv.ServicePackageInfos) ? sv.ServicePackageInfos : [])
                .filter((pkg) => pkg && typeof pkg === 'object')
                .map((pkg) => ({
                  packageName: String(pkg.PackageName || '').trim(),
                  packageQuantity: Number(pkg.PackageQuantity ?? 0),
                })),
            })),
        })),
    };
  });

  const sel = ticketSafetyClassifySelectedId(selectedSupId);
  let ticket = null;
  if (sel.hasSelection) {
    if (sel.valid) {
      const matched = tickets.filter((t) => t && t.supId === sel.value);
      ticket = matched.length === 1 ? matched[0] : null;
    }
  } else {
    ticket = tickets.find((t) => t.flag === 1) || tickets[0] || null;
  }

  const parsedObjId = ticketSafetyParseStrictInt(src.ObjId);
  return {
    objId: parsedObjId !== null && parsedObjId > 0 ? parsedObjId : 0,
    contract,
    locationId: Number(src.LocationId ?? 0),
    fullName: String(src.FullName || '').trim(),
    address: String(src.Address || (ticket && ticket.location) || '').trim(),
    nameObj: String(src.NameObj || '').trim(),
    localTypeName: String(src.LocalTypeName || '').trim(),
    statusContract: Number(src.StatusContract ?? 0),
    statusContractDesc: String(src.StatusContractDesc || 'Bình thường').trim(),
    customerPhone: String(src.CustomerPhone || '').trim(),
    customerPhoneToken: String(src.CustomerPhoneToken || '').trim(),
    firstAccess: String(src.FirstAccess || '').trim(),
    grant: String(src.Grant || ''),
    dataFilter,
    tickets,
    ticket,
  };
}

export function normalizeEquipmentList(rows) {
  const list = Array.isArray(rows)
    ? rows.filter((r) => r && typeof r === 'object' && !Array.isArray(r))
    : [];
  const mapped = list.map((r) => {
    const typeId = Number(r.TypeId ?? 0);
    const mac = String(r.Mac || '').trim();
    const isRevoke = typeId === DEPLOYMENT_EQUIPMENT_TYPE.REVOKE;
    const isMac = Number(r.IsMac ?? 0) === 1 || Boolean(mac);
    return {
      efId: Number(r.EfId ?? 0),
      idCode: Number(r.IdCode ?? 0),
      name: String(r.Name || r.EquipmentName || '').trim(),
      description: String(r.Description || '').trim(),
      quantity: Number(r.Quantity ?? 0),
      typeId,
      isRevoke,
      isDeploy: Number(r.IsDeploy ?? 0) === 1,
      returnStatus: Number(r.ReturnStatus ?? 0),
      causeReturn: Number(r.CauseReturn ?? 0),
      causeReturnDesc: String(r.CauseReturnDesc || r.CauseReturnName || '').trim(),
      deviceStatus: Number(r.DeviceStatus ?? 0),
      deviceTypeDesc: String(r.DeviceTypeDesc || '').trim(),
      isMac,
      mac,
      functionName: String(r.FunctionName || '').trim(),
      serviceName: String(r.ServiceName || '').trim(),
      policy: String(r.Policy || '').trim(),
      policyCode: String(r.PolicyCode || '').trim(),
      warrantyPeriod: String(r.WarrantyPeriod || '').trim(),
      tranId: Number(r.TranId ?? 0),
      serviceId: Number(r.ServiceId ?? 0),
      unitName: String(r.UnitName || '').trim(),
      policyName: String(r.PolicyName || r.Policy || '').trim(),
      orderCode: String(r.OrderCode || '').trim(),
      regCode: String(r.RegCode || '').trim(),
    };
  });

  const importItems = mapped
    .filter((item) => !item.isRevoke)
    .sort((a, b) => Number(b.isMac) - Number(a.isMac) || a.typeId - b.typeId);
  const revokeItems = mapped
    .filter((item) => item.isRevoke)
    .sort((a, b) => Number(b.isMac) - Number(a.isMac));
  const macCount = mapped.filter((item) => !item.isRevoke && item.isMac && item.mac).length;

  return { importItems, revokeItems, macCount };
}

/**
 * Mô tả điều kiện chuyển trạng thái chỉ đọc quan sát được trên mẫu FOX-ERP TK.
 */
export function describeDeploymentCompletionState(ticket) {
  const status = ticketSafetyParseStrictInt(ticket && ticket.status);
  if (status === null) {
    return 'Chưa xác định trạng thái phiếu triển khai; kiểm tra lại phiếu trước khi bấm Hoàn tất phiếu TK.';
  }
  if (status === DEPLOYMENT_TICKET_STATUS.RECEIVED) {
    return 'Đã quan sát trên mẫu trạng thái "Đã nhận ca": menu Thay đổi tình trạng FOX-ERP chỉ mở "Đang xử lý" và "Chờ xác minh" (kết quả thực tế có thể khác theo phiếu).';
  }
  if (status === DEPLOYMENT_TICKET_STATUS.PROCESSING) {
    return 'Phiếu đang ở trạng thái "Đang xử lý": có thể lưu thông tin hoặc bấm Hoàn tất phiếu TK (xác nhận 2 bước + gửi 1 lần + tự đối chiếu trạng thái sau khi đóng; nếu thiếu Hi FPT / BBĐT máy chủ sẽ báo nguyên nhân cụ thể).';
  }
  if (status === DEPLOYMENT_TICKET_STATUS.ONLINE) {
    return 'Phiếu đang ở trạng thái "Đã Online": có thể lưu thông tin hoặc bấm Hoàn tất phiếu TK (xác nhận 2 bước + gửi 1 lần + tự đối chiếu trạng thái sau khi đóng; nếu thiếu Hi FPT / BBĐT máy chủ sẽ báo nguyên nhân cụ thể).';
  }
  if (status === DEPLOYMENT_TICKET_STATUS.COMPLETED) {
    return 'Phiếu đang ở trạng thái Hoàn tất.';
  }
  if (status === DEPLOYMENT_TICKET_STATUS.PENDING_VERIFICATION) {
    return 'Phiếu đang ở trạng thái Chờ xác minh.';
  }
  if (
    status === DEPLOYMENT_TICKET_STATUS.NOT_CREATED ||
    status === DEPLOYMENT_TICKET_STATUS.CANCELLED_WRONG_INFO ||
    status === DEPLOYMENT_TICKET_STATUS.CUSTOMER_CANCELLED_CONTRACT ||
    status === DEPLOYMENT_TICKET_STATUS.CANCELLED ||
    status === DEPLOYMENT_TICKET_STATUS.DELETED
  ) {
    return `Phiếu đang ở trạng thái đã hủy/đóng (${DEPLOYMENT_TICKET_STATUS_LABELS[status] || status}).`;
  }
  const label = DEPLOYMENT_TICKET_STATUS_LABELS[status] || `Mã ${status}`;
  return `Phiếu đang ở trạng thái "${label}": có thể lưu thông tin hoặc bấm Hoàn tất phiếu TK (xác nhận 2 bước + gửi 1 lần + tự đối chiếu trạng thái sau khi đóng; máy chủ FOX-ERP sẽ kiểm tra điều kiện cuối cùng).`;
}

/**
 * Chuẩn hóa danh sách biên bản triển khai từ /api/record/get-deployment-records.
 */
export function normalizeDeploymentRecords(rawList = []) {
  const rows = Array.isArray(rawList) ? rawList : [];
  return rows
    .filter((r) => r && typeof r === 'object' && !Array.isArray(r))
    .map((r) => ({
      supId: ticketSafetyParseStrictInt(r.SupId) || 0,
      objId: ticketSafetyParseStrictInt(r.ObjId) || 0,
      code: String(r.Code || '').trim(),
      contractNo: String(r.ContractNo || '').trim(),
      confirm: Boolean(r.Confirm),
      statusRender: Number(r.StatusRender ?? 0),
      numberOrder: String(r.NumberOrder || '').trim(),
      idPlhd: Number(r.ID_PLHD ?? 0),
      confirmDate: String(r.ConfirmDate || '').trim(),
      createDate: String(r.CreateDate || '').trim(),
      type: Number(r.Type ?? 0),
      flag: Number(r.Flag ?? 0),
      tranIdStr: String(r.TranIdStr || '').trim(),
      statusInf: Number(r.StatusInf ?? 0),
      eContractId: Number(r.EContractId ?? 0),
      serviceIdsStr: String(r.ServiceIdsStr || '').trim(),
      serviceIds: Array.isArray(r.ServiceIds) ? r.ServiceIds.slice() : [],
    }));
}

/**
 * Tổng hợp bảng 10 cột Thông tin dịch vụ theo đúng logic OrdersInfo/ServiceInfos + EquipmentImport của FOX-ERP.
 */
export function buildDeploymentServiceRows(ticket, equipmentImportItems = []) {
  if (!ticket || !Array.isArray(ticket.ordersInfo)) return [];
  const eqList = Array.isArray(equipmentImportItems) ? equipmentImportItems : [];
  const rows = [];

  for (const order of ticket.ordersInfo) {
    if (!order || Number(order.orderStatus ?? 0) === DEPLOYMENT_ORDER_STATUS.CANCELLED) continue;
    const services = (Array.isArray(order.serviceInfos) ? order.serviceInfos : []).filter(
      (sv) => sv && Number(sv.serviceStatus ?? 0) !== DEPLOYMENT_ORDER_STATUS.CANCELLED
    );
    if (services.length === 0) continue;

    for (const sv of services) {
      const packagesText =
        Array.isArray(sv.packages) && sv.packages.length > 0
          ? sv.packages
              .map((p) => `${p.packageName || 'Gói'} (SL: ${Number(p.packageQuantity ?? 0)})`)
              .join(', ')
          : '—';

      const eqMap = new Map();
      for (const eq of eqList) {
        if (
          !eq ||
          Number(eq.typeId) !== DEPLOYMENT_EQUIPMENT_TYPE.DEPLOY ||
          Number(eq.tranId) !== Number(order.orderId) ||
          Number(eq.serviceId) !== Number(sv.serviceId)
        ) {
          continue;
        }
        const eqName = String(eq.name || eq.description || '').trim() || 'Thiết bị';
        const key = `${eq.idCode}__${eq.description || eqName}`;
        const prev = eqMap.get(key) || { name: eqName, qty: 0 };
        prev.qty += Number(eq.quantity ?? 1) || 1;
        eqMap.set(key, prev);
      }
      const equipmentsText =
        eqMap.size > 0
          ? [...eqMap.values()].map((item) => `${item.name} (SL:${item.qty})`).join(', ')
          : '—';

      rows.push({
        orderCode: order.orderCode || '—',
        regCode: order.regCode || '—',
        serviceName: sv.serviceName || '—',
        packagesText,
        equipmentsText,
        cusTypeName: order.cusTypeName || '—',
        typeSaleName: sv.typeSaleName || '—',
        createDate: order.createDate || '—',
        createBy: order.createBy || '—',
        requestName: order.requestName || '—',
      });
    }
  }
  return rows;
}

export function validateConstructionUpdate({ outDoorReUsed, descriptionRD } = {}) {
  const cleanedDesc = String(descriptionRD ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleanedDesc.length > 500) {
    return {
      valid: false,
      error: 'Ghi chú nguyên nhân trễ hạn không được vượt quá 500 ký tự.',
      outDoorReUsed: 0,
      descriptionRD: cleanedDesc,
    };
  }

  let rawOutdoor = 0;
  if (
    outDoorReUsed !== null &&
    outDoorReUsed !== undefined &&
    (typeof outDoorReUsed !== 'string' || outDoorReUsed.trim() !== '')
  ) {
    const parsedOutdoor = ticketSafetyParseStrictInt(outDoorReUsed);
    if (parsedOutdoor === null || parsedOutdoor < 0 || parsedOutdoor > 9999) {
      return {
        valid: false,
        error: 'Số lượng cáp tận dụng Outdoor phải là số nguyên từ 0 đến 9999.',
        outDoorReUsed: parsedOutdoor,
        descriptionRD: cleanedDesc,
      };
    }
    rawOutdoor = parsedOutdoor;
  }

  return {
    valid: true,
    error: '',
    outDoorReUsed: rawOutdoor,
    descriptionRD: cleanedDesc,
  };
}

export function buildCompletedPayload({
  objId,
  supId,
  outDoorReUsed = 0,
  descriptionRD = '',
  reasonDelay = 0,
  reasonHiFPT = 0,
  notCompleteWifi = 0,
  reasonUnuseCapLan = 0,
} = {}) {
  const payload = {
    ObjId: Number(objId) || 0,
    SupId: Number(supId) || 0,
    OutDoorReUsed: Number(outDoorReUsed) || 0,
    DescriptionRD: String(descriptionRD || '').trim(),
    ReasonDelay: Number(reasonDelay) || 0,
  };
  const numHi = Number(reasonHiFPT) || 0;
  const numWifi = Number(notCompleteWifi) || 0;
  const numLan = Number(reasonUnuseCapLan) || 0;
  if (numHi > 0) payload.ReasonHiFPT = numHi;
  if (numWifi > 0) payload.NotCompleteWifi = numWifi;
  if (numLan > 0) payload.ReasonUnuseCapLan = numLan;
  return payload;
}

function foldDeploymentSearchText(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

/**
 * Xac dinh LocationId mac dinh theo quy tac DefaultLocationOf cua FOX-ERP.
 */
export function resolveDefaultDeploymentLocationId(
  ticket,
  summary,
  userLocations = [],
  userInfoLocationId = 0
) {
  const locs = Array.isArray(userLocations) ? userLocations : [];
  const addrLocId = Number(
    (ticket && (ticket.addressLocationId ?? (ticket.AddressInfo && ticket.AddressInfo.LocationId))) ||
      0
  );
  if (addrLocId > 0 && locs.some((loc) => Number(loc && loc.LocationId) === addrLocId)) {
    return addrLocId;
  }
  const contractLocId = Number((summary && (summary.locationId ?? summary.LocationId)) || 0);
  if (contractLocId > 0) {
    return contractLocId;
  }
  const userLocId = Number(userInfoLocationId || 0);
  if (userLocId > 0) {
    return userLocId;
  }
  return locs.length > 0 ? Number(locs[0].LocationId || 0) : 0;
}

/**
 * Tim doi tac theo DeptId cua phieu (Partner.Code === ticket.deptId).
 */
export function findPartnerByDeptId(partners, deptId) {
  const list = Array.isArray(partners) ? partners : [];
  const numDept = Number(deptId || 0);
  if (!numDept) return null;
  return list.find((p) => p && Number(p.Code) === numDept) || null;
}

/**
 * Loc danh sach Block thuoc doi tac dang chon (Block.PartnerId === Partner.Partner).
 */
export function filterBlocksByPartner(partnerData, partnerOrId) {
  const targetId =
    partnerOrId && typeof partnerOrId === 'object'
      ? Number(partnerOrId.Partner ?? partnerOrId.PartnerId ?? 0)
      : Number(partnerOrId || 0);
  if (!targetId || !partnerData || !Array.isArray(partnerData.Blocks)) {
    return [];
  }
  return partnerData.Blocks.filter((b) => b && Number(b.PartnerId) === targetId);
}

/**
 * Loc danh sach KTV thuoc Block dang chon (Employee.BlockId === Block.Id).
 */
export function filterEmployeesByBlock(partnerData, blockOrId) {
  const targetId =
    blockOrId && typeof blockOrId === 'object'
      ? Number(blockOrId.Id ?? blockOrId.BlockId ?? 0)
      : Number(blockOrId || 0);
  if (!targetId || !partnerData || !Array.isArray(partnerData.Employees)) {
    return [];
  }
  return partnerData.Employees.filter((e) => e && Number(e.BlockId) === targetId);
}

/**
 * Tim nhanh KTV theo InsideAccount, CodeEmployee hoac ten Block trong du lieu get-partner-data.
 */
export function searchDeploymentEmployees(
  partnerData,
  query = '',
  { partnerId = 0, limit = 12 } = {}
) {
  const q = foldDeploymentSearchText(query);
  if (!q || !partnerData || !Array.isArray(partnerData.Employees)) {
    return [];
  }
  const blocks = Array.isArray(partnerData.Blocks) ? partnerData.Blocks : [];
  const partners = Array.isArray(partnerData.Partners) ? partnerData.Partners : [];
  const blockById = new Map();
  for (const b of blocks) {
    if (b && b.Id != null) blockById.set(Number(b.Id), b);
  }
  const partnerById = new Map();
  for (const p of partners) {
    if (p && p.Partner != null) partnerById.set(Number(p.Partner), p);
  }

  const prefPartnerId = Number(partnerId || 0);
  const maxItems = Math.max(1, Number(limit) || 12);
  const hits = [];

  for (const emp of partnerData.Employees) {
    if (!emp) continue;
    const block = blockById.get(Number(emp.BlockId || 0)) || null;
    const partner =
      partnerById.get(Number(emp.PartnerId || (block && block.PartnerId) || 0)) || null;
    const haystack = foldDeploymentSearchText(
      `${emp.InsideAccount || ''} ${emp.CodeEmployee || ''} ${(block && block.SubName) || ''}`
    );
    if (!haystack.includes(q)) continue;
    const empAccountFold = foldDeploymentSearchText(emp.InsideAccount || '');
    const startsBonus = empAccountFold.startsWith(q) ? 0 : 1;
    const partnerBonus =
      prefPartnerId && Number(emp.PartnerId || (block && block.PartnerId)) === prefPartnerId
        ? 0
        : 1;
    hits.push({
      employee: emp,
      block,
      partner,
      _rank: partnerBonus * 2 + startsBonus,
    });
  }

  hits.sort((a, b) => {
    if (a._rank !== b._rank) return a._rank - b._rank;
    return String(a.employee.InsideAccount || '').localeCompare(
      String(b.employee.InsideAccount || '')
    );
  });

  return hits.slice(0, maxItems).map(({ employee, block, partner }) => ({
    employee,
    block,
    partner,
  }));
}

/**
 * Kiem tra hop le du lieu Phan tuyen va dong goi payload chuan 10 truong cua FOX-ERP.
 */
export function validateAndBuildReassignPayload({
  objId,
  supId,
  contract,
  locationId,
  partnerData,
  partner,
  block,
  employee,
  reason,
} = {}) {
  const numLocationId = Number(locationId || 0);
  if (!Number.isInteger(numLocationId) || numLocationId <= 0) {
    return { valid: false, error: 'Vui lòng chọn Tỉnh thành.', payload: null };
  }
  if (
    !partner ||
    typeof partner !== 'object' ||
    partner.Partner === undefined ||
    partner.Partner === null ||
    String(partner.Partner).trim() === '' ||
    !Number.isFinite(Number(partner.Partner))
  ) {
    return { valid: false, error: 'Chưa chọn Đối tác.', payload: null };
  }
  if (
    !block ||
    typeof block !== 'object' ||
    block.Id === undefined ||
    block.Id === null ||
    !Number(block.Id)
  ) {
    return { valid: false, error: 'Chưa chọn Block / Tổ.', payload: null };
  }
  if (
    !employee ||
    typeof employee !== 'object' ||
    !String(employee.InsideAccount || '').trim() ||
    !String(employee.CodeEmployee ?? '').trim()
  ) {
    return { valid: false, error: 'Chưa chọn Nhân viên (KTV).', payload: null };
  }
  if (!reason || typeof reason !== 'object' || String(reason.id ?? reason.Id ?? '').trim() === '') {
    return { valid: false, error: 'Chưa chọn Nguyên nhân phân công lại.', payload: null };
  }

  const cleanContract = normalizeContractId(contract);
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId) || !cleanContract) {
    return {
      valid: false,
      error: 'Thiếu thông tin phiếu triển khai để phân tuyến.',
      payload: null,
    };
  }
  const numObjId = Number(objId);
  const numSupId = Number(supId);
  if (!ticketSafetyIsPositiveSafeInt(locationId)) {
    return { valid: false, error: 'Vui lòng chọn Tỉnh thành.', payload: null };
  }

  const selectedPartnerVal = Number(partner.Partner ?? 0);
  const partners = partnerData && Array.isArray(partnerData.Partners) ? partnerData.Partners : [];
  const matchedPartner =
    partners.find((p) => p && Number(p.Partner) === selectedPartnerVal) || partner;
  const deptId = Number((matchedPartner && matchedPartner.Code) ?? 0);
  const causeId = Number(reason.id ?? reason.Id ?? 0);
  const causeAssign = String(reason.text ?? reason.Text ?? reason.Tittle ?? '').trim();
  if (!Number.isFinite(causeId) || !causeAssign) {
    return { valid: false, error: 'Chưa chọn Nguyên nhân phân công lại.', payload: null };
  }

  return {
    valid: true,
    error: '',
    payload: {
      ObjId: numObjId,
      SupId: numSupId,
      Contract: cleanContract,
      LocationId: numLocationId,
      DeptId: deptId,
      EmpAccount: String(employee.InsideAccount || '').trim(),
      EmpCode: String(employee.CodeEmployee ?? '').trim(),
      BlockId: Number(block.Id ?? 0),
      CauseId: causeId,
      CauseAssign: causeAssign,
    },
  };
}

function buildDemoTicketPayload(contractId = 'SGN123456') {
  const cleanId = normalizeContractId(contractId) || 'SGN123456';
  return {
    ObjId: 1000001,
    Contract: cleanId,
    LocationId: 64,
    FullName: 'NGUYEN VAN MAU',
    NameObj: 'Giga',
    LocalTypeName: 'Giga - FTTx (Demo)',
    StatusContract: 1,
    StatusContractDesc: 'Bình thường',
    CustomerPhone: '090****001',
    CustomerPhoneToken: 'demo_phone_token_1',
    FirstAccess: '23/11/2026 08:30:00',
    Grant: '',
    DataFilter: DEMO_DATA_FILTER,
    SupportInfInfo: [
      {
        SupId: 900001,
        DepCode: `TK.${cleanId}.900001`,
        Status: 0,
        StatusDesc: 'Đang xử lý',
        Flag: 1,
        Location: '123 Duong Mau, Phuong Mau, TP.HCM',
        GroupPoints: 'HCM-ODC-01/HO',
        ODCCableType: 'HCM-ODC-01/HO-1/1-G',
        BlockDepName: 'Khu vuc Mau 01',
        PlotsName: 'L01',
        DeptId: 101,
        PartnerId: 10,
        BlockId: 5001,
        AddressInfo: { LocationId: 64 },
        DescriptionCs: 'Ghi chu CS mau',
        ReasonDelay: 0,
        DescriptionRd: '',
        ReasonHiFPT: 0,
        NotCompleteWifi: 0,
        ReasonUnuseCapLan: 0,
        AppointmentInfo: {
          Appointment: 1,
          TimeZoneBlue: '10:00 - 12:00',
          AppointmentDateBlue: '26/11/2026 12:00:00',
        },
        CustypeDesc: 'Triển khai mới',
        ConstrucInfo: { Indoor: '70', Outdoor: '35', OutDoorReUsed: 0 },
        OrdersInfo: [{ OrderId: 1 }, { OrderId: 2 }],
        AssignEmpInfo: [
          {
            EmpStatus: 1,
            EmpAccount: 'ktv.mau01',
            EmpName: 'KTV Mau 01',
            EmpPhone: '0900000002',
            Empcode: 'MAU0001',
          },
        ],
      },
    ],
  };
}

const DEMO_USER_INFO = {
  Info: {
    UserName: 'ktv.quanly.demo',
    LocationId: 64,
    SubParentDesc: '64. Khu vuc Mau',
  },
  Permissions: {
    Permission: {
      Deployment: {
        IsAssign: true,
        IsTransferPartner: false,
        IsUpdateNumberPhone: true,
        IsViewCustomerNumberPhone: true,
        IsRemoveCustomerNumberPhone: false,
      },
    },
    Locations: [
      {
        LocationId: 64,
        LocationNameVn: 'Khu vực Mẫu 01 (Demo)',
        SubParentDesc: '64. Khu vuc Mau',
      },
      {
        LocationId: 48,
        LocationNameVn: 'Khu vực Mẫu 02 (Demo)',
        SubParentDesc: '48. Khu vuc Mau 2',
      },
    ],
  },
};

const DEMO_PARTNER_DATA = {
  Partners: [
    {
      LocationId: 64,
      Code: 101,
      Partner: 10,
      OwnerType: 1,
      InfdivName: 'DT Mau Khu Vuc A',
      Supporter: 'TO A',
      IsSO: 0,
      OrderBy: 1,
    },
    {
      LocationId: 64,
      Code: 102,
      Partner: 20,
      OwnerType: 2,
      InfdivName: 'DT Mau Khu Vuc B',
      Supporter: 'TO B',
      IsSO: 0,
      OrderBy: 2,
    },
  ],
  Blocks: [
    {
      Id: 5001,
      PartnerId: 10,
      SubName: 'Khu vuc Mau 01',
      DeptId: 101,
      LocationId: 64,
      IsSO: 0,
    },
    {
      Id: 5002,
      PartnerId: 10,
      SubName: 'Khu vuc Mau 02',
      DeptId: 101,
      LocationId: 64,
      IsSO: 0,
    },
    {
      Id: 5003,
      PartnerId: 20,
      SubName: 'Khu vuc Mau 03',
      DeptId: 102,
      LocationId: 64,
      IsSO: 0,
    },
  ],
  Employees: [
    {
      LocationId: 64,
      PartnerId: 10,
      BlockId: 5001,
      CodeEmployee: 'MAU0001',
      InsideAccount: 'ktv.mau01',
      Email: '',
    },
    {
      LocationId: 64,
      PartnerId: 10,
      BlockId: 5001,
      CodeEmployee: 'MAU0002',
      InsideAccount: 'ktv.mau02',
      Email: '',
    },
    {
      LocationId: 64,
      PartnerId: 10,
      BlockId: 5002,
      CodeEmployee: 'MAU0003',
      InsideAccount: 'ktv.mau03',
      Email: '',
    },
    {
      LocationId: 64,
      PartnerId: 20,
      BlockId: 5003,
      CodeEmployee: 'MAU0004',
      InsideAccount: 'ktv.mau04',
      Email: '',
    },
  ],
};

const DEMO_EQUIPMENTS = [
  {
    EfId: 1,
    IdCode: 33096,
    Name: 'Internet Hub AX3000GZV3',
    Description: 'Modem WiFi 6',
    Quantity: 1,
    TypeId: 1,
    IsMac: 1,
    Mac: '001122334455',
    FunctionName: 'Cấp mới',
    ServiceName: 'Internet',
  },
  {
    EfId: 2,
    IdCode: 1111,
    Name: 'Access Point AX3000CV2',
    Description: 'AP Mesh',
    Quantity: 1,
    TypeId: 1,
    IsMac: 1,
    Mac: 'AABBCCDDEEFF',
    FunctionName: 'Cấp mới',
    ServiceName: 'Internet',
  },
  {
    EfId: 3,
    IdCode: 1881,
    Name: 'FCAM-IQ 4S',
    Description: 'FPT Camera',
    Quantity: 1,
    TypeId: 1,
    IsMac: 1,
    Mac: 'DEMO-CAM-0001',
    FunctionName: 'Cấp mới',
    ServiceName: 'FPT Camera',
  },
  {
    EfId: 4,
    IdCode: 5001,
    Name: 'Dây thuê bao quang đệm chặt 1 core',
    Description: 'Cáp FTTH',
    Quantity: 70,
    TypeId: 3,
    IsMac: 0,
    Mac: '',
    ServiceName: 'Cáp',
  },
  {
    EfId: 5,
    IdCode: 5002,
    Name: 'Dây rút / Vật tư phụ',
    Description: 'Vật tư phụ khác',
    Quantity: 10,
    TypeId: 3,
    IsMac: 0,
    Mac: '',
    ServiceName: 'Vật tư phụ khác',
  },
];

const DEMO_PHONES = [
  { ObjId: 1000001, Type: 5, Phone: '090****001', PhoneToken: 'demo_tok_main', DescriptionVn: 'Số chính chủ' },
  { ObjId: 1000001, Type: 96, Phone: '090****001', PhoneToken: 'demo_tok_cmr', DescriptionVn: 'SĐT CMR' },
  { ObjId: 1000001, Type: 3, Phone: '090****001', PhoneToken: 'demo_tok_play', DescriptionVn: 'SĐT FPTPlay' },
];

const DEMO_PAYMENT = {
  SumMoneyPaid: 300000,
  SumMoneyUnPaid: 0,
  PaymentStatus: true,
  PaymentStatusDesc: 'Đã thanh toán',
  PaymentStatusCode: 1,
  ServiceFeesDetail: [
    {
      ShortNameVN: 'Phí lắp đặt Internet',
      Money: 300000,
      Status: 1,
    },
  ],
  TicketFeesDetail: [],
};

const DEMO_RECORDS = [
  {
    Id: 1,
    Guid: '00000000-0000-0000-0000-000000000001',
    Code: 'TK-BBNT-DEMO-01',
    Name: 'Biên bản nghiệm thu triển khai',
    State: 'Pending',
    CreateDate: '23/11/2026 15:42:01',
  },
  {
    Id: 2,
    Guid: '00000000-0000-0000-0000-000000000002',
    Code: 'HD-DEMO-0001',
    Name: 'Hợp đồng điện tử',
    State: 'Signed',
    CreateDate: '16/11/2026 16:21:26',
  },
];

/**
 * Xác thực danh sách SupportInfInfo khớp hợp đồng/ObjId và SupId được chọn (không fallback nếu chỉ định SupId).
 */
function foxValidateSupportRows(rawSupportList, authContract, authObjId, selectedSupId = 0) {
  if (!Array.isArray(rawSupportList)) {
    return {
      ok: false,
      status: 'error',
      reason: 'invalid_ticket_schema',
      message: `Danh sách phiếu triển khai của ${authContract} không đúng cấu trúc.`,
    };
  }
  const seenSupIds = new Set();
  for (const row of rawSupportList) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      return {
        ok: false,
        status: 'error',
        reason: 'invalid_ticket_schema',
        message: `Danh sách phiếu triển khai của ${authContract} chứa bản ghi không hợp lệ.`,
      };
    }
    if (!ticketSafetyIsPositiveSafeInt(row.SupId)) {
      return {
        ok: false,
        status: 'error',
        reason: 'invalid_ticket_schema',
        message: `Bản ghi phiếu triển khai của ${authContract} thiếu SupId hợp lệ.`,
      };
    }
    const rowSupId = ticketSafetyParseStrictInt(row.SupId);
    if (seenSupIds.has(rowSupId)) {
      return {
        ok: false,
        status: 'contract_mismatch',
        reason: 'ambiguous_multiple_records',
        message: `Phát hiện nhiều bản ghi trùng SupId ${rowSupId} trên hợp đồng ${authContract}.`,
      };
    }
    seenSupIds.add(rowSupId);
    if (Object.prototype.hasOwnProperty.call(row, 'Contract') && row.Contract !== null && row.Contract !== undefined) {
      if (typeof row.Contract !== 'string') {
        return {
          ok: false,
          status: 'contract_mismatch',
          reason: 'contract_mismatch',
          message: `Danh sách phiếu triển khai chứa bản ghi có trường hợp đồng không hợp lệ cho ${authContract}.`,
        };
      }
      if (row.Contract.trim() !== '' && normalizeContractId(row.Contract) !== authContract) {
        return {
          ok: false,
          status: 'contract_mismatch',
          reason: 'contract_mismatch',
          message: `Danh sách phiếu triển khai chứa bản ghi lệch hợp đồng ${authContract}.`,
        };
      }
    }
    if (Object.prototype.hasOwnProperty.call(row, 'ObjId')) {
      const parsedRowObjId = ticketSafetyParseStrictInt(row.ObjId);
      if (parsedRowObjId === null || parsedRowObjId <= 0 || parsedRowObjId !== authObjId) {
        return {
          ok: false,
          status: 'contract_mismatch',
          reason: 'ticket_objid_mismatch',
          message: `Danh sách phiếu triển khai chứa bản ghi có ObjId không khớp ${authObjId}.`,
        };
      }
    }
  }

  const sel = ticketSafetyClassifySelectedId(selectedSupId);
  if (sel.hasSelection) {
    if (!sel.valid) {
      return {
        ok: false,
        status: 'error',
        reason: 'invalid_supid',
        message: 'SupId phiếu triển khai được chọn không hợp lệ.',
      };
    }
    const targetSupId = sel.value;
    const matchedSupRows = rawSupportList.filter(
      (row) => ticketSafetyParseStrictInt(row.SupId) === targetSupId
    );
    if (matchedSupRows.length === 0) {
      return {
        ok: false,
        status: 'error',
        reason: 'ticket_not_found',
        message: `Không tìm thấy phiếu triển khai SupId ${targetSupId} trên hợp đồng ${authContract}.`,
      };
    }
    if (matchedSupRows.length > 1) {
      return {
        ok: false,
        status: 'contract_mismatch',
        reason: 'ambiguous_multiple_records',
        message: `Phát hiện nhiều bản ghi trùng SupId ${targetSupId} trên hợp đồng ${authContract}.`,
      };
    }
    return { ok: true, matchedRow: matchedSupRows[0] };
  }
  return { ok: true, matchedRow: null };
}

/**
 * Tạo khóa nhận diện ổn định cho một dòng vật tư TK (EfId/IdCode + TypeId) và kiểm tra trường Mac tường minh.
 */
function foxGetEquipmentRowIdentity(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  const typeId = ticketSafetyParseStrictInt(row.TypeId);
  if (typeId === null || typeId < 0) return null;
  if (!Object.prototype.hasOwnProperty.call(row, 'Mac')) return null;
  if (row.Mac !== null && typeof row.Mac !== 'string') return null;
  const hasBadEf =
    row.EfId !== undefined &&
    row.EfId !== null &&
    row.EfId !== 0 &&
    !ticketSafetyIsPositiveSafeInt(row.EfId);
  const hasBadCode =
    row.IdCode !== undefined &&
    row.IdCode !== null &&
    row.IdCode !== 0 &&
    !ticketSafetyIsPositiveSafeInt(row.IdCode);
  if (hasBadEf || hasBadCode) return null;
  const efId = ticketSafetyIsPositiveSafeInt(row.EfId) ? ticketSafetyParseStrictInt(row.EfId) : 0;
  const idCode = ticketSafetyIsPositiveSafeInt(row.IdCode) ? ticketSafetyParseStrictInt(row.IdCode) : 0;
  if (!efId && !idCode) return null;
  return `ef:${efId}:id:${idCode}:t:${typeId}`;
}

/**
 * Kiểm tra cấu trúc thô của một dòng vật tư TK đã xóa sạch MAC (có trường Mac hợp lệ và rỗng).
 */
function foxIsValidClearedEquipmentRow(row) {
  return foxGetEquipmentRowIdentity(row) !== null && String(row.Mac ?? '').trim() === '';
}

export async function postFoxJson(
  url,
  bodyObj = null,
  { grant = '', timeout = 15000, loginUrl = DEPLOYMENT_ENDPOINTS.foxTicketPage } = {}
) {
  const headers = {
    Accept: 'application/json',
  };
  let data = null;
  if (bodyObj !== null && bodyObj !== undefined) {
    headers['Content-Type'] = 'application/json';
    data = JSON.stringify(bodyObj);
  }
  if (grant) {
    headers['x-resource-grant'] = String(grant);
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
      message: 'Máy chủ trả về trang đăng nhập thay vì dữ liệu JSON. Vui lòng đăng nhập IAM lại.',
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

  return {
    status: 'ok',
    httpStatus,
    json,
    rawText,
    loginUrl,
  };
}

async function warmupAndRetryFoxJson(url, bodyObj, warmupUrl, opts = {}) {
  const first = await postFoxJson(url, bodyObj, opts);
  if (first.status !== 'iam_expired' || !warmupUrl) {
    return first;
  }
  if (canWarmPortalSession()) {
    await warmPortalSession(warmupUrl, { timeout: 12000 });
  } else {
    await requestPortal({ url: warmupUrl, method: 'GET', timeout: 10000 });
  }
  return postFoxJson(url, bodyObj, opts);
}

export async function fetchDeploymentTicket(
  contractId = '',
  { pageLocation = null, selectedSupId = 0, forceDemo = false } = {}
) {
  const cleanContract = normalizeContractId(contractId);

  if (!isUserscriptEnv() || forceDemo) {
    const demoRaw = buildDemoTicketPayload(cleanContract || 'SGN123456');
    const summary = normalizeTicketSummary(demoRaw, selectedSupId);
    return {
      status: 'ok',
      mode: 'demo',
      ticketUrl: `${DEPLOYMENT_ENDPOINTS.foxTicketPage}?q=demo`,
      hash: 'demo',
      grant: '',
      summary,
      dataFilter: summary.dataFilter,
      equipments: normalizeEquipmentList(DEMO_EQUIPMENTS),
      paymentInfo: normalizePaymentInfo(DEMO_PAYMENT),
      modemMetrics: {
        Ip: '192.0.2.10',
        MacAddress: '00:11:22:33:44:55',
        RxGroupPoints: -19.2,
        OnuRxPower: -20.1,
        OnuTxPower: 2.3,
        LastMile: 70,
        StatusByPass: 'Normal (Mẫu)',
        FirstOnlineMacDate: '23/11/2026 08:30:00',
      },
    };
  }

  let hash = '';
  let ticketUrl = '';

  if (cleanContract) {
    const partnerRes = await warmupAndRetryFoxJson(
      DEPLOYMENT_ENDPOINTS.partnerGetContract,
      { Contract: cleanContract },
      DEPLOYMENT_ENDPOINTS.partnerMonitor,
      { loginUrl: DEPLOYMENT_ENDPOINTS.partnerMonitor }
    );
    if (partnerRes.status !== 'ok') {
      return {
        status: partnerRes.status,
        message: partnerRes.message,
        loginUrl: DEPLOYMENT_ENDPOINTS.partnerMonitor,
        loginLabel: 'Đăng nhập Partner',
      };
    }
    const partnerEnv = ticketSafetyEvaluateReadEnvelope(partnerRes, {
      requirePositiveFlag: true,
      requireData: true,
      fallbackMessage: `Không tra cứu được phiếu triển khai cho ${cleanContract}.`,
    });
    if (!partnerEnv.ok) {
      return {
        status: partnerEnv.status,
        outcome: 'failed',
        message: partnerEnv.message,
      };
    }
    const linkInfo = extractDeploymentTicketLink(partnerEnv.data);
    if (!linkInfo.found) {
      return {
        status: 'error',
        message: linkInfo.message,
      };
    }
    hash = linkInfo.hash;
    ticketUrl = linkInfo.url;
  } else {
    const pageHash = extractHashFromLocation(pageLocation);
    if (!pageHash) {
      return {
        status: 'error',
        message: 'Vui lòng nhập Mã hợp đồng trước khi mở Phiếu triển khai.',
      };
    }
    hash = pageHash;
    ticketUrl = (pageLocation && pageLocation.href) || DEPLOYMENT_ENDPOINTS.foxTicketPage;
  }

  const ticketRes = await warmupAndRetryFoxJson(
    DEPLOYMENT_ENDPOINTS.getTicketInfo,
    { Hash: hash },
    ticketUrl,
    { loginUrl: ticketUrl || DEPLOYMENT_ENDPOINTS.foxTicketPage }
  );
  if (ticketRes.status !== 'ok') {
    return {
      status: ticketRes.status,
      message: ticketRes.message,
      loginUrl: ticketUrl || DEPLOYMENT_ENDPOINTS.foxTicketPage,
      loginLabel: 'Đăng nhập FOX-ERP',
    };
  }

  const ticketEnv = ticketSafetyEvaluateReadEnvelope(ticketRes, {
    requirePositiveFlag: true,
    requireData: true,
    fallbackMessage: 'Không tải được chi tiết phiếu triển khai trên FOX-ERP.',
  });
  if (!ticketEnv.ok || typeof ticketEnv.data !== 'object' || Array.isArray(ticketEnv.data)) {
    return {
      status: 'error',
      outcome: 'failed',
      message: ticketEnv.message || 'Không tải được chi tiết phiếu triển khai trên FOX-ERP.',
    };
  }

  const rawData = ticketEnv.data;
  const authContract = normalizeContractId(String(rawData.Contract || ''));
  if (!authContract) {
    return {
      status: 'contract_mismatch',
      outcome: 'failed',
      reason: 'missing_authoritative_contract',
      message: 'Bị chặn: máy chủ không trả về mã hợp đồng xác thực cho phiếu triển khai.',
    };
  }
  if (cleanContract && authContract !== cleanContract) {
    return {
      status: 'contract_mismatch',
      outcome: 'failed',
      reason: 'contract_mismatch',
      message: `Bị chặn: phiếu trả về thuộc hợp đồng ${authContract}, không khớp ${cleanContract}.`,
    };
  }
  if (!ticketSafetyIsPositiveSafeInt(rawData.ObjId)) {
    return {
      status: 'error',
      outcome: 'failed',
      reason: 'missing_objid',
      message: `Bị chặn: phiếu triển khai của ${authContract} thiếu ObjId hợp lệ.`,
    };
  }
  const authObjId = ticketSafetyParseStrictInt(rawData.ObjId);
  const rowsCheck = foxValidateSupportRows(rawData.SupportInfInfo, authContract, authObjId, selectedSupId);
  if (!rowsCheck.ok) {
    return {
      status: rowsCheck.status,
      outcome: 'failed',
      reason: rowsCheck.reason,
      message: rowsCheck.message,
    };
  }

  const summary = normalizeTicketSummary(rawData, selectedSupId);
  const grant = summary.grant || '';
  const activeSupId = summary.ticket ? summary.ticket.supId : 0;

  const [cfgSet, eqSet, metricsSet, paySet] = await Promise.allSettled([
    summary.dataFilter.length === 0
      ? postFoxJson(DEPLOYMENT_ENDPOINTS.getConfigByParent, null, { grant })
      : Promise.resolve({ status: 'ok', json: { Succeeded: true, Data: summary.dataFilter } }),
    summary.objId && activeSupId
      ? postFoxJson(
          DEPLOYMENT_ENDPOINTS.getEquipmentOnDep,
          { ObjId: summary.objId, SupId: activeSupId },
          { grant }
        )
      : Promise.resolve({ status: 'ok', json: { Succeeded: true, Data: [] } }),
    summary.contract
      ? postFoxJson(DEPLOYMENT_ENDPOINTS.getModemMetrics, { Contract: summary.contract }, { grant })
      : Promise.resolve({ status: 'ok', json: { Succeeded: false, Data: null } }),
    summary.objId && activeSupId
      ? postFoxJson(
          DEPLOYMENT_ENDPOINTS.getPaymentInfo,
          { ObjId: summary.objId, SupId: activeSupId },
          { grant }
        )
      : Promise.resolve({ status: 'ok', json: { Succeeded: false, Data: null } }),
  ]);

  let dataFilter = summary.dataFilter;
  if (dataFilter.length === 0 && cfgSet.status === 'fulfilled') {
    const cfgEnv = ticketSafetyEvaluateReadEnvelope(cfgSet.value, { requireData: true });
    if (cfgEnv.ok && Array.isArray(cfgEnv.data)) dataFilter = cfgEnv.data;
  }

  const eqEnv =
    eqSet.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(eqSet.value, { requirePositiveFlag: true, requireData: true })
      : { ok: false };
  const rawEquipments = eqEnv.ok && Array.isArray(eqEnv.data) ? eqEnv.data : [];

  const metricsEnv =
    metricsSet.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(metricsSet.value, { requirePositiveFlag: true, requireData: true })
      : { ok: false };
  const modemMetrics = metricsEnv.ok ? metricsEnv.data || null : null;

  const payEnv =
    paySet.status === 'fulfilled'
      ? ticketSafetyEvaluateReadEnvelope(paySet.value, { requirePositiveFlag: true, requireData: true })
      : { ok: false };
  const rawPayment = payEnv.ok ? payEnv.data || null : null;

  return {
    status: 'ok',
    mode: 'live',
    ticketUrl,
    hash,
    grant,
    summary: { ...summary, dataFilter },
    dataFilter,
    equipments: normalizeEquipmentList(rawEquipments),
    paymentInfo: normalizePaymentInfo(rawPayment),
    modemMetrics,
  };
}

export async function fetchDeploymentEquipments({ objId, supId, grant = '', forceDemo = false } = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      hasValidList: true,
      raw: DEMO_EQUIPMENTS,
      equipments: normalizeEquipmentList(DEMO_EQUIPMENTS),
    };
  }
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      hasValidList: false,
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để tải danh sách vật tư.',
    };
  }
  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.getEquipmentOnDep,
    { ObjId: ticketSafetyParseStrictInt(objId), SupId: ticketSafetyParseStrictInt(supId) },
    { grant }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requirePositiveFlag: true,
    requireData: true,
    fallbackMessage: 'Không tải được danh sách vật tư.',
  });
  if (!env.ok) {
    return {
      status: env.status,
      hasValidList: false,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  if (!Array.isArray(env.data)) {
    return {
      status: 'error',
      hasValidList: false,
      reason: 'invalid_equipment_schema',
      message: 'Danh sách thiết bị trả về không đúng định dạng mảng.',
    };
  }
  const hasValidRows = env.data.every((r) => r && typeof r === 'object' && !Array.isArray(r));
  if (!hasValidRows) {
    return {
      status: 'error',
      hasValidList: false,
      reason: 'invalid_equipment_schema',
      message: 'Danh sách thiết bị trả về chứa bản ghi không hợp lệ.',
      raw: env.data,
      equipments: normalizeEquipmentList(env.data),
    };
  }
  return {
    status: 'ok',
    mode: 'live',
    hasValidList: true,
    raw: env.data,
    equipments: normalizeEquipmentList(env.data),
  };
}

/**
 * Đọc lại thông tin hợp đồng & phiếu triển khai xác thực từ FOX-ERP theo Contract / ObjId / SupId.
 */
async function foxReadAuthoritativeTicketSummary({
  contract = '',
  expectedObjId = 0,
  hash = '',
  selectedSupId = 0,
  grant = '',
} = {}) {
  const cleanContract = normalizeContractId(contract);
  if (!cleanContract) {
    return {
      ok: false,
      status: 'contract_mismatch',
      reason: 'missing_contract',
      message: 'Thiếu mã hợp đồng xác thực của phiếu triển khai.',
    };
  }
  if (!ticketSafetyIsPositiveSafeInt(selectedSupId)) {
    return { ok: false, status: 'error', reason: 'missing_supid', message: 'Thiếu SupId hợp lệ của phiếu.' };
  }
  if (
    expectedObjId !== undefined &&
    expectedObjId !== null &&
    expectedObjId !== 0 &&
    !ticketSafetyIsPositiveSafeInt(expectedObjId)
  ) {
    return { ok: false, status: 'error', reason: 'invalid_objid', message: 'ObjId mong đợi không hợp lệ.' };
  }
  let ticketHash = String(hash || '').trim();
  if (!ticketHash) {
    const partnerRes = await postFoxJson(
      DEPLOYMENT_ENDPOINTS.partnerGetContract,
      { Contract: cleanContract },
      { grant }
    );
    const partnerEnv = ticketSafetyEvaluateReadEnvelope(partnerRes, {
      requirePositiveFlag: true,
      requireData: true,
      fallbackMessage: 'Không tra cứu được liên kết phiếu triển khai.',
    });
    if (!partnerEnv.ok) {
      return {
        ok: false,
        status: partnerEnv.status,
        ...(partnerEnv.loginUrl ? { loginUrl: partnerEnv.loginUrl } : {}),
        reason: 'partner_lookup_failed',
        message: partnerEnv.message,
      };
    }
    const linkInfo = extractDeploymentTicketLink(partnerEnv.data);
    if (!linkInfo.found || !linkInfo.hash) {
      return { ok: false, status: 'error', reason: 'ticket_hash_unavailable', message: linkInfo.message || '' };
    }
    ticketHash = linkInfo.hash;
  }
  if (!ticketHash) {
    return { ok: false, status: 'error', reason: 'missing_hash', message: 'Thiếu mã truy vấn phiếu triển khai.' };
  }
  const ticketRes = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.getTicketInfo,
    { Hash: ticketHash },
    { grant }
  );
  const ticketEnv = ticketSafetyEvaluateReadEnvelope(ticketRes, {
    requirePositiveFlag: true,
    requireData: true,
    fallbackMessage: 'Không đọc được thông tin phiếu triển khai.',
  });
  if (!ticketEnv.ok || typeof ticketEnv.data !== 'object' || Array.isArray(ticketEnv.data)) {
    return {
      ok: false,
      status: ticketEnv.status || 'error',
      ...(ticketEnv.loginUrl ? { loginUrl: ticketEnv.loginUrl } : {}),
      reason: 'ticket_read_failed',
      message: ticketEnv.message || 'Không đọc được thông tin phiếu triển khai.',
    };
  }
  const raw = ticketEnv.data;
  const authContract = typeof raw.Contract === 'string' ? normalizeContractId(raw.Contract) : '';
  if (!authContract || (cleanContract && authContract !== cleanContract)) {
    return {
      ok: false,
      status: 'contract_mismatch',
      reason: 'readback_contract_mismatch',
      message: `Hợp đồng trả về (${authContract || 'trống'}) không khớp ${cleanContract || 'ngữ cảnh'}.`,
    };
  }
  if (!ticketSafetyIsPositiveSafeInt(raw.ObjId)) {
    return { ok: false, status: 'error', reason: 'missing_objid', message: 'Máy chủ thiếu ObjId hợp lệ.' };
  }
  const authObjId = ticketSafetyParseStrictInt(raw.ObjId);
  if (
    expectedObjId !== undefined &&
    expectedObjId !== null &&
    expectedObjId !== 0 &&
    (!ticketSafetyIsPositiveSafeInt(expectedObjId) || authObjId !== ticketSafetyParseStrictInt(expectedObjId))
  ) {
    return {
      ok: false,
      status: 'contract_mismatch',
      reason: 'readback_objid_mismatch',
      message: `ObjId trên máy chủ (${authObjId}) không khớp phiếu đang chọn.`,
    };
  }
  const rowsCheck = foxValidateSupportRows(raw.SupportInfInfo, authContract, authObjId, selectedSupId);
  if (!rowsCheck.ok || !rowsCheck.matchedRow) {
    return {
      ok: false,
      status: rowsCheck.status || 'error',
      reason: rowsCheck.reason || 'ticket_not_found_on_readback',
      message: rowsCheck.message || 'Không tìm thấy phiếu theo SupId đã chọn.',
    };
  }
  const summary = normalizeTicketSummary(raw, selectedSupId);
  if (!summary.ticket) {
    return {
      ok: false,
      status: 'error',
      reason: 'ticket_not_found_on_readback',
      message: 'Không chuẩn hóa được phiếu khớp SupId đã chọn.',
    };
  }
  return {
    ok: true,
    summary,
    ticket: summary.ticket,
    rawData: raw,
    rawTicket: rowsCheck.matchedRow,
  };
}

/**
 * Đối chiếu hợp đồng/ObjId/SupId trực tiếp trên máy chủ FOX-ERP trước khi ghi.
 */
async function foxVerifyAuthoritativeServerTarget({
  contract = '',
  objId = 0,
  supId = 0,
  hash = '',
  grant = '',
  actionLabel = 'Cập nhật phiếu triển khai',
} = {}) {
  const preRead = await foxReadAuthoritativeTicketSummary({
    contract,
    expectedObjId: ticketSafetyParseStrictInt(objId),
    hash,
    selectedSupId: ticketSafetyParseStrictInt(supId),
    grant,
  });
  if (!preRead.ok) {
    return {
      ...ticketSafetyBuildBlockedResult({
        status: preRead.status || 'error',
        reason: preRead.reason || 'preflight_failed',
        message: preRead.message
          ? `${actionLabel} bị chặn trước khi gửi: ${preRead.message}`
          : `${actionLabel} bị chặn: không xác minh được hợp đồng/ObjId/SupId xác thực trên máy chủ.`,
      }),
      ...(preRead.loginUrl ? { loginUrl: preRead.loginUrl } : {}),
    };
  }
  return { ok: true, preRead };
}

/**
 * Kiểm tra ngữ cảnh ghi và đối chiếu hợp đồng/ObjId/SupId xác thực từ máy chủ trước khi phát lệnh ghi TK.
 */
async function foxPreflightAuthoritativeWrite({
  objId,
  supId,
  contract = '',
  expectedContract = '',
  hash = '',
  grant = '',
  actionLabel = 'Cập nhật phiếu triển khai',
} = {}) {
  const guard = ticketSafetyValidateWriteContext({
    objId,
    supId,
    contract,
    expectedContract,
    actionLabel,
  });
  if (!guard.ok) return guard;

  const srvCheck = await foxVerifyAuthoritativeServerTarget({
    contract: guard.normContract,
    objId,
    supId,
    hash,
    grant,
    actionLabel,
  });
  if (!srvCheck.ok) return srvCheck;

  return { ok: true, normContract: guard.normContract, preRead: srvCheck.preRead };
}

export async function clearDeploymentTicketMac({
  objId,
  supId,
  contract = '',
  expectedContract = '',
  hash = '',
  grant = '',
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', message: 'Đã Clear Mac thiết bị trên phiếu (mẫu mô phỏng).' };
  }
  const preflight = await foxPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    hash,
    grant,
    actionLabel: 'Clear MAC thiết bị',
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const preEqRead = await fetchDeploymentEquipments({ objId: numObjId, supId: numSupId, grant });
  if (
    preEqRead.status !== 'ok' ||
    !preEqRead.hasValidList ||
    !Array.isArray(preEqRead.raw) ||
    preEqRead.raw.length === 0
  ) {
    return {
      ...ticketSafetyBuildBlockedResult({
        status: preEqRead.status || 'error',
        reason:
          preEqRead.status === 'ok' && Array.isArray(preEqRead.raw) && preEqRead.raw.length === 0
            ? 'empty_equipment_list'
            : preEqRead.reason || 'preflight_equipment_failed',
        message:
          preEqRead.status === 'ok' && Array.isArray(preEqRead.raw) && preEqRead.raw.length === 0
            ? 'Clear MAC bị chặn: danh sách thiết bị trên phiếu trống, không có cơ sở đối chiếu sau khi xóa.'
            : preEqRead.message || 'Clear MAC bị chặn: không đọc được danh sách thiết bị trước khi gửi.',
      }),
      ...(preEqRead.loginUrl ? { loginUrl: preEqRead.loginUrl } : {}),
    };
  }
  const preKeys = preEqRead.raw.map(foxGetEquipmentRowIdentity);
  if (preKeys.some((k) => k === null) || new Set(preKeys).size !== preKeys.length) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'invalid_equipment_schema',
      message: 'Clear MAC bị chặn: danh sách thiết bị hiện tại thiếu định danh ổn định hoặc bị trùng bản ghi.',
    });
  }

  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Clear MAC thiết bị', {
    action: 'clear_mac',
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.clearEquipment,
    { ObjId: numObjId, SupId: numSupId },
    { grant }
  );
  if (res.status !== 'ok') return ticketSafetyHandleHttpWriteFailure(res, 'Clear MAC thiết bị', preflight.normContract);
  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Clear MAC thiết bị',
    'Không Clear được MAC thiết bị.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const [targetRead, eqRead] = await Promise.all([
    foxReadAuthoritativeTicketSummary({
      contract: preflight.normContract,
      expectedObjId: numObjId,
      hash,
      selectedSupId: numSupId,
      grant,
    }),
    fetchDeploymentEquipments({ objId: numObjId, supId: numSupId, grant }),
  ]);
  if (!targetRead.ok || eqRead.status !== 'ok' || !eqRead.hasValidList || !Array.isArray(eqRead.raw)) {
    return ticketSafetyBuildUnknownResult(
      'Clear MAC thiết bị',
      'readback_failed',
      'Máy chủ đã nhận lệnh Clear MAC, nhưng không đọc lại được ngữ cảnh phiếu và danh sách thiết bị hợp lệ để xác minh.',
      preflight.normContract
    );
  }
  if (eqRead.raw.length !== preKeys.length || !eqRead.raw.every(foxIsValidClearedEquipmentRow)) {
    return ticketSafetyBuildUnknownResult(
      'Clear MAC thiết bị',
      'readback_mismatch',
      'Máy chủ báo đã nhận lệnh Clear MAC, nhưng dữ liệu thiết bị đọc lại trống, thiếu dòng hoặc chưa xóa sạch trường MAC.',
      preflight.normContract
    );
  }
  const postKeys = eqRead.raw.map(foxGetEquipmentRowIdentity);
  const postKeySet = new Set(postKeys);
  if (postKeySet.size !== preKeys.length || !preKeys.every((k) => postKeySet.has(k))) {
    return ticketSafetyBuildUnknownResult(
      'Clear MAC thiết bị',
      'readback_mismatch',
      'Máy chủ báo đã nhận lệnh Clear MAC, nhưng danh sách nhận diện thiết bị đọc lại không khớp trước thao tác.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    summary: targetRead.summary,
    equipments: eqRead.equipments,
    message: ack.message || 'Clear Mac thiết bị trên phiếu thành công.',
  };
}

export async function fetchDeploymentModemMetrics({ contract, grant = '', forceDemo = false } = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      data: {
        Ip: '192.0.2.10',
        MacAddress: '00:11:22:33:44:55',
        RxGroupPoints: -19.2,
        OnuRxPower: -20.1,
        OnuTxPower: 2.3,
        LastMile: 70,
        StatusByPass: 'Normal (Mẫu)',
        FirstOnlineMacDate: '23/11/2026 08:30:00',
      },
    };
  }
  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.getModemMetrics,
    { Contract: normalizeContractId(contract) },
    { grant }
  );
  if (res.status !== 'ok') return res;
  if (!res.json.Succeeded || !res.json.Data) {
    return { status: 'error', message: res.json.Message || 'Không tải được thông số kết nối NET.' };
  }
  return { status: 'ok', mode: 'live', data: res.json.Data };
}

export async function fetchDeploymentPhones({ contract, objId, grant = '', forceDemo = false } = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', hasValidList: true, rows: DEMO_PHONES };
  }
  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.getContractPhone,
    { Contract: normalizeContractId(contract), ContractId: Number(objId) || 0 },
    { grant }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requirePositiveFlag: true,
    requireData: true,
    fallbackMessage: 'Không tải được danh sách SĐT User.',
  });
  if (!env.ok) {
    return {
      status: env.status,
      hasValidList: false,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  if (!Array.isArray(env.data)) {
    return {
      status: 'error',
      hasValidList: false,
      reason: 'invalid_phone_list_schema',
      message: 'Danh sách SĐT User trả về không đúng định dạng mảng.',
    };
  }
  return { status: 'ok', mode: 'live', hasValidList: true, rows: env.data };
}

export async function revealDeploymentPhone({ token, objId, supId, grant = '', forceDemo = false } = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', phone: '0901000001' };
  }
  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.revealPhone,
    { Token: String(token || ''), ObjId: Number(objId) || 0, SupId: Number(supId) || 0 },
    { grant }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requirePositiveFlag: true,
    requireData: true,
    fallbackMessage: 'Không giải mã được số điện thoại.',
  });
  if (!env.ok) {
    return {
      status: env.status,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  const phoneStr =
    typeof env.data === 'string' || typeof env.data === 'number' ? String(env.data).trim() : '';
  if (!phoneStr) {
    return {
      status: 'error',
      reason: 'empty_revealed_phone',
      message: 'Không giải mã được số điện thoại hợp lệ.',
    };
  }
  return { status: 'ok', mode: 'live', phone: phoneStr };
}

export function normalizePaymentInfo(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawService = Array.isArray(raw.ServiceFeesDetail) ? raw.ServiceFeesDetail : [];
  const rawTicket = Array.isArray(raw.TicketFeesDetail) ? raw.TicketFeesDetail : [];
  return {
    sumMoneyPaid: Number(raw.SumMoneyPaid ?? 0),
    sumMoneyUnPaid: Number(raw.SumMoneyUnPaid ?? 0),
    paymentStatus: Boolean(raw.PaymentStatus),
    paymentStatusDesc: String(raw.PaymentStatusDesc || 'Không có khoản thu').trim(),
    serviceFees: rawService.map((f) => ({
      name: String(f.ShortNameVN || f.ShortName || 'Khoản thu').trim(),
      money: Number(f.Money ?? 0),
      status: Number(f.Status ?? 0),
    })),
    ticketFees: rawTicket.map((f) => ({
      description: String(f.PaymentDescription || '').trim(),
      feePayment: Number(f.FeePayment ?? 0),
      feePaymentPaid: Number(f.FeePaymentPaid ?? 0),
      statusPayment: Number(f.StatusPayment ?? 0),
      paymentQuantity: Number(f.PaymentQuantity ?? 0),
      unit: String(f.EquipmentUnit || '').trim(),
    })),
  };
}

export async function fetchDeploymentPayment({ objId, supId, grant = '', forceDemo = false } = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', paymentInfo: normalizePaymentInfo(DEMO_PAYMENT) };
  }
  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.getPaymentInfo,
    { ObjId: Number(objId) || 0, SupId: Number(supId) || 0 },
    { grant }
  );
  if (res.status !== 'ok') return res;
  if (!res.json.Succeeded) {
    return { status: 'error', message: res.json.Message || 'Không tải được thông tin Khoản thu.' };
  }
  return { status: 'ok', mode: 'live', paymentInfo: normalizePaymentInfo(res.json.Data) };
}

export function validateCameraPhoneNumber(raw) {
  const value = String(raw ?? '').trim();
  if (!value) {
    return { valid: false, value: '', error: 'Vui lòng nhập số điện thoại CMR mới.' };
  }
  if (!/^\d+$/.test(value)) {
    return { valid: false, value, error: 'Số điện thoại CMR chỉ được gồm chữ số.' };
  }
  return { valid: true, value, error: '' };
}

function deployParseStrictOptionalBool(val) {
  return typeof val === 'boolean' ? val : null;
}

/**
 * Chuẩn hóa thông tin hiển thị chỉ đọc cho 1 dòng trong bảng Số điện thoại User (get-contract-phone).
 */
export function describeDeploymentPhoneRow(phoneItem) {
  const item = phoneItem && typeof phoneItem === 'object' ? phoneItem : {};
  const type = ticketSafetyParseStrictInt(item.Type);
  const description = String(item.DescriptionVn ?? '').trim();
  const isCameraPhone = type === DEPLOYMENT_CAMERA_PHONE_TYPE;
  const label = description || (isCameraPhone ? 'Số ĐT CMR' : 'Chưa có mô tả');
  const typeTag = type !== null ? `Type=${type}` : 'Type=?';
  const tokenStr = typeof item.PhoneToken === 'string' ? item.PhoneToken.trim() : '';
  return {
    type,
    description,
    label,
    typeTag,
    isCameraPhone,
    hasPhoneToken: Boolean(tokenStr || (typeof item.PhoneToken === 'number' && item.PhoneToken > 0)),
  };
}

/**
 * Đánh giá điều kiện nền chỉ đọc cho dòng Số ĐT CMR (Type=96) từ bằng chứng khảo sát FOX-ERP.
 * Không thay thế kiểm tra nút bút sửa mdi-pencil trực tiếp trên FOX-ERP và không mở khóa ghi.
 */
export function evaluateDeploymentCameraPhoneReadiness({
  phones = [],
  summary = null,
  eContracts = [],
  eContractsLoaded = false,
  eContractsError = '',
  userInfo = null,
} = {}) {
  const phoneRows = Array.isArray(phones) ? phones.map((p) => describeDeploymentPhoneRow(p)) : [];
  const cmrRows = phoneRows.filter((p) => p.isCameraPhone);
  const cmrCount = cmrRows.length;
  const hasUniqueCmrRow = cmrCount === 1;
  const hasCmrPhoneToken = hasUniqueCmrRow && cmrRows[0].hasPhoneToken;

  const statusContract = ticketSafetyParseStrictInt(summary && summary.statusContract);
  const isNormalContract = statusContract === 1;
  const supId = ticketSafetyParseStrictInt(summary && summary.ticket && summary.ticket.supId);
  const hasSupId = supId !== null && supId > 0;

  const cleanErr = String(eContractsError || '').trim();
  const recs = Array.isArray(eContracts) ? eContracts : [];
  let eContractState = 'loading';
  if (cleanErr) {
    eContractState = 'error';
  } else if (eContractsLoaded === true) {
    if (recs.length === 0) {
      eContractState = 'empty';
    } else {
      const signedCount = recs.filter(
        (r) => String((r && r.State) || '').trim().toLowerCase() === 'signed'
      ).length;
      if (signedCount === recs.length) {
        eContractState = 'all_signed';
      } else if (signedCount > 0) {
        eContractState = 'partial_signed';
      } else {
        eContractState = 'not_signed';
      }
    }
  }

  const permissionUpdatePhone = deployParseStrictOptionalBool(
    userInfo && userInfo.canUpdateNumberPhone
  );

  const base = {
    cmrCount,
    hasUniqueCmrRow,
    hasCmrPhoneToken,
    statusContract,
    isNormalContract,
    eContractState,
    permissionUpdatePhone,
  };

  if (cmrCount > 1) {
    return {
      ...base,
      eligibleByObservedCriteria: false,
      statusCode: 'duplicate_cmr_row',
      statusLabel: 'Có nhiều hơn 1 dòng Type=96 (cần kiểm tra FOX-ERP)',
      hint: `Tìm thấy ${cmrCount} dòng Type=96 nên không xác định được dòng CMR duy nhất. Mở phiếu gốc FOX-ERP để kiểm tra nút bút sửa.`,
    };
  }

  if (cmrCount === 0) {
    return {
      ...base,
      eligibleByObservedCriteria: false,
      statusCode: 'no_cmr_row',
      statusLabel: 'Chưa có dòng Số ĐT CMR (Type=96)',
      hint: 'Bảng SĐT User hiện không có dòng Type=96 (thường gặp khi chưa ký/cập nhật dịch vụ Camera hoặc hợp đồng chưa phát sinh dòng CMR).',
    };
  }

  if (eContractState === 'error') {
    return {
      ...base,
      eligibleByObservedCriteria: false,
      statusCode: 'econtract_error',
      statusLabel: 'Lỗi tải Biên bản điện tử — chưa đủ dữ liệu kiểm tra',
      hint: 'Không đọc được danh sách Biên bản điện tử nên chưa xác minh được trạng thái BBĐT. Hãy bấm Tải lại hoặc mở phiếu gốc.',
    };
  }

  if (eContractState === 'loading') {
    return {
      ...base,
      eligibleByObservedCriteria: false,
      statusCode: 'loading',
      statusLabel: 'Đang kiểm tra Biên bản điện tử…',
      hint: 'Chờ tải xong Biên bản điện tử để đối chiếu trạng thái ký.',
    };
  }

  const missingReasons = [];
  if (!hasCmrPhoneToken) missingReasons.push('thiếu PhoneToken ở dòng Type=96');
  if (!isNormalContract) missingReasons.push('trạng thái hợp đồng chưa Bình thường (StatusContract=1)');
  if (!hasSupId) missingReasons.push('thiếu SupId phiếu hợp lệ');
  if (eContractState !== 'all_signed') {
    missingReasons.push(
      eContractState === 'empty'
        ? 'chưa có Biên bản điện tử'
        : 'Biên bản điện tử chưa ký đủ (Signed)'
    );
  }

  if (missingReasons.length > 0) {
    return {
      ...base,
      eligibleByObservedCriteria: false,
      statusCode: 'incomplete',
      statusLabel: 'Chưa đủ điều kiện nền sửa SĐT CMR',
      hint: `Còn thiếu: ${missingReasons.join('; ')}. (Kết quả kiểm tra trên app chỉ tham khảo theo mẫu đã khảo sát; nút Sửa SĐT CMR sẽ tự mở khi đủ điều kiện nền.)`,
    };
  }

  const permNote =
    permissionUpdatePhone === false
      ? ' Lưu ý: user/info báo IsUpdateNumberPhone=false (tham khảo, vẫn cần kiểm tra nút bút sửa trực tiếp trên FOX-ERP).'
      : permissionUpdatePhone === null
      ? ' Chưa có cờ IsUpdateNumberPhone từ user/info (tham khảo).'
      : ' Quyền tham khảo IsUpdateNumberPhone=true.';

  return {
    ...base,
    eligibleByObservedCriteria: true,
    statusCode: 'ready',
    statusLabel: 'Đủ điều kiện nền (Có thể sửa SĐT CMR)',
    hint: `Đã đủ 1 dòng Type=96 có token, HĐ Bình thường và BBĐT Signed.${permNote} Remote Inside không kiểm tra trực tiếp icon mdi-pencil trên DOM FOX-ERP nên máy chủ sẽ kiểm tra quyền cuối cùng; khi lưu app chỉ gửi 1 lần duy nhất (không retry), chờ 15 giây rồi gọi reveal-phone đọc lại đủ chữ số để xác nhận.`,
  };
}

export function canEditDeploymentCameraPhone(phoneItem, summary) {
  if (!phoneItem || !summary) return false;
  return (
    Number(phoneItem.Type) === DEPLOYMENT_CAMERA_PHONE_TYPE &&
    Boolean(phoneItem.PhoneToken) &&
    Number(summary.statusContract) === 1 &&
    Boolean(summary.ticket && summary.ticket.supId)
  );
}

export async function updateDeploymentCameraPhone({
  objId,
  supId,
  contract,
  expectedContract = '',
  hash = '',
  oldPhoneNumberToken,
  phoneNumber,
  grant = '',
  beforeDispatch = null,
  readbackDelayMs = 15000,
  forceDemo = false,
} = {}) {
  const check = validateCameraPhoneNumber(phoneNumber);
  if (!check.valid) {
    return { status: 'error', outcome: 'needs_info', mutationAttempted: false, message: check.error };
  }
  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      outcome: 'succeeded',
      mutationAttempted: true,
      verification: 'demo',
      phone: check.value,
      message: `Đã cập nhật SĐT CMR sang ${check.value} (mẫu mô phỏng).`,
    };
  }
  const cleanOldToken = String(oldPhoneNumberToken || '').trim();
  if (!cleanOldToken) {
    return {
      status: 'error',
      outcome: 'needs_info',
      reason: 'missing_old_phone_token',
      mutationAttempted: false,
      message: 'Thiếu token SĐT CMR hiện tại.',
    };
  }
  const preflight = await foxPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    hash,
    grant,
    actionLabel: 'Cập nhật SĐT CMR',
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);

  const preEc = await fetchDeploymentEContracts({ objId: numObjId, grant });
  if (preEc.status !== 'ok' || !preEc.hasValidList) {
    return {
      ...ticketSafetyBuildBlockedResult({
        status: preEc.status || 'error',
        reason: 'preflight_econtract_failed',
        message: preEc.message || 'Không kiểm tra được Biên bản điện tử trước khi sửa SĐT CMR.',
      }),
      ...(preEc.loginUrl ? { loginUrl: preEc.loginUrl } : {}),
    };
  }
  if (
    preEc.rows.length === 0 ||
    !preEc.rows.every((r) => String((r && r.State) || '').trim().toLowerCase() === 'signed')
  ) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      outcome: 'needs_info',
      reason: 'econtract_not_signed',
      message:
        preEc.rows.length === 0
          ? 'Hợp đồng chưa có Biên bản điện tử (BBĐT) nên chưa mở sửa SĐT CMR.'
          : 'Biên bản điện tử (BBĐT) chưa ở trạng thái Signed hoàn toàn nên đã chặn sửa SĐT CMR.',
    });
  }

  const prePhones = await fetchDeploymentPhones({
    contract: preflight.normContract,
    objId: numObjId,
    grant,
  });
  if (prePhones.status !== 'ok' || !prePhones.hasValidList) {
    return {
      ...ticketSafetyBuildBlockedResult({
        status: prePhones.status || 'error',
        reason: 'preflight_phones_failed',
        message: prePhones.message || 'Không kiểm tra được danh sách SĐT User trước khi sửa SĐT CMR.',
      }),
      ...(prePhones.loginUrl ? { loginUrl: prePhones.loginUrl } : {}),
    };
  }
  const preCmrRows = prePhones.rows.filter(
    (r) => r && ticketSafetyParseStrictInt(r.Type) === DEPLOYMENT_CAMERA_PHONE_TYPE
  );
  if (preCmrRows.length === 0) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'cmr_phone_not_found',
      message: 'Không tìm thấy dòng SĐT CMR (Type=96) trên hợp đồng.',
    });
  }
  if (preCmrRows.length > 1) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'ambiguous_cmr_phone',
      message: `Phát hiện ${preCmrRows.length} dòng SĐT CMR (Type=96); đã chặn để tránh sửa nhầm.`,
    });
  }
  const curCmrToken = String(preCmrRows[0].PhoneToken || '').trim();
  if (!curCmrToken || curCmrToken !== cleanOldToken) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'stale_cmr_phone_token',
      message: 'Token dòng SĐT CMR (Type=96) đã thay đổi hoặc không hợp lệ. Vui lòng tải lại trước khi sửa.',
    });
  }

  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Cập nhật SĐT CMR', {
    action: 'edit_cmr_phone',
    contract: preflight.normContract,
    objId: numObjId,
    supId: numSupId,
    oldPhoneNumberToken: cleanOldToken,
    phoneNumber: check.value,
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.updateCameraPhone,
    {
      ObjId: numObjId,
      SupId: numSupId,
      Contract: preflight.normContract,
      OldPhoneNumberToken: cleanOldToken,
      PhoneNumber: check.value,
    },
    { grant }
  );
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(res, 'Cập nhật SĐT CMR', check.value);
  }
  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Cập nhật SĐT CMR',
    'Không cập nhật được SĐT CMR.',
    { allowPositiveData: false, targetLabel: check.value }
  );
  if (ack.ack !== 'positive') return ack.result;

  const parsedDelay = ticketSafetyParseStrictInt(readbackDelayMs);
  const effectiveDelayMs =
    parsedDelay !== null && parsedDelay >= 0 && parsedDelay <= 30000 ? parsedDelay : 15000;
  if (effectiveDelayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, effectiveDelayMs));
  }

  const postPhones = await fetchDeploymentPhones({
    contract: preflight.normContract,
    objId: numObjId,
    grant,
  });
  if (postPhones.status !== 'ok' || !postPhones.hasValidList) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật SĐT CMR',
      'readback_failed',
      `Máy chủ đã nhận yêu cầu sửa SĐT CMR (${check.value}), nhưng không đọc lại được danh sách SĐT User sau khi chờ.`,
      check.value
    );
  }
  const postCmrRows = postPhones.rows.filter(
    (r) => r && ticketSafetyParseStrictInt(r.Type) === DEPLOYMENT_CAMERA_PHONE_TYPE
  );
  const postToken = postCmrRows.length === 1 ? String(postCmrRows[0].PhoneToken || '').trim() : '';
  if (!postToken) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật SĐT CMR',
      'readback_mismatch',
      'Máy chủ đã nhận yêu cầu sửa SĐT CMR, nhưng không tìm thấy duy nhất dòng Type=96 có PhoneToken khi đọc lại.',
      check.value
    );
  }

  const revRes = await revealDeploymentPhone({
    token: postToken,
    objId: numObjId,
    supId: numSupId,
    grant,
  });
  if (revRes.status !== 'ok') {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật SĐT CMR',
      'readback_reveal_failed',
      'Máy chủ đã nhận yêu cầu sửa SĐT CMR, nhưng không giải mã được SĐT mới để đối chiếu đủ chữ số.',
      check.value
    );
  }
  const revealedDigits = String(revRes.phone || '').trim().replace(/\D/g, '');
  if (revealedDigits !== check.value) {
    return ticketSafetyBuildUnknownResult(
      'Cập nhật SĐT CMR',
      'readback_mismatch',
      `Đã gửi đổi SĐT CMR nhưng số đọc lại (${revealedDigits || 'trống'}) chưa khớp ${check.value}. Không tự gửi lại, hãy mở phiếu gốc kiểm tra.`,
      check.value
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    rows: postPhones.rows,
    phone: revealedDigits,
    phoneToken: postToken,
    message: ack.message || `Đã cập nhật và đối chiếu SĐT CMR: ${revealedDigits}.`,
  };
}

export async function fetchDeploymentEContracts({ objId, grant = '', forceDemo = false } = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', hasValidList: true, rows: DEMO_RECORDS };
  }
  if (!ticketSafetyIsPositiveSafeInt(objId)) {
    return {
      status: 'error',
      hasValidList: false,
      reason: 'invalid_objid',
      message: 'Thiếu ObjId hợp lệ để tải Biên bản điện tử.',
    };
  }
  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.getEContractRecord,
    { ObjId: ticketSafetyParseStrictInt(objId) },
    { grant }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requirePositiveFlag: true,
    requireData: true,
    fallbackMessage: 'Không tải được Biên bản điện tử.',
  });
  if (!env.ok) {
    return {
      status: env.status,
      hasValidList: false,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  if (!Array.isArray(env.data)) {
    return {
      status: 'error',
      hasValidList: false,
      reason: 'invalid_econtract_schema',
      message: 'Danh sách Biên bản điện tử trả về không đúng định dạng mảng.',
    };
  }
  return { status: 'ok', mode: 'live', hasValidList: true, rows: env.data };
}

export async function signDeploymentEContract({
  objId,
  supId,
  contract = '',
  expectedContract = '',
  hash = '',
  guid,
  name,
  code,
  grant = '',
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  const cleanGuid = String(guid || '').trim();
  if (!isUserscriptEnv() || forceDemo) {
    return { status: 'ok', mode: 'demo', message: `Đã gửi yêu cầu ký biên bản ${code} (mẫu mô phỏng).` };
  }
  if (!cleanGuid) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      outcome: 'needs_info',
      reason: 'missing_guid',
      message: 'Ký BBĐT bị chặn: thiếu mã biên bản (Guid) hợp lệ.',
    });
  }
  const preflight = await foxPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    hash,
    grant,
    actionLabel: 'Ký biên bản điện tử',
  });
  if (!preflight.ok) return preflight;

  const preRecRead = await fetchDeploymentEContracts({ objId, grant });
  if (preRecRead.status !== 'ok' || !preRecRead.hasValidList) {
    return {
      ...ticketSafetyBuildBlockedResult({
        status: preRecRead.status || 'error',
        reason: 'preflight_econtract_failed',
        message: preRecRead.message || 'Không kiểm tra được danh sách BBĐT trước khi ký.',
      }),
      ...(preRecRead.loginUrl ? { loginUrl: preRecRead.loginUrl } : {}),
    };
  }
  const preMatches = preRecRead.rows.filter((r) => r && String(r.Guid || '').trim() === cleanGuid);
  if (preMatches.length !== 1) {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: preMatches.length > 1 ? 'ambiguous_econtract_guid' : 'econtract_guid_not_found',
      message:
        preMatches.length > 1
          ? `Phát hiện nhiều BBĐT trùng Guid ${cleanGuid}; đã chặn để tránh ký nhầm.`
          : `Không tìm thấy BBĐT có Guid ${cleanGuid} trên hợp đồng ${preflight.normContract}.`,
    });
  }
  const preState = String(preMatches[0].State || '').trim().toLowerCase();
  if (preState !== 'pending') {
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'econtract_not_pending',
      message: `BBĐT ${code || cleanGuid} hiện có trạng thái "${preMatches[0].State || 'trống'}", không ở trạng thái Pending để ký.`,
    });
  }

  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Ký biên bản điện tử', {
    action: 'sign_econtract',
    contract: preflight.normContract,
    objId: Number(objId),
    supId: Number(supId),
    guid: cleanGuid,
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.signEContract,
    {
      ObjId: Number(objId),
      SupId: Number(supId),
      EContractId: cleanGuid,
      EContractName: String(name || ''),
      EContractCode: String(code || ''),
    },
    { grant }
  );
  if (res.status !== 'ok') return ticketSafetyHandleHttpWriteFailure(res, 'Ký biên bản điện tử', code);
  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Ký biên bản điện tử',
    `Chưa ký được biên bản ${code}.`,
    { allowPositiveData: false, targetLabel: code }
  );
  if (ack.ack !== 'positive') return ack.result;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const [targetRead, recRead] = await Promise.all([
    foxReadAuthoritativeTicketSummary({
      contract: preflight.normContract,
      expectedObjId: numObjId,
      hash,
      selectedSupId: numSupId,
      grant,
    }),
    fetchDeploymentEContracts({ objId: numObjId, grant }),
  ]);
  if (!targetRead.ok || recRead.status !== 'ok' || !recRead.hasValidList) {
    return ticketSafetyBuildUnknownResult(
      'Ký biên bản điện tử',
      'readback_failed',
      `Máy chủ đã nhận yêu cầu ký biên bản ${code}, nhưng không đọc lại được ngữ cảnh phiếu và trạng thái BBĐT hợp lệ.`,
      code
    );
  }
  const matchedRecs = recRead.rows.filter(
    (r) => r && String(r.Guid || '').trim() === cleanGuid
  );
  if (matchedRecs.length !== 1) {
    return ticketSafetyBuildUnknownResult(
      'Ký biên bản điện tử',
      'readback_mismatch',
      `Máy chủ báo đã nhận lệnh ký ${code}, nhưng không tìm thấy duy nhất bản ghi Guid khớp khi đọc lại.`,
      code
    );
  }
  const recStateRaw = String(matchedRecs[0].State || '').trim();
  const isSignedState = recStateRaw.toLowerCase() === 'signed';
  if (!isSignedState) {
    return ticketSafetyBuildUnknownResult(
      'Ký biên bản điện tử',
      'readback_mismatch',
      `Máy chủ báo đã nhận lệnh ký ${code}, nhưng trạng thái BBĐT đọc lại (${recStateRaw || 'chưa rõ'}) chưa chuyển sang Signed.`,
      code
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    summary: targetRead.summary,
    rows: recRead.rows,
    message: ack.message || `Ký biên bản ${code} thành công.`,
  };
}

export async function syncDeploymentOnline({
  objId,
  supId,
  contract,
  expectedContract = '',
  hash = '',
  grant = '',
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Hệ thống ghi nhận đồng bộ thông tin Online thành công (mẫu mô phỏng).',
    };
  }
  const preflight = await foxPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    hash,
    grant,
    actionLabel: 'Đồng bộ Online',
  });
  if (!preflight.ok) return preflight;

  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Đồng bộ Online', {
    action: 'sync_online',
    contract: preflight.normContract,
    objId: Number(objId),
    supId: Number(supId),
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.syncOnline,
    {
      Contract: preflight.normContract,
      ObjId: Number(objId),
      SupId: Number(supId),
    },
    { grant }
  );
  if (res.status !== 'ok') return ticketSafetyHandleHttpWriteFailure(res, 'Đồng bộ Online', preflight.normContract);
  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Đồng bộ Online',
    'Đồng bộ thông tin Online chưa thành công.',
    { allowPositiveData: false, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  return ticketSafetyBuildUnknownResult(
    'Đồng bộ Online',
    'async_sync_recheck_required',
    'Máy chủ đã ghi nhận lệnh đồng bộ thông tin Online (thường mất 1–3 phút nên chưa có kết quả xác minh tức thì).',
    preflight.normContract
  );
}

export async function updateDeploymentConstruction({
  objId,
  supId,
  contract,
  expectedContract = '',
  hash = '',
  outDoorReUsed = 0,
  descriptionRD = '',
  reasonDelay = 0,
  grant = '',
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  const check = validateConstructionUpdate({ outDoorReUsed, descriptionRD });
  if (!check.valid) {
    return { status: 'error', outcome: 'needs_info', mutationAttempted: false, message: check.error };
  }
  const expectedReasonDelay =
    reasonDelay === null ||
    reasonDelay === undefined ||
    (typeof reasonDelay === 'string' && reasonDelay.trim() === '')
      ? 0
      : ticketSafetyParseStrictInt(reasonDelay);
  if (expectedReasonDelay === null || expectedReasonDelay < 0) {
    return {
      status: 'error',
      outcome: 'needs_info',
      mutationAttempted: false,
      message: 'Mã nguyên nhân trễ hạn không hợp lệ.',
    };
  }
  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Đã lưu thông tin thi công phiếu triển khai (mẫu mô phỏng).',
    };
  }
  const preflight = await foxPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    hash,
    grant,
    actionLabel: 'Lưu thông tin thi công',
  });
  if (!preflight.ok) return preflight;

  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Lưu thông tin thi công', {
    action: 'save_construction',
    contract: preflight.normContract,
    objId: Number(objId),
    supId: Number(supId),
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.updateDeploymentInfo,
    {
      ObjId: Number(objId),
      SupId: Number(supId),
      Contract: preflight.normContract,
      DescriptionRD: check.descriptionRD,
      ReasonDelay: expectedReasonDelay,
      OutDoorReUsed: check.outDoorReUsed,
    },
    { grant }
  );
  if (res.status !== 'ok') return ticketSafetyHandleHttpWriteFailure(res, 'Lưu thông tin thi công', preflight.normContract);
  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Lưu thông tin thi công',
    'Cập nhật thông tin thi công thất bại.',
    { allowPositiveData: false, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const readRes = await foxReadAuthoritativeTicketSummary({
    contract: preflight.normContract,
    expectedObjId: Number(objId),
    hash,
    selectedSupId: supId,
    grant,
  });
  if (!readRes.ok || !readRes.rawTicket || !readRes.ticket) {
    return ticketSafetyBuildUnknownResult(
      'Lưu thông tin thi công',
      'readback_failed',
      'Máy chủ đã nhận lệnh lưu thông tin thi công, nhưng không đọc lại được phiếu hợp lệ để xác minh.',
      preflight.normContract
    );
  }
  const rawTicket = readRes.rawTicket;
  const rawConstruc =
    rawTicket.ConstrucInfo && typeof rawTicket.ConstrucInfo === 'object' ? rawTicket.ConstrucInfo : null;
  const hasOutdoorField =
    Boolean(rawConstruc) && Object.prototype.hasOwnProperty.call(rawConstruc, 'OutDoorReUsed');
  const parsedOutdoor = hasOutdoorField ? ticketSafetyParseStrictInt(rawConstruc.OutDoorReUsed) : null;
  const hasReasonDelayField = Object.prototype.hasOwnProperty.call(rawTicket, 'ReasonDelay');
  const parsedReasonDelay = hasReasonDelayField
    ? ticketSafetyParseStrictInt(rawTicket.ReasonDelay)
    : null;
  const hasDescField = Object.prototype.hasOwnProperty.call(rawTicket, 'DescriptionRd');
  const descMatched =
    hasDescField &&
    (rawTicket.DescriptionRd === null
      ? check.descriptionRD === ''
      : typeof rawTicket.DescriptionRd === 'string' &&
        rawTicket.DescriptionRd.replace(/\s+/g, ' ').trim() === check.descriptionRD);
  const matched =
    parsedOutdoor !== null &&
    parsedOutdoor === check.outDoorReUsed &&
    parsedReasonDelay !== null &&
    parsedReasonDelay === expectedReasonDelay &&
    descMatched;
  if (!matched) {
    return ticketSafetyBuildUnknownResult(
      'Lưu thông tin thi công',
      'readback_mismatch',
      'Máy chủ báo đã lưu thông tin thi công, nhưng dữ liệu thô đọc lại thiếu hoặc chưa khớp giá trị vừa gửi.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    summary: readRes.summary,
    message: ack.message || 'Cập nhật thông tin thi công thành công.',
  };
}

export async function completeDeploymentTicket({
  objId,
  supId,
  contract = '',
  expectedContract = '',
  hash = '',
  outDoorReUsed = 0,
  descriptionRD = '',
  reasonDelay = 0,
  reasonHiFPT = 0,
  notCompleteWifi = 0,
  reasonUnuseCapLan = 0,
  grant = '',
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  const check = validateConstructionUpdate({ outDoorReUsed, descriptionRD });
  if (!check.valid) {
    return { status: 'error', outcome: 'needs_info', mutationAttempted: false, message: check.error };
  }
  const payload = buildCompletedPayload({
    objId,
    supId,
    outDoorReUsed: check.outDoorReUsed,
    descriptionRD: check.descriptionRD,
    reasonDelay,
    reasonHiFPT,
    notCompleteWifi,
    reasonUnuseCapLan,
  });

  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: 'Đã xác nhận hoàn tất phiếu triển khai (mẫu mô phỏng).',
      payload,
    };
  }

  const preflight = await foxPreflightAuthoritativeWrite({
    objId,
    supId,
    contract,
    expectedContract,
    hash,
    grant,
    actionLabel: 'Hoàn tất phiếu triển khai',
  });
  if (!preflight.ok) return preflight;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const curStatus = ticketSafetyParseStrictInt(
    preflight.preRead && preflight.preRead.rawTicket && preflight.preRead.rawTicket.Status
  );
  if (
    curStatus !== null &&
    [
      DEPLOYMENT_TICKET_STATUS.COMPLETED,
      DEPLOYMENT_TICKET_STATUS.NOT_CREATED,
      DEPLOYMENT_TICKET_STATUS.CANCELLED,
      DEPLOYMENT_TICKET_STATUS.DELETED,
      DEPLOYMENT_TICKET_STATUS.CANCELLED_WRONG_INFO,
      DEPLOYMENT_TICKET_STATUS.CUSTOMER_CANCELLED_CONTRACT,
    ].includes(curStatus)
  ) {
    const label = DEPLOYMENT_TICKET_STATUS_LABELS[curStatus] || String(curStatus);
    return ticketSafetyBuildBlockedResult({
      status: 'error',
      reason: 'terminal_status_blocked',
      message: `Phiếu triển khai đang ở trạng thái "${label}" (${curStatus}), không thể Hoàn tất thêm lần nữa.`,
    });
  }

  const dispatchCheck = ticketSafetyRunBeforeDispatch(
    beforeDispatch,
    'Hoàn tất phiếu triển khai',
    {
      action: 'complete',
      contract: preflight.normContract,
      objId: numObjId,
      supId: numSupId,
    }
  );
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.statusCompleted,
    { ...payload, ObjId: numObjId, SupId: numSupId },
    { grant }
  );
  if (res.status !== 'ok') {
    return ticketSafetyHandleHttpWriteFailure(
      res,
      'Hoàn tất phiếu triển khai',
      preflight.normContract
    );
  }

  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Hoàn tất phiếu triển khai',
    'FOX-ERP chưa cho hoàn tất phiếu triển khai.',
    { allowPositiveData: true, targetLabel: preflight.normContract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const readRes = await foxReadAuthoritativeTicketSummary({
    contract: preflight.normContract,
    expectedObjId: numObjId,
    hash,
    selectedSupId: numSupId,
    grant,
  });
  const afterStatus =
    readRes.ok && readRes.rawTicket
      ? ticketSafetyParseStrictInt(readRes.rawTicket.Status)
      : null;
  if (
    !readRes.ok ||
    !readRes.rawTicket ||
    !readRes.ticket ||
    afterStatus !== DEPLOYMENT_TICKET_STATUS.COMPLETED
  ) {
    return ticketSafetyBuildUnknownResult(
      'Hoàn tất phiếu triển khai',
      afterStatus === null ? 'readback_failed' : 'readback_mismatch',
      'Máy chủ đã nhận lệnh hoàn tất phiếu TK, nhưng trạng thái đọc lại chưa xác nhận Hoàn tất (1). Không tự gửi lại.',
      preflight.normContract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    summary: readRes.summary,
    message: ack.message || 'Hoàn tất phiếu triển khai thành công!',
  };
}

function normalizePartnerDataPayload(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    Partners: Array.isArray(src.Partners) ? src.Partners.map((p) => ({ ...p })) : [],
    Blocks: Array.isArray(src.Blocks) ? src.Blocks.map((b) => ({ ...b })) : [],
    Employees: Array.isArray(src.Employees) ? src.Employees.map((e) => ({ ...e })) : [],
  };
}

/**
 * Tai thong tin tai khoan, khu vuc & quyen IsAssign tren FOX-ERP (response tra truc tiep, khong boc Succeeded).
 */
export async function fetchDeploymentUserInfo({ grant = '', forceDemo = false } = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    const permDep = DEMO_USER_INFO.Permissions.Permission.Deployment;
    return {
      status: 'ok',
      mode: 'demo',
      userInfo: {
        userName: DEMO_USER_INFO.Info.UserName,
        locationId: DEMO_USER_INFO.Info.LocationId,
        subParentDesc: DEMO_USER_INFO.Info.SubParentDesc,
        locations: DEMO_USER_INFO.Permissions.Locations.map((l) => ({ ...l })),
        canAssign: Boolean(permDep.IsAssign),
        canTransferPartner: Boolean(permDep.IsTransferPartner),
        canUpdateNumberPhone: deployParseStrictOptionalBool(permDep.IsUpdateNumberPhone),
        canViewCustomerNumberPhone: deployParseStrictOptionalBool(permDep.IsViewCustomerNumberPhone),
        canRemoveCustomerNumberPhone: deployParseStrictOptionalBool(permDep.IsRemoveCustomerNumberPhone),
      },
    };
  }

  const res = await postFoxJson(DEPLOYMENT_ENDPOINTS.getUserInfo, null, { grant });
  if (res.status !== 'ok') return res;
  const raw = res.json || {};
  const info = raw.Info && typeof raw.Info === 'object' ? raw.Info : null;
  const perms = raw.Permissions && typeof raw.Permissions === 'object' ? raw.Permissions : null;
  if (!info && !perms) {
    return {
      status: 'error',
      message: raw.Message || 'Không tải được quyền phân tuyến người dùng.',
    };
  }
  const deployPerm =
    perms && perms.Permission && perms.Permission.Deployment ? perms.Permission.Deployment : {};
  const locations = perms && Array.isArray(perms.Locations) ? perms.Locations : [];
  return {
    status: 'ok',
    mode: 'live',
    userInfo: {
      userName: String((info && info.UserName) || '').trim(),
      locationId: Number((info && info.LocationId) || 0),
      subParentDesc: String((info && info.SubParentDesc) || '').trim(),
      locations,
      canAssign: deployPerm.IsAssign !== undefined ? Boolean(deployPerm.IsAssign) : null,
      canTransferPartner: Boolean(deployPerm.IsTransferPartner),
      canUpdateNumberPhone: deployParseStrictOptionalBool(deployPerm.IsUpdateNumberPhone),
      canViewCustomerNumberPhone: deployParseStrictOptionalBool(deployPerm.IsViewCustomerNumberPhone),
      canRemoveCustomerNumberPhone: deployParseStrictOptionalBool(deployPerm.IsRemoveCustomerNumberPhone),
    },
  };
}

/**
 * Tai danh sach Doi tac, Block/To va KTV theo LocationId.
 */
export async function fetchDeploymentPartnerData({
  locationId = 0,
  grant = '',
  forceDemo = false,
} = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      partnerData: normalizePartnerDataPayload(DEMO_PARTNER_DATA),
    };
  }

  const numLocationId = Number(locationId || 0);
  if (!Number.isInteger(numLocationId) || numLocationId <= 0) {
    return {
      status: 'error',
      message: 'Thiếu mã Tỉnh/Thành phố (LocationId) để tải danh sách KTV.',
    };
  }

  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.getPartnerData,
    { LocationId: numLocationId },
    { grant }
  );
  if (res.status !== 'ok') return res;
  if (!res.json.Succeeded || !res.json.Data) {
    return {
      status: 'error',
      message: res.json.Message || 'Không tải được danh sách Đối tác / Tổ / KTV.',
    };
  }
  return {
    status: 'ok',
    mode: 'live',
    partnerData: normalizePartnerDataPayload(res.json.Data),
  };
}

/**
 * Gui lenh Phan tuyen (Re-assign employee) cho phieu trien khai FOX-ERP.
 */
export async function reassignDeploymentEmployee({
  objId,
  supId,
  contract,
  expectedContract = '',
  hash = '',
  locationId,
  partnerData,
  partner,
  block,
  employee,
  reason,
  grant = '',
  beforeDispatch = null,
  forceDemo = false,
} = {}) {
  let preGuard = null;
  if (isUserscriptEnv() && !forceDemo) {
    preGuard = ticketSafetyValidateWriteContext({
      objId,
      supId,
      contract,
      expectedContract,
      actionLabel: 'Phân tuyến lại',
    });
    if (!preGuard.ok) return preGuard;
  }

  const check = validateAndBuildReassignPayload({
    objId,
    supId,
    contract,
    locationId,
    partnerData,
    partner,
    block,
    employee,
    reason,
  });
  if (!check.valid) {
    return { status: 'error', outcome: 'needs_info', mutationAttempted: false, message: check.error };
  }

  const blockName = String((block && block.SubName) || '').trim();

  if (!isUserscriptEnv() || forceDemo) {
    return {
      status: 'ok',
      mode: 'demo',
      message: `Phân tuyến thành công cho ${check.payload.EmpAccount} (mẫu mô phỏng).`,
      empCode: check.payload.EmpCode,
      empAccount: check.payload.EmpAccount,
      blockName,
      payload: check.payload,
    };
  }

  const srvCheck = await foxVerifyAuthoritativeServerTarget({
    contract: preGuard.normContract,
    objId,
    supId,
    hash,
    grant,
    actionLabel: 'Phân tuyến lại',
  });
  if (!srvCheck.ok) return srvCheck;

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const dispatchCheck = ticketSafetyRunBeforeDispatch(beforeDispatch, 'Phân tuyến lại', {
    action: 'reassign_emp',
    contract: check.payload.Contract,
    objId: numObjId,
    supId: numSupId,
  });
  if (!dispatchCheck.ok) return dispatchCheck;

  const res = await postFoxJson(DEPLOYMENT_ENDPOINTS.reAssignEmployee, check.payload, { grant });
  if (res.status !== 'ok') return ticketSafetyHandleHttpWriteFailure(res, 'Phân tuyến lại', check.payload.Contract);
  const ack = ticketSafetyEvaluateWriteAck(
    res.json,
    'Phân tuyến lại',
    'Phân tuyến không thành công.',
    { allowPositiveData: false, targetLabel: check.payload.Contract }
  );
  if (ack.ack !== 'positive') return ack.result;

  const [targetRead, empRead] = await Promise.all([
    foxReadAuthoritativeTicketSummary({
      contract: check.payload.Contract,
      expectedObjId: numObjId,
      hash,
      selectedSupId: numSupId,
      grant,
    }),
    fetchDeploymentAssignedEmps({ supId: numSupId, objId: numObjId, grant }),
  ]);
  if (
    !targetRead.ok ||
    empRead.status !== 'ok' ||
    !empRead.hasValidList ||
    empRead.mainCount !== 1 ||
    !empRead.mainEmp
  ) {
    return ticketSafetyBuildUnknownResult(
      'Phân tuyến lại',
      !targetRead.ok || empRead.status !== 'ok' ? 'readback_failed' : 'readback_mismatch',
      'Máy chủ đã nhận lệnh phân tuyến, nhưng không đọc lại được ngữ cảnh phiếu và duy nhất nhân sự chính trên phiếu để xác minh.',
      check.payload.Contract
    );
  }
  const srvAcc = String(empRead.mainEmp.account || '').trim().toLowerCase();
  const srvCode = String(empRead.mainEmp.code || '').trim().toLowerCase();
  const expAcc = check.payload.EmpAccount.toLowerCase();
  const expCode = check.payload.EmpCode.toLowerCase();
  if (!srvAcc || !srvCode || srvAcc !== expAcc || srvCode !== expCode) {
    return ticketSafetyBuildUnknownResult(
      'Phân tuyến lại',
      'readback_mismatch',
      `Máy chủ báo đã phân tuyến, nhưng nhân sự đọc lại chưa khớp ${check.payload.EmpAccount} (${check.payload.EmpCode}).`,
      check.payload.Contract
    );
  }

  return {
    status: 'ok',
    outcome: 'succeeded',
    mutationAttempted: true,
    verification: 'readback_matched',
    mode: 'live',
    message:
      ack.message || `Phân tuyến thành công cho ${check.payload.EmpAccount}!`,
    empCode: empRead.mainEmp.code,
    empAccount: empRead.mainEmp.account,
    mainEmp: empRead.mainEmp,
    supportEmps: empRead.supportEmps || [],
    summary: targetRead.summary,
    blockName,
    payload: check.payload,
  };
}

/**
 * Tai lai danh sach nhan vien dang duoc phan cong tren phieu sau khi phan tuyen.
 */
export async function fetchDeploymentAssignedEmps({
  supId,
  objId,
  grant = '',
  forceDemo = false,
} = {}) {
  if (!isUserscriptEnv() || forceDemo) {
    const demoRaw = [
      {
        EmpStatus: 1,
        EmpAccount: 'ktv.mau01',
        EmpName: 'KTV Mau 01',
        EmpPhone: '0900000002',
        Empcode: 'MAU0001',
      },
    ];
    return {
      status: 'ok',
      mode: 'demo',
      hasValidList: true,
      mainCount: 1,
      mainEmp: mapAssignedEmployee(demoRaw[0]),
      supportEmps: [],
      raw: demoRaw,
    };
  }

  if (!ticketSafetyIsPositiveSafeInt(supId) || !ticketSafetyIsPositiveSafeInt(objId)) {
    return {
      status: 'error',
      hasValidList: false,
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để tải lại nhân viên phân công.',
    };
  }
  const numSupId = ticketSafetyParseStrictInt(supId);
  const numObjId = ticketSafetyParseStrictInt(objId);

  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.getAssignmentEmp,
    { DeploymentId: numSupId, ContractId: numObjId },
    { grant }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requirePositiveFlag: true,
    requireData: true,
    fallbackMessage: 'Không tải lại được nhân viên phân công của phiếu.',
  });
  if (!env.ok) {
    return {
      status: env.status,
      hasValidList: false,
      reason: env.reason,
      message: env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  if (!Array.isArray(env.data)) {
    return {
      status: 'error',
      hasValidList: false,
      reason: 'invalid_emp_schema',
      message: 'Danh sách nhân viên phân công trả về không đúng định dạng mảng.',
    };
  }
  const rows = env.data;
  const mainRaws = rows.filter((e) => e && ticketSafetyParseStrictInt(e.EmpStatus) === 1);
  const supportRaws = rows.filter((e) => e && ticketSafetyParseStrictInt(e.EmpStatus) === 2);
  return {
    status: 'ok',
    mode: 'live',
    hasValidList: true,
    mainCount: mainRaws.length,
    mainEmp: mapAssignedEmployee(mainRaws[0] || null),
    supportEmps: supportRaws.map(mapAssignedEmployee).filter(Boolean),
    raw: rows,
  };
}

/**
 * Helper dùng chung đọc dữ liệu chỉ đọc TK FOX-ERP với kiểm tra hợp đồng/ID và phong bì fail-closed.
 */
async function foxReadDeploymentLookup({
  endpoint,
  body,
  objId,
  supId,
  contract = '',
  requireContract = false,
  requirePositiveFlag = true,
  requireData = false,
  grant = '',
  fallbackErr,
  demoData,
  mapData,
}) {
  if (requireContract && !normalizeContractId(contract || '')) {
    return {
      status: 'error',
      reason: 'invalid_contract',
      message: 'Thiếu mã hợp đồng hợp lệ để tra cứu dữ liệu phiếu triển khai.',
    };
  }
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ của phiếu triển khai.',
    };
  }
  if (!isUserscriptEnv()) {
    return {
      status: 'ok',
      mode: 'demo',
      data: mapData(demoData),
    };
  }
  const res = await postFoxJson(endpoint, body, { grant });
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
 * Đọc thuộc tính phiếu triển khai (VIP 24/7, tồn phiếu khác, tập điểm ảo, yêu cầu gấp).
 */
export async function fetchDeploymentAttributeInfo({ objId, supId, grant = '' } = {}) {
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getAttributeInfo,
    body: { ObjId: numObjId, SupId: numSupId },
    objId: numObjId,
    supId: numSupId,
    grant,
    fallbackErr: 'Không tải được thuộc tính phiếu triển khai.',
    demoData: {
      IsFakeGroupPoints: false,
      IsTicketOtherBacklogs: false,
      IsUrgentServiceRequest: false,
      IsVIP247: false,
      OrginGroupPoints: 'DEMO-GP-01',
      ServiceRequestTicketPriority: null,
    },
    mapData: (raw) => {
      const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
      return {
        isFakeGroupPoints: Boolean(d.IsFakeGroupPoints),
        isTicketOtherBacklogs: Boolean(d.IsTicketOtherBacklogs),
        isUrgentServiceRequest: Boolean(d.IsUrgentServiceRequest),
        isVip247: Boolean(d.IsVIP247),
        originGroupPoints: String(d.OrginGroupPoints || '').trim(),
        serviceRequestTicketPriority: d.ServiceRequestTicketPriority ?? null,
      };
    },
  });
}

/**
 * Đọc danh sách ghi chú triển khai trên phiếu TK.
 */
export async function fetchDeploymentTicketDiscussion({ objId, supId, grant = '' } = {}) {
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getTicketDiscussion,
    body: { ContractId: numObjId, DeploymentId: numSupId },
    objId: numObjId,
    supId: numSupId,
    grant,
    fallbackErr: 'Không tải được ghi chú triển khai.',
    demoData: {
      DeploymentNote: [
        {
          Code: 'TK',
          ChatContent: 'Kỹ thuật ghi nhận lịch triển khai (mô phỏng).',
          ChatLevel: 1,
          CreateAt: '2026-12-11 08:30:00',
          CreateBy: 'ktv.demo',
          Deparment: 'Đối tác TK',
          ObjId: 1001,
          SupId: 2001,
        },
      ],
    },
    mapData: (raw) => {
      const list = Array.isArray(raw)
        ? raw
        : raw && Array.isArray(raw.DeploymentNote)
        ? raw.DeploymentNote
        : [];
      return list
        .filter((it) => it && typeof it === 'object')
        .map((it) => ({
          chatContent: String(it.ChatContent || '').trim(),
          chatLevel: Number(it.ChatLevel ?? 0),
          code: String(it.Code || '').trim(),
          createAt: String(it.CreateAt || '').trim(),
          createBy: String(it.CreateBy || '').trim(),
          department: String(it.Deparment || it.Department || '').trim(),
        }));
    },
  });
}

/**
 * Đọc lịch sử hẹn triển khai (10 cột).
 */
export async function fetchDeploymentHistoryAppointment({ contract = '', objId, supId, grant = '' } = {}) {
  const cleanContract = normalizeContractId(contract || '');
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getHistoryAppointment,
    body: {
      Contract: cleanContract,
      ObjId: numObjId,
      SupId: numSupId,
      RequestFrom: DEPLOYMENT_REQUEST_FROM.DEFAULT,
    },
    objId: numObjId,
    supId: numSupId,
    contract: cleanContract,
    requireContract: true,
    grant,
    fallbackErr: 'Không tải được lịch sử hẹn triển khai.',
    demoData: [
      {
        Contract: cleanContract || 'DEMO000123',
        APPOINTMENTTIMES: 1,
        CreateDate: '2026-12-11 08:00',
        AppointmentDateBlue: '2026-12-11',
        TimeZoneBlue: '09:00-11:00',
        AccountBlue: 'cs.demo',
        AppointmentDateRed: '',
        TimeZoneRed: '',
        AccountRed: '',
        CauseName: 'Hẹn triển khai lần 1',
        Depart: 'Đối tác KV1',
        Notifications: 'Đã thông báo KH',
      },
    ],
    mapData: (raw) =>
      (Array.isArray(raw) ? raw : [])
        .filter((it) => it && typeof it === 'object')
        .map((it) => ({
          contract: String(it.Contract || '').trim(),
          appointmentTimes: Number(it.APPOINTMENTTIMES ?? 0),
          createDate: String(it.CreateDate || '').trim(),
          appointmentDateBlue: [it.TimeZoneBlue, it.AppointmentDateBlue].filter(Boolean).join(' • '),
          accountBlue: String(it.AccountBlue || '').trim(),
          appointmentDateRed: [it.TimeZoneRed, it.AppointmentDateRed].filter(Boolean).join(' • '),
          accountRed: String(it.AccountRed || '').trim(),
          causeName: String(it.CauseName || '').trim(),
          depart: String(it.Depart || it.DepartmentBlue || '').trim(),
          notifications: String(it.Notifications || '').trim(),
        })),
  });
}

/**
 * Đọc lịch sử nhận tuyến / nhả tuyến / check-in của phiếu triển khai (10 cột).
 */
export async function fetchDeploymentHistoryInOut({
  contract = '',
  objId,
  supId,
  status = 0,
  grant = '',
} = {}) {
  const cleanContract = normalizeContractId(contract || '');
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getHistoryInOut,
    body: {
      RequestFrom: DEPLOYMENT_REQUEST_FROM.DEFAULT,
      Contract: cleanContract,
      ObjId: numObjId,
      SupId: numSupId,
      TypeId: DEPLOYMENT_HISTORY_TYPE_ID,
      Status: Number(status ?? 0),
    },
    objId: numObjId,
    supId: numSupId,
    contract: cleanContract,
    requireContract: true,
    grant,
    fallbackErr: 'Không tải được lịch sử phân công / nhận nhả tuyến.',
    demoData: [
      {
        Contract: cleanContract || 'DEMO000123',
        AssignDate: '2026-12-11 08:15',
        ReleaseInDate: '2026-12-11 08:20',
        ReleaseInDateNo: '',
        ReleaseOutDate: '',
        CheckInDateReal: '2026-12-11 08:45',
        CauseCheckInName: '',
        ReleaseOutCause: '',
        AccountEMP: 'ktv.demo',
        EmpPhone: '0900000001',
      },
    ],
    mapData: (raw) =>
      (Array.isArray(raw) ? raw : [])
        .filter((it) => it && typeof it === 'object')
        .map((it) => ({
          contract: String(it.Contract || '').trim(),
          assignDate: String(it.AssignDate || '').trim(),
          releaseInDate: String(it.ReleaseInDate || '').trim(),
          releaseInDateNo: String(it.ReleaseInDateNo || '').trim(),
          releaseOutDate: String(it.ReleaseOutDate || '').trim(),
          checkInDateReal: String(it.CheckInDateReal || '').trim(),
          causeCheckInName: String(it.CauseCheckInName || '').trim(),
          releaseOutCause: String(it.ReleaseOutCause || '').trim(),
          accountEmp: String(it.AccountEMP || '').trim(),
          empPhone: String(it.EmpPhone || '').trim(),
        })),
  });
}

/**
 * Đọc lịch sử thao tác trên phiếu thi công (6 cột).
 */
export async function fetchDeploymentHistoryActivity({ objId, supId, grant = '' } = {}) {
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getHistoryActivity,
    body: { ContractId: numObjId, DeploymentId: numSupId },
    objId: numObjId,
    supId: numSupId,
    grant,
    fallbackErr: 'Không tải được lịch sử thao tác trên phiếu.',
    demoData: [
      {
        CreateDate: '2026-12-11 08:25:00',
        Description: 'Nhận tuyến phiếu triển khai',
        RequestFromName: 'MobiSale / FOX-ERP',
        CreateBy: 'ktv.demo',
        ActivityStatus: 'Thành công',
        ActivityReasonUnsuccess: '',
        Status: 97,
        OldStatus: 98,
      },
    ],
    mapData: (raw) =>
      (Array.isArray(raw) ? raw : [])
        .filter((it) => it && typeof it === 'object')
        .map((it) => ({
          createDate: String(it.CreateDate || '').trim(),
          description: String(it.Description || '').trim(),
          requestFromName: String(it.RequestFromName || '').trim(),
          createBy: String(it.CreateBy || '').trim(),
          activityStatus: String(it.ActivityStatus || '').trim(),
          activityReasonUnsuccess: String(it.ActivityReasonUnsuccess || '').trim(),
        })),
  });
}

/**
 * Đọc lịch sử chuyển chờ xác minh / chuyển thi công / hủy thi công (hỗ trợ Data: null và chính tả Tranfer của backend).
 */
export async function fetchDeploymentHistoryReturnResult({ objId, supId, grant = '' } = {}) {
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getHistoryReturnResult,
    body: { ObjId: numObjId, SupId: numSupId },
    objId: numObjId,
    supId: numSupId,
    grant,
    fallbackErr: 'Không tải được lịch sử chuyển chờ xác minh.',
    demoData: null,
    mapData: (raw) =>
      (Array.isArray(raw) ? raw : [])
        .filter((it) => it && typeof it === 'object')
        .map((it) => ({
          accountNotOk: String(it.AccountNotOk || '').trim(),
          returnDate: String(it.ReturnDate || '').trim(),
          departmentName: String(it.DepartmentName || '').trim(),
          returnCause: String(it.ReturnCause || '').trim(),
          causeDescription: String(it.CauseDescription || '').trim(),
          accountTransfer: String(it.AccountTranfer || '').trim(),
          transferDate: String(it.TranferDate || '').trim(),
          transferReason: it.AccountTranfer ? String(it.ReasonCancel || '—').trim() : '—',
          accountCancel: String(it.AccountCancel || '').trim(),
          cancelDate: String(it.CancelDate || '').trim(),
          cancelReason: it.AccountCancel ? String(it.ReasonCancel || '—').trim() : '—',
        })),
  });
}

/**
 * Đọc lịch sử vật tư theo đơn hàng / dịch vụ trên phiếu triển khai (7 cột).
 */
export async function fetchDeploymentEquipmentHistory({ objId, supId, grant = '' } = {}) {
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getEquipmentHistory,
    body: { ObjId: numObjId, SupId: numSupId },
    objId: numObjId,
    supId: numSupId,
    grant,
    fallbackErr: 'Không tải được lịch sử vật tư.',
    demoData: [
      {
        OrderCode: 'ORD-DEMO-01',
        RegCode: 'REG-DEMO-01',
        ServiceName: 'Internet',
        Packages: 'Giga',
        Equipments: [
          {
            EquipmentName: 'ONT Wi-Fi 6 Demo',
            Quantity: 1,
            ReasonDesc: 'Đẩy vật tư triển khai',
            HandOverStatus: 'Đã giao',
            FromSource: 'Kho đối tác',
            CreateDate: '2026-12-11 08:10',
            CreateBy: 'system',
            CreateEmail: 'demo@example.invalid',
            Mac: 'AA:BB:CC:00:00:01',
            UnitName: 'Cái',
          },
        ],
      },
    ],
    mapData: (raw) =>
      (Array.isArray(raw) ? raw : [])
        .filter((grp) => grp && typeof grp === 'object')
        .map((grp) => ({
          orderCode: String(grp.OrderCode || '').trim(),
          regCode: String(grp.RegCode || '').trim(),
          serviceName: String(grp.ServiceName || '').trim(),
          packages: String(grp.Packages || '').trim(),
          equipments: (Array.isArray(grp.Equipments) ? grp.Equipments : [])
            .filter((eq) => eq && typeof eq === 'object')
            .map((eq) => ({
              equipmentName: String(eq.EquipmentName || '').trim(),
              quantity: Number(eq.Quantity ?? 0),
              unitName: String(eq.UnitName || '').trim(),
              statusText: String(eq.ReasonDesc || eq.HandOverStatus || '').trim(),
              fromSource: String(eq.FromSource || '').trim(),
              createDate: String(eq.CreateDate || '').trim(),
              createBy: String(eq.CreateBy || '').trim(),
              createEmail: String(eq.CreateEmail || '').trim(),
              mac: String(eq.Mac || '').trim(),
            })),
        })),
  });
}

/**
 * Đọc danh sách MAC tạm ứng (chỉ đọc).
 */
export async function fetchDeploymentEquipmentDebtMac({
  accountEmp = '',
  locationId = 0,
  objId,
  supId,
  grant = '',
} = {}) {
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getEquipmentDebtMac,
    body: {
      AccountEmp: String(accountEmp || '').trim(),
      LocationId: Number(locationId || 0),
      ObjId: numObjId,
      SupId: numSupId,
      RequestFrom: DEPLOYMENT_REQUEST_FROM.INSIDE,
    },
    objId: numObjId,
    supId: numSupId,
    grant,
    fallbackErr: 'Không tải được danh sách MAC tạm ứng.',
    demoData: {
      MacPartners: [
        {
          EquipmentName: 'ONT Demo MAC',
          Mac: '00:11:22:33:44:55',
          DeviceStatus: 1,
          AccountEmp: 'ktv.demo',
        },
      ],
      MacUseds: [],
    },
    mapData: (raw) => {
      const d = raw && typeof raw === 'object' ? raw : {};
      const mapRow = (r) => ({
        mac: String((r && r.Mac) || '').trim(),
        equipmentName: String((r && r.EquipmentName) || '').trim(),
        deviceStatus: Number((r && r.DeviceStatus) ?? 0),
        accountEmp: String((r && r.AccountEmp) || '').trim(),
      });
      return {
        macPartners: (Array.isArray(d.MacPartners) ? d.MacPartners : []).map(mapRow),
        macUseds: (Array.isArray(d.MacUseds) ? d.MacUseds : []).map(mapRow),
      };
    },
  });
}

/**
 * Đọc danh sách vật tư nợ / tạm ứng của KTV trên phiếu triển khai (3 cột).
 */
export async function fetchDeploymentDebtEquipmentInfo({
  objId,
  supId,
  insideAccount = '',
  grant = '',
} = {}) {
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getDebtEquipmentInfo,
    body: {
      ObjId: numObjId,
      SupId: numSupId,
      InsideAccount: String(insideAccount || '').trim(),
    },
    objId: numObjId,
    supId: numSupId,
    grant,
    fallbackErr: 'Không tải được danh sách vật tư nợ.',
    demoData: {
      Equipments: [
        { EquipmentName: 'Dây LAN Cat5e (Demo)', UnitName: 'Mét', Quantity: 20, IsMAC: 0 },
      ],
      EquipmentMacs: [],
    },
    mapData: (raw) => {
      const d = raw && typeof raw === 'object' ? raw : {};
      const mapEq = (r) => ({
        equipmentName: String((r && r.EquipmentName) || '').trim(),
        unitName: String((r && r.UnitName) || '').trim(),
        quantity: Number((r && r.Quantity) ?? 0),
        statusEq: String((r && r.StatusEQ) ?? '').trim(),
        isMac: Number((r && r.IsMAC) ?? 0) === 1,
      });
      return {
        equipments: (Array.isArray(d.Equipments) ? d.Equipments : []).map(mapEq),
        equipmentMacs: (Array.isArray(d.EquipmentMacs) ? d.EquipmentMacs : []).map(mapEq),
      };
    },
  });
}

/**
 * Đọc thông tin hoàn ứng vật tư & hoàn ứng bù (xử lý Data: null sạch).
 */
export async function fetchDeploymentEquipmentReimbursement({ objId, supId, grant = '' } = {}) {
  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  return foxReadDeploymentLookup({
    endpoint: DEPLOYMENT_ENDPOINTS.getEquipmentReimbursement,
    body: { ObjId: numObjId, SupId: numSupId },
    objId: numObjId,
    supId: numSupId,
    grant,
    fallbackErr: 'Không tải được thông tin hoàn ứng vật tư.',
    demoData: null,
    mapData: (raw) => {
      const d = raw && typeof raw === 'object' ? raw : {};
      const infoRaw = Array.isArray(d.ReimbursementInfo)
        ? d.ReimbursementInfo
        : d.ReimbursementInfo && typeof d.ReimbursementInfo === 'object'
        ? [d.ReimbursementInfo]
        : [];
      const implRaw = Array.isArray(d.ReimbursementImplementInfo)
        ? d.ReimbursementImplementInfo
        : [];
      return {
        reimbursementInfo: infoRaw.filter(Boolean).map((it) => ({
          importId: String(it.ImportId || '').trim(),
          statusImp: Number(it.StatusIMP ?? 0),
          statusImpDesc: String(it.StatusImpDesc || '').trim(),
          infDivname: String(it.InfDivname || '').trim(),
          accImport: String(it.AccImport || '').trim(),
          dateImport: String(it.DateImport || '').trim(),
          accAcceptance: String(it.AccAcceptance || '-').trim(),
          dateAcceptance: String(it.DateAcceptance || '-').trim(),
        })),
        reimbursementImplementInfo: implRaw.filter(Boolean).map((it) => ({
          importId: String(it.ImportId || '').trim(),
          exceptType: Number(it.ExceptType ?? 0),
          exceptName:
            Number(it.ExceptType) === 1
              ? 'Tăng VT hoàn ứng - Giảm nợ'
              : 'Giảm VT hoàn ứng - Tăng nợ',
          accImport: String(it.AccImport || '').trim(),
          dateImport: String(it.DateImport || '').trim(),
          infDivname: String(it.InfDivname || '').trim(),
          listEquipment: (Array.isArray(it.ListEquipment) ? it.ListEquipment : [])
            .filter((eq) => eq && typeof eq === 'object')
            .map((eq) => ({
              name: String(eq.Name || '').trim(),
              quantity: Number(eq.Quantity ?? 0),
            })),
        })),
      };
    },
  });
}

/**
 * Đọc thông tin Đội trưởng / Điều hành của phiếu triển khai (chỉ đọc, Data là object).
 */
export async function fetchDeploymentOperatingInfo({
  contract = '',
  objId,
  supId,
  status,
  grant = '',
} = {}) {
  const cleanContract = normalizeContractId(contract || '');
  if (!cleanContract) {
    return {
      status: 'error',
      reason: 'invalid_contract',
      message: 'Thiếu mã hợp đồng hợp lệ để tra cứu Đội trưởng.',
    };
  }
  if (!ticketSafetyIsPositiveSafeInt(objId) || !ticketSafetyIsPositiveSafeInt(supId)) {
    return {
      status: 'error',
      reason: 'invalid_target_ids',
      message: 'Thiếu ObjId hoặc SupId hợp lệ để tra cứu Đội trưởng.',
    };
  }
  const numStatus = ticketSafetyParseStrictInt(status);
  if (numStatus === null) {
    return {
      status: 'error',
      reason: 'invalid_ticket_status',
      message: 'Thiếu trạng thái phiếu hợp lệ để tra cứu Đội trưởng.',
    };
  }
  if (!isUserscriptEnv()) {
    return {
      status: 'ok',
      mode: 'demo',
      data: [
        {
          name: 'Đội trưởng TK (Mẫu)',
          insideAccount: 'dt.tk.demo',
          insideEmail: 'dt.tk.demo@fpt.com',
          empPhone: '0900000010',
        },
      ],
    };
  }

  const numObjId = ticketSafetyParseStrictInt(objId);
  const numSupId = ticketSafetyParseStrictInt(supId);
  const res = await postFoxJson(
    DEPLOYMENT_ENDPOINTS.getOperatingInfo,
    {
      RequestFrom: DEPLOYMENT_REQUEST_FROM.DEFAULT,
      Contract: cleanContract,
      ObjId: numObjId,
      SupId: numSupId,
      TypeId: DEPLOYMENT_HISTORY_TYPE_ID,
      Status: numStatus,
    },
    { grant }
  );
  const env = ticketSafetyEvaluateReadEnvelope(res, {
    requirePositiveFlag: true,
    requireData: true,
    fallbackMessage: 'Không tải được thông tin Đội trưởng triển khai.',
  });
  if (!env.ok || !env.json || env.json.Succeeded !== true) {
    return {
      status: env.ok ? 'error' : env.status,
      reason: env.ok ? 'missing_succeeded_flag' : env.reason,
      message: env.ok ? 'Không tải được thông tin Đội trưởng triển khai.' : env.message,
      ...(env.loginUrl ? { loginUrl: env.loginUrl } : {}),
    };
  }
  const check = ticketSafetyNormalizeOperatingInfo(env.data, 'Đội trưởng triển khai');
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
