// app/pos/find/page.tsx
//
// Platform site only. The owner's (or a co-founder's) email finds the business, then we hand the
// device over to that business's own address. The email is never kept, only the public name.
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Store } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useRetryCountdown } from "@/components/pos/use-retry-countdown";
import { Field, FormError } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { emailField } from "@/lib/forms/schemas";
import { gqlFetch } from "@/lib/graphql-client";
import { FIND_COMPANIES_FOR_POS_QUERY, type PosCompanyLookup } from "@/lib/pos/documents";
import { toPosError } from "@/lib/pos/errors";
import { recallCompany, rememberCompany, type RememberedCompany } from "@/lib/pos/remember";
import { isTenantHost } from "@/lib/pos/urls";

const schema = z.object({ identifier: emailField("Owner's email") });
type Values = z.infer<typeof schema>;

export default function FindBusinessPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<PosCompanyLookup[] | null>(null);
  const [last, setLast] = useState<RememberedCompany | null>(null);
  const [wait, setWait] = useRetryCountdown();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { identifier: "" } });

  useEffect(() => {
    if (isTenantHost()) router.replace("/pos"); // already on a business: nothing to find
    else setLast(recallCompany());
  }, [router]);

  const open = (c: RememberedCompany) => {
    rememberCompany(c);
    window.location.assign(c.appUrl);
  };

  const onSubmit = async ({ identifier }: Values) => {
    if (wait > 0) return;
    clearErrors("root.server");
    setMatches(null);
    try {
      const d = await gqlFetch<{ findCompaniesForPos: PosCompanyLookup[] }>(FIND_COMPANIES_FOR_POS_QUERY, { identifier });
      const found = d.findCompaniesForPos;
      if (found.length === 1) return open(found[0]);
      if (found.length === 0) {
        setError("root.server", {
          message: "We couldn't find a business for that email. Use the email of the owner or a co-founder.",
        });
      }
      setMatches(found);
    } catch (e) {
      const pe = toPosError(e);
      if (pe.code === "RATE_LIMITED" && pe.retryAfter) setWait(pe.retryAfter);
      else setError("root.server", { message: pe.message });
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <Store className="mb-4 size-10" aria-hidden />
      <h1 className="text-3xl font-semibold tracking-tight">Open your business</h1>
      <p className="mt-2 text-muted-foreground">Enter the email the owner signed up with. You only do this once on this device.</p>

      {last && (
        <Button variant="outline" size="lg" className="mt-6 h-14 justify-start text-base" onClick={() => open(last)}>
          Continue to {last.name}
        </Button>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
        <Field label="Owner's email" htmlFor="identifier" error={errors.identifier?.message}>
          <Input id="identifier" type="email" inputMode="email" autoComplete="off" className="h-12 text-base" {...register("identifier")} />
        </Field>
        <FormError message={errors.root?.server?.message} />
        <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={isSubmitting || wait > 0}>
          {isSubmitting ? "Looking…" : wait > 0 ? `Try again in ${wait}s` : "Find my business"}
        </Button>
      </form>

      {matches && matches.length > 1 && (
        <div className="mt-6 space-y-2">
          <p className="text-sm text-muted-foreground">Which one?</p>
          {matches.map((m) => (
            <Button key={m.slug} variant="outline" size="lg" className="h-14 w-full justify-start text-base" onClick={() => open(m)}>
              {m.name}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
