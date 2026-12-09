import { LoadError } from "@/components/common/load-error";
import { getPlayerSeries } from "@/lib/data/players";
import { PlayerChart } from "./player-chart";

export async function PlayerHistory() {
  const result = await getPlayerSeries();
  if (!result.ok) return <LoadError />;
  return <PlayerChart series={result.data} />;
}
