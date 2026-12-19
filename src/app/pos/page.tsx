// app/pos/page.tsx
//
// The front door. It only decides where this device should be and sends it there:
//   platform site            -> find the business
//   business site, unpaired  -> pair
//   paired, signed out       -> sign in
//   signed in                -> sell
"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Loading } from "@/components/loading";
import { usePosAuth } from "@/components/pos/pos-auth-provider";
import { gqlFetch } from "@/lib/graphql-client";
import { POS_DEVICE_STATUS_QUERY, type PosDeviceStatus } from "@/lib/pos/documents";
import { isUnpaired } from "@/lib/pos/errors";
import { isTenantHost } from "@/lib/pos/urls";

export default function PosEntry() {
  const router = useRouter();
  const { session, loading } = usePosAuth();

  useEffect(() => {
    if (loading) return;
    if (!isTenantHost()) return router.replace("/pos/find");
    if (session) return router.replace(session.mustChangePin ? "/pos/change-pin" : "/pos/sell");
    gqlFetch<{ posDeviceStatus: PosDeviceStatus }>(POS_DEVICE_STATUS_QUERY)
      .then((d) => router.replace(d.posDeviceStatus.paired ? "/pos/login" : "/pos/pair"))
      .catch((e) => router.replace(isUnpaired(e) ? "/pos/pair" : "/pos/login"));
  }, [loading, session, router]);

  return <Loading />;
}
