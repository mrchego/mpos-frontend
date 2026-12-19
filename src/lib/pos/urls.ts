// lib/pos/urls.ts
import { getTenantSlug } from "../tenant";

const BASE = process.env.NEXT_PUBLIC_BASE_DOMAIN ?? "localhost";
const PROTO = process.env.NEXT_PUBLIC_PROTOCOL ?? "http";
const APP_PORT = process.env.NEXT_PUBLIC_APP_PORT ?? "3000";

/** The platform site (no company subdomain), where a business is looked up. */
export const platformUrl = (path = "/") => `${PROTO}://${BASE}${APP_PORT ? `:${APP_PORT}` : ""}${path}`;

/** True on acme.yourdomain.com, false on the bare platform domain. */
export const isTenantHost = () => getTenantSlug() !== null;
