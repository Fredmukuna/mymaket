import "server-only";
import { cache } from "react";
import { getServerSupabase } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/env";

/** On/off switches from Admin → Platform settings. Everything defaults to "on" so nothing changes until an admin flips it. */
export interface SiteFlags {
  signups_enabled: boolean;
  new_stores_enabled: boolean;
  approve_new_stores: boolean;
  groups_enabled: boolean;
  members_enabled: boolean;
  affiliates_enabled: boolean;
  newsletter_popup_enabled: boolean;
  reviews_enabled: boolean;
  /** Customers send their order to the store on WhatsApp instead of paying online. */
  whatsapp_ordering: boolean;
  announcement: { enabled: boolean; text: string };
  maintenance_mode: boolean;
  maintenance_message: string;
}

export const DEFAULT_FLAGS: SiteFlags = {
  signups_enabled: true,
  new_stores_enabled: true,
  approve_new_stores: false,
  groups_enabled: true,
  members_enabled: true,
  affiliates_enabled: true,
  newsletter_popup_enabled: true,
  reviews_enabled: true,
  whatsapp_ordering: true,
  announcement: { enabled: false, text: "" },
  maintenance_mode: false,
  maintenance_message: "We're making myMaket better. Back in a few minutes!",
};

export const getSiteFlags = cache(async (): Promise<SiteFlags> => {
  if (isDemoMode) return DEFAULT_FLAGS;
  const supabase = await getServerSupabase();
  if (!supabase) return DEFAULT_FLAGS;
  const { data } = await supabase.from("imaket_platform_settings").select("key, value").in("key", Object.keys(DEFAULT_FLAGS));
  const stored = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  return { ...DEFAULT_FLAGS, ...stored } as SiteFlags;
});
