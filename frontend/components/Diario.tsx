import React, { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { formatDateRio, formatDateTimeRio } from "../utils/timezone";
import toast from "react-hot-toast";
import {
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  GraduationCap,
  Loader2,
  PlayCircle,
  Save,
  StopCircle,
  Trash2,
  TrendingUp,
  FileDown,
  Plus,
  Search,
  UserRound,
  X,
  LockKeyhole,
  ClipboardList,
  MessageSquare,
} from "lucide-react";

interface DiarioProps {
  isProfessor: boolean;
}

type AulaDiario = {
  id: number;
  titulo: string;
  dataAula?: string | null;
  status?: string | null;
  conteudoMinistrado?: string | null;
  observacoes?: string | null;
  iniciadaEm?: string | null;
  finalizadaEm?: string | null;
  cicloId?: number | null;
  quantidadeTempos?: number;
};

type CicloLetivo = {
  id: number;
  nome: string;
  dataInicio?: string;
  dataFim?: string;
  fechado?: boolean;
  fechadoEm?: string | null;
};

const STATUS_PRESENCA = ["PRESENTE", "AUSENTE", "ATRASADO", "JUSTIFICADO"] as const;
const dataBR = (valor?: string | null) =>
  formatDateTimeRio(valor, { dateStyle: "short", timeStyle: "short" }, valor || "—");
const dataCurta = (valor?: string | null) => formatDateRio(valor, valor || "—");
const corDaMedia = (media: number) =>
  media >= 7 ? "neon-lime" : media >= 6 ? "neon-amber" : "text-red-400";
const formatarNumero = (valor: any) =>
  Number(valor ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 });

