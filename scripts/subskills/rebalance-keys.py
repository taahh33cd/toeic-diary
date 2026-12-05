"""
scripts/subskills/rebalance-keys.py — cân lại vị trí đáp án đúng trong các khu
trắc nghiệm không xáo phương án lúc hiển thị.

    python3 scripts/subskills/rebalance-keys.py          # chạy thử, in thống kê
    python3 scripts/subskills/rebalance-keys.py --write  # ghi file

Vì sao: audit (scripts/subskills/audit.ts) thấy Speaking P2 có 66% đáp án là A,
Writing P2 chỉ 1% là D... — học viên đoán theo vị trí là ăn điểm. Client các khu
này không xáo phương án, và lời giải hay viết "Đáp án A cụt…", nên sửa ở DỮ LIỆU:
đổi chỗ phương án đúng với phương án ở vị trí đích (xoay vòng A→B→C→D), sửa khoá,
sửa chữ cái trong lời giải. Sửa trực tiếp trên văn bản để giữ nguyên cách trình
bày file; sau mỗi file parse lại và so với kết quả mong đợi.

Bỏ qua câu có phương án nhắc chữ cái ("Cả A và B") và câu có chữ cái đứng một
mình trong lời giải mà không rõ là nói về phương án.
"""

import glob
import json
import re
import sys

AREAS = [
    "lib/subskills/speaking-part2/*.json",
    "lib/subskills/speaking-part4/*.json",
    "lib/subskills/writing-part2/*.json",
    "lib/subskills/writing-part3/*.json",
    "lib/subskills/ipa/data/*.json",
]
LETTERS = "ABCDE"
KEY_FIELDS = ("correct_answers", "correctAnswers", "correct")
L = r"[A-Za-zÀ-ỹĐđ]"
# Chữ cái chắc chắn chỉ phương án: "đáp án A", "(A)", "A và B", "A, C", "A đúng"...
CTX = re.compile(
    rf"(?:(?<=đáp án )|(?<=Đáp án )|(?<=phương án )|(?<=Phương án )|(?<=lựa chọn )|(?<=chọn )|(?<=Chọn )"
    rf"|(?<=option )|(?<=Option )|(?<=và )|(?<=, )|(?<=hoặc )|(?<=\())([A-E])(?!{L})"
    rf"|(?<!{L})([A-E])(?=\)|,| và | hoặc | đúng| sai| là| cụt| thiếu| thừa| dùng| có| không| nghe| nói| lặp)"
)
LOOSE = re.compile(rf"(?<!{L})([A-E])(?![{L[1:-1]}'’])")


def spans(raw):
    """(start, end, kind) của mọi object/array trong văn bản JSON."""
    out, stack, i, n = [], [], 0, len(raw)
    while i < n:
        c = raw[i]
        if c == '"':
            i += 1
            while raw[i] != '"':
                i += 2 if raw[i] == "\\" else 1
        elif c in "{[":
            stack.append(i)
        elif c in "}]":
            s = stack.pop()
            out.append((s, i + 1))
        i += 1
    return out


QUOTED = re.compile(r"«[^»]*»|“[^”]*”|'[^'\n]*'")
EN_AFTER_A = re.compile(r" (?:[a-z]+)\b")
VN_ASCII = {"cho", "nghe", "con", "tin", "theo", "thi", "thua", "ban", "khi", "chi", "hay", "lam", "va", "o", "la", "nhung", "chon", "trong", "ngay", "sai", "dung", "noi", "xin", "nhin", "thay", "hoi", "tra"}


def remap_letters(text, a, b):
    """Đổi chữ cái phương án a<->b trong lời giải. None nếu có chữ cái mơ hồ.

    Lời giải viết tiếng Việt nên chữ hoa A–E đứng một mình gần như luôn là tên
    phương án — trừ khi nằm trong trích dẫn («…», “…”, '…'), là khoảng (A–E),
    hay là mạo từ "A" của một câu tiếng Anh. Hai trường hợp sau thì bỏ qua câu.
    """
    quoted = [m.span() for m in QUOTED.finditer(text)]
    sw = {a: b, b: a}
    chars = list(text)
    for m in LOOSE.finditer(text):
        p = m.start(1)
        if any(qs <= p < qe for qs, qe in quoted):
            continue
        if re.match(r"\s*[–-]\s*[A-E]", text[p + 1:]) or re.search(r"[A-E]\s*[–-]\s*$", text[:p]):
            return None
        # "Khuôn A của mục…" = nhãn khuôn câu trong giáo trình, không phải phương án
        if re.search(r"(?i)(?:khuôn|mẫu|mục|nhóm|loại|dạng|part|type|plan)\s*$", text[:p]):
            return None
        if m.group(1) == "A":
            w = re.match(r" ([a-z]+)\b", text[p + 1:])
            if w and w.group(1) not in VN_ASCII:
                return None
        if chars[p] in sw:
            chars[p] = sw[chars[p]]
    return "".join(chars)


def enc(s):
    return json.dumps(s, ensure_ascii=False)


