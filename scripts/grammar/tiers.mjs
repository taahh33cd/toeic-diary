// Bảng bậc ngữ pháp của từng thẻ ở /grammar, dùng để rải đề cho độ khó tăng
// dần từ đề 1 đến đề cuối (xem build-questions.mjs, cờ `ramped` ở topics.ts).
//
// VÌ SAO MỖI THẺ MỘT BẢNG: "khó" của mỗi chủ điểm là một thứ khác nhau. Với
// thì thì bị động khó hơn thì đơn; với giới từ thì cụm cố định khó hơn giới từ
// chỉ thời gian; với hậu tố thì -ate khó hơn -ly. Không có thang chung.
//
// VÌ SAO KHÔNG DÙNG ĐIỂM 4 TIÊU CHÍ: điểm đó đo độ dài câu và từ vựng lạ nhiều
// hơn đo dạng ngữ pháp, nên nó để câu S-V-O-C ngắn gọn vào đề 1 và câu S-V dài
// dòng vào đề cuối. Bậc đứng trước, điểm chỉ phân thứ tự TRONG cùng một bậc.
//
// CÁCH ĐỌC MỘT BẢNG: mảng `[bậc, tên dạng, dấu hiệu]`, xét TỪ TRÊN XUỐNG, khớp
// cái đầu tiên. Nên luật bậc CAO xếp trước: câu nhắc cả "so sánh hơn" lẫn "so
// sánh kép" phải tính theo so sánh kép. `dấu hiệu` là regex dò trên `hay` (lời
// giải + lý do) hoặc một hàm nhận `(đáp_án, câu_hỏi, hay)`.
//
// Mỗi bảng PHẢI phủ 100% câu của thẻ. Không khớp luật nào thì `fallback` quyết,
// và nếu fallback cũng không quyết được thì build dừng — thà dừng còn hơn gán
// bừa bậc 1 rồi đẩy câu khó lên đề 1.

/* ----------------------------------------------------------------- 12 thì */

// Khối này chuyển nguyên văn từ build-questions.mjs sang (1/12/2026) để mọi
// bảng bậc nằm chung một chỗ. Không sửa một ký tự nào: thẻ 12 thì đã chạy trên
// production, đổi logic ở đây là đổi thứ tự đề mà không ai chủ ý.

/**
 * Bậc dạng thì, 1 (dễ) -> 5 (khó), dò theo DẠNG CỦA ĐÁP ÁN ĐÚNG chứ không theo
 * từ khoá tiếng Việt trong lời giải: lời giải viết tự do ("Bị động", "Thể bị
 * động của động từ khuyết thiếu", "Hiện tại tiếp diễn bị động") nên dò chữ thì
 * 10 câu rơi ra ngoài, còn dạng đáp án thì phủ đủ 310/310 câu.
 *
 *   1  thì đơn thuần: hiện tại / quá khứ / tương lai đơn
 *   2  tiếp diễn, hiện tại hoàn thành, khuyết thiếu
 *   3  quá khứ / tương lai hoàn thành, hoàn thành tiếp diễn
 *   4  thì + bị động
 *   5  thì + điều kiện loại 2/3, đảo ngữ, giả định cách
 *
 * Mỗi luật là [bậc, tên dạng, regex trên đáp án, regex trên lời giải]. Luật có
 * cả hai regex thì phải khớp cả hai. Xét từ trên xuống, khớp cái đầu tiên.
 *
 * Trợ động từ hay nằm sẵn trong câu nên đáp án nhiều khi chỉ còn mảnh
 * ("be obtained", "being cleaned") — phải nhận cả mảnh, và `not` chen giữa
 * ("will not be prepared") cũng vẫn là bị động.
 */
