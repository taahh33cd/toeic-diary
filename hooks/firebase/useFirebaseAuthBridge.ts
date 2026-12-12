"use client";

import { useEffect, useRef } from "react";
import { signInWithCustomToken, signOut } from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase/client";
import { createClient } from "@/lib/supabase/client";

/**
 * useFirebaseAuthBridge
 *
 * Keeps Firebase Auth in sync with Supabase Auth.
 *
 * - When Supabase user logs IN  → fetch /api/firebase-token → signInWithCustomToken
 * - When Supabase user logs OUT → Firebase signOut
 *
 * Mount this once in the root layout (client component).
 * Safe to call multiple times — effects are guarded.
 */
// Custom token mang claim role/studentCode/teacherId. Firebase tự giữ phiên (và tự
// làm mới ID token, claim vẫn còn) nên không cần đổi token mỗi lần mở trang; chỉ
// đổi lại khi khác người hoặc lần đổi gần nhất đã quá lâu (để claim mới về kịp).
const BRIDGE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const bridgedKey = (uid: string) => `fb-bridged:${uid}`;

function bridgedRecently(uid: string): boolean {
  try {
    const at = Number(localStorage.getItem(bridgedKey(uid)) ?? 0);
    return Date.now() - at < BRIDGE_MAX_AGE_MS;
  } catch {
    return false;
  }
}

export function useFirebaseAuthBridge() {
  const isBridging = useRef(false);

  useEffect(() => {
    const supabase = createClient();

    async function bridge(uid: string) {
      if (isBridging.current) return;
      isBridging.current = true;
      try {
        await firebaseAuth.authStateReady();
        if (firebaseAuth.currentUser?.uid === uid && bridgedRecently(uid)) return;

        const res = await fetch("/api/firebase-token", {
          method: "POST",
          credentials: "include", // send Supabase cookies
        });

        if (!res.ok) {
          const { error } = await res.json().catch(() => ({ error: res.statusText }));
          console.warn("[FirebaseAuthBridge] token fetch failed:", error);
          return;
        }

        const { token } = await res.json();
        await signInWithCustomToken(firebaseAuth, token);
        try { localStorage.setItem(bridgedKey(uid), String(Date.now())); } catch { /* private mode */ }
      } catch (err) {
        console.warn("[FirebaseAuthBridge] error:", err);
      } finally {
        isBridging.current = false;
      }
    }

    // Callback của onAuthStateChange chạy khi Supabase đang giữ khoá phiên: await
    // bên trong sẽ bắt mọi lệnh supabase.auth khác (getSession/getUser của trang)
    // chờ theo — chính chỗ làm dữ liệu Sổ ghi hiện chậm ~1s. Nên đẩy việc ra ngoài.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT" || !session) {
          setTimeout(() => {
            signOut(firebaseAuth).catch(() => { /* already signed out */ });
          }, 0);
          return;
        }

        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
          const uid = session.user.id;
          setTimeout(() => { void bridge(uid); }, 0);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);
}

/**
 * Helper: sign out of both Supabase and Firebase simultaneously.
 * Use this instead of calling supabase.auth.signOut() directly.
 */
export async function signOutAll() {
  const supabase = createClient();
  await Promise.allSettled([
    supabase.auth.signOut(),
    signOut(firebaseAuth),
  ]);
}
