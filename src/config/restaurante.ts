// Regras e nomes próprios da Esquina do Souza.
// Os mínimos por turno e função ficam no banco (tela Regras);
// aqui ficam os nomes que o sistema usa para reconhecer cada turno.

export const restaurante = {
  // Nomes dos turnos, iguais aos da tabela `turnos` no Supabase.
  turnoAlmocoExtra: "Almoço extra",
  turnoIntermediario: "Intermediário",
  turnoExpediente: "Expediente",

  // Textos de horário mostrados na grade.
  horarioAlmocoExtra: "Seg 10h–15h · Ter–Sex 10h–17h",
  horarioIntermediario: "Seg–Sáb 14h–22h",

  // Dias em que cada turno existe (0 = domingo ... 6 = sábado).
  // Turno fora da lista vale todos os dias. Nos outros dias o quadro fica apagado.
  diasDoTurno: {
    "Almoço extra": [1, 2, 3, 4, 5],
    "Intermediário": [1, 2, 3, 4, 5, 6],
  } as Record<string, number[]>,

  // Quem está neste turno também conta nos mínimos destes outros turnos.
  // O intermediário pega o pico do almoço e a noite, então soma nos dois.
  contaNosMinimosDe: {
    "Intermediário": ["Almoço extra", "Expediente"],
  } as Record<string, string[]>,

  // Turnos que se sobrepõem: a mesma pessoa nos dois, no mesmo dia, gera alerta.
  turnosQueNaoCombinam: [
    ["Intermediário", "Almoço extra"],
    ["Intermediário", "Expediente"],
  ] as [string, string][],

  // Valor pago por almoço extra (usado no relatório, próxima etapa).
  valorAlmocoExtra: 150,

  // Quem faz o almoço de segunda precisa folgar em um destes dias (2 = terça ... 4 = quinta).
  diasFolgaAposAlmocoSegunda: [2, 3, 4],

  // Quem termina o expediente a partir deste horário (ou depois da meia-noite) "fecha" o dia.
  horaQueContaComoFechamento: "22:00",
};

/** O turno existe neste dia da semana? */
export function turnoExisteNoDia(nomeTurno: string, diaSemana: number): boolean {
  const dias = restaurante.diasDoTurno[nomeTurno];
  return !dias || dias.includes(diaSemana);
}
