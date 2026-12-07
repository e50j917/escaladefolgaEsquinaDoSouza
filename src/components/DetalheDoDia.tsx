"use client";

// Um dia em tela inteira: folgas completas por setor e quem trabalha em cada turno.
// Abre ao tocar na carta do centro do leque (Início).

import { useEffect } from "react";
import Link from "next/link";
import { DIAS_SEMANA, DIAS_SEMANA_CURTO, MESES_CURTO, diaMes, paraData } from "@/lib/datas";
import { FUNCOES_PADRAO, type Escala, type Funcionario, type Turno } from "@/lib/tipos";
import type { FolgasDoDia } from "@/lib/folgas";

type Props = {
  dia: FolgasDoDia;
  ehHoje: boolean;
  funcionarios: Funcionario[];
  escalas: Escala[]; // escalas deste dia
  turnos: Turno[];
  aoFechar: () => void;
};

/** Agrupa por setor, na ordem das funções padrão, com nomes em ordem alfabética. */
function porSetor(pessoas: Funcionario[]): [string, Funcionario[]][] {
  const ordem = (funcao: string) => {
    const i = FUNCOES_PADRAO.indexOf(funcao);
    return i === -1 ? FUNCOES_PADRAO.length : i;
  };
  const grupos = new Map<string, Funcionario[]>();
  for (const p of pessoas) grupos.set(p.funcao, [...(grupos.get(p.funcao) ?? []), p]);
  return Array.from(grupos.entries())
    .sort(([a], [b]) => ordem(a) - ordem(b) || a.localeCompare(b, "pt-BR"))
    .map(([setor, lista]) => [setor, lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))]);
}

function Pessoa({ f }: { f: Funcionario }) {
  return (
    <li className="flex flex-wrap items-center gap-2 py-1">
      <span className="text-lg font-semibold">{f.nome}</span>
      {f.papel && (
        <span className="rounded-md bg-[color-mix(in_srgb,var(--cor-destaque)_30%,white)] px-2 py-0.5 text-sm font-semibold text-neutral-800">
          {f.papel}
        </span>
      )}
      {!f.ativo && <span className="text-sm text-neutral-500">(desativado)</span>}
    </li>
  );
}

export function DetalheDoDia({ dia, ehHoje, funcionarios, escalas, turnos, aoFechar }: Props) {
  const data = paraData(dia.data);
  const semana = data.getDay();
  const nomeDia = semana === 0 || semana === 6 ? DIAS_SEMANA[semana] : `${DIAS_SEMANA[semana]}-feira`;
  const porId = new Map(funcionarios.map((f) => [f.id, f]));

  // Trava a rolagem da página de trás enquanto o dia está aberto.
  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, []);

  const turnosOrdenados = [...turnos].sort((a, b) => a.ordem - b.ordem);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      style={{ background: "var(--cor-secundaria)" }}
      role="dialog"
      aria-modal="true"
      aria-label={`${nomeDia} ${diaMes(dia.data)}`}
    >
      <div className="mx-auto max-w-lg space-y-4 px-4 pt-4 pb-8">
        <div className="flex justify-end">
          <button
            className="botao-secundario h-12 w-12 !p-0 text-2xl"
            onClick={aoFechar}
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        {/* Folha do calendário em tamanho grande */}
        <div
          className={`overflow-hidden rounded-[22px] border border-neutral-200 bg-white text-center shadow-[0_8px_24px_rgba(0,0,0,0.15)] ${
            ehHoje ? "outline outline-[3px] -outline-offset-1 outline-[var(--cor-principal)]" : ""
          }`}
        >
          <div
            className="py-2.5 text-base font-bold tracking-[0.08em] text-white"
            style={{ background: "var(--cor-principal)" }}
          >
            {DIAS_SEMANA_CURTO[semana].toUpperCase()} · {MESES_CURTO[data.getMonth()]} {data.getFullYear()}
            {ehHoje && (
              <span className="ml-2 rounded-md bg-[var(--cor-destaque)] px-2 text-[#3F0F18]">HOJE</span>
            )}
          </div>
          <div className="pt-2 text-[7rem] leading-none font-extrabold text-[var(--cor-principal)]">
            {String(data.getDate()).padStart(2, "0")}
          </div>
          <div className="pt-1 pb-4 text-xl font-semibold text-neutral-700">{nomeDia}</div>
        </div>

        {/* Folgas */}
        <section className="space-y-3">
          <h2 className="text-2xl font-bold">
            Folgas{" "}
            {dia.escalaFeita && (
              <span className="text-lg font-normal text-neutral-600">
                · {dia.folgas.length} {dia.folgas.length === 1 ? "pessoa" : "pessoas"}
              </span>
            )}
          </h2>
          {!dia.escalaFeita ? (
            <div className="cartao space-y-3">
              <p className="text-neutral-600 italic">Escala ainda não feita para este dia.</p>
              <Link href={`/escala?dia=${dia.data}`} className="botao w-full py-4 text-lg">
                Montar escala deste dia
              </Link>
            </div>
          ) : dia.folgas.length === 0 ? (
            <p className="cartao text-neutral-600 italic">Ninguém de folga.</p>
          ) : (
            porSetor(dia.folgas).map(([setor, lista]) => (
              <div key={setor} className="cartao">
                <h3 className="font-bold text-[var(--cor-principal)]">
                  {setor} · {lista.length} de folga
                </h3>
                <ul className="mt-1 divide-y divide-neutral-100">
                  {lista.map((f) => (
                    <Pessoa key={f.id} f={f} />
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>

        {/* Quem trabalha */}
        {dia.escalaFeita && (
          <section className="space-y-3">
            <h2 className="text-2xl font-bold">Quem trabalha</h2>
            {turnosOrdenados.map((turno) => {
              const pessoas = escalas
                .filter((e) => e.turno_id === turno.id)
                .map((e) => porId.get(e.funcionario_id))
                .filter((f): f is Funcionario => Boolean(f));
              return (
                <div key={turno.id} className="cartao">
                  <h3 className="text-lg font-bold">
                    {turno.nome}{" "}
                    <span className="text-base font-normal text-neutral-600">
                      · {pessoas.length} {pessoas.length === 1 ? "pessoa" : "pessoas"}
                    </span>
                  </h3>
                  {pessoas.length === 0 ? (
                    <p className="mt-1 text-neutral-500 italic">Ninguém escalado.</p>
                  ) : (
                    porSetor(pessoas).map(([setor, lista]) => (
                      <div key={setor} className="mt-2">
                        <p className="text-sm font-bold tracking-wide text-neutral-500 uppercase">
                          {setor}
                        </p>
                        <ul>
                          {lista.map((f) => (
                            <Pessoa key={f.id} f={f} />
                          ))}
                        </ul>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
            <Link href={`/escala?dia=${dia.data}`} className="botao-secundario w-full">
              Editar escala deste dia
            </Link>
          </section>
        )}

        <button className="botao-secundario w-full py-4 text-lg" onClick={aoFechar}>
          Fechar
        </button>
      </div>
    </div>
  );
}
