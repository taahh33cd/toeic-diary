"use client";

import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CalendarClock, Check, Flag, Lock, Play, RotateCcw, Send, Timer, Volume2, X } from "lucide-react";
import {
  BigButton,
  Confetti,
  FocusBar,
  GREEN,
  GREEN_DARK,
  ModeIcon,
  ProgressRing,
  RED,
  RED_DARK,
  SHADOW,
  SoundToggle,
  Wrap,
  modeColor,
} from "@/components/vocab/kit/ui";
import { FeedbackSheet, ListenButton, OptionTile, TypeSlots } from "@/components/vocab/kit/answer";
import { Pill } from "@/components/vocab/kit/game";
import { playWord } from "@/lib/vocab/audio";
import {
  chamGo,
  demKhoetDuoc,
  laDangGo,
  laDienTu,
  sinhCauHoi,
  QUIZ_TYPES,
  type CauHoi,
  type QuizType,
} from "@/lib/vocab/quiz";
import { O_TRONG } from "@/lib/vocab/cloze";
import { speedThresholdFor } from "@/lib/vocab/srs";
import { guiHoacXepHang } from "@/lib/vocab/offline-queue";
import { listWordForms, reportWordForm, type CardRow, type ProgressRow, type WordFormRow } from "@/lib/vocab/client";

/**
 * Thời lượng bài thi, tính từ chính ngưỡng tốc độ SRS đã hiệu chỉnh.
 *
 * Hệ số 2 vì ngưỡng kia là mốc "nhanh hay chậm", không phải "đủ để làm xong":
 * bắt làm đúng ngưỡng thì câu nào cũng thành chạy đua. Dạng gõ và dạng điền
 * từ tự được nhiều thời gian hơn vì ngưỡng của chúng vốn đã cao hơn.
 */
function thoiLuongMs(ds: { type: QuizType }[]): number {
  return ds.reduce((a, c) => a + speedThresholdFor(c.type), 0) * 2;
}

function dongHo(giay: number): string {
  const p = Math.floor(giay / 60);
  return `${p}:${String(giay % 60).padStart(2, "0")}`;
}


interface KetQua {
  word: string;
  quizType: string;
  correct: boolean;
  /**
   * Thời gian nghĩ LẦN ĐẦU, không tính các lần quay lại sửa.
   *
   * SRS dùng số này để quyết có giãn khoảng ôn hay không. Chế độ thi cho đi
   * tới đi lui, nên nếu đo cả lần sửa thì một câu xem lướt qua ba lần sẽ
   * thành "trả lời chậm" và bị cắt giãn oan.
   */
  answerMs: number;
  given?: string;
  /** Phương án đã chọn — để quay lại câu cũ còn tô lại đúng chỗ. */
  chonId: string;
}

