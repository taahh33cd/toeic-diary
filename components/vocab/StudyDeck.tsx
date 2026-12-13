"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CardRow, ProgressRow } from "@/lib/vocab/client";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { playWord } from "@/lib/vocab/audio";
import FlipCard from "./FlipCard";
import { motion } from "framer-motion";
import { Check, CheckCheck, GraduationCap, Hand, RotateCcw, Volume2 } from "lucide-react";
import { BigButton, FocusBar, GREEN, GREEN_DARK, RED, RED_DARK, Wrap } from "@/components/vocab/kit/ui";
import { Pill } from "@/components/vocab/kit/game";
import { DEFAULT_SETTINGS, type VocabSettings } from "@/lib/vocab/settings";

function tron<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

interface Props {
  title: string;
  cards: CardRow[];
  progress: ProgressRow[];
  /** Chỉ học những từ đang đến hạn. */
  dueOnly?: boolean;
  onExit: () => void;
  /**
   * Cách ghi một lượt đánh dấu. Mặc định ghi vào Postgres qua API (cần đăng
   * nhập). Trang chia sẻ công khai truyền hàm ghi localStorage vào đây, nên
   * khách không đăng nhập vẫn học được mà không phải viết lại cả màn lật thẻ.
   * Trả false khi ghi hỏng.
   */
  onReview?: (word: string, known: boolean) => Promise<boolean>;
  /** Hiện ở màn kết thúc — dùng cho lời mời đăng ký trên trang công khai. */
  ketThuc?: React.ReactNode;
  /** Chữ trên nút thoát ở màn kết thúc. */
  exitLabel?: string;
  /** Tuỳ chỉnh Học (lib/vocab/settings.ts); trang công khai để mặc định. */
  learn?: VocabSettings["learn"];
  /** Nút ⚙ đặt trên thanh tiến độ. */
  extra?: React.ReactNode;
}

/**
 * Chế độ Học: lật thẻ rồi tự đánh dấu Thuộc / Chưa thuộc.
 *
 * Thẻ "Chưa thuộc" quay về cuối hàng đợi nên một lượt chỉ kết thúc khi mọi thẻ
 * đã được nhận là thuộc — cách này lấy từ FlashcardDeck của subskill Speaking.
 * Mỗi lượt đánh dấu gọi /api/flashcards/review để đẩy lịch ôn ngay, không chờ
 * đến cuối: học viên bỏ giữa chừng thì phần đã làm vẫn được tính.
 */
