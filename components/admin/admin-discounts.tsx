"use client";

import { useEffect, useState } from "react";
import { Loader2, Percent } from "lucide-react";
import { Badge, buttonClass, inputClass } from "@/components/ui";
import { formatPrice, formatDate } from "@/lib/format";

type Code = {
  id: string;
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minSubtotal: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  _count: { orders: number };
};

export function AdminDiscounts() {
  const [codes, setCodes] = useState<Code[] | null>(null);
  const [form, setForm] = useState({
    code: "",
    type: "PERCENT" as "PERCENT" | "FIXED",
    value: 10,
    minSubtotal: 0,
    maxUses: "",
    expiresAt: "",
  });
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/discounts", { cache: "no-store" });
    if (!res.ok) return setCodes([]);
    const data = (await res.json()) as { codes: Code[] };
    setCodes(data.codes);
  }

  useEffect(() => {
    void load();
  }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setNotice(null);
    const res = await fetch("/api/admin/discounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: form.code,
        type: form.type,
        value: Number(form.value),
        minSubtotal: Number(form.minSubtotal),
        maxUses: form.maxUses ? Number(form.maxUses) : null,
        expiresAt: form.expiresAt || null,
        isActive: true,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) setNotice(data.error ?? "Création impossible.");
    else {
      setNotice("Code créé.");
      setForm({ ...form, code: "", maxUses: "", expiresAt: "" });
      await load();
    }
    setPending(false);
  }

  async function toggle(code: Code) {
    await fetch("/api/admin/discounts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: code.id, isActive: !code.isActive }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h2">Codes promotionnels</h1>
        <p className="mt-1 text-label text-muted">
          Un code s&apos;applique dans le panier ; les totaux sont recalculés par le serveur.
        </p>
      </div>

      {notice && <p className="rounded bg-brand-soft px-3 py-2 text-label text-brand">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full min-w-[560px] text-left text-label">
            <thead className="bg-sunk text-muted">
              <tr>
                <th className="py-2.5 pl-4 pr-3 font-medium">Code</th>
                <th className="py-2.5 pr-3 font-medium">Remise</th>
                <th className="py-2.5 pr-3 text-right font-medium">Utilisations</th>
                <th className="py-2.5 pr-3 font-medium">Expire</th>
                <th className="py-2.5 pr-3 font-medium">État</th>
                <th className="py-2.5 pr-4 text-right font-medium" />
              </tr>
            </thead>
            <tbody>
              {codes === null && (
                <tr>
                  <td colSpan={6} className="py-10 text-center">
                    <Loader2 size={18} className="mx-auto animate-spin text-muted" />
                  </td>
                </tr>
              )}
              {codes?.map((code) => (
                <tr key={code.id} className="border-t border-line">
                  <td className="py-2.5 pl-4 pr-3 font-medium tabular">{code.code}</td>
                  <td className="py-2.5 pr-3">
                    {code.type === "PERCENT" ? `${code.value} %` : formatPrice(code.value)}
                    {code.minSubtotal > 0 && (
                      <span className="block text-[0.75rem] text-muted">
                        dès {formatPrice(code.minSubtotal)}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular">
                    {code.usedCount}
                    {code.maxUses ? ` / ${code.maxUses}` : ""}
                  </td>
                  <td className="py-2.5 pr-3 text-muted">
                    {code.expiresAt ? formatDate(code.expiresAt) : "—"}
                  </td>
                  <td className="py-2.5 pr-3">
                    {code.isActive ? (
                      <Badge tone="success">actif</Badge>
                    ) : (
                      <Badge tone="neutral">inactif</Badge>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggle(code)}
                      className="text-brand hover:underline"
                    >
                      {code.isActive ? "Désactiver" : "Activer"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={create} className="rounded-lg border border-line bg-surface p-4">
          <p className="flex items-center gap-1.5 text-label font-medium">
            <Percent size={14} /> Nouveau code
          </p>
          <div className="mt-3 space-y-3">
            <div>
              <label htmlFor="d-code" className="text-label text-muted">
                Code
              </label>
              <input
                id="d-code"
                required
                minLength={3}
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className={`${inputClass} mt-1 uppercase`}
                placeholder="PRINTEMPS15"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="d-type" className="text-label text-muted">
                  Type
                </label>
                <select
                  id="d-type"
                  value={form.type}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, type: e.target.value as "PERCENT" | "FIXED" }))
                  }
                  className={`${inputClass} mt-1`}
                >
                  <option value="PERCENT">Pourcentage</option>
                  <option value="FIXED">Montant fixe</option>
                </select>
              </div>
              <div>
                <label htmlFor="d-value" className="text-label text-muted">
                  Valeur
                </label>
                <input
                  id="d-value"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.value}
                  onChange={(e) => setForm((f) => ({ ...f, value: Number(e.target.value) }))}
                  className={`${inputClass} mt-1 tabular`}
                />
              </div>
            </div>
            <div>
              <label htmlFor="d-min" className="text-label text-muted">
                Achat minimum (€)
              </label>
              <input
                id="d-min"
                type="number"
                step="0.01"
                min="0"
                value={form.minSubtotal}
                onChange={(e) => setForm((f) => ({ ...f, minSubtotal: Number(e.target.value) }))}
                className={`${inputClass} mt-1 tabular`}
              />
            </div>
            <div>
              <label htmlFor="d-max" className="text-label text-muted">
                Limite d&apos;utilisation (facultatif)
              </label>
              <input
                id="d-max"
                type="number"
                min="1"
                value={form.maxUses}
                onChange={(e) => setForm((f) => ({ ...f, maxUses: e.target.value }))}
                className={`${inputClass} mt-1 tabular`}
              />
            </div>
            <div>
              <label htmlFor="d-exp" className="text-label text-muted">
                Expiration (facultatif)
              </label>
              <input
                id="d-exp"
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
                className={`${inputClass} mt-1`}
              />
            </div>
          </div>
          <button type="submit" disabled={pending} className={`${buttonClass("primary", "sm")} mt-3`}>
            {pending ? <Loader2 size={14} className="animate-spin" /> : "Créer le code"}
          </button>
        </form>
      </div>
    </div>
  );
}