const Diario: React.FC<DiarioProps> = ({ isProfessor }) => {
  const [loading, setLoading] = useState(true);
  const [turmas, setTurmas] = useState<any[]>([]);
  const [turmaId, setTurmaId] = useState<number | null>(null);
  const [diario, setDiario] = useState<any>(null);
  const [boletim, setBoletim] = useState<any>(null);
  const [aulaSelecionada, setAulaSelecionada] = useState<number | null>(null);
  const [conteudo, setConteudo] = useState({ conteudoMinistrado: "", observacoes: "" });
  const [novaNota, setNovaNota] = useState({
    alunoId: "",
    titulo: "",
    tipo: "PROVA",
    nota: "",
    peso: "1",
  });
  const [notaEditando, setNotaEditando] = useState<any>(null);
  const [salvando, setSalvando] = useState(false);
  const [ciclos, setCiclos] = useState<CicloLetivo[]>([]);
  const [cicloSelecionado, setCicloSelecionado] = useState("todos");
  const [novoCiclo, setNovoCiclo] = useState({ nome: "", dataInicio: "", dataFim: "" });
  const [criandoCiclo, setCriandoCiclo] = useState(false);
  const [busca, setBusca] = useState("");
  const [ordenar, setOrdenar] = useState("nome");
  const [direcao, setDirecao] = useState("asc");
  const [alunoPerfil, setAlunoPerfil] = useState<any>(null);
  const [perfil, setPerfil] = useState<any>(null);
  const [abaAtiva, setAbaAtiva] = useState("visao-geral");
  const [carregandoPerfil, setCarregandoPerfil] = useState(false);
  const [toastsProfessor, setToastsProfessor] = useState<any[]>([]);
  const [buscaToasts, setBuscaToasts] = useState("");

  const parametrosDiario = useMemo(() => {
    const params: Record<string, string> = { ordenar, direcao };
    if (busca.trim()) params.busca = busca.trim();
    if (cicloSelecionado === "sem-ciclo") params.semCiclo = "true";
    else if (cicloSelecionado !== "todos") params.cicloId = cicloSelecionado;
    return params;
  }, [busca, ordenar, direcao, cicloSelecionado]);

  const carregarBoletim = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/diario/meu");
      setBoletim(data);
    } catch {
      toast.error("Não foi possível carregar seu boletim");
    } finally {
      setLoading(false);
    }
  }, []);

  const carregarToastsProfessor = useCallback(async () => {
    if (!isProfessor) return;
    try {
      const { data } = await api.get("/api/toasts/professor", {
        params: { sort: "criadoEm", direction: "desc" },
      });
      setToastsProfessor(Array.isArray(data) ? data : []);
    } catch {
      setToastsProfessor([]);
      toast.error("Não foi possível carregar o histórico de toasts");
    }
  }, [isProfessor]);

  const carregarCiclos = useCallback(async (id: number) => {
    try {
      const { data } = await api.get(`/api/diario/turma/${id}/ciclos`);
      setCiclos(Array.isArray(data) ? data : []);
    } catch {
      setCiclos([]);
      toast.error("Não foi possível carregar os ciclos letivos");
    }
  }, []);

  const carregarDiario = useCallback(
    async (id: number, params = parametrosDiario) => {
      setLoading(true);
      try {
        const { data } = await api.get(`/api/diario/turma/${id}`, { params });
        setDiario(data);
        if (Array.isArray(data?.ciclos)) setCiclos(data.ciclos);
        const emAndamento = (data.aulas || []).find((a: AulaDiario) => a.status === "EM_ANDAMENTO");
        const alvo = emAndamento || (data.aulas || [])[data.aulas.length - 1];
        setAulaSelecionada(alvo?.id ?? null);
        setConteudo({
          conteudoMinistrado: alvo?.conteudoMinistrado || "",
          observacoes: alvo?.observacoes || "",
        });
      } catch {
        toast.error("Não foi possível carregar o diário da turma");
      } finally {
        setLoading(false);
      }
    },
    [parametrosDiario],
  );

  useEffect(() => {
    if (!isProfessor) {
      carregarBoletim();
      return;
    }
    (async () => {
      try {
        const { data } = await api.get("/api/diario/turmas");
        setTurmas(data || []);
        if (data?.length) setTurmaId(data[0].id);
        else setLoading(false);
        carregarToastsProfessor();
      } catch {
        toast.error("Não foi possível carregar as turmas");
        setLoading(false);
      }
    })();
  }, [isProfessor, carregarBoletim, carregarToastsProfessor]);

  useEffect(() => {
    if (!isProfessor || !turmaId) return;
    carregarCiclos(turmaId);
    carregarDiario(turmaId);
  }, [isProfessor, turmaId, parametrosDiario, carregarCiclos, carregarDiario]);

  const aulaAtual: AulaDiario | undefined = (diario?.aulas || []).find(
    (a: AulaDiario) => a.id === aulaSelecionada,
  );
  const aulaCicloFechado = Boolean(
    aulaAtual?.cicloId && ciclos.find((c) => c.id === aulaAtual.cicloId)?.fechado,
  );
  const cicloSelecionadoFechado = Boolean(
    cicloSelecionado !== "todos" &&
    cicloSelecionado !== "sem-ciclo" &&
    ciclos.find((c) => String(c.id) === cicloSelecionado)?.fechado,
  );

  const trocarAula = (id: number) => {
    setAulaSelecionada(id);
    const a = (diario?.aulas || []).find((x: AulaDiario) => x.id === id);
    setConteudo({
      conteudoMinistrado: a?.conteudoMinistrado || "",
      observacoes: a?.observacoes || "",
    });
  };

  const iniciarAula = async () => {
    if (!aulaSelecionada || aulaCicloFechado) return;
    try {
      await api.post(`/api/diario/aula/${aulaSelecionada}/iniciar`);
      toast.success("Aula iniciada");
      if (turmaId) carregarDiario(turmaId);
    } catch {
      toast.error("Erro ao iniciar a aula");
    }
  };

  const finalizarAula = async () => {
    if (!aulaSelecionada || aulaCicloFechado) return;
    try {
      await api.post(`/api/diario/aula/${aulaSelecionada}/finalizar`, conteudo);
      toast.success("Aula finalizada — faltas consolidadas");
      if (turmaId) carregarDiario(turmaId);
    } catch {
      toast.error("Erro ao finalizar a aula");
    }
  };

  const salvarConteudo = async () => {
    if (!aulaSelecionada || aulaCicloFechado) return;
    setSalvando(true);
    try {
      await api.put(`/api/diario/aula/${aulaSelecionada}`, conteudo);
      toast.success("Conteúdo registrado no diário");
      if (turmaId) carregarDiario(turmaId);
    } catch {
      toast.error("Erro ao salvar o conteúdo");
    } finally {
      setSalvando(false);
    }
  };

  const marcarPresenca = async (alunoId: number, status: string) => {
    if (!aulaSelecionada || aulaCicloFechado) return;
    try {
      await api.post(`/api/diario/aula/${aulaSelecionada}/presenca`, { alunoId, status });
      setDiario((prev: any) => {
        if (!prev) return prev;
        const chamada = { ...(prev.chamada || {}) };
        chamada[aulaSelecionada] = { ...(chamada[aulaSelecionada] || {}), [alunoId]: status };
        return { ...prev, chamada };
      });
    } catch {
      toast.error("Erro ao registrar presença");
    }
  };

  const chamadaCompleta = async (status: string) => {
    if (!aulaSelecionada || aulaCicloFechado) return;
    const registros = (diario?.alunos || []).map((a: any) => ({ alunoId: a.id, status }));
    try {
      await api.post(`/api/diario/aula/${aulaSelecionada}/chamada`, { registros });
      toast.success("Chamada registrada");
      if (turmaId) carregarDiario(turmaId);
    } catch {
      toast.error("Erro na chamada em lote");
    }
  };

  const lancarNota = async () => {
    if (
      !turmaId ||
      !novaNota.alunoId ||
      !novaNota.nota ||
      cicloSelecionadoFechado ||
      aulaCicloFechado
    ) {
      toast.error("Selecione o aluno e informe a nota");
      return;
    }
    try {
      await api.post("/api/diario/avaliacoes", {
        alunoId: Number(novaNota.alunoId),
        turmaId,
        aulaId: aulaSelecionada,
        titulo: novaNota.titulo || "Avaliação",
        tipo: novaNota.tipo,
        nota: Number(novaNota.nota.replace(",", ".")),
        peso: Number(novaNota.peso.replace(",", ".")) || 1,
        cicloId:
          cicloSelecionado !== "todos" && cicloSelecionado !== "sem-ciclo"
            ? Number(cicloSelecionado)
            : undefined,
        semCiclo: cicloSelecionado === "sem-ciclo",
      });
      toast.success("Nota lançada");
      setNovaNota({ alunoId: "", titulo: "", tipo: "PROVA", nota: "", peso: "1" });
      carregarDiario(turmaId);
    } catch {
      toast.error("Erro ao lançar a nota");
    }
  };

  const excluirNota = async (id: number) => {
    try {
      await api.delete(`/api/diario/avaliacoes/${id}`);
      if (turmaId) carregarDiario(turmaId);
    } catch {
      toast.error("Erro ao excluir a nota");
    }
  };

  const atualizarNota = async () => {
    if (!notaEditando || cicloSelecionadoFechado) return;
    try {
      await api.put(`/api/diario/avaliacoes/${notaEditando.id}`, {
        titulo: notaEditando.titulo,
        tipo: notaEditando.tipo,
        nota: Number(String(notaEditando.nota).replace(",", ".")),
        peso: Number(String(notaEditando.peso).replace(",", ".")) || 1,
      });
      setNotaEditando(null);
      toast.success("Avaliação atualizada");
      if (turmaId) carregarDiario(turmaId);
    } catch {
      toast.error("Erro ao atualizar a avaliação");
    }
  };

  const baixarRelatorio = async () => {
    if (!turmaId) return;
    try {
      const params: Record<string, string> = {};
      if (cicloSelecionado === "sem-ciclo") params.semCiclo = "true";
      else if (cicloSelecionado !== "todos") params.cicloId = cicloSelecionado;
      const resposta = await api.get(`/api/diario/turma/${turmaId}/relatorio.pdf`, {
        responseType: "blob",
        params,
      });
      const url = URL.createObjectURL(resposta.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `diario-turma-${turmaId}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Relatório PDF baixado");
    } catch {
      toast.error("Não foi possível gerar o relatório PDF");
    }
  };

  const criarCiclo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!turmaId || !novoCiclo.nome.trim() || !novoCiclo.dataInicio || !novoCiclo.dataFim) {
      toast.error("Preencha nome, data de início e data de fim");
      return;
    }
    if (novoCiclo.dataFim < novoCiclo.dataInicio) {
      toast.error("A data final deve ser igual ou posterior à data inicial");
      return;
    }
    setCriandoCiclo(true);
    try {
      await api.post(`/api/diario/turma/${turmaId}/ciclos`, novoCiclo);
      toast.success("Ciclo letivo criado");
      setNovoCiclo({ nome: "", dataInicio: "", dataFim: "" });
      await carregarCiclos(turmaId);
      await carregarDiario(turmaId);
    } catch {
      toast.error("Não foi possível criar o ciclo letivo");
    } finally {
      setCriandoCiclo(false);
    }
  };

  const fecharCiclo = async (ciclo: CicloLetivo) => {
    if (
      ciclo.fechado ||
      !window.confirm(
        `Fechar o ciclo “${ciclo.nome}”? Essa ação pode impedir novas alterações neste ciclo.`,
      )
    )
      return;
    try {
      await api.post(`/api/diario/ciclos/${ciclo.id}/fechar`);
      toast.success(`Ciclo “${ciclo.nome}” fechado`);
      if (turmaId) {
        await carregarCiclos(turmaId);
        await carregarDiario(turmaId);
      }
    } catch {
      toast.error("Não foi possível fechar o ciclo");
    }
  };

  const abrirPerfil = async (aluno: any) => {
    setAlunoPerfil(aluno);
    setPerfil(null);
    setCarregandoPerfil(true);
    try {
      const params: Record<string, string> = {};
      if (cicloSelecionado === "sem-ciclo") params.semCiclo = "true";
      else if (cicloSelecionado !== "todos") params.cicloId = cicloSelecionado;
      const { data } = await api.get(
        `/api/diario/turma/${turmaId}/aluno/${aluno.alunoId ?? aluno.id}`,
        { params },
      );
      setPerfil(data);
    } catch {
      toast.error("Não foi possível carregar o perfil deste aluno");
    } finally {
      setCarregandoPerfil(false);
    }
  };

  const toastsRecentes = useMemo(() => {
    const termo = buscaToasts.trim().toLocaleLowerCase("pt-BR");
    return toastsProfessor
      .filter(
        (item) =>
          !termo ||
          `${item.titulo || ""} ${item.mensagem || ""} ${item.destinatarioNome || ""} ${item.tipo || ""}`
            .toLocaleLowerCase("pt-BR")
            .includes(termo),
      )
      .slice(0, 10);
  }, [buscaToasts, toastsProfessor]);

  if (loading)
    return (
      <div
        className="flex items-center justify-center py-20"
        role="status"
        aria-label="Carregando diário"
      >
        <Loader2 className="w-6 h-6 animate-spin neon" />
      </div>
    );

  if (!isProfessor) {
    const turmasBoletim = boletim?.turmas || [];
    if (!turmasBoletim.length)
      return <p className="txt-dim">Nenhuma turma com registros no diário ainda.</p>;
    return (
      <div className="space-y-4">
        {turmasBoletim.map((item: any, idx: number) => (
          <article key={item.turma?.id ?? idx} className="card card-glow">
            <header className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-semibold title-glow">
                  {item.turma?.nome || item.turma?.codigo}
                </h3>
                <p className="text-xs txt-dim">
                  {item.turma?.curso} {item.turma?.periodo ? `• ${item.turma.periodo}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="chip-info">
                  <CalendarCheck className="w-3.5 h-3.5 neon" /> Frequência{" "}
                  {formatarNumero(item.frequencia)}%
                </span>
                <span className="chip-info">
                  <TrendingUp className={`w-3.5 h-3.5 ${corDaMedia(Number(item.media || 0))}`} />{" "}
                  Média {formatarNumero(item.media)}
                </span>
              </div>
            </header>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 text-center">
              <div className="glass rounded-xl p-3">
                <p className="text-lg font-bold neon">{item.aulasRealizadas ?? 0}</p>
                <p className="text-xs txt-dim">Aulas realizadas</p>
              </div>
              <div className="glass rounded-xl p-3">
                <p className="text-lg font-bold neon-lime">{item.presencas ?? 0}</p>
                <p className="text-xs txt-dim">Presenças (tempos)</p>
              </div>
              <div className="glass rounded-xl p-3">
                <p className="text-lg font-bold text-red-400">{item.faltas ?? 0}</p>
                <p className="text-xs txt-dim">Faltas (tempos)</p>
              </div>
            </div>
            <details className="mb-4">
              <summary className="cursor-pointer text-sm font-medium neon">
                Ver presenças e faltas por aula
              </summary>
              <div className="mt-2 space-y-1">
                {(item.frequencias || []).map((f: any, i: number) => (
                  <div
                    key={f.aulaId ?? i}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl glass text-sm"
                  >
                    <span>
                      {f.titulo}
                      <span className="txt-faint text-xs ml-2">
                        {formatDateRio(f.dataAula, f.dataAula || "")} · {f.quantidadeTempos || 1}{" "}
                        {(f.quantidadeTempos || 1) === 1 ? "tempo" : "tempos"}
                      </span>
                    </span>
                    <span className={f.status === "AUSENTE" ? "text-red-400" : "neon-lime"}>
                      {f.status}
                    </span>
                  </div>
                ))}
              </div>
            </details>
            <section className="mb-4" aria-label="Avaliações da turma">
              <h4 className="text-sm font-semibold mb-2">Notas e avaliações</h4>
              {item.avaliacoes?.length ? (
                <div className="space-y-1">
                  {item.avaliacoes.map((av: any) => (
                    <div
                      key={av.id}
                      className="flex items-center justify-between text-sm px-3 py-2 rounded-xl glass"
                    >
                      <span>
                        {av.titulo} <span className="chip-tag ml-1">{av.tipo}</span>
                      </span>
                      <span className={corDaMedia(Number(av.nota))}>
                        {formatarNumero(av.nota)}{" "}
                        <span className="txt-faint text-xs">(peso {av.peso})</span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm txt-faint">Nenhuma nota lançada ainda.</p>
              )}
            </section>
            <section aria-label="Ciclos e trabalhos">
              <h4 className="text-sm font-semibold mb-2">Ciclos letivos e entregas</h4>
              {item.ciclos?.length ? (
                <div className="space-y-3">
                  {item.ciclos.map((c: any) => (
                    <div key={c.id} className="rounded-xl glass p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong>{c.nome}</strong>
                        <span className={c.fechado ? "badge-off" : "badge-ok"}>
                          {c.fechado ? "Fechado" : "Em andamento"}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-xs">
                        <span>Aulas: {c.aulasRealizadas ?? 0}</span>
                        <span>Presenças (tempos): {c.presencas ?? 0}</span>
                        <span>Faltas (tempos): {c.faltas ?? 0}</span>
                        <span>Frequência: {formatarNumero(c.frequencia)}%</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-3 text-sm">
                        <span>
                          Média:{" "}
                          <strong className={corDaMedia(Number(c.media || 0))}>
                            {formatarNumero(c.media)}
                          </strong>
                        </span>
                        <span>
                          {Array.isArray(c.avaliacoes)
                            ? c.avaliacoes.length
                            : Number(c.avaliacoes ?? 0)}{" "}
                          avaliação(ões)
                        </span>
                      </div>
                      {c.trabalhos?.length ? (
                        <div className="mt-3 space-y-2">
                          {c.trabalhos.map((t: any, ti: number) => (
                            <div
                              key={`${t.id ?? t.titulo}-${ti}`}
                              className="rounded-lg border border-white/10 p-2 text-sm"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <strong>{t.titulo}</strong>
                                <span>Máx. {formatarNumero(t.pontuacaoMaxima)}</span>
                              </div>
                              {t.minhaEntrega ? (
                                <p className="mt-1 text-xs txt-dim">
                                  Entregue em {dataBR(t.minhaEntrega.enviadoEm)} · Nota{" "}
                                  {t.minhaEntrega.pontuacao ?? "Aguardando correção"}
                                  {t.minhaEntrega.feedback
                                    ? ` · Feedback: ${t.minhaEntrega.feedback}`
                                    : ""}
                                </p>
                              ) : (
                                <p className="mt-1 text-xs text-red-300">Sem entrega registrada</p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs txt-faint">Nenhum trabalho neste ciclo.</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm txt-faint">Nenhum ciclo letivo registrado para esta turma.</p>
              )}
            </section>
          </article>
        ))}
      </div>
    );
  }

  if (!turmas.length)
    return <p className="txt-dim">Nenhuma turma vinculada. Cadastre turmas em Administração.</p>;
  const chamadaDaAula: Record<number, string> =
    (diario?.chamada || {})[aulaSelecionada as number] || {};
  const alunos: any[] = diario?.alunos || [];
  const avaliacoes: any[] = diario?.avaliacoes || [];
  const resumo: any[] = Array.isArray(diario?.resumo) ? diario.resumo : [];
  const mediaTurma =
    diario?.mediaTurma ??
    (resumo.length ? resumo.reduce((s, r) => s + Number(r.media || 0), 0) / resumo.length : 0);
  const frequenciaMedia =
    diario?.frequenciaMediaTurma ??
    (resumo.length ? resumo.reduce((s, r) => s + Number(r.frequencia || 0), 0) / resumo.length : 0);
  const entregue = Number(diario?.entregasRecebidas ?? 0);
  const esperado = Number(diario?.entregasEsperadas ?? 0);
  const selecionarOrdenacao = (campo: string) => {
    if (ordenar === campo) setDirecao(direcao === "asc" ? "desc" : "asc");
    else {
      setOrdenar(campo);
      setDirecao(campo === "nome" ? "asc" : "desc");
    }
  };

  return (
    <div className="space-y-4">
      <section className="card" aria-label="Filtros do diário">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="text-sm txt-dim">
            Turma
            <select
              className="input-field mt-1"
              value={turmaId ?? ""}
              onChange={(e) => {
                setTurmaId(Number(e.target.value));
                setCicloSelecionado("todos");
              }}
            >
              <option value="">Selecione</option>
              {turmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome || t.codigo} {t.curso ? `— ${t.curso}` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm txt-dim">
            Ciclo letivo
            <select
              className="input-field mt-1"
              value={cicloSelecionado}
              onChange={(e) => setCicloSelecionado(e.target.value)}
            >
              <option value="todos">Todos os ciclos</option>
              <option value="sem-ciclo">Sem ciclo</option>
              {ciclos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                  {c.fechado ? " (fechado)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm txt-dim">
            Buscar aluno
            <span className="relative mt-1 block">
              <Search className="absolute left-3 top-3 w-4 h-4 txt-faint" />
              <input
                className="input-field pl-9"
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Nome do aluno"
              />
            </span>
          </label>
          <label className="text-sm txt-dim">
            Ordenar por
            <select
              className="input-field mt-1"
              value={ordenar}
              onChange={(e) => setOrdenar(e.target.value)}
            >
              <option value="nome">Nome</option>
              <option value="media">Média</option>
              <option value="frequencia">Frequência</option>
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs txt-dim">Direção:</span>
          <button
            type="button"
            aria-pressed={direcao === "asc"}
            onClick={() => setDirecao("asc")}
            className={`theme-chip ${direcao === "asc" ? "theme-chip-active" : ""}`}
          >
            Crescente
          </button>
          <button
            type="button"
            aria-pressed={direcao === "desc"}
            onClick={() => setDirecao("desc")}
            className={`theme-chip ${direcao === "desc" ? "theme-chip-active" : ""}`}
          >
            Decrescente
          </button>
          <button onClick={baixarRelatorio} className="btn-secondary text-sm sm:ml-auto">
            <FileDown className="w-4 h-4" /> Baixar diário em PDF
          </button>
        </div>
      </section>

      <nav className="card p-2" aria-label="Seções do diário">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {[
            ["visao-geral", "Visão geral"],
            ["ciclos", "Ciclos"],
            ["aula", "Aula"],
            ["chamada", "Chamada"],
            ["avaliacoes", "Avaliações"],
            ["diario", "Diário"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setAbaAtiva(id)}
              aria-selected={abaAtiva === id}
              className={`theme-chip justify-center py-2 ${abaAtiva === id ? "theme-chip-active" : ""}`}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      {abaAtiva === "visao-geral" && (
        <section
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
          aria-label="Indicadores da turma"
        >
          <div className="card flex items-center gap-3">
            <CalendarCheck className="w-6 h-6 neon-lime" />
            <div>
              <p className="text-xs txt-dim">Frequência média</p>
              <p className="text-xl font-bold">{formatarNumero(frequenciaMedia)}%</p>
            </div>
          </div>
          <div className="card flex items-center gap-3">
            <TrendingUp className="w-6 h-6 neon-amber" />
            <div>
              <p className="text-xs txt-dim">Média de notas</p>
              <p className={`text-xl font-bold ${corDaMedia(Number(mediaTurma))}`}>
                {formatarNumero(mediaTurma)}
              </p>
            </div>
          </div>
          <div className="card flex items-center gap-3">
            <ClipboardList className="w-6 h-6 neon" />
            <div>
              <p className="text-xs txt-dim">Trabalhos entregues</p>
              <p className="text-xl font-bold">
                {entregue}
                <span className="text-sm txt-dim">{esperado ? ` / ${esperado}` : ""}</span>
              </p>
            </div>
          </div>
        </section>
      )}

      {abaAtiva === "visao-geral" && (
        <section className="card" aria-labelledby="toasts-heading">
          <header className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h3 id="toasts-heading" className="font-semibold flex items-center gap-2">
                <MessageSquare className="w-4 h-4 neon-violet" /> Últimos toasts
              </h3>
              <p className="text-xs txt-dim mt-1">
                Os 10 recados mais recentes enviados aos alunos.
              </p>
            </div>
            <span className="chip-tag">{toastsRecentes.length} exibido(s)</span>
          </header>
          <label className="relative block mb-3" htmlFor="buscar-toasts">
            <Search className="absolute left-3 top-3 w-4 h-4 txt-faint" />
            <input
              id="buscar-toasts"
              className="input-field pl-9"
              type="search"
              value={buscaToasts}
              onChange={(e) => setBuscaToasts(e.target.value)}
              placeholder="Pesquisar por aluno, tipo ou mensagem"
            />
          </label>
          <div className="max-h-80 overflow-y-auto pr-1 space-y-2" aria-live="polite">
            {toastsRecentes.map((item) => (
              <article key={item.id} className="rounded-xl glass px-3 py-2.5 border border-white/5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <strong className="text-sm">{item.titulo || "Toast"}</strong>
                    <p className="text-xs txt-dim mt-0.5">
                      Para {item.destinatarioNome || "aluno"} · {item.tipo || "INFO"}
                    </p>
                  </div>
                  <time className="text-xs txt-faint">{dataBR(item.criadoEm)}</time>
                </div>
                <p className="text-sm mt-2">{item.mensagem}</p>
              </article>
            ))}
            {!toastsRecentes.length && (
              <p className="text-sm txt-faint py-4 text-center">
                {buscaToasts
                  ? "Nenhum toast encontrado para essa pesquisa."
                  : "Nenhum toast enviado ainda."}
              </p>
            )}
          </div>
        </section>
      )}

      {abaAtiva === "ciclos" && (
        <section className="card" aria-labelledby="ciclos-heading">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
            <h3 id="ciclos-heading" className="font-semibold flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 neon" /> Ciclos letivos
            </h3>
          </div>
          <form
            onSubmit={criarCiclo}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mb-4"
          >
            <label className="sr-only" htmlFor="ciclo-nome">
              Nome do ciclo
            </label>
            <input
              id="ciclo-nome"
              className="input-field"
              placeholder="Nome do ciclo (ex.: 1º semestre)"
              value={novoCiclo.nome}
              onChange={(e) => setNovoCiclo({ ...novoCiclo, nome: e.target.value })}
              required
            />
            <label className="text-xs txt-dim">
              Data de início
              <input
                aria-label="Data de início do ciclo"
                className="input-field mt-1"
                type="date"
                value={novoCiclo.dataInicio}
                onChange={(e) => setNovoCiclo({ ...novoCiclo, dataInicio: e.target.value })}
                required
              />
            </label>
            <label className="text-xs txt-dim">
              Data de fim
              <input
                aria-label="Data de fim do ciclo"
                className="input-field mt-1"
                type="date"
                value={novoCiclo.dataFim}
                onChange={(e) => setNovoCiclo({ ...novoCiclo, dataFim: e.target.value })}
                required
              />
            </label>
            <button type="submit" disabled={criandoCiclo} className="btn-primary text-sm self-end">
              {criandoCiclo ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}{" "}
              Criar ciclo
            </button>
          </form>
          <div className="space-y-2">
            {ciclos.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl glass px-3 py-2"
              >
                <div>
                  <strong className="text-sm">{c.nome}</strong>
                  <p className="text-xs txt-dim">
                    {dataCurta(c.dataInicio)} – {dataCurta(c.dataFim)}
                    {c.fechadoEm ? ` · Fechado em ${dataBR(c.fechadoEm)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={c.fechado ? "badge-off" : "badge-ok"}>
                    {c.fechado ? "Fechado" : "Aberto"}
                  </span>
                  {!c.fechado && (
                    <button
                      type="button"
                      onClick={() => fecharCiclo(c)}
                      className="btn-secondary text-xs px-3 py-1.5 border border-amber-500/50 text-amber-200"
                      aria-label={`Fechar ciclo ${c.nome}`}
                    >
                      <LockKeyhole className="w-4 h-4" /> Fechar ciclo
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!ciclos.length && (
              <p className="text-sm txt-faint">Nenhum ciclo letivo criado para esta turma.</p>
            )}
          </div>
        </section>
      )}

      {/* A seleção, conteúdo ministrado, observações e controles de chamada da aula são mantidos em seção independente dos ciclos. */}
      {abaAtiva === "aula" && (
        <section className="card">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="text-sm txt-dim">
              Aula
              <select
                className="input-field mt-1"
                value={aulaSelecionada ?? ""}
                onChange={(e) => trocarAula(Number(e.target.value))}
              >
                <option value="">Selecione uma aula</option>
                {(diario?.aulas || []).map((a: AulaDiario) => (
                  <option key={a.id} value={a.id}>
                    {a.titulo} — {a.quantidadeTempos || 1}{" "}
                    {(a.quantidadeTempos || 1) === 1 ? "tempo" : "tempos"} —{" "}
                    {a.status || "AGENDADA"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {aulaAtual && (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip-info">
                  {aulaAtual.quantidadeTempos || 1}{" "}
                  {(aulaAtual.quantidadeTempos || 1) === 1 ? "tempo" : "tempos"}
                </span>
                <span className="chip-info">Início: {dataBR(aulaAtual.iniciadaEm)}</span>
                <span className="chip-info">Fim: {dataBR(aulaAtual.finalizadaEm)}</span>
                <span className={aulaAtual.status === "FINALIZADA" ? "badge-off" : "badge-ok"}>
                  {aulaAtual.status || "AGENDADA"}
                </span>
                <div className="ml-auto flex flex-wrap gap-2">
                  {aulaAtual.status !== "EM_ANDAMENTO" && aulaAtual.status !== "FINALIZADA" && (
                    <button
                      disabled={aulaCicloFechado}
                      onClick={iniciarAula}
                      className="btn-primary text-xs px-3 py-1.5"
                    >
                      <PlayCircle className="w-4 h-4" /> Iniciar aula
                    </button>
                  )}
                  {aulaAtual.status === "EM_ANDAMENTO" && (
                    <button
                      disabled={aulaCicloFechado}
                      onClick={finalizarAula}
                      className="btn-secondary text-xs px-3 py-1.5"
                    >
                      <StopCircle className="w-4 h-4 neon-amber" /> Finalizar aula
                    </button>
                  )}
                </div>
              </div>
              {aulaCicloFechado && (
                <p className="text-xs text-amber-200">
                  Este ciclo está fechado. Os registros permanecem disponíveis para consulta, mas
                  não podem ser alterados.
                </p>
              )}
              <textarea
                disabled={aulaCicloFechado}
                aria-label="Conteúdo ministrado nesta aula"
                className="input-field w-full"
                rows={3}
                placeholder="Conteúdo ministrado nesta aula..."
                value={conteudo.conteudoMinistrado}
                onChange={(e) => setConteudo({ ...conteudo, conteudoMinistrado: e.target.value })}
              />
              <textarea
                disabled={aulaCicloFechado}
                aria-label="Observações da aula"
                className="input-field w-full"
                rows={2}
                placeholder="Observações"
                value={conteudo.observacoes}
                onChange={(e) => setConteudo({ ...conteudo, observacoes: e.target.value })}
              />
              <div className="flex justify-end">
                <button
                  onClick={salvarConteudo}
                  disabled={salvando || aulaCicloFechado}
                  className="btn-primary text-sm"
                >
                  {salvando ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}{" "}
                  Salvar conteúdo
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {abaAtiva === "chamada" && aulaSelecionada && (
        <section className="card">
          <header className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-semibold flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 neon" /> Chamada{" "}
              <span className="chip-tag">
                {aulaAtual?.quantidadeTempos || 1}{" "}
                {(aulaAtual?.quantidadeTempos || 1) === 1 ? "tempo" : "tempos"}
              </span>
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                disabled={aulaCicloFechado}
                onClick={() => chamadaCompleta("PRESENTE")}
                className="btn-secondary text-xs px-3 py-1.5"
              >
                Todos presentes
              </button>
              <button
                disabled={aulaCicloFechado}
                onClick={() => chamadaCompleta("AUSENTE")}
                className="btn-secondary text-xs px-3 py-1.5"
              >
                Todos ausentes
              </button>
            </div>
          </header>
          <div className="space-y-1">
            {alunos.map((aluno) => (
              <div
                key={aluno.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl table-row-glass"
              >
                <span className="text-sm">{aluno.nome}</span>
                <div className="flex flex-wrap gap-1">
                  {STATUS_PRESENCA.map((st) => {
                    const ativo = (chamadaDaAula[aluno.id] || "AUSENTE") === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={ativo}
                        disabled={aulaCicloFechado}
                        onClick={() => marcarPresenca(aluno.id, st)}
                        className={`theme-chip ${ativo ? "theme-chip-active" : ""}`}
                      >
                        {st.charAt(0) + st.slice(1).toLowerCase()}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {!alunos.length && (
              <p className="text-sm txt-faint">Nenhum aluno matriculado nesta turma.</p>
            )}
          </div>
        </section>
      )}

      {abaAtiva === "avaliacoes" && (
        <section className="card">
          <h3 className="font-semibold flex items-center gap-2 mb-4">
            <GraduationCap className="w-4 h-4 neon-violet" /> Avaliações
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-2 mb-4">
            <select
              aria-label="Aluno da avaliação"
              className="input-field md:col-span-2"
              value={novaNota.alunoId}
              onChange={(e) => setNovaNota({ ...novaNota, alunoId: e.target.value })}
            >
              <option value="">Aluno</option>
              {alunos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
            <input
              aria-label="Título da avaliação"
              className="input-field"
              placeholder="Título"
              value={novaNota.titulo}
              onChange={(e) => setNovaNota({ ...novaNota, titulo: e.target.value })}
            />
            <select
              aria-label="Tipo da avaliação"
              className="input-field"
              value={novaNota.tipo}
              onChange={(e) => setNovaNota({ ...novaNota, tipo: e.target.value })}
            >
              {["PROVA", "TRABALHO", "QUIZ", "PARTICIPACAO", "PROJETO"].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              aria-label="Nota"
              className="input-field"
              placeholder="Nota"
              value={novaNota.nota}
              onChange={(e) => setNovaNota({ ...novaNota, nota: e.target.value })}
            />
            <div className="flex gap-2">
              <input
                aria-label="Peso"
                className="input-field w-20"
                placeholder="Peso"
                value={novaNota.peso}
                onChange={(e) => setNovaNota({ ...novaNota, peso: e.target.value })}
              />
              <button
                onClick={lancarNota}
                disabled={cicloSelecionadoFechado || aulaCicloFechado}
                className="btn-primary text-sm whitespace-nowrap"
              >
                Lançar
              </button>
            </div>
          </div>
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {avaliacoes.map((av) => {
              const bloqueada = Boolean(
                av.cicloId && ciclos.find((c) => c.id === av.cicloId)?.fechado,
              );
              return notaEditando?.id === av.id ? (
                <div
                  key={av.id}
                  className="grid grid-cols-1 md:grid-cols-5 gap-2 rounded-xl table-row-glass p-2"
                >
                  <input
                    className="input-field"
                    value={notaEditando.titulo}
                    onChange={(e) => setNotaEditando({ ...notaEditando, titulo: e.target.value })}
                  />
                  <select
                    className="input-field"
                    value={notaEditando.tipo}
                    onChange={(e) => setNotaEditando({ ...notaEditando, tipo: e.target.value })}
                  >
                    {["PROVA", "TRABALHO", "QUIZ", "PARTICIPACAO", "PROJETO"].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  <input
                    className="input-field"
                    value={notaEditando.nota}
                    onChange={(e) => setNotaEditando({ ...notaEditando, nota: e.target.value })}
                  />
                  <input
                    className="input-field"
                    value={notaEditando.peso}
                    onChange={(e) => setNotaEditando({ ...notaEditando, peso: e.target.value })}
                  />
                  <div className="flex gap-2">
                    <button onClick={atualizarNota} className="btn-primary text-xs">
                      Salvar
                    </button>
                    <button onClick={() => setNotaEditando(null)} className="btn-secondary text-xs">
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  key={av.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm px-3 py-2 rounded-xl table-row-glass"
                >
                  <span>
                    <strong>
                      {av.alunoNome || resumo.find((r) => r.alunoId === av.alunoId)?.nome}
                    </strong>{" "}
                    — {av.titulo} <span className="chip-tag ml-1">{av.tipo}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className={corDaMedia(Number(av.nota))}>
                      {formatarNumero(av.nota)}{" "}
                      <span className="txt-faint text-xs">(peso {av.peso})</span>
                    </span>
                    <button
                      onClick={() => setNotaEditando({ ...av })}
                      disabled={bloqueada}
                      className="btn-secondary text-xs px-2 py-1"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => excluirNota(av.id)}
                      disabled={bloqueada}
                      className="icon-btn"
                      title="Excluir nota"
                      aria-label={`Excluir avaliação ${av.titulo}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </span>
                </div>
              );
            })}
            {!avaliacoes.length && <p className="text-sm txt-faint">Nenhuma avaliação lançada.</p>}
          </div>
        </section>
      )}

      {abaAtiva === "diario" && (
        <section className="card overflow-x-auto">
          <h3 className="font-semibold flex items-center gap-2 mb-4">
            <BookOpen className="w-4 h-4 neon-lime" /> Diário da turma{" "}
            <span className="chip-tag ml-2">
              {diario?.totalAulasRealizadas || 0} aula(s) · {diario?.totalTemposRealizados || 0}{" "}
              tempo(s)
            </span>
          </h3>
          <table className="w-full text-sm table-diario">
            <thead>
              <tr className="txt-dim text-left">
                <th className="py-2 pr-4">
                  <button
                    type="button"
                    onClick={() => selecionarOrdenacao("nome")}
                    className="font-semibold"
                    aria-label={`Ordenar por nome ${ordenar === "nome" ? direcao : ""}`}
                  >
                    Aluno{ordenar === "nome" ? (direcao === "asc" ? " ↑" : " ↓") : ""}
                  </button>
                </th>
                <th className="py-2 pr-4">Presenças (tempos)</th>
                <th className="py-2 pr-4">Faltas (tempos)</th>
                <th className="py-2 pr-4">
                  <button
                    type="button"
                    onClick={() => selecionarOrdenacao("frequencia")}
                    className="font-semibold"
                  >
                    Frequência{ordenar === "frequencia" ? (direcao === "asc" ? " ↑" : " ↓") : ""}
                  </button>
                </th>
                <th className="py-2 pr-4">Avaliações</th>
                <th className="py-2 pr-4">
                  <button
                    type="button"
                    onClick={() => selecionarOrdenacao("media")}
                    className="font-semibold"
                  >
                    Média{ordenar === "media" ? (direcao === "asc" ? " ↑" : " ↓") : ""}
                  </button>
                </th>
                <th className="py-2 pr-4">Trabalhos</th>
                <th className="py-2 pr-4">Situação</th>
                <th className="py-2">Perfil</th>
              </tr>
            </thead>
            <tbody>
              {resumo.map((r: any) => (
                <tr key={r.alunoId} className="table-row-glass border-t divider">
                  <td className="py-2 pr-4">{r.nome}</td>
                  <td className="py-2 pr-4 neon-lime">{r.presencas}</td>
                  <td className="py-2 pr-4 text-red-400">{r.faltas}</td>
                  <td className="py-2 pr-4">{formatarNumero(r.frequencia)}%</td>
                  <td className="py-2 pr-4">{r.totalAvaliacoes}</td>
                  <td className={`py-2 pr-4 font-semibold ${corDaMedia(Number(r.media || 0))}`}>
                    {formatarNumero(r.media)}
                  </td>
                  <td className="py-2 pr-4">
                    {r.trabalhosEntregues ?? 0} entregues
                    {r.trabalhosPendentes ? ` · ${r.trabalhosPendentes} pendentes` : ""}
                  </td>
                  <td className="py-2 pr-4">
                    <span className={r.situacao === "APROVADO" ? "badge-ok" : "badge-off"}>
                      {r.situacao || "—"}
                    </span>
                  </td>
                  <td className="py-2">
                    <button
                      type="button"
                      onClick={() => abrirPerfil(r)}
                      className="btn-secondary text-xs px-2 py-1"
                      aria-label={`Abrir perfil de ${r.nome}`}
                    >
                      <UserRound className="w-4 h-4" />
                      <span className="hidden sm:inline">Ver aluno</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!resumo.length && <p className="text-sm txt-faint mt-2">Sem alunos para consolidar.</p>}
        </section>
      )}

      {abaAtiva === "diario" && (diario?.trabalhos || []).length > 0 && (
        <section className="card">
          <h3 className="font-semibold flex items-center gap-2 mb-3">
            <ClipboardList className="w-4 h-4 neon" /> Trabalhos e entregas
          </h3>
          <div className="space-y-3">
            {diario.trabalhos.map((t: any) => (
              <article key={t.id} className="rounded-xl glass p-3">
                <h4 className="font-medium">{t.titulo}</h4>
                {t.descricao && <p className="text-sm txt-dim mt-1">{t.descricao}</p>}
                <p className="text-xs txt-dim mt-1">
                  Pontuação máxima: {formatarNumero(t.pontuacaoMaxima)} · Entregues:{" "}
                  {t.entregasRecebidas ?? t.entregas?.length ?? 0} · Pendentes: {t.pendentes ?? 0}
                  {t.prazoEntrega ? ` · Prazo: ${dataBR(t.prazoEntrega)}` : ""}
                </p>
                {t.entregas?.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {t.entregas.map((e: any, i: number) => (
                      <div
                        key={`${e.alunoId}-${i}`}
                        className="flex flex-wrap justify-between gap-2 text-xs border-t border-white/10 pt-2"
                      >
                        <span>
                          {e.alunoNome} · {e.enviadoEm ? dataBR(e.enviadoEm) : "Enviada"}
                        </span>
                        <span>
                          {e.corrigida
                            ? `Nota ${e.pontuacao ?? "—"}${e.feedback ? ` · ${e.feedback}` : ""}`
                            : "Aguardando correção"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {alunoPerfil && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 sm:p-6"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setAlunoPerfil(null);
              setPerfil(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="perfil-titulo"
            className="card card-glow my-4 w-full max-w-3xl"
          >
            <header className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 id="perfil-titulo" className="text-lg font-semibold">
                  <UserRound className="inline w-5 h-5 mr-2 neon" />
                  {perfil?.aluno?.nome || alunoPerfil.nome}
                </h3>
                <p className="text-xs txt-dim">
                  Perfil individual ·{" "}
                  {cicloSelecionado === "todos"
                    ? "Todos os ciclos"
                    : cicloSelecionado === "sem-ciclo"
                      ? "Sem ciclo"
                      : ciclos.find((c) => String(c.id) === cicloSelecionado)?.nome}
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Fechar perfil"
                onClick={() => {
                  setAlunoPerfil(null);
                  setPerfil(null);
                }}
              >
                <X className="w-5 h-5" />
              </button>
            </header>
            {carregandoPerfil ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin neon" />
              </div>
            ) : perfil ? (
              <div className="space-y-4">
                <section>
                  <h4 className="font-semibold mb-2">Frequência por aula</h4>
                  <div className="space-y-1">
                    {(perfil.frequencias || []).map((f: any, i: number) => (
                      <div
                        key={`${f.titulo}-${i}`}
                        className="flex flex-wrap justify-between gap-2 rounded-lg glass px-3 py-2 text-sm"
                      >
                        <span>
                          {f.titulo} · {f.dataAula ? dataBR(f.dataAula) : "—"}
                        </span>
                        <span
                          className={f.statusPresenca === "AUSENTE" ? "text-red-400" : "neon-lime"}
                        >
                          {f.statusPresenca || "—"}
                        </span>
                      </div>
                    ))}
                    {!perfil.frequencias?.length && (
                      <p className="text-sm txt-faint">
                        Sem registros de frequência neste período.
                      </p>
                    )}
                  </div>
                </section>
                <section>
                  <h4 className="font-semibold mb-2">Notas e avaliações</h4>
                  <div className="space-y-1">
                    {(perfil.avaliacoes || []).map((a: any, i: number) => (
                      <div
                        key={a.id ?? i}
                        className="flex flex-wrap justify-between gap-2 rounded-lg glass px-3 py-2 text-sm"
                      >
                        <span>
                          {a.titulo}
                          {a.tipo ? ` · ${a.tipo}` : ""}
                        </span>
                        <span className={corDaMedia(Number(a.nota || 0))}>
                          {formatarNumero(a.nota)}
                        </span>
                      </div>
                    ))}
                    {!perfil.avaliacoes?.length && (
                      <p className="text-sm txt-faint">Sem avaliações neste período.</p>
                    )}
                  </div>
                </section>
                <section>
                  <h4 className="font-semibold mb-2">Trabalhos, entregas e feedback</h4>
                  <div className="space-y-2">
                    {(perfil.trabalhos || []).map((t: any, i: number) => (
                      <article
                        key={t.id ?? `${t.titulo}-${i}`}
                        className="rounded-lg glass p-3 text-sm"
                      >
                        <div className="flex flex-wrap justify-between gap-2">
                          <strong>{t.titulo}</strong>
                          <span>Máximo: {formatarNumero(t.pontuacaoMaxima)}</span>
                        </div>
                        {t.minhaEntrega ? (
                          <div className="mt-2 space-y-1 text-xs txt-dim">
                            <p>Entregue em: {dataBR(t.minhaEntrega.enviadoEm)}</p>
                            <p>Pontuação: {t.minhaEntrega.pontuacao ?? "Aguardando correção"}</p>
                            <p>Feedback: {t.minhaEntrega.feedback || "Sem feedback registrado."}</p>
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-red-300">Nenhuma entrega registrada.</p>
                        )}
                      </article>
                    ))}
                    {!perfil.trabalhos?.length && (
                      <p className="text-sm txt-faint">Sem trabalhos neste período.</p>
                    )}
                  </div>
                </section>
              </div>
            ) : (
              <p className="text-sm txt-faint">Não foi possível obter os dados do perfil.</p>
            )}
            <footer className="flex justify-end mt-4">
              <button
                type="button"
                onClick={() => {
                  setAlunoPerfil(null);
                  setPerfil(null);
                }}
                className="btn-secondary text-sm"
              >
                Fechar
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
};

export default Diario;
