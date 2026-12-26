import React, { ChangeEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Download,
  File,
  FolderOpen,
  Loader2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import api from '../services/api';
import { formatDateTimeRio } from '../utils/timezone';

const TAMANHO_MAXIMO_BYTES = 50 * 1024 * 1024;

interface MeuArquivo {
  id: number;
  nomeOriginal: string;
  tamanhoBytes: number;
  criadoEm: string;
}

function mensagemErro(error: unknown, padrao: string): string {
  const axiosError = error as {
    response?: { data?: { message?: string; error?: string } };
    message?: string;
  };
  return axiosError.response?.data?.message
    || axiosError.response?.data?.error
    || axiosError.message
    || padrao;
}

function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}

const MyFiles: React.FC = () => {
  const [arquivos, setArquivos] = useState<MeuArquivo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [ocupadoId, setOcupadoId] = useState<number | null>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const carregar = async () => {
    try {
      const resposta = await api.get<MeuArquivo[]>('/api/meus-arquivos');
      setArquivos(resposta.data || []);
      setErro('');
    } catch (error) {
      setErro(mensagemErro(error, 'Não foi possível carregar seus arquivos.'));
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    void carregar();
  }, []);

  const arquivosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    if (!termo) return arquivos;
    return arquivos.filter((arquivo) => arquivo.nomeOriginal.toLocaleLowerCase('pt-BR').includes(termo));
  }, [arquivos, busca]);

  const enviarArquivos = async (event: ChangeEvent<HTMLInputElement>) => {
    const selecionados = Array.from(event.target.files || []);
    event.target.value = '';
    if (selecionados.length === 0) return;

    const validos: File[] = [];
    const rejeitados: string[] = [];
    selecionados.forEach((arquivo) => {
      if (arquivo.size > TAMANHO_MAXIMO_BYTES) {
        rejeitados.push(`${arquivo.name}: excede o limite de 50 MB.`);
      } else if (arquivo.size === 0) {
        rejeitados.push(`${arquivo.name}: o arquivo está vazio.`);
      } else {
        validos.push(arquivo);
      }
    });

    setAviso('');
    setErro(rejeitados.join(' '));
    if (validos.length === 0) return;

    setEnviando(true);
    const falhas: string[] = [];
    let enviados = 0;
    for (const arquivo of validos) {
      const dados = new FormData();
      dados.append('file', arquivo);
      try {
        await api.post('/api/meus-arquivos', dados);
        enviados += 1;
      } catch (error) {
        falhas.push(`${arquivo.name}: ${mensagemErro(error, 'falha no envio')}`);
      }
    }
    await carregar();
    setEnviando(false);
    if (falhas.length > 0) {
      setErro([rejeitados.join(' '), ...falhas].filter(Boolean).join(' '));
    } else {
      setErro(rejeitados.join(' '));
      if (enviados > 0) setAviso(`${enviados} arquivo(s) enviado(s) com sucesso.`);
    }
  };

  const baixar = async (arquivo: MeuArquivo) => {
    setOcupadoId(arquivo.id);
    setErro('');
    try {
      const resposta = await api.get(`/api/meus-arquivos/${arquivo.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(resposta.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = arquivo.nomeOriginal;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setErro(mensagemErro(error, `Não foi possível baixar ${arquivo.nomeOriginal}.`));
    } finally {
      setOcupadoId(null);
    }
  };

  const excluir = async (arquivo: MeuArquivo) => {
    const confirmar = window.confirm(`Excluir “${arquivo.nomeOriginal}”? Esta ação não pode ser desfeita.`);
    if (!confirmar) return;

    setOcupadoId(arquivo.id);
    setErro('');
    setAviso('');
    try {
      await api.delete(`/api/meus-arquivos/${arquivo.id}`);
      setArquivos((atuais) => atuais.filter((item) => item.id !== arquivo.id));
      setAviso('Arquivo excluído.');
    } catch (error) {
      setErro(mensagemErro(error, `Não foi possível excluir ${arquivo.nomeOriginal}.`));
    } finally {
      setOcupadoId(null);
    }
  };

  return (
    <section className="space-y-4" aria-labelledby="my-files-title">
      <header className="card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="my-files-title" className="flex items-center gap-2 text-xl font-semibold">
              <FolderOpen className="h-5 w-5 neon" /> Meus arquivos
            </h2>
            <p className="mt-1 text-sm txt-dim">
              Seus arquivos ficam privados. Até 50 MB por arquivo; qualquer tipo, inclusive ZIP.
            </p>
          </div>
          <label className={`btn-primary cursor-pointer ${enviando ? 'pointer-events-none opacity-60' : ''}`}>
            {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {enviando ? 'Enviando…' : 'Enviar arquivos'}
            <input
              className="sr-only"
              type="file"
              multiple
              accept="*/*"
              disabled={enviando}
              onChange={enviarArquivos}
              aria-label="Selecionar arquivos para envio"
            />
          </label>
        </div>
      </header>

      {erro && (
        <div role="alert" className="card flex items-start gap-2 border-red-400/40 text-sm text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{erro}</span>
        </div>
      )}
      {aviso && <p role="status" className="card text-sm text-emerald-300">{aviso}</p>}

      <div className="card space-y-4">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 txt-faint" />
          <input
            className="input-field pl-10"
            type="search"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar pelo nome do arquivo…"
            aria-label="Buscar arquivos pelo nome"
          />
        </label>

        {carregando ? (
          <p className="flex items-center gap-2 py-4 text-sm txt-dim" role="status">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando seus arquivos…
          </p>
        ) : arquivosFiltrados.length === 0 ? (
          <div className="py-8 text-center">
            <FolderOpen className="mx-auto h-9 w-9 txt-faint" />
            <p className="mt-3 font-medium">{busca ? 'Nenhum arquivo encontrado' : 'Nenhum arquivo enviado ainda'}</p>
            <p className="mt-1 text-sm txt-dim">
              {busca ? 'Tente outro termo de busca.' : 'Selecione um ou mais arquivos para começar.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-white/10">
            {arquivosFiltrados.map((arquivo) => (
              <li key={arquivo.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <File className="mt-1 h-5 w-5 shrink-0 neon" />
                  <div className="min-w-0">
                    <p className="break-all font-medium">{arquivo.nomeOriginal}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs txt-dim">
                      <span>{formatarTamanho(arquivo.tamanhoBytes)}</span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDateTimeRio(arquivo.criadoEm)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void baixar(arquivo)}
                    disabled={ocupadoId !== null || enviando}
                    aria-label={`Baixar ${arquivo.nomeOriginal}`}
                  >
                    {ocupadoId === arquivo.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    <span className="hidden sm:inline">Baixar</span>
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => void excluir(arquivo)}
                    disabled={ocupadoId !== null || enviando}
                    aria-label={`Excluir ${arquivo.nomeOriginal}`}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Excluir</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default MyFiles;
