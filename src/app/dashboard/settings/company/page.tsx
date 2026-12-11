// app/dashboard/settings/company/page.tsx
"use client";

import { useState, useEffect, useId, useMemo, useRef } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { type SelectItem } from "@/components/searchable-select";
import { zoneLabel } from "@/lib/time";

import { useAuth } from "@/components/auth-provider";
import {
  useCompany,
  Company,
  CompanySettings,
} from "@/components/company-provider";
import {
  gqlFetch,
  gqlUpload,
  GraphQLError,
  refreshGraphQLCache,
} from "@/lib/graphql-client";
import {
  UPDATE_COMPANY_MUTATION,
  UPDATE_COMPANY_SETTINGS_MUTATION,
} from "./mutation";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field } from "@/components/form-field";
import { resolveMediaUrl } from "@/lib/media";
import { Loading } from "@/components/loading";
import { toast } from "react-toastify";
import { TIMEZONE_CHOICES_QUERY, CURRENCY_SETUP_QUERY } from "./query";
import { formatMoney, type CurrencyInfo } from "@/lib/money";
import { PhoneInput } from "@/components/phone-input";
import { SearchableSelect } from "@/components/searchable-select";
import { useConfirm } from "@/components/confirm-provider";
import {
  AppearanceEditor,
  type AppearanceValue,
} from "@/components/appearance-editor";
import { applyTheme, isDefaultAppearance } from "@/lib/theme-engine";
import {
  emailField,
  fileField,
  phoneField,
  requiredText,
} from "@/lib/forms/schemas";
import { applyServerErrors } from "@/lib/forms/server-errors";

type CompanySettingsEditable = Omit<CompanySettings, "id">;

export default function CompanySettingsPage() {
  const { user } = useAuth();
  const { company, settings, loading, setCompany, setSettings, refetch } =
    useCompany();

  if (!user?.hasFounderAccess) {
    return (
      <div className="mx-auto max-w-lg py-16 px-4">
        <p className="text-sm text-muted-foreground">
          Only the company founder or a co-founder can manage these settings.
        </p>
      </div>
    );
  }

  if (loading) return <Loading />;
  if (!company || !settings)
    return (
      <div className="p-8 text-sm text-red-600">Could not load company.</div>
    );

  return (
    <div className="mx-auto max-w-2xl py-12 px-4 space-y-12">
      <CompanyProfileForm company={company} onSaved={setCompany} />
      <CompanyPreferencesForm
        settings={settings}
        onSaved={(s) => {
          setSettings(s);
          void refetch(); // refresh the currency's decimals so every screen updates
        }}
      />
    </div>
  );
}

// =====================================================================================
// Company profile
// =====================================================================================

const profileSchema = z.object({
  name: requiredText("Company name"),
  email: emailField("Company email"),
  phone: phoneField(),
  country: requiredText("Country", 100),
  city: requiredText("City", 100),
  address: requiredText("Address"),
  logoLight: fileField, // File | null, only set when the user picks a NEW file
  logoDark: fileField,
});
type ProfileValues = z.infer<typeof profileSchema>;

