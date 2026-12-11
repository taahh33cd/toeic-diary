/**
 * "Từ của ngày": mỗi ngày (giờ VN) một từ TOEIC 5–7 chữ cái, cả trung tâm
 * đoán chung một từ, 6 lượt. Đáp án chỉ nằm ở server — client gửi lượt đoán,
 * server trả màu từng ô.
 */

const VN = 7 * 3600_000;

/** [từ, nghĩa, cấp] — từ hay gặp trong đề TOEIC, chỉ chữ cái thường. */
export const DAILY_WORDS: [string, string, string][] = [
  ["agent", "đại lý, người đại diện", "550"],
  ["audit", "kiểm toán", "750"],
  ["bonus", "tiền thưởng", "550"],
  ["cargo", "hàng hoá vận chuyển", "650"],
  ["claim", "yêu cầu bồi thường", "650"],
  ["draft", "bản nháp", "650"],
  ["lease", "hợp đồng thuê", "750"],
  ["loyal", "trung thành", "650"],
  ["merge", "sáp nhập", "750"],
  ["offer", "lời đề nghị, chào hàng", "550"],
  ["panel", "hội đồng, ban", "650"],
  ["quote", "báo giá", "650"],
  ["range", "phạm vi, loại", "550"],
  ["shift", "ca làm việc", "550"],
  ["staff", "nhân viên", "550"],
  ["stock", "hàng tồn kho, cổ phiếu", "550"],
  ["trend", "xu hướng", "650"],
  ["valid", "có hiệu lực", "650"],
  ["venue", "địa điểm tổ chức", "750"],
  ["yield", "sản lượng, lợi nhuận", "850"],
  ["label", "nhãn", "550"],
  ["brief", "ngắn gọn; tóm tắt", "650"],
  ["budget", "ngân sách", "550"],
  ["client", "khách hàng", "550"],
  ["defect", "lỗi sản phẩm", "750"],
  ["refund", "hoàn tiền", "550"],
  ["resume", "sơ yếu lý lịch", "550"],
  ["salary", "tiền lương", "550"],
  ["supply", "cung cấp; nguồn cung", "550"],
  ["vendor", "nhà cung cấp", "650"],
  ["permit", "giấy phép", "650"],
  ["expand", "mở rộng", "550"],
  ["retail", "bán lẻ", "650"],
  ["agenda", "chương trình nghị sự", "650"],
  ["launch", "ra mắt (sản phẩm)", "650"],
  ["branch", "chi nhánh", "550"],
  ["fiscal", "thuộc tài khoá", "850"],
  ["revise", "chỉnh sửa", "650"],
  ["survey", "khảo sát", "550"],
  ["notify", "thông báo", "650"],
  ["assign", "giao (việc)", "650"],
  ["ensure", "đảm bảo", "650"],
  ["obtain", "đạt được, có được", "750"],
  ["attend", "tham dự", "550"],
  ["manual", "sổ tay hướng dẫn", "650"],
  ["recall", "thu hồi (sản phẩm)", "750"],
  ["comply", "tuân thủ", "750"],
  ["cancel", "huỷ", "550"],
  ["rebate", "khoản giảm giá hoàn lại", "850"],
  ["invoice", "hoá đơn", "650"],
  ["deposit", "tiền đặt cọc", "650"],
  ["deliver", "giao hàng", "550"],
  ["finance", "tài chính", "650"],
  ["inspect", "kiểm tra, thanh tra", "750"],
  ["monitor", "giám sát", "650"],
  ["receipt", "biên lai", "550"],
  ["revenue", "doanh thu", "750"],
  ["venture", "dự án kinh doanh", "750"],
  ["confirm", "xác nhận", "550"],
  ["account", "tài khoản", "550"],
  ["payroll", "bảng lương", "750"],
  ["freight", "cước vận chuyển", "850"],
  ["storage", "kho lưu trữ", "650"],
  ["premium", "phí bảo hiểm; cao cấp", "750"],
  ["voucher", "phiếu giảm giá", "650"],
  ["surplus", "thặng dư", "850"],
  ["prompt", "nhanh chóng, kịp thời", "750"],
  ["candid", "thẳng thắn", "850"],
  ["tenant", "người thuê nhà", "750"],
  ["quota", "chỉ tiêu", "750"],
];

/** Số thứ tự ngày theo giờ VN, dùng làm khoá của "hôm nay". */
export function dayIndex(now = new Date()): number {
  return Math.floor((now.getTime() + VN) / 86_400_000);
}

export function dayKey(now = new Date()): string {
  return new Date(dayIndex(now) * 86_400_000).toISOString().slice(0, 10);
}

/** Từ của ngày: xáo cố định bằng bước nhảy nguyên tố để ngày liền nhau không cùng độ dài. */
export function wordOfDay(now = new Date()): { word: string; meaning: string; level: string } {
  const n = DAILY_WORDS.length;
  const [word, meaning, level] = DAILY_WORDS[(dayIndex(now) * 37) % n];
  return { word, meaning, level };
}

export type Mau = "dung" | "co" | "khong";

/** Chấm một lượt đoán kiểu Wordle: đúng chỗ / có trong từ / không có (tính cả chữ lặp). */
export function cham(guess: string, answer: string): Mau[] {
  const g = guess.toLowerCase().split("");
  const a = answer.toLowerCase().split("");
  const out: Mau[] = g.map(() => "khong");
  const con = new Map<string, number>();
  g.forEach((ch, i) => {
    if (ch === a[i]) out[i] = "dung";
    else con.set(a[i], (con.get(a[i]) ?? 0) + 1);
  });
  g.forEach((ch, i) => {
    if (out[i] === "dung") return;
    const c = con.get(ch) ?? 0;
    if (c > 0) {
      out[i] = "co";
      con.set(ch, c - 1);
    }
  });
  return out;
}

export const MAX_GUESSES = 6;
