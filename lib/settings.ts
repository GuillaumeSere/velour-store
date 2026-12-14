/**
 * One place for the business's facts and its money rules.
 *
 * Anything shown to a customer (hours, contact details, shipping threshold)
 * is read from here — never typed a second time into a footer or a page, so
 * two screens can not disagree.
 */
export const SITE = {
  name: "Vélour",
  tagline: "Objets et vêtements choisis",
  email: "bonjour@example.com",
  phone: "+33 0 00 00 00 00",
  address: {
    line1: "12 rue de l'Exemple",
    postalCode: "75003",
    city: "Paris",
    country: "France",
  },
  hours: "Du mardi au samedi, 11 h – 19 h",
  social: "@velour.example",
} as const;

/** Money rules, applied by the cart, the checkout and the admin views alike. */
export const COMMERCE = {
  /** Free delivery at or above this subtotal (after discounts). */
  freeShippingThreshold: 80,
  shippingFlat: 5.9,
  /** VAT included in every displayed price (French practice). */
  taxRate: 0.2,
  currency: "EUR",
  maxQtyPerLine: 10,
} as const;
