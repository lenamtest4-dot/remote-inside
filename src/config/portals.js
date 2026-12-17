/**
 * Cau hinh 5 cong noi bo FPT va cac thao tac chuan hoa Ma Hop Dong.
 */

export const PORTAL_ORDER = ['inside', 'port', 'recall', 'radius', 'camera'];

const PORT_OIDC_LOGIN_URL =
  'https://iam.fpt.net/auth/realms/fpt/protocol/openid-connect/auth?client_id=mvc-port&response_type=code&redirect_uri=http%3A%2F%2Fport.fpt.net%2FLoginPage.aspx&prompt=login';

export const IAM_SSO_TARGETS = [
  { id: 'inside', portalId: 'inside', label: 'Inside', url: 'http://inside.fpt.net/default.asp' },
  { id: 'partner', portalId: 'inside', label: 'Partner', url: 'http://partner.fpt.net/pt-portal/monitor' },
  { id: 'fox_erp', portalId: 'inside', label: 'FOX-ERP', url: 'https://fox-erp.fpt.net/app/tkbt/tk/ticket' },
  {
    id: 'port',
    portalId: 'port',
    label: 'Port (FTTH NEW)',
    url: 'http://port.fpt.net/',
    loginUrl: PORT_OIDC_LOGIN_URL,
  },
  { id: 'recall', portalId: 'recall', label: 'Vật tư', url: 'https://nextgen.fpt.net/resource/recall' },
  { id: 'radius', portalId: 'radius', label: 'Radius', url: 'http://radius-portal.fpt.net/networkConnection' },
];

