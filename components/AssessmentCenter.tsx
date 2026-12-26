import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock3, Lightbulb, Loader2, Plus, Trash2, X, Pencil, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { Usuario } from '../types';
import { formatTimeRio, parseDateTimeInRio } from '../utils/timezone';

type Questao = {
  id: string;
  enunciado: string;
  tipo: 'MULTIPLA_ESCOLHA' | 'ABERTA';
  opcoes: string[];
  pontos: number;
  respostaEsperada?: string;
  criterioCorrecao?: string;
};

type Tentativa = {
  id: number;
  status: 'EM_ANDAMENTO' | 'ENTREGUE' | 'CORRIGIDA' | 'CONFIRMADA';
  iniciadaEm: string;
  iniciadaEmEpochMs?: number;
  questoesConfirmadas: number;
  totalQuestoes: number;
  respostas?: Record<string, { resposta: string; confirmada: boolean }>;
  feedback?: Array<{ questaoId: string; pontos: number; pontosMaximos: number; feedback: string }>;
  pontuacaoObtida?: number;
  pontuacaoMaxima?: number;
  pontuacaoRegistradaNoDiario?: boolean;
};

type Avaliacao = {
  id: number;
  titulo: string;
  status: 'PREPARADA' | 'EM_ANDAMENTO' | 'ENCERRADA';
  criadaEm: string;
  iniciadaEm?: string;
  totalQuestoes: number;
  pontuacaoMaxima: number;
  totalAlunosQueIniciaram?: number;
  questoes: Questao[];
  tentativa?: Tentativa | null;
};

type QuestaoForm = {
  clientId: string;
  enunciado: string;
  tipo: 'MULTIPLA_ESCOLHA' | 'ABERTA';
  opcoes: string[];
  respostaEsperada: string;
  criterioCorrecao: string;
  pontos: number;
};

interface AssessmentCenterProps {
  aulaId: number;
  user: Usuario;
  refreshSignal: number;
  onClose: () => void;
}

const novaQuestao = (): QuestaoForm => ({
  clientId: crypto.randomUUID(),
  enunciado: '',
  tipo: 'MULTIPLA_ESCOLHA',
  opcoes: ['', ''],
  respostaEsperada: '',
  criterioCorrecao: '',
  pontos: 1,
});

