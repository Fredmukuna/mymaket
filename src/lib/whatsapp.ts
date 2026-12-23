/** WhatsApp ordering: turn a store's number into a wa.me link with the order already written. */

const CALLING_CODE: Record<string, string> = {
  ZM: "260", ZA: "27", MW: "265", ZW: "263", KE: "254", NG: "234", GH: "233", UG: "256", TZ: "255",
  BW: "267", NA: "264", MZ: "258", RW: "250", CD: "243", AO: "244", US: "1", GB: "44",
};

/** "+260 97 123 4567", "0971234567" (Zambia) → "260971234567". Returns null if it can't be a phone number. */
export function normalizeWhatsApp(raw: string | null | undefined, country?: string | null): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, "");
  if (raw.trim().startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0") && country && CALLING_CODE[country.toUpperCase()]) d = CALLING_CODE[country.toUpperCase()] + d.slice(1);
  return d.length >= 9 && d.length <= 15 ? d : null;
}

export const waLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

export interface OrderLine { title: string; quantity: number; price: string; url: string }

/** The message the shopper sends. Always opens with the store's name so the seller knows which shop it's for. */
export function orderMessage(o: {
  store: string; lines: OrderLine[]; total: string;
  name?: string; phone?: string; delivery?: string; notes?: string;
}) {
  const parts = [
    `Hi ${o.store}! 👋`,
    `I'd like to order from your myMaket store:`,
    "",
    ...o.lines.map((l) => `• ${l.title}${l.quantity > 1 ? ` × ${l.quantity}` : ""} — ${l.price}\n  ${l.url}`),
    "",
    `Total: ${o.total}`,
  ];
  const about = [
    o.name && `Name: ${o.name}`,
    o.phone && `Phone: ${o.phone}`,
    o.delivery && `Delivery to: ${o.delivery}`,
    o.notes && `Note: ${o.notes}`,
  ].filter(Boolean);
  if (about.length) parts.push("", ...(about as string[]));
  parts.push("", "Is it available? How do I pay?");
  return parts.join("\n");
}
