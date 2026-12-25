import { toast } from "react-toastify";
import { gqlFetch } from "@/lib/graphql-client";

type Result = { success: boolean; errors?: { message: string }[] | null };

/** Returns "" on success, otherwise the message to show in the form. */
export async function runMutation(query: string, variables: Record<string, unknown>, done: string) {
  try {
    const { r } = await gqlFetch<{ r: Result }>(query, variables);
    if (!r.success) return r.errors?.[0]?.message ?? "That did not save.";
    toast.success(done);
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
