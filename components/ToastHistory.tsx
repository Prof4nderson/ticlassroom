import React, { useCallback, useEffect, useState } from 'react';
import { BellRing, ChevronDown, ChevronUp, Loader2, RefreshCw, Search } from 'lucide-react';
import api from '../services/api';
import { formatDateTimeRio } from '../utils/timezone';

type ToastRow = {
  id: number;
  titulo: string;
  mensagem: string;
  tipo: string;
  remetenteNome?: string;
  destinatarioNome?: string;
  criadoEm?: string;
  lida: boolean;
};

const ToastHistory: React.FC = () => {
  const [rows, setRows] = useState<ToastRow[]>([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('criadoEm');
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/toasts/professor', { params: { search, sort, direction } });
      setRows(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, [search, sort, direction]);

  useEffect(() => { carregar(); }, [carregar]);

  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="rounded-xl glass p-2.5"><BellRing className="h-4 w-4 neon-violet" /></div>
        <div>
          <h3 className="font-semibold">Histórico de toasts</h3>
          <p className="text-xs txt-faint">Mensagens entre professores e alunos, preservadas para consulta.</p>
        </div>
        <button onClick={carregar} className="btn-ghost ml-auto" title="Atualizar histórico"><RefreshCw className="h-4 w-4" /> Atualizar</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-2">
        <label className="relative block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 txt-faint" />
          <input className="input-field w-full pl-9" placeholder="Pesquisar por aluno, autor, tipo ou mensagem…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <select className="input-field" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="criadoEm">Data</option>
          <option value="destinatarioNome">Destinatário</option>
          <option value="remetenteNome">Remetente</option>
          <option value="tipo">Tipo</option>
          <option value="mensagem">Mensagem</option>
          <option value="lida">Leitura</option>
        </select>
        <button className="btn-secondary" onClick={() => setDirection((value) => value === 'asc' ? 'desc' : 'asc')}>
          {direction === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />} {direction === 'asc' ? 'Crescente' : 'Decrescente'}
        </button>
      </div>
      <div className="overflow-x-auto">
        {loading ? <div className="flex items-center gap-2 txt-dim text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Carregando histórico…</div> : rows.length === 0 ? <p className="text-sm txt-dim">Nenhum toast encontrado.</p> : (
          <table className="w-full text-sm min-w-[760px]">
            <thead><tr className="text-left txt-faint"><th className="py-2 pr-3">Data</th><th className="py-2 pr-3">Destinatário</th><th className="py-2 pr-3">Remetente</th><th className="py-2 pr-3">Tipo</th><th className="py-2 pr-3">Mensagem</th><th className="py-2">Status</th></tr></thead>
            <tbody>{rows.map((row) => <tr key={row.id} className="border-t divider"><td className="py-2 pr-3 txt-faint whitespace-nowrap">{formatDateTimeRio(row.criadoEm, undefined, '—')}</td><td className="py-2 pr-3">{row.destinatarioNome || '—'}</td><td className="py-2 pr-3">{row.remetenteNome || 'Sistema'}</td><td className="py-2 pr-3"><span className="chip-tag">{row.tipo}</span></td><td className="py-2 pr-3 max-w-[28rem] truncate" title={row.mensagem}>{row.titulo}: {row.mensagem}</td><td className="py-2">{row.lida ? <span className="badge-ok">Lido</span> : <span className="badge-off">Pendente</span>}</td></tr>)}</tbody>
          </table>
        )}
      </div>
    </section>
  );
};

export default ToastHistory;
