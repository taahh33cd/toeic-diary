// Giải thích viết lại theo từng đáp án cho các câu mà explanation_reason gốc là
// một đoạn liền không tách tự động được (lib/grammar/explanation.ts).
//
// Để riêng, KHÔNG ghi đè explanation_reason: scripts/grammar/build-questions.mjs
// chấm bậc khó — và từ đó thứ tự đề — dựa trên chữ của giải thích gốc.
// Chỉ import ở server (page.tsx) rồi gắn vào câu hỏi trước khi gửi xuống client.

import type { ExplanationOptions, GrammarQuestion } from "./types";

// prettier-ignore
const REWRITES: Record<string, ExplanationOptions> = {
  "d0001": {
    "intro": "Last week báo hiệu việc đã xảy ra trong quá khứ, và chỗ trống là động từ chính của câu.",
    "A": "Dạng V-ing, không đứng một mình làm động từ chính được.",
    "B": "Danh từ (người dàn xếp), không phải động từ.",
    "C": "Động từ nguyên thể/hiện tại, không khớp với mốc Last week.",
    "D": "Quá khứ đơn, đúng với mốc thời gian Last week: tuần trước công ty đã dàn xếp xong tranh chấp."
  },
  "d0003": {
    "intro": "Mệnh đề chính ở quá khứ đơn (made a phone call yesterday); việc xin lỗi diễn ra trong chính cuộc gọi đó.",
    "A": "To V không làm động từ chính của mệnh đề quan hệ (during which he …) được.",
    "B": "Quá khứ đơn, hòa hợp với thì của mệnh đề chính: hôm qua trong cuộc gọi, ông ấy đã xin lỗi.",
    "C": "Hiện tại đơn, không khớp với mốc yesterday.",
    "D": "Tương lai tiếp diễn, mâu thuẫn với việc đã xảy ra hôm qua."
  },
  "d0004": {
    "intro": "Mệnh đề sau Because cần động từ chính cho chủ ngữ số nhiều experts.",
    "A": "Động từ chủ động chia theo chủ ngữ số nhiều: các chuyên gia dự đoán một mùa dị ứng nặng.",
    "B": "Danh từ (sự dự đoán), không làm động từ được.",
    "C": "Bị động, sai nghĩa: chuyên gia là người dự đoán, không phải bị dự đoán; phía sau còn tân ngữ a strong allergy season.",
    "D": "Trạng từ, không làm động từ được."
  },
  "d0005": {
    "intro": "Chủ ngữ procedures (các quy trình) được thực hiện → bị động; vế trước chia hiện tại (meets).",
    "A": "To be V3 không làm động từ chính cho mệnh đề sau that được.",
    "B": "Chủ động và mang nghĩa giả định quá khứ, sai cả thể lẫn thì.",
    "C": "Quá khứ hoàn thành, không khớp với vế trước ở hiện tại.",
    "D": "Bị động hiện tại tiếp diễn: đảm bảo các quy trình đang được thực hiện đúng."
  },
  "d0006": {
    "intro": "Bài phát biểu không tự ghi âm → cần bị động; buổi sáng thứ Hai đã diễn ra rồi.",
    "A": "Động từ chủ động nguyên thể, sai thể và không chia theo chủ ngữ số ít.",
    "B": "V-ing một mình không làm động từ chính được.",
    "C": "Being V3 thiếu trợ động từ, không làm động từ chính được.",
    "D": "Bị động quá khứ đơn: bài phát biểu đã được ghi lại, cuối tuần sẽ phát sóng."
  },
  "d0009": {
    "intro": "Câu thiếu động từ chính cho chủ ngữ số ít Mr. Hodges.",
    "A": "V-ing không đứng một mình làm động từ chính được.",
    "B": "To be V3 không làm động từ chính, và sai nghĩa (ông ấy là người yêu cầu).",
    "C": "Hiện tại đơn ngôi thứ ba số ít: ông Hodges yêu cầu tình nguyện viên đăng ký trước thứ Sáu.",
    "D": "To V không làm động từ chính được."
  },
  "d0023": {
    "intro": "Sau giới từ for cần danh từ hoặc V-ing; phía sau chỗ trống còn tân ngữ the safety requirements.",
    "A": "Danh từ, nhưng không nhận tân ngữ trực tiếp phía sau được (phải là fulfillment of …).",
    "B": "V-ing sau giới từ và nhận được tân ngữ: chịu trách nhiệm đáp ứng các yêu cầu an toàn.",
    "C": "Quá khứ phân từ, không đứng sau giới từ for trong cấu trúc này.",
    "D": "Động từ nguyên thể không đứng sau giới từ."
  },
  "d0025": {
    "intro": "On Monday last week → thì quá khứ; sự sáp nhập không tự công bố → bị động.",
    "A": "Quá khứ tiếp diễn chủ động, sai thể (sự sáp nhập không thể tự công bố).",
    "B": "To V không làm động từ chính được.",
    "C": "Bị động quá khứ đơn: việc sáp nhập đã được công bố trong buổi họp báo thứ Hai tuần trước.",
    "D": "Chủ động, nhưng phía sau không có tân ngữ và chủ ngữ là vật → sai thể."
  },
  "d0027": {
    "intro": "Việc viết đã hoàn tất trước một mốc quá khứ: before she retired a few years ago.",
    "A": "Tương lai đơn, mâu thuẫn với mốc quá khứ.",
    "B": "V-ing không làm động từ chính được.",
    "C": "Hiện tại đơn, không khớp với việc bà ấy đã nghỉ hưu.",
    "D": "Quá khứ hoàn thành (had + V3): hành động xảy ra trước một hành động khác trong quá khứ."
  },
  "d0028": {
    "intro": "Câu đã có động từ chính must be inspected → chỗ trống là mệnh đề quan hệ rút gọn bổ nghĩa cho All goods.",
    "A": "Động từ chia thì; thêm vào sẽ thành hai động từ chính không có từ nối.",
    "B": "Động từ chia số ít, vừa thừa động từ vừa sai số (goods số nhiều).",
    "C": "Rút gọn chủ động của which arrive by ship: hàng hóa đến bằng đường biển.",
    "D": "Động từ chia thì, câu sẽ có hai động từ chính."
  },
  "d0029": {
    "intro": "In the coming week → tương lai; đầu đọc thẻ được sửa → bị động.",
    "A": "Bị động quá khứ, mâu thuẫn với mốc tuần tới.",
    "B": "Chủ động hiện tại, sai nghĩa: đầu đọc thẻ không tự sửa.",
    "C": "Bị động tương lai đơn (will be + V3): đầu đọc thẻ sẽ được sửa trong tuần tới.",
    "D": "Bị động hiện tại hoàn thành, nghĩa là đã sửa xong, không khớp với tuần tới."
  },
  "d0030": {
    "intro": "Cô ấy được thăng chức chứ không tự thăng chức → sau will cần be + V3.",
    "A": "Chủ động: cô ấy thăng chức cho người khác, nhưng không có tân ngữ → sai nghĩa.",
    "B": "Tương lai hoàn thành chủ động, sai thể và không hợp ngữ cảnh.",
    "C": "Bị động tương lai: rất có khả năng cô ấy sẽ được thăng chức.",
    "D": "Tiếp diễn chủ động, sai thể."
  },
  "d0035": {
    "intro": "Cấu trúc ask + tân ngữ + to V (yêu cầu ai làm gì); and nối song song to modify và (to) correct.",
    "A": "Đúng cấu trúc ask somebody to do something: khách nhờ nhân viên sửa thông tin tài khoản.",
    "B": "Ask không đi với tân ngữ + V-ing.",
    "C": "Danh từ, không nhận tân ngữ her account information và không song song với correct.",
    "D": "Ask cần to V phía sau tân ngữ, không dùng V nguyên thể không to."
  },
  "d0045": {
    "intro": "Câu giả định với recommend: recommend (that) + S + (should) + V nguyên thể; that được lược bỏ.",
    "A": "V nguyên thể đúng cấu trúc giả định: bà Stevens đề nghị chỉ một nhân viên đi hội chợ.",
    "B": "Động từ chia ngôi thứ ba, sai cấu trúc giả định.",
    "C": "Will attend không dùng trong mệnh đề giả định sau recommend.",
    "D": "Hiện tại hoàn thành, sai cấu trúc giả định."
  },
  "d0046": {
    "intro": "By the time + S + hiện tại đơn (retires next year) chỉ mốc tương lai → mệnh đề chính dùng tương lai hoàn thành.",
    "A": "Tương lai hoàn thành (will have + V3): tính đến lúc nghỉ hưu năm sau, ông ấy sẽ làm được gần 20 năm.",
    "B": "Hiện tại hoàn thành chỉ tính đến hiện tại, không đến mốc năm sau.",
    "C": "Tương lai tiếp diễn nói việc đang diễn ra tại một thời điểm, không nhấn mạnh khoảng thời gian tích lũy đến mốc.",
    "D": "Quá khứ hoàn thành, dùng cho mốc quá khứ chứ không phải next year."
  },
  "d0048": {
    "intro": "Người dùng được hướng dẫn → cần bị động; chủ ngữ Users số nhiều.",
    "A": "Chủ động: người dùng không tự hướng dẫn, họ được hướng dẫn.",
    "B": "Tương lai chủ động, sai thể (cần bị động).",
    "C": "Có bị động nhưng was đi với chủ ngữ số ít, mà Users là số nhiều.",
    "D": "Hiện tại tiếp diễn bị động: dữ liệu đã bị truy cập, nên lúc này người dùng đang được hướng dẫn đổi mật khẩu."
  },
  "d0049": {
    "intro": "Cấu trúc refer to A as B (gọi A là B) → bị động: A be referred to as B. Chủ ngữ chính là The various measures (số nhiều).",
    "A": "Bị động chia theo chủ ngữ số nhiều: các tiêu chí này được gọi là merit criteria.",
    "B": "V-ing không làm động từ chính được.",
    "C": "Chủ động, nhưng các tiêu chí không tự gọi ai → sai thể.",
    "D": "To V không làm động từ chính được."
  },
  "d0051": {
    "intro": "Cần động từ đi được với tân ngữ a trophy (một chiếc cúp).",
    "A": "Accept a trophy: nhận cúp nhờ thành tích trong chương trình cải tiến chất lượng.",
    "B": "Congratulated (chúc mừng) đi với người, không đi với a trophy.",
    "C": "Nominated (đề cử) đi với người hoặc ứng viên, không phải chiếc cúp.",
    "D": "Hoped (hy vọng) cần for hoặc to V, không nhận a trophy trực tiếp."
  },
  "d0052": {
    "intro": "Tân ngữ là the number of readers; nhờ thêm gói đăng ký số, số độc giả tăng lên.",
    "A": "Needed (cần) không hợp nghĩa với việc thêm gói đăng ký để thu hút độc giả.",
    "B": "Increase the number of …: làm tăng số lượng độc giả.",
    "C": "Joined (tham gia) không đi với the number of readers.",
    "D": "Asked (hỏi/yêu cầu) không hợp nghĩa."
  },
  "d0057": {
    "intro": "Sau 3 năm làm việc, nhân viên được hưởng thêm ngày nghỉ phép.",
    "A": "Reserve (đặt trước) không diễn tả việc được thưởng ngày nghỉ.",
    "B": "Earn: kiếm được, được hưởng nhờ công sức/thâm niên — earn additional vacation time.",
    "C": "Continue (tiếp tục) không hợp với tân ngữ additional vacation time.",
    "D": "Find (tìm thấy) không hợp nghĩa."
  },
  "d0058": {
    "intro": "Ngữ cảnh: ban giám đốc chọn người kế nhiệm tại cuộc họp.",
    "A": "Name: bổ nhiệm, chỉ định — named Mr. Kwon's successor.",
    "B": "Grant (ban cho, cấp) đi với quyền, khoản tiền… không đi với người kế nhiệm.",
    "C": "Found (thành lập) đi với công ty, tổ chức.",
    "D": "Prove (chứng minh) không hợp nghĩa."
  },
  "d0059": {
    "intro": "Cần động từ đi với building permits (giấy phép xây dựng).",
    "A": "Regard (xem như, đánh giá) không đi với giấy phép.",
    "B": "Issue a permit: cấp giấy phép — thành phố đã cấp gần 500 giấy phép.",
    "C": "Perform (thực hiện, biểu diễn) không hợp với giấy phép.",
    "D": "Construct (xây dựng): thành phố cấp giấy phép, không xây giấy phép."
  },
  "d0061": {
    "intro": "Cấu trúc attribute A to B (cho A là do B) → bị động: A can be attributed to B.",
    "A": "Deduct (khấu trừ) không tạo nghĩa với to ở đây.",
    "B": "Confirm (xác nhận) không đi với to theo nghĩa này.",
    "C": "Be attributed to: sự gia tăng du lịch được cho là nhờ các điểm tham quan mới.",
    "D": "Amplify (khuếch đại) không đi với to và không hợp nghĩa."
  },
  "d0062": {
    "intro": "Cây cầu dẫn tới sân golf → lead to + địa điểm.",
    "A": "Prepare (chuẩn bị) không đi với to + địa điểm.",
    "B": "Lead to: dẫn đến — cây cầu gỗ dẫn ra sân golf 9 lỗ.",
    "C": "Present (trình bày, trao) không hợp nghĩa.",
    "D": "Take thường cần tân ngữ người: take somebody to somewhere."
  },
  "d0063": {
    "intro": "Ngữ cảnh: nguy cơ chấn thương lưng khi thao tác với đồ vật.",
    "A": "Select (chọn) không liên quan đến chấn thương lưng.",
    "B": "Lift (nâng, nhấc): nâng đồ đúng kỹ thuật giúp giảm nguy cơ đau lưng.",
    "C": "Damage (làm hỏng) không hợp nghĩa với kỹ thuật đúng.",
    "D": "Attract (thu hút) không hợp nghĩa."
  },
  "d0067": {
    "intro": "Cấu trúc brief somebody on something: báo cáo tóm tắt cho ai về việc gì.",
    "A": "Discuss đi với with somebody, không đi với him on … theo cách này.",
    "B": "Briefing him on the latest financial news: báo cáo tóm tắt tin tài chính cho ông Nakata.",
    "C": "Resume (tiếp tục lại) không hợp nghĩa.",
    "D": "Narrate (kể chuyện) không đi với cấu trúc somebody on something."
  },
  "d0068": {
    "intro": "Toronto là một trong ba thành phố đang được cân nhắc làm nơi đăng cai — consider A as B.",
    "A": "Found (được tìm thấy) không hợp nghĩa.",
    "B": "Categorized as (được phân loại là) không hợp ngữ cảnh chọn nơi đăng cai.",
    "C": "Known as (được biết đến là) mô tả danh tiếng sẵn có, không phải quá trình chọn lựa.",
    "D": "Being considered as: đang được xem xét làm chủ nhà hội nghị."
  },
  "d0074": {
    "intro": "Câu nói về chính sách hiện tại (vế sau have cũng ở hiện tại); chủ ngữ là một công ty, số ít.",
    "A": "Bị động quá khứ, sai thể: công ty là bên khuyến khích, phía sau còn tân ngữ clients.",
    "B": "V-ing không làm động từ chính được.",
    "C": "Hiện tại đơn chủ động, chia số ít: công ty khuyến khích khách đăng ký gói dài hạn.",
    "D": "Bị động, sai thể: công ty không bị khuyến khích."
  },
  "d0077": {
    "intro": "Mệnh đề sau when cần động từ cho chủ ngữ cash (không đếm được); tiền được rút ra → bị động.",
    "A": "To V không làm động từ chính được.",
    "B": "Bị động hiện tại đơn: khi tiền được rút từ máy bởi người không phải khách hàng.",
    "C": "Chủ động, sai nghĩa: tiền không tự rút.",
    "D": "Hiện tại tiếp diễn chủ động, sai thể."
  },
  "d0078": {
    "intro": "Khách sạn được xây (was built) vào lúc thành phố đang tăng trưởng mạnh → hành động đang diễn ra tại một thời điểm quá khứ.",
    "A": "Hiện tại đơn, không khớp với bối cảnh quá khứ.",
    "B": "Hiện tại tiếp diễn (is undergoing), không khớp với thời điểm quá khứ.",
    "C": "Tương lai đơn, mâu thuẫn với việc đã xây xong.",
    "D": "Quá khứ tiếp diễn: lúc xây khách sạn, thành phố đang trải qua giai đoạn tăng trưởng mạnh."
  },
  "d0080": {
    "intro": "Được mời tham gia (was asked) là quá khứ; việc đóng góp xảy ra trước đó (previously).",
    "A": "Contribute là nội động từ ở đây (contribute to), không dùng bị động.",
    "B": "Quá khứ hoàn thành: trước khi được mời, cô ấy đã đóng góp cho các dự án tương tự.",
    "C": "Hiện tại đơn, không khớp với previously.",
    "D": "Tương lai đơn, mâu thuẫn với previously."
  },
  "d0081": {
    "intro": "Sau no cần danh từ; cụm have no objection to + N/V-ing: không phản đối việc gì.",
    "A": "Động từ quá khứ, không đứng sau no.",
    "B": "V-ing không tạo được cụm have no … to ở đây.",
    "C": "Objects là danh từ số nhiều (đồ vật) hoặc động từ, không hợp nghĩa.",
    "D": "Danh từ objection: bà ấy không phản đối việc được xem xét cho vị trí CEO."
  },
  "d0082": {
    "intro": "Sau mạo từ an cần danh từ số ít; cụm an increase in …: sự gia tăng về.",
    "A": "Danh từ số ít increase: tờ báo thấy số người đọc bản online tăng lên.",
    "B": "Số nhiều hoặc động từ chia số ít, không đi với an.",
    "C": "Trạng từ, không đứng sau mạo từ.",
    "D": "Động từ quá khứ hoặc tính từ, thiếu danh từ phía sau."
  },
  "d0083": {
    "intro": "Increasing cần tân ngữ là danh từ: tăng cái gì.",
    "A": "Động từ quá khứ, không làm tân ngữ.",
    "B": "Producing không hợp nghĩa làm tân ngữ (tăng việc đang sản xuất).",
    "C": "Danh từ production (sản lượng): khen bà Weiss vì đã tăng sản lượng ở bộ phận bánh.",
    "D": "Tính từ, không làm tân ngữ được."
  },
  "d0084": {
    "intro": "Deliver cần tân ngữ là danh từ chỉ vật được giao.",
    "A": "V-ing không hợp nghĩa làm vật được giao.",
    "B": "Động từ chia số ít, không làm tân ngữ.",
    "C": "Quá khứ phân từ, thiếu danh từ.",
    "D": "Danh từ số nhiều replacements: sẽ giao bản in thay thế vào thứ Sáu."
  },
  "d0085": {
    "intro": "Cần danh từ ghép với packaging để làm tân ngữ cho creating.",
    "A": "Quá khứ phân từ, không tạo cụm danh từ ở đây.",
    "B": "Packaging designs: những thiết kế bao bì sáng tạo.",
    "C": "V-ing không hợp nghĩa ở vị trí này.",
    "D": "Designers (nhà thiết kế): công ty tạo ra thiết kế, không tạo ra nhà thiết kế."
  },
  "d0086": {
    "intro": "Sau tính từ sở hữu our cần danh từ.",
    "A": "Động từ, không đứng sau our.",
    "B": "Phân từ/tính từ, thiếu danh từ phía sau.",
    "C": "Tính từ, thiếu danh từ phía sau.",
    "D": "Competition còn mang nghĩa các đối thủ cạnh tranh: dịch vụ giúp khách sạn khác biệt so với đối thủ."
  },
  "d0087": {
    "intro": "Sau any cần danh từ.",
    "A": "Động từ chia số ít, không đứng sau any.",
    "B": "Correspondence (thư từ, trao đổi): ghi số sê-ri trong mọi thư trao đổi với bộ phận CSKH.",
    "C": "Trạng từ, không đứng sau any.",
    "D": "Correspondent (phóng viên, người viết thư) không hợp nghĩa."
  },
  "d0088": {
    "intro": "Sau a + tính từ thorough cần danh từ số ít; collocation conduct an evaluation.",
    "A": "Động từ, không đứng sau a thorough.",
    "B": "Danh từ evaluation: tiến hành đánh giá kỹ lưỡng các yêu cầu nâng cấp.",
    "C": "Evaluator (người đánh giá): không ai tiến hành một người đánh giá.",
    "D": "Tính từ, thiếu danh từ phía sau."
  },
  "d0089": {
    "intro": "Sau that cần chủ ngữ cho động từ is; phía sau còn tân ngữ employees → danh động từ.",
    "A": "Empowered employees sẽ là số nhiều, không hợp với động từ số ít is.",
    "B": "Động từ nguyên thể không làm chủ ngữ được.",
    "C": "Empowering employees (việc trao quyền cho nhân viên) làm chủ ngữ số ít của is.",
    "D": "Động từ chia số ít, không làm chủ ngữ được."
  },
  "d0090": {
    "intro": "Contribute to + danh từ/V-ing: góp phần vào.",
    "A": "Động từ nguyên thể, sau giới từ to không dùng được.",
    "B": "Danh từ growth: góp phần vào sự tăng trưởng của ngành xây nhà.",
    "C": "Động từ quá khứ, không đứng sau giới từ.",
    "D": "Quá khứ phân từ, không đứng sau giới từ."
  },
  "d0091": {
    "intro": "Giữa mạo từ A và danh từ way cần tính từ.",
    "A": "Danh từ/động từ, không bổ nghĩa cho way được.",
    "B": "Practicing (đang thực hành) không hợp nghĩa.",
    "C": "Tính từ practical: một cách thiết thực để hỗ trợ kinh tế địa phương.",
    "D": "Trạng từ, không bổ nghĩa cho danh từ."
  },
  "d0092": {
    "intro": "Giữa mạo từ a và danh từ array cần tính từ; cụm cố định a wide array of: rất nhiều, đa dạng.",
    "A": "Trạng từ, không bổ nghĩa cho danh từ array.",
    "B": "Động từ (mở rộng), không đứng giữa a và danh từ.",
    "C": "Danh từ (chiều rộng), không bổ nghĩa cho array.",
    "D": "Tính từ wide: cung cấp dịch vụ hàn cho rất nhiều ngành khác nhau."
  },
  "d0093": {
    "intro": "Sau the, trước danh từ effects cần tính từ.",
    "A": "Tính từ favorable (có lợi): nghiên cứu về tác dụng tốt của giấc ngủ.",
    "B": "Danh từ/động từ, không bổ nghĩa cho effects.",
    "C": "Danh từ số nhiều hoặc động từ chia số ít, không hợp vị trí.",
    "D": "Trạng từ, không bổ nghĩa cho danh từ."
  },
  "d0094": {
    "intro": "Trước danh từ streets cần tính từ.",
    "A": "Residential streets: các tuyến đường trong khu dân cư.",
    "B": "Residing (đang cư trú) dùng cho người, không bổ nghĩa cho đường phố.",
    "C": "Danh từ số nhiều, không ghép được với streets.",
    "D": "Trạng từ, không bổ nghĩa cho danh từ."
  },
  "d0095": {
    "intro": "Trước danh từ experience cần tính từ.",
    "A": "Danh từ số nhiều (người giám sát), không ghép hợp lý với experience.",
    "B": "Supervisory experience: kinh nghiệm quản lý/giám sát.",
    "C": "Động từ nguyên thể, không bổ nghĩa cho danh từ.",
    "D": "Động từ chia số ít, không bổ nghĩa cho danh từ."
  },
  "d0096": {
    "intro": "Cấu trúc the most + trạng từ + tính từ + danh từ: commercially bổ nghĩa cho tính từ, tính từ bổ nghĩa cho book.",
    "A": "Trạng từ; đã có commercially, cần thêm tính từ để bổ nghĩa cho book.",
    "B": "Tính từ successful: cuốn sách thành công nhất về mặt thương mại của bà ấy.",
    "C": "Động từ, không đứng sau the most.",
    "D": "Danh từ, không đứng giữa trạng từ và danh từ book."
  },
  "d0097": {
    "intro": "Trước cụm danh từ promotional items cần tính từ bổ nghĩa.",
    "A": "Trạng từ, không bổ nghĩa cho danh từ.",
    "B": "Personalized (được cá nhân hóa): chuyên làm quà quảng cáo in tên riêng theo yêu cầu.",
    "C": "Danh từ (tính cách), không hợp nghĩa.",
    "D": "Động từ chia số ít, không đứng sau giới từ in."
  },
  "d0098": {
    "intro": "Sau whose cần cụm danh từ; danh từ chính là effort nên chỗ trống là tính từ.",
    "A": "Động từ, không bổ nghĩa cho effort.",
    "B": "Collective effort: nỗ lực tập thể giúp giảm 20% chi phí xử lý rác.",
    "C": "Động từ chia số ít, không hợp vị trí.",
    "D": "Danh từ (người sưu tầm), không hợp nghĩa."
  },
  "d0099": {
    "intro": "Sau Because of cần cụm danh từ; trước weather conditions cần tính từ.",
    "A": "Worsening (ngày càng xấu đi) làm tính từ: vì thời tiết đang xấu đi, buổi hòa nhạc bị hủy.",
    "B": "Động từ chia số ít, không bổ nghĩa cho danh từ.",
    "C": "Động từ nguyên thể, không bổ nghĩa cho danh từ.",
    "D": "So sánh nhất worst cần the đi kèm (the worst weather conditions)."
  },
  "d0101": {
    "intro": "Giữa can và động từ see cần trạng từ.",
    "A": "Danh từ/động từ, không đứng giữa can và see.",
    "B": "Tính từ, không bổ nghĩa cho động từ.",
    "C": "Trạng từ easily: dễ dàng nhìn thấy vật ở xa hơn 100 mét.",
    "D": "Tính từ so sánh hơn, không bổ nghĩa cho động từ."
  },
  "d0102": {
    "intro": "Bổ nghĩa cho động từ met cần trạng từ.",
    "A": "Tính từ/động từ, không bổ nghĩa cho động từ met.",
    "B": "V-ing, không hợp vị trí.",
    "C": "Trạng từ frequently: ông Okada thường xuyên gặp quản lý tòa nhà.",
    "D": "Quá khứ phân từ, không hợp vị trí."
  },
  "d0104": {
    "intro": "Câu đã đủ thành phần; cuối câu cần trạng từ bổ nghĩa cho will be installed.",
    "A": "Tính từ, không bổ nghĩa cho động từ.",
    "B": "Trạng từ gradually: máy đọc thẻ được lắp dần dần để kiểm soát chi phí.",
    "C": "Tính từ so sánh hơn, không bổ nghĩa cho động từ.",
    "D": "Tính từ so sánh nhất, không bổ nghĩa cho động từ."
  },
  "d0105": {
    "intro": "Chủ ngữ là cụm V-ing Viewing the beautiful landscape…; giữa chủ ngữ và động từ inspires cần trạng từ.",
    "A": "Trạng từ continually: cảnh đẹp liên tục truyền cảm hứng vẽ cho bà ấy.",
    "B": "Động từ, câu đã có động từ chính inspires.",
    "C": "Tính từ, không bổ nghĩa cho động từ.",
    "D": "Quá khứ phân từ, không hợp vị trí."
  },
  "d0106": {
    "intro": "Động từ arch (uốn vòm) được so bổ nghĩa → cần trạng từ.",
    "A": "Tính từ; sau động từ thường arch phải dùng trạng từ.",
    "B": "Danh từ/động từ, không hợp vị trí.",
    "C": "Trạng từ gracefully: các cửa vòm uốn cong rất duyên dáng.",
    "D": "Danh từ số nhiều/động từ chia số ít, không hợp vị trí."
  },
  "d0107": {
    "intro": "Giữa very và quá khứ phân từ acknowledged cần trạng từ.",
    "A": "Danh từ/động từ, không hợp vị trí.",
    "B": "Trạng từ favorably: đóng góp của nhóm được ghi nhận rất tích cực.",
    "C": "Tính từ, không bổ nghĩa cho phân từ acknowledged trong vai trò động từ bị động.",
    "D": "Quá khứ phân từ, đã có acknowledged nên không thêm động từ nữa."
  },
  "d0108": {
    "intro": "Bổ nghĩa cho động từ behave cần trạng từ.",
    "A": "Tính từ, không bổ nghĩa cho động từ behave.",
    "B": "Trạng từ responsibly: cư xử có trách nhiệm khi đi công tác.",
    "C": "Danh từ, không hợp vị trí.",
    "D": "Danh từ (ít dùng), không hợp vị trí."
  },
  "d0109": {
    "intro": "Câu đã đủ (migrate our client records); cuối câu cần trạng từ.",
    "A": "Tính từ, không bổ nghĩa cho động từ migrate.",
    "B": "Tính từ so sánh hơn, không có than và không bổ nghĩa cho động từ.",
    "C": "Trạng từ simply: chuyển dữ liệu khách hàng một cách đơn giản.",
    "D": "Danh từ, không hợp vị trí."
  },
  "d0111": {
    "intro": "The most … đứng sau động từ is, bổ nghĩa cho chủ ngữ campaign → cần tính từ.",
    "A": "Động từ, không đứng sau the most.",
    "B": "Tính từ innovative: chiến dịch sáng tạo nhất từ trước đến nay.",
    "C": "Danh từ số nhiều, không hợp với the most bổ nghĩa cho chủ ngữ.",
    "D": "Trạng từ, không làm bổ ngữ sau to be."
  },
  "d0112": {
    "intro": "Có than → so sánh hơn.",
    "A": "Dạng nguyên, không dùng với than.",
    "B": "So sánh nhất, không dùng với than.",
    "C": "So sánh hơn wider: thực đơn có nhiều món hải sản hơn nhà hàng kia.",
    "D": "Trạng từ, không bổ nghĩa cho danh từ variety."
  },
  "d0120": {
    "intro": "Cấu trúc be + more + tính từ + than; chỗ trống mô tả việc xây cầu mới.",
    "A": "Danh từ (nền kinh tế), không đứng sau be more … than.",
    "B": "Danh từ (kinh tế học), không hợp nghĩa.",
    "C": "Trạng từ, không làm bổ ngữ sau be.",
    "D": "Tính từ economical (tiết kiệm): xây cầu mới sẽ tiết kiệm hơn sửa cầu cũ."
  },
  "d0121": {
    "intro": "Have a … as + danh tiếng/hình ảnh: được biết đến như một môi trường thân thiện với doanh nghiệp.",
    "A": "Prediction (sự dự đoán) không đi với as + môi trường.",
    "B": "Courtesy (sự lịch sự) không hợp nghĩa.",
    "C": "Have a reputation as …: có tiếng là môi trường thân thiện với doanh nghiệp.",
    "D": "Statement (lời tuyên bố) không hợp nghĩa."
  },
  "d0122": {
    "intro": "Cụm make an attempt to do something: cố gắng làm gì.",
    "A": "Make three attempts: tài xế sẽ thử giao hàng ba lần.",
    "B": "Pursuits (sự theo đuổi) không đi với make … to deliver.",
    "C": "Aims (mục tiêu) không đi với make.",
    "D": "Experiences (kinh nghiệm) không hợp nghĩa."
  },
  "d0123": {
    "intro": "Obligation to do something: nghĩa vụ phải làm gì.",
    "A": "Assumption (giả định) không hợp với việc cung cấp nơi làm việc an toàn.",
    "B": "Valuation (sự định giá) không hợp nghĩa.",
    "C": "Perception (nhận thức) không đi với to provide theo nghĩa này.",
    "D": "Acknowledge our obligation to provide …: thừa nhận nghĩa vụ đảm bảo nơi làm việc an toàn."
  },
  "d0124": {
    "intro": "Form + một nhóm/tổ chức: thành lập.",
    "A": "Member (thành viên): không thể thành lập một thành viên.",
    "B": "Building (tòa nhà) đi với build/construct, không đi với form.",
    "C": "Frontier (biên giới) không hợp nghĩa.",
    "D": "Form a committee: lập một ủy ban để tìm địa điểm xây dựng mới."
  },
  "d0125": {
    "intro": "Dàn nhạc tổ chức gì cho nhạc công mới → hold auditions.",
    "A": "Attention (sự chú ý) không đi với hold for musicians.",
    "B": "Investigations (cuộc điều tra) không hợp ngữ cảnh âm nhạc.",
    "C": "Motivation (động lực) không hợp nghĩa.",
    "D": "Hold auditions: tổ chức buổi thử giọng/thử tài cho nhạc công."
  },
  "d0126": {
    "intro": "Phòng tranh tổ chức sự kiện để giới thiệu tác phẩm.",
    "A": "Scene (cảnh) không đi với host.",
    "B": "Society (xã hội, hội) không hợp nghĩa.",
    "C": "Formality (thủ tục, sự trang trọng) không hợp nghĩa.",
    "D": "Host a reception: tổ chức tiệc chiêu đãi để giới thiệu tác phẩm của nhà điêu khắc."
  },
  "d0127": {
    "intro": "Managing or recruiting (quản lý, tuyển dụng) đi với đối tượng là người.",
    "A": "Staplers (dập ghim) là đồ vật, không tuyển dụng được.",
    "B": "Volunteers (tình nguyện viên): người được quản lý hoặc tuyển.",
    "C": "Devices (thiết bị) không tuyển dụng được.",
    "D": "Headquarters (trụ sở) không tuyển dụng được."
  },
  "d0128": {
    "intro": "Ngữ cảnh đàm phán hợp đồng.",
    "A": "The scope of the contract: phạm vi của hợp đồng.",
    "B": "Turn (lượt) không hợp nghĩa.",
    "C": "Grip (sự nắm chặt) không hợp nghĩa.",
    "D": "Drive (sự thúc đẩy, chuyến lái xe) không hợp nghĩa."
  },
  "d0129": {
    "intro": "Doanh nghiệp tìm hiểu tiềm năng của việc mở rộng thị trường.",
    "A": "Deadline (hạn chót) không đi với potential … of expanding.",
    "B": "Availability (sự sẵn có) không hợp nghĩa.",
    "C": "Potential profitability: khả năng sinh lời của việc mở rộng sang Đông Phi.",
    "D": "Emphasis (sự nhấn mạnh) không hợp nghĩa."
  },
  "d0130": {
    "intro": "Cụm an assortment of: nhiều loại khác nhau.",
    "A": "An assortment of surprising colors: hộp bút có nhiều màu bất ngờ.",
    "B": "Excitement (sự hào hứng) không chứa trong hộp được.",
    "C": "Account (tài khoản) không hợp nghĩa.",
    "D": "Industry (ngành) không hợp nghĩa."
  },
  "d0131": {
    "intro": "Collocation exceed expectations: vượt mong đợi.",
    "A": "Adjustments (sự điều chỉnh) không đi với exceed.",
    "B": "Endorsements (sự tán thành) không hợp nghĩa.",
    "C": "Computations (sự tính toán) không hợp nghĩa.",
    "D": "Far exceeding expectations: doanh thu vượt xa mong đợi."
  },
  "d0132": {
    "intro": "Ability to do something: khả năng làm gì.",
    "A": "Belief (niềm tin) không hợp với to deliver ở đây.",
    "B": "Measure (biện pháp) không hợp nghĩa.",
    "C": "Problem (vấn đề) mâu thuẫn với complete faith.",
    "D": "Faith in the company's ability to deliver: tin vào khả năng giao hàng đúng hạn."
  },
  "d0133": {
    "intro": "Trong nhà hàng, party = một nhóm khách đi cùng nhau.",
    "A": "Plates (đĩa) không đặt bàn được.",
    "B": "Meals (bữa ăn) không hợp với greater than ten.",
    "C": "Sizes (kích cỡ) không hợp nghĩa.",
    "D": "Parties greater than ten: các nhóm trên 10 người."
  },
  "d0134": {
    "intro": "Ask for revisions to something: yêu cầu chỉnh sửa cái gì.",
    "A": "Standards (tiêu chuẩn) không đi với to the images.",
    "B": "Drawings (bản vẽ) không hợp với to the images.",
    "C": "Revisions to the images: khách yêu cầu sửa các hình ảnh.",
    "D": "Duplications (bản sao) không hợp nghĩa."
  },
  "d0135": {
    "intro": "France và Italy là địa điểm → cần danh từ chỉ nơi chốn.",
    "A": "Destinations (điểm đến) như Pháp và Ý.",
    "B": "Ambitions (tham vọng) không phải địa điểm.",
    "C": "Purposes (mục đích) không phải địa điểm.",
    "D": "Intentions (ý định) không phải địa điểm."
  },
  "d0136": {
    "intro": "Tòa nhà đoạt giải nhờ cách đưa vật liệu bền vững vào thiết kế.",
    "A": "Routine (thói quen) không hợp nghĩa.",
    "B": "Accessory (phụ kiện) không hợp nghĩa.",
    "C": "Creative incorporation of …: sự kết hợp sáng tạo vật liệu bền vững.",
    "D": "Submission (sự đệ trình) không hợp nghĩa."
  },
  "d0137": {
    "intro": "Collocation adopt higher standards: áp dụng tiêu chuẩn cao hơn.",
    "A": "Higher standards for assessing quality: tiêu chuẩn cao hơn để đánh giá chất lượng.",
    "B": "Features (tính năng) không dùng để đánh giá chất lượng.",
    "C": "Risks (rủi ro): không ai áp dụng rủi ro cao hơn.",
    "D": "Institutions (tổ chức) không hợp nghĩa."
  },
  "d0138": {
    "intro": "Trang phủ nhựa để sách bền hơn.",
    "A": "Familiarity (sự quen thuộc) không liên quan đến phủ nhựa.",
    "B": "Persistence (sự kiên trì) dùng cho người.",
    "C": "Extra durability: thêm độ bền.",
    "D": "Replacement (sự thay thế) không hợp nghĩa."
  },
  "d0139": {
    "intro": "Nhãn hàng thường ghi ngày sản xuất và nơi xuất xứ.",
    "A": "Importance (tầm quan trọng) không hợp nghĩa.",
    "B": "Safety (sự an toàn) không đi với place of.",
    "C": "Foundation (nền móng) không hợp nghĩa.",
    "D": "Place of origin: nơi xuất xứ của hàng hóa."
  },
  "d0140": {
    "intro": "Cần danh từ chỉ người làm trong cửa hàng.",
    "A": "Accessory (phụ kiện) không phải người.",
    "B": "Sales associate: nhân viên bán hàng.",
    "C": "Faculty (giảng viên, khoa) không hợp ngữ cảnh cửa hàng.",
    "D": "Formula (công thức) không phải người."
  },
  "d0141": {
    "intro": "Trước responsibilities cần từ bổ nghĩa; ngữ cảnh kiểm toán, đánh giá tài chính.",
    "A": "Accounts (các tài khoản) không ghép hợp lý với responsibilities.",
    "B": "Quá khứ phân từ, không hợp nghĩa.",
    "C": "Accounting responsibilities: nhiệm vụ kế toán.",
    "D": "Accountable (chịu trách nhiệm) không đứng trước danh từ theo nghĩa này."
  },
  "d0142": {
    "intro": "Kho lưu trữ thực vật giữ các mẫu cây được ép phẳng.",
    "A": "Authorities (cơ quan chức năng) không hợp nghĩa.",
    "B": "Plant specimens: mẫu vật thực vật.",
    "C": "Founders (người sáng lập) không ép lên giấy được.",
    "D": "Specifics (chi tiết cụ thể) không hợp nghĩa."
  },
  "d0143": {
    "intro": "Cần từ ghép với date; ngữ cảnh chờ lò nướng đã đặt mua.",
    "A": "Shipper (bên vận chuyển) không ghép với date.",
    "B": "Ships (tàu, động từ chia số ít) không hợp nghĩa.",
    "C": "Shipments là số nhiều, không dùng làm từ bổ nghĩa cho date.",
    "D": "Shipping date: ngày giao hàng."
  },
  "d0144": {
    "intro": "Cần danh từ ghép với budget, là thứ được phòng kế hoạch tài chính nộp lên.",
    "A": "Budget requirements: các đề xuất/yêu cầu về ngân sách.",
    "B": "Deliveries (sự giao hàng) không ghép hợp lý với budget.",
    "C": "Developers (nhà phát triển) là người, không được nộp lên như tài liệu.",
    "D": "Qualities (phẩm chất) không ghép với budget."
  },
  "d0145": {
    "intro": "Ngữ cảnh đàm phán; cần danh từ ghép với price, có thể được thực hiện ngay.",
    "A": "Price expectations (giá kỳ vọng) không phải thứ được implemented.",
    "B": "Institutions (tổ chức) không hợp nghĩa.",
    "C": "Sensations (cảm giác) không hợp nghĩa.",
    "D": "Price reductions be implemented: việc giảm giá phải được áp dụng ngay."
  },
  "d0146": {
    "intro": "Cụm cố định a speaking engagement: một buổi diễn thuyết đã lên lịch.",
    "A": "Speaking engagement: lịch diễn thuyết vào thứ Ba, 15/11.",
    "B": "Term (kỳ hạn, thuật ngữ) không ghép với speaking.",
    "C": "Subject (chủ đề) không đi với ngày giờ cụ thể theo cách này.",
    "D": "Employment (việc làm) không ghép với speaking."
  },
  "d0147": {
    "intro": "In response to customer …: đáp lại điều khách hàng muốn.",
    "A": "Customer demand: nhu cầu của khách hàng.",
    "B": "Permit (giấy phép) không hợp nghĩa.",
    "C": "Arrival (sự đến) không hợp nghĩa.",
    "D": "Account (tài khoản) không hợp nghĩa."
  },
  "d0148": {
    "intro": "They ở vế sau thay cho danh từ số nhiều ở chỗ trống, và thứ đó được đánh giá rồi công bố.",
    "A": "Survey events (sự kiện khảo sát) không được đánh giá rồi công bố.",
    "B": "Stores (cửa hàng) không phải thứ được công bố.",
    "C": "Survey results: kết quả khảo sát được đánh giá rồi công bố.",
    "D": "Coupons (phiếu giảm giá) không đi với survey."
  },
  "d0149": {
    "intro": "Cụm fill a position: tuyển người cho một vị trí.",
    "A": "Worker (công nhân) không đi với fill theo nghĩa này.",
    "B": "Employment (việc làm) không đi với fill.",
    "C": "Fill the administrative assistant position: tuyển trợ lý hành chính.",
    "D": "Experience (kinh nghiệm) không đi với fill."
  },
  "d0150": {
    "intro": "Cần danh từ chỉ một bộ phận của công ty có thể được chuyển chỗ.",
    "A": "Design division: bộ phận thiết kế được chuyển về trụ sở chính.",
    "B": "Specification (thông số kỹ thuật) không chuyển chỗ được.",
    "C": "Allowance (trợ cấp) không hợp nghĩa.",
    "D": "Construction (công trình xây dựng) không hợp nghĩa."
  },
  "d0151": {
    "intro": "Be proud to do something: tự hào làm gì.",
    "A": "Regular (thường xuyên) không đi với to present.",
    "B": "General (chung) không đi với to present.",
    "C": "Proud to present: hiệp hội tự hào giới thiệu số đầu tiên của ấn phẩm.",
    "D": "Favorite (yêu thích) không đi với to V."
  },
  "d0152": {
    "intro": "Be accustomed to something: quen với điều gì.",
    "A": "Fortunate (may mắn) không đi với to + danh từ ở đây.",
    "B": "Readable (dễ đọc) không đi với to.",
    "C": "Comparable to (có thể so sánh với) không hợp nghĩa.",
    "D": "Accustomed to the author's formal style: đã quen với lối viết trang trọng của tác giả."
  },
  "d0153": {
    "intro": "Món hàng chưa có cho đến ngày 16/10.",
    "A": "Unavailable until 16 October: tạm hết hàng đến ngày 16/10.",
    "B": "Occupied (đang có người dùng) dùng cho phòng, chỗ ngồi.",
    "C": "Trạng từ, không làm bổ ngữ sau is.",
    "D": "Delivered until … không hợp nghĩa (đã giao đến tận ngày…)."
  },
  "d0154": {
    "intro": "Because nêu một hậu quả xấu (xe trượt trên đường băng) → thiết kế đáng lo ngại.",
    "A": "Possible (có thể) không phản ánh ý chê.",
    "B": "Mechanical (thuộc cơ khí) không hợp với lý do phía sau.",
    "C": "Questionable (đáng ngờ, có vấn đề): thiết kế nhẹ có thể khiến xe trượt.",
    "D": "Multiple (nhiều) không hợp nghĩa."
  },
  "d0155": {
    "intro": "Câu khảo sát: khía cạnh nào của hội thảo hữu ích nhất.",
    "A": "Most informative: nhiều thông tin bổ ích nhất.",
    "B": "Primary (chính) không dùng với most để đánh giá.",
    "C": "Enthusiastic (nhiệt tình) dùng cho người, không cho một khía cạnh của hội thảo.",
    "D": "Financial (thuộc tài chính) không hợp nghĩa."
  },
  "d0156": {
    "intro": "Cấu trúc It is customary for somebody to do something: theo thông lệ, ai đó làm gì.",
    "A": "Enthusiastic (nhiệt tình) dùng cho người, không dùng với It is … for.",
    "B": "Casual (bình thường, giản dị) không hợp nghĩa.",
    "C": "Exclusive (độc quyền) không hợp nghĩa.",
    "D": "Customary: theo thông lệ, khán giả đợi diễn giả nói xong mới vỗ tay."
  },
  "d0157": {
    "intro": "Be eligible to do something: đủ điều kiện làm gì.",
    "A": "Systematic (có hệ thống) không đi với to V.",
    "B": "Eligible to recycle: khách sạn và trường học đủ điều kiện tham gia chương trình tái chế.",
    "C": "Familiar (quen thuộc) đi với with/to + danh từ, không đi với to V.",
    "D": "Successful (thành công) không đi với to V."
  },
  "d0158": {
    "intro": "Vulnerable to something: dễ bị ảnh hưởng bởi.",
    "A": "Exposed to (tiếp xúc với) chỉ việc tiếp xúc, không diễn tả tính dễ bị bám bẩn.",
    "B": "Automatic (tự động) không hợp nghĩa.",
    "C": "Limited to (giới hạn ở) không hợp nghĩa.",
    "D": "Vulnerable to staining: loại vải dễ bị ố bẩn."
  },
  "d0159": {
    "intro": "Phía sau is là một vấn đề cần cân nhắc (liệu chi phí có hợp lý không).",
    "A": "Method (phương pháp) không phải một điều cần cân nhắc.",
    "B": "Relation (mối quan hệ) không hợp nghĩa.",
    "C": "The primary concern: mối bận tâm chính là chi phí có hợp lý không.",
    "D": "Source (nguồn) không hợp nghĩa."
  },
  "d0160": {
    "intro": "Tình hình kinh tế hiện tại (thường hàm ý khó khăn) → công ty ngần ngại mua lại.",
    "A": "Hesitant to make new acquisitions: ngần ngại thực hiện thương vụ mua lại mới.",
    "B": "Delinquent (chậm trả nợ, vi phạm) không đi với to V.",
    "C": "Worthy (xứng đáng) đi với of, không hợp nghĩa.",
    "D": "Empty (trống rỗng) không hợp nghĩa."
  },
  "d0161": {
    "intro": "Cần tính từ bổ nghĩa cho home buyers; chương trình đào tạo giúp người mua nhà lần đầu.",
    "A": "Unmistakable (không thể nhầm lẫn) không hợp nghĩa.",
    "B": "Incomplete (chưa hoàn chỉnh) không dùng cho người.",
    "C": "Unused (chưa sử dụng) dùng cho đồ vật.",
    "D": "Đáp án đúng (inexperienced — chưa có kinh nghiệm): giúp người mua nhà thiếu kinh nghiệm chọn bất động sản."
  },
  "d0162": {
    "intro": "Most + tính từ bổ nghĩa cho credit card statement.",
    "A": "Central (trung tâm) không hợp nghĩa.",
    "B": "Consecutive (liên tiếp) không đi với most và một bản sao kê.",
    "C": "Actual (thực tế) không dùng với most.",
    "D": "Most recent statement: bản sao kê gần đây nhất."
  },
  "d0163": {
    "intro": "Ứng dụng cập nhật lịch liên tục để không lỡ cuộc hẹn.",
    "A": "Casual (tình cờ, tùy ý) không hợp nghĩa.",
    "B": "Equal (bằng nhau) không hợp nghĩa.",
    "C": "Continual updates: cập nhật liên tục.",
    "D": "Eventual (cuối cùng) không giúp tránh lỡ hẹn."
  },
  "d0164": {
    "intro": "CD và DVD đi kèm khóa học là tài liệu bổ trợ.",
    "A": "Supplementary materials: tài liệu bổ sung.",
    "B": "Consequential (do hậu quả, quan trọng) không hợp nghĩa.",
    "C": "Persistent (dai dẳng) không hợp nghĩa.",
    "D": "Cooperative (hợp tác) không hợp nghĩa."
  },
  "d0165": {
    "intro": "Cần tính từ mô tả khu trưng bày sách.",
    "A": "Default (mặc định) không hợp nghĩa.",
    "B": "Grateful (biết ơn) dùng cho người.",
    "C": "Talented (có tài) dùng cho người.",
    "D": "A massive display: khu trưng bày rất lớn."
  },
  "d0166": {
    "intro": "Trước cụm danh từ five-step plan cần tính từ.",
    "A": "Managing (đang quản lý) không hợp nghĩa với một kế hoạch.",
    "B": "Trạng từ, không bổ nghĩa cho danh từ.",
    "C": "Động từ chia số ít, không hợp vị trí.",
    "D": "Manageable: kế hoạch 5 bước dễ thực hiện, khả thi."
  },
  "d0167": {
    "intro": "Tính từ thường đi với award (giải thưởng).",
    "A": "Overwhelmed (choáng ngợp) dùng cho người.",
    "B": "Intentional (cố ý) không hợp nghĩa.",
    "C": "Prestigious award: giải thưởng danh giá.",
    "D": "Deserving (xứng đáng) thường dùng cho người (deserving winner), không cho tên giải."
  },
  "d0168": {
    "intro": "Giảm giá để xả hàng tồn dư thừa.",
    "A": "Chilly (lạnh) không bổ nghĩa cho inventory.",
    "B": "Adequate (đủ) mâu thuẫn với việc phải xả hàng.",
    "C": "Excess inventory: hàng tồn kho dư thừa.",
    "D": "Revised (đã sửa đổi) không hợp nghĩa."
  },
  "d0169": {
    "intro": "Tính từ bổ nghĩa cho sales goals.",
    "A": "Compact (nhỏ gọn) dùng cho đồ vật.",
    "B": "Wealthy (giàu có) dùng cho người.",
    "C": "Faithful (trung thành) dùng cho người.",
    "D": "Realistic sales goals: mục tiêu doanh số thực tế."
  },
  "d0170": {
    "intro": "And nối hai tính từ cùng khen lời hồi đáp; courteous = lịch sự.",
    "A": "Safe (an toàn) không dùng cho lời hồi đáp.",
    "B": "Close (gần) không hợp nghĩa.",
    "C": "Clean (sạch) không hợp nghĩa.",
    "D": "Prompt and courteous reply: phản hồi nhanh và lịch sự."
  },
  "d0171": {
    "intro": "Trạng từ bổ nghĩa cho review (đọc kỹ điều khoản trước khi ký).",
    "A": "Smoothly (trôi chảy) không hợp với việc xem xét hợp đồng.",
    "B": "Probably (có lẽ) không đi sau must theo nghĩa yêu cầu.",
    "C": "Legibly (dễ đọc) dùng cho việc viết, không cho việc đọc.",
    "D": "Thoroughly review: xem xét kỹ lưỡng."
  },
  "d0172": {
    "intro": "Trạng từ cuối câu bổ nghĩa cho resolve; được đào tạo thường xuyên → xử lý nhanh.",
    "A": "Swiftly: giải quyết nhanh chóng.",
    "B": "Avoidably (có thể tránh được) không hợp nghĩa.",
    "C": "Doubtfully (một cách nghi ngờ) không hợp nghĩa.",
    "D": "Rigidly (cứng nhắc) không phải lợi ích của đào tạo."
  },
  "d0173": {
    "intro": "Làm lạnh ngay khi nhận hàng để tránh hư hỏng.",
    "A": "Lately (gần đây) không hợp với upon pickup.",
    "B": "Promptly: làm lạnh ngay lập tức.",
    "C": "Potentially (có khả năng) không hợp nghĩa.",
    "D": "Clearly (rõ ràng) không hợp nghĩa."
  },
  "d0174": {
    "intro": "Đối lập thời gian: lúc đầu không quen ↔ giờ thấy dễ dùng.",
    "A": "Initially: ban đầu chưa quen phần mềm.",
    "B": "Annually (hằng năm) không hợp nghĩa.",
    "C": "Successfully (thành công) không đi với were not familiar.",
    "D": "Inadvertently (vô tình) không hợp nghĩa."
  },
  "d0175": {
    "intro": "Lựa chọn thay cho việc đến văn phòng khi thời tiết xấu.",
    "A": "Carefully (cẩn thận) không thay thế cho việc đến văn phòng.",
    "B": "Work remotely: làm việc từ xa.",
    "C": "Eventually (cuối cùng) không hợp nghĩa.",
    "D": "Closely (chặt chẽ) không hợp nghĩa."
  },
  "d0176": {
    "intro": "Thông tin phải được giám đốc PR duyệt trước khi chia sẻ ra ngoài.",
    "A": "Certainly (chắc chắn) không hợp nghĩa.",
    "B": "Shared externally: chia sẻ ra bên ngoài công ty.",
    "C": "Deeply (sâu sắc) không đi với shared ở đây.",
    "D": "Utterly (hoàn toàn) không hợp nghĩa."
  },
  "d0177": {
    "intro": "In a strong display of confidence → hội đồng đồng lòng thông qua.",
    "A": "Superficially (hời hợt) mâu thuẫn với strong display of confidence.",
    "B": "Regularly (thường xuyên) không hợp với một quyết định sáp nhập.",
    "C": "Magnificently (lộng lẫy) không dùng cho việc phê duyệt.",
    "D": "Unanimously approved: nhất trí thông qua."
  },
  "d0178": {
    "intro": "Phát sóng trên cả radio và truyền hình → cùng lúc.",
    "A": "Instinctively (theo bản năng) không hợp nghĩa.",
    "B": "Simultaneously: phát đồng thời trên radio và TV.",
    "C": "Collectively (tập thể) không hợp nghĩa.",
    "D": "Mutually (lẫn nhau) không hợp nghĩa."
  },
  "d0179": {
    "intro": "Sau nhiều năm trì hoãn → cuối cùng cũng đạt được.",
    "A": "Thoroughly (kỹ lưỡng) không hợp nghĩa.",
    "B": "Distinctly (rõ ràng) không hợp nghĩa.",
    "C": "Eventually earned a degree: cuối cùng cũng lấy được bằng luật.",
    "D": "Already (đã rồi) không diễn tả kết quả sau một thời gian dài chờ đợi."
  },
  "d0180": {
    "intro": "Giải quyết mối lo của khách hàng một cách đều đặn là yếu tố then chốt.",
    "A": "Consistently: giải quyết một cách nhất quán, đều đặn.",
    "B": "Largely (phần lớn) không bổ nghĩa hợp lý cho addressing.",
    "C": "Hugely (cực kỳ) không bổ nghĩa cho hành động này.",
    "D": "Identically (giống hệt) không hợp nghĩa."
  },
  "d0181": {
    "intro": "Câu mệnh lệnh; cần trạng từ cho thấy thao tác rất dễ.",
    "A": "Mostly (phần lớn) không hợp nghĩa.",
    "B": "Simply highlight … and click: chỉ cần chọn rồi bấm nút.",
    "C": "Enough đứng sau tính từ/trạng từ, không đứng trước động từ.",
    "D": "Quite (khá) không bổ nghĩa cho động từ mệnh lệnh."
  },
  "d0182": {
    "intro": "Trước tính từ complete cần trạng từ chỉ mức độ.",
    "A": "Almost complete: gần như hoàn thành.",
    "B": "Nearby (gần đó) chỉ vị trí.",
    "C": "Anytime (bất cứ lúc nào) không bổ nghĩa cho tính từ.",
    "D": "Yet thường dùng trong câu phủ định/nghi vấn (not yet complete)."
  },
  "d0183": {
    "intro": "Thành ngữ just in time for something: vừa kịp cho.",
    "A": "Just in time for summer vacations: thưởng đến vừa kịp kỳ nghỉ hè.",
    "B": "As in time không phải cụm có nghĩa.",
    "C": "Only in time không phải cụm thông dụng.",
    "D": "By in time sai ngữ pháp."
  },
  "d0184": {
    "intro": "Thử đến khi đạt kết quả mong muốn → thử nhiều lần.",
    "A": "Soon (sớm) không hợp với until …",
    "B": "Suddenly (đột nhiên) không hợp nghĩa.",
    "C": "Well (tốt) không diễn tả việc lặp lại.",
    "D": "Repeatedly tested: thử nghiệm lặp đi lặp lại."
  },
  "d0185": {
    "intro": "Cụm cố định reasonably priced: giá cả phải chăng.",
    "A": "Closely priced không phải cụm có nghĩa.",
    "B": "Sparsely (thưa thớt) không đi với priced.",
    "C": "Most reasonably priced: có giá phải chăng nhất.",
    "D": "Absolutely (tuyệt đối) không đi với priced theo cách này."
  },
  "d0186": {
    "intro": "Có hai yếu tố (thiết kế tốt và vật liệu chất lượng) → quan trọng như nhau.",
    "A": "Gradually (dần dần) không hợp với một nhận định về mức độ quan trọng.",
    "B": "Enough đứng sau tính từ (important enough), không đứng trước.",
    "C": "Equally important: hai yếu tố quan trọng ngang nhau.",
    "D": "Well không bổ nghĩa cho tính từ important theo cách này."
  },
  "d0187": {
    "intro": "Cần trạng từ nói về chức vụ cũ của bà Ghazarian trước khi được bổ nhiệm.",
    "A": "Sincerely (chân thành) dùng cuối thư, không hợp nghĩa.",
    "B": "Immediately (ngay lập tức) không đi với một chức danh.",
    "C": "Solely (duy nhất) không hợp nghĩa.",
    "D": "Formerly our PR manager: trước đây là trưởng phòng PR, nay được bổ nhiệm làm phó chủ tịch."
  },
  "d0188": {
    "intro": "Báo giá sẽ được điều chỉnh theo kích thước khách cung cấp.",
    "A": "Namely (cụ thể là) dùng để liệt kê, không bổ nghĩa cho adjusted.",
    "B": "Adjusted accordingly: được điều chỉnh tương ứng.",
    "C": "Frequently (thường xuyên) không hợp nghĩa.",
    "D": "Supposedly (được cho là) không hợp nghĩa."
  },
  "d0189": {
    "intro": "Cơn bão hôm qua làm gián đoạn dịch vụ trong một thời gian.",
    "A": "Annually (hằng năm) mâu thuẫn với Yesterday's storm.",
    "B": "Anytime (bất cứ lúc nào) không bổ nghĩa cho động từ quá khứ này.",
    "C": "Whenever là liên từ, cần mệnh đề phía sau.",
    "D": "Temporarily interrupted: làm gián đoạn tạm thời."
  },
  "d0190": {
    "intro": "Sau are, trước cụm one meter wide cần trạng từ.",
    "A": "Tính từ, không bổ nghĩa cho cụm số đo.",
    "B": "Generally: vỉa hè nhìn chung rộng khoảng một mét.",
    "C": "Động từ, câu đã có động từ are.",
    "D": "Danh từ, không hợp vị trí."
  },
  "d0191": {
    "intro": "Within + khoảng thời gian: trong vòng.",
    "A": "Since đi với mốc thời gian, không đi với khoảng five business days.",
    "B": "Between cần hai mốc (between 3 and 5 days).",
    "C": "Within five business days: giao trong vòng 5 ngày làm việc.",
    "D": "Above (phía trên) không dùng cho thời hạn giao hàng."
  },
  "d0192": {
    "intro": "Hai vế trái ngược (có giảm giá ↔ vẫn bị chê kém); sau chỗ trống là cụm danh từ.",
    "A": "Far from (còn lâu mới) không tạo quan hệ nhượng bộ ở đây.",
    "B": "Despite its discounts: dù có giảm giá, gói cước vẫn bị nhiều người chê.",
    "C": "Among (trong số) không hợp nghĩa.",
    "D": "Instead of (thay vì) không hợp nghĩa."
  },
  "d0193": {
    "intro": "Chuẩn bị danh sách người tham chiếu trước khi nộp đơn.",
    "A": "Prior to applying: trước khi ứng tuyển (= before).",
    "B": "Outside of (bên ngoài) không hợp nghĩa.",
    "C": "In front of chỉ vị trí không gian.",
    "D": "According to (theo như) không hợp nghĩa."
  },
  "d0194": {
    "intro": "Giá vé cao (bất lợi) nhưng vẫn bán hết (tích cực) → nhượng bộ; phía sau là cụm danh từ.",
    "A": "Throughout (suốt) không tạo ý đối lập.",
    "B": "Except for (ngoại trừ) không hợp nghĩa.",
    "C": "Despite higher than average ticket prices: dù giá vé cao hơn bình thường.",
    "D": "Prior to (trước khi) không hợp nghĩa."
  },
  "d0195": {
    "intro": "Upon + V-ing: ngay khi làm gì.",
    "A": "Onto (lên trên) chỉ chuyển động, không đi với V-ing.",
    "B": "Unlike (không giống) không hợp nghĩa.",
    "C": "About (về) không hợp nghĩa.",
    "D": "Upon receiving the award: ngay khi nhận giải, bà ấy cảm ơn những người thầy lâu năm."
  },
  "d0196": {
    "intro": "Press on + bề mặt/bàn đạp: nhấn lên.",
    "A": "Press up không dùng cho việc nhấn bàn đạp.",
    "B": "Press lightly on the pedal: nhấn nhẹ lên bàn đạp.",
    "C": "Of không đi với press.",
    "D": "In không đi với press the pedal theo nghĩa này."
  },
  "d0197": {
    "intro": "Exit through + lối đi: ra ngoài qua.",
    "A": "Except (ngoại trừ) không hợp nghĩa.",
    "B": "Inside (bên trong) mâu thuẫn với exit.",
    "C": "Without (không có) không hợp nghĩa.",
    "D": "Exit through the doors: ra qua các cửa ở tầng dưới."
  },
  "d0198": {
    "intro": "With + danh từ: nhờ có, với.",
    "A": "Over (hơn, qua) không hợp nghĩa.",
    "B": "On không chỉ phương tiện/điều kiện ở đây.",
    "C": "At không hợp nghĩa.",
    "D": "With the additional funding: nhờ có thêm kinh phí, trường dự kiến tăng gấp đôi nhóm nghiên cứu."
  },
  "d0199": {
    "intro": "Cấu trúc alternate between A and B: luân phiên giữa A và B.",
    "A": "Along (dọc theo) không đi với alternate.",
    "B": "Against (chống lại) không hợp nghĩa.",
    "C": "Alternate between attending … and working …: luân phiên giữa nghe giới thiệu và làm việc với người hướng dẫn.",
    "D": "Near (gần) không hợp nghĩa."
  },
  "d0200": {
    "intro": "Cần từ chỉ nguyên nhân đứng trước cụm danh từ construction in progress.",
    "A": "Now that (vì) cần mệnh đề S + V.",
    "B": "While (trong khi) cần mệnh đề.",
    "C": "Even if (kể cả khi) cần mệnh đề.",
    "D": "Due to + cụm danh từ: do công trình đang thi công nên khách không được vào."
  },
  "d0201": {
    "intro": "Cần từ hạn định đứng trước ones (= fabric samples).",
    "A": "What không đứng trước ones theo cách này.",
    "B": "Whomever là đại từ chỉ người, không đi với ones.",
    "C": "Whichever ones you borrowed: bất kỳ mẫu vải nào bạn đã mượn.",
    "D": "Whose (của ai) không hợp nghĩa."
  },
  "d0202": {
    "intro": "Mệnh đề quan hệ sở hữu: trách nhiệm của các nhân viên đó.",
    "A": "Whose responsibilities: những nhân viên có nhiệm vụ xử lý bảng lương.",
    "B": "Which dùng cho vật và không chỉ sở hữu.",
    "C": "What không dùng làm đại từ quan hệ sau danh từ.",
    "D": "Who cần động từ ngay sau, không đứng trước danh từ responsibilities."
  },
  "d0203": {
    "intro": "Cần mệnh đề danh từ làm chủ ngữ cho should make sure, và từ đầu mệnh đề làm chủ ngữ cho has.",
    "A": "Whom là dạng tân ngữ, không làm chủ ngữ cho has.",
    "B": "Who không mở đầu mệnh đề chủ ngữ mang nghĩa bất kỳ ai.",
    "C": "Whoever has time …: bất kỳ ai còn thời gian cuối ngày.",
    "D": "Whose cần danh từ theo sau."
  },
  "d0204": {
    "intro": "Regardless of + mệnh đề danh từ; whether … chỉ hai khả năng có/không.",
    "A": "Even là trạng từ, không mở đầu mệnh đề sau of.",
    "B": "Regardless of whether …: bất kể ứng viên có được nhận hay không.",
    "C": "Although không đứng sau giới từ of.",
    "D": "Including (bao gồm) không đi với mệnh đề."
  },
  "d0205": {
    "intro": "Cấu trúc trang trọng Please be advised that + mệnh đề: xin lưu ý rằng.",
    "A": "Please be advised that we have had to cancel …: xin thông báo đơn hàng đã bị hủy.",
    "B": "Of không đi với một mệnh đề đầy đủ.",
    "C": "Whether (liệu) không hợp nghĩa thông báo.",
    "D": "Between không hợp nghĩa."
  },
  "d0207": {
    "intro": "Trước V-ing reviewing cần giới từ chỉ thời gian.",
    "A": "Now that cần mệnh đề S + V.",
    "B": "As though cần mệnh đề.",
    "C": "Before reviewing: họp trước khi xét thêm hồ sơ vay.",
    "D": "Often là trạng từ, không nối được cụm V-ing."
  },
  "d0208": {
    "intro": "Hai vế tương phản (không bắt buộc ↔ vẫn khuyên dùng); phía sau là mệnh đề.",
    "A": "Although + mệnh đề: dù không bắt buộc, ngân hàng vẫn khuyên khách đăng ký.",
    "B": "Instead là trạng từ, không nối hai mệnh đề.",
    "C": "Regardless cần of, và không đi với mệnh đề.",
    "D": "Despite đi với danh từ/V-ing, không đi với mệnh đề."
  },
  "d0209": {
    "intro": "Lần đầu tiên … kể từ khi trở thành phó chủ tịch.",
    "A": "Under (dưới) không hợp nghĩa.",
    "B": "Past (qua) không đi với V-ing.",
    "C": "Until (cho đến khi) không hợp với for the first time.",
    "D": "Since becoming …: kể từ khi lên làm phó chủ tịch."
  },
  "d0210": {
    "intro": "Sao lưu dữ liệu trước khi chuyển hệ thống; trước V-ing switching cần giới từ.",
    "A": "Before switching over: trước khi chuyển sang phần mềm mới.",
    "B": "Of không hợp nghĩa.",
    "C": "What không đứng trước V-ing để nối câu.",
    "D": "So không đi với V-ing."
  },
  "d0211": {
    "intro": "Cần đại từ làm tân ngữ cho on và cho discussed (everything (that) the group discussed).",
    "A": "Each cần danh từ hoặc of the …",
    "B": "Several cần danh từ số nhiều đi kèm.",
    "C": "Another (một cái khác) không hợp nghĩa.",
    "D": "Everything the focus group discussed: mọi điều nhóm đã thảo luận."
  },
  "d0212": {
    "intro": "Chỉ mục đích: in order to + V.",
    "A": "Considerably là trạng từ mức độ, không đứng trước động từ perfect.",
    "B": "In order to perfect: để hoàn thiện màn diễn.",
    "C": "Nevertheless (tuy nhiên) không hợp nghĩa.",
    "D": "As a result of đi với danh từ/V-ing."
  },
  "d0213": {
    "intro": "Cấu trúc However + tính từ/trạng từ + S + V: dù … đến đâu.",
    "A": "Rather (khá) không tạo mệnh đề nhượng bộ.",
    "B": "Seldom (hiếm khi) không hợp cấu trúc.",
    "C": "However poorly …: dù máy in chạy kém đến đâu, bản in vẫn dùng được.",
    "D": "Thoroughly (kỹ lưỡng) không đứng trước poorly."
  },
  "d0214": {
    "intro": "Set up an account with + tổ chức: mở tài khoản tại.",
    "A": "Of không dùng với ngân hàng trong cụm này.",
    "B": "About (về) không hợp nghĩa.",
    "C": "Over không hợp nghĩa.",
    "D": "An online account with Albright Bank: tài khoản trực tuyến tại ngân hàng Albright."
  },
  "d0215": {
    "intro": "Rely on/upon: dựa vào.",
    "A": "Onto không đi với rely.",
    "B": "Into không đi với rely.",
    "C": "Within không đi với rely.",
    "D": "Rely upon team leaders: dựa vào các trưởng nhóm."
  },
  "d0216": {
    "intro": "Vế sau phẩy là V-ing chỉ kết quả của việc thêm bác sĩ.",
    "A": "That không đứng sau dấu phẩy và cần mệnh đề S + V.",
    "B": "Thus allowing …: nhờ vậy khám được nhiều bệnh nhân hơn.",
    "C": "Which cần động từ chia thì phía sau, không phải V-ing.",
    "D": "So that cần mệnh đề S + V."
  },
  "d0217": {
    "intro": "Each of the + danh từ số nhiều: mỗi … trong số.",
    "A": "Which không hợp vị trí tân ngữ ở đây.",
    "B": "Other cần danh từ đi kèm.",
    "C": "Either chỉ dùng cho hai, còn ở đây có ba nhóm.",
    "D": "Target each of the three demographics: nhắm tới từng nhóm trong ba nhóm."
  },
  "d0218": {
    "intro": "Know + từ để hỏi + to V: biết khi nào/làm thế nào.",
    "A": "And không nối know với to V.",
    "B": "Knows when to update: biết khi nào nên đổi mới bộ sưu tập.",
    "C": "Need không đứng sau knows như vậy.",
    "D": "For không đi với to V ở đây."
  },
  "d0219": {
    "intro": "So … that; lớp học → được tham dự đông.",
    "A": "Well attended: có rất đông người tham gia.",
    "B": "Educated (được giáo dục) dùng cho người.",
    "C": "Gathered (được tập hợp) không dùng cho lớp học.",
    "D": "Protected (được bảo vệ) không hợp nghĩa."
  },
  "d0221": {
    "intro": "Ngọn núi rất khó leo → rất ít người lên tới đỉnh.",
    "A": "Any không làm chủ ngữ khẳng định như vậy.",
    "B": "Either (một trong hai) không hợp nghĩa.",
    "C": "Other cần danh từ đi kèm.",
    "D": "Few have reached its peak: rất ít người lên tới đỉnh."
  },
  "d0222": {
    "intro": "Appear to have + V3: dường như đã.",
    "A": "Arranged không đi với to have been added theo nghĩa này.",
    "B": "Permitted cần tân ngữ hoặc dạng bị động (be permitted to).",
    "C": "Transferred không hợp cấu trúc.",
    "D": "Appeared to have been added: đoạn cuối có vẻ được thêm vào sau."
  },
  "d0223": {
    "intro": "Bring together: tập hợp lại.",
    "A": "Because là liên từ, không đi với bring.",
    "B": "Either không đi với bring.",
    "C": "Between cần tân ngữ phía sau.",
    "D": "Will be brought together: sẽ được tập hợp lại."
  },
  "d0224": {
    "intro": "Nói về hai hãng phim → đại từ chỉ cả hai.",
    "A": "Several (vài) dùng cho nhiều hơn hai.",
    "B": "Everybody chỉ người và đi với động từ số ít.",
    "C": "Some (một số) không chỉ đúng hai đối tượng.",
    "D": "Both are successful: cả hai đều thành công."
  },
  "d0225": {
    "intro": "In addition to + V-ing: ngoài việc.",
    "A": "In addition to maintaining …: ngoài việc duy trì giấy phép, tài xế còn phải học định kỳ.",
    "B": "According to (theo như) không hợp nghĩa.",
    "C": "Inside (bên trong) không hợp nghĩa.",
    "D": "Within (trong vòng) không hợp nghĩa."
  },
  "d0226": {
    "intro": "Cần trạng từ chỉ nơi chốn, khớp với even in remote regions.",
    "A": "Decidedly (rõ ràng) không chỉ nơi chốn.",
    "B": "Furthermore (hơn nữa) dùng để nối ý.",
    "C": "Rather (khá) không hợp nghĩa.",
    "D": "Everywhere: sản phẩm có mặt khắp nơi, kể cả vùng xa xôi."
  },
  "d0227": {
    "intro": "Những phàn nàn khác ngoài những gì đã bàn trong cuộc họp.",
    "A": "Beyond those already discussed: ngoài những vấn đề đã thảo luận.",
    "B": "Between (giữa) không hợp nghĩa.",
    "C": "During (trong suốt) đi với khoảng thời gian.",
    "D": "Against (chống lại) không hợp nghĩa."
  },
  "d0228": {
    "intro": "Ask + whether/if + mệnh đề: hỏi liệu.",
    "A": "So không nối ask với mệnh đề.",
    "B": "About đi với danh từ/V-ing, không đi với mệnh đề there is …",
    "C": "Ask whether there is a train station …: hỏi xem có ga tàu gần đó không.",
    "D": "Of không đi với mệnh đề."
  },
  "d0229": {
    "intro": "Heading into + giai đoạn: bước vào, tiến tới.",
    "A": "Among (trong số) không hợp nghĩa.",
    "B": "Heading into the end of the fiscal year: khi bước vào cuối năm tài chính.",
    "C": "Around không đi với heading theo nghĩa thời gian này.",
    "D": "Between cần hai mốc."
  },
  "d0230": {
    "intro": "Giữa has và to expand cần quá khứ phân từ để tạo hiện tại hoàn thành: has + V3 + to V.",
    "A": "Trạng từ, không tạo thì hoàn thành với has.",
    "B": "Giới từ/liên từ, không đứng sau has.",
    "C": "Liên từ, cần mệnh đề phía sau.",
    "D": "Has promised to expand: đã hứa mở rộng thực đơn."
  },
  "d0231": {
    "intro": "Cụm from + mốc thời gian + onward: kể từ … trở đi.",
    "A": "Now không đứng trước một ngày cụ thể.",
    "B": "From May 1 onward: kể từ ngày 1/5 trở đi.",
    "C": "While cần mệnh đề phía sau.",
    "D": "When cần mệnh đề phía sau."
  },
  "d0232": {
    "intro": "Cần đại từ làm chủ ngữ cho seems, chỉ sự lựa chọn trong số các buổi hội thảo.",
    "A": "Whichever seems most interesting: buổi nào thấy thú vị nhất cũng được.",
    "B": "However là trạng từ, không làm chủ ngữ.",
    "C": "Everyone chỉ người, không hợp nghĩa.",
    "D": "Much không làm chủ ngữ cho seems ở đây."
  },
  "d0233": {
    "intro": "Cụm cố định in its entirety: toàn bộ, trọn vẹn.",
    "A": "Recorded in its entirety: ghi hình toàn bộ bài phát biểu.",
    "B": "In its system không hợp nghĩa.",
    "C": "Perception (nhận thức) không hợp nghĩa.",
    "D": "Estimation (ước lượng) không hợp nghĩa."
  },
  "d0234": {
    "intro": "Nhấn mạnh mệnh đề thời gian before the details are finalized.",
    "A": "Even before …: thậm chí trước khi chốt chi tiết, bà ấy vẫn ước tính được chi phí.",
    "B": "Some không đứng trước mệnh đề thời gian.",
    "C": "Such không hợp vị trí.",
    "D": "Else không đứng trước before."
  },
  "d0235": {
    "intro": "Cụm soon after + V-ing: ngay sau khi.",
    "A": "Very không bổ nghĩa cho after.",
    "B": "Enough không đứng trước after.",
    "C": "Rather không tạo nghĩa ngay sau khi.",
    "D": "Soon after returning: nộp báo cáo ngay sau khi đi công tác về."
  },
  "d0236": {
    "intro": "Cần đại từ chỉ người làm chủ ngữ cho could work overtime.",
    "A": "Anyone: hỏi xem có ai làm thêm giờ vào thứ Sáu được không.",
    "B": "Anywhere (bất cứ đâu) không làm chủ ngữ chỉ người.",
    "C": "Anyway (dù sao) là trạng từ.",
    "D": "Anyhow (bằng cách nào đó) là trạng từ."
  },
  "d0237": {
    "intro": "Cuối câu cần trạng từ chỉ nơi chốn bổ nghĩa cho reported.",
    "A": "Reported elsewhere: đã được báo cáo ở nơi khác.",
    "B": "Beyond là giới từ, cần tân ngữ.",
    "C": "Furthermore là từ nối, không đứng cuối câu như vậy.",
    "D": "Wherever là liên từ, cần mệnh đề."
  },
  "d0238": {
    "intro": "Rather than + V-ing: thay vì.",
    "A": "Rather than reducing staff: thay vì cắt giảm nhân sự, ban lãnh đạo giảm thưởng.",
    "B": "Whether cần mệnh đề hoặc to V.",
    "C": "Just as cần mệnh đề.",
    "D": "Namely (cụ thể là) không đứng đầu câu như vậy."
  },
  "d0239": {
    "intro": "Trước cụm danh từ cần giới từ; given = xét đến, căn cứ vào.",
    "A": "Given her strong negotiation skills: vì cô ấy đàm phán giỏi.",
    "B": "Deciding không có chủ ngữ hợp lý (cô ấy không quyết định kỹ năng).",
    "C": "Finding không hợp nghĩa.",
    "D": "Because phải là because of mới đi với cụm danh từ."
  },
  "d0240": {
    "intro": "Trước cụm danh từ cần giới từ chỉ nguyên nhân.",
    "A": "On behalf of (thay mặt cho) không hợp nghĩa.",
    "B": "Whether cần mệnh đề.",
    "C": "Moreover là từ nối, không đi với cụm danh từ.",
    "D": "As a result of the popularity: do loa bán chạy, sản lượng tăng gấp năm."
  },
  "d0241": {
    "intro": "Hai vế đối lập: album bán chậm ↔ vé hòa nhạc cháy hàng.",
    "A": "If only (giá như) không hợp nghĩa.",
    "B": "As long as (miễn là) chỉ điều kiện.",
    "C": "Even though: dù vé hòa nhạc bán hết, album vẫn bán chậm.",
    "D": "Provided that (với điều kiện) chỉ điều kiện."
  },
  "d0242": {
    "intro": "Phía sau là mệnh đề chỉ nơi chốn.",
    "A": "By the time chỉ thời gian.",
    "B": "As soon as chỉ thời gian.",
    "C": "Wherever …: có bán ở bất cứ nơi nào bán đồ bếp cao cấp.",
    "D": "Throughout là giới từ, không đi với mệnh đề."
  },
  "d0243": {
    "intro": "Phía sau là mệnh đề chỉ nguyên nhân.",
    "A": "But that không dùng để mở câu chỉ lý do.",
    "B": "Due to đi với danh từ/V-ing, không đi với mệnh đề.",
    "C": "Notwithstanding (mặc dù) chỉ nhượng bộ, sai nghĩa.",
    "D": "Since …: vì đang khuyến mãi nên cửa hàng đông hơn thường lệ."
  },
  "d0244": {
    "intro": "Whether A or B: dù là A hay B.",
    "A": "Rather không mở đầu mệnh đề.",
    "B": "Either … or nghĩa là hoặc A hoặc B, không mở đầu mệnh đề này được.",
    "C": "Even không mở đầu mệnh đề.",
    "D": "Whether … six months or a year: dù gói 6 tháng hay 1 năm đều được giảm giá."
  },
  "d0245": {
    "intro": "Điều kiện + hậu quả nếu không làm: or = nếu không thì.",
    "A": "But (nhưng) không diễn tả hậu quả.",
    "B": "Or he will be unable …: nếu không gia hạn thì sẽ không vào được phòng tập.",
    "C": "So (vì vậy) sai logic.",
    "D": "Not không nối hai mệnh đề."
  },
  "d0246": {
    "intro": "Cụm cố định Unless otherwise stated: trừ khi có thông báo khác.",
    "A": "While otherwise stated không có nghĩa.",
    "B": "Still không mở mệnh đề.",
    "C": "Unless otherwise stated: trừ khi có thông báo khác.",
    "D": "Whereas không tạo cụm này."
  },
  "d0247": {
    "intro": "Nối hai mệnh đề: việc sửa chữa bắt đầu sau khi được duyệt.",
    "A": "Also là trạng từ, không nối mệnh đề.",
    "B": "Pending là giới từ, đi với danh từ.",
    "C": "Unless (trừ khi) sai logic.",
    "D": "Once the board authorizes …: một khi hội đồng phê duyệt."
  },
  "d0248": {
    "intro": "Phía sau là mệnh đề điều kiện về thời tiết.",
    "A": "Rather than không đi với mệnh đề.",
    "B": "Assuming that the weather is pleasant: nếu thời tiết đẹp.",
    "C": "Owing to đi với danh từ.",
    "D": "Hence là trạng từ nối."
  },
  "d0249": {
    "intro": "Bài thuyết trình bắt đầu ngay khi khán giả ngồi vào chỗ.",
    "A": "Even if (kể cả khi) không hợp nghĩa.",
    "B": "As soon as: ngay khi mọi người đã ngồi.",
    "C": "Prior to đi với danh từ/V-ing.",
    "D": "By means of đi với danh từ."
  },
  "d0250": {
    "intro": "Only after: chỉ sau khi — nhấn mạnh điều kiện bắt buộc.",
    "A": "When after sai ngữ pháp.",
    "B": "Only after a customer has presented a receipt: chỉ hoàn tiền khi có hóa đơn.",
    "C": "Yet không đứng trước after.",
    "D": "Still không tạo nghĩa điều kiện."
  },
  "d0251": {
    "intro": "Tích điểm mỗi lần mua vé → hành động lặp lại.",
    "A": "Whatever cần làm chủ ngữ/tân ngữ trong mệnh đề.",
    "B": "Instead là trạng từ.",
    "C": "Whenever they buy a plane ticket: mỗi khi mua vé.",
    "D": "That không hợp nghĩa."
  },
  "d0252": {
    "intro": "Thuê ngoài trong trường hợp nhà máy trong nước không kịp đáp ứng.",
    "A": "But for là giới từ, không đi với mệnh đề.",
    "B": "In case …: phòng khi/trong trường hợp nhà máy trong nước quá tải.",
    "C": "So that chỉ mục đích, sai nghĩa.",
    "D": "Up to không nối mệnh đề."
  },
  "d0253": {
    "intro": "In that + mệnh đề: ở chỗ là, giải thích cho nhận định trước.",
    "A": "Democratic in that she includes her staff: dân chủ ở chỗ cho nhân viên cùng ra quyết định.",
    "B": "For example cần dấu câu ngăn cách.",
    "C": "So that chỉ mục đích.",
    "D": "Rather than không hợp nghĩa."
  },
  "d0254": {
    "intro": "Đối lập: vài trò chơi không hút khách ↔ năm vẫn có lãi; phía sau là mệnh đề.",
    "A": "Despite đi với danh từ/V-ing.",
    "B": "Moreover là từ nối, không đi với mệnh đề phụ.",
    "C": "Even though …: dù vài trò mới không được ưa chuộng.",
    "D": "On the contrary không mở mệnh đề phụ."
  },
  "d0255": {
    "intro": "Ngay khi tờ rơi in xong, cô ấy sẽ đi phát.",
    "A": "Other than là giới từ.",
    "B": "As soon as the flyers have been printed: ngay khi in xong.",
    "C": "In addition to là giới từ.",
    "D": "So that chỉ mục đích, sai nghĩa."
  },
  "d0256": {
    "intro": "Trước V-ing reviewing cần giới từ chỉ trình tự thời gian.",
    "A": "If cần mệnh đề.",
    "B": "Beside (bên cạnh) chỉ vị trí.",
    "C": "After reviewing …: sau khi xem nhiều địa điểm, ông ấy chọn trung tâm Huxley.",
    "D": "Meanwhile là trạng từ."
  },
  "d0257": {
    "intro": "Đối lập; phía sau là cụm danh từ.",
    "A": "Although cần mệnh đề.",
    "B": "Despite the low number of attendees: dù ít người tham dự.",
    "C": "Regardless cần of.",
    "D": "Nevertheless là trạng từ nối."
  },
  "d0258": {
    "intro": "Không được tuyển nhân viên mới trừ khi có phép của trụ sở chính.",
    "A": "Furthermore là từ nối.",
    "B": "Without đi với danh từ/V-ing, không đi với mệnh đề.",
    "C": "Excluding đi với danh từ.",
    "D": "Unless prior permission has been granted: trừ khi đã được cho phép."
  },
  "d0259": {
    "intro": "Đối lập; phía sau là cụm danh từ.",
    "A": "Despite a significant rise in demand: dù nhu cầu tăng mạnh.",
    "B": "Although cần mệnh đề.",
    "C": "Since (vì) sai nghĩa.",
    "D": "However là trạng từ nối."
  },
  "d0260": {
    "intro": "Nối hai mệnh đề tương phản nhẹ: khuyến khích tham gia ↔ giới hạn mỗi năm một buổi.",
    "A": "Such as dùng để liệt kê ví dụ.",
    "B": "Nevertheless là trạng từ, không nối hai mệnh đề bằng dấu phẩy.",
    "C": "Because sai nghĩa.",
    "D": "Although staff members are limited …: dù mỗi người chỉ được một buổi miễn phí."
  },
  "d0261": {
    "intro": "But nối: chủ yếu cho nhân viên toàn thời gian, nhưng bán thời gian cũng được mời.",
    "A": "Also welcome: nhân viên bán thời gian cũng được chào đón.",
    "B": "Therefore (vì vậy) sai logic.",
    "C": "Beside là giới từ.",
    "D": "Yet không đứng ở vị trí này."
  },
  "d0262": {
    "intro": "Trước cụm danh từ cần giới từ chỉ nguyên nhân.",
    "A": "Except for (ngoại trừ) sai nghĩa.",
    "B": "Because of a shipping problem: do sự cố vận chuyển.",
    "C": "However là trạng từ.",
    "D": "Although cần mệnh đề."
  },
  "d0263": {
    "intro": "Phía sau là mệnh đề chỉ mục đích.",
    "A": "In order to cần V nguyên thể, không đi với mệnh đề.",
    "B": "So that both parties could finish …: để hai bên xem xong hợp đồng sớm.",
    "C": "Such as dùng để liệt kê.",
    "D": "Even so (dù vậy) sai nghĩa."
  },
  "d0264": {
    "intro": "Đối lập; phía sau là cụm danh từ.",
    "A": "Despite the company's continuous effort: dù đã liên tục nỗ lực.",
    "B": "Now that cần mệnh đề.",
    "C": "Nonetheless là trạng từ nối.",
    "D": "Yet là liên từ, không đứng trước cụm danh từ."
  },
  "d0265": {
    "intro": "Cấu trúc As + V3: như đã …",
    "A": "As mentioned: như đã đề cập trong cuộc họp tuần trước.",
    "B": "If mentioned không hợp nghĩa.",
    "C": "After mentioned sai ngữ pháp.",
    "D": "For không đi với V3."
  },
  "d0266": {
    "intro": "While = although: đối lập giữa có ngân sách mua máy tính ↔ chưa thay được máy photo.",
    "A": "But không đứng đầu mệnh đề phụ như vậy.",
    "B": "While we have the budget …: dù có ngân sách mua máy tính mới.",
    "C": "Before (trước khi) sai nghĩa.",
    "D": "However là trạng từ nối."
  },
  "d0267": {
    "intro": "Phía sau là mệnh đề chỉ thời gian.",
    "A": "About là giới từ.",
    "B": "Except là giới từ.",
    "C": "After all the applications are received: sau khi nhận đủ hồ sơ.",
    "D": "With là giới từ."
  },
  "d0268": {
    "intro": "Vế đầu là nguyên nhân dẫn tới dời lịch họp.",
    "A": "Since …: vì giám đốc tài chính đi công tác.",
    "B": "Either không mở mệnh đề nguyên nhân.",
    "C": "How không hợp nghĩa.",
    "D": "That không mở mệnh đề trạng ngữ."
  },
  "d0269": {
    "intro": "Đối lập: có nhiều ý tưởng ↔ không ý tưởng nào vừa ngân sách.",
    "A": "Why không hợp nghĩa.",
    "B": "Whether không hợp nghĩa.",
    "C": "Although several ideas have been suggested: dù có nhiều ý tưởng.",
    "D": "Unless (trừ khi) sai logic."
  },
  "d0270": {
    "intro": "Now that + mệnh đề: vì giờ đây (việc gì đã xảy ra).",
    "A": "Even so là cụm nối, không mở mệnh đề phụ.",
    "B": "In particular không mở mệnh đề.",
    "C": "Now that the campaign has ended: vì chiến dịch đã kết thúc.",
    "D": "For instance không mở mệnh đề."
  },
  "d0271": {
    "intro": "Trước danh từ goods cần tính từ.",
    "A": "Regional goods: hàng hóa đặc sản địa phương.",
    "B": "Trạng từ, không bổ nghĩa cho danh từ.",
    "C": "Danh từ số ít, không ghép tự nhiên với goods.",
    "D": "Danh từ số nhiều, không ghép với goods."
  },
  "d0272": {
    "intro": "And surrounding areas → danh từ trước đó phải là một khu vực địa lý.",
    "A": "Family (gia đình) không có khu vực lân cận.",
    "B": "World (thế giới) không đi với surrounding areas.",
    "C": "Company (công ty) không phải khu vực địa lý.",
    "D": "The city and surrounding areas: thành phố và các vùng lân cận."
  },
  "d0273": {
    "intro": "Trước cụm danh từ next electricity bill cần tính từ sở hữu.",
    "A": "You là đại từ nhân xưng, không đứng trước danh từ.",
    "B": "Yours là đại từ sở hữu, đứng một mình.",
    "C": "Yourself là đại từ phản thân.",
    "D": "Your next electricity bill: hóa đơn điện tới của bạn."
  },
  "d0274": {
    "intro": "Nhìn qua cửa sổ → view … through the windows.",
    "A": "Up không diễn tả việc nhìn qua cửa sổ.",
    "B": "Except (ngoại trừ) không hợp nghĩa.",
    "C": "Onto chỉ hướng nhìn ra một chỗ (a view onto the garden), không đi với windows ở đây.",
    "D": "Through the south-facing windows: ngắm biển qua cửa sổ hướng nam."
  },
  "d0275": {
    "intro": "Cấu trúc would like + to V: muốn làm gì.",
    "A": "Would like to arrange a meeting: muốn sắp xếp một cuộc họp.",
    "B": "Would like không đi với V-ing.",
    "C": "Having arranged không đi sau would like.",
    "D": "Danh từ arrangement không nhận tân ngữ a meeting."
  },
  "d0276": {
    "intro": "Cụm quen thuộc conveniently located: ở vị trí thuận tiện.",
    "A": "Regularly (thường xuyên) không đi với located.",
    "B": "Conveniently located near the train station: nằm ở vị trí thuận tiện gần ga tàu.",
    "C": "Brightly (sáng sủa) không đi với located.",
    "D": "Collectively (tập thể) không hợp nghĩa."
  },
  "d0277": {
    "intro": "Because of + cụm danh từ.",
    "A": "Are delayed là động từ chia thì, không đứng sau because of.",
    "B": "To delay là động từ nguyên thể.",
    "C": "Transportation delays: sự chậm trễ giao thông do thời tiết mùa đông.",
    "D": "Had delayed là động từ chia thì."
  },
  "d0278": {
    "intro": "Sửa vấn đề nhỏ trước khi chúng thành vấn đề lớn.",
    "A": "As a result (kết quả là) không nối mệnh đề như vậy.",
    "B": "In addition (thêm vào đó) không nối mệnh đề.",
    "C": "Although (mặc dù) sai logic.",
    "D": "Before they become big ones: trước khi thành chuyện lớn."
  },
  "d0279": {
    "intro": "Giữa is và phân từ organized cần trạng từ.",
    "A": "Tính từ, không bổ nghĩa cho phân từ organized.",
    "B": "V-ing, không hợp vị trí.",
    "C": "Tính từ so sánh nhất, không hợp vị trí.",
    "D": "Clearly organized: được sắp xếp rõ ràng."
  },
  "d0280": {
    "intro": "Be recognized as: được công nhận/biết đến là.",
    "A": "Recognized as a company that employs workers from all over the world.",
    "B": "Permitted as không hợp nghĩa.",
    "C": "Prepared as không hợp nghĩa.",
    "D": "Controlled as không hợp nghĩa."
  },
  "d0281": {
    "intro": "Giới từ chỉ thời gian trước mốc 4:00 P.M.",
    "A": "Later là trạng từ, không đứng trước mốc giờ.",
    "B": "After 4:00 P.M.: sau 4 giờ chiều sẽ xử lý vào ngày làm việc kế tiếp.",
    "C": "Than cần có từ so sánh đi trước.",
    "D": "Often là trạng từ tần suất."
  },
  "d0282": {
    "intro": "Tính từ bổ nghĩa cho mathematics skills.",
    "A": "Adjusted (được điều chỉnh) không hợp nghĩa.",
    "B": "Advanced mathematics skills: kỹ năng toán nâng cao.",
    "C": "Eager (háo hức) dùng cho người.",
    "D": "Faithful (trung thành) dùng cho người."
  },
  "d0285": {
    "intro": "Giữa a và danh từ revision cần tính từ.",
    "A": "Động từ, không bổ nghĩa cho danh từ.",
    "B": "Danh từ, không ghép với revision.",
    "C": "Danh từ, không ghép với revision.",
    "D": "A creative revision: sự cải tiến mang tính sáng tạo."
  },
  "d0286": {
    "intro": "Unless = if … not: trừ khi.",
    "A": "Even không nối hai mệnh đề.",
    "B": "Unless they submit a special request: ở ghép trừ khi có yêu cầu phòng đơn.",
    "C": "Similarly là trạng từ.",
    "D": "Also là trạng từ."
  },
  "d0288": {
    "intro": "Feel + tính từ; feel confident about: thấy tin tưởng về.",
    "A": "Careful (cẩn thận) không làm tăng quyên góp.",
    "B": "Helpful (hữu ích) không đi với feel about the economy.",
    "C": "Feel confident about the economy: tin tưởng vào kinh tế thì quyên góp nhiều hơn.",
    "D": "Durable (bền) dùng cho đồ vật."
  },
  "d0289": {
    "intro": "Mệnh đề rút gọn When (it is) … applied; bổ nghĩa cho applied cần trạng từ.",
    "A": "Tính từ, không bổ nghĩa cho phân từ applied.",
    "B": "Động từ, không hợp vị trí.",
    "C": "Consistently applied: thoa đều đặn.",
    "D": "V-ing, không hợp vị trí."
  },
  "d0290": {
    "intro": "Phần mềm sẵn sàng để làm gì vào ngày 1/11.",
    "A": "Ready to launch: sẵn sàng ra mắt.",
    "B": "Facilitate (tạo điều kiện) cần tân ngữ.",
    "C": "Arise (nảy sinh) dùng cho vấn đề.",
    "D": "Exert (gắng sức) cần tân ngữ."
  },
  "d0301": {
    "intro": "Trước danh từ group cần tính từ sở hữu.",
    "A": "Her group: nhóm của cô ấy đạt mức tăng trưởng cao nhất.",
    "B": "Hers là đại từ sở hữu, đứng một mình.",
    "C": "Herself là đại từ phản thân.",
    "D": "She là đại từ chủ ngữ, không đứng trước danh từ."
  },
  "d0302": {
    "intro": "Liệt kê: photography, drawing, and other arts.",
    "A": "Yet (tuy nhiên) không dùng để liệt kê.",
    "B": "But (nhưng) không dùng để liệt kê.",
    "C": "And other arts: và các môn nghệ thuật khác.",
    "D": "Thus (do đó) không dùng để liệt kê."
  },
  "d0303": {
    "intro": "Giữa be và phân từ secured cần trạng từ.",
    "A": "Safely secured: được cố định an toàn.",
    "B": "Tính từ, không bổ nghĩa cho phân từ.",
    "C": "Tính từ so sánh hơn, không hợp vị trí.",
    "D": "Danh từ, không hợp vị trí."
  },
  "d0304": {
    "intro": "Danh từ ghép cố định sales figures: số liệu doanh số.",
    "A": "Sale figures không phải cách nói chuẩn.",
    "B": "Selling figures không phải cách nói chuẩn.",
    "C": "Sold không ghép với figures.",
    "D": "Sales figures: số liệu bán hàng tăng 5%."
  },
  "d0305": {
    "intro": "Choose either A or B: chọn A hoặc B.",
    "A": "Choose either free housing or a stipend: chọn nhà ở miễn phí hoặc tiền trợ cấp.",
    "B": "Wonder (tự hỏi) không đi với either … or như vậy.",
    "C": "Apply cần for.",
    "D": "Rent (thuê) không hợp với a stipend."
  },
  "d0306": {
    "intro": "Sau most, trước danh từ production unit cần tính từ.",
    "A": "Most effective: đơn vị sản xuất hiệu quả nhất.",
    "B": "Danh từ, không đứng sau most bổ nghĩa cho danh từ.",
    "C": "Trạng từ, không bổ nghĩa cho danh từ.",
    "D": "V-ing, không hợp nghĩa."
  },
  "d0308": {
    "intro": "Vế sau là lý do vắng mặt.",
    "A": "Following là giới từ, không nối mệnh đề.",
    "B": "Because he has a dentist appointment: vì có lịch hẹn nha sĩ.",
    "C": "Including là giới từ.",
    "D": "Likewise là trạng từ."
  },
  "d0359": {
    "intro": "Classes on + chủ đề: lớp học về.",
    "A": "At không dùng để nói chủ đề lớp học.",
    "B": "Classes to using không tự nhiên.",
    "C": "By không chỉ chủ đề.",
    "D": "Classes on using the new software: lớp hướng dẫn dùng phần mềm mới."
  },
  "d0731": {
    "intro": "Trước cụm danh từ a slight decline in revenue cần giới từ nhượng bộ.",
    "A": "Aside phải đi với from (aside from).",
    "B": "Despite a slight decline: dù doanh thu giảm nhẹ, công ty vẫn mở rộng.",
    "C": "Becoming không hợp cấu trúc và nghĩa.",
    "D": "Often là trạng từ."
  },
  "d0732": {
    "intro": "Over the past ten years: trong mười năm qua (đi với hiện tại hoàn thành).",
    "A": "Over the past ten years.",
    "B": "Into (vào trong) không hợp nghĩa.",
    "C": "Since đi với mốc thời gian, không đi với khoảng the past ten years.",
    "D": "Beside (bên cạnh) không hợp nghĩa."
  },
  "d0753": {
    "intro": "Cần mệnh đề danh từ làm chủ ngữ cho is required; từ đầu mệnh đề làm chủ ngữ cho prepares.",
    "A": "Whoever prepares …: bất kỳ ai chuẩn bị hồ sơ bệnh án đều phải bảo mật.",
    "B": "Who không mở mệnh đề chủ ngữ mang nghĩa bất kỳ ai.",
    "C": "Whose cần danh từ theo sau.",
    "D": "What không chỉ người."
  },
  "d0771": {
    "intro": "Ở nhà để có thể hoàn thành báo cáo vào ngày mai.",
    "A": "Can finish: có thể hoàn thành mà không bị phân tâm.",
    "B": "Would finish mang nghĩa giả định hoặc tương lai trong quá khứ.",
    "C": "Quá khứ đơn, mâu thuẫn với tomorrow.",
    "D": "Hiện tại hoàn thành tiếp diễn, không hợp nghĩa."
  },
  "d0772": {
    "intro": "Một khả năng cụ thể đã làm được trong quá khứ → was able to.",
    "A": "Had to (đã phải) chỉ sự bắt buộc.",
    "B": "Would không diễn tả việc đã làm được.",
    "C": "Could thường nói khả năng chung, ít dùng cho một lần làm được cụ thể.",
    "D": "Was able to get out: mọi người đã thoát ra được."
  },
  "d0773": {
    "intro": "Vế 1 là lời cấm, vế 2 là hậu quả có thể xảy ra.",
    "A": "Won't/can't không diễn tả lời cấm và khả năng.",
    "B": "Mustn't play / may hurt: không được nghịch dao, có thể bị thương.",
    "C": "Shouldn't nhẹ hơn lời cấm; must hurt sai nghĩa.",
    "D": "Can't/shouldn't không diễn tả hậu quả có thể xảy ra."
  },
  "d0784": {
    "intro": "Phòng chờ chỉ dành cho phụ nữ và trẻ em → nhắc rằng ông không nên ngồi đó.",
    "A": "Oughtn't to be sitting: ông không nên ngồi ở đây.",
    "B": "Can't mang nghĩa không thể, kém phù hợp với lời nhắc lịch sự này.",
    "C": "Won't (sẽ không) không hợp nghĩa.",
    "D": "Needn't (không cần) không hợp nghĩa."
  },
  "d0860": {
    "intro": "To V đầu câu chỉ mục đích; have to + V nguyên thể.",
    "A": "To get / study: để đạt điểm cao, bạn phải học chăm hơn.",
    "B": "Get đầu câu thiếu to, không diễn tả mục đích.",
    "C": "Thiếu to ở đầu; sau have to không dùng dạng tiếp diễn.",
    "D": "Have to đã có to, không thêm to lần nữa."
  },
  "d0957": {
    "intro": "Tính từ dài: more + adj + than.",
    "A": "As … than sai (so sánh bằng là as … as).",
    "B": "So sánh nhất không đi với they were many years ago.",
    "C": "More popular than: phổ biến hơn trước kia.",
    "D": "Most … than sai cấu trúc."
  },
  "d0958": {
    "intro": "So sánh hơn của tính từ dài modern: more modern.",
    "A": "Phải là much more modern, và than không đứng trước danh từ như vậy.",
    "B": "So sánh nhất cần một nhóm để so sánh.",
    "C": "Modern as không phải cấu trúc hoàn chỉnh (as modern as).",
    "D": "More modern tools: công cụ hiện đại hơn."
  },
  "d0959": {
    "intro": "So sánh kém: less + adj + than.",
    "A": "Less … as sai cấu trúc.",
    "B": "Not so … than sai; đúng là not so … as.",
    "C": "Less convenient than: kém tiện hơn.",
    "D": "So sánh nhất không đi với as."
  },
  "d0960": {
    "intro": "So sánh kép với tính từ dài: more and more + adj (ngày càng).",
    "A": "Most and most không tồn tại.",
    "B": "The more attractive dùng trong cấu trúc the more …, the more …",
    "C": "Much and more không phải cấu trúc so sánh kép.",
    "D": "More and more attractive: ngày càng hấp dẫn."
  },
  "d0961": {
    "intro": "Khoảng cách địa lý → farther than.",
    "A": "Farther: xa hơn về khoảng cách.",
    "B": "Further thường dùng theo nghĩa trừu tượng (thêm nữa); ở đây farther chuẩn hơn.",
    "C": "Far là dạng nguyên, không đi với than.",
    "D": "Farer không tồn tại."
  },
  "d0962": {
    "intro": "Well là trạng từ bất quy tắc: well → better.",
    "A": "Well là dạng nguyên, không đi với than.",
    "B": "Sings better than: hát hay hơn.",
    "C": "Gooder không tồn tại.",
    "D": "Không dùng more good."
  },
  "d0963": {
    "intro": "Hỏi về lựa chọn yêu thích nhất trong nhóm (Of all …).",
    "A": "Like best cũng dùng được, nhưng đáp án chuẩn của câu là the best.",
    "B": "Like the best: thích cây bút nào nhất.",
    "C": "Most không phải dạng so sánh nhất của well trong cấu trúc này.",
    "D": "The most không dùng với like trong câu này."
  },
  "d0964": {
    "intro": "So sánh kép: The + so sánh hơn …, the + so sánh hơn …",
    "A": "Early là dạng nguyên.",
    "B": "Earliest là so sánh nhất.",
    "C": "The earlier we start, the sooner we will be back: đi càng sớm về càng sớm.",
    "D": "Không dùng more early."
  },
  "d0965": {
    "intro": "Cụm cố định The sooner, the better: càng sớm càng tốt.",
    "A": "Better: so sánh hơn bất quy tắc của good.",
    "B": "Best là so sánh nhất.",
    "C": "Good là dạng nguyên.",
    "D": "Không dùng more good."
  },
  "d0966": {
    "intro": "So sánh kép: The harder …, the + so sánh hơn …",
    "A": "The poorest là so sánh nhất.",
    "B": "The poorer he becomes: càng làm càng nghèo.",
    "C": "Poor là tính từ ngắn, dùng poorer.",
    "D": "Thiếu the ở vế thứ hai."
  },
  "q0001": {
    "intro": "Until local prices went down last month: việc mua kéo dài liên tục đến một mốc quá khứ.",
    "A": "Hiện tại tiếp diễn, không khớp với mốc quá khứ.",
    "B": "Tương lai tiếp diễn, sai thời gian.",
    "C": "Hiện tại hoàn thành tiếp diễn kéo dài đến hiện tại, nhưng việc mua đã dừng vào tháng trước.",
    "D": "Had been buying: đã mua liên tục cho đến khi giá giảm vào tháng trước."
  },
  "q0002": {
    "intro": "Câu thiếu động từ chính cho Mr. Shang; While (dù) chỉ sự nhượng bộ.",
    "A": "V-ing không làm động từ chính.",
    "B": "To V không làm động từ chính.",
    "C": "Will consider: dù không hào hứng, ông ấy vẫn sẽ cân nhắc các đề xuất.",
    "D": "Consider không chia theo chủ ngữ số ít Mr. Shang."
  },
  "q0003": {
    "intro": "Câu thiếu động từ chính chủ động; bối cảnh quá khứ (last week, were obligated).",
    "A": "To have urged không làm động từ chính.",
    "B": "Had urged: bà ấy đã hối thúc mọi nhân viên đến cuộc họp.",
    "C": "Tương lai hoàn thành, mâu thuẫn với last week.",
    "D": "Bị động, sai nghĩa: bà ấy là người hối thúc, phía sau còn tân ngữ all employees."
  },
  "q0004": {
    "intro": "Mệnh đề chính would have been → điều kiện loại 3, mệnh đề if dùng quá khứ hoàn thành.",
    "A": "Hiện tại đơn, dùng cho điều kiện loại 1.",
    "B": "Will không dùng trong mệnh đề if.",
    "C": "Had arrived: nếu tàu đến đúng giờ (thực tế đã trễ).",
    "D": "V-ing không làm động từ của mệnh đề if."
  },
  "q0005": {
    "intro": "Điều kiện loại 1: mệnh đề if dùng hiện tại đơn; chủ ngữ the need số ít.",
    "A": "Arise không chia theo chủ ngữ số ít.",
    "B": "If the need arises: nếu có nhu cầu.",
    "C": "Quá khứ hoàn thành, dùng cho điều kiện loại 3.",
    "D": "V-ing không làm động từ chính."
  },
  "q0007": {
    "intro": "Sự cho phép phải được xin → bị động sau must: must be + V3.",
    "A": "Must không đi với to V.",
    "B": "Must không đi trực tiếp với V3.",
    "C": "Must be obtained: phải được cấp phép trước khi dùng logo.",
    "D": "Must không đi với V-ing."
  },
  "q0011": {
    "intro": "Mệnh đề thời gian After … dùng hiện tại để chỉ tương lai/quy định chung.",
    "A": "Quá khứ đơn, không khớp với mệnh đề chính ở hiện tại.",
    "B": "Hiện tại tiếp diễn không dùng cho quy định chung này.",
    "C": "Không dùng tương lai trong mệnh đề thời gian.",
    "D": "After the lease expires: sau khi hết hạn thuê, khách được chọn mua hoặc trả xe."
  },
  "q0013": {
    "intro": "Ở nhà để có thể hoàn thành báo cáo vào ngày mai.",
    "A": "Can finish: có thể hoàn thành mà không bị phân tâm.",
    "B": "Would finish mang nghĩa giả định hoặc tương lai trong quá khứ.",
    "C": "Quá khứ đơn, mâu thuẫn với tomorrow.",
    "D": "Hiện tại hoàn thành tiếp diễn, không hợp nghĩa."
  },
  "q0014": {
    "intro": "Unless = If … not; mệnh đề Unless ở hiện tại → mệnh đề chính dùng tương lai đơn.",
    "A": "Hiện tại hoàn thành, không hợp với after the holiday.",
    "B": "V-ing không làm động từ chính.",
    "C": "Will commence: việc lát sàn sẽ bắt đầu sau kỳ nghỉ.",
    "D": "Quá khứ đơn, sai thời gian."
  },
  "q0015": {
    "intro": "Việc giúp đỡ diễn ra trong thời gian bà Cheng đi công tác sắp tới.",
    "A": "Will assist: ông Jones sẽ hỗ trợ khách hàng của bà Cheng.",
    "B": "Quá khứ đơn, không khớp với while she is on a business trip.",
    "C": "To V không làm động từ chính.",
    "D": "Bị động, sai nghĩa: ông ấy là người hỗ trợ, phía sau còn tân ngữ."
  },
  "q0019": {
    "intro": "Chủ ngữ updates (các bản cập nhật) được cần đến → bị động.",
    "A": "Chủ động, sai nghĩa: bản cập nhật không tự cần cái gì.",
    "B": "V-ing không làm động từ chính.",
    "C": "If updates are needed: xem có cần cập nhật không.",
    "D": "To be needed không làm động từ chính."
  },
  "q0024": {
    "intro": "Câu đang thiếu động từ chính đã chia thì.",
    "A": "Bị động sai nghĩa: công ty chủ động triển khai, và phía sau còn tân ngữ an online system.",
    "B": "Dạng nguyên thể, không làm động từ chính được.",
    "C": "Has implemented: hiện tại hoàn thành chủ động — công ty đã triển khai hệ thống.",
    "D": "Dạng nguyên thể, không làm động từ chính được."
  },
  "q0028": {
    "intro": "Việc sửa chữa bắt đầu từ trước và vẫn đang tiếp diễn (khi nào xong thì sản xuất lại).",
    "A": "V-ing không làm động từ chính.",
    "B": "Quá khứ hoàn thành, nghĩa là đã xong, mâu thuẫn với when she has finished.",
    "C": "Has been making repairs: đang sửa và chưa xong.",
    "D": "Bị động, sai nghĩa và sai thì."
  },
  "q0034": {
    "intro": "For the past decade: hành động kéo dài từ quá khứ đến hiện tại.",
    "A": "Would have been offering mang nghĩa giả định.",
    "B": "Tương lai tiếp diễn, sai với for the past decade.",
    "C": "Has been offering: phục vụ thực đơn đặc biệt liên tục suốt 10 năm qua.",
    "D": "Hiện tại tiếp diễn không đi với for the past decade."
  },
  "q0050": {
    "intro": "Câu phức có hai mệnh đề, phân tích từng mệnh đề (theo cách phân tích của bộ đề, phần đi sau động từ được xem là bổ ngữ).",
    "A": "Mệnh đề thứ hai cũng có bổ ngữ (at home), nên không phải S-V.",
    "B": "Cả hai mệnh đề đều có phần bổ ngữ phía sau động từ.",
    "C": "S-V-C, S-V-C: it + rained + a lot; we + stayed + at home.",
    "D": "Mệnh đề đầu có a lot đi sau động từ, nên không phải S-V."
  },
  "q0191": {
    "intro": "Có and nối personal và business → cặp both A and B.",
    "A": "Whether đi với or.",
    "B": "Either đi với or.",
    "C": "Every không tạo cặp với and.",
    "D": "Both personal and business applications: cho cả mục đích cá nhân lẫn công việc."
  },
  "q0311": {
    "intro": "Nhấn mạnh so sánh hơn faster: much/far/even + so sánh hơn.",
    "A": "Too không bổ nghĩa cho so sánh hơn.",
    "B": "Much faster: nhanh hơn nhiều.",
    "C": "As cần cấu trúc as … as.",
    "D": "Very không dùng trước so sánh hơn."
  },
  "q0313": {
    "intro": "Bổ nghĩa cho danh từ method cần tính từ; a + so sánh hơn + danh từ số ít.",
    "A": "So sánh nhất cần the, không đi với a.",
    "B": "A more rigorous method: phương pháp chặt chẽ hơn.",
    "C": "Trạng từ, không bổ nghĩa cho danh từ.",
    "D": "Trạng từ so sánh nhất, sai từ loại."
  },
  "q0318": {
    "intro": "Giữa a và policy cần tính từ; so với chính sách hiện hành → so sánh hơn.",
    "A": "Trạng từ, không bổ nghĩa cho danh từ.",
    "B": "Most comprehensive cần the.",
    "C": "A more comprehensive policy: chính sách toàn diện hơn.",
    "D": "Trạng từ so sánh nhất, sai từ loại."
  },
  "q0321": {
    "intro": "Danh từ offices thuộc về the law firm → đại từ quan hệ sở hữu.",
    "A": "Wherever (bất cứ nơi đâu) không làm đại từ quan hệ sở hữu.",
    "B": "What không đứng sau danh từ để bổ nghĩa.",
    "C": "Whose offices: công ty luật có văn phòng ở tầng ba.",
    "D": "How không hợp nghĩa."
  },
  "q0327": {
    "intro": "Câu đã có động từ chính are → rút gọn mệnh đề quan hệ chủ động (orders that exceed …).",
    "A": "Động từ chia thì, câu sẽ thừa động từ.",
    "B": "Tính từ excessive không nhận tân ngữ the weight limit.",
    "C": "Orders exceeding the weight limit: đơn hàng vượt quá giới hạn cân nặng.",
    "D": "V3 mang nghĩa bị động, sai nghĩa."
  },
  "q0329": {
    "intro": "Rút gọn mệnh đề quan hệ chủ động: companies which produce … → companies producing …",
    "A": "Động từ chia thì, không nối được nếu không có which/that.",
    "B": "V3 mang nghĩa bị động, sai nghĩa.",
    "C": "Companies producing large quantities: các công ty sản xuất số lượng lớn.",
    "D": "Động từ chia số ít, sai và thừa động từ."
  },
  "q0337": {
    "intro": "Mệnh đề quan hệ lược bỏ that làm tân ngữ: the delays (that) they experienced.",
    "A": "They (the passengers) làm chủ ngữ cho experienced.",
    "B": "This không thay cho passengers số nhiều.",
    "C": "Their là tính từ sở hữu, cần danh từ phía sau.",
    "D": "Them là tân ngữ, không làm chủ ngữ."
  },
  "q0338": {
    "intro": "Có dấu phẩy, thay cho Hemton House (vật) và làm chủ ngữ cho served.",
    "A": "Who dùng cho người.",
    "B": "Which served as …: tòa nhà từng là trường học đầu tiên của thị trấn.",
    "C": "Where không làm chủ ngữ cho động từ.",
    "D": "When chỉ thời gian."
  },
  "q0341": {
    "intro": "Sau who cần động từ chia thì; bối cảnh quá khứ (last week's Expo).",
    "A": "Distributed: những nhân viên đã phát tài liệu tại hội chợ tuần trước.",
    "B": "V-ing không làm động từ chính sau who.",
    "C": "Hiện tại đơn, không khớp với last week.",
    "D": "Chia số ít, không hợp với staff members và sai thì."
  },
  "q0343": {
    "intro": "That thay cho project (số ít) làm chủ ngữ; nói về điều dự án hứa hẹn hiện tại.",
    "A": "Bị động, sai nghĩa: dự án là bên hứa hẹn.",
    "B": "Promises to better accommodate travelers: dự án hứa hẹn phục vụ hành khách tốt hơn.",
    "C": "V-ing không làm động từ sau that.",
    "D": "Would have promised mang nghĩa giả định quá khứ."
  },
  "q0344": {
    "intro": "Decided cần mệnh đề danh từ làm tân ngữ; mệnh đề phía sau đã đủ S + V + O.",
    "A": "When they will introduce …: chưa quyết định khi nào giới thiệu.",
    "B": "Who cần thiếu chủ ngữ/tân ngữ chỉ người trong mệnh đề.",
    "C": "What cần thiếu tân ngữ, mà mệnh đề đã đủ.",
    "D": "Which cần thiếu thành phần hoặc danh từ theo sau."
  },
  "q0345": {
    "intro": "Cần mệnh đề danh từ làm chủ ngữ cho will receive; từ đầu mệnh đề làm chủ ngữ cho responds.",
    "A": "Someone responds … will receive sẽ thừa động từ.",
    "B": "Everyone responds … cũng thừa động từ.",
    "C": "Whoever responds …: bất kỳ ai trả lời khảo sát sẽ nhận phiếu quà.",
    "D": "Whose cần danh từ theo sau."
  },
  "q0346": {
    "intro": "Discussing cần mệnh đề danh từ; mệnh đề phía sau đã đủ, nghĩa là bàn về cách thức.",
    "A": "Who cần thiếu thành phần chỉ người.",
    "B": "What cần thiếu tân ngữ.",
    "C": "Which cần thiếu thành phần hoặc danh từ theo sau.",
    "D": "How they will maintain …: bàn cách duy trì công nghệ lõi."
  },
  "q0347": {
    "intro": "Say cần mệnh đề danh từ; mệnh đề phía sau đã đủ (S + bị động).",
    "A": "What cần thiếu tân ngữ.",
    "B": "When the new line will be released: chưa nói được khi nào ra mắt.",
    "C": "Which cần thiếu thành phần.",
    "D": "Who cần thiếu thành phần chỉ người."
  },
  "q0348": {
    "intro": "Mệnh đề danh từ làm chủ ngữ cho will receive; từ đầu mệnh đề làm chủ ngữ cho arrives.",
    "A": "Who không mở mệnh đề chủ ngữ mang nghĩa bất kỳ ai.",
    "B": "Whoever arrives first: bất kỳ ai đến đầu tiên.",
    "C": "What không chỉ người.",
    "D": "That arrives … không làm chủ ngữ hợp lý."
  },
  "q0349": {
    "intro": "Sau about cần mệnh đề danh từ; mệnh đề phía sau đã đủ, nghĩa là nơi trồng.",
    "A": "Where their produce is grown: nông sản được trồng ở đâu.",
    "B": "It không mở mệnh đề.",
    "C": "What cần thiếu thành phần.",
    "D": "That không đứng sau giới từ about."
  },
  "q0350": {
    "intro": "Câu giả định: request that + S + (should) + V nguyên thể — dù chủ ngữ số ít.",
    "A": "Hiện tại hoàn thành, sai cấu trúc giả định.",
    "B": "To V không làm động từ của mệnh đề that.",
    "C": "Investigate: yêu cầu bà Nguyen xem xét mọi phương án giảm chi phí.",
    "D": "Hiện tại tiếp diễn, sai cấu trúc giả định."
  },
  "q0351": {
    "intro": "Sau dấu phẩy, which có thể thay cho cả mệnh đề phía trước (việc phim thu 400 triệu đô).",
    "A": "Whose cần danh từ theo sau.",
    "B": ", which is more than …: con số đó cao hơn doanh thu phần đầu.",
    "C": "What không đứng sau dấu phẩy để thay cho mệnh đề trước.",
    "D": "This không nối được hai mệnh đề, câu sẽ thiếu liên từ."
  },
  "q0352": {
    "intro": "Cấu trúc số lượng + of + which (cho vật).",
    "A": "Five of which are located in California: năm trong số đó ở California.",
    "B": "Those không nối mệnh đề.",
    "C": "Them làm câu có hai mệnh đề mà không có liên từ.",
    "D": "What không dùng trong cấu trúc này."
  },
  "q0353": {
    "intro": "Động từ chính is reminded số ít; wishing là rút gọn của who wishes.",
    "A": "All đi với động từ số nhiều khi chỉ người.",
    "B": "Those đi với động từ số nhiều.",
    "C": "Anyone wishing to work overtime: bất kỳ ai muốn làm thêm giờ.",
    "D": "Whoever cần động từ chia thì (whoever wishes), không đi với V-ing."
  },
  "q0355": {
    "intro": "Which thay cho the company history book (số ít) làm chủ ngữ; nói về nội dung sách → hiện tại đơn.",
    "A": "Quá khứ đơn, không hợp với nội dung cố định của cuốn sách.",
    "B": "Which details …: cuốn sách trình bày chi tiết nền tảng triết lý của công ty.",
    "C": "V-ing không làm động từ sau which.",
    "D": "Không chia theo chủ ngữ số ít."
  },
  "q0356": {
    "intro": "Sau dấu phẩy, thay cho the merger (sự việc) và làm chủ ngữ cho will take place.",
    "A": "How không làm chủ ngữ cho động từ.",
    "B": ", which will take place in a few weeks: thương vụ sẽ diễn ra trong vài tuần.",
    "C": "Who dùng cho người.",
    "D": "Whose cần danh từ theo sau."
  },
  "q0357": {
    "intro": "The fact that + mệnh đề đầy đủ: sự thật rằng.",
    "A": "What không đứng sau danh từ the fact.",
    "B": "Whereas (trong khi) không hợp nghĩa.",
    "C": "The fact that the public perceives us …: việc công chúng xem chúng ta là công ty thân thiện môi trường.",
    "D": "Which cần thiếu thành phần, mà mệnh đề sau đã đủ."
  },
  "q0358": {
    "intro": "The way (that) + S + V: cách mà S làm gì; cần động từ chia cho the company.",
    "A": "Danh từ, không làm động từ.",
    "B": "The way the company operates: cách công ty vận hành.",
    "C": "To V không làm động từ của mệnh đề.",
    "D": "Quá khứ, không hợp với thay đổi sắp diễn ra."
  },
  "q0359": {
    "intro": "Câu đã có động từ chính are → rút gọn mệnh đề quan hệ bị động (which are offered).",
    "A": "Desserts offered in the cafeteria: các món tráng miệng được phục vụ ở căng tin.",
    "B": "To offer mang nghĩa chủ động/mục đích, không hợp.",
    "C": "Offering mang nghĩa chủ động: món ăn không tự phục vụ.",
    "D": "Động từ chia thì, câu sẽ thừa động từ."
  },
  "q0361": {
    "intro": "Chủ ngữ chính The representatives (số nhiều).",
    "A": "Present: các đại diện sẽ trình bày chiến lược vào ngày mai (lịch đã định).",
    "B": "V-ing không làm động từ chính.",
    "C": "Chia số ít, sai chủ ngữ.",
    "D": "Chia số ít, sai chủ ngữ."
  },
  "q0362": {
    "intro": "Danh từ chính là The invoice (số ít) trước giới từ for.",
    "A": "Chia số nhiều và need ít dùng ở tiếp diễn.",
    "B": "Chia số nhiều, sai chủ ngữ.",
    "C": "V-ing không làm động từ chính.",
    "D": "The invoice … needs to be paid: hóa đơn cần thanh toán ngay."
  },
  "q0363": {
    "intro": "Chủ ngữ The shipments (số nhiều); bỏ qua cụm of the new electronic device.",
    "A": "Being không làm động từ chính.",
    "B": "Chia số ít, sai chủ ngữ.",
    "C": "The shipments are expected: các lô hàng dự kiến đến thứ Ba.",
    "D": "Chia số ít và ở quá khứ, không hợp."
  },
  "q0366": {
    "intro": "Danh từ chính A new policy (số ít); bị động hiện tại tiếp diễn chỉ kế hoạch gần.",
    "A": "Is being implemented next month: chính sách sẽ được áp dụng vào tháng tới.",
    "B": "Chia số nhiều, sai chủ ngữ.",
    "C": "Chia số nhiều, sai chủ ngữ.",
    "D": "Being không làm động từ chính."
  },
  "q0403": {
    "intro": "Chủ ngữ The agenda (số ít) → động từ số ít.",
    "A": "Has been emailed: phương án duy nhất chia số ít, đúng hòa hợp chủ ngữ – động từ.",
    "B": "Were chia số nhiều, sai chủ ngữ.",
    "C": "Have been chia số nhiều, sai chủ ngữ.",
    "D": "Are chia số nhiều và ở hiện tại."
  },
  "q0825": {
    "intro": "Sau the + tính từ prompt cần danh từ chỉ hành động.",
    "A": "The prompt shipment: việc giao hàng nhanh chóng.",
    "B": "To V không đứng sau the prompt.",
    "C": "Quá khứ phân từ, không làm danh từ.",
    "D": "Ship là danh từ con tàu, sai nghĩa."
  },
  "q1531": {
    "intro": "Đuôi -ive thường là tính từ (active, creative), nhưng incentive là ngoại lệ.",
    "A": "Danh từ: incentive = động lực, khoản khuyến khích.",
    "B": "Trạng từ thường có đuôi -ly.",
    "C": "Incentive không dùng làm động từ.",
    "D": "Bẫy: đuôi -ive thường là tính từ, nhưng incentive là danh từ."
  },
  "q1536": {
    "intro": "Đuôi -al thường là tính từ, nhưng động từ + -al có thể tạo danh từ (propose → proposal).",
    "A": "Danh từ: proposal = bản đề xuất.",
    "B": "Trạng từ thường có đuôi -ly.",
    "C": "Động từ là propose, không phải proposal.",
    "D": "Bẫy: -al thường là tính từ, nhưng proposal là danh từ."
  },
  "q1539": {
    "intro": "Potential vừa là tính từ vừa là danh từ; câu này lấy nghĩa danh từ (tiềm năng).",
    "A": "Potential cũng là tính từ (tiềm năng, có thể xảy ra), nhưng đáp án của câu nhấn vào vai trò danh từ.",
    "B": "Danh từ: potential = tiềm năng (vd: realize your potential).",
    "C": "Trạng từ là potentially.",
    "D": "Potential không dùng làm động từ."
  },
  "q2101": {
    "intro": "Bản báo cáo được xem xét (by the regional manager) → bị động; every Friday → hiện tại đơn.",
    "A": "Chủ động, sai nghĩa: báo cáo không tự xem xét.",
    "B": "Chủ động và không chia theo chủ ngữ số ít.",
    "C": "V-ing không làm động từ chính.",
    "D": "Is reviewed: báo cáo được quản lý vùng xem xét mỗi chiều thứ Sáu."
  },
  "q2127": {
    "intro": "Đơn hàng được gửi đi trước một hành động quá khứ khác → bị động quá khứ hoàn thành.",
    "A": "Chủ động: đơn hàng không tự gửi.",
    "B": "Had already been shipped: đơn đã được gửi trước khi nhận yêu cầu hủy.",
    "C": "Quá khứ tiếp diễn chủ động, sai thể và thì.",
    "D": "Sai cấu trúc (has + V-ing)."
  },
  "q2148": {
    "intro": "Nothing được công bố → bị động; tính đến mốc quá khứ (the board made its final decision) → quá khứ hoàn thành.",
    "A": "Chủ động, sai thể.",
    "B": "Quá khứ tiếp diễn chủ động, sai thể.",
    "C": "Had been announced: chưa có gì được công bố cho đến khi hội đồng quyết định.",
    "D": "Sai cấu trúc."
  },
  "q2201": {
    "intro": "Câu đã có động từ chính contains → rút gọn mệnh đề quan hệ bị động (which is attached).",
    "A": "Attaching mang nghĩa chủ động: bản báo cáo không tự đính kèm.",
    "B": "Động từ nguyên thể không bổ nghĩa cho danh từ.",
    "C": "Is attached chia thì, câu sẽ thừa động từ.",
    "D": "The report attached to this email: báo cáo đính kèm email này."
  },
  "q2202": {
    "intro": "Rút gọn mệnh đề trạng ngữ bị động: once (it is) approved.",
    "A": "Once approved: một khi được phê duyệt, chính sách áp dụng toàn quốc.",
    "B": "Động từ chia thì, không có chủ ngữ.",
    "C": "Approving mang nghĩa chủ động: chính sách không tự phê duyệt.",
    "D": "Nguyên thể, không dùng trong mệnh đề rút gọn."
  },
  "q2203": {
    "intro": "-ing mô tả thứ gây ra cảm xúc; -ed mô tả người cảm nhận cảm xúc.",
    "A": "Inspired: bài phát biểu thành bên được truyền cảm hứng, sai nghĩa.",
    "B": "Extremely inspiring: bài phát biểu rất truyền cảm hứng.",
    "C": "Động từ chia thì, không làm bổ ngữ sau found the speech.",
    "D": "Động từ nguyên thể, không làm bổ ngữ."
  },
  "q2207": {
    "intro": "Rút gọn: when (it is) maintained properly — máy được bảo dưỡng.",
    "A": "When maintained properly: khi được bảo dưỡng đúng cách.",
    "B": "Maintaining mang nghĩa chủ động: máy tự bảo dưỡng.",
    "C": "Nguyên thể, không dùng trong mệnh đề rút gọn.",
    "D": "Động từ chia thì, không có chủ ngữ."
  },
  "q2214": {
    "intro": "Bảo tàng được thành lập → phân từ bị động đầu câu; found – founded – founded (thành lập).",
    "A": "Founded in 1998: được thành lập năm 1998.",
    "B": "Founding mang nghĩa chủ động.",
    "C": "It founded tạo thêm mệnh đề không có liên từ.",
    "D": "Found là quá khứ của find (tìm thấy) hoặc động từ nguyên thể, sai nghĩa và cấu trúc."
  },
  "q2216": {
    "intro": "Bị từ chối xảy ra trước khi được thông qua → phân từ hoàn thành bị động: Having been + V3.",
    "A": "Rejecting mang nghĩa chủ động và không thể hiện trước – sau.",
    "B": "Having been rejected twice: sau hai lần bị bác, đề xuất được thông qua.",
    "C": "Sai cấu trúc (having been + V-ing).",
    "D": "Having rejected mang nghĩa chủ động: đề xuất đi bác người khác."
  },
  "q2223": {
    "intro": "Rút gọn: when (it is) compared with … — giá được đem so sánh.",
    "A": "Động từ chia thì, không có chủ ngữ.",
    "B": "Comparing mang nghĩa chủ động: giá tự so sánh.",
    "C": "When compared with a competitor's quotation: khi so với báo giá đối thủ.",
    "D": "Nguyên thể, không dùng trong mệnh đề rút gọn."
  },
  "q2225": {
    "intro": "Be made of: được làm từ (chất liệu còn nhận ra); vỏ máy là thứ được làm ra.",
    "A": "Is made entirely of recycled aluminium: làm hoàn toàn bằng nhôm tái chế.",
    "B": "Is making mang nghĩa chủ động.",
    "C": "Makes mang nghĩa chủ động.",
    "D": "Make chủ động và không chia theo chủ ngữ số ít."
  },
  "q2255": {
    "intro": "Dữ liệu được phân tích (by our analysts) → bị động; data thường xem là số nhiều; last week → quá khứ.",
    "A": "Chủ động, sai nghĩa.",
    "B": "Chủ động và sai thì.",
    "C": "Were examined: dữ liệu đã được các chuyên viên phân tích tuần trước.",
    "D": "Quá khứ tiếp diễn chủ động, sai thể."
  },
  "q2276": {
    "intro": "Mệnh đề if ở quá khứ hoàn thành → điều kiện loại 3; tiền sảnh được sơn lại → bị động.",
    "A": "Will be repainted dùng cho điều kiện loại 1.",
    "B": "Would repaint chủ động và là loại 2.",
    "C": "Would have repainted chủ động, thiếu tân ngữ.",
    "D": "Would have been repainted: lẽ ra giờ đã được sơn lại nếu giấy phép đến đúng hạn."
  },
  "q2280": {
    "intro": "Are required to do something: ứng viên là người nộp → to V chủ động.",
    "A": "To be submitted biến ứng viên thành thứ bị nộp.",
    "B": "Required không đi với V-ing ở đây.",
    "C": "Thiếu to.",
    "D": "Required to submit two references: phải nộp hai thư giới thiệu."
  },
  "q2291": {
    "intro": "Is alleged to have + V3: bị cho là đã làm gì; nhân viên là người bán.",
    "A": "To have been sold biến nhân viên thành thứ bị bán.",
    "B": "Is alleged to have sold: bị cáo buộc đã bán tài liệu mật.",
    "C": "To be sold mang nghĩa bị động và không chỉ việc đã xảy ra.",
    "D": "Alleged không đi với V-ing."
  },
  "q2297": {
    "intro": "Động từ tri giác ở bị động thêm to: be seen to V (hoặc be seen V-ing).",
    "A": "Left là quá khứ, không đứng sau were seen.",
    "B": "Be left mang nghĩa bị động, sai nghĩa.",
    "C": "Were seen to leave: được thấy rời phòng máy chủ.",
    "D": "Ở bị động phải có to (seen to leave)."
  },
  "q_adjadv_test10_09": {
    "intro": "Giữa was và phân từ surprised cần trạng từ; cụm quen thuộc pleasantly surprised.",
    "A": "Tính từ, không bổ nghĩa cho phân từ surprised.",
    "B": "Danh từ, không hợp vị trí.",
    "C": "Pleasantly surprised: bất ngờ một cách vui vẻ trước phản hồi tích cực.",
    "D": "Pleasingly (một cách dễ chịu) không đi với surprised theo cách thông dụng."
  },
  "q_adjadv_test10_15": {
    "intro": "Trước danh từ strategy cần tính từ.",
    "A": "Trạng từ, không bổ nghĩa cho danh từ.",
    "B": "Creativity strategy không tự nhiên bằng creative strategy.",
    "C": "Creative strategy: chiến lược sáng tạo giúp tăng 20% tương tác.",
    "D": "Danh từ (ít dùng), không bổ nghĩa cho strategy."
  },
  "q_adjadv_test10_17": {
    "intro": "Giữa is và phân từ located cần trạng từ; cụm quen thuộc conveniently located.",
    "A": "Convening (đang triệu tập) không hợp nghĩa.",
    "B": "Tính từ, không bổ nghĩa cho phân từ located.",
    "C": "Conveniently located: nằm ở vị trí thuận tiện gần bến xe.",
    "D": "Danh từ, không hợp vị trí."
  },
  "q_adjadv_test10_22": {
    "intro": "Trước tính từ ambitious cần trạng từ chỉ mức độ.",
    "A": "Danh từ, không bổ nghĩa cho tính từ.",
    "B": "Động từ, không hợp vị trí.",
    "C": "Highly ambitious: rất tham vọng.",
    "D": "High chỉ độ cao/mức độ cụ thể; bổ nghĩa cho tính từ ambitious phải dùng highly."
  },
  "q_adjadv_test12_21": {
    "intro": "Giữa a và tính từ talented cần trạng từ chỉ mức độ.",
    "A": "Danh từ/động từ, không bổ nghĩa cho tính từ.",
    "B": "A remarkably talented developer: lập trình viên tài năng đáng nể.",
    "C": "Tính từ; trước tính từ talented phải dùng trạng từ.",
    "D": "Quá khứ phân từ, không hợp vị trí."
  },
  "q_adjadv_test9_03": {
    "intro": "Sau its + shipping (danh từ làm bổ nghĩa) cần danh từ chính.",
    "A": "Efficiencies số nhiều, kém tự nhiên hơn khi nói về hiệu quả chung.",
    "B": "Tính từ, thiếu danh từ phía sau.",
    "C": "Trạng từ, không đứng sau its.",
    "D": "Shipping efficiency: hiệu quả giao hàng."
  },
  "q_adjadv_test9_05": {
    "intro": "Trước danh từ views cần tính từ.",
    "A": "Danh từ (sự mở rộng), không bổ nghĩa cho views.",
    "B": "Danh từ, không bổ nghĩa cho views.",
    "C": "Trạng từ, không bổ nghĩa cho danh từ.",
    "D": "Extensive views: tầm nhìn bao quát núi và thung lũng."
  },
  "q_preposition_test11_60": {
    "intro": "Sau chỗ trống là cụm danh từ chỉ khoảng thời gian.",
    "A": "While là liên từ, cần mệnh đề.",
    "B": "Between cần cấu trúc between A and B.",
    "C": "During their first week: trong tuần làm việc đầu tiên.",
    "D": "Since chỉ mốc bắt đầu, đi với hiện tại hoàn thành."
  },
  "q_preposition_test13_115": {
    "intro": "Chọn ra một trong ba ứng viên cụ thể đã lọt vào chung kết.",
    "A": "Across (băng qua) không đi với choose.",
    "B": "Choose between the three finalists: chọn giữa ba ứng viên cụ thể (between vẫn dùng được khi các lựa chọn được nêu rõ từng cái).",
    "C": "Throughout (khắp) không hợp nghĩa.",
    "D": "Among dùng cho nhóm từ ba trở lên; theo đáp án của đề, between là đáp án được chọn."
  },
  "q_test9_19": {
    "intro": "Sau tính từ sudden cần danh từ.",
    "A": "A sudden decline: sự sụt giảm đột ngột của doanh số vé.",
    "B": "Declension là thuật ngữ ngôn ngữ học (biến cách), không hợp nghĩa.",
    "C": "Động từ quá khứ, không đứng sau tính từ.",
    "D": "Trạng từ, không hợp vị trí."
  }
};

export function withRewrite<T extends GrammarQuestion>(q: T): T {
  const r = REWRITES[q.id];
  return r ? { ...q, explanation_options: r } : q;
}
