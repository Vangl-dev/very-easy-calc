import type {
  CalculoCriado,
  CalculoRequestPayload,
  CalculoResumo,
  CoberturaEfetiva,
  ErroApiBody,
  HealthResponse,
  IndexersResponse,
  StatusAtualizacaoBases,
} from "../types/api";

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";

export class ErroApi extends Error {
  readonly status: number;
  readonly corpo: ErroApiBody;
  readonly coberturaInsuficiente: boolean;

  constructor(status: number, corpo: ErroApiBody) {
    const mensagem =
      corpo.mensagem ||
      corpo.detail?.mensagem ||
      corpo.detail?.erro ||
      `Falha na API (${status})`;
    super(mensagem);
    this.name = "ErroApi";
    this.status = status;
    this.corpo = corpo;
    this.coberturaInsuficiente =
      corpo.erro === "cobertura_insuficiente" ||
      corpo.detail?.erro === "cobertura_insuficiente";
  }
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    let corpo: ErroApiBody = {};
    try {
      corpo = (await response.json()) as ErroApiBody;
    } catch {
      corpo = { mensagem: `Falha na API (${response.status}) em ${path}` };
    }
    throw new ErroApi(response.status, corpo);
  }
  return (await response.json()) as T;
}

async function postJson<T>(path: string, payload: unknown): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    let corpo: ErroApiBody = {};
    try {
      corpo = (await response.json()) as ErroApiBody;
    } catch {
      corpo = { mensagem: `Falha na API (${response.status}) em ${path}` };
    }
    throw new ErroApi(response.status, corpo);
  }
  return (await response.json()) as T;
}

async function deleteJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    method: "DELETE",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    let corpo: ErroApiBody = {};
    try {
      corpo = (await response.json()) as ErroApiBody;
    } catch {
      corpo = { mensagem: `Falha na API (${response.status}) em ${path}` };
    }
    throw new ErroApi(response.status, corpo);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  baseUrl: BASE,

  health: () => getJson<HealthResponse>("/api/health"),

  listarCalculos: () => getJson<CalculoResumo[]>("/api/calculos"),

  listarIndexadores: () => getJson<IndexersResponse>("/api/indexers"),

  statusAtualizacoes: () => getJson<StatusAtualizacaoBases>("/api/atualizacoes/status"),

  verificarAtualizacoes: () => postJson<StatusAtualizacaoBases>("/api/atualizacoes/verificar", {}),

  coberturaIndexador: (key: string) =>
    getJson<CoberturaEfetiva>(`/api/indexers/${encodeURIComponent(key)}/cobertura`),

  criarCalculo: (payload: CalculoRequestPayload) =>
    postJson<CalculoCriado>("/api/calculos", payload),

  obterCalculo: (codigo: string) =>
    getJson<CalculoCriado>(`/api/calculos/${encodeURIComponent(codigo)}`),

  excluirCalculo: (codigo: string) =>
    deleteJson<void>(`/api/calculos/${encodeURIComponent(codigo)}`),

  limparCalculos: () => deleteJson<{ excluidos: number }>("/api/calculos"),
};

export function formatarDataHora(iso: string): string {
  if (!iso) return "—";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(data);
}

export function rotuloTipoCalculo(tipo: string): string {
  switch (tipo) {
    case "alimentos":
      return "Alimentos";
    case "parcelas":
      return "Parcelas / Cível";
    case "atualizacao":
      return "Atualização monetária";
    default:
      return tipo || "Cálculo";
  }
}

export function mensagemErroAmigavel(erro: unknown): string {
  if (erro instanceof ErroApi) {
    if (erro.corpo.erro === "cobertura_insuficiente" || erro.coberturaInsuficiente) {
      const base = erro.corpo.indexador ?? "A base indexadora";
      const cob = erro.corpo.cobertura;
      const falta = erro.corpo.competencia_solicitada
        ? `não tem índice para ${erro.corpo.competencia_solicitada}`
        : "ainda não cobre o período informado";
      const disponivel =
        cob?.inicio && cob?.fim ? `Série publicada de ${cob.inicio} a ${cob.fim}. ` : "";
      return (
        `${base} ${falta}. ${disponivel}` +
        "O sistema não repete o índice do mês anterior nem inventa fator: cadastre o índice " +
        "oficial do mês em Bases e Indexadores ou ajuste a data final."
      );
    }
    return erro.message;
  }
  if (erro instanceof Error) return erro.message;
  return "Ocorreu um erro inesperado.";
}
