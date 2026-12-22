import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Bot, Database, ExternalLink, Filter, Layers3, MessageCircle, Newspaper, Search, Sparkles, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

type Artigo = { id: string; titulo: string; resumo: string; categoria: string; nivel?: string; autor: string; leitura: string; tags?: string[]; conteudo?: string; link?: string };
type Colega = { id: number; nome: string; avatar?: string; tipo?: string; instituicao?: string; bio?: string };

const categoryIcon = (category: string) => {
  if (category === 'Java') return <BookOpen className="h-5 w-5 neon" />;
  if (category === 'Spring Boot') return <Layers3 className="h-5 w-5 neon-lime" />;
  if (category === 'PostgreSQL' || category === 'SQL') return <Database className="h-5 w-5 neon-violet" />;
  return <Newspaper className="h-5 w-5 neon" />;
};

const Blog: React.FC = () => {
  const [tab, setTab] = useState<'conteudos' | 'turma'>('conteudos');
  const [artigos, setArtigos] = useState<Artigo[]>([]);
  const [colegas, setColegas] = useState<Colega[]>([]);
  const [analises, setAnalises] = useState<Record<string, string>>({});
  const [analisando, setAnalisando] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('Todos');
  const [leituraAtiva, setLeituraAtiva] = useState<string | null>(null);

  useEffect(() => {
    fetch('/artigos.json').then((response) => response.ok ? response.json() : []).then((data) => setArtigos(Array.isArray(data) ? data : [])).catch(() => setArtigos([]));
  }, []);
  useEffect(() => {
    if (tab !== 'turma' || colegas.length) return;
    api.get('/api/auth/classmates').then(({ data }) => setColegas(Array.isArray(data) ? data : [])).catch(() => toast.error('Não foi possível carregar os alunos da turma.'));
  }, [tab, colegas.length]);

  const categorias = useMemo(() => ['Todos', ...Array.from(new Set(artigos.map((artigo) => artigo.categoria)))], [artigos]);
  const artigosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    return artigos.filter((artigo) => {
      const correspondeCategoria = categoria === 'Todos' || artigo.categoria === categoria;
      const texto = [artigo.titulo, artigo.resumo, artigo.categoria, ...(artigo.tags || [])].join(' ').toLocaleLowerCase('pt-BR');
      return correspondeCategoria && (!termo || texto.includes(termo));
    });
  }, [artigos, busca, categoria]);

  const analisar = async (artigo: Artigo) => {
    setAnalisando(artigo.id);
    try {
      const { data } = await api.post('/api/blog/agent', { conteudo: `${artigo.titulo}\n${artigo.resumo}\nCategoria: ${artigo.categoria}\nTags: ${(artigo.tags || []).join(', ')}` });
      setAnalises((old) => ({ ...old, [artigo.id]: data.analise || 'O agente não retornou uma análise.' }));
    } catch (error: any) { toast.error(error?.response?.data?.message || 'O agente do Blog não está disponível no momento.'); }
    finally { setAnalisando(null); }
  };

  return <div className="space-y-5">
    <section className="card card-glow">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider txt-dim">Biblioteca de aprendizagem</p>
          <h2 className="text-xl font-semibold title-glow flex items-center gap-2 mt-1"><Newspaper className="h-5 w-5 neon" /> Blog de Java e Backend</h2>
          <p className="text-sm txt-dim mt-1 max-w-3xl">Conteúdos para construir sua base: comece em Java, avance para Spring Boot e pratique SQL, PostgreSQL, APIs e arquitetura backend.</p>
        </div>
        <div className="flex gap-2 shrink-0"><button className={`btn-secondary text-sm ${tab === 'conteudos' ? 'icon-btn-on' : ''}`} onClick={() => setTab('conteudos')}><MessageCircle className="h-4 w-4" /> Artigos</button><button className={`btn-secondary text-sm ${tab === 'turma' ? 'icon-btn-on' : ''}`} onClick={() => setTab('turma')}><UserRound className="h-4 w-4" /> Minha turma</button></div>
      </div>
      {tab === 'conteudos' && <div className="mt-5 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
        <label className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 txt-faint" /><input className="input-field w-full pl-10" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar por Java, Controller, SQL, API..." /></label>
        <label className="relative flex items-center gap-2"><Filter className="h-4 w-4 txt-faint" /><select className="input-field min-w-[220px]" value={categoria} onChange={(e) => setCategoria(e.target.value)}>{categorias.map((item) => <option key={item}>{item}</option>)}</select></label>
      </div>}
    </section>

    {tab === 'conteudos' && <>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-semibold title-glow">Trilha de fundamentos</h3><p className="text-sm txt-dim">{artigosFiltrados.length} artigo(s) encontrado(s) · do código ao banco de dados</p></div><div className="flex flex-wrap gap-1.5">{categorias.map((item) => <button key={item} onClick={() => setCategoria(item)} className={`chip-tag ${categoria === item ? 'ring-1 ring-cyan-300/60 neon' : ''}`}>{item}</button>)}</div></div>
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {artigosFiltrados.map((artigo) => <article key={artigo.id} className="card card-glow flex flex-col justify-between gap-4"><div><div className="flex items-start justify-between gap-3"><div className="rounded-xl glass p-3">{categoryIcon(artigo.categoria)}</div><div className="flex flex-wrap justify-end gap-1.5"><span className="badge-neon">{artigo.categoria}</span>{artigo.nivel && <span className="chip-tag">{artigo.nivel}</span>}</div></div><h3 className="font-semibold mt-4">{artigo.titulo}</h3><p className="text-sm txt-dim mt-2">{artigo.resumo}</p>{artigo.conteudo && <div className="mt-3"><button className="btn-secondary w-full justify-center text-xs" onClick={() => setLeituraAtiva(leituraAtiva === artigo.id ? null : artigo.id)}><BookOpen className="h-4 w-4" />{leituraAtiva === artigo.id ? 'Fechar artigo' : 'Ler artigo completo'}</button>{leituraAtiva === artigo.id && <div className="mt-3 rounded-xl border border-cyan-300/20 bg-cyan-300/[0.04] p-4 text-sm leading-6 txt-dim whitespace-pre-wrap">{artigo.conteudo}</div>}</div>}<div className="flex flex-wrap gap-1.5 mt-3">{artigo.tags?.map((tag) => <span key={tag} className="chip-tag">#{tag}</span>)}</div>{analises[artigo.id] && <div className="mt-4 rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm whitespace-pre-wrap"><p className="font-semibold neon-violet flex items-center gap-2"><Bot className="h-4 w-4" /> Proposta do agente</p><p className="mt-2 txt-dim">{analises[artigo.id]}</p></div>}</div><div className="space-y-3"><div className="flex items-center justify-between text-xs txt-faint"><span>{artigo.autor}</span><span>{artigo.leitura}</span></div><div className="flex gap-2"><button onClick={() => analisar(artigo)} disabled={analisando === artigo.id} className="btn-secondary flex-1 justify-center text-xs"><Sparkles className="h-4 w-4" />{analisando === artigo.id ? 'Analisando…' : 'Propor discussão'}</button>{artigo.link && <a href={artigo.link} target="_blank" rel="noreferrer" className="btn-secondary px-3" title="Ler documentação"><ExternalLink className="h-4 w-4" /></a>}</div></div></article>)}
        {artigosFiltrados.length === 0 && <div className="card txt-dim md:col-span-2 xl:col-span-3">Nenhum artigo encontrado. Tente outro termo ou selecione “Todos”.</div>}
      </section>
    </>}

    {tab === 'turma' && <section><div className="mb-4 flex items-center justify-between"><div><h3 className="text-lg font-semibold title-glow">Minha turma</h3><p className="text-sm txt-dim">Conheça os colegas e os temas que eles escolheram compartilhar.</p></div><span className="badge-neon">{colegas.length} aluno(s)</span></div><div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">{colegas.map((colega) => <article key={colega.id} className="card card-glow"><div className="flex items-center gap-4">{colega.avatar ? <img src={colega.avatar} alt={`Foto de ${colega.nome}`} className="h-16 w-16 rounded-2xl border border-cyan-300/30 object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-300/10 text-xl font-bold neon">{colega.nome?.slice(0, 1).toUpperCase() || '?'}</div>}<div className="min-w-0"><h4 className="font-semibold truncate">{colega.nome}</h4><p className="text-xs txt-faint">{colega.tipo || 'ALUNO'}{colega.instituicao ? ` · ${colega.instituicao}` : ''}</p></div></div><div className="mt-4 rounded-xl border border-white/10 bg-black/10 p-3"><p className="text-[11px] uppercase tracking-wider txt-faint">Sobre mim</p><p className="mt-1 text-sm txt-dim">{colega.bio || 'Este aluno ainda não preencheu o campo Sobre mim.'}</p></div></article>)}{colegas.length === 0 && <p className="card txt-dim">Nenhum colega disponível para sua turma.</p>}</div></section>}
  </div>;
};

export default Blog;
