import {
  ArchiveIcon,
  BackpackIcon,
  BanknoteIcon,
  BedDoubleIcon,
  CoffeeIcon,
  ContainerIcon,
  CreditCardIcon,
  CrosshairIcon,
  DicesIcon,
  DoorClosedIcon,
  FrameIcon,
  FuelIcon,
  GemIcon,
  HammerIcon,
  HandCoinsIcon,
  HospitalIcon,
  HotelIcon,
  HouseIcon,
  LandmarkIcon,
  LogOutIcon,
  MartiniIcon,
  MonitorIcon,
  PackageIcon,
  PillIcon,
  SearchIcon,
  ShoppingBasketIcon,
  SirenIcon,
  SquareParkingIcon,
  TruckIcon,
  UsbIcon,
  ZapIcon,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import { createElement } from "react";

/** Icono de cada lugar de interés (map_pois.kind). */
const KIND_ICONS: Record<string, LucideIcon> = {
  heist_bank: LandmarkIcon,
  heist_gallery: FrameIcon,
  heist_hotel: HotelIcon,
  police_station: SirenIcon,
  shop_jeweler: GemIcon,
  shop_gun: CrosshairIcon,
  shop_armor: BackpackIcon,
  shop_electronics: MonitorIcon,
  shop_pharmacy: PillIcon,
  shop_liquor: ShoppingBasketIcon,
  shop_cafe: CoffeeIcon,
  shop_gas: FuelIcon,
  strip_club: MartiniIcon,
  house: HouseIcon,
  hotel: BedDoubleIcon,
  fence: HandCoinsIcon,
  smuggler: TruckIcon,
  hospital: HospitalIcon,
  exit: LogOutIcon,
  car_terminal: SquareParkingIcon,
  fuse_box: ZapIcon,
};

/** Icono de cada tipo de punto de botín (map_points.cls). */
const CLASS_ICONS: Record<string, LucideIcon> = {
  LootNodeView: SearchIcon,
  RandomLootView: DicesIcon,
  LootObjectView: HammerIcon,
  ContainerEntityView: ArchiveIcon,
  CashLootNodeView: BanknoteIcon,
  CumulativeChargerView: UsbIcon,
  CashWithdrawalEntityView: CreditCardIcon,
  AccessEntityView: DoorClosedIcon,
  LocationEventCargoContainerView: ContainerIcon,
};

export const kindIcon = (kind: string): LucideIcon => KIND_ICONS[kind] ?? PackageIcon;
export const classIcon = (cls: string): LucideIcon => CLASS_ICONS[cls] ?? PackageIcon;

type IconProps = Omit<LucideProps, "ref">;

/** Icono de un lugar de interés según su tipo. */
export function KindIcon({ kind, ...props }: { kind: string } & IconProps) {
  return createElement(kindIcon(kind), props);
}

/** Icono de un punto de botín según su clase. */
export function ClassIcon({ cls, ...props }: { cls: string } & IconProps) {
  return createElement(classIcon(cls), props);
}
