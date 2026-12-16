"use client";

import { createContext, useContext } from "react";

/**
 * Chế độ khách cho bài chép chính tả mẫu công khai (lib/seo/dictation-samples.ts):
 * làm bài được nhưng không lưu tiến độ (saveProgress cần đăng nhập) và không có
 * Level 4 AI Summary (tốn chi phí AI).
 */
export const PracticeGuestContext = createContext(false);

export const usePracticeGuest = () => useContext(PracticeGuestContext);
