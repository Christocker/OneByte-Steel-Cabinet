"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="stagger flex min-h-svh flex-col items-center justify-center px-6 py-20 text-center">
      <p className="text-[15px] font-semibold text-navy-light">
        Something went wrong
      </p>
      <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-tight sm:text-5xl">
        We could not load this page
      </h1>
      <p className="mt-3 max-w-md text-[17px] leading-relaxed text-muted">
        Please try again. If the problem continues, contact us directly and we will help you find
        the cabinet you need.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="btn btn-primary mt-7"
      >
        Try again
      </button>
    </main>
  );
}
