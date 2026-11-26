from __future__ import annotations

import json
import threading
from collections.abc import Callable
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.db import seed_indexer_versions, session_scope


def _agora() -> str:
    return datetime.now(timezone.utc).isoformat()


def _metadata(caminho: Path) -> dict[str, Any]:
    try:
        return json.loads(caminho.read_text(encoding="utf-8")).get("metadata", {})
    except (OSError, json.JSONDecodeError):
        return {}


class AtualizadorDeBases:
    """Executa os atualizadores oficiais fora do ciclo de resposta da API."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._estado: dict[str, Any] = {
            "estado": "aguardando",
            "iniciado_em": None,
            "concluido_em": None,
            "itens": [],
        }

    def status(self) -> dict[str, Any]:
        with self._lock:
            return dict(self._estado, itens=[dict(item) for item in self._estado["itens"]])

    def iniciar(self) -> dict[str, Any]:
        with self._lock:
            if self._estado["estado"] == "verificando":
                return self.status()
            self._estado = {
                "estado": "verificando",
                "iniciado_em": _agora(),
                "concluido_em": None,
                "itens": [],
            }
        threading.Thread(target=self._executar, name="atualizador-de-bases", daemon=True).start()
        return self.status()

    def _executar(self) -> None:
        # Os scripts já fazem download, validação de continuidade e comparação com
        # a série local. Esta camada apenas coordena e informa o resultado à tela.
        from scripts import (
            update_ipca,
            update_salario_minimo,
            update_selic,
            update_taxa_legal,
            update_tjsp,
        )

        fontes: list[tuple[str, str, Path, Callable[[list[str] | None], int]]] = [
            ("ipca", "IPCA", update_ipca.SAIDA, update_ipca.principal),
            ("selic", "SELIC", update_selic.SAIDA, update_selic.principal),
            ("tjsp_tabela_pratica", "Tabela Prática TJSP", update_tjsp.SAIDA, update_tjsp.principal),
            ("taxa_legal", "Taxa Legal", update_taxa_legal.SAIDA, update_taxa_legal.principal),
            ("salario_minimo", "Salário mínimo", update_salario_minimo.SAIDA, update_salario_minimo.principal),
        ]
        itens: list[dict[str, str]] = []
        for chave, nome, arquivo, executar in fontes:
            antes = _metadata(arquivo)
            try:
                codigo = executar([])
                depois = _metadata(arquivo)
                if codigo != 0:
                    raise RuntimeError("A fonte não passou na validação.")
                mudou = antes.get("version") != depois.get("version")
                itens.append(
                    {
                        "chave": chave,
                        "nome": nome,
                        "situacao": "atualizado" if mudou else "sem_alteracao",
                        "versao_anterior": str(antes.get("version", "")),
                        "versao_atual": str(depois.get("version", "")),
                    }
                )
            except BaseException as exc:  # scripts podem sinalizar erro com SystemExit
                itens.append(
                    {
                        "chave": chave,
                        "nome": nome,
                        "situacao": "erro",
                        "mensagem": str(exc) or "Não foi possível consultar a fonte.",
                    }
                )

        # Registra somente versões novas; cálculos já emitidos continuam ligados à
        # versão que guardaram em sua memória de cálculo.
        if any(item["situacao"] == "atualizado" for item in itens):
            try:
                with session_scope() as session:
                    seed_indexer_versions(session)
            except Exception:
                # A série em disco segue válida; o próximo início tentará registrar.
                pass

        with self._lock:
            self._estado = {
                "estado": "concluida",
                "iniciado_em": self._estado["iniciado_em"],
                "concluido_em": _agora(),
                "itens": itens,
            }


atualizador_de_bases = AtualizadorDeBases()
