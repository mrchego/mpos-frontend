"use client";

import { useState } from "react";
import { toast } from "react-toastify";

import { useAuth } from "@/components/auth-provider";
import { useConfirm } from "@/components/confirm-provider";
import { RequireAuth } from "@/components/require-auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { gqlFetch, toGraphQLError } from "@/lib/graphql-client";
import { toDocument } from "@/lib/apollo/documents";
import { useCompanyTime } from "@/lib/use-company-time";
import { useQuery } from "@apollo/client/react";

import { MESSAGES_QUERY, SAVE_TEMPLATE, SEND_SMS, TEMPLATES_QUERY } from "./query";
import type { Message, Payload, Template } from "./type";

const MESSAGES_DOC = toDocument(MESSAGES_QUERY);
const TEMPLATES_DOC = toDocument(TEMPLATES_QUERY);
const PAGE = 20;
const BOX = "w-full min-w-0 rounded-md border bg-background p-2 text-sm";

export default function CommunicationPage() {
  return (
    <RequireAuth>
      <Communication />
    </RequireAuth>
  );
}

function Communication() {
  const { hasPermission } = useAuth();
  const canView = hasPermission("communication.view_messages");
  const canSend = hasPermission("communication.send_sms");
  const canManage = hasPermission("communication.manage_template");
  if (!canView && !canSend) return <p className="p-4">You don’t have permission to view messages.</p>;

  return (
    <div className="space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Messages</h1>
      <Tabs defaultValue={canSend ? "send" : "history"}>
        <TabsList>
          {canSend && <TabsTrigger value="send">Send</TabsTrigger>}
          {canView && <TabsTrigger value="history">History</TabsTrigger>}
          {canView && <TabsTrigger value="templates">Templates</TabsTrigger>}
        </TabsList>
        {canSend && <TabsContent value="send"><Send canView={canView} /></TabsContent>}
        {canView && <TabsContent value="history"><History /></TabsContent>}
        {canView && <TabsContent value="templates"><Templates canManage={canManage} /></TabsContent>}
      </Tabs>
    </div>
  );
}

/** Runs a mutation and shows the server's message. */
async function run(query: string, field: string, input: object, done: (p: Payload) => string) {
  try {
    const data = await gqlFetch<Record<string, Payload>>(query, { input });
    if (data[field].success) {
      toast.success(done(data[field]));
      return true;
    }
    toast.error(data[field].errors?.[0]?.message ?? "Failed");
  } catch (e) {
    toast.error(toGraphQLError(e).message);
  }
  return false;
}

