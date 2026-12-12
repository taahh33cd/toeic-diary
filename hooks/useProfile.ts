"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export interface UserProfile {
  id: string;
  role: string;
  studentCode: string | null;
  displayName: string | null;
}

/**
 * Hồ sơ của người đang đăng nhập — gộp chung cho mọi component trong trang.
 *
 * Trước đây mỗi nơi gọi hook (≈11 chỗ) tự `getUser()` (một lượt hỏi Supabase
 * Auth) rồi mới query `profiles` → dữ liệu trang chờ thêm 0.5–1s. Giờ đọc phiên
 * tại chỗ bằng `getSession()` (chỉ để biết id; query `profiles` vẫn qua RLS nên
 * phiên giả không đọc được gì) và dùng chung kết quả trong 30s cho cùng user.
 */
const MAX_AGE_MS = 30_000;
type Shared = { uid: string; at: number; promise: Promise<UserProfile | null> };
let shared: Shared | null = null;

async function loadProfile(): Promise<UserProfile | null> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const uid = session?.user.id;
  if (!uid) return null;
  if (shared && shared.uid === uid && Date.now() - shared.at < MAX_AGE_MS) return shared.promise;

  const entry: Shared = { uid, at: Date.now(), promise: Promise.resolve(null) };
  entry.promise = (async (): Promise<UserProfile | null> => {
    const { data } = await supabase
      .from("profiles")
      .select("id, role, student_code, display_name")
      .eq("id", uid)
      .single<{
        id: string;
        role: string;
        student_code: string | null;
        display_name: string | null;
      }>();
    if (!data) {
      if (shared === entry) shared = null; // lỗi/thiếu thì lần sau hỏi lại
      return null;
    }
    return {
      id: data.id,
      role: data.role,
      studentCode: data.student_code,
      displayName: data.display_name,
    };
  })();
  shared = entry;
  return entry.promise;
}

export function useProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    loadProfile()
      .then((p) => {
        if (!cancelled && p) setProfile(p);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { profile, loading };
}
