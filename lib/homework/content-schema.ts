/**
 * Schema zod cho nội dung BTVN — chỉ dùng ở API (server).
 *
 * Tách khỏi lib/homework/content.ts vì file đó được client import (qua
 * lib/firebase/helpers.ts → trang Nhiệm vụ): để chung thì zod (~265KB) bị
 * kéo vào bundle trình duyệt.
 */

import { z } from "zod";

const ItemSchema = z.object({
  text: z.string().max(2000),
  link: z.string().max(2000).optional(),
  desc: z.string().max(10000).optional(),
  catalogId: z.string().max(200).optional(),
  deckId: z.string().max(200).optional(),
  modes: z.array(z.string().max(40)).max(20).optional(),
  minutes: z.number().int().min(0).max(600).optional(),
  personal: z.boolean().optional(),
});

export const ContentSchema = z.object({
  vocab: z.array(ItemSchema).max(50).optional(),
  reading: z.array(ItemSchema).max(50).optional(),
  listening: z.array(ItemSchema).max(50).optional(),
  practice: z.array(ItemSchema).max(50).optional(),
  other: z.array(ItemSchema).max(50).optional(),
});
