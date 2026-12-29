import Link from "next/link";

import { Logo } from "@/components/layout/logo";

type AuthCardProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
};

export function AuthCard({ eyebrow, title, description, children, footer, wide }: AuthCardProps) {
  return (
    <section className="relative overflow-hidden py-12 sm:py-16 lg:py-20">
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ivory-100/80 via-ivory-50 to-ivory-50"
        aria-hidden="true"
      />
      <div className="relative container-page">
        <div className={wide ? "mx-auto max-w-3xl" : "mx-auto max-w-md"}>
          <div className="flex justify-center">
            <Logo />
          </div>

          <div className="mt-7 rounded-2xl border border-ink-100 bg-white/85 p-6 shadow-soft backdrop-blur-sm sm:p-8">
            <p className="text-center text-2xs font-medium tracking-[0.14em] text-champagne-dark">
              {eyebrow}
            </p>
            <h1 className="mt-2.5 text-center font-display text-2xl font-bold text-ink-950 after:mx-auto after:mt-3 after:block after:h-[3px] after:w-10 after:bg-ink-950 sm:text-[1.7rem]">
              {title}
            </h1>
            <p className="mx-auto mt-2.5 max-w-sm text-center text-xs leading-6 text-ink-500">
              {description}
            </p>

            <div className="mt-7">{children}</div>
          </div>

          {footer ? (
            <div className="mt-5 text-center text-[11px] leading-6 text-ink-500">{footer}</div>
          ) : null}

          <p className="mt-4 text-center">
            <Link
              href="/"
              className="text-[11px] text-ink-500 underline decoration-ink-900/15 underline-offset-4 transition-colors hover:text-gold-700"
            >
              العودة إلى المتجر
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
