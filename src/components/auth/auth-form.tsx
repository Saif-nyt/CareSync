"use client";

import { CircleCheck, Eye, EyeOff, Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Spinner } from "@/components/ui/skeleton";
import { AUTH_BASE_URL, signIn, signUp } from "@/lib/auth-client";
import { getAccountIdentity } from "@/lib/endpoints";
import { ROLE_HOME, toRole } from "@/lib/roles";

type Mode = "sign-in" | "sign-up";
/** Maps to the backend `providerType` field. */
type AccountType = "PATIENT" | "DOCTOR" | "CLINIC";

interface AuthFormProps {
  mode: Mode;
  /** Pre-selects the account type, e.g. from `/register?type=doctor`. */
  initialAccountType?: AccountType;
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  imageUrl?: string;
}

/**
 * Optional profile image URL: absolute http(s) URL pointing at an image file,
 * at most 500 characters, with no embedded credentials. Mirrors the API rule.
 */
export function validateImageUrl(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const message = "Enter a valid http(s) image URL, for example https://example.com/photo.jpg.";
  if (trimmed.length > 500) return "Keep the image URL under 500 characters.";
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return message;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return message;
  if (url.username || url.password) return message;
  if (!url.hostname.includes(".") && url.hostname !== "localhost") return message;
  if (url.pathname === "/" || url.pathname === "") {
    return "The link must point to an image file, for example https://example.com/photo.jpg.";
  }
  return undefined;
}

/** Mirrors the API rule: minimum 6 characters with one uppercase and one lowercase letter. */
export function validatePassword(password: string): string | undefined {
  if (password.length < 6) return "Use at least 6 characters.";
  if (!/[A-Z]/.test(password)) return "Include at least one uppercase letter.";
  if (!/[a-z]/.test(password)) return "Include at least one lowercase letter.";
  return undefined;
}

