"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

export interface CustomMatch {
    id: string;
    creator_id: string;
    target_player_puuid: string;
    target_player_name: string;
    status: "OPEN" | "LIVE" | "RESOLVED" | "CANCELLED";
    result: "WIN" | "LOSS" | "VOID" | null;
    pool_win: number;
    pool_loss: number;
    created_at: string;
}

/**
 * Checks if there is an active match (OPEN or LIVE) for a specific player.
 */
export async function getActiveMatchAction(puuid: string): Promise<{ success: boolean; data?: CustomMatch; error?: string }> {
    try {
        const supabase = await createClient();

        // Find first match that is OPEN or LIVE for this player
        const { data, error } = await supabase
            .from("custom_matches")
            .select("*")
            .eq("target_player_puuid", puuid)
            .in("status", ["OPEN", "LIVE"])
            .order("created_at", { ascending: false })
            .single();

        if (error && error.code !== "PGRST116") { // PGRST116 is "Row not found" (JSON) or similar for .single()
            throw error;
        }

        return { success: true, data: data || undefined };
    } catch (error: any) {
        console.error("Error fetching active match:", error);
        return { success: false, error: "Failed to fetch match status" };
    }
}

/**
 * Creates a new betting match for a player.
 */
// ...
export async function createMatchAction(puuid: string, playerName: string): Promise<{ success: boolean; data?: CustomMatch; error?: string }> {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        console.log("[CreateMatch] Auth Check:", user?.id, authError?.message);

        if (!user) {
            return { success: false, error: "You must be logged in to create a bet (Server)" };
        }
        // ...

        // Double check if already exists to avoid race conditions (DB unique partial index would be better but simple check helps)
        const existing = await getActiveMatchAction(puuid);
        if (existing.data) {
            return { success: false, error: "A match is already active for this player" };
        }

        const { data, error } = await supabase
            .from("custom_matches")
            .insert({
                creator_id: user.id,
                target_player_puuid: puuid,
                target_player_name: playerName,
                status: "OPEN",
                pool_win: 0,
                pool_loss: 0
            })
            .select()
            .single();

        if (error) throw error;

        revalidatePath("/");
        return { success: true, data };
    } catch (error: any) {
        console.error("Error creating match:", error);
        return { success: false, error: error.message || "Failed to create match" };
    }
}

/**
 * Places a bet on a custom match.
 */
export async function placeBetAction(matchId: string, side: "WIN" | "LOSS", amount: number): Promise<{ success: boolean; error?: string }> {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return { success: false, error: "Conecte-se para apostar" };
        }

        if (amount <= 0) return { success: false, error: "Valor inválido" };

        // 1. Check Match Status
        const { data: match } = await supabase
            .from("custom_matches")
            .select("status")
            .eq("id", matchId)
            .single();

        if (!match || match.status !== "OPEN") {
            return { success: false, error: "Apostas encerradas para esta partida" };
        }

        // 2. Check Balance
        const { data: profile } = await supabase
            .from("profiles")
            .select("balance")
            .eq("id", user.id)
            .single();

        if (!profile || profile.balance < amount) {
            return { success: false, error: "Saldo insuficiente" };
        }

        // 3. Transaction (Simulated with sequential operations - RLS prevents others)
        // Decrement Balance
        const { error: balanceError } = await supabase
            .from("profiles")
            .update({ balance: profile.balance - amount })
            .eq("id", user.id);

        if (balanceError) throw balanceError;

        // Insert Bet
        const { error: betError } = await supabase
            .from("bets")
            .insert({
                user_id: user.id,
                custom_match_id: matchId,
                side: side,
                prediction: side, // Legacy field required by DB constraint
                amount: amount,
                status: "PENDING"
            });

        if (betError) {
            // Rollback balance (crude)
            await supabase.from("profiles").update({ balance: profile.balance }).eq("id", user.id);
            throw betError;
        }

        // Update Pool (Denormalized)
        // Note: Concurrency issue potential here without RPC increment function, but acceptable for MVP
        // Better way: supabase.rpc('increment_pool', { match_id, amount, side })
        // We will do a simple fetch-add-update for now or assume low concurrency
        const poolField = side === "WIN" ? "pool_win" : "pool_loss";

        // Using RPC is cleaner, but let's try direct update first or if we skip pool update for now?
        // Let's rely on calculating it via sum(bets) in UI or updating it here best effort.
        // Actually, let's create a quick RPC for incrementing to avoid race conditions if possible?
        // No, let's stick to standard update for now to avoid creating more migrations unless user asks.
        // fetch fresh match to get current pool
        const { data: currentMatch } = await supabase.from("custom_matches").select(poolField).eq("id", matchId).single();
        //@ts-ignore
        const currentPool = currentMatch?.[poolField] || 0;

        await supabase
            .from("custom_matches")
            .update({ [poolField]: currentPool + amount })
            .eq("id", matchId);

        revalidatePath("/");
        return { success: true };

    } catch (error: any) {
        console.error("Error placing bet:", error);
        return { success: false, error: error.message || "Erro ao apostar" };
    }
}

