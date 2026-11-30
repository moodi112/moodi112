import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useLanguage } from "@/contexts/LanguageContext";
import { trpc } from "@/lib/trpc";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";

const COPY = {
  en: {
    title: "Sign in",
    subtitle: "Enter your email and we'll send you a 6-digit code. No password needed.",
    email: "Email address",
    sendCode: "Send code",
    sending: "Sending…",
    codeSent: (email: string) => `We sent a code to ${email}. It expires in 10 minutes.`,
    verify: "Sign in",
    verifying: "Checking…",
    changeEmail: "Use a different email",
    resend: "Send a new code",
  },
  ar: {
    title: "تسجيل الدخول",
    subtitle: "أدخل بريدك الإلكتروني وسنرسل لك رمزًا من 6 أرقام. بدون كلمة مرور.",
    email: "البريد الإلكتروني",
    sendCode: "إرسال الرمز",
    sending: "جارٍ الإرسال…",
    codeSent: (email: string) => `أرسلنا رمزًا إلى ${email}. صالح لمدة 10 دقائق.`,
    verify: "دخول",
    verifying: "جارٍ التحقق…",
    changeEmail: "استخدام بريد آخر",
    resend: "إرسال رمز جديد",
  },
};

/** Only allow same-site relative redirects after sign-in. */
function safeNext(search: string): string {
  const next = new URLSearchParams(search).get("next") ?? "/";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

export default function Login() {
  const { language } = useLanguage();
  const t = COPY[language];
  const search = useSearch();
  const utils = trpc.useUtils();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");

  const requestCode = trpc.auth.requestCode.useMutation({
    onSuccess: () => {
      setCode("");
      setStep("code");
    },
  });

  const verifyCode = trpc.auth.verifyCode.useMutation({
    onSuccess: async user => {
      utils.auth.me.setData(undefined, user);
      window.location.assign(safeNext(search));
    },
    onError: () => setCode(""),
  });

  const error = (step === "email" ? requestCode.error : verifyCode.error ?? requestCode.error)?.message;

  const submitCode = (value: string) => {
    if (value.length === 6 && !verifyCode.isPending) verifyCode.mutate({ email, code: value });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Helmet>
        <title>{t.title} — Oman Events</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <Navigation />

      <main className="flex-1 flex items-center justify-center px-4 pt-28 pb-16">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl font-bold mb-2">{t.title}</h1>
          <p className="text-muted-foreground mb-8">
            {step === "email" ? t.subtitle : t.codeSent(email)}
          </p>

          {step === "email" ? (
            <form
              className="space-y-4"
              onSubmit={e => {
                e.preventDefault();
                requestCode.mutate({ email, lang: language });
              }}
            >
              <label className="block">
                <span className="block text-sm font-medium mb-1.5">{t.email}</span>
                <Input
                  type="email"
                  required
                  autoComplete="email"
                  autoFocus
                  dir="ltr"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </label>
              <Button type="submit" className="w-full" disabled={requestCode.isPending}>
                {requestCode.isPending ? t.sending : t.sendCode}
              </Button>
            </form>
          ) : (
            <form
              className="space-y-4"
              onSubmit={e => {
                e.preventDefault();
                submitCode(code);
              }}
            >
              <div dir="ltr" className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={code}
                  onChange={value => {
                    setCode(value);
                    submitCode(value);
                  }}
                  autoFocus
                  inputMode="numeric"
                  autoComplete="one-time-code"
                >
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map(i => (
                      <InputOTPSlot key={i} index={i} className="h-12 w-11 text-lg" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <Button type="submit" className="w-full" disabled={code.length !== 6 || verifyCode.isPending}>
                {verifyCode.isPending ? t.verifying : t.verify}
              </Button>
              <div className="flex justify-between text-sm">
                <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => setStep("email")}>
                  {t.changeEmail}
                </button>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                  disabled={requestCode.isPending}
                  onClick={() => requestCode.mutate({ email, lang: language })}
                >
                  {t.resend}
                </button>
              </div>
            </form>
          )}

          {error && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
