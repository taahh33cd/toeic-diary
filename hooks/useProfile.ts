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
const CACHE_KEY = "profile-cache-v1";
type Shared = { uid: string; at: number; promise: Promise<UserProfile | null> };
let shared: Shared | null = null;

// Bản lưu trên máy (theo uid): trang vẽ ngay bằng hồ sơ lần trước, không phải
// chờ query `profiles` (~0.5–1s) mới bắt đầu tải nhiệm vụ/điểm… Bản mới vẫn
// được tải ngay sau đó và thay vào nếu khác.
function readCache(uid: string): UserProfile | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as { uid: string; profile: UserProfile } | null;
    return c && c.uid === uid ? c.profile : null;
  } catch {
    return null;
  }
}

function writeCache(uid: string, profile: UserProfile) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ uid, profile }));
  } catch {
    /* private mode / đầy bộ nhớ */
  }
}

async function currentUid(): Promise<string | null> {
  const {
    data: { session },
  } = await createClient().auth.getSession();
  return session?.user.id ?? null;
}

function loadProfile(uid: string): Promise<UserProfile | null> {
  if (shared && shared.uid === uid && Date.now() - shared.at < MAX_AGE_MS) return shared.promise;

  const entry: Shared = { uid, at: Date.now(), promise: Promise.resolve(null) };
  entry.promise = (async (): Promise<UserProfile | null> => {
    const { data } = await createClient()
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
    const profile: UserProfile = {
      id: data.id,
      role: data.role,
      studentCode: data.student_code,
      displayName: data.display_name,
    };
    writeCache(uid, profile);
    return profile;
  })();
  shared = entry;
  return entry.promise;
}

const same = (a: UserProfile | null, b: UserProfile | null) => JSON.stringify(a) === JSON.stringify(b);

export function useProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const uid = await currentUid();
      if (!uid) return;
      const cached = readCache(uid);
      if (cached && !cancelled) {
        setProfile(cached);
        setLoading(false);
      }
      const fresh = await loadProfile(uid);
      if (!cancelled && fresh) setProfile((prev) => (same(prev, fresh) ? prev : fresh));
    })()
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
