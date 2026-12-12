"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * Link chỉ prefetch khi người dùng tỏ ý muốn bấm (rê chuột / chạm / focus),
 * không prefetch khi vừa lọt vào màn hình như <Link> mặc định.
 *
 * Dùng cho menu và danh sách dài: mỗi link lọt màn hình là 2 request dựng trang
 * động trên server (~1s mỗi cái), tranh băng thông với dữ liệu của chính trang
 * đang mở. Thanh tab dưới vẫn dùng <Link> thường để chuyển tab tức thì.
 */
export function IntentLink({ onMouseEnter, onTouchStart, onFocus, ...props }: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [active, setActive] = useState(false);
  return (
    <Link
      {...props}
      prefetch={active ? null : false}
      onMouseEnter={(e) => { setActive(true); onMouseEnter?.(e); }}
      onTouchStart={(e) => { setActive(true); onTouchStart?.(e); }}
      onFocus={(e) => { setActive(true); onFocus?.(e); }}
    />
  );
}