const TENSE_FORMS = [
  [5, "điều kiện loại 2/3/hỗn hợp", null, /loại 2|loại 3|loại hỗn hợp|ước ở hiện tại/i],
  [5, "đảo ngữ / giả định", null, /đảo ngữ|giả định|subjunctive/i],
  [5, "would have + V3", /^would\s+have\s+/i, null],

  // `been/be + V-ing` là tiếp diễn CHỦ ĐỘNG (have been studying), `been/be + V3`
  // mới là bị động (has been translated). Phải loại -ing ở đây, không thì luật
  // bị động chặn trước luật hoàn thành tiếp diễn bên dưới và 27 câu chủ động bị
  // gắn nhãn bị động.
  [4, "bị động (mảnh been V3)", /^been\s+(?!\w+ing)\w+/i, null],
  [4, "bị động (mảnh being V3)", /^being\s+\w+/i, null],
  [4, "bị động (mảnh be V3)", /^be\s+(?!\w+ing)\w+/i, null],
  [4, "bị động hoàn thành", /^(?:will\s+)?(?:have|has|had)\s+(?:not\s+)?been\s+(?!\w+ing)\w+/i, null],
  [4, "bị động tiếp diễn", /^(?:is|are|am|was|were)\s+being\s+\w+/i, null],
  [4, "bị động tương lai", /^will\s+(?:not\s+)?be\s+(?!\w+ing)\w+/i, null],
  [4, "bị động khuyết thiếu", /^(?:can|could|should|must|may|might)\s+(?:not\s+)?be\s+(?!\w+ing)\w+/i, null],
  [4, "bị động đơn", /^(?:is|are|am|was|were)\s+(?:not\s+)?[a-z]+(?:ed|en|n|t|d)$/i, null],

  [3, "tương lai hoàn thành tiếp diễn", /^will\s+have\s+been\s+\w+ing$/i, null],
  [3, "hiện tại hoàn thành tiếp diễn", /^(?:have|has)\s+been\s+\w+ing$/i, null],
  [3, "quá khứ hoàn thành tiếp diễn", /^had\s+been\s+\w+ing$/i, null],
  [3, "tiếp diễn (mảnh been V-ing)", /^been\s+\w+ing$/i, null],
  [3, "tương lai hoàn thành", /^will\s+have\s+\w+/i, null],
  [3, "quá khứ hoàn thành", /^had\s+\w+/i, null],

  [2, "hiện tại hoàn thành", /^(?:have|has)\s+\w+/i, null],
  [2, "tương lai tiếp diễn", /^will\s+be\s+\w+ing$/i, null],
  [2, "tiếp diễn", /^(?:is|are|am|was|were)\s+\w+ing$/i, null],

  [1, "tương lai đơn", /^(?:will|shall)\s+\w+$/i, null],
  [1, "be (là/thì)", /^(?:is|are|am|was|were)$/i, null],
];