export const PORTALS = {
  inside: {
    id: 'inside',
    label: 'Inside',
    fullName: 'inside.fpt.net',
    url: 'http://inside.fpt.net/default.asp',
    hosts: ['inside.fpt.net', 'mvc.inside.fpt.net', 'fox-erp.fpt.net', 'partner.fpt.net'],
    sessionReset: {
      hosts: ['inside.fpt.net', 'mvc.inside.fpt.net', 'fox-erp.fpt.net', 'partner.fpt.net'],
      sharedPrefixes: [],
      sharedNames: [],
    },
    iamSso: true,
    status: 'priority',
    statusLabel: 'Đủ 8 lệnh',
    description:
      'Tra thông tin HĐ, Phiếu triển khai, Phiếu bảo trì & Chuyển Cloud Camera, Reset MAC Modem/Box, Kill Session, Clear OSP, ByPass.',
    actions: [
      {
        id: 'lookup',
        label: 'Tra thông tin HĐ',
        description: 'Xem nhanh trạng thái thuê bao, MAC, phiên kết nối và OSP.',
        kind: 'primary',
        requiresConfirm: false,
      },
      {
        id: 'deploy_ticket',
        label: 'Phiếu triển khai',
        description:
          'Mở phiếu triển khai FOX-ERP: Clear MAC vật tư, Hoàn tất phiếu, SĐT User, Biên bản ĐT, Cập nhật Online.',
        kind: 'primary',
        requiresConfirm: true,
        requiresContract: false,
        confirmNote:
          'Tra cứu và thao tác trực tiếp trên phiếu triển khai FOX-ERP của hợp đồng.',
      },
      {
        id: 'maint_ticket',
        label: 'Phiếu bảo trì',
        description:
          'Mở phiếu bảo trì FOX-ERP: Điều chỉnh vật tư, Chuyển Cloud Camera (Partner 1 chạm), Nguyên nhân lỗi, Ghi chú và Đóng phiếu.',
        kind: 'primary',
        requiresConfirm: true,
        requiresContract: false,
        confirmNote:
          'Tra cứu và thao tác trực tiếp trên phiếu bảo trì FOX-ERP (kèm nút mở nhanh Chuyển Cloud trên Partner).',
      },
      {
        id: 'bypass',
        label: 'ByPass',
        description: 'Tra cứu, thêm mới hoặc cập nhật tình trạng Gông / Bỏ gông trên CheckList ByPass.',
        kind: 'danger',
        requiresConfirm: true,
        requiresContract: false,
        confirmNote:
          'Kiểm tra đúng Số HĐ / Tập điểm, Email NV kỹ thuật, Tình trạng và Lý do ByPass trước khi lưu.',
      },
      {
        id: 'reset_mac',
        label: 'Reset MAC Modem',
        description: 'Xem MAC Modem đang chạy của hợp đồng, xóa trắng hoặc đổi MAC mới.',
        kind: 'danger',
        requiresConfirm: true,
        confirmNote: 'Kiểm tra MAC Modem đang chạy trước khi xóa trắng hoặc cập nhật MAC mới.',
      },
      {
        id: 'reset_mac_box',
        label: 'Reset MAC Box',
        description: 'Xem danh sách MAC Box, thay thế MAC mới (12/16 ký tự) và xem lịch sử Reset MAC.',
        kind: 'danger',
        requiresConfirm: true,
        confirmNote: 'Chọn đúng MAC Box cần thay thế trên hợp đồng và nhập MAC Box mới.',
      },
      {
        id: 'kill_session',
        label: 'Kill Session',
        description: 'Ngắt phiên PPPoE/kết nối hiện tại để thiết bị quay lại phiên mới.',
        kind: 'danger',
        requiresConfirm: true,
        confirmNote: 'Khách hàng có thể mất mạng vài giây trong lúc thiết bị kết nối lại.',
      },
      {
        id: 'clear_osp',
        label: 'Clear OSP',
        description: 'Xem Thông số kết nối (OLT/Port của HĐ) và chạy Clear Serial trên MonitorOLT.',
        kind: 'danger',
        requiresConfirm: true,
        requiresContract: false,
        confirmNote: 'Chọn đúng POP OLT và Port cần Clear Serial trước khi xác nhận.',
      },
    ],
  },
  port: {
    id: 'port',
    label: 'Port',
    fullName: 'port.fpt.net',
    url: 'http://port.fpt.net/',
    loginUrl: PORT_OIDC_LOGIN_URL,
    sessionCheckUrl: 'http://mvcport.fpt.net/ftth_newport/contract/index',
    hosts: ['port.fpt.net', 'mvcport.fpt.net'],
    sessionReset: {
      hosts: ['port.fpt.net', 'mvcport.fpt.net'],
      sharedPrefixes: ['MVCPORT_', 'PORT_'],
      sharedNames: ['.ASPXAUTH'],
    },
    iamSso: true,
    status: 'priority',
    statusLabel: 'Đủ 3 lệnh',
    description: 'FTTH NEW: Xem Port hiện tại, Lịch sử Port, Cấp/Đổi mới và Thu hồi Port.',
    actions: [
      {
        id: 'lookup_port',
        label: 'Xem Port hiện tại',
        description: 'Tra thông tin hợp đồng, Tập điểm / Port, TSTC và trạng thái trên FTTH NEW.',
        kind: 'primary',
        requiresConfirm: false,
      },
      {
        id: 'assign_port',
        label: 'Cấp / Đổi Port',
        description: 'Cấp mới hoặc đổi Tập điểm / Port còn trống và xem Lịch sử Port.',
        kind: 'danger',
        requiresConfirm: true,
        confirmNote: 'Chọn đúng Vùng, POP, Hộp đấu nối và Port còn trống trước khi xác nhận.',
      },
      {
        id: 'release_port',
        label: 'Thu hồi Port',
        description: 'Chuyển trạng thái hợp đồng FTTH NEW sang Đã thu hồi port.',
        kind: 'danger',
        requiresConfirm: true,
        confirmNote: 'Thu hồi Port sẽ chuyển tình trạng sang Đã thu hồi port trên mvcport.fpt.net.',
      },
    ],
  },
  camera: {
    id: 'camera',
    label: 'Camera',
    fullName: 'fli-mngt.fcam.vn',
    url: 'https://fli-mngt.fcam.vn/',
    hosts: ['fli-mngt.fcam.vn'],
    iamSso: false,
    locked: true,
    status: 'planned',
    statusLabel: 'Tạm khóa',
    description: 'Chưa có dữ liệu thao tác — tạm khóa.',
    actions: [
      {
        id: 'check_camera',
        label: 'Kiểm tra lỗi Camera',
        description: 'Xem tình trạng kết nối và cảnh báo lỗi Camera của hợp đồng.',
        kind: 'primary',
        requiresConfirm: false,
      },
      {
        id: 'reboot_camera',
        label: 'Khởi động lại Camera',
        description: 'Gửi lệnh khởi động lại thiết bị Camera từ xa.',
        kind: 'danger',
        requiresConfirm: true,
        confirmNote: 'Thiết bị Camera sẽ tạm ngắt hình trong lúc khởi động lại.',
      },
    ],
  },
  recall: {
    id: 'recall',
    label: 'Vật tư',
    fullName: 'nextgen.fpt.net/resource/recall',
    url: 'https://nextgen.fpt.net/resource/recall',
    hosts: ['nextgen.fpt.net'],
    sessionReset: {
      hosts: ['nextgen.fpt.net'],
      switchAccountHosts: ['nextgen.fpt.net', 'fox-erp.fpt.net'],
      sharedPrefixes: [],
      sharedNames: [],
    },
    iamSso: true,
    status: 'priority',
    statusLabel: 'Thu hồi & Tồn nợ',
    description:
      'NextGen & Partner Vật tư: Phiếu thu hồi, tra cứu vật tư tạm ứng KTV (Mới/TSD/Chờ hoàn ứng/MAC) và tồn nợ theo KTV.',
    actions: [
      {
        id: 'manage_recall',
        label: 'Phiếu thu hồi vật tư',
        description:
          'Mở bảng thao tác: xem vật tư, thêm thiết bị / TB phụ, bấm sửa trực tiếp, tạo phiếu mới (+) và gửi ghi chú.',
        kind: 'primary',
        requiresConfirm: true,
        requiresContract: false,
        confirmNote: 'Đọc và thao tác trực tiếp trên trang chi tiết phiếu thu hồi NextGen.',
      },
      {
        id: 'partner_equipment_debt',
        label: 'Vật tư tạm ứng (Mới/TSD/HƯ)',
        description:
          'Xem chi tiết vật tư KTV đang tạm ứng trên Partner: phân biệt Hàng mới, Hàng tái sử dụng, Khả dụng / Chờ hoàn ứng, MAC và Hợp đồng.',
        kind: 'primary',
        requiresConfirm: true,
        requiresContract: false,
        confirmNote:
          'Đọc trực tiếp danh sách vật tư tạm ứng theo KTV từ Partner Portal (chỉ đọc 100%, không cần mở NextGen).',
      },
      {
        id: 'equipment_debt',
        label: 'Tồn nợ vật tư (KTV)',
        description:
          'Chọn vật tư để xem danh sách KTV đang giữ (tự lọc bỏ tồn = 0) và tổng tồn trên Báo cáo nợ.',
        kind: 'primary',
        requiresConfirm: true,
        requiresContract: false,
        confirmNote:
          'Tự động gom toàn bộ trang Báo cáo tồn công nợ theo NV và lọc theo từng vật tư.',
      },
      {
        id: 'lookup_recall',
        label: 'Tóm tắt thu hồi',
        description:
          'Xem nhanh số lượng vật tư đã nhập kho và vật tư sửa được của hợp đồng đang mở.',
        kind: 'primary',
        requiresConfirm: false,
        requiresContract: false,
      },
    ],
  },
  radius: {
    id: 'radius',
    label: 'Radius',
    fullName: 'radius-portal.fpt.net',
    url: 'http://radius-portal.fpt.net/networkConnection',
    hosts: ['radius-portal.fpt.net'],
    sessionReset: {
      hosts: ['radius-portal.fpt.net'],
      sharedPrefixes: ['accesstoken_iam_radius'],
      sharedNames: [],
    },
    iamSso: true,
    status: 'priority',
    statusLabel: 'IPNAT & IPv6',
    description:
      'Radius Portal: Tra cứu thông số kết nối, chỉnh Tình trạng NAT (IPNAT), IPv6 và Kill Session.',
    actions: [
      {
        id: 'edit_radius',
        label: 'Chỉnh IPNAT & IPv6',
        description:
          'Tra cứu hợp đồng và cập nhật Tình trạng NAT, IPv6 Status cùng tùy chọn Kill Session.',
        kind: 'primary',
        requiresConfirm: true,
        confirmNote:
          'Chỉnh Tình trạng NAT, IPv6 Status và Kill Session trực tiếp trên Radius Portal.',
      },
      {
        id: 'check_radius',
        label: 'Kiểm tra kết nối',
        description: 'Xem cấu hình IPNAT, IPv6 hiện tại trên Radius Portal.',
        kind: 'primary',
        requiresConfirm: false,
      },
      {
        id: 'remove_ipnat',
        label: 'Bỏ IPNAT (ByPass)',
        description: 'Mở nhanh chế độ ByPass NAT (5) và điền sẵn ghi chú không dấu.',
        kind: 'danger',
        requiresConfirm: true,
        confirmNote:
          'Mở sẵn chế độ ByPass NAT để kiểm tra ghi chú không dấu và xác nhận lưu trên Radius.',
      },
      {
        id: 'remove_ipv6',
        label: 'Bỏ IPv6 (Deactivate)',
        description: 'Mở nhanh chế độ tắt IPv6 (Deactivate) và điền sẵn ghi chú không dấu.',
        kind: 'danger',
        requiresConfirm: true,
        confirmNote:
          'Mở sẵn chế độ Deactivate IPv6 để kiểm tra ghi chú không dấu và xác nhận lưu trên Radius.',
      },
    ],
  },
};

export function isPortalLocked(portalOrId) {
  const portal =
    typeof portalOrId === 'string' ? PORTALS[portalOrId] : portalOrId;
  return Boolean(portal && portal.locked);
}

export const CONTRACT_REGEX = /^[A-Z0-9._-]{3,32}$/;

/**
 * Chuan hoa Ma Hop Dong: cat khoang trang thua, bo ky tu dieu khien, viet hoa.
 */
export function normalizeContractId(raw) {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, '')
    .trim()
    .toUpperCase();
}

/**
 * Kiem tra hop le Ma Hop Dong truoc khi gui lenh.
 */
export function validateContractId(raw) {
  const value = normalizeContractId(raw);
  if (!value) {
    return {
      valid: false,
      value: '',
      error: 'Vui lòng nhập Mã hợp đồng trước khi thực hiện thao tác.',
    };
  }
  if (!CONTRACT_REGEX.test(value)) {
    return {
      valid: false,
      value,
      error: 'Mã hợp đồng chỉ gồm chữ, số, dấu gạch (- / _ / .) và dài từ 3 đến 32 ký tự.',
    };
  }
  return { valid: true, value, error: '' };
}