function CompanyProfileForm({
  company,
  onSaved,
}: {
  company: Company;
  onSaved: (c: Company) => void;
}) {
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: company.name,
      email: company.email,
      phone: company.phone,
      country: company.country,
      city: company.city,
      address: company.address,
      logoLight: null,
      logoDark: null,
    },
  });
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  // Previews are display-only state, so they stay outside the form.
  const [logoLightPreview, setLogoLightPreview] = useState<string | null>(null);
  const [logoDarkPreview, setLogoDarkPreview] = useState<string | null>(null);

  // Refs so we can clear the native file inputs after a successful save.
  const logoLightInput = useRef<HTMLInputElement>(null);
  const logoDarkInput = useRef<HTMLInputElement>(null);

  // Local preview of a picked-but-not-yet-saved file, using an object URL.
  const handleFileChange =
    (
      field: "logoLight" | "logoDark",
      setPreview: React.Dispatch<React.SetStateAction<string | null>>,
    ) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] ?? null;
      setValue(field, file, { shouldValidate: true, shouldDirty: true });
      setPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return file ? URL.createObjectURL(file) : null;
      });
    };

  // Clean up object URLs on unmount.
  useEffect(() => {
    return () => {
      if (logoLightPreview) URL.revokeObjectURL(logoLightPreview);
      if (logoDarkPreview) URL.revokeObjectURL(logoDarkPreview);
    };
  }, [logoLightPreview, logoDarkPreview]);

  const onSubmit = async ({ logoLight, logoDark, ...text }: ProfileValues) => {
    const variables: any = { input: { ...text } };
    const files: Record<string, File> = {};
    if (logoLight) {
      variables.input.logoLight = null;
      files["variables.input.logoLight"] = logoLight;
    }
    if (logoDark) {
      variables.input.logoDark = null;
      files["variables.input.logoDark"] = logoDark;
    }

    type Result = {
      updateCompany: {
        success: boolean;
        company: Company;
        errors: { message: string; field?: string }[];
      };
    };

    try {
      const data = Object.keys(files).length
        ? await gqlUpload<Result>(UPDATE_COMPANY_MUTATION, variables, files)
        : await gqlFetch<Result>(UPDATE_COMPANY_MUTATION, variables);

      if (data.updateCompany.success) {
        toast.success("Company profile updated.");
        onSaved(data.updateCompany.company);
        setValue("logoLight", null);
        setValue("logoDark", null);
        if (logoLightInput.current) logoLightInput.current.value = "";
        if (logoDarkInput.current) logoDarkInput.current.value = "";
        if (logoLightPreview) {
          URL.revokeObjectURL(logoLightPreview);
          setLogoLightPreview(null);
        }
        if (logoDarkPreview) {
          URL.revokeObjectURL(logoDarkPreview);
          setLogoDarkPreview(null);
        }
      } else {
        const general = applyServerErrors(
          form,
          data.updateCompany.errors,
          "Could not update company.",
        );
        if (general) toast.error(general);
      }
    } catch (err) {
      toast.error(
        err instanceof GraphQLError ? err.message : "Something went wrong.",
      );
    }
  };

  return (
    <section>
      <h2 className="text-lg font-semibold mb-4">Company profile</h2>
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4"
      >
        <Field label="Company name" htmlFor="c-name" error={errors.name?.message}>
          <Input id="c-name" {...register("name")} />
        </Field>
        <Field
          label="Company email"
          htmlFor="c-email"
          error={errors.email?.message}
        >
          <Input id="c-email" type="email" {...register("email")} />
        </Field>
        <Field label="Phone">
          <Controller
            control={control}
            name="phone"
            render={({ field, fieldState }) => (
              <PhoneInput
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                inspect
              />
            )}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Country"
            htmlFor="c-country"
            error={errors.country?.message}
          >
            <Input id="c-country" {...register("country")} />
          </Field>
          <Field label="City" htmlFor="c-city" error={errors.city?.message}>
            <Input id="c-city" {...register("city")} />
          </Field>
        </div>
        <Field
          label="Address"
          htmlFor="c-address"
          error={errors.address?.message}
        >
          <Input id="c-address" {...register("address")} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Logo (light)"
            htmlFor="c-logo-light"
            error={errors.logoLight?.message}
          >
            {/* File inputs can't be "controlled", so we read the file in onChange and setValue it. */}
            <Input
              id="c-logo-light"
              ref={logoLightInput}
              type="file"
              accept="image/*"
              onChange={handleFileChange("logoLight", setLogoLightPreview)}
            />
            {/* preview of a newly picked file takes priority over the saved logo */}
            {(logoLightPreview || company.logoLight) && (
              <img
                src={
                  logoLightPreview ?? resolveMediaUrl(company.logoLight!.url)
                }
                alt="Light logo preview"
                className="h-10 mt-2 rounded border object-contain"
              />
            )}
          </Field>
          <Field
            label="Logo (dark)"
            htmlFor="c-logo-dark"
            error={errors.logoDark?.message}
          >
            <Input
              id="c-logo-dark"
              ref={logoDarkInput}
              type="file"
              accept="image/*"
              onChange={handleFileChange("logoDark", setLogoDarkPreview)}
            />
            {(logoDarkPreview || company.logoDark) && (
              <img
                src={logoDarkPreview ?? resolveMediaUrl(company.logoDark!.url)}
                alt="Dark logo preview"
                className="h-10 mt-2 rounded border object-contain bg-neutral-800"
              />
            )}
          </Field>
        </div>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save profile"}
        </Button>
      </form>
    </section>
  );
}