/** Only same-origin paths are accepted as a post-auth destination. */
function safeNextPath(): string | null {
  if (typeof window === "undefined") return null;
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

function validateEmail(email: string): string | undefined {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
    ? undefined
    : "Enter a valid email address, for example name@example.com.";
}

export function AuthForm({ mode, initialAccountType = "PATIENT" }: AuthFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [accountType, setAccountType] = useState<AccountType>(initialAccountType);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Google is offered only when the API reports credentials are configured. */
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);
  const [googleReason, setGoogleReason] = useState<string>("");

  // Surface OAuth errors redirected back from the backend (cancelled, denied,
  // state mismatch or provider failures) and clear the query string so a
  // refresh does not repeat the toast.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("error");
    if (!oauthError) return;

    const description = params.get("error_description");
    const cancelled = oauthError === "access_denied";
    toast({
      tone: "error",
      title: cancelled ? "Google sign-in was cancelled" : "Google sign-in could not be completed",
      description:
        description ||
        (cancelled
          ? "No account was changed. You can try again or sign in with your email and password."
          : "Please try again. If you registered with this email and password, sign in with your password instead."),
    });
    params.delete("error");
    params.delete("error_description");
    const query = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, [toast]);

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      try {
        const response = await fetch(`${AUTH_BASE_URL}/api/account/auth-options`, { cache: "no-store" });
        if (!response.ok) throw new Error("unavailable");

        const payload = (await response.json()) as { data?: { googleEnabled?: boolean } };
        if (!active) return;

        setGoogleEnabled(Boolean(payload.data?.googleEnabled));
        if (!payload.data?.googleEnabled) {
          setGoogleReason("Google sign-in is not configured on this deployment yet.");
        }
      } catch {
        if (!active) return;
        setGoogleEnabled(false);
        setGoogleReason("Google sign-in needs the CareSync API to be running.");
      }
    }

    void loadOptions();
    return () => {
      active = false;
    };
  }, []);

  const isSignUp = mode === "sign-up";

  function validate(): FieldErrors {
    const next: FieldErrors = {
      email: validateEmail(email),
      password: password ? validatePassword(password) : "Enter your password.",
    };

    if (isSignUp) {
      if (name.trim().length < 2) next.name = "Enter your full name.";
      if (password !== confirmPassword) next.confirmPassword = "The two passwords do not match.";
      next.imageUrl = validateImageUrl(imageUrl);
    }

    return Object.fromEntries(Object.entries(next).filter(([, value]) => Boolean(value)));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      toast({
        tone: "warning",
        title: "Please check the form",
        description: "Some fields need your attention before we can continue.",
      });
      return;
    }

    setIsSubmitting(true);

    if (isSignUp) {
      const { error } = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        // Server-side field: the API rejects anything outside PATIENT/DOCTOR/CLINIC.
        providerType: accountType,
        // Optional profile photo; validated again server-side in the auth hook.
        ...(imageUrl.trim() ? { image: imageUrl.trim() } : {}),
      } as Parameters<typeof signUp.email>[0]);

      setIsSubmitting(false);

      if (error) {
        toast({
          tone: "error",
          title: "We could not create your account",
          description: error.message ?? "Please try again in a moment.",
        });
        return;
      }

      toast({
        tone: "success",
        title: "Welcome to CareSync",
        description:
          accountType === "PATIENT"
            ? "Your patient account is ready."
            : "Your operator account is created and awaiting verification.",
      });

      router.push(
        safeNextPath() ??
          (accountType === "PATIENT" ? ROLE_HOME.USER.dashboardHref : "/dashboard/onboarding"),
      );
      router.refresh();
      return;
    }

    const { error } = await signIn.email({
      email: email.trim(),
      password,
      rememberMe,
    });

    setIsSubmitting(false);

    if (error) {
      toast({
        tone: "error",
        title: "Could not sign you in",
        description: error.message ?? "Check your email and password, then try again.",
      });
      return;
    }

    toast({ tone: "success", title: "Signed in", description: "Welcome back to CareSync." });

    let destination = safeNextPath() ?? "/";
    try {
      const identity = await getAccountIdentity();
      const role = toRole(identity.user.role) ?? "USER";
      destination = safeNextPath() ?? ROLE_HOME[role].dashboardHref;
    } catch {
      // Falling back to home is safe when the identity probe fails.
    }

    router.push(destination);
    router.refresh();
  }

  async function onGoogle() {
    if (!googleEnabled) {
      toast({
        tone: "info",
        title: "Google sign-in is unavailable",
        description: googleReason || "Use email and password for now.",
      });
      return;
    }

    if (isSignUp && accountType !== "PATIENT") {
      toast({
        tone: "info",
        title: "Use the form below for a Doctor or Clinic account",
        description:
          "Google sign-up creates a patient account. Register with email to request doctor or clinic access.",
      });
      return;
    }

    const { error } = await signIn.social({
      provider: "google",
      // Better Auth redirects back to these frontend URLs after the backend OAuth callback.
      callbackURL: `${window.location.origin}/dashboard`,
      errorCallbackURL: `${window.location.origin}/login?error=google`,
    });

    if (error) {
      toast({
        tone: "error",
        title: "Could not continue with Google",
        description:
          error.message ||
          "Google sign-in could not be started. If you registered with email and password, sign in with your password instead.",
      });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Button
          variant="outline"
          size="lg"
          onClick={() => void onGoogle()}
          disabled={googleEnabled === null}
          className="w-full"
        >
          {googleEnabled === null ? <Spinner /> : null}
          <span className="inline-flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.7 0 3.99 2.47 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
              />
            </svg>
            Continue with Google
          </span>
        </Button>

        {googleEnabled === false && googleReason ? (
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {googleReason}
          </p>
        ) : null}
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-surface px-3 text-xs uppercase tracking-[0.14em] text-muted-foreground">
            or use your email
          </span>
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {isSignUp ? (
          <Field label="Full name" htmlFor="auth-name" required error={errors.name}>
            <Input
              id="auth-name"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(errors.name)}
              placeholder="e.g. Rehnuma Karim"
            />
          </Field>
        ) : null}

        <Field label="Email" htmlFor="auth-email" required error={errors.email}>
          <Input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            placeholder="you@example.com"
          />
        </Field>

        <Field
          label="Password"
          htmlFor="auth-password"
          required
          error={errors.password}
          hint={isSignUp ? "At least 6 characters, with one uppercase and one lowercase letter." : undefined}
        >
          <div className="relative">
            <Input
              id="auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(errors.password)}
              className="pr-11"
              placeholder={isSignUp ? "Create a password" : "Your password"}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded text-ink-500 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </Field>

        {isSignUp ? (
          <>
            <Field
              label="Confirm password"
              htmlFor="auth-confirm-password"
              required
              error={errors.confirmPassword}
            >
              <Input
                id="auth-confirm-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                aria-invalid={Boolean(errors.confirmPassword)}
                placeholder="Re-enter your password"
              />
            </Field>

            <Field
              label="Account type"
              htmlFor="auth-account-type"
              required
              hint="Doctor and clinic accounts are reviewed and verified before they can receive bookings."
            >
              <Select
                id="auth-account-type"
                name="accountType"
                value={accountType}
                onChange={(event) => setAccountType(event.target.value as AccountType)}
              >
                <option value="PATIENT">Patient — book and manage my own care</option>
                <option value="DOCTOR">Doctor — list my availability and see patients</option>
                <option value="CLINIC">Clinic — manage my facility and its practitioners</option>
              </Select>
            </Field>

            <Field
              label="Profile image URL (optional)"
              htmlFor="auth-image-url"
              error={errors.imageUrl}
              hint="Paste a public https link to your photo. You can also upload one later in Profile Settings."
            >
              <Input
                id="auth-image-url"
                name="imageUrl"
                type="url"
                inputMode="url"
                autoComplete="photo"
                value={imageUrl}
                onChange={(event) => {
                  setImageUrl(event.target.value);
                  if (errors.imageUrl) setErrors((current) => ({ ...current, imageUrl: undefined }));
                }}
                aria-invalid={Boolean(errors.imageUrl)}
                aria-describedby="auth-image-url-hint"
                placeholder="https://example.com/your-photo.jpg"
              />
            </Field>
          </>
        ) : (
          <label className="flex min-h-11 items-center gap-2.5 text-sm sm:min-h-0">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="size-6 rounded border-border-strong sm:size-4 text-primary-600 focus:ring-2 focus:ring-primary-500/40"
            />
            Keep me signed in on this device
          </label>
        )}

        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1 w-full">
          {isSubmitting ? <Spinner /> : <CircleCheck className="size-4" aria-hidden="true" />}
          {isSubmitting ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {isSignUp ? "Already registered? " : "New to CareSync? "}
        <Link
          href={isSignUp ? "/login" : "/register"}
          className="inline-flex min-h-11 items-center font-medium text-primary-700 underline-offset-4 hover:underline sm:min-h-0 dark:text-primary-400"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
