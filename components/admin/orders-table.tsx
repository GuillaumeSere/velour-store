"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Badge, buttonClass } from "@/components/ui";
import { ORDER_STATUS, ORDER_STATUS_LIST } from "@/lib/orders";
import { formatPrice, formatDate } from "@/lib/format";
import type { OrderStatus } from "@prisma/client";

type AdminOrder = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  email: string;
  customer: string | null;
  createdAt: string;
  itemCount: number;
};

export function AdminOrdersTable() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function load(nextStatus = status, q = query) {
    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (q) params.set("q", q);
    const res = await fetch(`/api/admin/orders?${params}`, { cache: "no-store" });
    if (!res.ok) {
      setOrders([]);
      return;
    }
    const data = (await res.json()) as { orders: AdminOrder[] };
    setOrders(data.orders);
  }

  useEffect(() => {
    void load("", "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function changeStatus(order: AdminOrder, next: string) {
    setPending(order.id);
    setNotice(null);
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: order.id, status: next }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; unchanged?: boolean };
    if (!res.ok) {
      setNotice(data.error ?? "Le statut n'a pas pu être modifié.");
    } else if (!data.unchanged) {
      setNotice(
        `Commande ${order.orderNumber} → ${ORDER_STATUS[next as OrderStatus].label}. Le client a été notifié.`,
      );
    }
    await load();
    setPending(null);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h2">Commandes</h1>
        <p className="mt-1 text-label text-muted">
          {orders ? `${orders.length} commande(s)` : "Chargement…"} — changer un statut écrit un
          événement de suivi et prévient le client.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setStatus("");
            void load("", query);
          }}
          className={`rounded border px-2.5 py-1.5 text-label ${
            status === "" ? "border-brand bg-brand-soft text-brand" : "border-line text-muted hover:border-ink/30"
          }`}
        >
          Toutes
        </button>
        {ORDER_STATUS_LIST.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setStatus(s);
              void load(s, query);
            }}
            className={`rounded border px-2.5 py-1.5 text-label ${
              status === s ? "border-brand bg-brand-soft text-brand" : "border-line text-muted hover:border-ink/30"
            }`}
          >
            {ORDER_STATUS[s].label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void load(status, query);
        }}
        className="flex gap-2 sm:max-w-sm"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Numéro ou e-mail"
          aria-label="Rechercher une commande"
          className="h-10 w-full rounded border border-line bg-surface px-3 text-label outline-none focus:border-brand"
        />
        <button type="submit" className={buttonClass("secondary", "sm")}>
          Chercher
        </button>
      </form>

      {notice && <p className="rounded bg-brand-soft px-3 py-2 text-label text-brand">{notice}</p>}

      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[760px] text-left text-label">
          <thead className="bg-sunk text-muted">
            <tr>
              <th className="py-2.5 pl-4 pr-3 font-medium">Commande</th>
              <th className="py-2.5 pr-3 font-medium">Client</th>
              <th className="hidden py-2.5 pr-3 font-medium sm:table-cell">Date</th>
              <th className="py-2.5 pr-3 text-right font-medium">Total</th>
              <th className="py-2.5 pr-3 font-medium">Statut</th>
              <th className="py-2.5 pr-4 font-medium">Faire avancer</th>
            </tr>
          </thead>
          <tbody>
            {orders === null && (
              <tr>
                <td colSpan={6} className="py-10 text-center">
                  <Loader2 size={18} className="mx-auto animate-spin text-muted" />
                </td>
              </tr>
            )}
            {orders?.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted">
                  Aucune commande ne correspond.
                </td>
              </tr>
            )}
            {orders?.map((order) => {
              const meta = ORDER_STATUS[order.status];
              return (
                <tr key={order.id} className="border-t border-line">
                  <td className="py-2.5 pl-4 pr-3 tabular">{order.orderNumber}</td>
                  <td className="py-2.5 pr-3">
                    <span className="block">{order.customer ?? "—"}</span>
                    <span className="text-[0.75rem] text-muted">{order.email}</span>
                  </td>
                  <td className="hidden py-2.5 pr-3 text-muted sm:table-cell">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular">{formatPrice(order.total)}</td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </td>
                  <td className="py-2.5 pr-4">
                    <select
                      value={order.status}
                      aria-label={`Statut de ${order.orderNumber}`}
                      disabled={pending === order.id}
                      onChange={(e) => changeStatus(order, e.target.value)}
                      className="h-9 rounded border border-line bg-surface px-2 text-label outline-none focus:border-brand"
                    >
                      {ORDER_STATUS_LIST.map((s) => (
                        <option key={s} value={s}>
                          {ORDER_STATUS[s].label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-label text-muted">
        Les commandes payées apparaissent aussi dans le{" "}
        <Link href="/admin" className="text-brand hover:underline">
          tableau de bord
        </Link>
        .
      </p>
    </div>
  );
}
