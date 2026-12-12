/** Quyền admin tổng cấp thêm cho sub-admin (soạn bộ thì ai cũng có). Dùng được ở client. */
export const HQ_PERMS = [
  { key: "review", label: "Duyệt và đăng bộ", hint: "Duyệt bộ gửi lên, đăng, cập nhật bản đăng, gỡ bộ khỏi thư viện" },
  { key: "overview", label: "Xem Tổng quan", hint: "Số HV hoạt động, đăng ký mới, biểu đồ, tính năng, số liệu thư viện" },
  { key: "revenue", label: "Xem doanh thu và đơn hàng", hint: "Doanh thu, đơn chờ duyệt, thuê bao, phễu Khoá 0" },
  { key: "students", label: "Xem HV sắp bỏ cuộc", hint: "Danh sách có tên học viên" },
] as const;

export type HqPerm = (typeof HQ_PERMS)[number]["key"];

export const DASHBOARD_PERMS: HqPerm[] = ["overview", "revenue", "students"];
