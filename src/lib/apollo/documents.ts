// lib/apollo/documents.ts
//
// Your query files export plain strings (USERS_QUERY = `query Users {...}`). Apollo wants parsed
// documents. toDocument() parses each string once and reuses the result, so the 105 existing
// call sites keep working untouched and useQuery() gets a stable reference (a new document on
// every render would make hooks re-run).

import { parse, type DocumentNode, type OperationTypeNode } from "graphql";

const cache = new Map<string, DocumentNode>();

export function toDocument(query: string): DocumentNode {
  let doc = cache.get(query);
  if (!doc) {
    doc = parse(query);
    cache.set(query, doc);
  }
  return doc;
}

export function operationKind(doc: DocumentNode): OperationTypeNode | undefined {
  for (const def of doc.definitions) {
    if (def.kind === "OperationDefinition") return def.operation;
  }
  return undefined;
}