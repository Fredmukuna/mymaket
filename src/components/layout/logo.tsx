import Link from "next/link";
import { cn } from "@/lib/utils";
import { LOGO_WORD_PATH } from "./logo-path";

const HEIGHT = { sm: 30, md: 38, lg: 52 } as const;
const W = 357;
const H = 90;

/**
 * myMaket wordmark: white Bricolage Grotesque ExtraBold letters on a black pill,
 * finished with a mint dot. Drawn as a path, so no font needs to load.
 */
export function LogoMark({ className, size = "md" }: { className?: string; size?: keyof typeof HEIGHT }) {
  const h = HEIGHT[size];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} height={h} width={(h * W) / H} className={cn("shrink-0", className)} aria-hidden>
      <rect width={W} height={H} rx={H / 2} fill="#000" />
      <path d={LOGO_WORD_PATH} fill="#fff" />
      <circle cx="311.3" cy="55.6" r="7.5" fill="#2DD4BF" />
    </svg>
  );
}

export function Logo({ className, href = "/", size = "md" }: { className?: string; href?: string; size?: keyof typeof HEIGHT }) {
  return (
    <Link href={href} className={cn("inline-flex items-center", className)} aria-label="myMaket home">
      <LogoMark size={size} />
    </Link>
  );
}
