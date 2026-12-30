"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username, password }),
      });
      const result = (await response.json().catch(() => ({}))) as { error?: unknown };

      if (!response.ok) {
        setError(typeof result.error === "string" ? result.error : "Unable to sign in.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Unable to reach the sign-in service. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-5 py-12">
      <div className="stagger w-full max-w-[400px]">
        <div className="mb-8 text-center">
          <Image
            src="/images/logo/onebyte-logo.jpg"
            alt="OneByte Steel Cabinets logo"
            width={80}
            height={80}
            preload
            className="mx-auto size-20 rounded-[22px]"
          />
          <p className="mt-5 text-[15px] font-semibold text-navy-light">
            OneByte Steel Cabinets
          </p>
          <h1 className="mt-1 text-[34px] font-bold tracking-tight">
            Admin sign in
          </h1>
          <p className="mt-2 text-[16px] leading-relaxed text-muted">
            Sign in to keep cabinet availability current for customers.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="glass p-5 sm:p-6"
        >
          <div className="space-y-5">
            <div>
              <label htmlFor="admin-username" className="text-[15px] font-semibold">
                Username
              </label>
              <input
                id="admin-username"
                name="username"
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                required
                maxLength={100}
                className="field mt-1.5"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="text-[15px] font-semibold">
                Password
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                maxLength={512}
                className="field mt-1.5"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-5 rounded-2xl bg-danger/10 px-4 py-3 text-[15px] font-medium text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary mt-6 w-full"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <Link
          href="/"
          className="mt-4 flex min-h-11 items-center justify-center text-[15px] font-semibold text-navy"
        >
          Return to public website
        </Link>
      </div>
    </main>
  );
}
