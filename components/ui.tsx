import type { ReactNode } from "react";

/* ------------------------------------------------------------------ button */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded font-medium " +
  "transition-[background-color,border-color,color,transform] duration-150 ease-theme " +
  "disabled:opacity-45 disabled:pointer-events-none active:scale-[0.98] whitespace-nowrap";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-brand-on hover:bg-brand-hover border border-brand hover:border-brand-hover",
  secondary:
    "bg-surface text-ink border border-line hover:border-ink/40 hover:bg-sunk",
  ghost: "bg-transparent text-ink hover:bg-sunk border border-transparent",
  danger: "bg-signal text-white hover:opacity-90 border border-signal",
};

// Every size clears the 44px touch target; sm keeps a compact look with min-h.
const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-3.5 py-2.5 text-label",
  md: "min-h-[44px] px-5 py-2.5 text-body",
  lg: "min-h-[48px] px-6 py-3 text-body",
};

export function buttonClass(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  extra = "",
) {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

/* ------------------------------------------------------------------- field */

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="text-label font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-label text-muted">{hint}</p>}
      {error && (
        <p className="text-label text-signal" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  "min-h-[44px] w-full rounded border border-line bg-surface px-3 py-2.5 text-body text-ink " +
  "placeholder:text-faint outline-none transition-colors duration-150 " +
  "focus:border-brand focus-visible:outline-none disabled:bg-sunk";

export const textareaClass =
  "min-h-[110px] w-full rounded border border-line bg-surface px-3 py-2.5 text-body " +
  "text-ink placeholder:text-faint outline-none transition-colors duration-150 " +
  "focus:border-brand focus-visible:outline-none";

/* ------------------------------------------------------------------ badges */

const TONES = {
  neutral: "bg-sunk text-muted border-line",
  brand: "bg-brand-soft text-brand border-brand/20",
  signal: "bg-signal/10 text-signal border-signal/25",
  success: "bg-success/10 text-success border-success/25",
  warning: "bg-warning/15 text-[oklch(0.45_0.1_75)] border-warning/30",
} as const;

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[0.75rem] font-medium leading-5 ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* -------------------------------------------------------------- empty state */

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line bg-surface px-6 py-16 text-center">
      {icon && <div className="text-faint">{icon}</div>}
      <h3 className="text-h3">{title}</h3>
      <p className="max-w-sm text-body text-muted">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

/* --------------------------------------------------------------- skeletons */

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-sunk ${className}`}
      aria-hidden="true"
    />
  );
}

/* ---------------------------------------------------------------- rating */

export function Rating({
  value,
  count,
  size = 14,
  showCount = true,
}: {
  value: number;
  count?: number;
  size?: number;
  showCount?: boolean;
}) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`${value.toFixed(1)} sur 5`}>
      <span className="inline-flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} filled={rounded >= i} half={rounded >= i - 0.5} size={size} />
        ))}
      </span>
      {showCount && (
        <span className="text-label tabular text-muted">
          {value > 0 ? value.toFixed(1) : "—"}
          {typeof count === "number" && count > 0 ? ` (${count})` : ""}
        </span>
      )}
    </span>
  );
}

function Star({
  filled,
  half,
  size,
}: {
  filled: boolean;
  half: boolean;
  size: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <defs>
        <linearGradient id={`half-${size}`}>
          <stop offset="50%" stopColor="var(--brand)" />
          <stop offset="50%" stopColor="var(--line)" />
        </linearGradient>
      </defs>
      <path
        d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"
        fill={filled ? "var(--brand)" : half ? `url(#half-${size})` : "var(--line)"}
      />
    </svg>
  );
}

/* -------------------------------------------------------------- stat tile */

export function StatTile({
  label,
  value,
  delta,
  hint,
}: {
  label: string;
  value: string;
  delta?: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <p className="text-label text-muted">{label}</p>
      <p className="mt-1 text-h2 tabular">{value}</p>
      <p className="mt-1 text-label text-muted">
        {delta && (
          <span className={delta.startsWith("-") ? "text-signal" : "text-success"}>
            {delta}
          </span>
        )}
        {delta && hint ? " · " : ""}
        {hint}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------ quantity stepper */

export function QuantityStepper({
  value,
  onChange,
  max = 10,
  min = 1,
  disabled,
  label = "Quantité",
}: {
  value: number;
  onChange: (next: number) => void;
  max?: number;
  min?: number;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div className="inline-flex h-10 items-stretch overflow-hidden rounded border border-line bg-surface">
      <button
        type="button"
        aria-label="Diminuer la quantité"
        className="w-9 text-muted transition-colors hover:bg-sunk disabled:opacity-40"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
      >
        −
      </button>
      <input
        aria-label={label}
        className="w-11 border-x border-line bg-transparent text-center text-body tabular outline-none"
        value={value}
        readOnly
      />
      <button
        type="button"
        aria-label="Augmenter la quantité"
        className="w-9 text-muted transition-colors hover:bg-sunk disabled:opacity-40"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
      >
        +
      </button>
    </div>
  );
}
