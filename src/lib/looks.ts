import "server-only";
import { z } from "zod";
import { fail } from "@/lib/api";

export const LookBody = z.object({
  title: z.string().trim().min(2, "Give the look a name.").max(80),
  photo_url: z.string().url().startsWith("https://").max(600).nullable(),
  photo_style: z.enum(["cutout", "card"]),
  product_ids: z.array(z.string().uuid()).min(1, "Pick at least one product.").max(8, "A look can hold up to 8 products."),
  status: z.enum(["draft", "live"]),
});

export function lookError(message: string) {
  if (message.includes("not_your_product")) return fail("Pick products from your own store.", 403);
  return fail("Couldn't save the look. Please try again.", 500);
}

