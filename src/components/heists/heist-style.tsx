import type { ComponentType } from "react";
import {
  BedDoubleIcon,
  CoffeeIcon,
  CpuIcon,
  CreditCardIcon,
  CrosshairIcon,
  DrillIcon,
  FrameIcon,
  FuelIcon,
  GemIcon,
  HouseIcon,
  IdCardIcon,
  KeyIcon,
  KeyRoundIcon,
  LandmarkIcon,
  MartiniIcon,
  PillIcon,
  RadioTowerIcon,
  ScissorsIcon,
  SirenIcon,
  type LucideProps,
} from "lucide-react";
import type { Gear, HeistTier } from "@/lib/types/game";

// Estilos de los robos compartidos por la lista, la mesa del golpe y la ficha de cada robo.

type Icon = ComponentType<LucideProps>;

export const TIER_STYLE: Record<HeistTier, { text: string }> = {
  none: { text: "text-ok" },
  mini_drill: { text: "text-primary" },
  drill: { text: "text-danger" },
};

export const GEAR_ICONS: Record<Gear, Icon> = {
  id_card: IdCardIcon,
  drill: DrillIcon,
  mini_drill: DrillIcon,
  keycard: CreditCardIcon,
  room_key: KeyIcon,
  safe_key: KeyRoundIcon,
  glass_cutter: ScissorsIcon,
  jammer: RadioTowerIcon,
};

// Icono según el tipo de sitio (se deduce del identificador del robo).
export const PLACE_ICONS: Record<string, Icon> = Object.fromEntries([
  ["bank", LandmarkIcon],
  ["police", SirenIcon],
  ["jewelry", GemIcon],
  ["cafe", CoffeeIcon],
  ["hotel", BedDoubleIcon],
  ["gallery", FrameIcon],
  ["gas", FuelIcon],
  ["pharmacy", PillIcon],
  ["gun", CrosshairIcon],
  ["electronics", CpuIcon],
  ["club", MartiniIcon],
  ["cottage", HouseIcon],
  ["mansion", HouseIcon],
] as [string, Icon][]);
export const placeKey = (slug: string) => Object.keys(PLACE_ICONS).find((k) => slug.includes(k));