function TimezoneSelect({
  value,
  zones,
  onChange,
}: {
  value: string;
  zones: string[];
  onChange: (v: string) => void;
}) {
  const id = useId();
  const items = useMemo<SelectItem[]>(
    () =>
      zones
        .map((z) => {
          // "Africa/Nairobi" -> group "Africa"; "UTC" has no slash -> group "Other"
          const region = z.includes("/") ? z.split("/")[0] : "Other";
          const offset = zoneLabel(z); // "GMT+3": searchable too, so "gmt+3" finds Nairobi
          const name = z.includes("/")
            ? z.slice(region.length + 1).replace(/_/g, " ")
            : z;
          return {
            value: z,
            label: name,
            hint: offset,
            group: region,
            keywords: `${z} ${region}`,
            triggerLabel: `${z.replace(/_/g, " ")} (${offset})`,
          };
        })
        // Headings need each region's rows to be adjacent (stable sort keeps city order).
        .sort((a, b) => a.group.localeCompare(b.group)),
    [zones],
  );
  return (
    <div>
      <Label htmlFor={id}>Timezone</Label>
      <SearchableSelect
        id={id}
        value={value}
        onChange={onChange}
        items={items}
        searchPlaceholder="Search city, region or GMT+3…"
      />
    </div>
  );
}

