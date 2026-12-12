/**
 * payOS client (auto-reconciled bank transfers). Enabled only when
 * PAYOS_CLIENT_ID, PAYOS_API_KEY and PAYOS_CHECKSUM_KEY are set; the SDK reads
 * them from the environment.
 */

import { PayOS } from "@payos/node";

let client: PayOS | null = null;

export function payosConfigured(): boolean {
  return !!(process.env.PAYOS_CLIENT_ID && process.env.PAYOS_API_KEY && process.env.PAYOS_CHECKSUM_KEY);
}

export function getPayOS(): PayOS {
  if (!client) client = new PayOS();
  return client;
}
