export type TipoCalculo = "alimentos" | "parcelas" | "atualizacao" | string;

export interface CalculoResumo {
  codigo: string;
  tipo: TipoCalculo;
  titulo: string;
  processo: string;
  parte: string;
  app_version: string;
  created_at: string;
  revisao_de?: string | null;
  revisao_numero?: number;
}

export interface HealthResponse {
  status: string;
  app: string;
  version: string;
}

export interface IndexerMeta {
  key: string;
  name: string;
  kind: string;
  source: string;
  source_url: string;
  version: string;
  updated_at: string;
  cobertura: {
    inicio: string;
    fim: string;
    total: number;
  };
  total_records: number;
  note: string;
  registrada?: boolean;
  unidade?: string;
}

export interface IndexersResponse {
  app_version: string;
  indexers: IndexerMeta[];
}

export interface ItemAtualizacaoBase {
  chave: string;
  nome: string;
  situacao: "atualizado" | "sem_alteracao" | "erro";
  versao_anterior?: string;
  versao_atual?: string;
  mensagem?: string;
}

export interface StatusAtualizacaoBases {
  estado: "aguardando" | "verificando" | "concluida";
  iniciado_em: string | null;
  concluido_em: string | null;
  itens: ItemAtualizacaoBase[];
}

export interface CoberturaEfetiva {
  key: string;
  oficial: {
    inicio: string;
    fim: string;
    inicio_rotulo: string;
    fim_rotulo: string;
    total: number;
    version: string;
    name: string;
    kind: string;
    source: string;
  };
  manual: Array<{
    key: string;
    competencia: string;
    competencia_rotulo: string;
    valor: string;
    fonte: string;
    observacao: string;
  }>;
  cobertura_efetiva: {
    inicio: string;
    fim: string;
    inicio_rotulo: string;
    fim_rotulo: string;
    total: number;
    inclui_manual: boolean;
  };
  nota: string;
}

export interface PagamentoPayload {
  data: string;
  valor: string;
  descricao?: string;
  competencia?: string | null;
}

export interface ConfigCorrecaoPayload {
  aplicar: boolean;
  indexador?: string;
  termo_inicial?: string | null;
  termo_final?: string | null;
}

export interface ConfigJurosPayload {
  aplicar: boolean;
  modalidade?: string;
  taxa?: string | null;
  unidade?: string;
  base?: string;
  inicio?: string | null;
  fim?: string | null;
}

export interface ConfigEncargoPayload {
  aplicar: boolean;
  percentual?: string | null;
  valor_fixo?: string | null;
  base?: string;
}

export interface EncargoConsolidadoPayload {
  id: string;
  tipo: "multa" | "honorarios" | "juros";
  ordem: number;
  verba_ids?: string[];
  componentes?: Array<"principal" | "principal_corrigido" | "juros_individuais">;
  predecessores?: string[];
  percentual?: string | null;
  valor_fixo?: string | null;
  juros?: ConfigJurosPayload | null;
  inicio?: string | null;
  fim?: string | null;
  entra_no_total?: boolean;
}

export interface ParcelaManualPayload {
  numero: number;
  vencimento: string;
  principal: string;
  descricao?: string;
  pagamentos?: PagamentoPayload[];
  correcao?: ConfigCorrecaoPayload | null;
  juros?: ConfigJurosPayload | null;
  multa?: ConfigEncargoPayload | null;
  honorarios?: ConfigEncargoPayload | null;
}

export interface RegimeAtualizacaoPayload {
  data_inicio?: string | null;
  data_fim?: string | null;
  correcao?: string | null;
  juros?: ConfigJurosPayload | null;
  criterio?: string | null;
}

export interface VerbaPayload {
  id?: string | null;
  tipo?: "valor" | "percentual";
  nome: string;
  valor?: string | null;
  data_base: string;
  descricao?: string;
  base_verba_id?: string | null;
  percentual?: string | null;
  /** Se compõe o total da execução; null/ausente = padrão do backend. */
  entra_no_total?: boolean | null;
  correcao?: ConfigCorrecaoPayload | null;
  juros?: ConfigJurosPayload | null;
  multa?: ConfigEncargoPayload | null;
  honorarios?: ConfigEncargoPayload | null;
  pagamentos?: PagamentoPayload[];
  parcelas?: ParcelaManualPayload[];
  regimes?: RegimeAtualizacaoPayload[];
}

export interface RegraAlimentoPayload {
  inicio: string;
  fim?: string | null;
  tipo: "salario_minimo" | "fixo";
  percentual?: string | null;
  valor?: string | null;
  descricao?: string;
}

export interface AlimentosPayload {
  regras: RegraAlimentoPayload[];
  ate: string;
  dia_vencimento?: number;
}

export interface ValorBasePayload {
  valor: string;
  data_base: string;
  descricao?: string;
}

export interface CalculoCivelPayload {
  tipo: "parcelas";
  titulo: string;
  revisao_de?: string | null;
  processo: string;
  parte: string;
  data_base: string;
  verbas: VerbaPayload[];
  parcelas?: ParcelaManualPayload[];
  correcao?: ConfigCorrecaoPayload | null;
  juros?: ConfigJurosPayload | null;
  multa?: ConfigEncargoPayload | null;
  honorarios?: ConfigEncargoPayload | null;
  pagamentos?: PagamentoPayload[];
  encargos_consolidados?: EncargoConsolidadoPayload[];
  /** "data_pagamento": abate na data, juros antes do principal (art. 354 CC). */
  criterio_pagamentos?: "nominal" | "data_pagamento";
}

export interface CalculoAlimentosPayload {
  tipo: "alimentos";
  titulo: string;
  processo: string;
  parte: string;
  data_base: string;
  alimentos: AlimentosPayload;
  correcao?: ConfigCorrecaoPayload | null;
  juros?: ConfigJurosPayload | null;
  multa?: ConfigEncargoPayload | null;
  honorarios?: ConfigEncargoPayload | null;
  pagamentos?: PagamentoPayload[];
}

export interface CalculoAtualizacaoPayload {
  tipo: "atualizacao";
  titulo: string;
  processo: string;
  parte: string;
  data_base: string;
  data_final?: string | null;
  valor_base: ValorBasePayload;
  correcao?: ConfigCorrecaoPayload | null;
  juros?: ConfigJurosPayload | null;
  multa?: ConfigEncargoPayload | null;
  honorarios?: ConfigEncargoPayload | null;
}

export type CalculoRequestPayload =
  | CalculoCivelPayload
  | CalculoAlimentosPayload
  | CalculoAtualizacaoPayload;

export interface ErroApiBody {
  erro?: string;
  mensagem?: string;
  detail?: {
    erro?: string;
    mensagem?: string;
    [chave: string]: unknown;
  };
  indexador?: string;
  competencia_solicitada?: string;
  cobertura?: {
    inicio?: string;
    fim?: string;
  };
}

export interface CalculoCriado extends CalculoResumo {
  resumo?: {
    qtd_parcelas: number;
    principal: string;
    total: string;
    saldo: string;
    pagamentos: string;
    correcao?: string;
    juros?: string;
    multa?: string;
    honorarios?: string;
  };
  parcelas?: Array<Record<string, unknown>>;
  bases?: Array<Record<string, unknown>>;
  memoria?: Record<string, unknown>;
  created_at: string;
  data_base?: string;
  payload?: CalculoRequestPayload;
}

export type CapacidadeUI =
  | "civel"
  | "alimentos"
  | "atualizacao"
  | "memoria"
  | "relatorios";
