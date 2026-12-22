import React, { useState } from 'react';
import { ArrowLeft, Check, KeyRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

type ChangePasswordFormProps = { embedded?: boolean };

const ChangePasswordForm: React.FC<ChangePasswordFormProps> = ({ embedded = false }) => {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (novaSenha !== confirmacao) return toast.error('As senhas não conferem.');
    if (novaSenha.length < 8) return toast.error('A nova senha deve ter pelo menos 8 caracteres.');
    setLoading(true);
    try {
      await api.post('/api/auth/change-password', { senhaAtual, novaSenha });
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmacao('');
      toast.success('Senha alterada com sucesso!');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível alterar a senha.');
    } finally {
      setLoading(false);
    }
  };

  const content = (
    <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl glass mb-4">
            <KeyRound className="w-8 h-8 neon" />
          </div>
          <h1 className="text-3xl font-bold title-glow">Trocar senha</h1>
          <p className="txt-dim mt-2 text-sm">Atualize sua senha com segurança.</p>
        </div>
        <form onSubmit={handleSubmit} className="card space-y-5">
          <div>
            <label htmlFor="senha-atual" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Senha atual</label>
            <input id="senha-atual" type="password" className="input-field" value={senhaAtual} onChange={(event) => setSenhaAtual(event.target.value)} autoComplete="current-password" required />
          </div>
          <div>
            <label htmlFor="troca-nova-senha" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Nova senha</label>
            <input id="troca-nova-senha" type="password" className="input-field" value={novaSenha} onChange={(event) => setNovaSenha(event.target.value)} autoComplete="new-password" minLength={8} required />
          </div>
          <div>
            <label htmlFor="troca-confirmacao" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Confirmar nova senha</label>
            <input id="troca-confirmacao" type="password" className="input-field" value={confirmacao} onChange={(event) => setConfirmacao(event.target.value)} autoComplete="new-password" minLength={8} required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            <Check className="w-4 h-4" />
            {loading ? 'Salvando...' : 'Alterar senha'}
          </button>
        </form>
        {!embedded && <div className="mt-6 text-center">
          <Link to="/dashboard" className="text-sm neon hover:opacity-80 transition-opacity inline-flex items-center gap-2"><ArrowLeft className="w-4 h-4" /> Voltar ao dashboard</Link>
        </div>}
    </div>
  );

  return embedded ? (
    <section className="card p-4 sm:p-6">
      <div className="mb-5">
        <h2 className="text-xl font-bold title-glow">Trocar senha</h2>
        <p className="txt-dim mt-1 text-sm">Atualize sua senha sem sair de Meus Dados.</p>
      </div>
      {content}
    </section>
  ) : (
    <div className="min-h-screen flex items-center justify-center p-4">{content}</div>
  );
};

export default ChangePasswordForm;