/** `{ tier, form }` của một câu. Không có luật nào khớp -> ném, đừng gán bừa bậc 1. */
function tenseTier(q) {
  const ans = String(q.options?.[q.correct_answer] ?? "").trim();
  const hay = `${q.explanation_grammar ?? ""} ${q.explanation_reason ?? ""}`;

  for (const [tier, form, reAns, reHay] of TENSE_FORMS) {
    if (reAns && reHay) {
      if (reAns.test(ans) && reHay.test(hay)) return { tier, form };
      continue;
    }
    if (reAns && reAns.test(ans)) return { tier, form };
    if (!reAns && reHay && reHay.test(hay)) return { tier, form };
  }

  // Đáp án một từ: V / V-s / V-ed / V-ing / to V.
  //
  // Nhưng be đứng sẵn ngay trước ô trống ("are being ______", "should be
  // ______") thì ô trống chính là V3 của câu bị động, dù đáp án chỉ một từ —
  // học viên vẫn phải nhận ra khung bị động, nên không được tính là thì đơn.
  // Đáp án -ing thì khung đó là tiếp diễn chủ động, để rơi xuống luật V-ing.
  if (/^[\w'-]+$/.test(ans) && !/ing$/i.test(ans) && /\b(?:is|are|am|was|were|be|been|being)\s+(?:not\s+)?_{2,}/i.test(q.question))
    return { tier: 4, form: "bị động (ô trống là V3)" };

  if (/^to\s+\w+$/i.test(ans)) return { tier: 1, form: "nguyên thể (to V)" };
  if (/^\w+ing$/i.test(ans)) return { tier: 2, form: "V-ing" };
  if (/^(?:can|could|should|must|may|might|would)\s+/i.test(ans)) return { tier: 2, form: "khuyết thiếu" };
  if (/^[\w'-]+$/.test(ans)) {
    if (/quá khứ đơn/i.test(hay)) return { tier: 1, form: "quá khứ đơn" };
    if (/hiện tại đơn/i.test(hay)) return { tier: 1, form: "hiện tại đơn" };
    return { tier: 1, form: "thì đơn (V/V-s/V-ed)" };
  }
  throw new Error(`Không phân được bậc thì cho ${q.id}: đáp án ${JSON.stringify(ans)}`);
}

/* ------------------------------------------------------------ Cấu trúc câu */

/**
 * Đáp án CHÍNH LÀ bậc ("S-V", "S-V-O-C") nên không phải dò lời giải — 150/305
 * câu chỉ ghi đúng chữ "Cấu trúc câu", dò lời giải là mất nửa thẻ.
 *
 * Thứ tự: S-V (chỉ cần thấy không có tân ngữ) -> S-V-O (mẫu quen nhất) ->
 * S-V-C (phải nhận ra hệ từ, và theo quy ước của khu này thì trạng từ cũng là
 * bổ ngữ) -> S-V-O-C (phải tách được bổ ngữ của tân ngữ, khó nhất).
 */
const CAU_TRUC_CAU = [
  [4, "S-V-O-C", (ans) => /^S-V-O-C/.test(ans)],
  [3, "S-V-C", (ans) => /^S-V-C/.test(ans)],
  [2, "S-V-O", (ans) => /^S-V-O/.test(ans)],
  [1, "S-V", (ans) => /^S-V\b/.test(ans)],
];

/* ------------------------------------------------------------ Câu bị động */

/**
 * Lời giải thẻ này rất đều ("Bị động quá khứ đơn: S + was/were + V3") nên dò
 * theo tên thì. Thang giống phần bị động của thẻ 12 thì: thì đơn -> tương lai
 * và khuyết thiếu -> tiếp diễn và hiện tại hoàn thành -> hoàn thành "nặng" ->
 * bị động kép và sai khiến.
 */
const CAU_BI_DONG = [
  // `have .*done` với `.*` tham lam vắt qua cả lời giải, và `double` cắn vào
  // "doubled" — thắt lại thành đúng cụm sai khiến.
  [5, "sai khiến / bị động kép", /sai khiến|\b(?:have|has|had|get|got)\s+\w+\s+done\b|bị động kép|hai tân ngữ/i],
  [5, "bị động của mệnh đề", /bị động của mệnh đề|it is said|be said to|be believed/i],
  // `were \+ s` khớp cả "was/were + sent" — bỏ, chữ "đảo ngữ" đã đủ riêng.
  [5, "bị động trong điều kiện đảo ngữ", /đảo ngữ/i],
  // Đuôi dài của thẻ này: 57 câu, mỗi câu một kiểu lời giải riêng, nhưng gom
  // lại đúng 4 nhóm. Không gom thì chúng rơi hết vào fallback và nằm lẫn giữa
  // đề, trong khi đây toàn là dạng nâng cao.
  [5, "bị động tường thuật", /tường thuật|be (?:believed|reported|rumou?red|expected|thought|said|considered)/i],
  [5, "nội động từ không có bị động", /nội động từ|không có (?:dạng )?bị động|không bị động/i],
  [5, "phân từ bị động mở đầu câu", /phân từ (?:hoàn thành )?bị động mở đầu|having been/i],
  [5, "rút gọn mệnh đề quan hệ bị động", /rút gọn mệnh đề quan hệ/i],
  [5, "bị động với chủ ngữ giả", /chủ ngữ giả|it \+ is \+/i],
  [4, "bị động của cụm động từ", /cụm động từ/i],
  [4, "bị động với động từ hai tân ngữ", /be presented with|be given|hai tân ngữ/i],
  [4, "tính từ quá khứ phân từ / cụm bị động cố định", /tính từ quá khứ phân từ|cụm bị động cố định|cụm cố định|be located|be involved|be supposed|find enclosed/i],
  [3, "bị động với 'get'", /với 'get'|get\/got|s \+ get/i],
  // Bị động PHI THÌ: không chia theo thì mà nằm sau giới từ, sau động từ khác,
  // hoặc ở dạng nguyên mẫu/danh động từ. Khó hơn bị động chia thì vì học viên
  // phải nhận ra chỗ đứng trong câu trước, rồi mới chọn dạng.
  [4, "bị động nguyên mẫu hoàn thành", /to have been/i],
  [4, "bị động danh động từ / sau giới từ", /danh động từ|being \+|sau giới từ|giới từ \+ being/i],
  [3, "bị động nguyên mẫu", /nguyên mẫu|nguyên thể|to be \+/i],
  [3, "bị động sau need / want", /sau 'need'|sau need|need \+|want \+/i],
  [3, "phân từ làm tính từ", /phân từ tính từ|phân từ làm tính từ|v-ing; người/i],
  [4, "bị động quá khứ hoàn thành", /quá khứ hoàn thành/i],
  [4, "bị động tương lai hoàn thành", /tương lai hoàn thành/i],
  [4, "bị động hoàn thành tiếp diễn", /hoàn thành tiếp diễn/i],
  [3, "bị động tiếp diễn", /tiếp diễn/i],
  [3, "bị động hiện tại hoàn thành", /hiện tại hoàn thành/i],
  [2, "bị động khuyết thiếu", /khuyết thiếu|modal|\b(?:can|must|should|may|might)\s+be\b/i],
  [2, "bị động tương lai đơn", /tương lai đơn|\bwill\s+be\b/i],
  [1, "bị động quá khứ đơn", /quá khứ đơn|was\/were/i],
  [1, "bị động hiện tại đơn", /hiện tại đơn|am\/is\/are/i],
];

/* ------------------------------------------------------------ Hoà hợp S-V */

/**
 * 97/250 câu lời giải chỉ ghi "Hòa hợp S-V" nên dò lời giải không đủ. Bẫy thật
 * của thẻ này nằm ở CẤU TRÚC CÂU HỎI: giữa chủ ngữ và ô trống có cụm giới từ
 * xen vào hay không ("The invoice FOR THE RECENT OFFICE SUPPLIES ____").
 *
 * Nên bậc 2 đo bằng chính câu hỏi: có giới từ nằm giữa đầu câu và ô trống thì
 * học viên phải tìm lại danh từ chính. Các bậc trên thì có từ khoá riêng
 * (either/neither, there is, đại từ bất định...) nên dò chữ được.
 */
const HOA_HOP_SV = [
  // KHÔNG dò `or the` / `or a` trong câu hỏi: mọi câu tiếng Anh có chữ "or"
  // đều dính, mà luật này ở bậc 5 nên nó nuốt sạch (đã mắc: 40 câu Part 5).
  [5, "either/neither, not only", (a, q, hay) => /\b(?:either|neither)\b|not only/i.test(q) || /tương quan|\beither\b|\bneither\b/i.test(hay)],
  [5, "đảo ngữ / there is-are", (a, q, hay) => /^\s*(?:there|here)\b/i.test(q) || /đảo ngữ|there (?:is|are)/i.test(hay)],
  [4, "mệnh đề quan hệ xen giữa", (a, q, hay) => /\b(?:who|which|that)\b/i.test(q) && /mệnh đề quan hệ/i.test(hay)],
  [4, "danh động từ / mệnh đề làm chủ ngữ", (a, q, hay) => /danh động từ|v-ing làm chủ ngữ|mệnh đề danh ngữ/i.test(hay)],
  [3, "đại từ bất định / every / each", (a, q, hay) =>
    /\b(?:everyone|everybody|everything|someone|somebody|something|anyone|anybody|nobody|none|each|every|either|neither)\b/i.test(q) ||
    /bất định|'every'|'each'/i.test(hay)],
  [3, "chủ ngữ tập hợp / danh từ số nhiều bất quy tắc", (a, q, hay) =>
    /\b(?:staff|team|committee|family|police|public|audience|crew|data|criteria|media)\b/i.test(q) || /tập hợp|số nhiều bất quy tắc/i.test(hay)],
  // Cụm giới từ xen giữa chủ ngữ và ô trống — bẫy kinh điển của Part 5.
  [2, "cụm giới từ xen giữa chủ ngữ và động từ", (a, q) => {
    const i = q.search(/_{2,}/);
    if (i < 0) return false;
    return /\b(?:of|for|in|on|with|from|concerning|regarding|including|along with|as well as|together with)\b/i.test(q.slice(0, i));
  }],
  [1, "chủ ngữ đơn, động từ ngay sau", () => true],
];

/* --------------------------------------------------------- Danh từ & Đại từ */

const DANH_TU_DAI_TU = [
  [5, "đại từ bất định / chỉ định", /bất định|chỉ định|another|the other|each other|one another/i],
  [5, "danh từ đếm được và không đếm được", /đếm được|không đếm|much\/many|few\/little/i],
  [4, "đại từ phản thân", /phản thân|reflexive|myself|yourself|himself|herself|itself|themselves/i],
  [4, "đại từ sở hữu", /đại từ sở hữu|possessive pronoun|\b(?:mine|yours|hers|theirs|ours)\b/i],
  [3, "tính từ sở hữu", /tính từ sở hữu|possessive adjective/i],
  [3, "đại từ nhân xưng", /đại từ nhân xưng|nhân xưng|chủ ngữ \(đại từ\)|tân ngữ \(đại từ\)/i],
  [3, "đại từ (chưa rõ loại)", /đại từ/i],
  [2, "danh từ sau giới từ / trong cụm danh từ", /sau giới từ|cụm danh từ|danh từ ghép|trung tâm/i],
  [2, "danh từ làm bổ ngữ", /làm bổ ngữ|bổ ngữ/i],
  [1, "danh từ làm chủ ngữ / tân ngữ", /danh từ/i],
];

/* ------------------------------------------------------ Tính từ & Trạng từ */

/**
 * Thang đi theo chỗ ĐỨNG của từ cần điền, không theo từ loại: nhận ra tính từ
 * đứng trước danh từ là việc dễ nhất, còn trạng từ bổ nghĩa cho phân từ làm
 * tính từ ("a carefully written report") thì phải phân tích cả cụm.
 */
const TINH_TU_TRANG_TU = [
  // Dò "bổ nghĩa cho phân từ" chứ không dò trống chữ "phân từ": lời giải nào
  // nhắc tới phân từ cũng dính, mà ở Part 5 tổng hợp thì rất nhiều câu chỉ là
  // chọn interested/interesting — không phải dạng bậc 5.
  [5, "trạng từ bổ nghĩa cho phân từ / cả câu", /bổ nghĩa cho phân từ|phân từ làm tính từ|bổ nghĩa cho cả câu|đứng đầu câu/i],
  [5, "vị trí đặc biệt / trật tự tính từ", /trật tự tính từ|vị trí đặc biệt|enough/i],
  [4, "trạng từ bổ nghĩa cho tính từ / trạng từ khác", /bổ nghĩa cho tính từ|bổ nghĩa cho trạng từ|bổ nghĩa cho một tính từ/i],
  [4, "trạng từ chỉ mức độ / tần suất", /mức độ|tần suất/i],
  [3, "tính từ sau động từ nối", /động từ nối|linking verb|sau động từ nối/i],
  [3, "tính từ làm bổ ngữ", /bổ ngữ/i],
  [2, "trạng từ bổ nghĩa cho động từ", /bổ nghĩa cho động từ|trạng từ/i],
  [1, "tính từ đứng trước danh từ", /trước danh từ|tính từ/i],
];

/* ---------------------------------------------------------------- Giới từ */

const GIOI_TU = [
  [5, "giới từ trang trọng / hiếm", /notwithstanding|pursuant|regarding|throughout|whereby|upon which/i],
  [5, "cụm giới từ cố định", /cụm giới từ|cố định|thành ngữ/i],
  // Giới từ phải nhớ theo từ đi kèm, không suy ra được từ nghĩa — khó nhất sau
  // cụm cố định. Lời giải ghi nhiều kiểu nên gom cả "đi với" lẫn "đi kèm".
  [4, "giới từ đi kèm động từ / danh từ / tính từ", /đi (?:với|kèm) (?:động từ|tính từ|danh từ)|động từ \+ tân ngữ \+ giới từ/i],
  [4, "giới từ ghép", /giới từ ghép|prior to|due to|according to|instead of|because of/i],
  [4, "giới từ chỉ nhượng bộ / tương phản", /nhượng bộ|tương phản|despite|in spite of/i],
  [4, "giới từ chỉ mục đích / phương tiện", /mục đích|phương tiện|cách thức/i],
  [3, "giới từ chỉ nguyên nhân", /nguyên nhân|lý do/i],
  [3, "giới từ chỉ chủ đề", /chủ đề|đề tài|về việc/i],
  [3, "giới từ chỉ hạn chót / khoảng thời gian", /hạn chót|khoảng thời gian|kéo dài|deadline/i],
  // Hai luật dưới đây phải đứng TRƯỚC "giới từ cụ thể phải thuộc": lời giải về
  // thời gian hay nơi chốn vẫn thường trích dẫn giới từ ("Giới từ chỉ thời gian
  // 'on' dùng với ngày"), nên để luật trích dẫn lên trên là nó nuốt mất 130/310
  // câu và đề 1-3 hết sạch câu dễ.
  [2, "giới từ chỉ nơi chốn / vị trí", /nơi chốn|vị trí|địa điểm|phương hướng/i],
  [1, "giới từ chỉ thời gian", /thời gian/i],
  [3, "giới từ cụ thể phải thuộc", /giới từ '[^']+'|'between'|'among'|'with'/i],
  [2, "cấu trúc from A to B", /from a to b/i],
];

/* ---------------------------------------------------------------- Liên từ */

const LIEN_TU = [
  [5, "liên từ tương quan", /tương quan|both .*and|not only|either .*or|neither .*nor/i],
  [5, "trạng từ liên kết / liên từ trang trọng", /trạng từ liên kết|however|therefore|nevertheless|moreover|whereas/i],
  [4, "liên từ chỉ nhượng bộ", /nhượng bộ|\b(?:although|though)\b/i],
  [4, "liên từ chỉ mục đích / kết quả", /mục đích|kết quả|so that|in order that/i],
  [3, "liên từ chỉ điều kiện", /điều kiện|unless|provided/i],
  [3, "liên từ chỉ nguyên nhân", /nguyên nhân|\b(?:because|since)\b|as a result/i],
  [2, "liên từ chỉ thời gian", /thời gian|\b(?:when|while|before|after|until)\b/i],
  // Dò liên từ tiếng Anh trong DẤU NHÁY, vì lời giải luôn trích chúng như
  // 'and' / 'but'. Dò trơ `and|but|or` là cắn vào door, horses, works,
  // standard… — 926/3.991 câu dính, nhiều nhất trong cả bộ luật.
  [1, "liên từ kết hợp", /liên từ kết hợp|đẳng lập|['"](?:and|but|or|nor|yet|so)['"]/i],
];

/* ----------------------------------------------------------------- MĐQH */

const MDQH = [
  [5, "rút gọn mệnh đề quan hệ", /rút gọn/i],
  [5, "mệnh đề danh ngữ với từ để hỏi", /mệnh đề danh ngữ|từ để hỏi/i],
  [4, "giới từ + đại từ quan hệ", /giới từ \+|in which|of which|for which|to whom|with whom/i],
  [4, "mệnh đề quan hệ không xác định", /không xác định|non-defining|dấu phẩy/i],
  [3, "đại từ quan hệ sở hữu", /sở hữu|whose/i],
  [3, "trạng từ quan hệ", /trạng từ quan hệ|\b(?:where|when|why)\b/i],
  [2, "đại từ quan hệ làm tân ngữ", /làm tân ngữ|\bwhom\b/i],
  [1, "đại từ quan hệ làm chủ ngữ", /làm chủ ngữ|đại từ quan hệ|quan hệ/i],
];

/* ---------------------------------------------------------------- So sánh */

const SO_SANH = [
  [5, "so sánh có đảo ngữ / the + comparative", /đảo ngữ|the more .*the more|càng.*càng/i],
  [5, "so sánh kép / bội", /so sánh kép|bội|twice as|three times as|gấp/i],
  [4, "so sánh bất quy tắc", /bất quy tắc|\b(?:better|worse|farther|further|elder)\b/i],
  [4, "so sánh nhất", /so sánh nhất|superlative|nhất/i],
  [3, "so sánh hơn kém", /kém hơn|less .*than|not as/i],
  [2, "so sánh hơn", /so sánh hơn|comparative|hơn/i],
  [1, "so sánh bằng", /so sánh bằng|as \w+ as/i],
];

/* ------------------------------------------------------- Nhận dạng hậu tố */

/**
 * Cả 150 câu lời giải ghi y hệt nhau nên không có tín hiệu nào ở đó. Câu hỏi
 * luôn là "Từ 'X' thuộc từ loại gì?" nên bậc đo bằng ĐỘ TIN CẬY CỦA HẬU TỐ của
 * chính từ X: -ly thì gần như chắc chắn là trạng từ, còn -ate vừa là động từ
 * (activate) vừa là tính từ (accurate) vừa là danh từ (certificate).
 */
const SUFFIX_TIERS = [
  [1, "hậu tố gần như không ngoại lệ", /(?:ly|tion|sion|ness|ment|ity|ship|hood)$/i],
  [2, "hậu tố rõ nhưng ít gặp hơn", /(?:ize|ise|ify|able|ible|ful|less|ous)$/i],
  [3, "hậu tố chỉ người / tính từ thông dụng", /(?:er|or|ist|ism|al|ic|ive)$/i],
  [4, "hậu tố lẫn nhiều từ loại", /(?:ant|ent|ance|ence|ate|ure|age|y)$/i],
];

/**
 * Thẻ này KHÔNG xét luật từ bậc cao xuống như các thẻ khác: hậu tố phải dò từ
 * bậc THẤP lên, tức từ dấu hiệu chắc chắn nhất tới mơ hồ nhất. Bậc 4 có `-y`
 * mà "promptly" cũng kết thúc bằng `y`, nên xét bậc 4 trước là nuốt sạch từ
 * `-ly` — đã mắc đúng lỗi này, 83/150 câu dồn hết vào bậc 4.
 */
const NHAN_DANG_HAU_TO = [
  [1, "hậu tố gần như không ngoại lệ", (a, q) => suffixTier(q) === 1],
  [2, "hậu tố rõ nhưng ít gặp hơn", (a, q) => suffixTier(q) === 2],
  [3, "hậu tố chỉ người / tính từ thông dụng", (a, q) => suffixTier(q) === 3],
  [4, "hậu tố lẫn nhiều từ loại", (a, q) => suffixTier(q) === 4],
  [5, "không có hậu tố rõ, phải thuộc từ", () => true],
];

/** Bậc của hậu tố trong "Từ 'X' thuộc từ loại gì?"; 0 nếu không khớp hậu tố nào. */
function suffixTier(question) {
  const w = (question.match(/'([^']+)'/) || [])[1];
  if (!w) return 0;
  for (const [tier, , re] of SUFFIX_TIERS) if (re.test(w)) return tier;
  return 0;
}

/* ------------------------------------------------- Động từ khuyết thiếu */

/**
 * Cả 50 câu lời giải ghi y hệt "Động từ khuyết thiếu" nên không có tín hiệu
 * nào ở đó — bậc đo bằng CHÍNH MODAL trong đáp án.
 *
 * Thang: modal cơ bản -> modal sắc thái -> thể phủ định dễ nhầm (mustn't là
 * cấm, needn't là không cần) -> modal hoàn thành (suy đoán về quá khứ) ->
 * cấu trúc gần modal (had better, would rather, be able to thay could).
 */
const KHUYET_THIEU = [
  [5, "cấu trúc gần modal", (a, q, hay) => /had better|would rather|used to|ought to|be able to|was able to|were able to/i.test(a + " " + hay)],
  [4, "modal hoàn thành", (a) => /\b(?:should|must|could|might|would|may|can't|couldn't)\s+have\b/i.test(a)],
  [3, "modal phủ định dễ nhầm", (a) => /\b(?:mustn't|needn't|can't|couldn't|shouldn't|don't have to|doesn't have to)\b/i.test(a)],
  [2, "modal sắc thái", (a) => /\b(?:may|might|could|would|have to|has to|need to)\b/i.test(a)],
  [1, "modal cơ bản", (a) => /\b(?:can|will|must|should|shall)\b/i.test(a)],
];

/* ------------------------------------------- Danh động từ & Nguyên thể */

/**
 * Cũng không có tín hiệu trong lời giải — bậc đo bằng DẠNG của đáp án, có đối
 * chiếu thêm lý do cho hai nhóm bẫy (cặp đổi nghĩa, V-ing sau giới từ).
 */
const DANH_DONG_TU = [
  [5, "cặp đổi nghĩa (remember/stop/try…)", (a, q, hay) => /remember|forget|stop|try|regret|đổi nghĩa|khác nghĩa/i.test(hay)],
  [5, "to + V-ing (look forward to, be used to)", (a, q, hay) => /look forward to|be used to|get used to|object to|contribute to/i.test(q + " " + hay)],
  [4, "V-ing sau giới từ", (a, q, hay) => /^\w+ing$/i.test(a) && /giới từ|preposition/i.test(hay)],
  [3, "nguyên mẫu không 'to'", (a, q, hay) => /^[a-z]+$/i.test(a) && !/^\w+ing$/i.test(a) && /nguyên mẫu không to|bare|make|let|help|modal/i.test(hay)],
  [2, "danh động từ (V-ing)", (a) => /^\w+ing$/i.test(a)],
  [1, "nguyên thể có 'to'", (a) => /^to\s+\w+/i.test(a)],
];

/* --------------------------------------------------- Mệnh đề danh ngữ */

/**
 * Bậc đo bằng TỪ NỐI trong đáp án. `whether`/`if` xếp cao hơn nhóm wh- vì đó
 * là bẫy quen của Part 5 (whether đứng trước `or not`, đứng sau giới từ, làm
 * chủ ngữ — còn `if` thì không).
 */
const MENH_DE_DANH_NGU = [
  [5, "đại từ bất định quan hệ / giả định", (a, q, hay) => /whoever|whatever|whichever|whenever|wherever/i.test(a) || /giả định|subjunctive/i.test(hay)],
  [4, "whether / if", (a) => /^(?:whether|if)\b/i.test(a)],
  [3, "từ để hỏi wh-", (a) => /^(?:when|where|how|why)\b/i.test(a)],
  [2, "what / who", (a) => /^(?:what|who|whom)\b/i.test(a)],
  [1, "that", (a) => /^that\b/i.test(a)],
];

/* --------------------------------------------------------- Câu điều kiện */

const CAU_DIEU_KIEN = [
  [5, "điều kiện đảo ngữ", /đảo ngữ/i],
  [5, "câu ước với 'wish' / 'as if'", /wish|as if|as though|câu ước|ước gì/i],
  [4, "điều kiện hỗn hợp", /hỗn hợp/i],
  [4, "điều kiện loại 3", /loại 3/i],
  [3, "điều kiện loại 2", /loại 2/i],
  [3, "điều kiện với 'unless' / biến thể", /unless|provided|as long as|in case|otherwise/i],
  [2, "điều kiện loại 1", /loại 1/i],
  [1, "điều kiện loại 0", /loại 0/i],
];

/* ------------------------------------------------------------------ đăng ký */

/**
 * `fallback` là bậc gán cho câu không khớp luật nào. Chỉ đặt ở thẻ mà bậc thấp
 * nhất đúng là "trường hợp thường gặp, không có dấu hiệu đặc biệt". Thẻ nào
 * không đặt thì câu lạc sẽ làm build dừng.
 */
export const TIER_TABLES = {
  "Cấu trúc câu": { rules: CAU_TRUC_CAU },
  "Câu bị động": { rules: CAU_BI_DONG, fallback: [2, "bị động (chưa rõ thì)"] },
  "Hoà hợp S-V": { rules: HOA_HOP_SV },
  "Danh từ & Đại từ": { rules: DANH_TU_DAI_TU, fallback: [1, "danh từ (chưa rõ vai trò)"] },
  "Tính từ & Trạng từ": { rules: TINH_TU_TRANG_TU, fallback: [2, "tính từ/trạng từ (chưa rõ vị trí)"] },
  "Giới từ": { rules: GIOI_TU, fallback: [4, "giới từ (chưa rõ loại)"] },
  "Liên từ": { rules: LIEN_TU, fallback: [3, "liên từ (chưa rõ loại)"] },
  MĐQH: { rules: MDQH, fallback: [2, "mệnh đề quan hệ (chưa rõ vai trò)"] },
  "So sánh": { rules: SO_SANH, fallback: [2, "so sánh (chưa rõ loại)"] },
  "Nhận dạng hậu tố": { rules: NHAN_DANG_HAU_TO },
  "Động từ khuyết thiếu": { rules: KHUYET_THIEU, fallback: [2, "modal (chưa rõ loại)"] },
  "Danh động từ & Nguyên thể": { rules: DANH_DONG_TU, fallback: [3, "nguyên mẫu không 'to'"] },
  "Mệnh đề danh ngữ": { rules: MENH_DE_DANH_NGU, fallback: [2, "từ nối (chưa rõ loại)"] },
  "Câu điều kiện": { rules: CAU_DIEU_KIEN, fallback: [3, "điều kiện (chưa rõ loại)"] },
};

/* --------------------------------------------------------- Part 5 tổng hợp */

/**
 * Thẻ này đề trộn nhiều chủ điểm, và cả 766 câu `explanation_grammar` đều ghi
 * đúng chữ "Part 5 tổng hợp" — không có tín hiệu riêng nào. Nhưng
 * `explanation_reason` thì nêu rõ điểm ngữ pháp ("bị động của thì hiện tại tiếp
 * diễn", "thì quá khứ đơn"), nên không cần bảng mới: gộp luật của các thẻ kia
 * lại, XẾP THEO BẬC GIẢM DẦN, câu chạm dạng khó nhất thì tính theo dạng đó.
 *
 * Xếp giảm dần là có chủ ý: trong một đề trộn, câu dính rút gọn mệnh đề quan
 * hệ là câu khó, bất kể nó còn dính gì khác. Luật chung chung (bậc 1-2) chỉ
 * được xét sau khi mọi luật nâng cao đã trượt.
 *
 * Hai thẻ bị loại khỏi danh sách gộp:
 *   Nhận dạng hậu tố  — tín hiệu của nó là câu hỏi dạng "Từ 'X' thuộc từ loại
 *                       gì?", không tồn tại trong Part 5, mà luật chốt của nó
 *                       là `() => true` nên gộp vào là nuốt sạch mọi câu.
 *   Hoà hợp S-V bậc 1 — cũng là `() => true`.
 */
function part5Rules() {
  const sources = [
    "Câu điều kiện", "MĐQH", "Câu bị động", "So sánh", "Mệnh đề danh ngữ",
    "Danh động từ & Nguyên thể", "Động từ khuyết thiếu", "Liên từ", "Giới từ",
    "Hoà hợp S-V", "Tính từ & Trạng từ", "Danh từ & Đại từ", "Cấu trúc câu",
  ];
  const flat = [];
  for (const id of sources) {
    for (const [tier, form, sign] of TIER_TABLES[id].rules) {
      if (id === "Hoà hợp S-V" && tier === 1) continue; // luật chốt `() => true`
      flat.push([tier, `${id} · ${form}`, sign]);
    }
  }
  // Sắp xếp ổn định theo bậc giảm dần: cùng bậc thì giữ thứ tự thẻ ở trên.
  return flat.map((r, i) => ({ r, i })).sort((a, b) => b.r[0] - a.r[0] || a.i - b.i).map((x) => x.r);
}

// Gán SAU khi TIER_TABLES đã dựng xong, vì part5Rules() đọc lại chính nó.
TIER_TABLES["Part 5 tổng hợp"] = {
  rules: part5Rules(),
  fallback: [3, "tổng hợp (chưa dò được chủ điểm)"],
};

/** `{ tier, form }` của một câu theo bảng bậc của thẻ nó thuộc về. */
export function tierOf(q) {
  // 12 thì có bộ luật riêng vì nó dò DẠNG ĐÁP ÁN chứ không dò lời giải, và nó
  // đã chạy trên production — giữ nguyên đường đi cũ thay vì ép vào khuôn chung.
  if (q.grammar_type === "12 thì") return tenseTier(q);

  const table = TIER_TABLES[q.grammar_type];
  if (!table) throw new Error(`Chưa có bảng bậc cho thẻ ${JSON.stringify(q.grammar_type)}`);

  const ans = String(q.options?.[q.correct_answer] ?? "").trim();
  const hay = `${q.explanation_grammar ?? ""} ${q.explanation_reason ?? ""}`;

  for (const [tier, form, sign] of table.rules) {
    const hit = typeof sign === "function" ? sign(ans, q.question, hay) : sign.test(hay);
    if (hit) return { tier, form };
  }
  if (table.fallback) return { tier: table.fallback[0], form: table.fallback[1] };
  throw new Error(
    `Không phân được bậc cho ${q.id} (${q.grammar_type}): đáp án ${JSON.stringify(ans)}, lời giải ${JSON.stringify(hay.slice(0, 80))}`
  );
}
