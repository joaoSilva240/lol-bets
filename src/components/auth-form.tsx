"use client";

import { useState } from "react";
import { login, signup } from "@/app/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function AuthForm() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(formData: FormData, actionStr: "login" | "signup") {
        setLoading(true);
        setError(null);

        try {
            const action = actionStr === "login" ? login : signup;
            const result = await action(formData);

            if (result?.error) {
                setError(result.error);
                setLoading(false);
            }
            // If success, redirect happens in server action
        } catch (err) {
            setError("Ocorreu um erro inesperado.");
            setLoading(false);
        }
    }

    return (
        <div className="bg-card/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-4 shadow-2xl">
            <form action={(formData) => handleSubmit(formData, "login")}>
                <div className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground ml-1">Email</label>
                        <Input
                            name="email"
                            type="email"
                            placeholder="seu@email.com"
                            required
                            className="bg-black/40 border-white/10 text-white placeholder:text-white/20 focus-visible:ring-primary h-11"
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <label className="text-xs font-bold uppercase text-muted-foreground ml-1">Senha</label>
                        </div>
                        <Input
                            name="password"
                            type="password"
                            placeholder="••••••"
                            required
                            minLength={6}
                            className="bg-black/40 border-white/10 text-white placeholder:text-white/20 focus-visible:ring-primary h-11"
                        />
                    </div>

                    {error && (
                        <div className="p-3 rounded bg-destructive/20 border border-destructive/50 text-destructive text-xs font-bold text-center animate-in fade-in">
                            {error}
                        </div>
                    )}

                    <div className="grid gap-3 pt-2">
                        <Button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide h-11 shadow-[0_4px_14px_rgba(255,70,84,0.4)] transition-all active:scale-95"
                        >
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Entrar"}
                        </Button>
                        <Button
                            type="button" // Change to button to prevent double submit, handle via onClick or secondary form
                            onClick={(e) => {
                                e.preventDefault();
                                const form = e.currentTarget.closest("form");
                                if (form) handleSubmit(new FormData(form), "signup");
                            }}
                            disabled={loading}
                            variant="secondary"
                            className="w-full bg-white/5 hover:bg-white/10 text-white font-bold border border-white/5 h-10 transition-all"
                        >
                            Criar Conta
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}
