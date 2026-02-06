"use server";

import { createClient } from "@/utils/supabase/server";

/**
 * Fetches the current user's balance from the profiles table.
 */
export async function getUserBalanceAction(): Promise<{ balance: number | null; error?: string }> {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return { balance: null, error: "Not authenticated" };
        }

        const { data, error } = await supabase
            .from("profiles")
            .select("balance")
            .eq("id", user.id)
            .single();

        if (error) {
            console.error("[getUserBalanceAction] Error:", error.message);
            return { balance: null, error: error.message };
        }

        return { balance: data?.balance ?? 0 };
    } catch (err) {
        console.error("[getUserBalanceAction] Unexpected error:", err);
        return { balance: null, error: "Unexpected error" };
    }
}

export interface BetHistoryItem {
    id: number;
    user_email: string;
    side: "WIN" | "LOSS";
    amount: number;
    status: "WON" | "LOST" | "PENDING";
    payout: number | null;
}

/**
 * Fetches the bet history for a specific resolved match.
 */
export async function getBetHistoryAction(matchId: string): Promise<{ success: boolean; data?: BetHistoryItem[]; error?: string }> {
    try {
        const supabase = await createClient();

        // Get all bets for this match with user emails
        const { data: bets, error } = await supabase
            .from("bets")
            .select(`
                id,
                user_id,
                side,
                amount,
                status,
                payout
            `)
            .eq("custom_match_id", matchId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        if (!bets || bets.length === 0) {
            return { success: true, data: [] };
        }

        // Get user emails from auth.users (we need to use profiles or a join)
        // Since we can't directly access auth.users, we'll use the user_id and show a truncated version
        const result: BetHistoryItem[] = bets.map(bet => ({
            id: bet.id,
            user_email: `User ${bet.user_id.substring(0, 8)}...`, // Truncated ID as identifier
            side: bet.side,
            amount: bet.amount,
            status: bet.status,
            payout: bet.payout
        }));

        return { success: true, data: result };
    } catch (error: any) {
        console.error("[getBetHistoryAction] Error:", error);
        return { success: false, error: error.message };
    }
}

export interface UserBetHistory {
    id: number;
    target_player_name: string;
    side: "WIN" | "LOSS";
    amount: number;
    status: "WON" | "LOST" | "PENDING";
    payout: number | null;
    result: "WIN" | "LOSS" | null;
    resolved_at: string | null;
}

/**
 * Fetches all resolved bets for the current user (permanent history).
 */
export async function getUserBetHistoryAction(): Promise<{ success: boolean; data?: UserBetHistory[]; error?: string }> {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return { success: false, error: "Not authenticated" };
        }

        // Get all bets for this user that are resolved, with match info
        const { data: bets, error } = await supabase
            .from("bets")
            .select(`
                id,
                side,
                amount,
                status,
                payout,
                custom_match_id,
                custom_matches (
                    target_player_name,
                    result,
                    resolved_at
                )
            `)
            .eq("user_id", user.id)
            .in("status", ["WON", "LOST"])
            .order("created_at", { ascending: false })
            .limit(20);

        if (error) throw error;

        if (!bets || bets.length === 0) {
            return { success: true, data: [] };
        }

        const result: UserBetHistory[] = bets.map((bet: any) => ({
            id: bet.id,
            target_player_name: bet.custom_matches?.target_player_name || "Jogador",
            side: bet.side,
            amount: bet.amount,
            status: bet.status,
            payout: bet.payout,
            result: bet.custom_matches?.result,
            resolved_at: bet.custom_matches?.resolved_at
        }));

        return { success: true, data: result };
    } catch (error: any) {
        console.error("[getUserBetHistoryAction] Error:", error);
        return { success: false, error: error.message };
    }
}