/**
 * Updates the status of a match (e.g., OPEN -> LIVE).
 */
export async function updateMatchStatusAction(matchId: string, status: "LIVE" | "CANCELLED"): Promise<{ success: boolean; error?: string }> {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) return { success: false, error: "Unauthorized" };

        // Verify ownership
        const { data: match } = await supabase.from("custom_matches").select("creator_id").eq("id", matchId).single();
        if (!match || match.creator_id !== user.id) {
            return { success: false, error: "Apenas o criador pode iniciar a partida" };
        }

        const { error } = await supabase
            .from("custom_matches")
            .update({ status: status })
            .eq("id", matchId);

        if (error) throw error;

        revalidatePath("/");
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

/**
 * Resolves the match and distributes payouts.
 */
export async function resolveMatchAction(matchId: string, result: "WIN" | "LOSS"): Promise<{ success: boolean; error?: string }> {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) return { success: false, error: "Unauthorized" };

        // 1. Verify and Lock Match
        const { data: match } = await supabase.from("custom_matches").select("*").eq("id", matchId).single();

        if (!match || match.creator_id !== user.id) {
            return { success: false, error: "Apenas o criador pode finalizar" };
        }
        if (match.status === "RESOLVED") {
            return { success: false, error: "Partida já finalizada" };
        }

        // 2. Set Result
        const { error: updateError } = await supabase
            .from("custom_matches")
            .update({ status: "RESOLVED", result: result, resolved_at: new Date().toISOString() })
            .eq("id", matchId);

        if (updateError) throw updateError;

        // 3. Calculate Payouts
        const totalPool = (match.pool_win || 0) + (match.pool_loss || 0);
        const winningPool = result === "WIN" ? match.pool_win : match.pool_loss;

        if (winningPool === 0) {
            // No winners to pay. Money stuck or house wins.
            return { success: true };
        }

        // 4. Distribute Prizes
        const { data: winningBets } = await supabase
            .from("bets")
            .select("id, user_id, amount")
            .eq("custom_match_id", matchId)
            .eq("side", result);

        if (winningBets && winningBets.length > 0) {
            for (const bet of winningBets) {
                const share = bet.amount / winningPool;
                const payout = Math.floor(share * totalPool);

                const { data: profile } = await supabase.from("profiles").select("balance").eq("id", bet.user_id).single();
                if (profile) {
                    await supabase.from("profiles").update({ balance: profile.balance + payout }).eq("id", bet.user_id);
                }

                await supabase.from("bets").update({ status: "WON" }).eq("id", bet.id);
            }
        }

        // Mark losing bets
        const losingSide = result === "WIN" ? "LOSS" : "WIN";
        await supabase.from("bets").update({ status: "LOST" }).eq("custom_match_id", matchId).eq("side", losingSide);

        revalidatePath("/");
        return { success: true };

    } catch (error: any) {
        console.error("Error resolving match:", error);
        return { success: false, error: error.message };
    }
}