export default function QuizRunner({
  deckId,
  title,
  cards,
  progress,
  onExit,
}: {
  deckId: string;
  title: string;
  cards: CardRow[];
  progress: ProgressRow[];
  onExit: () => void;
}) {
  const [modes, setModes] = useState<QuizType[]>(["word-to-meaning", "meaning-to-typing"]);
  const [chiDenHan, setChiDenHan] = useState(false);
  const [cheDoThi, setCheDoThi] = useState(false);
  const [batDau, setBatDau] = useState(false);
  /** Giây còn lại; null = không bấm giờ (chế độ luyện tập). */
  const [conLai, setConLai] = useState<number | null>(null);

  const [cauHoi, setCauHoi] = useState<CauHoi[]>([]);
  const [, setBoQua] = useState({ thieuAnh: 0, thieuNghia: 0, thieuViDu: 0, thieuDangTu: 0 });
  const [dangTu, setDangTu] = useState<WordFormRow[]>([]);
  // Khoá dạng này trong lúc tải, và nói rõ là ĐANG TẢI chứ không phải "chưa
  // soạn" — nhãn sai làm học viên tưởng bộ thẻ của mình không có câu nào.
  const [taiDangTu, setTaiDangTu] = useState(true);
  /** Tải hỏng (thường là mất mạng) — khác hẳn "bộ này chưa soạn câu nào". */
  const [loiDangTu, setLoiDangTu] = useState(false);
  const [daBao, setDaBao] = useState<Set<string>>(new Set());
  const [idx, setIdx] = useState(0);
  const [nhap, setNhap] = useState("");
  /**
   * Trả lời của TỪNG CÂU theo chỉ số, không phải danh sách push dần.
   *
   * Chế độ thi cho quay lại sửa, nên "câu vừa trả lời" không còn là phần tử
   * cuối mảng. Trước đây màn phản hồi đọc ketQua[ketQua.length - 1]; chỉ đúng
   * khi đi một chiều, sửa câu cũ là hiện nhầm kết quả của câu khác.
   */
  const [ketQua, setKetQua] = useState<(KetQua | null)[]>([]);
  const [xong, setXong] = useState(false);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  /** Mạng hỏng nên kết quả đang nằm chờ, khác hẳn mất hẳn — phải nói khác. */
  const [choGui, setChoGui] = useState(false);
  const [tomTat, setTomTat] = useState<{ correct: number; total: number; percent: number } | null>(null);

  const batDauCau = useRef(Date.now());
  const batDauPhien = useRef(Date.now());
  /** Mốc hết giờ (timestamp); null = không bấm giờ. */
  const hanChot = useRef<number | null>(null);
  /**
   * Bản sao bài làm cho những chỗ gọi ngoài vòng render — cụ thể là đồng hồ
   * hết giờ, vốn chỉ thấy ketQua của lần render nó được tạo ra.
   */
  const ketQuaRef = useRef<(KetQua | null)[]>([]);
  /** Chặn nộp hai lần — hết giờ và bấm Nộp có thể xảy ra sát nhau. */
  const daNop = useRef(false);
  const oNhap = useRef<HTMLInputElement>(null);

  // Bộ phương án "chọn dạng từ" do AI soạn sẵn, nằm ở server chứ không trên
  // thẻ. Tải một lần; hỏng thì chỉ mất dạng đó, các dạng khác vẫn chạy.
  useEffect(() => {
    let huy = false;
    listWordForms(deckId)
      .then((r) => {
        if (!huy) setDangTu(r.forms);
      })
      .catch(() => {
        if (!huy) setLoiDangTu(true);
      })
      .finally(() => {
        if (!huy) setTaiDangTu(false);
      });
    return () => {
      huy = true;
    };
  }, [deckId]);

  useEffect(() => {
    ketQuaRef.current = ketQua;
  }, [ketQua]);

  const coAnh = useMemo(() => cards.filter((c) => c.imageUrl).length, [cards]);
  // Đếm thẻ KHOÉT ĐƯỢC, không phải thẻ có ví dụ: câu ví dụ không chứa từ, hay
  // quá ngắn, thì vẫn không ra được câu điền từ.
  const coViDu = useMemo(() => demKhoetDuoc(cards), [cards]);

  const cau = cauHoi[idx];
  const traLoiCau = ketQua[idx] ?? null;
  const daChon = traLoiCau?.chonId ?? null;
  const daTraLoi = daChon !== null;
  /** Chế độ thi giấu đúng/sai tới cuối lượt — đó là điểm khác duy nhất khi làm. */
  const hienPhanHoi = daTraLoi && !cheDoThi;
  const daLam = ketQua.filter(Boolean).length;

  const gui = useCallback(
    async (thua: (KetQua | null)[], thi: boolean) => {
      // Câu chưa trả lời (hết giờ, hoặc nộp sớm) không gửi lên: bỏ trống khác
      // hẳn trả lời sai, tính thành sai là bịa ra lỗi học viên chưa hề mắc.
      const ds = thua.filter((x): x is KetQua => x !== null);
      if (ds.length === 0) {
        onExit();
        return;
      }
      setDangGui(true);
      try {
        // Mạng hỏng thì xếp hàng chứ đừng vứt: học viên vừa làm xong 18 câu,
        // mất trắng vì 4G chập chờn là mất mát thật chứ không phải ca hiếm.
        const { ket, daXepHang } = await guiHoacXepHang<{
          correct?: number;
          total?: number;
          percent?: number;
        }>("/api/flashcards/sessions", {
          deckId,
          modes,
          runMode: thi ? "exam" : "practice",
          durationMs: Date.now() - batDauPhien.current,
          items: ds,
        });
        if (daXepHang || !ket) {
          setChoGui(true);
          return;
        }
        setTomTat({ correct: ket.correct ?? 0, total: ket.total ?? ds.length, percent: ket.percent ?? 0 });
        window.dispatchEvent(new Event("vocab:reviewed"));
      } catch (e) {
        setLoi(e instanceof Error ? e.message : "Không lưu được kết quả");
      } finally {
        setDangGui(false);
      }
    },
    [deckId, modes, onExit]
  );

  /**
   * Nộp bài và kết thúc — dùng chung cho nộp tay, làm hết câu, và hết giờ.
   *
   * Đọc bài làm qua ref chứ không gọi gui() trong updater của setKetQua:
   * StrictMode chạy updater hai lần, gửi kết quả lên server thành hai lượt.
   */
  const nop = useCallback(() => {
    if (daNop.current) return;
    daNop.current = true;
    setXong(true);
    setConLai(null);
    gui(ketQuaRef.current, cheDoThi);
  }, [gui, cheDoThi]);

  function traLoi(dung: boolean, chonId: string, given?: string) {
    if (!cau) return;
    // Luyện tập: trả lời rồi là chốt, hiện đáp án luôn. Thi: sửa được tới khi nộp.
    if (daTraLoi && !cheDoThi) return;
    const cu = ketQua[idx];
    setKetQua((r) => {
      const moi = [...r];
      moi[idx] = {
        word: cau.word,
        quizType: cau.type,
        correct: dung,
        // Giữ nguyên thời gian lần đầu khi sửa lại — xem bình luận ở KetQua
        answerMs: cu ? cu.answerMs : Date.now() - batDauCau.current,
        given,
        chonId,
      };
      return moi;
    });
  }

  /** Nhảy tới câu bất kỳ, khôi phục đúng những gì đã gõ ở câu đó. */
  function toiCau(n: number) {
    if (n === idx || n < 0 || n >= cauHoi.length) return;
    // Rời một câu gõ dở mà chưa bấm "Ghi câu trả lời" thì ghi hộ. Chế độ thi
    // cho đi tới đi lui, không ghi là học viên gõ xong, bấm số câu khác, quay
    // về thấy trống trơn — mất bài mà không hiểu vì sao.
    if (cheDoThi && cau && laDangGo(cau.type)) {
      const go = nhap.trim();
      if (go && go !== ketQua[idx]?.given) traLoi(chamGo(go, cau.dapAn), "typed", go);
    }
    setIdx(n);
    setNhap(ketQua[n]?.given ?? "");
    batDauCau.current = Date.now();
  }

  /**
   * Học viên báo câu hỏi sai.
   *
   * Chỉ có ở dạng chọn dạng từ — dạng duy nhất do AI soạn, không có luật nào
   * chặn được câu hai đáp án ("a business luncheon/lunch"). Báo xong bỏ qua
   * câu luôn, KHÔNG tính vào kết quả: câu hỏi hỏng thì trả lời kiểu gì cũng
   * không nói lên điều gì về học viên.
   */
  async function bao() {
    if (!cau?.formId || daBao.has(cau.formId)) return;
    const id = cau.formId;
    setDaBao((s) => new Set(s).add(id));
    // Xoá luôn câu trả lời nếu đã lỡ trả lời trước khi phát hiện câu sai —
    // không xoá thì câu hỏng vẫn được gửi lên và vẫn đẩy SRS của từ đó.
    setKetQua((r) => {
      if (!r[idx]) return r;
      const moi = [...r];
      moi[idx] = null;
      return moi;
    });
    try {
      await reportWordForm(id);
    } catch {
      // Báo hụt thì thôi, không chặn học viên làm tiếp
    }
    // Ở câu cuối của chế độ thi, tiep() cố ý không nộp (còn phải soát bài),
    // nên lùi lại một câu để học viên không đứng nguyên tại câu vừa bỏ.
    if (cheDoThi && idx + 1 >= cauHoi.length) toiCau(idx - 1);
    else tiep();
  }

  function tiep() {
    // Chế độ thi: tới câu cuối vẫn chưa nộp, học viên còn muốn soát lại
    if (idx + 1 >= cauHoi.length) {
      if (!cheDoThi) nop();
      return;
    }
    toiCau(idx + 1);
  }

  /**
   * Đồng hồ chế độ thi.
   *
   * Đếm theo MỐC HẾT GIỜ tuyệt đối chứ không trừ dần mỗi nhịp: tab bị ẩn thì
   * trình duyệt bóp setInterval xuống còn vài nhịp một phút, trừ dần sẽ thành
   * ra học viên được thêm thời gian chỉ vì chuyển sang tab khác.
   */
  useEffect(() => {
    if (!batDau || !cheDoThi || xong) return;
    const het = hanChot.current;
    if (het === null) return;
    const nhip = () => {
      const giay = Math.max(0, Math.round((het - Date.now()) / 1000));
      setConLai(giay);
      if (giay === 0) nop();
    };
    nhip();
    const t = setInterval(nhip, 1000);
    return () => clearInterval(t);
  }, [batDau, cheDoThi, xong, nop]);

  // Dạng nghe thì phát ngay khi câu hiện ra, khỏi bắt bấm thêm một nút
  useEffect(() => {
    if (!batDau || !cau) return;
    if (cau.de.nghe) playWord(cau.word);
    if (laDangGo(cau.type)) setTimeout(() => oNhap.current?.focus(), 80);
  }, [batDau, cau]);

  // Đúng ở chế độ luyện tập → tự sang câu sau; phím 1–4 chọn, Enter tiếp
  const tiepRef = useRef(tiep);
  const traLoiRef = useRef(traLoi);
  useEffect(() => {
    tiepRef.current = tiep;
    traLoiRef.current = traLoi;
  });
  const dungLuyen = batDau && !xong && hienPhanHoi && !!traLoiCau?.correct;
  useEffect(() => {
    if (!dungLuyen) return;
    const t = setTimeout(() => tiepRef.current(), 900);
    return () => clearTimeout(t);
  }, [dungLuyen, idx]);
  useEffect(() => {
    if (!batDau || xong || !cau) return;
    const f = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tg = e.target as HTMLElement | null;
      if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA")) return;
      if (hienPhanHoi && e.key === "Enter") {
        e.preventDefault();
        tiepRef.current();
        return;
      }
      const p = cau.phuongAn?.[Number(e.key) - 1];
      if (p && (!daTraLoi || cheDoThi)) traLoiRef.current(p.dung, p.id);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [batDau, xong, cau, hienPhanHoi, daTraLoi, cheDoThi]);

  // ── Màn chọn dạng ──
  if (!batDau) {
    const thu = sinhCauHoi(cards, progress, { modes, chiDenHan }, dangTu);
    const tongBo = thu.boQua.thieuAnh + thu.boQua.thieuNghia + thu.boQua.thieuViDu + thu.boQua.thieuDangTu;
    return (
      <Wrap>
        <div className="space-y-5" style={{ color: "var(--text-primary)" }}>
          <div className="flex items-center gap-3">
            <button type="button" onClick={onExit} className="hw-icon-btn" aria-label="Về bộ thẻ">
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <p className="font-bold truncate">{title}</p>
              <p className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                {cards.length} thẻ
              </p>
            </div>
            <SoundToggle />
          </div>

          <div className="flex flex-wrap gap-2">
            {QUIZ_TYPES.map((t) => {
              const chon = modes.includes(t.id);
              const col = modeColor(t.id);
              const khoa =
                (t.canAnh && coAnh < 4) ||
                (t.canViDu && coViDu === 0) ||
                (t.canDangTu && (taiDangTu || dangTu.length === 0));
              const viSao =
                t.canAnh && coAnh < 4
                  ? "Cần ít nhất 4 thẻ có ảnh"
                  : t.canViDu && coViDu === 0
                    ? "Cần thẻ có câu ví dụ chứa chính từ đó"
                    : t.canDangTu && taiDangTu
                      ? "Đang tải bộ câu hỏi…"
                      : t.canDangTu && loiDangTu
                        ? "Không tải được — kiểm tra mạng"
                        : t.canDangTu && dangTu.length === 0
                          ? "Bộ này chưa có câu chọn dạng từ"
                          : undefined;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={khoa}
                  onClick={() => setModes((m) => (m.includes(t.id) ? m.filter((x) => x !== t.id) : [...m, t.id]))}
                  title={viSao}
                  aria-pressed={chon}
                  className="hw-3d inline-flex items-center gap-1.5 pl-2 pr-3.5 py-2 rounded-full text-sm font-bold"
                  style={
                    {
                      background: chon ? `linear-gradient(135deg, ${col.c}, ${col.d})` : "var(--bg-elevated)",
                      color: chon ? "#fff" : khoa ? "var(--text-muted)" : "var(--text-primary)",
                      border: chon ? "none" : khoa ? "1.5px dashed var(--border)" : "1.5px solid var(--border)",
                      "--edge": chon ? col.d : "var(--border)",
                      opacity: khoa ? 0.55 : 1,
                    } as React.CSSProperties
                  }
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center"
                    style={{ background: chon ? "rgba(255,255,255,.22)" : `color-mix(in srgb, ${col.c} 14%, var(--bg-elevated))`, color: chon ? "#fff" : col.d }}
                  >
                    {khoa ? <Lock size={13} /> : chon ? <Check size={15} strokeWidth={3} /> : <ModeIcon mode={t.id} size={14} />}
                  </span>
                  {t.nhan}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2">
            <Toggle on={chiDenHan} onChange={setChiDenHan} icon={<CalendarClock size={18} />} label="Chỉ từ đến hạn" />
            <Toggle
              on={cheDoThi}
              onChange={setCheDoThi}
              icon={<Timer size={18} />}
              label="Chế độ thi"
              note={thu.cauHoi.length > 0 ? dongHo(Math.round(thoiLuongMs(thu.cauHoi) / 1000)) : undefined}
              hint="Bấm giờ · giấu đúng/sai tới cuối · được sửa"
            />
          </div>

          {tongBo > 0 && (
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Bỏ qua {tongBo} lượt vì thẻ thiếu{" "}
              {[thu.boQua.thieuAnh > 0 && "ảnh", thu.boQua.thieuNghia > 0 && "nghĩa", thu.boQua.thieuViDu > 0 && "ví dụ", thu.boQua.thieuDangTu > 0 && "câu dạng từ"]
                .filter(Boolean)
                .join(" / ")}
              .
            </p>
          )}

          <div className="flex justify-center pt-1">
            <BigButton
              pulse={thu.cauHoi.length > 0}
              disabled={modes.length === 0 || thu.cauHoi.length === 0}
              onClick={() => {
                const r = sinhCauHoi(cards, progress, { modes, chiDenHan }, dangTu);
                setCauHoi(r.cauHoi);
                setBoQua(r.boQua);
                setIdx(0);
                setKetQua(new Array(r.cauHoi.length).fill(null));
                setNhap("");
                setXong(false);
                setTomTat(null);
                setLoi(null);
                setChoGui(false);
                batDauCau.current = Date.now();
                batDauPhien.current = Date.now();
                ketQuaRef.current = new Array(r.cauHoi.length).fill(null);
                daNop.current = false;
                const han = cheDoThi ? Date.now() + thoiLuongMs(r.cauHoi) : null;
                hanChot.current = han;
                setConLai(han === null ? null : Math.round((han - Date.now()) / 1000));
                setBatDau(true);
              }}
            >
              {modes.length === 0 ? (
                "Chọn ít nhất một dạng"
              ) : thu.cauHoi.length === 0 ? (
                "Chưa có câu — bỏ lọc đến hạn"
              ) : (
                <>
                  <Play size={18} fill="currentColor" /> {thu.cauHoi.length} câu
                </>
              )}
            </BigButton>
          </div>
        </div>
      </Wrap>
    );
  }

  // ── Màn kết thúc ──
  if (xong) {
    const daLamDs = ketQua.filter((r): r is KetQua => r !== null);
    const dung = daLamDs.filter((r) => r.correct).length;
    const sai = daLamDs.filter((r) => !r.correct);
    const boTrong = cauHoi.length - daLamDs.length;
    const pct = tomTat?.percent ?? (daLamDs.length ? Math.round((dung / daLamDs.length) * 100) : 0);
    const hoanHao = sai.length === 0 && boTrong === 0 && daLamDs.length > 0;

    return (
      <Wrap>
        <div className="hw-focus journal-paper">
          {hoanHao && <Confetti big />}
          <div className="mx-auto px-4 pt-4 pb-16 flex flex-col items-center text-center gap-4" style={{ maxWidth: 600, color: "var(--text-primary)" }}>
            <div className="self-stretch flex">
              <button type="button" onClick={onExit} className="hw-icon-btn" aria-label="Về bộ thẻ">
                <ArrowLeft size={18} />
              </button>
            </div>
            <ProgressRing pct={pct} color={{ c: GREEN, d: GREEN_DARK }} />
            <div>
              <p className="text-2xl font-extrabold">{hoanHao ? "Hoàn hảo! 🎉" : pct >= 80 ? "Tốt lắm!" : "Cố thêm chút!"}</p>
              <p className="text-sm font-semibold mt-0.5" style={{ color: "var(--text-muted)" }}>
                {dung}/{daLamDs.length}
              </p>
            </div>
            <div className="flex gap-2 flex-wrap justify-center">
              {boTrong > 0 && <Pill>○ {boTrong} bỏ trống</Pill>}
              {dangGui && <Pill>Đang lưu…</Pill>}
            </div>
            {choGui && (
              <p className="text-xs px-4 py-2 rounded-2xl" style={{ background: "rgba(34,160,107,.12)", color: GREEN_DARK }}>
                Mất mạng — kết quả được giữ trên máy và tự gửi khi có mạng.
              </p>
            )}
            {loi && (
              <p className="text-xs px-4 py-2 rounded-2xl" style={{ background: "rgba(229,72,77,.1)", color: RED_DARK }}>
                {loi} — chưa lưu được kết quả.
              </p>
            )}

            {/* Chế độ thi giấu đáp án suốt lượt, nên đây là lần ĐẦU học viên
                được thấy — phải soát từng câu, liệt kê từ sai là không đủ. */}
            {cheDoThi ? (
              <div className="w-full text-left space-y-2">
                {cauHoi.map((q, i) => {
                  const r = ketQua[i];
                  const mau = !r ? "var(--text-muted)" : r.correct ? GREEN_DARK : RED_DARK;
                  // Nói lại đúng thứ học viên NHÌN THẤY (nhãn phương án, không phải wordKey)
                  const nhanCua = (id?: string) => q.phuongAn?.find((x) => x.id === id)?.label ?? undefined;
                  const daChonNhan = r ? (nhanCua(r.chonId) ?? r.given ?? r.chonId) : "";
                  const dapAnNhan = q.phuongAn?.find((x) => x.dung)?.label ?? q.dapAn;
                  return (
                    <div
                      key={q.id}
                      className="px-4 py-3 flex items-start gap-3"
                      style={{ borderRadius: 20, background: "var(--bg-elevated)", border: `1.5px solid ${!r ? "var(--border)" : r.correct ? "rgba(34,160,107,.35)" : "rgba(229,72,77,.35)"}` }}
                    >
                      <span
                        className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold"
                        style={{ background: !r ? "var(--bg-secondary)" : r.correct ? GREEN : RED, color: r ? "#fff" : "var(--text-muted)" }}
                      >
                        {!r ? i + 1 : r.correct ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">{q.de.chu ?? (q.de.nghe ? `🔊 ${q.word}` : "🖼️")}</p>
                        <p className="text-xs mt-1 font-semibold" style={{ color: mau }}>
                          {!r ? "Bỏ trống" : r.correct ? dapAnNhan : `“${daChonNhan}” → “${dapAnNhan}”`}
                        </p>
                        {q.nghia && (
                          <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                            {q.word} · {q.nghia}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              sai.length > 0 && (
                <div className="w-full flex flex-wrap justify-center gap-2">
                  {[...new Set(sai.map((r) => r.word))].slice(0, 12).map((word) => ({ word })).map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => void playWord(r.word)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold"
                      style={{ background: "color-mix(in srgb, #E5484D 12%, var(--bg-elevated))", color: RED_DARK, border: "1.5px solid color-mix(in srgb, #E5484D 35%, transparent)" }}
                    >
                      <Volume2 size={13} /> {r.word}
                    </button>
                  ))}
                </div>
              )
            )}

            <div className="w-full flex flex-col items-center gap-3 mt-2">
              <BigButton onClick={() => setBatDau(false)} pulse>
                <RotateCcw size={18} /> Làm lượt mới
              </BigButton>
              <BigButton onClick={onExit} soft>
                Về bộ thẻ
              </BigButton>
            </div>
          </div>
        </div>
      </Wrap>
    );
  }

  if (!cau) return null;

  const dangGo = laDangGo(cau.type);
  const col = modeColor(cau.type);
  const laTu = !!cau.de.chu && !laDienTu(cau.type) && cau.de.chu === cau.word;
  const anh = !!cau.phuongAn?.[0]?.imageUrl;
  // Chuỗi đúng liên tiếp (chỉ luyện tập — chế độ thi mà khoe chuỗi là lộ đáp án)
  let chuoi = 0;
  if (!cheDoThi) {
    for (let k = (daTraLoi ? idx : idx - 1); k >= 0 && ketQua[k]?.correct; k--) chuoi++;
  }

  return (
    <Wrap>
      <div className="hw-focus journal-paper">
        {/* Đang làm quiz: tắt tra từ kẻo lộ đáp án */}
        <WordLookupOff />
        <div className="mx-auto px-4 pt-4 pb-64" style={{ maxWidth: 680, color: "var(--text-primary)" }}>
          <FocusBar
            pct={((idx + (daTraLoi ? 1 : 0)) / cauHoi.length) * 100}
            color={col}
            count={`${idx + 1}/${cauHoi.length}`}
            extra={
              conLai !== null ? (
                <span
                  className="flex items-center px-3 h-10 rounded-full text-sm font-extrabold tabular-nums"
                  style={{
                    background: conLai <= 30 ? `linear-gradient(135deg, ${RED}, ${RED_DARK})` : "var(--bg-elevated)",
                    color: conLai <= 30 ? "#fff" : "var(--text-secondary)",
                    border: conLai <= 30 ? "none" : "1px solid var(--border)",
                  }}
                >
                  {dongHo(conLai)}
                </span>
              ) : undefined
            }
            streak={cheDoThi ? undefined : chuoi}
            exit={nop}
          />

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={cau.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.div
                className="relative px-5 pt-4 pb-6 mb-4 text-center overflow-hidden"
                animate={{
                  boxShadow: hienPhanHoi ? `0 0 0 3px ${traLoiCau?.correct ? GREEN : RED}, ${SHADOW}` : `0 0 0 0px transparent, ${SHADOW}`,
                }}
                style={{
                  borderRadius: 28,
                  background: `linear-gradient(180deg, color-mix(in srgb, ${col.c} 10%, var(--bg-elevated)), var(--bg-elevated) 70%)`,
                  border: "1px solid var(--border)",
                  minHeight: 180,
                }}
              >
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-3" style={{ background: `linear-gradient(135deg, ${col.c}, ${col.d})`, color: "#fff" }}>
                  <ModeIcon mode={cau.type} size={13} />
                  {yeuCau(cau.type)}
                </span>
                {cau.de.nghe && <ListenButton onPlay={() => void playWord(cau.word)} color={col} />}
                {cau.de.anh && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cau.de.anh} alt="" className="mx-auto" style={{ maxHeight: 190, objectFit: "contain", borderRadius: 20 }} />
                )}
                {cau.de.chu && laDienTu(cau.type) ? (
                  <p className="text-left" style={{ fontSize: "1.12rem", lineHeight: 1.75 }}>
                    {cau.de.chu.split(O_TRONG).map((doan, i) => (
                      <span key={i}>
                        {i > 0 && (
                          <span className="font-bold px-2 mx-0.5 rounded-lg" style={{ color: col.d, background: `color-mix(in srgb, ${col.c} 14%, transparent)` }}>
                            {O_TRONG}
                          </span>
                        )}
                        {doan}
                      </span>
                    ))}
                  </p>
                ) : cau.de.chu && laTu ? (
                  <p className="hand py-2" style={{ fontSize: "2.8rem", color: "var(--accent-primary)", lineHeight: 1.1 }}>
                    {cau.de.chu}
                  </p>
                ) : cau.de.chu ? (
                  <p className="py-3 text-[1.6rem] font-bold leading-snug">{cau.de.chu}</p>
                ) : null}
              </motion.div>

              {dangGo ? (
                cheDoThi ? (
                  <div className="space-y-3">
                    <input
                      ref={oNhap}
                      value={nhap}
                      onChange={(e) => setNhap(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && nhap.trim()) traLoi(chamGo(nhap, cau.dapAn), "typed", nhap.trim());
                      }}
                      autoComplete="off"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="Gõ từ tiếng Anh…"
                      className="w-full px-5 text-lg font-semibold text-center outline-none rounded-full"
                      style={{
                        minHeight: 58,
                        background: "var(--bg-elevated)",
                        color: "var(--text-primary)",
                        // Chế độ thi: viền chỉ báo ĐÃ GHI, không báo đúng hay sai
                        border: `2px solid ${daTraLoi ? col.c : "var(--border)"}`,
                        boxShadow: `0 4px 0 ${daTraLoi ? col.d : "var(--border)"}`,
                      }}
                    />
                    <div className="flex justify-center">
                      <BigButton onClick={() => nhap.trim() && traLoi(chamGo(nhap, cau.dapAn), "typed", nhap.trim())} disabled={!nhap.trim()} color={col}>
                        <Check size={18} strokeWidth={3} /> {daTraLoi ? "Ghi lại" : "Ghi"}
                      </BigButton>
                    </div>
                  </div>
                ) : (
                  <TypeSlots
                    key={cau.id}
                    answer={cau.dapAn}
                    chon={hienPhanHoi ? { ok: !!traLoiCau?.correct, given: traLoiCau?.given } : null}
                    color={col}
                    onSubmit={(v) => traLoi(chamGo(v, cau.dapAn), "typed", v)}
                  />
                )
              ) : (
                <div className={`grid gap-3 ${anh ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2"}`}>
                  {cau.phuongAn!.map((p, i) => (
                    <OptionTile
                      key={p.id}
                      n={i}
                      label={p.label}
                      imageUrl={p.imageUrl}
                      state={
                        cheDoThi
                          ? daChon === p.id
                            ? "chosen"
                            : "idle"
                          : !hienPhanHoi
                            ? "idle"
                            : p.dung
                              ? "right"
                              : daChon === p.id
                                ? "wrong"
                                : "dim"
                      }
                      picked={daChon === p.id}
                      color={col}
                      onPick={() => traLoi(p.dung, p.id)}
                    />
                  ))}
                </div>
              )}

              {cau.formId && (
                <div className="mt-3 flex justify-center">
                  <button
                    type="button"
                    onClick={bao}
                    disabled={daBao.has(cau.formId)}
                    className="inline-flex items-center gap-1.5 px-3 rounded-full text-xs font-semibold"
                    style={{ minHeight: 32, color: "var(--text-muted)" }}
                    title="Câu do AI soạn — báo sai thì câu bị tắt cho cả lớp"
                  >
                    <Flag size={13} /> {daBao.has(cau.formId) ? "Đã báo" : "Câu sai?"}
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Chế độ thi: đi lại giữa các câu và tự quyết khi nào nộp */}
          {cheDoThi && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-center gap-3">
                <button type="button" onClick={() => toiCau(idx - 1)} disabled={idx === 0} className="hw-icon-btn disabled:opacity-40" aria-label="Câu trước">
                  <ArrowLeft size={18} />
                </button>
                <div className="flex flex-wrap gap-1.5 justify-center flex-1">
                  {cauHoi.map((q, i) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => toiCau(i)}
                      className="w-8 h-8 rounded-full text-xs font-bold tabular-nums"
                      style={{
                        background: i === idx ? `linear-gradient(135deg, ${col.c}, ${col.d})` : ketQua[i] ? `color-mix(in srgb, ${col.c} 18%, var(--bg-elevated))` : "var(--bg-elevated)",
                        color: i === idx ? "#fff" : "var(--text-primary)",
                        border: i === idx ? "none" : "1.5px solid var(--border)",
                      }}
                      title={ketQua[i] ? "Đã trả lời" : "Chưa trả lời"}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => toiCau(idx + 1)} disabled={idx + 1 >= cauHoi.length} className="hw-icon-btn disabled:opacity-40" aria-label="Câu sau">
                  <ArrowRight size={18} />
                </button>
              </div>
              <div className="flex justify-center">
                <BigButton onClick={nop} color={{ c: GREEN, d: GREEN_DARK }} pulse={daLam === cauHoi.length}>
                  <Send size={17} /> Nộp bài{daLam < cauHoi.length ? ` · còn ${cauHoi.length - daLam}` : ""}
                </BigButton>
              </div>
            </div>
          )}
        </div>

        <AnimatePresence>
          {hienPhanHoi && (
            <FeedbackSheet
              key={`fb-${idx}`}
              ok={!!traLoiCau?.correct}
              retry={false}
              autoMs={traLoiCau?.correct ? 900 : undefined}
              word={dangGo ? cau.dapAn : cau.word}
              given={dangGo && !traLoiCau?.correct ? traLoiCau?.given : undefined}
              nghia={cau.nghia}
              onListen={() => void playWord(cau.word)}
              onNext={tiep}
            />
          )}
        </AnimatePresence>
      </div>
    </Wrap>
  );
}

function yeuCau(mode: QuizType): string {
  if (mode.endsWith("-typing")) return "Gõ từ";
  if (mode.endsWith("-meaning")) return "Chọn nghĩa";
  if (mode.endsWith("-image")) return "Chọn hình";
  return "Chọn từ";
}

function Toggle({
  on,
  onChange,
  icon,
  label,
  note,
  hint,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  icon: React.ReactNode;
  label: string;
  note?: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex items-center gap-3 px-4 py-3 text-left"
      style={{ borderRadius: 20, background: "var(--bg-elevated)", border: `1.5px solid ${on ? "var(--accent-primary)" : "var(--border)"}` }}
    >
      <span style={{ color: on ? "var(--accent-primary)" : "var(--text-muted)" }}>{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-bold">
          {label}
          {note && (
            <span className="ml-1.5 font-extrabold tabular-nums" style={{ color: "var(--accent-primary)" }}>
              {note}
            </span>
          )}
        </span>
        {hint && on && (
          <span className="block text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            {hint}
          </span>
        )}
      </span>
      <span className="relative w-11 h-6 rounded-full transition-colors" style={{ background: on ? "var(--accent-primary)" : "var(--border)" }}>
        <motion.span
          className="absolute top-0.5 w-5 h-5 rounded-full bg-white"
          animate={{ left: on ? 22 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          style={{ boxShadow: "0 1px 3px rgba(0,0,0,.25)" }}
        />
      </span>
    </button>
  );
}
