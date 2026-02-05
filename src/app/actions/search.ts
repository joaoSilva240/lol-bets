"use server";

import { getAccountByRiotId, getSummonerByPuuid, getProfileIconUrl, getRecentMatches, getMatchSummary, type MatchSummary } from "@/lib/riot-api";
import { getActiveMatchAction, type CustomMatch } from "@/app/actions/betting";

export interface SearchResult {
    puuid: string;
    gameName: string;
    tagLine: string;
    level: number;
    iconUrl: string;
    recentMatches: MatchSummary[];
    activeMatch?: CustomMatch; // P2P Betting Match
}

export async function searchPlayerAction(query: string): Promise<{ success: boolean; data?: SearchResult; error?: string }> {
    if (!query.includes("#")) {
        return { success: false, error: "Please include the tag line (e.g., Name#Tag)" };
    }

    const [gameName, tagLine] = query.split("#");

    if (!gameName || !tagLine) {
        return { success: false, error: "Invalid Riot ID format" };
    }

    try {
        console.log(`[Search] Searching for ${gameName}#${tagLine}...`);

        // 1. Get Account (PUUID)
        const account = await getAccountByRiotId(gameName, tagLine);
        console.log(`[Search] Account found: ${account.puuid.substring(0, 10)}...`);

        // 2. Parallel Fetch: Summoner Info + Recent Matches IDs + Active Betting Match
        const [summoner, matchIds, activeMatchRes] = await Promise.all([
            getSummonerByPuuid(account.puuid),
            getRecentMatches(account.puuid, 5), // Fetch last 5 matches
            getActiveMatchAction(account.puuid) // Check DB for P2P match
        ]);

        console.log(`[Search] Summoner Level: ${summoner.summonerLevel}, Matches Found: ${matchIds.length}`);

        // 3. Parallel Fetch: Match Details (Summaries)
        // We limit to 3 matches details to avoid hitting rate limits too hard/fast
        const recentMatches = await Promise.all(
            matchIds.slice(0, 3).map(id => getMatchSummary(id, account.puuid))
        );

        return {
            success: true,
            data: {
                puuid: account.puuid,
                gameName: account.gameName,
                tagLine: account.tagLine,
                level: summoner.summonerLevel,
                iconUrl: getProfileIconUrl(summoner.profileIconId),
                recentMatches: recentMatches,
                activeMatch: activeMatchRes.data,
            },
        };
    } catch (error: any) {
        console.error("[Search] Error details:", error);
        return {
            success: false,
            error: error.message || "Player not found or API error"
        };
    }
}
