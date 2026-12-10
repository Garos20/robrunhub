export type SteamPlayer = {
  steam_id: string;
  persona_name: string;
  avatar_url: string | null;
  profile_url: string | null;
  account_created_at: string | null;
  playtime_minutes: number | null;
  playtime_2weeks_minutes: number | null;
  is_public: boolean;
  source: "search" | "friend";
  first_seen_at: string;
  last_checked_at: string;
};

export type PlaytimeSnapshot = { recorded_on: string; playtime_minutes: number };

export const RANKING_PAGE_SIZE = 100;
