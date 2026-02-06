"use client";

import { useState, useEffect } from "react";
import { Search, Wallet, Loader2, Trophy, Skull, Sword, PlayCircle, Gavel, AlertCircle, LogOut } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { searchPlayerAction, type SearchResult } from "@/app/actions/search";
import { createMatchAction, placeBetAction, updateMatchStatusAction, resolveMatchAction } from "@/app/actions/betting";
import { getUserBalanceAction, getBetHistoryAction, getUserBetHistoryAction, type BetHistoryItem, type UserBetHistory } from "@/app/actions/user";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { getChampionSplashUrl } from "@/lib/riot-api";
import { createClient } from "@/utils/supabase/client";

export default function Home() {
    const [query, setQuery] = useState("");
    const [result, setResult] = useState<SearchResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [betAmount, setBetAmount] = useState([100]);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [userBalance, setUserBalance] = useState<number>(0);
    const [betHistory, setBetHistory] = useState<BetHistoryItem[]>([]);
    const [userBetHistory, setUserBetHistory] = useState<UserBetHistory[]>([]);

    useEffect(() => {
        const supabase = createClient();
        supabase.auth.getUser().then(({ data }) => {
            if (data.user) setCurrentUserId(data.user.id);
        });
        // Fetch user balance
        getUserBalanceAction().then(({ balance }) => {
            if (balance !== null) setUserBalance(balance);
        });
        // Fetch permanent bet history
        getUserBetHistoryAction().then(({ data }) => {
            if (data) setUserBetHistory(data);
        });
    }, []);

    async function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        if (!query.trim()) return;

        setLoading(true);
        setError("");

        try {
            const res = await searchPlayerAction(query);
            if (res.success && res.data) {
                setResult(res.data);
            } else {
                setError(res.error || "Jogador não encontrado");
                setResult(null);
            }
        } catch (err) {
            setError("Erro inesperado");
            setResult(null);
        } finally {
            setLoading(false);
        }
    }

    // Actions
    async function handleCreateMatch() {
        if (!result) return;
        setActionLoading(true);
        const res = await createMatchAction(result.puuid, result.gameName);
        if (res.success && res.data) {
            // Optimistic Update can be complex, re-search is safer for MVP
            handleSearch({ preventDefault: () => { } } as any);
        } else {
            alert(res.error);
        }
        setActionLoading(false);
    }

    async function handlePlaceBet(side: "WIN" | "LOSS") {
        if (!result?.activeMatch) return;
        setActionLoading(true);
        const res = await placeBetAction(result.activeMatch.id, side, betAmount[0]);
        if (res.success) {
            alert("Aposta realizada com sucesso!");
            // Refresh balance after bet
            getUserBalanceAction().then(({ balance }) => {
                if (balance !== null) setUserBalance(balance);
            });
            handleSearch({ preventDefault: () => { } } as any);
        } else {
            alert(res.error);
        }
        setActionLoading(false);
    }

    async function handleUpdateStatus(status: "LIVE" | "CANCELLED") {
        if (!result?.activeMatch) return;
        if (!confirm("Tem certeza? Essa ação não pode ser desfeita.")) return;
        setActionLoading(true);
        const res = await updateMatchStatusAction(result.activeMatch.id, status);
        if (res.success) {
            handleSearch({ preventDefault: () => { } } as any);
        } else {
            alert(res.error);
        }
        setActionLoading(false);
    }

    async function handleResolve(outcome: "WIN" | "LOSS") {
        if (!result?.activeMatch) return;
        if (!confirm(`Confirmar resultado: ${outcome === "WIN" ? "VITÓRIA" : "DERROTA"}? Pontos serão distribuídos.`)) return;
        setActionLoading(true);
        const matchId = result.activeMatch.id;
        const res = await resolveMatchAction(matchId, outcome);
        if (res.success) {
            alert("Partida finalizada e pagamentos distribuídos!");
            // Refresh balance after payout
            getUserBalanceAction().then(({ balance }) => {
                if (balance !== null) setUserBalance(balance);
            });
            // Fetch bet history for resolved match (temp display)
            getBetHistoryAction(matchId).then(({ data }) => {
                if (data) setBetHistory(data);
            });
            // Refresh permanent bet history
            getUserBetHistoryAction().then(({ data }) => {
                if (data) setUserBetHistory(data);
            });
            handleSearch({ preventDefault: () => { } } as any);
        } else {
            alert(res.error);
        }
        setActionLoading(false);
    }

    async function handleLogout() {
        const supabase = createClient();
        await supabase.auth.signOut();
        window.location.href = "/";
    }

    const bgImage = result?.recentMatches?.[0]?.championName
        ? `url(${getChampionSplashUrl(result.recentMatches[0].championName)})`
        : undefined;

    const activeMatch = result?.activeMatch;
    const isCreator = activeMatch?.creator_id === currentUserId;

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground overflow-hidden">
            {/* Compact Header with Search */}
            <header className="fixed top-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md border-b border-border z-50 px-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 shrink-0">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                        <Trophy className="w-5 h-5 text-white" />
                    </div>
                    <span className="font-display font-bold text-xl hidden sm:inline-block">LOL BETS</span>
                </div>

                <form onSubmit={handleSearch} className="flex-1 max-w-lg relative">
                    <Input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Buscar Jogador (ex: Faker#T1)"
                        className="h-10 pl-10 pr-4 bg-secondary/50 border-transparent focus-visible:ring-primary rounded-full text-sm placeholder:text-muted-foreground/50 transition-all focus:bg-secondary focus:w-full"
                    />
                    <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-muted-foreground" />
                    {loading && <Loader2 className="absolute right-3.5 top-2.5 w-4 h-4 animate-spin text-primary" />}
                </form>

                <div className="flex items-center gap-3 shrink-0">
                    <div className="flex flex-col items-end mr-1">
                        <span className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">Saldo</span>
                        <span className="text-sm font-bold font-mono leading-none">{userBalance.toLocaleString('pt-BR')} <span className="text-[10px] text-primary">PTS</span></span>
                    </div>
                    <div className="bg-secondary p-2 rounded-full">
                        <Wallet className="w-5 h-5 text-primary" />
                    </div>
                    <button
                        onClick={handleLogout}
                        className="bg-rose-500/20 hover:bg-rose-500 p-2 rounded-full transition-all group"
                        title="Sair"
                    >
                        <LogOut className="w-5 h-5 text-rose-400 group-hover:text-white" />
                    </button>
                </div>
            </header>

            <main className="flex-1 pt-20 pb-6 px-4 flex items-center justify-center overflow-y-auto w-full">

                {!result && !loading && !error && (
                    <div className="w-full max-w-2xl space-y-6 animate-in fade-in zoom-in-95 duration-500">


                        {/* Permanent Bet History */}
                        {userBetHistory.length > 0 && (
                            <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-4 space-y-3">
                                <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                                    <Gavel className="w-4 h-4 text-primary" />
                                    <h3 className="text-sm font-bold uppercase text-muted-foreground">Seu Histórico de Apostas</h3>
                                </div>
                                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                    {userBetHistory.map((bet) => (
                                        <div
                                            key={bet.id}
                                            className={`flex items-center justify-between p-3 rounded-lg text-sm ${bet.status === 'WON' ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-rose-500/10 border border-rose-500/20'}`}
                                        >
                                            <div className="flex items-center gap-3">
                                                {bet.status === 'WON' ? (
                                                    <Trophy className="w-5 h-5 text-emerald-400" />
                                                ) : (
                                                    <Skull className="w-5 h-5 text-rose-400" />
                                                )}
                                                <div>
                                                    <span className="font-bold text-white">{bet.target_player_name}</span>
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <span>Apostou em: {bet.side === 'WIN' ? 'Vitória' : 'Derrota'}</span>
                                                        <span className="w-1 h-1 bg-muted-foreground rounded-full" />
                                                        <span>Resultado: {bet.result === 'WIN' ? 'Vitória' : 'Derrota'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <span className={`font-bold font-mono text-lg ${bet.status === 'WON' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                    {bet.status === 'WON' ? '+' : '-'}{bet.status === 'WON' ? bet.payout : bet.amount}
                                                </span>
                                                <div className="text-[10px] text-muted-foreground">PTS</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {error && (
                    <div className="text-center text-destructive animate-in shake">
                        <Skull className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p className="font-bold">{error}</p>
                    </div>
                )}

                {result && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full max-w-6xl h-full max-h-[85vh]">

                        {/* 1. Player Card (Left - 4 cols) */}
                        <Card className="lg:col-span-4 border-none bg-card shadow-2xl overflow-hidden flex flex-col relative h-full">
                            <div
                                className="absolute inset-0 z-0 opacity-40 bg-cover bg-center transition-all duration-1000"
                                style={{ backgroundImage: bgImage }}
                            >
                                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/90 to-card/40" />
                            </div>

                            <CardContent className="pt-8 relative z-10 px-5 flex-1 flex flex-col items-center overflow-y-auto no-scrollbar">
                                <div className="relative mb-3">
                                    <Avatar className="w-24 h-24 border-4 border-card shadow-2xl ring-2 ring-primary/20">
                                        <AvatarImage src={result.iconUrl} alt={result.gameName} />
                                        <AvatarFallback className="bg-secondary text-2xl font-bold">{result.gameName[0]}</AvatarFallback>
                                    </Avatar>
                                    <Badge className="absolute -bottom-2 -right-2 bg-primary text-white border-2 border-card px-2 py-0.5 text-[10px] font-bold rounded-full shadow-lg">
                                        NÍVEL {result.level}
                                    </Badge>
                                </div>

                                <div className="text-center space-y-0.5 mb-6">
                                    <h3 className="text-2xl font-black font-display uppercase tracking-tight flex items-center gap-1.5 justify-center">
                                        {result.gameName}
                                        <span className="text-muted-foreground font-sans text-sm font-bold opacity-60">#{result.tagLine}</span>
                                    </h3>
                                    <p className="text-xs text-muted-foreground font-mono bg-black/20 px-2 py-0.5 rounded-full inline-block backdrop-blur-md">
                                        BR1 Region
                                    </p>
                                </div>

                                {/* DYNAMIC BETTING WIDGET */}
                                <div className="w-full mt-auto space-y-3">

                                    {/* STATE 0: No Active Match */}
                                    {!activeMatch && (
                                        <div className="bg-secondary/10 backdrop-blur-md rounded-xl p-5 border border-white/5 text-center">
                                            <h4 className="font-bold text-lg mb-2">Sem Apostas Ativas</h4>
                                            <p className="text-xs text-muted-foreground mb-4">Seja o Banco: Inicie uma rodada de apostas para este jogador.</p>
                                            <button
                                                onClick={handleCreateMatch}
                                                disabled={actionLoading}
                                                className="w-full py-3 bg-primary text-white rounded-lg font-bold uppercase text-sm shadow-lg hover:bg-primary/90 transition-all active:scale-95 disabled:opacity-50"
                                            >
                                                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Iniciar Rodada de Apostas"}
                                            </button>
                                        </div>
                                    )}

                                    {/* STATE 1: OPEN - Place Bets */}
                                    {activeMatch?.status === "OPEN" && (
                                        <div className="bg-secondary/10 backdrop-blur-md rounded-xl p-5 border border-white/5 space-y-4 animate-in fade-in slide-in-from-bottom-4">
                                            <div className="flex items-center justify-between pb-2 border-b border-white/5">
                                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 animate-pulse">APOSTAS ABERTAS</Badge>
                                                {isCreator && <Badge className="bg-yellow-500/10 text-yellow-500">ADMIN</Badge>}
                                            </div>

                                            <div>
                                                <div className="flex justify-between text-xs font-mono mb-2">
                                                    <span className="text-emerald-400">WIN POOL: {activeMatch.pool_win}</span>
                                                    <span className="text-rose-400">LOSS POOL: {activeMatch.pool_loss}</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden flex">
                                                    <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${(activeMatch.pool_win / ((activeMatch.pool_win + activeMatch.pool_loss) || 1)) * 100}%` }} />
                                                    <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${(activeMatch.pool_loss / ((activeMatch.pool_win + activeMatch.pool_loss) || 1)) * 100}%` }} />
                                                </div>
                                            </div>

                                            <div className="space-y-3 pt-2">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-xs font-bold uppercase text-muted-foreground">Valor</span>
                                                    <span className="text-lg font-black font-mono text-primary">{betAmount}</span>
                                                </div>
                                                <Slider defaultValue={[100]} max={1000} step={50} className="py-1" onValueChange={setBetAmount} />

                                                <div className="grid grid-cols-2 gap-2">
                                                    <button onClick={() => handlePlaceBet("WIN")} disabled={actionLoading} className="py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold uppercase text-xs shadow-lg flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50">
                                                        <Trophy className="w-3.5 h-3.5" /> Vitória
                                                    </button>
                                                    <button onClick={() => handlePlaceBet("LOSS")} disabled={actionLoading} className="py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold uppercase text-xs shadow-lg flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50">
                                                        <Skull className="w-3.5 h-3.5" /> Derrota
                                                    </button>
                                                </div>
                                            </div>

                                            {isCreator && (
                                                <div className="pt-4 border-t border-white/5">
                                                    <p className="text-[10px] text-muted-foreground mb-2 text-center">Painel do Admin</p>
                                                    <button onClick={() => handleUpdateStatus("LIVE")} disabled={actionLoading} className="w-full py-2 bg-zinc-100 text-zinc-900 hover:bg-white rounded-lg font-bold text-xs uppercase flex items-center justify-center gap-2 transition-all">
                                                        <PlayCircle className="w-4 h-4" /> Fechar Apostas e Iniciar
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* STATE 2: LIVE - Game in Progress */}
                                    {activeMatch?.status === "LIVE" && (
                                        <div className="bg-secondary/10 backdrop-blur-md rounded-xl p-5 border border-yellow-500/20 space-y-4 animate-in fade-in">
                                            <div className="text-center py-4">
                                                <Badge className="bg-yellow-500 text-black font-bold mb-3 animate-pulse">EM ANDAMENTO</Badge>
                                                <p className="text-sm font-bold">As apostas estão fechadas.</p>
                                                <p className="text-xs text-muted-foreground">Aguardando resultado do Oráculo.</p>
                                            </div>

                                            {isCreator && (
                                                <div className="pt-2 border-t border-white/5 space-y-2">
                                                    <p className="text-[10px] text-muted-foreground text-center">Finalizar Partida (Admin)</p>
                                                    <button onClick={() => handleResolve("WIN")} className="w-full py-2 bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-600 text-emerald-100 rounded-lg font-bold text-xs uppercase transition-all">
                                                        Definir Vitória
                                                    </button>
                                                    <button onClick={() => handleResolve("LOSS")} className="w-full py-2 bg-rose-600/20 hover:bg-rose-600 border border-rose-600 text-rose-100 rounded-lg font-bold text-xs uppercase transition-all">
                                                        Definir Derrota
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* BET HISTORY SECTION */}
                                    {betHistory.length > 0 && (
                                        <div className="bg-secondary/10 backdrop-blur-md rounded-xl p-4 border border-white/5 space-y-3 animate-in fade-in slide-in-from-bottom-4">
                                            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                                                <Gavel className="w-4 h-4 text-primary" />
                                                <h4 className="text-xs font-bold uppercase text-muted-foreground">Histórico da Última Partida</h4>
                                            </div>
                                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                                {betHistory.map((bet) => (
                                                    <div key={bet.id} className={`flex items-center justify-between p-2 rounded-lg text-xs ${bet.status === 'WON' ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-rose-500/10 border border-rose-500/20'}`}>
                                                        <div className="flex items-center gap-2">
                                                            {bet.status === 'WON' ? <Trophy className="w-3.5 h-3.5 text-emerald-400" /> : <Skull className="w-3.5 h-3.5 text-rose-400" />}
                                                            <span className="font-mono text-muted-foreground">{bet.user_email}</span>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            <Badge variant="outline" className={`text-[10px] ${bet.side === 'WIN' ? 'border-emerald-500/30 text-emerald-400' : 'border-rose-500/30 text-rose-400'}`}>
                                                                {bet.side === 'WIN' ? 'VITÓRIA' : 'DERROTA'}
                                                            </Badge>
                                                            <span className={`font-bold font-mono ${bet.status === 'WON' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                                {bet.status === 'WON' ? '+' : '-'}{bet.status === 'WON' ? bet.payout : bet.amount}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                </div>
                            </CardContent>
                        </Card>

                        {/* 2. Match History (Right - 8 cols) - Mantido igual */}
                        <div className="lg:col-span-8 flex flex-col gap-3 h-full overflow-hidden">
                            <div className="flex items-center gap-2 px-1 pb-1 border-b border-border/50">
                                <Sword className="w-4 h-4 text-primary" />
                                <h3 className="text-sm font-bold uppercase tracking-tight">Últimas Partidas</h3>
                            </div>

                            <div className="flex-1 overflow-y-auto pr-2 space-y-2 no-scrollbar">
                                {result.recentMatches?.length > 0 ? (
                                    result.recentMatches.map((match) => (
                                        <div key={match.matchId} className="group bg-card/50 border border-border/30 hover:border-primary/30 hover:bg-secondary/20 transition-all rounded-lg p-3 flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-1 h-10 rounded-full ${match.win ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.3)]'}`} />
                                                <div className="w-10 h-10 rounded-md overflow-hidden bg-black relative shrink-0">
                                                    <img
                                                        src={`https://ddragon.leagueoflegends.com/cdn/14.1.1/img/champion/${match.championName.replace(/[^a-zA-Z0-9]/g, "")}.png`}
                                                        alt={match.championName}
                                                        className="w-full h-full object-cover scale-110"
                                                        onError={(e) => { e.currentTarget.src = "https://ddragon.leagueoflegends.com/cdn/14.1.1/img/profileicon/29.png" }}
                                                    />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-bold text-sm leading-none">{match.championName}</h4>
                                                        <span className={`text-[10px] font-bold uppercase px-1.5 rounded-sm ${match.win ? 'text-emerald-400 bg-emerald-400/10' : 'text-rose-400 bg-rose-400/10'}`}>
                                                            {match.win ? "Vitória" : "Derrota"}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                                        <span className="font-mono text-foreground/80">{match.kda}</span>
                                                        <span className="w-0.5 h-0.5 bg-zinc-600 rounded-full" />
                                                        <span>{match.gameMode}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <span className="text-[10px] text-muted-foreground block mb-0.5 capitalize">
                                                    {formatDistanceToNow(match.gameEndTimestamp, { addSuffix: true, locale: ptBR })}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="h-20 flex items-center justify-center text-sm text-muted-foreground bg-secondary/10 rounded-lg border border-dashed border-border">
                                        Nenhuma partida recente encontrada.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
}