function Send({ canView }: { canView: boolean }) {
  const { data } = useQuery<{ messageTemplates: Template[] }>(TEMPLATES_DOC, { skip: !canView });
  const [audience, setAudience] = useState("number");
  const [phone, setPhone] = useState("");
  const [body, setBody] = useState("");
  // Stays the same until a send succeeds, so a double tap or retry cannot send twice.
  const [batchId, setBatchId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const confirm = useConfirm();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (audience !== "number" && !(await confirm({
      description: "Send this SMS to many customers? Each one costs money.", confirmLabel: "Send",
    }))) return;
    setBusy(true);
    const ok = await run(SEND_SMS, "sendSms", { audience, phone, body, batchId },
      (p) => `Queued ${p.recipients} message${p.recipients === 1 ? "" : "s"}`);
    setBusy(false);
    if (ok) {
      setBody("");
      setPhone("");
      setBatchId(crypto.randomUUID());
    }
  };

  const edit = (set: (v: string) => void) => (v: string) => {
    set(v);
    setBatchId(crypto.randomUUID()); // a changed message is a new send
  };

  return (
    <form onSubmit={submit} className="max-w-xl space-y-3">
      <div className="space-y-1">
        <Label htmlFor="audience">Send to</Label>
        <select id="audience" className={BOX} value={audience} onChange={(e) => edit(setAudience)(e.target.value)}>
          <option value="number">One phone number</option>
          <option value="owing">Customers who owe money</option>
          <option value="all">All active customers</option>
        </select>
      </div>
      {audience === "number" && (
        <div className="space-y-1">
          <Label htmlFor="phone">Phone number</Label>
          <Input id="phone" type="tel" required value={phone} onChange={(e) => edit(setPhone)(e.target.value)} />
        </div>
      )}
      {!!data?.messageTemplates.length && (
        <div className="space-y-1">
          <Label htmlFor="template">Template</Label>
          <select id="template" className={BOX} value=""
            onChange={(e) => edit(setBody)(data.messageTemplates.find((t) => t.id === e.target.value)?.body ?? "")}>
            <option value="">Choose a template</option>
            {data.messageTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      )}
      <div className="space-y-1">
        <Label htmlFor="body">Message</Label>
        <textarea id="body" className={BOX} rows={5} maxLength={480} required value={body}
          onChange={(e) => edit(setBody)(e.target.value)} />
        <p className="text-xs text-muted-foreground">
          {body.length}/480. {"{name}"} and {"{business}"} are filled in for you. Long messages cost more than one SMS.
        </p>
      </div>
      <Button type="submit" className="w-full sm:w-auto" disabled={busy}>{busy ? "Sending…" : "Send SMS"}</Button>
    </form>
  );
}

function History() {
  const [offset, setOffset] = useState(0);
  const { formatDateTime } = useCompanyTime();
  const { data, error, loading, refetch } = useQuery<{ messages: { items: Message[]; totalCount: number } }>(
    MESSAGES_DOC, { variables: { offset }, fetchPolicy: "network-only" });
  if (error) return <p role="alert" className="text-destructive">{toGraphQLError(error).message}</p>;
  if (!data) return <p className="text-muted-foreground">Loading…</p>;
  const { items, totalCount } = data.messages;

  return (
    <div className="space-y-3">
      <Button variant="outline" size="sm" disabled={loading} onClick={() => refetch()}>Refresh</Button>
      {!items.length && <p className="text-muted-foreground">No messages yet. Send one from the Send tab.</p>}
      <ul className="divide-y rounded-lg border empty:hidden">
        {items.map((m) => (
          <li key={m.id} className="space-y-1 p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{m.recipient || m.phone}</span>
              <Badge variant={m.status === "failed" ? "destructive" : "secondary"}>{m.status}</Badge>
            </div>
            <p className="break-words">{m.body}</p>
            <p className="text-xs text-muted-foreground">{m.phone}, {formatDateTime(m.createdAt)}</p>
            {m.error && <p className="text-xs text-destructive">{m.error}</p>}
          </li>
        ))}
      </ul>
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={!offset} onClick={() => setOffset(offset - PAGE)}>Newer</Button>
        <Button variant="outline" disabled={offset + PAGE >= totalCount} onClick={() => setOffset(offset + PAGE)}>Older</Button>
      </div>
    </div>
  );
}

function Templates({ canManage }: { canManage: boolean }) {
  const { data, error, refetch } = useQuery<{ messageTemplates: Template[] }>(TEMPLATES_DOC);
  const empty = { id: "", name: "", body: "" };
  const [form, setForm] = useState<Template>(empty);

  const save = async (template: Template, isActive: boolean) => {
    const ok = await run(SAVE_TEMPLATE, "saveMessageTemplate",
      { templateId: template.id || null, name: template.name, body: template.body, isActive },
      () => (isActive ? "Saved" : "Removed"));
    if (ok) {
      setForm(empty);
      await refetch();
    }
  };

  if (error) return <p role="alert" className="text-destructive">{toGraphQLError(error).message}</p>;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {canManage && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void save(form, true); }}>
          <Input aria-label="Template name" placeholder="Template name" required minLength={2} maxLength={80}
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <textarea aria-label="Template message" placeholder="Hello {name}, …" className={BOX} rows={4} required
            maxLength={480} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          <div className="flex gap-2">
            <Button type="submit">{form.id ? "Save changes" : "Add template"}</Button>
            {form.id && <Button type="button" variant="ghost" onClick={() => setForm(empty)}>Cancel</Button>}
          </div>
        </form>
      )}
      <ul className="space-y-2">
        {data?.messageTemplates.map((t) => (
          <li key={t.id} className="space-y-2 rounded-lg border p-3 text-sm">
            <h2 className="font-medium">{t.name}</h2>
            <p className="break-words">{t.body}</p>
            {canManage && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setForm(t)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => void save(t, false)}>Remove</Button>
              </div>
            )}
          </li>
        ))}
        {data && !data.messageTemplates.length && <li className="text-muted-foreground">No templates yet.</li>}
      </ul>
    </div>
  );
}