export default function StudyDeck({
  cards,
  progress,
  dueOnly = false,
  onExit,
  onReview,
  ketThuc,
  exitLabel = "← Về bộ thẻ",
  learn = DEFAULT_SETTINGS.learn,
  extra,
}: Props) {
  const progressByKey = useMemo(
    () => new Map(progress.map((p) => [p.wordKey, p])),
    [progress]
  );

  const banDau = useMemo(() => {
    const denHan = (c: CardRow) => {
      const p = progressByKey.get(c.wordKey);
      if (!p) return true; // chưa học lần nào
      if (p.mastered) return false;
      return p.dueAt === null || new Date(p.dueAt) <= new Date();
    };
    const pool = dueOnly ? cards.filter(denHan) : cards;
    // Từ đến hạn lên trước để học viên gặp đúng việc cần làm ngay
    return [...pool].sort((a, b) => Number(denHan(b)) - Number(denHan(a)));
  }, [cards, dueOnly, progressByKey]);

  // Xáo trộn chỉ lúc mở phiên — đổi cài đặt giữa chừng không xáo lại thẻ đang học
  const [queue, setQueue] = useState<CardRow[]>(() => (learn.shuffle ? tron(banDau) : banDau));
  const [flipped, setFlipped] = useState(false);
  const [thuoc, setThuoc] = useState<string[]>([]);
  const [latLai, setLatLai] = useState(0);
  const [dangLuu, setDangLuu] = useState(false);
  /** Tăng mỗi lượt đánh dấu — làm khoá cho thẻ để thẻ kế tiếp vào ở mặt trước. */
  const [luot, setLuot] = useState(0);
  /**
   * Thông báo sau khi ghi tiến độ.
   *
   * Phải phân biệt "mất rồi" với "đang giữ, sẽ gửi sau" — hai chuyện khác
   * hẳn nhau. Trước đây chỉ có một chuỗi, và khung hiển thị tự nối thêm
   * "— tiến độ thẻ vừa rồi chưa được lưu", nên câu báo đang-giữ hoá ra tự
   * mâu thuẫn và vẫn doạ học viên ngồi lật lại cả bộ.
   */
  const [loi, setLoi] = useState<{ text: string; mat: boolean } | null>(null);

  const card = queue[0];
  const truocLaNghia = learn.front === "meaning";

  // Tự đọc: mặt trước là từ → đọc khi sang thẻ; mặt trước là nghĩa → đọc lúc lật (kẻo lộ đáp án)
  const lanDoc = !learn.autoplay || !card ? null : truocLaNghia ? (flipped ? `${card.id}-${luot}` : null) : `${card.id}-${luot}`;
  const docRef = useRef(card);
  useEffect(() => {
    docRef.current = card;
  });
  useEffect(() => {
    const c = docRef.current;
    if (lanDoc && c) void playWord(c.word, c.audioUrl ?? undefined);
  }, [lanDoc]);

  const danhDau = useCallback(
    async (known: boolean) => {
      if (!card || dangLuu) return;
      setDangLuu(true);
      setFlipped(false);
      let bao: { text: string; mat: boolean } | null = null;
      if (onReview) {
        bao = (await onReview(card.word, known))
          ? null
          : { text: "Chưa lưu được tiến độ (mất mạng?)", mat: true };
      } else {
        const r = await recordVocabReview({ outcome: { kind: "flip", word: card.word, known } });
        // Mất mạng mà đã giữ lại được thì ĐỪNG báo đỏ: học viên thấy "chưa
        // lưu" sẽ ngồi lật lại cả bộ, trong khi kết quả vẫn nguyên trong hàng.
        bao =
          r.trangThai === "ok"
            ? null
            : r.trangThai === "cho-gui"
              ? { text: "Mất mạng — tiến độ đang giữ trên máy, sẽ tự gửi khi có mạng.", mat: false }
              : { text: "Chưa lưu được tiến độ (mất mạng?)", mat: true };
      }
      setLoi(bao);
      setLuot((n) => n + 1);
      if (known) {
        setThuoc((l) => [...l, card.id]);
        setQueue((q) => q.slice(1));
      } else {
        setLatLai((n) => n + 1);
        setQueue((q) => [...q.slice(1), q[0]]);
      }
      setDangLuu(false);
    },
    [card, dangLuu, onReview]
  );

  // Bàn phím: Space lật, 1/2 đánh dấu — học nhanh không phải rời tay khỏi bàn phím
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && (e.key === "1" || e.key === "2")) {
        e.preventDefault();
        danhDau(e.key === "2");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, danhDau]);

  if (banDau.length === 0 || !card) {
    const xongHet = banDau.length > 0;
    return (
      <Wrap>
        <div className="flex flex-col items-center text-center gap-4 py-8" style={{ color: "var(--text-primary)" }}>
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="w-28 h-28 rounded-full flex items-center justify-center"
            style={{ background: `linear-gradient(135deg, ${GREEN}, ${GREEN_DARK})`, color: "#fff", boxShadow: `0 6px 0 ${GREEN_DARK}` }}
          >
            {xongHet ? <GraduationCap size={52} /> : <CheckCheck size={52} />}
          </motion.div>
          <p className="text-2xl font-extrabold">{xongHet ? `Xong ${banDau.length} thẻ!` : "Không có từ đến hạn"}</p>
          {xongHet ? (
            <Pill>
              <RotateCcw size={14} /> {latLai}
            </Pill>
          ) : (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              Quay lại sau — hoặc học cả bộ để ôn sớm.
            </p>
          )}
          {xongHet && ketThuc}
          <div className="w-full flex justify-center mt-2">
            <BigButton onClick={onExit} soft={!xongHet}>
              {exitLabel.replace(/^←\s*/, "")}
            </BigButton>
          </div>
        </div>
      </Wrap>
    );
  }

  const p = progressByKey.get(card.wordKey);
  const daLam = thuoc.length;
  const pct = Math.round((daLam / banDau.length) * 100);
  const matTu = (
    <>
      <span className="hand" style={{ fontSize: "2.4rem", color: "var(--accent-primary)", lineHeight: 1.1 }}>
        {card.word}
      </span>
      {card.ipa && (
        <span className="font-mono text-sm" style={{ color: "var(--text-muted)" }}>
          {card.ipa}
        </span>
      )}
    </>
  );
  const goiYLat = <Hand size={20} className="mt-3 opacity-40" aria-label="Chạm hoặc Space để lật" />;
  const matNghia = (
    <>
      <span className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
        {card.meaningVi || <span style={{ color: "var(--text-muted)" }}>—</span>}
      </span>
      {card.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={card.imageUrl} alt="" style={{ maxHeight: 140, objectFit: "contain", borderRadius: 16 }} />
      )}
      {card.example && (
        <span className="text-sm italic px-3 py-2 rounded-2xl" style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}>
          “{card.example}”
        </span>
      )}
      {p && p.repCount > 0 && (
        <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
          ×{p.repCount}
          {p.intervalDays > 0 && ` · ${p.intervalDays} ngày`}
        </span>
      )}
    </>
  );

  return (
    <Wrap>
      <div style={{ color: "var(--text-primary)" }}>
        <FocusBar pct={pct} color={{ c: GREEN, d: GREEN_DARK }} count={`${daLam}/${banDau.length}`} exit={onExit} extra={extra} />

        {loi && (
          <p
            className="text-xs mb-3 px-4 py-2 rounded-2xl"
            style={loi.mat ? { background: "rgba(229,72,77,.1)", color: RED_DARK } : { background: "rgba(34,160,107,.12)", color: GREEN_DARK }}
          >
            {loi.mat ? `${loi.text} — tiến độ thẻ vừa rồi chưa được lưu.` : loi.text}
          </p>
        )}

        {/* Thẻ: bấm để lật — lật quanh trục ngang như Quizlet */}
        <div className="mb-5">
          <FlipCard
            cardKey={`${card.id}-${luot}`}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
            height={card.imageUrl ? 360 : 300}
            overlay={
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void playWord(card.word, card.audioUrl ?? undefined);
                }}
                aria-label={`Nghe ${card.word}`}
                className="w-11 h-11 rounded-full flex items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${GREEN}, ${GREEN_DARK})`, color: "#fff", boxShadow: `0 3px 0 ${GREEN_DARK}` }}
              >
                <Volume2 size={20} />
              </button>
            }
            front={
              <>
                {truocLaNghia ? matNghia : matTu}
                {goiYLat}
              </>
            }
            back={truocLaNghia ? matTu : matNghia}
          />
        </div>

        <div className="grid grid-cols-2 gap-3" style={{ visibility: flipped ? "visible" : "hidden" }}>
          <BigButton onClick={() => danhDau(false)} disabled={dangLuu} color={{ c: RED, d: RED_DARK }} full>
            <RotateCcw size={18} /> Chưa thuộc
            <kbd className="hidden sm:inline-flex hw-kbd" style={{ background: "rgba(255,255,255,.2)", color: "#fff", borderColor: "rgba(255,255,255,.35)" }}>
              1
            </kbd>
          </BigButton>
          <BigButton onClick={() => danhDau(true)} disabled={dangLuu} color={{ c: GREEN, d: GREEN_DARK }} full>
            <Check size={18} strokeWidth={3} /> Thuộc
            <kbd className="hidden sm:inline-flex hw-kbd" style={{ background: "rgba(255,255,255,.2)", color: "#fff", borderColor: "rgba(255,255,255,.35)" }}>
              2
            </kbd>
          </BigButton>
        </div>
      </div>
    </Wrap>
  );
}
