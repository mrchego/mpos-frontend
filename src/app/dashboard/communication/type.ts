export type Message = {
  id: string; phone: string; recipient: string; body: string;
  status: "queued" | "sending" | "sent" | "failed"; error: string; createdAt: string;
};
export type Template = { id: string; name: string; body: string };
export type Payload = { success: boolean; recipients?: number; errors: { message: string }[] | null };
