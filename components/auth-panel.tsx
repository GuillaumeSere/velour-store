import { SITE } from "@/lib/settings";

/** The dark panel beside the sign-in / sign-up forms — one committed brand field. */
export function BrandPanel({ title, body }: { title: string; body: string }) {
  return (
    <div className="relative hidden overflow-hidden rounded-xl bg-brand p-10 text-brand-on md:block">
      <div className="relative z-10 flex h-full min-h-[360px] flex-col justify-between">
        <p className="text-[1.35rem] font-semibold tracking-tight">{SITE.name}</p>
        <div>
          <p className="text-[1.75rem] font-medium leading-tight" style={{ letterSpacing: "-0.02em" }}>
            {title}
          </p>
          <p className="mt-3 max-w-sm text-body text-brand-on/75">{body}</p>
        </div>
        <p className="text-label text-brand-on/60">
          {SITE.address.line1} · {SITE.address.postalCode} {SITE.address.city}
          <br />
          {SITE.hours}
        </p>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-brand-on/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full border border-brand-on/10"
      />
    </div>
  );
}
