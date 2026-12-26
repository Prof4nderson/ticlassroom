import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { formatDateTimeRio } from '../utils/timezone';

interface RagDocument {
  id: string;
  fileName: string;
  aulaId: number | null;
  chunkCount: number;
  updatedAt?: string | null;
  legacy?: boolean;
}

interface RagDocumentManagerProps {
  aulaId: number;
  onClose: () => void;
}

const ACCEPTED_FILES =
  '.pdf,.doc,.docx,.docm,.dot,.dotx,.odt,.ott,.rtf,.xls,.xlsx,.xlsm,.xlt,.ods,.ots,.csv,.ppt,.pptx,.pptm,.pps,.ppsx,.odp,.otp,.txt,.md,.markdown,.html,.htm,.xml,.fodt,.fods,.fodp';

const getErrorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message || error?.response?.data?.error || fallback;

const RagDocumentManager: React.FC<RagDocumentManagerProps> = ({ aulaId, onClose }) => {
  const [documents, setDocuments] = useState<RagDocument[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updateTarget, setUpdateTarget] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const updateInputRef = useRef<HTMLInputElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await api.get<RagDocument[]>('/api/rag/documents', { params: { aulaId } });
      setDocuments(Array.isArray(response.data) ? response.data : []);
    } catch (error: any) {
      const message = getErrorMessage(error, 'Não foi possível carregar os documentos.');
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [aulaId]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  const uploadDocument = async (file?: File) => {
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('aulaId', String(aulaId));
    setUploading(true);
    try {
      await api.post('/api/rag/documents', formData);
      toast.success('Documento enviado e indexado.');
      await loadDocuments();
    } catch (error: any) {
      toast.error(getErrorMessage(error, 'Não foi possível enviar o documento.'));
    } finally {
      setUploading(false);
      if (uploadInputRef.current) uploadInputRef.current.value = '';
    }
  };

  const updateDocument = async (file?: File) => {
    const targetId = updateTarget;
    if (!file || !targetId) return;
    const formData = new FormData();
    formData.append('file', file);
    setUpdatingId(targetId);
    try {
      await api.put(`/api/rag/documents/${encodeURIComponent(targetId)}`, formData);
      toast.success('Documento atualizado e reindexado.');
      await loadDocuments();
    } catch (error: any) {
      toast.error(getErrorMessage(error, 'Não foi possível atualizar o documento.'));
    } finally {
      setUpdatingId(null);
      setUpdateTarget(null);
      if (updateInputRef.current) updateInputRef.current.value = '';
    }
  };

  const deleteDocument = async (document: RagDocument) => {
    if (!window.confirm(`Excluir o documento “${document.fileName}”? Esta ação não pode ser desfeita.`)) return;
    setDeletingId(document.id);
    try {
      await api.delete(`/api/rag/documents/${encodeURIComponent(document.id)}`);
      setDocuments((current) => current.filter((item) => item.id !== document.id));
      toast.success('Documento excluído.');
    } catch (error: any) {
      toast.error(getErrorMessage(error, 'Não foi possível excluir o documento.'));
    } finally {
      setDeletingId(null);
    }
  };

  const filteredDocuments = documents.filter((document) =>
    document.fileName.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="rag-document-manager-title"
        aria-describedby="rag-document-manager-description"
        className="flex max-h-[min(90vh,760px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl shadow-black/50"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-5 sm:px-7">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 rounded-xl border border-violet-400/20 bg-violet-500/10 p-2 text-violet-300">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="rag-document-manager-title" className="text-lg font-semibold tracking-tight sm:text-xl">
                Documentos do RAG
              </h2>
              <p id="rag-document-manager-description" className="mt-1 text-sm text-slate-400">
                Gerencie os arquivos usados como base de conhecimento desta aula.
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar gerenciador de documentos"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-violet-400"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-4 sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200">
              Escopo: Aula {aulaId}
            </span>
            <span className="text-xs text-slate-500">
              {documents.length} {documents.length === 1 ? 'documento' : 'documentos'}
            </span>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <input
              ref={uploadInputRef}
              type="file"
              accept={ACCEPTED_FILES}
              className="hidden"
              aria-label="Escolher documento para enviar"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                void uploadDocument(file);
              }}
            />
            <input
              ref={updateInputRef}
              type="file"
              accept={ACCEPTED_FILES}
              className="hidden"
              aria-label="Escolher arquivo substituto"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                void updateDocument(file);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => uploadInputRef.current?.click()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:from-violet-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
              {uploading ? 'Enviando…' : 'Escolher / enviar'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadDocuments()}
              aria-label="Atualizar lista de documentos"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="sm:hidden">Lista</span>
            </button>
          </div>
        </div>

        <div className="border-b border-slate-800/80 px-5 py-4 sm:px-7">
          <label htmlFor="rag-document-search" className="sr-only">Pesquisar documentos por nome</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              id="rag-document-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Pesquisar por nome…"
              className="w-full rounded-lg border border-slate-700 bg-slate-950/60 py-2.5 pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-7 sm:py-5" aria-live="polite">
          {loading ? (
            <div className="flex min-h-44 flex-col items-center justify-center gap-3 text-sm text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-violet-400" aria-hidden="true" />
              Carregando documentos…
            </div>
          ) : loadError ? (
            <div className="flex min-h-44 flex-col items-center justify-center gap-3 text-center">
              <AlertCircle className="h-7 w-7 text-rose-400" aria-hidden="true" />
              <p className="max-w-md text-sm text-slate-300">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadDocuments()}
                className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-400"
              >
                Tentar novamente
              </button>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="flex min-h-44 flex-col items-center justify-center gap-2 text-center">
              <FileText className="h-8 w-8 text-slate-600" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-300">
                {search ? 'Nenhum documento corresponde à pesquisa.' : 'Ainda não há documentos nesta aula.'}
              </p>
              <p className="text-xs text-slate-500">
                {search ? 'Tente outro termo.' : 'Escolha um arquivo para adicioná-lo à base de conhecimento.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredDocuments.map((document) => {
                const busy = updatingId === document.id || deletingId === document.id;
                return (
                  <li
                    key={document.id}
                    className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950/45 p-4 transition hover:border-slate-700 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 rounded-lg bg-slate-800 p-2 text-blue-300">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="break-all text-sm font-medium text-slate-100">{document.fileName}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span>
                            {document.aulaId == null ? 'Escopo global' : `Aula ${document.aulaId}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{document.chunkCount} {document.chunkCount === 1 ? 'trecho' : 'trechos'}</span>
                          <span aria-hidden="true">·</span>
                          <span>Atualizado em {formatDateTimeRio(document.updatedAt, undefined, 'Data não disponível')}</span>
                        </div>
                        {document.legacy && (
                          <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Legado
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2 sm:justify-end">
                      <button
                        type="button"
                        disabled={busy || uploading}
                        onClick={() => {
                          setUpdateTarget(document.id);
                          if (updateInputRef.current) updateInputRef.current.value = '';
                          updateInputRef.current?.click();
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-blue-400/25 bg-blue-500/10 px-3 py-2 text-sm font-medium text-blue-200 transition hover:border-blue-300/40 hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                      >
                        {updatingId === document.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
                        Atualizar
                      </button>
                      <button
                        type="button"
                        disabled={busy || uploading}
                        onClick={() => void deleteDocument(document)}
                        aria-label={`Excluir ${document.fileName}`}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-200 transition hover:border-rose-300/40 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === document.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
                        <span className="sm:sr-only">Excluir</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <footer className="border-t border-slate-800 px-5 py-3 text-xs text-slate-500 sm:px-7">
          Formatos aceitos: Office, PDF, OpenDocument e arquivos de texto comuns.
        </footer>
      </section>
    </div>
  );
};

export default RagDocumentManager;
