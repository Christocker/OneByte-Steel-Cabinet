import Link from "next/link";

export default function NotFound() {
  return (
    <main className="stagger flex min-h-svh flex-col items-center justify-center px-6 py-20 text-center">
      <p className="text-[15px] font-semibold text-navy-light">404</p>
      <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-tight sm:text-5xl">Page not found</h1>
      <p className="mt-3 max-w-md text-[17px] leading-relaxed text-muted">
        The page you are looking for does not exist or has moved.
      </p>
      <Link
        href="/"
        className="btn btn-primary mt-7"
      >
        Back to home
      </Link>
    </main>
  );
}
