import { groupLabel, UNSPLASH, type VocabWord } from "@/lib/subskills/speaking-p2-vocab";
import { joinLabel } from "@/lib/vocab/save-source";
import type { SaveItemInput } from "@/lib/vocab/save-client";

/** Từ Speaking Part 2 → dữ liệu lưu sổ: kèm ảnh để thẻ trong sổ có hình. */
export function speakingToSave(w: VocabWord): SaveItemInput {
  return {
    word: w.en,
    vi: w.vi,
    example: w.example,
    context: w.example,
    imageUrl: w.photo ? UNSPLASH(w.photo, 700) : undefined,
    label: joinLabel("Speaking", "Part 2", groupLabel(w.group)),
  };
}
