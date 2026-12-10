import {
  BombIcon,
  CarIcon,
  CircleDotIcon,
  CrosshairIcon,
  DrillIcon,
  DropletIcon,
  FileTextIcon,
  FlaskConicalIcon,
  GaugeIcon,
  GemIcon,
  HammerIcon,
  HeartPulseIcon,
  HouseIcon,
  KeyIcon,
  PackageIcon,
  PenToolIcon,
  ShieldIcon,
  SirenIcon,
  Trash2Icon,
  WarehouseIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react";
import type { ItemCategory, Rarity } from "@/lib/types/items";

export const CATEGORY_ICONS: Record<ItemCategory, LucideIcon> = {
  weapons: CrosshairIcon,
  ammo: CircleDotIcon,
  grenades: BombIcon,
  weapon_care: DropletIcon,
  armor: ShieldIcon,
  medical: HeartPulseIcon,
  keys: KeyIcon,
  break_in: DrillIcon,
  tools: WrenchIcon,
  security: SirenIcon,
  valuables: GemIcon,
  cargo: PackageIcon,
  lab: FlaskConicalIcon,
  workbenches: HammerIcon,
  vehicles: CarIcon,
  car_upgrades: GaugeIcon,
  buildings: WarehouseIcon,
  property: HouseIcon,
  documents: FileTextIcon,
  tattoos: PenToolIcon,
  junk: Trash2Icon,
};

// Colores de rareza (como en el juego: de gris a rojo). Siempre van con el nombre escrito.
export const RARITY_STYLE: Record<Rarity, { text: string; border: string; glow: string; dot: string }> = {
  common: { text: "text-zinc-300", border: "border-zinc-400/30", glow: "from-zinc-400/20", dot: "bg-zinc-400" },
  uncommon: { text: "text-emerald-400", border: "border-emerald-400/35", glow: "from-emerald-400/20", dot: "bg-emerald-400" },
  epic: { text: "text-violet-400", border: "border-violet-400/40", glow: "from-violet-500/25", dot: "bg-violet-400" },
  legendary: { text: "text-amber-400", border: "border-amber-400/45", glow: "from-amber-400/25", dot: "bg-amber-400" },
  exotic: { text: "text-rose-400", border: "border-rose-400/45", glow: "from-rose-500/25", dot: "bg-rose-400" },
};

export const NO_RARITY = { text: "text-muted-foreground", border: "border-border", glow: "from-muted", dot: "bg-muted-foreground" };
