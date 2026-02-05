"use client";

import { useState } from "react";
import { Search, Wallet, Loader2, Trophy, Skull, Sword, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { searchPlayerAction, type SearchResult } from "@/app/actions/search";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { getChampionSplashUrl } from "@/lib/riot-api";

export default function Home() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [betAmount, setBetAmount] = useState([100]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    // Não limpa o resultado anterior imediatamente para efeito visual, ou limpa se preferir UX
    // setResult(null); 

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

  // Define background image based on last played champion
  const bgImage = result?.recentMatches?.[0]?.championName
    ? `url(${getChampionSplashUrl(result.recentMatches[0].championName)})`
    : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground overflow-hidden">
      {/* Compact Header with Search */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md border-b border-border z-50 px-4 flex items-center justify-between gap-4">
        {/* Logo / Title */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-xl hidden sm:inline-block">LOL BETS</span>
        </div>

        {/* Centered Search Bar */}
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

        {/* Wallet */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex flex-col items-end mr-1">
            <span className="text-[10px] text-muted-foreground font-bold tracking-wider uppercase">Saldo</span>
            <span className="text-sm font-bold font-mono leading-none">24,500 <span className="text-[10px] text-primary">PTS</span></span>
          </div>
          <div className="bg-secondary p-2 rounded-full">
            <Wallet className="w-5 h-5 text-primary" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-20 pb-6 px-4 flex items-center justify-center overflow-y-auto w-full">

        {/* Placeholder State */}
        {!result && !loading && !error && (
          <div className="text-center space-y-4 max-w-md animate-in fade-in zoom-in-95 duration-500">
            <div className="w-20 h-20 bg-secondary/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-10 h-10 text-muted-foreground/40" />
            </div>
            <h2 className="text-2xl font-bold text-muted-foreground">Encontre seu alvo</h2>
            <p className="text-sm text-muted-foreground/60">
              Digite o Riot ID acima para ver o histórico e apostar na próxima partida.
            </p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center text-destructive animate-in shake">
            <Skull className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="font-bold">{error}</p>
          </div>
        )}

        {/* Dashboard Grid - Compact Layout */}
        {result && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full max-w-5xl h-full max-h-[80vh]">

            {/* 1. Player Card (Left - 4 cols) */}
            <Card className="lg:col-span-4 border-none bg-card shadow-2xl overflow-hidden flex flex-col relative h-full">
              {/* Background Image behind Avatar */}
              <div
                className="absolute inset-0 z-0 opacity-40 bg-cover bg-center transition-all duration-1000"
                style={{ backgroundImage: bgImage }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/90 to-card/40" />
              </div>

              <CardContent className="pt-8 relative z-10 px-5 flex-1 flex flex-col items-center">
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

                {/* Betting Widget - Compact */}
                <div className="w-full bg-secondary/10 backdrop-blur-md rounded-xl p-4 border border-white/5 mt-auto space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase text-muted-foreground">Valor Aposta</span>
                    <span className="text-lg font-black font-mono text-primary">{betAmount}</span>
                  </div>
                  <Slider
                    defaultValue={[100]}
                    max={1000}
                    step={50}
                    className="cursor-pointer py-1"
                    onValueChange={setBetAmount}
                  />

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button className="py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold uppercase text-xs tracking-wider shadow-lg flex items-center justify-center gap-1.5 transition-all active:scale-95">
                      <Trophy className="w-3.5 h-3.5" />
                      Vitória
                    </button>
                    <button className="py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold uppercase text-xs tracking-wider shadow-lg flex items-center justify-center gap-1.5 transition-all active:scale-95">
                      <Skull className="w-3.5 h-3.5" />
                      Derrota
                    </button>
                  </div>
                  <p className="text-[10px] text-center text-muted-foreground opacity-70">
                    Retorno: <span className="font-bold text-foreground">{betAmount[0] * 2} PTS</span> (2.0x)
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* 2. Match History (Right - 8 cols) */}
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
                        {/* Status Indicator Bar */}
                        <div className={`w-1 h-10 rounded-full ${match.win ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.3)]'}`} />

                        {/* Champion Icon (Avatar Fallback for now) */}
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
