import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import type { StatusAtualizacaoBases } from "../../types/api";

const INTERVALO_CONSULTA_MS = 1_500;

function resumo(status: StatusAtualizacaoBases): string {
  const atualizados = status.itens.filter((item) => item.situacao === "atualizado");
  const falhas = status.itens.filter((item) => item.situacao === "erro");
  if (falhas.length) return "Algumas bases precisam de atenção";
  if (atualizados.length) return `Atualizados: ${atualizados.map((item) => item.nome).join(", ")}`;
  return "Bases verificadas";
}

export function AtualizacaoBases() {
  const [status, setStatus] = useState<StatusAtualizacaoBases>({
    estado: "verificando",
    iniciado_em: null,
    concluido_em: null,
    itens: [],
  });

  useEffect(() => {
    let ativo = true;
    let intervalo: number | undefined;
    async function iniciar() {
      try {
        const resposta = await api.verificarAtualizacoes();
        if (!ativo) return;
        setStatus(resposta);
        if (resposta.estado === "verificando") {
          intervalo = window.setInterval(async () => {
            try {
              const atual = await api.statusAtualizacoes();
              if (!ativo) return;
              setStatus(atual);
              if (atual.estado !== "verificando" && intervalo !== undefined) {
                window.clearInterval(intervalo);
              }
            } catch {
              // O indicador não deve competir com a tela caso a API caia.
            }
          }, INTERVALO_CONSULTA_MS);
        }
      } catch {
        if (ativo) setStatus((atual) => ({ ...atual, estado: "concluida" }));
      }
    }
    void iniciar();
    return () => {
      ativo = false;
      if (intervalo !== undefined) window.clearInterval(intervalo);
    };
  }, []);

  const verificando = status.estado === "verificando";
  const temFalha = status.itens.some((item) => item.situacao === "erro");

  return (
    <aside
      aria-live="polite"
      className="fixed bottom-4 right-4 z-30 w-[min(22rem,calc(100vw-2rem))] border border-edge bg-panel px-3 py-2.5 shadow-sheet"
    >
      <div className="flex items-center gap-2">
        {verificando ? (
          <span
            aria-label="Verificando atualizações"
            className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-brand-200 border-t-brand-700"
          />
        ) : (
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${temFalha ? "bg-amber-500" : "bg-emerald-600"}`}
          />
        )}
        <p className="text-xs font-medium text-ink-800">
          {verificando ? "Verificando atualizações das bases…" : resumo(status)}
        </p>
      </div>

      {!verificando && status.itens.length > 0 ? (
        <details className="mt-1.5 pl-5 text-[11px] text-ink-600">
          <summary className="cursor-pointer text-ink-500 hover:text-brand-700">
            Ver detalhes
          </summary>
          <ul className="mt-1 space-y-0.5">
            {status.itens.map((item) => (
              <li key={item.chave}>
                {item.nome}: {item.situacao === "atualizado" ? `atualizada para ${item.versao_atual}` : item.situacao === "erro" ? item.mensagem : "sem nova competência"}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </aside>
  );
}
