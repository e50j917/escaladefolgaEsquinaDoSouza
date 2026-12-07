"use client";

// Tela de login: e-mail e senha (usuários criados no painel do Supabase).

import { useState } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { identidade } from "@/config/identidade";

function mensagemDeErro(codigo: string | undefined, mensagem: string): string {
  switch (codigo) {
    case "invalid_credentials":
      return "E-mail ou senha incorretos.";
    case "email_not_confirmed":
      return "Este e-mail ainda não foi confirmado. Peça ao gerente para confirmar no Supabase.";
    case "over_request_rate_limit":
      return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
    case "user_banned":
      return "Este usuário está bloqueado.";
    default:
      return "Não foi possível entrar: " + mensagem;
  }
}

export function TelaEntrar() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function entrar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!email.trim() || !senha) {
      setErro("Preencha o e-mail e a senha.");
      return;
    }
    setEntrando(true);
    setErro(null);
    const { error } = await supabase().auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: senha,
    });
    setEntrando(false);
    if (error) setErro(mensagemDeErro(error.code, error.message));
    // Se deu certo, o ProvedorSessao percebe o login e mostra o sistema.
  }

  return (
    <form onSubmit={entrar} className="cartao mx-auto max-w-md space-y-4">
      <div className="flex flex-col items-center gap-2 pt-2">
        {identidade.logo && (
          <Image
            src={identidade.logo}
            alt={`Logo ${identidade.nome}`}
            width={72}
            height={72}
            className="h-18 w-18 rounded-full object-cover"
          />
        )}
        <h1 className="text-2xl font-bold">Entrar</h1>
        <p className="text-center text-neutral-600">Sistema de escala da {identidade.nome}</p>
      </div>

      <label className="block">
        <span className="mb-1 block font-medium">E-mail</span>
        <input
          className="campo"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          maxLength={200}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
      </label>
      <label className="block">
        <span className="mb-1 block font-medium">Senha</span>
        <input
          className="campo"
          type="password"
          autoComplete="current-password"
          maxLength={200}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
      </label>

      {erro && <p className="font-semibold text-red-700">{erro}</p>}

      <button type="submit" className="botao w-full py-4 text-lg" disabled={entrando}>
        {entrando ? "Entrando..." : "Entrar"}
      </button>
      <p className="text-center text-sm text-neutral-500">
        Esqueceu a senha? Peça ao gerente para trocar no painel do Supabase.
      </p>
    </form>
  );
}
