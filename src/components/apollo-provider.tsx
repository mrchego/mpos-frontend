// components/apollo-provider.tsx
"use client";

import type { ReactNode } from "react";
import { ApolloProvider } from "@apollo/client/react";
import { getApolloClient } from "@/lib/apollo/client";

/** Mount once in app/layout.tsx, OUTSIDE <AuthProvider> so auth can use the client too. */
export function AppApolloProvider({ children }: { children: ReactNode }) {
  return <ApolloProvider client={getApolloClient()}>{children}</ApolloProvider>;
}