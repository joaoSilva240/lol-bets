/**
 * Riot Games API Wrapper
 * Handles all interactions with Riot's API endpoints
 */

const RIOT_API_KEY = process.env.RIOT_API_KEY!;

const REGIONS = {
    americas: "americas.api.riotgames.com",
    br1: "br1.api.riotgames.com",
} as const;

export interface RiotAccount {
    puuid: string;
    gameName: string;
    tagLine: string;
}

export interface Summoner {
    id: string;
    accountId: string;
    puuid: string;
    profileIconId: number;
    summonerLevel: number;
}

export interface MatchParticipant {
    puuid: string;
    summonerName: string;
    championName: string;
    kills: number;
    deaths: number;
    assists: number;
    win: boolean;
}

export interface MatchInfo {
    matchId: string;
    gameMode: string;
    gameDuration: number;
    gameEndTimestamp: number;
    participants: MatchParticipant[];
}

/**
 * Get account info by Riot ID (gameName#tagLine)
 */
export async function getAccountByRiotId(
    gameName: string,
    tagLine: string
): Promise<RiotAccount> {
    const res = await fetch(
        `https://${REGIONS.americas}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`,
        {
            headers: { "X-Riot-Token": RIOT_API_KEY },
            next: { revalidate: 3600 }, // Cache 1 hour
        }
    );

    if (!res.ok) {
        if (res.status === 404) {
            throw new Error("Player not found");
        }
        throw new Error(`Riot API error: ${res.status}`);
    }

    return res.json();
}

/**
 * Get summoner info by PUUID
 */
export async function getSummonerByPuuid(puuid: string): Promise<Summoner> {
    const res = await fetch(
        `https://${REGIONS.br1}/lol/summoner/v4/summoners/by-puuid/${puuid}`,
        {
            headers: { "X-Riot-Token": RIOT_API_KEY },
            next: { revalidate: 3600 }, // Cache 1 hour
        }
    );

    if (!res.ok) {
        throw new Error(`Riot API error: ${res.status}`);
    }

    return res.json();
}

/**
 * Get recent match IDs for a player
 */
export async function getRecentMatches(
    puuid: string,
    count = 5
): Promise<string[]> {
    const res = await fetch(
        `https://${REGIONS.americas}/lol/match/v5/matches/by-puuid/${puuid}/ids?count=${count}`,
        {
            headers: { "X-Riot-Token": RIOT_API_KEY },
            next: { revalidate: 300 }, // Cache 5 min
        }
    );

    if (!res.ok) {
        throw new Error(`Riot API error: ${res.status}`);
    }

    return res.json();
}

/**
 * Get match details by match ID
 */
export async function getMatchDetails(matchId: string): Promise<MatchInfo> {
    const res = await fetch(
        `https://${REGIONS.americas}/lol/match/v5/matches/${matchId}`,
        {
            headers: { "X-Riot-Token": RIOT_API_KEY },
            next: { revalidate: 86400 }, // Cache 24h (match data doesn't change)
        }
    );

    if (!res.ok) {
        throw new Error(`Riot API error: ${res.status}`);
    }

    const data = await res.json();

    return {
        matchId: data.metadata.matchId,
        gameMode: data.info.gameMode,
        gameDuration: data.info.gameDuration,
        gameEndTimestamp: data.info.gameEndTimestamp,
        participants: data.info.participants.map((p: Record<string, unknown>) => ({
            puuid: p.puuid,
            summonerName: p.summonerName,
            championName: p.championName,
            kills: p.kills,
            deaths: p.deaths,
            assists: p.assists,
            win: p.win,
        })),
    };
}

/**
 * Check if a player won a specific match
 */
export async function didPlayerWin(
    matchId: string,
    puuid: string
): Promise<boolean> {
    const match = await getMatchDetails(matchId);
    const player = match.participants.find((p) => p.puuid === puuid);

    if (!player) {
        throw new Error("Player not found in match");
    }

    return player.win;
}

/**
 * Get Data Dragon CDN URL for profile icons
 */
export function getProfileIconUrl(iconId: number, version = "14.1.1"): string {
    return `https://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/${iconId}.png`;
}

/**
 * Get Champion Splash Art URL (Loading Screen format for better fit)
 */
export function getChampionSplashUrl(championName: string): string {
    // Handle odd cases or empty
    if (!championName) return "";
    // DDragon requires capitalized Name, spaces removed usually, but let's try raw first or standard mapping
    // Real implementation needs a champion ID mapping, but name often works for simple cases
    // Fiddlesticks -> Fiddlesticks_0
    const normalized = championName.replace(/[^a-zA-Z0-9]/g, "");
    return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${normalized}_0.jpg`;
}

export interface MatchSummary {
    matchId: string;
    championName: string;
    win: boolean;
    kda: string;
    gameMode: string;
    gameEndTimestamp: number;
}

/**
 * Get summary of a match for a specific player
 */
export async function getMatchSummary(
    matchId: string,
    puuid: string
): Promise<MatchSummary> {
    const match = await getMatchDetails(matchId);
    const player = match.participants.find((p) => p.puuid === puuid);

    if (!player) {
        throw new Error("Player not found in match");
    }

    return {
        matchId: match.matchId,
        championName: player.championName,
        win: player.win,
        kda: `${player.kills}/${player.deaths}/${player.assists}`,
        gameMode: match.gameMode,
        gameEndTimestamp: match.gameEndTimestamp,
    };
}