function CurrencySelect({
  value,
  currencies,
  language,
  onChange,
}: {
  value: string;
  currencies: CurrencyInfo[];
  language: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const items = useMemo<SelectItem[]>(
    () =>
      (currencies.length
        ? currencies
        : [{ code: value, name: "", decimals: 2 }]
      ).map((c) => ({
        value: c.code,
        label: c.name || c.code,
        hint: c.name ? c.code : undefined, // "Kenyan Shilling ........ KES"
        triggerLabel: c.name ? `${c.code} — ${c.name}` : c.code,
      })),
    [currencies, value],
  );
  const chosen = currencies.find((c) => c.code === value);
  return (
    <div>
      <Label htmlFor={id}>Currency</Label>
      <SearchableSelect
        id={id}
        value={value}
        onChange={onChange}
        items={items}
        searchPlaceholder="Search currency or code…"
      />
      {chosen && (
        <p className="mt-1 text-xs text-muted-foreground">
          Example:{" "}
          <span className="tabular-nums text-foreground">
            {formatMoney(1234567.891, {
              currency: chosen.code,
              decimals: chosen.decimals,
              locale: language,
            })}
          </span>
        </p>
      )}
    </div>
  );
}

function ExchangeRateField({
  from,
  to,
  rate,
  language,
  onChange,
}: {
  from?: CurrencyInfo;
  to?: CurrencyInfo;
  rate: string;
  language: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const n = Number(rate);
  return (
    <div className="space-y-2 rounded-md border p-3">
      <Label htmlFor={id}>Exchange rate</Label>
      <div className="flex items-center gap-2 text-sm">
        <span className="whitespace-nowrap">1 {from?.code} =</span>
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={rate}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. 0.0077"
        />
        <span>{to?.code}</span>
      </div>
      {n > 0 && from && to && (
        <p className="text-xs tabular-nums text-foreground">
          {formatMoney(1000, {
            currency: from.code,
            decimals: from.decimals,
            locale: language,
          })}
          {" → "}
          {formatMoney(1000 * n, {
            currency: to.code,
            decimals: to.decimals,
            locale: language,
          })}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Every amount already recorded is converted with this rate when you save.
      </p>
    </div>
  );
}

const LANGUAGES = [{ value: "en", label: "English" }];
const DATE_FORMATS = ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"];
const THEMES = ["system", "light", "dark"];
const THEME_LABELS: Record<string, string> = {
  system: "System (follow device)",
  light: "Light",
  dark: "Dark",
};

// =====================================================================================
// Preferences
// =====================================================================================

// A factory, because "is an exchange rate required?" depends on data that loads AFTER mount
// (the saved currency and whether money data exists).
//
// Deliberately NOT validated here: timezone/language/date format/theme/brandColor/appearance.
// They have no typed input (pickers only), so the server is the authority for those.
const makePreferencesSchema = (ctx: {
  savedCurrency: string;
  hasMoneyData: boolean;
}) =>
  z
    .object({
      timezone: z.string(),
      currency: z.string(),
      language: z.string(),
      dateFormat: z.string(),
      theme: z.string(),
      brandColor: z.string(),
      appearance: z.custom<CompanySettingsEditable["appearance"]>(),
      exchangeRate: z.string(),
    })
    .superRefine((v, c) => {
      const needsRate = v.currency !== ctx.savedCurrency && ctx.hasMoneyData;
      if (needsRate && !(Number(v.exchangeRate) > 0)) {
        c.addIssue({
          code: "custom",
          path: ["exchangeRate"],
          message: "Enter the exchange rate to convert your existing amounts.",
        });
      }
    });
type PreferencesValues = z.infer<ReturnType<typeof makePreferencesSchema>>;

function CompanyPreferencesForm({
  settings,
  onSaved,
}: {
  settings: CompanySettings;
  onSaved: (s: CompanySettings) => void;
}) {
  const { id: _settingsId, ...editable } = settings;
  const { theme, setTheme } = useTheme();
  const confirm = useConfirm();

  const [zones, setZones] = useState<string[]>([settings.timezone]);
  const [currencies, setCurrencies] = useState<CurrencyInfo[]>([]);
  const [hasMoneyData, setHasMoneyData] = useState(false);

  // Rebuilt when hasMoneyData arrives; react-hook-form reads the latest resolver each render.
  const resolver = useMemo(
    () =>
      zodResolver(
        makePreferencesSchema({
          savedCurrency: settings.currency,
          hasMoneyData,
        }),
      ),
    [settings.currency, hasMoneyData],
  );

  const form = useForm<PreferencesValues>({
    resolver,
    defaultValues: { ...editable, exchangeRate: "" },
  });
  const {
    control,
    handleSubmit,
    setValue,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = form;

  const values = useWatch({ control }) as PreferencesValues;
  const currencyChanged = values.currency !== settings.currency;
  const needsRate = currencyChanged && hasMoneyData;

  useEffect(() => {
    gqlFetch<{ timezoneChoices: string[] }>(TIMEZONE_CHOICES_QUERY)
      .then((d) => setZones(d.timezoneChoices))
      .catch((err) => {
        console.error("Could not load timezones:", err);
        toast.error(
          err instanceof GraphQLError
            ? err.message
            : "Could not load timezones.",
        );
      });
  }, []);

  useEffect(() => {
    gqlFetch<{
      currencyChoices: CurrencyInfo[];
      currencyHasMoneyData: boolean;
    }>(CURRENCY_SETUP_QUERY)
      .then((d) => {
        setCurrencies(d.currencyChoices);
        setHasMoneyData(d.currencyHasMoneyData);
      })
      .catch((err) => {
        console.error("Could not load currencies:", err);
        toast.error(
          err instanceof GraphQLError
            ? err.message
            : "Could not load currencies.",
        );
      });
  }, []);

  const handleThemeChange = (v: string) => {
    setValue("theme", v, { shouldDirty: true });
    setTheme(v); // applies immediately
  };

  const savedTheme = useRef({
    brandColor: settings.brandColor,
    appearance: settings.appearance,
  });
  useEffect(() => {
    savedTheme.current = {
      brandColor: settings.brandColor,
      appearance: settings.appearance,
    };
  }, [settings.brandColor, settings.appearance]);
  // On leaving the page, drop any unsaved live preview and restore the saved look.
  useEffect(
    () => () =>
      applyTheme(savedTheme.current.brandColor, savedTheme.current.appearance),
    [],
  );

  const handleAppearanceChange = ({
    brandColor,
    appearance,
  }: AppearanceValue) => {
    setValue("brandColor", brandColor, { shouldDirty: true });
    setValue("appearance", isDefaultAppearance(appearance) ? {} : appearance, {
      shouldDirty: true,
    });
    applyTheme(brandColor, appearance, { persist: false }); // live preview of the whole app
  };

  const onSubmit = async (validated: PreferencesValues) => {
    // The "rate is required" rule already passed (it's in the schema). What's left is the
    // human confirmation before converting every stored amount.
    if (needsRate) {
      const ok = await confirm({
        title: `Convert all amounts to ${validated.currency}?`,
        description: `Every recorded amount will be multiplied by ${validated.exchangeRate} and rounded to ${validated.currency}'s decimals, immediately. Converting back later will not restore the exact original numbers.`,
        confirmLabel: "Convert",
        destructive: true,
      });
      if (!ok) return;
    }

    // Zod strips keys that aren't in the schema. getValues() still holds every setting field
    // (from defaultValues), so merge it underneath: nothing the old code sent gets dropped.
    const { exchangeRate, ...rest } = { ...getValues(), ...validated };

    try {
      const data = await gqlFetch<{
        updateCompanySettings: {
          success: boolean;
          settings: CompanySettings;
          errors: { message: string; field?: string }[];
        };
      }>(UPDATE_COMPANY_SETTINGS_MUTATION, {
        input: {
          ...rest,
          theme: theme ?? rest.theme,
          exchangeRate: needsRate ? exchangeRate.trim() : null,
        },
      });

      if (data.updateCompanySettings.success) {
        toast.success("Preferences updated.");
        onSaved(data.updateCompanySettings.settings);

        const { id: _id, ...fresh } = data.updateCompanySettings.settings;
        reset({ ...fresh, exchangeRate: "" }); // new baseline + clears the rate

        if (needsRate) {
          // Wipe cached results and reload everything on screen so converted amounts refresh.
          await refreshGraphQLCache();
        }
      } else {
        const general = applyServerErrors(
          form,
          data.updateCompanySettings.errors,
          "Could not update settings.",
        );
        if (general) toast.error(general);
      }
    } catch (err) {
      toast.error(
        err instanceof GraphQLError ? err.message : "Something went wrong.",
      );
    }
  };

  return (
    <section>
      <h2 className="text-lg font-semibold mb-4">Preferences</h2>
      <form
        // The second argument means a validation failure on a field with no visible input
        // can never make Save look like it did nothing.
        onSubmit={handleSubmit(onSubmit, () =>
          toast.error("Please fix the highlighted fields."),
        )}
        noValidate
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-4">
          <Controller
            control={control}
            name="timezone"
            render={({ field }) => (
              <TimezoneSelect
                value={field.value}
                zones={zones}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="currency"
            render={({ field }) => (
              <CurrencySelect
                value={field.value}
                currencies={currencies}
                language={values.language}
                onChange={field.onChange}
              />
            )}
          />
        </div>

        {needsRate && (
          <div>
            <Controller
              control={control}
              name="exchangeRate"
              render={({ field }) => (
                <ExchangeRateField
                  from={currencies.find((c) => c.code === settings.currency)}
                  to={currencies.find((c) => c.code === values.currency)}
                  rate={field.value}
                  language={values.language}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.exchangeRate && (
              <p role="alert" className="mt-1 text-sm text-destructive">
                {errors.exchangeRate.message}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Controller
            control={control}
            name="language"
            render={({ field }) => (
              <Select
                label="Language"
                value={field.value}
                options={LANGUAGES.map((l) => l.value)}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="dateFormat"
            render={({ field }) => (
              <Select
                label="Date format"
                value={field.value}
                options={DATE_FORMATS}
                onChange={field.onChange}
              />
            )}
          />
        </div>
        <Select
          label="Theme"
          value={theme ?? values.theme}
          options={THEMES}
          labels={THEME_LABELS}
          onChange={handleThemeChange}
        />
        <AppearanceEditor
          brandColor={values.brandColor}
          appearance={values.appearance}
          onChange={handleAppearanceChange}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save preferences"}
        </Button>
      </form>
    </section>
  );
}

function Select({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  labels?: Record<string, string>;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const items = useMemo<SelectItem[]>(
    () => options.map((o) => ({ value: o, label: labels?.[o] ?? o })),
    [options, labels],
  );
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <SearchableSelect
        id={id}
        value={value}
        onChange={onChange}
        items={items}
      />
    </div>
  );
}
// React.Dispatch
// React.Dispatch<...>

// React.Dispatch is a TypeScript type provided by React.

// It describes a function that receives an argument of a specified type.

// For example, imagine a simple function:
// const printMessage = (message: string) => {
//   console.log(message);
// };

// This function accepts a string.

// Similarly, a React state setter accepts an argument describing the next state or how to calculate it.

// For your code, React.Dispatch describes the setter function's overall shape.
// Part 3: React.SetStateAction
// React.SetStateAction<File | null>

// This is another React type.

// It describes the two kinds of values you can pass to a React state setter:
// 1. A new state value directly.
// 2. A callback function that receives the previous state and returns the next state.
// Conceptually, the type is equivalent to:
// type SetStateAction<S> = S | ((prevState: S) => S);

// Here, S represents the state type.

// Let's use your File | null example.

// Option A — Pass a new file directly
// setFile(selectedFile);

// Option B — Pass a function that calculates the next state
// setFile((previousFile) => selectedFile);

// Both are valid ways to update React state, although the callback is most useful when the new value depends on the previous value.

