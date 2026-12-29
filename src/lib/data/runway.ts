import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import { PUBLIC_PRODUCT_COLUMNS } from "@/lib/data/columns";
import { getProducts, getStoreContact } from "@/lib/data/catalog";
import { isDemoMode } from "@/lib/env";
import { DEMO_CREATORS, DEMO_PRODUCTS } from "@/lib/demo-data";
import type { Product } from "@/lib/types";

export interface Look {
  id: string;
  creator_id: string;
  title: string;
  photo_url: string | null;
  photo_style: "cutout" | "card";
  product_ids: string[];
  status: "draft" | "live";
  position: number;
  created_at: string;
}

/** What the runway page needs for one look. */
export interface RunwayLook {
  id: string;
  title: string;
  photo: string | null;
  style: "cutout" | "card";
  store: { id: string; name: string; handle: string; whatsapp: string | null };
  pieces: Product[];
  audience: "men" | "women" | null;
}

const LOOK_COLUMNS = "id, creator_id, title, photo_url, photo_style, product_ids, status, position, created_at";
const MIN_ON_RUNWAY = 4;

/** Live looks from every store, topped up with live products so the runway is never empty. */
export async function getRunwayLooks(limit = 18): Promise<RunwayLook[]> {
  if (isDemoMode) return demoLooks();

  const supabase = (await getServerSupabase())!;
  const { data: rows } = await supabase.from("imaket_looks").select(LOOK_COLUMNS)
    .eq("status", "live").order("created_at", { ascending: false }).limit(limit);
  const looks = (rows as Look[] | null) ?? [];

  const ids = [...new Set(looks.flatMap((l) => l.product_ids))];
  const products = ids.length
    ? (((await supabase.from("imaket_products")
        .select(`${PUBLIC_PRODUCT_COLUMNS}, creator:imaket_creators!inner(id, handle, store_name, avatar_url, verified, status)`)
        .in("id", ids).eq("status", "published").eq("creator.status", "active")).data as unknown as Product[] | null) ?? [])
    : [];
  const byId = new Map(products.map((p) => [p.id, p]));

  const out: RunwayLook[] = [];
  for (const l of looks) {
    const pieces = l.product_ids.map((id) => byId.get(id)).filter(Boolean) as Product[];
    if (!pieces.length || !pieces[0].creator) continue;
    out.push(toLook(l.id, l.title, l.photo_url ?? pieces[0].cover_url, l.photo_url ? l.photo_style : "card", pieces));
  }

  // Not many looks yet: the clothes already on the site walk the runway one by one.
  if (out.length < MIN_ON_RUNWAY) {
    const used = new Set(out.flatMap((l) => l.pieces.map((p) => p.id)));
    const { items } = await getProducts({ type: "physical", pageSize: 24, sort: "newest" });
    for (const p of items) {
      if (out.length >= limit) break;
      if (used.has(p.id) || !p.cover_url || !p.creator) continue;
      out.push(toLook(`p-${p.id}`, p.title, p.cover_url, "card", [p]));
    }
  }
  return withContacts(out);
}

function toLook(id: string, title: string, photo: string | null, style: "cutout" | "card", pieces: Product[]): RunwayLook {
  const c = pieces[0].creator!;
  const aud = pieces.map((p) => p.audience).find((a) => a === "men" || a === "women") ?? null;
  return { id, title, photo, style, pieces, audience: aud, store: { id: c.id, name: c.store_name, handle: c.handle, whatsapp: null } };
}

async function withContacts(looks: RunwayLook[]) {
  const ids = [...new Set(looks.map((l) => l.store.id))];
  const contacts = new Map(await Promise.all(ids.map(async (id) => [id, (await getStoreContact(id))?.whatsapp ?? null] as const)));
  return looks.map((l) => ({ ...l, store: { ...l.store, whatsapp: contacts.get(l.store.id) ?? null } }));
}

/** A store's own looks, for Creator studio. */
export async function getCreatorLooks(creatorId: string): Promise<Look[]> {
  if (isDemoMode) return demoLooks().filter((l) => l.store.id === creatorId).map((l, i) => ({
    id: l.id, creator_id: creatorId, title: l.title, photo_url: l.photo, photo_style: l.style,
    product_ids: DEMO_PRODUCTS.filter((d) => d.creator_id === creatorId).slice(i, i + 2).map((d) => d.id), status: i === 1 ? "draft" : "live", position: i, created_at: new Date().toISOString(),
  }));
  const supabase = (await getServerSupabase())!;
  const { data } = await supabase.from("imaket_looks").select(LOOK_COLUMNS).eq("creator_id", creatorId).order("position").order("created_at", { ascending: false });
  return (data as Look[] | null) ?? [];
}

// ---------- demo (no database): six sample looks so the page can be previewed ----------
const DEMO_SPEC: [string, string, "men" | "women", [string, number][]][] = [
  ["Coral chitenge wrap dress", "look1", "women", [["Coral chitenge head wrap", 180], ["Puff-sleeve wrap dress", 950], ["Gold box clutch", 320], ["Gold block sandals", 450]]],
  ["Black suit, chitenge bow tie", "look2", "men", [["Slim black jacket", 1400], ["Black slim trousers", 650], ["Chitenge bow tie set", 220], ["Black Derby shoes", 780]]],
  ["Teal fishtail two-piece", "look3", "women", [["Teal print head wrap", 160], ["Off-shoulder fitted top", 480], ["Fishtail maxi skirt", 620]]],
  ["Cream linen double-breasted suit", "look4", "men", [["Linen double-breasted jacket", 1250], ["Wide linen trousers", 590], ["Tan leather folio", 380]]],
  ["Mustard column gown", "look5", "women", [["Column gown with train", 1650], ["Mustard turban wrap", 190]]],
  ["Forest green Kaunda suit", "look6", "men", [["Short-sleeve Kaunda jacket", 890], ["Tapered green trousers", 540], ["Chitenge pocket square", 90]]],
];
function demoLooks(): RunwayLook[] {
  const base = DEMO_PRODUCTS[0];
  const creators = DEMO_CREATORS.slice(0, 3);
  return DEMO_SPEC.map(([title, img, audience, pieces], i) => {
    const c = creators[i % creators.length];
    const photo = `/runway-demo/${img}.webp`;
    return {
      id: `demo-look-${i + 1}`, title, photo, style: "cutout" as const, audience,
      store: { id: c.id, name: c.store_name, handle: c.handle, whatsapp: "260970000000" },
      pieces: pieces.map(([t, price], k) => ({
        ...base, id: `demo-${img}-${k}`, creator_id: c.id, type: "physical" as const, title: t, slug: `demo-${img}-${k}`,
        price, currency: "ZMW", cover_url: photo, requires_shipping: true, shipping_fee: 0, track_inventory: false, inventory_qty: null,
        audience, creator: { id: c.id, handle: c.handle, store_name: c.store_name, avatar_url: c.avatar_url, verified: c.verified },
      })),
    };
  });
}
