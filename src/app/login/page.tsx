"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError } from "@/components/form-field";
import { emailField } from "@/lib/forms/schemas";

// Login only checks "is something there". The password POLICY (8+ chars) belongs to sign-up and
// change-password; enforcing it here would lock out older accounts and reveal the policy.
const loginSchema = z.object({
  email: emailField(),
  password: z.string().min(1, "Password is required."),
});
type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [retryAfter, setRetryAfter] = useState(0);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (retryAfter <= 0) return;
    const timer = setTimeout(() => setRetryAfter((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [retryAfter]);

  // Runs ONLY when the schema passed. `values` is already trimmed/typed.
  const onSubmit = async ({ email, password }: LoginValues) => {
    if (retryAfter > 0) return;
    clearErrors("root.server");
    try {
      const result = await login(email, password);
      if (result.success) {
        router.push("/dashboard");
        return;
      }
      const err = result.errors?.[0];
      if (err?.code === "RATE_LIMITED") {
        setRetryAfter(err.retryAfter);
      } else {
        setError("root.server", { message: err?.message ?? "Login failed." });
      }
    } catch {
      setError("root.server", { message: "Something went wrong. Please try again." });
    }
  };

  return (
    <div className="mx-auto max-w-sm py-16 px-4">
      <h1 className="text-2xl font-semibold mb-6">Log in</h1>
      {/* noValidate: let zod, not the browser, produce the messages */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
        </Field>
        <FormError message={errors.root?.server?.message} />
        <Button type="submit" disabled={isSubmitting || retryAfter > 0} className="w-full">
          {isSubmitting ? "Logging in…" : retryAfter > 0 ? `Try again in ${retryAfter}s` : "Log in"}
        </Button>
        <div className="text-right">
          <Link href="/forgot-password" className="text-sm text-muted-foreground underline">
            Forgot password?
          </Link>
        </div>
      </form>
    </div>
  );
}