// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
"use client";
// Generated screens hold state and handle events, which a server component
// cannot do. Next.js renders on the server unless a module says otherwise.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { setSessionToken } from "@/lib/api";
import { api } from "@/api/client";

const { Button, Card, CardContent, Input, Label, Tabs } = UI;

// Shelfmark: sign in / create account. Signed-out visitors see only this page.
const SPINES = [
  { title: "The Nickel Boys", author: "Colson Whitehead", read: true, h: 132, w: 30 },
  { title: "Piranesi", author: "Susanna Clarke", read: true, h: 116, w: 24 },
  { title: "Trust", author: "Hernan Diaz", read: false, h: 140, w: 26 },
  { title: "The Bee Sting", author: "Paul Murray", read: false, h: 124, w: 34 },
  { title: "Solenoid", author: "Mircea Cartarescu", read: true, h: 148, w: 28 },
  { title: "Orbital", author: "Samantha Harvey", read: false, h: 110, w: 22 },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Screen() {
  const navigate = useNavigate();
  const fg = brand.primaryColor;
  const muted = brand.neutralColor;
  const line = brand.primaryColor + "1f";
  const tint = brand.primaryColor + "0a";

  const [mode, setMode] = React.useState("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [errors, setErrors] = React.useState({});
  const [formError, setFormError] = React.useState(null);
  const [status, setStatus] = React.useState("idle");
  const [noticeOpen, setNoticeOpen] = React.useState(true);

  const emailRef = React.useRef(null);
  const passwordRef = React.useRef(null);
  const timers = React.useRef([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const busy = status === "submitting";
  const done = status === "success";

  function switchMode(next) {
    setMode(next);
    setErrors({});
    setFormError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy || done) return;
    const addr = email.trim();
    const next = {};
    if (!addr) next.email = "Enter the email address for your account.";
    else if (!EMAIL_RE.test(addr))
      next.email = "That address needs an @ and a domain, like rosa@fastmail.com.";
    if (!password)
      next.password =
        mode === "signin" ? "Enter your password." : "Choose a password for your shelves.";
    else if (mode === "register" && password.length < 8)
      next.password = "Use 8 characters or more. This one has " + password.length + ".";

    setFormError(null);
    setErrors(next);
    if (next.email) {
      if (emailRef.current) emailRef.current.focus();
      return;
    }
    if (next.password) {
      if (passwordRef.current) passwordRef.current.focus();
      return;
    }

    setStatus("submitting");

    if (mode === "register") {
      try {
        const { data, error, response } = await api.POST("/auth/register", {
          body: { email: addr, password },
        });
        if (error) {
          setStatus("idle");
          if (response && response.status === 409) {
            setFormError({
              kind: "taken",
              text:
                error.error ||
                "That email already has a Shelfmark account. Sign in with it instead.",
            });
          } else {
            setFormError({
              kind: "validation",
              text: error.error || "Enter a valid email and a password to create your account.",
            });
          }
          return;
        }
        setSessionToken(data.token);
        setStatus("success");
        later(() => navigate("shelves"), 900);
      } catch {
        setStatus("idle");
        setFormError({
          kind: "error",
          text: "Something went wrong creating your account. Try again.",
        });
      }
      return;
    }

    try {
      const { data, error } = await api.POST("/auth/login", {
        body: { email: addr, password },
      });
      if (error) {
        setStatus("idle");
        setFormError({
          kind: "credentials",
          text: error.error || "Invalid email or password",
        });
        return;
      }
      setSessionToken(data.token);
      setStatus("success");
      later(() => navigate("shelves"), 900);
    } catch {
      setStatus("idle");
      setFormError({
        kind: "error",
        text: "Something went wrong signing you in. Try again.",
      });
    }
  }

  const fieldStyle = (invalid) => ({
    borderRadius: "6px",
    border: "1px solid " + (invalid ? fg : line),
    backgroundColor: brand.backgroundColor,
    color: fg,
    fontSize: "16px",
  });

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: brand.backgroundColor,
        color: fg,
        fontFamily: brand.fontBody,
        "--sm-fg": fg,
      }}
    >
      <style>{`
        .sm-focus:focus-visible { outline: 2px solid var(--sm-fg); outline-offset: 2px; }
        .sm-rise { animation: sm-rise 220ms ease-in-out both; }
        @keyframes sm-rise { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
        @keyframes sm-spin { to { transform: rotate(360deg); } }
        .sm-spin { animation: sm-spin 700ms linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .sm-rise, .sm-spin { animation: none !important; }
          * { transition-duration: 1ms !important; }
        }
      `}</style>

      <header className="w-full" style={{ borderBottom: "1px solid " + line }}>
        <div className="mx-auto w-full max-w-[1024px] px-6 py-3 flex items-center justify-between">
          <p style={{ fontFamily: brand.fontHeading, fontSize: "21px", lineHeight: 1.2 }}>
            Shelfmark
          </p>
          <p style={{ fontSize: "13px", color: muted }}>
            A private bookshelf, one reader per account
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1024px] flex-1 px-6 py-10">
        {noticeOpen && (
          <div
            className="sm-rise mb-6 flex items-start gap-3 px-3 py-3"
            style={{ border: "1px solid " + line, borderRadius: "6px", backgroundColor: tint }}
          >
            <Icons.Clock
              aria-hidden="true"
              className="h-4 w-4 mt-1 shrink-0"
              style={{ color: muted }}
            />
            <p style={{ fontSize: "14px", lineHeight: 1.5 }} className="flex-1">
              Your last session passed its 7 day expiry, so you were signed out. Sign in again and
              your shelves open where you left them.
            </p>
            <Button
              type="button"
              aria-label="Dismiss the session notice"
              onClick={() => setNoticeOpen(false)}
              className="sm-focus shrink-0 h-11 w-11 flex items-center justify-center bg-transparent"
              style={{ color: muted, borderRadius: "6px" }}
            >
              <Icons.X aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        )}

        <div className="grid gap-10 md:grid-cols-2 md:items-start">
          <div className="md:col-start-1 md:row-start-1">
            <h1
              style={{
                fontFamily: brand.fontHeading,
                fontSize: "24px",
                lineHeight: 1.25,
                maxWidth: "22ch",
              }}
            >
              Every book you finish, on a shelf you made.
            </h1>
            <p
              className="mt-4"
              style={{ fontSize: "16px", lineHeight: 1.6, color: muted, maxWidth: "46ch" }}
            >
              Shelves, titles, authors and whether you got to the end. Nothing is shared, nothing is
              recommended to you, and only you can open your collection.
            </p>
          </div>

          <div className="md:col-start-2 md:row-start-1 md:row-span-2">
            <Card
              className="w-full"
              style={{
                borderRadius: "6px",
                border: "1px solid " + line,
                backgroundColor: brand.backgroundColor,
                boxShadow:
                  "rgba(0, 0, 0, 0.12) 0px 2px 4px 0px, rgba(0, 0, 0, 0.08) 0px 8px 12px 0px",
              }}
            >
              <CardContent className="p-6">
                {done ? (
                  <div className="sm-rise py-6 text-center" role="status">
                    <Icons.CheckCircle
                      aria-hidden="true"
                      className="mx-auto h-6 w-6"
                      style={{ color: fg }}
                    />
                    <h2
                      className="mt-3"
                      style={{ fontFamily: brand.fontHeading, fontSize: "21px" }}
                    >
                      {mode === "signin" ? "Signed in" : "Account created"}
                    </h2>
                    <p className="mt-2" style={{ fontSize: "14px", color: muted }}>
                      Opening your shelves for {email.trim()}.
                    </p>
                  </div>
                ) : (
                  <React.Fragment>
                    <Tabs
                      tabs={[
                        { key: "signin", label: "Sign in" },
                        { key: "register", label: "Create account" },
                      ]}
                      active={mode}
                      onChange={switchMode}
                    />
                    <h2
                      className="mt-6"
                      style={{ fontFamily: brand.fontHeading, fontSize: "21px", lineHeight: 1.3 }}
                    >
                      {mode === "signin" ? "Open your collection" : "Start your collection"}
                    </h2>
                    <p className="mt-2" style={{ fontSize: "14px", color: muted, lineHeight: 1.5 }}>
                      {mode === "signin"
                        ? "Email and password, the same pair you registered with."
                        : "Two fields and you are in. No confirmation email to wait for."}
                    </p>

                    {formError && (
                      <div
                        className="sm-rise mt-4 flex items-start gap-3 px-3 py-3"
                        role="alert"
                        style={{
                          border: "1px solid " + fg,
                          borderRadius: "6px",
                          backgroundColor: tint,
                        }}
                      >
                        <Icons.AlertCircle aria-hidden="true" className="h-4 w-4 mt-1 shrink-0" />
                        <div style={{ fontSize: "14px", lineHeight: 1.5 }}>
                          <p>{formError.text}</p>
                          {formError.kind === "taken" && (
                            <Button
                              type="button"
                              onClick={() => switchMode("signin")}
                              className="sm-focus mt-2 bg-transparent px-0 underline"
                              style={{ color: fg, fontSize: "14px" }}
                            >
                              Sign in with this email
                            </Button>
                          )}
                        </div>
                      </div>
                    )}

                    <form className="mt-6" onSubmit={handleSubmit} noValidate>
                      <div>
                        <Label htmlFor="email" style={{ fontSize: "14px", color: fg }}>
                          Email address
                        </Label>
                        <Input
                          id="email"
                          ref={emailRef}
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          aria-invalid={errors.email ? "true" : undefined}
                          aria-describedby={errors.email ? "email-error" : undefined}
                          className="sm-focus mt-2 h-11 w-full px-3"
                          style={fieldStyle(!!errors.email)}
                        />
                        {errors.email && (
                          <p
                            id="email-error"
                            className="mt-2"
                            style={{ fontSize: "13px", color: fg }}
                          >
                            {errors.email}
                          </p>
                        )}
                      </div>

                      <div className="mt-4">
                        <div className="flex items-baseline justify-between gap-3">
                          <Label htmlFor="password" style={{ fontSize: "14px", color: fg }}>
                            Password
                          </Label>
                          <Button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="sm-focus bg-transparent px-0"
                            style={{ color: muted, fontSize: "13px" }}
                          >
                            {showPassword ? "Hide password" : "Show password"}
                          </Button>
                        </div>
                        <p
                          id="password-help"
                          className="mt-1"
                          style={{ fontSize: "13px", color: muted }}
                        >
                          {mode === "register"
                            ? "8 characters or more. There is no reset email, so pick one you will remember."
                            : "Stored hashed, never in plain text."}
                        </p>
                        <Input
                          id="password"
                          ref={passwordRef}
                          type={showPassword ? "text" : "password"}
                          autoComplete={mode === "signin" ? "current-password" : "new-password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          aria-invalid={errors.password ? "true" : undefined}
                          aria-describedby={
                            errors.password ? "password-help password-error" : "password-help"
                          }
                          className="sm-focus mt-2 h-11 w-full px-3"
                          style={fieldStyle(!!errors.password)}
                        />
                        {errors.password && (
                          <p
                            id="password-error"
                            className="mt-2"
                            style={{ fontSize: "13px", color: fg }}
                          >
                            {errors.password}
                          </p>
                        )}
                      </div>

                      <Button
                        type="submit"
                        disabled={busy}
                        className="sm-focus mt-6 h-11 w-full flex items-center justify-center gap-2 transition-opacity duration-200 ease-in-out"
                        style={{
                          backgroundColor: fg,
                          color: brand.backgroundColor,
                          borderRadius: "6px",
                          fontSize: "16px",
                          opacity: busy ? 0.72 : 1,
                          cursor: busy ? "progress" : "pointer",
                        }}
                      >
                        {busy && (
                          <span
                            aria-hidden="true"
                            className="sm-spin inline-block h-4 w-4 rounded-full"
                            style={{
                              border: "2px solid " + brand.backgroundColor + "66",
                              borderTopColor: brand.backgroundColor,
                            }}
                          />
                        )}
                        {busy
                          ? mode === "signin"
                            ? "Checking your details"
                            : "Creating your account"
                          : mode === "signin"
                            ? "Sign in"
                            : "Create account"}
                      </Button>

                      <p
                        className="mt-3"
                        style={{ fontSize: "13px", color: muted, lineHeight: 1.5 }}
                      >
                        Sessions last 7 days. After that Shelfmark asks for your password again.
                      </p>
                    </form>
                  </React.Fragment>
                )}
              </CardContent>
            </Card>

            <p className="mt-4" style={{ fontSize: "13px", color: muted, lineHeight: 1.5 }}>
              No password reset in this version: Shelfmark sends no email at all. If you lose the
              password, the account and its shelves cannot be recovered.
            </p>
          </div>

          <figure className="md:col-start-1 md:row-start-2">
            <ul
              className="flex items-end gap-2"
              style={{ borderBottom: "1px solid " + fg, paddingBottom: "4px" }}
            >
              {SPINES.map((book) => (
                <li
                  key={book.title}
                  title={book.title + ", " + book.author}
                  className="flex items-center justify-center px-1 transition-transform duration-200 ease-in-out hover:-translate-y-1"
                  style={{
                    height: book.h + "px",
                    width: book.w + "px",
                    borderRadius: "4px 4px 0 0",
                    border: "1px solid " + (book.read ? fg : line),
                    backgroundColor: book.read ? fg : tint,
                    color: book.read ? brand.backgroundColor : fg,
                  }}
                >
                  <span
                    className="whitespace-nowrap overflow-hidden"
                    style={{
                      writingMode: "vertical-rl",
                      fontSize: "13px",
                      maxHeight: book.h - 16 + "px",
                    }}
                  >
                    {book.title}
                  </span>
                  <span className="sr-only">
                    by {book.author}. {book.read ? "Finished" : "Not read yet"}.
                  </span>
                </li>
              ))}
            </ul>
            <figcaption
              className="mt-3 flex flex-wrap items-center gap-4"
              style={{ fontSize: "13px", color: muted }}
            >
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3"
                  style={{ backgroundColor: fg, borderRadius: "4px" }}
                />
                Finished
              </span>
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3"
                  style={{
                    border: "1px solid " + line,
                    backgroundColor: tint,
                    borderRadius: "4px",
                  }}
                />
                Not read yet
              </span>
              <span>Six spines from a shelf of 38.</span>
            </figcaption>
          </figure>
        </div>
      </main>

      <footer style={{ borderTop: "1px solid " + line }}>
        <div
          className="mx-auto w-full max-w-[1024px] px-6 py-4 flex flex-wrap items-center justify-between gap-2"
          style={{ fontSize: "13px", color: muted, fontVariantNumeric: "tabular-nums" }}
        >
          <p>Shelfmark, 2026</p>
          <p>Shelves stay with the account that made them.</p>
        </div>
      </footer>
    </div>
  );
}
