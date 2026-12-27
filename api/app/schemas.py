"""Contratos de entrada/saída (também geram a documentação OpenAPI em /docs, útil para o front Angular)."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

Resultado = Literal["suspeita_monilia", "sadio", "podridao_parda", "incerto"]


class ModeloInfo(BaseModel):
    nome: str
    versao: str
    dummy: bool
    limiar_monilia: float
    limiar_confianca: float


class TriagemResponse(BaseModel):
    resultado: Resultado
    rotulo: str
    confianca: float
    probabilidades: dict[str, float]
    motivo: str
    acao_recomendada: str
    avisos: list[str]
    aviso_legal: str
    modelo: ModeloInfo
    tempo_ms: float


class HealthResponse(BaseModel):
    status: str
    modelo_carregado: bool
    modelo_dummy: bool
    versao_modelo: str
    classes: list[str]
    rag_pronto: bool


class OrientacaoRequest(BaseModel):
    pergunta: str = Field(..., min_length=3, max_length=1000)
    resultado_triagem: Resultado | None = None


class Fonte(BaseModel):
    indice: int
    arquivo: str
    titulo: str = ""  # nome do documento, para exibir
    url: str = ""  # página oficial de origem
    trecho: str
    score: float


class OrientacaoResponse(BaseModel):
    resposta: str
    fontes: list[Fonte]
    modo: str


Sinal = Literal["deformacao", "mancha_oleosa", "po_branco_creme"]
# "confirmada_oficial" só deve ser usado com laudo do órgão oficial; o app nunca confirma sozinho.
StatusOcorrencia = Literal["nova", "em_verificacao", "comunicada_adab", "confirmada_oficial", "descartada"]


# O técnico pode registrar sem passar a foto pelo modelo (ex.: só tem foto de fruto aberto).
ResultadoOcorrencia = Literal["suspeita_monilia", "sadio", "podridao_parda", "incerto", "nao_analisada"]


class OcorrenciaCreate(BaseModel):
    municipio: str = Field(..., min_length=2, max_length=80)
    consentimento_localizacao: bool = False
    versao_consentimento: str | None = Field(default=None, max_length=40)
    # Faixa que cobre o território brasileiro: pega latitude/longitude trocadas ou sem sinal
    lat: float | None = Field(default=None, ge=-34, le=6)
    lon: float | None = Field(default=None, ge=-74, le=-28)
    resultado: ResultadoOcorrencia
    confianca: float = Field(..., ge=0, le=1)
    prob_monilia: float | None = Field(default=None, ge=0, le=1)
    sinais: list[Sinal] = Field(default_factory=list, max_length=3)
    versao_modelo: str = Field(..., max_length=80)
    modelo_dummy: bool = False

    @field_validator("municipio")
    @classmethod
    def _limpa_municipio(cls, v: str) -> str:
        v = " ".join(v.split())
        if len(v) < 2:
            raise ValueError("Informe o município.")
        return v

    @model_validator(mode="after")
    def _consentimento(self):
        if (self.lat is None) != (self.lon is None):
            raise ValueError("Informe latitude e longitude juntas.")
        if self.consentimento_localizacao and not self.versao_consentimento:
            raise ValueError("Informe a versão do texto de consentimento aceito.")
        if self.resultado == "nao_analisada":  # sem análise não existe número do modelo para guardar
            self.confianca, self.prob_monilia = 0.0, None
        return self


class OcorrenciaResponse(BaseModel):
    id: str
    criado_em: str
    atualizado_em: str
    municipio: str
    lat: float | None
    lon: float | None
    resultado: ResultadoOcorrencia
    confianca: float
    prob_monilia: float | None
    sinais: list[Sinal]
    versao_modelo: str
    modelo_dummy: bool
    status: StatusOcorrencia
    simulado: bool


class OcorrenciaLista(BaseModel):
    itens: list[OcorrenciaResponse]
    total: int


class StatusUpdate(BaseModel):
    status: StatusOcorrencia


class Criterio(BaseModel):
    texto: str
    pontos: int


class AreaFila(BaseModel):
    chave: str
    municipio: str
    lat: float | None
    lon: float | None
    simulado: bool
    posicao: int | None
    pontos: int
    motivos: list[Criterio]
    esperando_desde: str
    registros: list[str]


class FilaResponse(BaseModel):
    a_verificar: list[AreaFila]
    em_andamento: list[AreaFila]
    criterios: list[Criterio]
    raio_km: int
    janela_dias: int


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    senha: str = Field(min_length=1, max_length=128, repr=False)


class SessaoResponse(BaseModel):
    token: str
    email: str
    expira_em: str
