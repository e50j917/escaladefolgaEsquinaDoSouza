"use client";

// Login: guarda quem está logado e protege todas as telas.
// Quem não está logado vê só a tela Entrar, em qualquer endereço.
// A proteção de verdade está no banco (só e-mails da tabela `acessos` leem e
// gravam); esta parte cuida do que aparece na tela.

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase, variaveisConfiguradas } from "@/lib/supabase";
import { TelaEntrar } from "@/components/TelaEntrar";

type Estado =
  | { tipo: "carregando" }
  | { tipo: "fora" } // ninguém logado
  | { tipo: "sem-acesso"; email: string } // logado, mas e-mail fora da lista de acessos
  | { tipo: "dentro"; email: string };

type Sessao = { estado: Estado; sair: () => Promise<void> };

const ContextoSessao = createContext<Sessao>({
  estado: { tipo: "carregando" },
  sair: async () => {},
});

export function useSessao() {
  return useContext(ContextoSessao);
}

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "carregando" });

  const conferir = useCallback(async (email: string | undefined) => {
    if (!email) {
      setEstado({ tipo: "fora" });
      return;
    }
    const { data, error } = await supabase().rpc("tem_acesso");
    setEstado(
      !error && data === true ? { tipo: "dentro", email } : { tipo: "sem-acesso", email },
    );
  }, []);

  useEffect(() => {
    if (!variaveisConfiguradas()) {
      // Sem banco configurado, mostra o sistema (a página Início explica o problema).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEstado({ tipo: "dentro", email: "" });
      return;
    }
    const auth = supabase().auth;
    auth.getSession().then(({ data }) => conferir(data.session?.user.email));
    const { data } = auth.onAuthStateChange((evento, sessao) => {
      if (evento === "SIGNED_IN" || evento === "SIGNED_OUT" || evento === "USER_UPDATED") {
        // Fora do callback, como recomenda o Supabase, para não travar o login.
        setTimeout(() => conferir(sessao?.user.email), 0);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [conferir]);

  const sair = useCallback(async () => {
    await supabase().auth.signOut();
    setEstado({ tipo: "fora" });
  }, []);

  return <ContextoSessao.Provider value={{ estado, sair }}>{children}</ContextoSessao.Provider>;
}

/** Mostra as telas só para quem está logado e autorizado. */
export function ProtecaoLogin({ children }: { children: ReactNode }) {
  const { estado, sair } = useSessao();

  if (estado.tipo === "carregando") {
    return <p className="text-neutral-600">Carregando...</p>;
  }
  if (estado.tipo === "fora") return <TelaEntrar />;
  if (estado.tipo === "sem-acesso") {
    return (
      <div className="cartao mx-auto max-w-md space-y-3">
        <h1 className="text-2xl font-bold">Sem acesso</h1>
        <p className="text-neutral-700">
          O e-mail <b>{estado.email}</b> entrou, mas ainda não está autorizado a usar o sistema.
          Peça ao gerente para liberar o seu acesso.
        </p>
        <button className="botao w-full" onClick={sair}>
          Sair
        </button>
      </div>
    );
  }
  return <>{children}</>;
}