def process(path, counters, write, log):
    raw = open(path, encoding="utf-8").read()
    data = json.loads(raw)
    sp = spans(raw)
    edits = []  # (start, end, new)
    expected = json.loads(raw)

    def items(o, exp):
        if isinstance(o, dict):
            yield o, exp
            for k in o:
                yield from items(o[k], exp[k])
        elif isinstance(o, list):
            for x, e in zip(o, exp):
                yield from items(x, e)

    for o, exp in items(data, expected):
        opts = o.get("options")
        kf = next((k for k in KEY_FIELDS if k in o), None)
        if not isinstance(opts, list) or len(opts) < 2 or not kf:
            continue
        objs = all(isinstance(x, dict) and "text" in x and "id" in x for x in opts)
        strs = all(isinstance(x, str) for x in opts)
        if not (objs or strs):
            continue
        key = o[kf]
        if objs:
            if not (isinstance(key, list) and len(key) == 1):
                continue
            ids = [x["id"] for x in opts]
            if ids != list(LETTERS[: len(ids)]) or key[0] not in ids:
                continue
            cur = ids.index(key[0])
        else:
            if not isinstance(key, int):
                continue
            cur = key
        n = len(opts)
        texts = [x["text"] if objs else x for x in opts]
        if any(re.search(r"(?<![A-Za-z])[A-E](?![A-Za-z])", t) and re.search(r"Cả|Both|All|và|and|hoặc", t) for t in texts):
            counters["skip-letter-option"] += 1
            continue
        if len(set(texts)) != n:
            continue
        rr = counters.setdefault(("rr", n), 0)
        target = rr % n
        counters[("rr", n)] = rr + 1
        if target == cur:
            counters["kept"] += 1
            continue
        expl = o.get("explanation")
        new_expl = expl
        if isinstance(expl, str) and objs:
            new_expl = remap_letters(expl, LETTERS[cur], LETTERS[target])
            if new_expl is None:
                counters["skip-ambiguous-explanation"] += 1
                counters[("rr", n)] = rr  # nhường lượt cho câu sau
                continue

        # vị trí văn bản của object này: object nhỏ nhất chứa đúng các khoá đó
        oid = o.get("id")
        enc_texts = [enc(t) for t in texts]
        cands = []
        for s, e in sp:
            if raw[s] != "{":
                continue
            seg = raw[s:e]
            if all(t in seg for t in enc_texts) and f'"{kf}"' in seg and (oid is None or enc(oid) in seg):
                cands.append((e - s, s, e))
        if not cands:
            counters["skip-not-located"] += 1
            continue
        _, s, e = min(cands)
        seg = raw[s:e]
        try:
            if json.loads(seg) != o:
                counters["skip-not-located"] += 1
                continue
        except Exception:
            counters["skip-not-located"] += 1
            continue
        # mảng options trong object
        oa = next((a, b) for a, b in sp if s < a < e and raw[a] == "[" and raw[s:a].rstrip().endswith('"options":'))
        arr = raw[oa[0]: oa[1]]
        ta, tb = enc_texts[cur], enc_texts[target]
        if arr.count(ta) != 1 or arr.count(tb) != 1:
            counters["skip-not-located"] += 1
            continue
        new_arr = arr.replace(ta, "\0A").replace(tb, ta).replace("\0A", tb)
        new_seg = raw[s: oa[0]] + new_arr + raw[oa[1]: e]
        # khoá
        if objs:
            new_seg, k = re.subn(rf'("{kf}":\s*\[\s*)"{LETTERS[cur]}"', rf'\g<1>"{LETTERS[target]}"', new_seg)
        else:
            new_seg, k = re.subn(rf'("{kf}":\s*){cur}(?=\s*[,}}])', rf"\g<1>{target}", new_seg)
        if k != 1:
            counters["skip-not-located"] += 1
            continue
        if new_expl != expl:
            if new_seg.count(enc(expl)) != 1:
                counters["skip-not-located"] += 1
                continue
            new_seg = new_seg.replace(enc(expl), enc(new_expl))
            log.append(f"{path} #{oid}\n   - {expl}\n   + {new_expl}")

        # cập nhật object mong đợi
        if objs:
            exp["options"][cur]["text"], exp["options"][target]["text"] = texts[target], texts[cur]
            exp[kf] = [LETTERS[target]]
            if new_expl != expl:
                exp["explanation"] = new_expl
        else:
            exp["options"][cur], exp["options"][target] = texts[target], texts[cur]
            exp[kf] = target
        edits.append((s, e, new_seg))
        counters["moved"] += 1

    if not edits:
        return
    edits.sort()
    for (a1, b1), (a2, _) in zip([(a, b) for a, b, _ in edits], [(a, b) for a, b, _ in edits[1:]]):
        assert b1 <= a2, f"chồng lấn trong {path}"
    out = raw
    for s, e, new in reversed(edits):
        out = out[:s] + new + out[e:]
    assert json.loads(out) == expected, f"kết quả lệch mong đợi: {path}"
    if write:
        open(path, "w", encoding="utf-8").write(out)


def main():
    write = "--write" in sys.argv
    for pattern in AREAS:
        counters = {"moved": 0, "kept": 0, "skip-letter-option": 0, "skip-ambiguous-explanation": 0, "skip-not-located": 0}
        log = []
        for f in sorted(glob.glob(pattern)):
            process(f, counters, write, log)
        print(pattern, {k: v for k, v in counters.items() if isinstance(k, str)})
        for line in log:
            print("  " + line)


main()
