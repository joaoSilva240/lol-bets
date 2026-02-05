import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { AuthForm } from "@/components/auth-form";
import { Trophy } from "lucide-react";

export default async function LoginPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center relative overflow-hidden bg-black">
      {/* Background with Overlay */}
      <div
        className="absolute inset-0 z-0 opacity-40 bg-cover bg-center"
        style={{ backgroundImage: "url('https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Jhin_0.jpg')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent" />
      </div>

      <div className="relative z-10 w-full max-w-sm px-4 animate-in fade-in zoom-in-95 duration-700">

        {/* Logo Section */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(255,70,84,0.4)] rotate-3">
            <Trophy className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-4xl font-black font-display tracking-tighter text-white drop-shadow-lg">
            LOL BETS
          </h1>
          <p className="text-muted-foreground font-medium text-sm text-center max-w-[280px]">
            A maior plataforma de apostas P2P para partidas de League of Legends.
          </p>
        </div>

        {/* Login Form Component */}
        <AuthForm />

        <p className="text-center text-[10px] text-muted-foreground mt-6 opacity-60">
          Ao entrar, você concorda com os Termos de Uso e Política de Privacidade.
          <br />LOL BETS não é afiliado à Riot Games.
        </p>
      </div>
    </div>
  );
}
