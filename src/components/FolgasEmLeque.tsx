"use client";

// Calendário de folgas em leque: 15 dias (7 antes, hoje, 7 depois), hoje no centro.
// Tocar na carta do centro abre o dia em tela inteira (DetalheDoDia); o endereço
// ganha ?dia=AAAA-MM-DD, e o botão voltar do celular fecha.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SocialCards from "@/components/ui/card-fan-carousel";
import { FolhaDoDia } from "@/components/FolhaDoDia";
import { DetalheDoDia } from "@/components/DetalheDoDia";
import { supabase, variaveisConfiguradas } from "@/lib/supabase";
import { folgasDosDias } from "@/lib/folgas";
import { DIAS_SEMANA, diaMes, hojeISO, paraData, somarDias } from "@/lib/datas";
import type { Escala, Funcionario, Turno } from "@/lib/tipos";

const DIAS_ANTES = 7;
const DIAS_DEPOIS = 7;

type Dados = { hoje: string; funcionarios: Funcionario[]; escalas: Escala[]; turnos: Turno[] };

/** Dia aberto em tela inteira, lido do endereço (?dia=2026-12-07). */
function diaDoEndereco(): string | null {
  const dia = new URLSearchParams(window.location.search).get("dia");
  return dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : null;
}

export function FolgasEmLeque() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [diaAberto, setDiaAberto] = useState<string | null>(null);
  // true quando fomos nós que abrimos o dia (aí "Fechar" = voltar no histórico).
  const abertoPorToque = useRef(false);

  useEffect(() => {
    async function carregar() {
      if (!variaveisConfiguradas()) return;
      // A data de hoje vem do celular, não do servidor.
      const hoje = hojeISO();
      const db = supabase();
      const [f, e, t] = await Promise.all([
        db.from("funcionarios").select("id, nome, funcao, telefone, cpf, ativo, papel"),
        db
          .from("escalas")
          .select("id, data, turno_id, funcionario_id")
          .gte("data", somarDias(hoje, -DIAS_ANTES))
          .lte("data", somarDias(hoje, DIAS_DEPOIS)),
        db.from("turnos").select("id, nome, hora_inicio, hora_fim, ordem").order("ordem"),
      ]);
      const falha = f.error ?? e.error ?? t.error;
      if (falha) {
        setErro("Não foi possível carregar as folgas: " + falha.message);
        return;
      }
      setDados({
        hoje,
        funcionarios: (f.data ?? []) as Funcionario[],
        escalas: (e.data ?? []) as Escala[],
        turnos: (t.data ?? []) as Turno[],
      });
      // Endereço com ?dia= (ex.: página recarregada com um dia aberto).
      setDiaAberto(diaDoEndereco());
    }
    carregar();
  }, []);

  // Botão voltar do celular: fecha (ou reabre) o dia conforme o endereço.
  useEffect(() => {
    const aoVoltar = () => {
      abertoPorToque.current = false;
      setDiaAberto(diaDoEndereco());
    };
    window.addEventListener("popstate", aoVoltar);
    return () => window.removeEventListener("popstate", aoVoltar);
  }, []);

  const abrirDia = useCallback((data: string) => {
    abertoPorToque.current = true;
    window.history.pushState(null, "", `?dia=${data}`);
    setDiaAberto(data);
  }, []);

  const fecharDia = useCallback(() => {
    if (abertoPorToque.current) {
      window.history.back(); // o "popstate" acima fecha a tela
    } else {
      window.history.replaceState(null, "", window.location.pathname);
      setDiaAberto(null);
    }
  }, []);

  // Memorizado para o carrossel não refazer as animações a cada renderização.
  const cartas = useMemo(() => {
    if (!dados) return [];
    const dias = Array.from({ length: DIAS_ANTES + 1 + DIAS_DEPOIS }, (_, i) =>
      somarDias(dados.hoje, i - DIAS_ANTES),
    );
    return folgasDosDias(dias, dados.funcionarios, dados.escalas).map((dia) => ({
      alt: `${DIAS_SEMANA[paraData(dia.data).getDay()]} ${diaMes(dia.data)}`,
      content: <FolhaDoDia dia={dia} ehHoje={dia.data === dados.hoje} />,
      onClick: () => abrirDia(dia.data),
    }));
  }, [dados, abrirDia]);

  // Dados do dia aberto (pode ser um dia fora do leque, vindo do endereço).
  const detalhe = useMemo(() => {
    if (!dados || !diaAberto) return null;
    const [dia] = folgasDosDias([diaAberto], dados.funcionarios, dados.escalas);
    const foraDoPeriodo =
      diaAberto < somarDias(dados.hoje, -DIAS_ANTES) || diaAberto > somarDias(dados.hoje, DIAS_DEPOIS);
    return foraDoPeriodo ? null : dia;
  }, [dados, diaAberto]);

  if (!variaveisConfiguradas()) return null;

  return (
    <section>
      <h1 className="text-2xl font-bold">Folgas</h1>
      <p className="text-neutral-600">
        Hoje no centro. Deslize para ver outros dias e toque no do centro para ver tudo.
      </p>
      {erro && <p className="cartao mt-3 border-red-300 text-red-700">{erro}</p>}
      {!dados && !erro && (
        <div className="fan-layout flex items-center justify-center text-neutral-500">
          Carregando folgas...
        </div>
      )}
      {/* Só monta o carrossel com os dados prontos: ele escolhe a carta do centro ao montar. */}
      {dados && (
        <div className="relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip">
          <SocialCards
            cards={cartas}
            initialIndex={DIAS_ANTES}
            prevLabel="Dia anterior"
            nextLabel="Próximo dia"
          />
        </div>
      )}
      {dados && detalhe && (
        <DetalheDoDia
          dia={detalhe}
          ehHoje={detalhe.data === dados.hoje}
          funcionarios={dados.funcionarios}
          escalas={dados.escalas.filter((e) => e.data === detalhe.data)}
          turnos={dados.turnos}
          aoFechar={fecharDia}
        />
      )}
    </section>
  );
}
