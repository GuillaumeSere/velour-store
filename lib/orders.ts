import type { OrderStatus } from "@prisma/client";

/** One label and tone per order status, used by every screen that shows one. */
export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; tone: "neutral" | "brand" | "signal" | "success" | "warning"; description: string }
> = {
  PENDING: {
    label: "En attente",
    tone: "warning",
    description: "Commande reçue, en attente du paiement.",
  },
  PAID: {
    label: "Payée",
    tone: "brand",
    description: "Paiement confirmé, préparation à venir.",
  },
  PROCESSING: {
    label: "En préparation",
    tone: "warning",
    description: "Votre colis est en préparation dans notre atelier.",
  },
  SHIPPED: {
    label: "Expédiée",
    tone: "brand",
    description: "Colis remis au transporteur, suivi disponible.",
  },
  DELIVERED: {
    label: "Livrée",
    tone: "success",
    description: "Colis livré.",
  },
  CANCELLED: {
    label: "Annulée",
    tone: "signal",
    description: "Commande annulée.",
  },
};

export const ORDER_STATUS_LIST: OrderStatus[] = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

/** Progress order, for drawing a timeline. */
export const STATUS_SEQUENCE: OrderStatus[] = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];