const hora = (value?: string | number) => formatTimeRio(value, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

const AssessmentCenter: React.FC<AssessmentCenterProps> = ({ aulaId, user, refreshSignal, onClose }) => {
  const docente = user.tipo === 'PROFESSOR' || user.tipo === 'ADMIN';
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [dashboard, setDashboard] = useState<any>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [titulo, setTitulo] = useState('');
  const [questoes, setQuestoes] = useState<QuestaoForm[]>([novaQuestao()]);
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [dicas, setDicas] = useState<Record<string, string>>({});
  const [dicaLoading, setDicaLoading] = useState<string | null>(null);
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  const selected = useMemo(() => avaliacoes.find((item) => item.id === selectedId) || null, [avaliacoes, selectedId]);
  const tentativa = selected?.tentativa || null;

  const carregar = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/avaliacoes-online/aula/${aulaId}`);
      const items = Array.isArray(data) ? data as Avaliacao[] : [];
      setAvaliacoes(items);
      setSelectedId((current) => current && items.some((item) => item.id === current) ? current : (docente ? current : items[0]?.id ?? null));
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível carregar as avaliações desta aula.');
    }
  }, [aulaId, docente]);

  const carregarDashboard = useCallback(async (id: number) => {
    if (!docente) return;
    try {
      const { data } = await api.get(`/api/avaliacoes-online/${id}/dashboard`);
      setDashboard(data);
    } catch {
      setDashboard(null);
    }
  }, [docente]);

  useEffect(() => { void carregar(); }, [carregar, refreshSignal]);
  useEffect(() => {
    if (!docente || !selectedId || selected?.status !== 'EM_ANDAMENTO') return;
    void carregarDashboard(selectedId);
    const poll = window.setInterval(() => void carregarDashboard(selectedId), 5000);
    return () => window.clearInterval(poll);
  }, [docente, selectedId, selected?.status, carregarDashboard, refreshSignal]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (tentativa?.respostas) {
      setRespostas((current) => {
        const next = { ...current };
        Object.entries(tentativa.respostas || {}).forEach(([id, answer]) => { next[id] = answer.resposta; });
        return next;
      });
    }
  }, [tentativa?.id, tentativa?.respostas]);

  const iniciarAvaliacao = async (id: number) => {
    setLoading(true);
    try {
      await api.post(`/api/avaliacoes-online/${id}/iniciar`);
      toast.success('Avaliação iniciada. Os alunos foram avisados.');
      await carregar();
      await carregarDashboard(id);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível iniciar a avaliação.');
    } finally { setLoading(false); }
  };

  const iniciarTentativa = async (id: number) => {
    setLoading(true);
    try {
      const { data } = await api.post(`/api/avaliacoes-online/${id}/tentativa`);
      setAvaliacoes((current) => current.map((item) => item.id === id ? data : item));
      setSelectedId(id);
      toast.success('Sua tentativa foi iniciada.');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível iniciar a tentativa.');
    } finally { setLoading(false); }
  };

  const prepararAvaliacao = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!titulo.trim() || questoes.length === 0) {
      toast.error('Informe um título e pelo menos uma questão.');
      return;
    }
    const payloadQuestions = questoes.map((question) => ({
      enunciado: question.enunciado.trim(),
      tipo: question.tipo,
      opcoes: question.tipo === 'MULTIPLA_ESCOLHA' ? question.opcoes.map((option) => option.trim()).filter(Boolean) : [],
      respostaEsperada: question.respostaEsperada.trim(),
      criterioCorrecao: question.criterioCorrecao.trim(),
      pontos: Number(question.pontos),
    }));
    setLoading(true);
    try {
      const request = { aulaId, titulo: titulo.trim(), questoes: payloadQuestions };
      const { data } = editingId
        ? await api.put(`/api/avaliacoes-online/${editingId}`, request)
        : await api.post('/api/avaliacoes-online', request);
      setAvaliacoes((current) => editingId
        ? current.map((item) => item.id === editingId ? data as Avaliacao : item)
        : [data as Avaliacao, ...current]);
      setSelectedId(data.id);
      setShowBuilder(false);
      setEditingId(null);
      setTitulo('');
      setQuestoes([novaQuestao()]);
      toast.success(editingId ? 'Avaliação atualizada.' : 'Avaliação preparada. Ela só começará quando você clicar em Iniciar avaliação.');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível preparar a avaliação. Confira enunciados, gabaritos e critérios.');
    } finally { setLoading(false); }
  };

  const setQuestao = (clientId: string, patch: Partial<QuestaoForm>) => {
    setQuestoes((current) => current.map((question) => question.clientId === clientId ? { ...question, ...patch } : question));
  };

  const editarAvaliacao = (item: Avaliacao) => {
    setEditingId(item.id);
    setSelectedId(item.id);
    setTitulo(item.titulo);
    setQuestoes(item.questoes.map((q) => ({ clientId: q.id, enunciado: q.enunciado, tipo: q.tipo, opcoes: q.opcoes || [], respostaEsperada: q.respostaEsperada || '', criterioCorrecao: q.criterioCorrecao || '', pontos: q.pontos })));
    setShowBuilder(true);
  };

  const excluirAvaliacao = async (id: number) => {
    if (!window.confirm('Excluir esta avaliação preparada?')) return;
    try {
      await api.delete(`/api/avaliacoes-online/${id}`);
      setAvaliacoes((current) => current.filter((item) => item.id !== id));
      setSelectedId(null);
      toast.success('Avaliação excluída.');
    } catch (error: any) { toast.error(error?.response?.data?.message || 'Não foi possível excluir a avaliação.'); }
  };

  const enviarPorEmail = async (id: number) => {
    try {
      const { data } = await api.post(`/api/avaliacoes-online/${id}/enviar-email`);
      toast.success(`${data.enviados} e-mail(s) enviado(s)${data.semEmail ? `; ${data.semEmail} aluno(s) sem e-mail` : ''}.`);
    } catch (error: any) { toast.error(error?.response?.data?.message || 'Não foi possível enviar os e-mails.'); }
  };

  const confirmarResposta = async (questao: Questao) => {
    const answer = respostas[questao.id]?.trim();
    if (!answer || !tentativa) { toast.error('Responda a questão antes de confirmar.'); return; }
    setSavingQuestion(questao.id);
    try {
      await api.post(`/api/avaliacoes-online/tentativas/${tentativa.id}/questoes/${encodeURIComponent(questao.id)}/confirmar`, { resposta: answer });
      await carregar();
      toast.success('Resposta confirmada e bloqueada.');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível confirmar a resposta.');
    } finally { setSavingQuestion(null); }
  };

  const pedirDica = async (questao: Questao) => {
    if (!tentativa) return;
    setDicaLoading(questao.id);
    try {
      const { data } = await api.post(`/api/avaliacoes-online/tentativas/${tentativa.id}/questoes/${encodeURIComponent(questao.id)}/dica`);
      setDicas((current) => ({ ...current, [questao.id]: data.dica }));
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível gerar uma dica agora.');
    } finally { setDicaLoading(null); }
  };

  const entregar = async () => {
    if (!tentativa) return;
    setLoading(true);
    try {
      await api.post(`/api/avaliacoes-online/tentativas/${tentativa.id}/entregar`);
      await carregar();
      toast.success('Avaliação corrigida. Confira o feedback de cada questão.');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível corrigir/entregar a avaliação.');
    } finally { setLoading(false); }
  };

  const confirmarNota = async () => {
    if (!tentativa || !senha) { toast.error('Digite sua senha para confirmar a nota.'); return; }
    setLoading(true);
    try {
      await api.post(`/api/avaliacoes-online/tentativas/${tentativa.id}/confirmar-nota`, { senha });
      setSenha('');
      await carregar();
      toast.success('Nota confirmada e registrada no seu boletim.');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível confirmar a nota.');
    } finally { setLoading(false); }
  };

  const confirmadas = tentativa?.questoesConfirmadas ?? 0;
  const todasConfirmadas = !!tentativa && confirmadas === tentativa.totalQuestoes && tentativa.totalQuestoes > 0;
  const tempoDecorrido = (startedAt?: string | number) => {
    if (startedAt == null || startedAt === '') return '—';
    const startedAtDate = typeof startedAt === 'number' ? new Date(startedAt) : parseDateTimeInRio(startedAt);
    if (!startedAtDate) return '—';
    const seconds = Math.max(0, Math.floor((now - startedAtDate.getTime()) / 1000));
    return `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Avaliações da aula">
      <section className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950 text-slate-100 shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold">Avaliações</h2>
            <p className="text-sm text-slate-400">{docente ? 'Prepare, inicie e acompanhe a turma.' : 'Responda, confirme e consulte seu feedback.'}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10" aria-label="Fechar"><X className="h-5 w-5" /></button>
        </header>

        <div className="grid min-h-0 flex-1 gap-0 overflow-hidden md:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.8fr)]">
          <aside className="min-h-0 overflow-y-auto border-b border-white/10 p-4 md:border-b-0 md:border-r">
            {docente && <button type="button" className="btn-primary mb-4 w-full justify-center" onClick={() => { setSelectedId(null); setEditingId(null); setTitulo(''); setQuestoes([novaQuestao()]); setShowBuilder(true); }}><Plus className="h-4 w-4" /> Criar avaliação</button>}
            <div className="space-y-2">
              {avaliacoes.map((item) => (
                <button type="button" key={item.id} onClick={() => { setSelectedId(item.id); setShowBuilder(false); }}
                  className={`w-full rounded-xl border p-3 text-left transition ${item.id === selectedId ? 'border-cyan-300/60 bg-cyan-300/10' : 'border-white/10 hover:bg-white/5'}`}>
                  <span className="block font-semibold">{item.titulo}</span>
                  <span className="mt-1 block text-xs text-slate-400">{item.totalQuestoes} questões · {item.pontuacaoMaxima} pontos</span>
                  <span className="mt-2 inline-flex rounded-full bg-white/10 px-2 py-1 text-[11px]">{item.status === 'PREPARADA' ? 'Aguardando início' : item.status === 'EM_ANDAMENTO' ? 'Em andamento' : 'Encerrada'}</span>
                  {docente && item.status === 'EM_ANDAMENTO' && <span className="ml-2 text-xs text-cyan-200">{item.totalAlunosQueIniciaram ?? 0} iniciaram</span>}
                </button>
              ))}
              {avaliacoes.length === 0 && <p className="py-4 text-center text-sm text-slate-400">{docente ? 'Ainda não há avaliações preparadas.' : 'Não há avaliação iniciada nesta aula.'}</p>}
            </div>
          </aside>

          <main className="min-h-0 overflow-y-auto p-4 md:p-6">
            {docente && showBuilder && (
              <form className="space-y-5" onSubmit={prepararAvaliacao}>
                <div>
                  <p className="text-sm font-semibold text-cyan-200">Nova avaliação · ficará preparada, sem iniciar automaticamente</p>
                  <label className="mt-3 block text-sm font-medium" htmlFor="assessment-title">Título</label>
                  <input id="assessment-title" className="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={160} required />
                </div>
                {questoes.map((question, index) => (
                  <article key={question.clientId} className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-semibold">Questão {index + 1}</h3>
                      {questoes.length > 1 && <button type="button" onClick={() => setQuestoes((current) => current.filter((item) => item.clientId !== question.clientId))} className="rounded-lg p-2 text-rose-300 hover:bg-rose-400/10" aria-label="Excluir questão"><Trash2 className="h-4 w-4" /></button>}
                    </div>
                    <label className="block text-sm">Enunciado<textarea className="mt-1 min-h-20 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2" value={question.enunciado} onChange={(e) => setQuestao(question.clientId, { enunciado: e.target.value })} maxLength={2000} required /></label>
                    <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
                      <label className="block text-sm">Tipo de questão<select className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2" value={question.tipo} onChange={(e) => setQuestao(question.clientId, { tipo: e.target.value as QuestaoForm['tipo'] })}><option value="MULTIPLA_ESCOLHA">Múltipla escolha</option><option value="ABERTA">Aberta</option></select></label>
                      <label className="block text-sm">Pontos<input type="number" min="0.01" max="1000" step="0.01" className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2" value={question.pontos} onChange={(e) => setQuestao(question.clientId, { pontos: Number(e.target.value) })} required /></label>
                    </div>
                    {question.tipo === 'MULTIPLA_ESCOLHA' ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between"><p className="text-sm font-medium">Opções (2 a 20; personalize a quantidade)</p><button type="button" disabled={question.opcoes.length >= 20} className="btn-secondary text-xs" onClick={() => setQuestao(question.clientId, { opcoes: [...question.opcoes, ''] })}><Plus className="h-3.5 w-3.5" /> Adicionar opção</button></div>
                        {question.opcoes.map((option, optionIndex) => <div key={`${question.clientId}-${optionIndex}`} className="flex gap-2"><input aria-label={`Opção ${optionIndex + 1}`} className="min-w-0 flex-1 rounded-lg border border-white/15 bg-slate-900 px-3 py-2" value={option} onChange={(e) => { const next = [...question.opcoes]; next[optionIndex] = e.target.value; setQuestao(question.clientId, { opcoes: next }); }} required /><button type="button" disabled={question.opcoes.length <= 2} onClick={() => { const next = question.opcoes.filter((_, i) => i !== optionIndex); setQuestao(question.clientId, { opcoes: next, respostaEsperada: next.includes(question.respostaEsperada) ? question.respostaEsperada : '' }); }} className="rounded-lg p-2 text-slate-400 hover:bg-white/10" aria-label="Remover opção"><Trash2 className="h-4 w-4" /></button></div>)}
                        <label className="block text-sm">Gabarito<select className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2" value={question.respostaEsperada} onChange={(e) => setQuestao(question.clientId, { respostaEsperada: e.target.value })} required><option value="">Selecione a opção correta</option>{question.opcoes.filter((option) => option.trim()).map((option, index) => <option key={index} value={option}>{option}</option>)}</select></label>
                      </div>
                    ) : (
                      <div className="space-y-3"><label className="block text-sm">Critérios de correção (obrigatório para a correção automática)<textarea className="mt-1 min-h-20 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2" value={question.criterioCorrecao} onChange={(e) => setQuestao(question.clientId, { criterioCorrecao: e.target.value })} maxLength={3000} required /></label><label className="block text-sm">Resposta de referência (opcional)<textarea className="mt-1 min-h-16 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2" value={question.respostaEsperada} onChange={(e) => setQuestao(question.clientId, { respostaEsperada: e.target.value })} maxLength={3000} /></label></div>
                    )}
                  </article>
                ))}
                <div className="flex flex-wrap gap-2"><button type="button" className="btn-secondary" disabled={questoes.length >= 50} onClick={() => setQuestoes((current) => [...current, novaQuestao()])}><Plus className="h-4 w-4" /> Adicionar questão</button><button type="submit" className="btn-primary" disabled={loading}>{loading && <Loader2 className="h-4 w-4 animate-spin" />} Preparar avaliação</button></div>
              </form>
            )}

            {!showBuilder && !selected && <div className="flex min-h-48 items-center justify-center text-sm text-slate-400">Selecione uma avaliação ou crie uma nova.</div>}

            {docente && selected && !showBuilder && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-wide text-cyan-200">{selected.status === 'PREPARADA' ? 'Preparada — aguardando início' : 'Ambiente de avaliação'}</p><h3 className="mt-1 text-xl font-bold">{selected.titulo}</h3><p className="text-sm text-slate-400">{selected.totalQuestoes} questões · {selected.pontuacaoMaxima} pontos no total</p></div><div className="flex flex-wrap gap-2">{selected.status === 'PREPARADA' && <><button type="button" onClick={() => editarAvaliacao(selected)} className="btn-secondary"><Pencil className="h-4 w-4" /> Editar</button><button type="button" onClick={() => void excluirAvaliacao(selected.id)} className="btn-secondary text-rose-200"><Trash2 className="h-4 w-4" /> Excluir</button><button type="button" onClick={() => void iniciarAvaliacao(selected.id)} disabled={loading} className="btn-primary">{loading && <Loader2 className="h-4 w-4 animate-spin" />} Iniciar avaliação</button></>}{selected.status === 'EM_ANDAMENTO' && <button type="button" onClick={() => void enviarPorEmail(selected.id)} className="btn-secondary"><Mail className="h-4 w-4" /> Enviar por e-mail</button>}</div></div>
                {selected.status === 'PREPARADA' && <p className="rounded-lg border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-100">Os alunos ainda não receberam a avaliação. Ela só será liberada após você clicar em “Iniciar avaliação”.</p>}
                {selected.status === 'EM_ANDAMENTO' && <div className="rounded-xl border border-white/10 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">Alunos que iniciaram</h4><span className="text-xs text-slate-400">Atualização automática a cada 5 segundos</span></div><div className="mt-3 space-y-2">{(dashboard?.alunos || []).map((student: any) => <div key={student.tentativaId} className="grid gap-2 rounded-lg bg-white/5 p-3 sm:grid-cols-[1fr_auto_auto] sm:items-center"><div><p className="font-medium">{student.alunoNome}</p><p className="text-xs text-slate-400">Iniciou às {hora(student.iniciadaEmEpochMs ?? student.iniciadaEm)}</p></div><span className="inline-flex items-center gap-1 text-sm text-cyan-100"><Clock3 className="h-4 w-4" /> {tempoDecorrido(student.iniciadaEmEpochMs ?? student.iniciadaEm)}</span><span className="text-sm">{student.questoesConfirmadas}/{student.totalQuestoes} confirmadas</span></div>)}{(dashboard?.alunos || []).length === 0 && <p className="py-6 text-center text-sm text-slate-400">Aguardando os alunos iniciarem a tentativa.</p>}</div></div>}
                <div className="space-y-2"><h4 className="font-semibold">Questões preparadas</h4>{selected.questoes.map((q, index) => <div key={q.id} className="rounded-lg border border-white/10 p-3"><p className="font-medium">{index + 1}. {q.enunciado}</p><p className="mt-1 text-xs text-slate-400">{q.tipo === 'ABERTA' ? 'Aberta' : 'Múltipla escolha'} · {q.pontos} pontos</p>{q.tipo === 'MULTIPLA_ESCOLHA' && <p className="mt-2 text-xs text-cyan-100">Gabarito: {q.respostaEsperada}</p>}{q.criterioCorrecao && <p className="mt-2 text-xs text-slate-300">Critérios: {q.criterioCorrecao}</p>}</div>)}</div>
              </div>
            )}

            {!docente && selected && (
              <div className="space-y-5">
                <div><p className="text-xs uppercase tracking-wide text-cyan-200">{selected.status === 'EM_ANDAMENTO' ? 'Avaliação iniciada' : 'Resultado'}</p><h3 className="mt-1 text-xl font-bold">{selected.titulo}</h3><p className="text-sm text-slate-400">{selected.totalQuestoes} questões · {selected.pontuacaoMaxima} pontos</p></div>
                {!tentativa && selected.status === 'EM_ANDAMENTO' && <button type="button" onClick={() => void iniciarTentativa(selected.id)} disabled={loading} className="btn-primary">{loading && <Loader2 className="h-4 w-4 animate-spin" />} Iniciar minha avaliação</button>}
                {!tentativa && selected.status !== 'EM_ANDAMENTO' && <p className="text-sm text-slate-400">Aguardando início do professor.</p>}
                {tentativa && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/5 p-3 text-sm"><span>Tempo decorrido: <strong>{tempoDecorrido(tentativa.iniciadaEmEpochMs ?? tentativa.iniciadaEm)}</strong></span><span>{confirmadas}/{tentativa.totalQuestoes} questões confirmadas</span></div>}
                {tentativa && selected.questoes.map((q, index) => {
                  const answerRecord = tentativa.respostas?.[q.id];
                  const locked = !!answerRecord?.confirmada;
                  const feedback = tentativa.feedback?.find((item) => item.questaoId === q.id);
                  return <article key={q.id} className="space-y-3 rounded-xl border border-white/10 p-4"><div className="flex items-start justify-between gap-3"><div><h4 className="font-semibold">Questão {index + 1}</h4><p className="mt-1">{q.enunciado}</p></div><span className="shrink-0 rounded-full bg-white/10 px-2 py-1 text-xs">{q.pontos} pts</span></div>
                    {tentativa.status === 'EM_ANDAMENTO' && q.tipo === 'MULTIPLA_ESCOLHA' && <div className="space-y-2">{q.opcoes.map((option) => <label key={option} className={`flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 p-3 ${locked ? 'opacity-70' : 'hover:bg-white/5'}`}><input type="radio" name={`question-${q.id}`} value={option} disabled={locked} checked={(locked ? answerRecord?.resposta : respostas[q.id]) === option} onChange={() => setRespostas((current) => ({ ...current, [q.id]: option }))} /><span>{option}</span></label>)}</div>}
                    {tentativa.status === 'EM_ANDAMENTO' && q.tipo === 'ABERTA' && <textarea className="min-h-28 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 disabled:opacity-70" disabled={locked} maxLength={10000} value={locked ? answerRecord?.resposta || '' : respostas[q.id] || ''} onChange={(e) => setRespostas((current) => ({ ...current, [q.id]: e.target.value }))} placeholder="Digite sua resposta..." />}
                    {tentativa.status === 'EM_ANDAMENTO' && <div className="flex flex-wrap gap-2"><button type="button" className="btn-secondary text-sm" disabled={locked || dicaLoading === q.id} onClick={() => void pedirDica(q)}>{dicaLoading === q.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lightbulb className="h-4 w-4" />} Dica do professor</button>{!locked && <button type="button" className="btn-primary text-sm" disabled={savingQuestion === q.id} onClick={() => void confirmarResposta(q)}>{savingQuestion === q.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Confirmar resposta</button>}{locked && <span className="inline-flex items-center gap-1 text-sm text-emerald-300"><CheckCircle2 className="h-4 w-4" /> Confirmada e bloqueada</span>}</div>}
                    {dicas[q.id] && <p className="rounded-lg border border-amber-200/20 bg-amber-100/5 p-3 text-sm text-amber-100"><strong>Dica:</strong> {dicas[q.id]}</p>}
                    {feedback && <div className="rounded-lg border border-cyan-200/15 bg-cyan-100/5 p-3"><p className="text-sm font-semibold">Feedback: {feedback.pontos}/{feedback.pontosMaximos} pontos</p><p className="mt-1 text-sm text-slate-200">{feedback.feedback}</p></div>}
                  </article>;
                })}
                {tentativa?.status === 'EM_ANDAMENTO' && todasConfirmadas && <button type="button" onClick={() => void entregar()} disabled={loading} className="btn-primary">{loading && <Loader2 className="h-4 w-4 animate-spin" />} Entregar avaliação</button>}
                {(tentativa?.status === 'CORRIGIDA' || tentativa?.status === 'CONFIRMADA') && <div className="space-y-3 rounded-xl border border-cyan-200/20 bg-cyan-100/5 p-4"><p className="text-lg font-bold">Pontuação: {tentativa.pontuacaoObtida}/{tentativa.pontuacaoMaxima} pontos</p>{tentativa.status === 'CORRIGIDA' ? <><label className="block text-sm">Para confirmar o resultado e salvar sua pontuação, digite sua senha de login.<input type="password" autoComplete="current-password" className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2" value={senha} onChange={(e) => setSenha(e.target.value)} /></label><button type="button" onClick={() => void confirmarNota()} disabled={loading || !senha} className="btn-primary">{loading && <Loader2 className="h-4 w-4 animate-spin" />} Confirmar avaliação e pontuação</button></> : <p className="text-sm text-emerald-200">{tentativa.pontuacaoRegistradaNoDiario ? 'Avaliação confirmada; a pontuação foi lançada no boletim.' : 'Avaliação confirmada e pontuação salva na tentativa. Esta aula não está vinculada a uma turma, então não houve lançamento no boletim.'}</p>}</div>}
              </div>
            )}
          </main>
        </div>
      </section>
    </div>
  );
};

export default AssessmentCenter;
