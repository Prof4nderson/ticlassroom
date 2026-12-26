import React, { useState } from 'react';
import { Check, KeyRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

const ResetPasswordForm: React.FC = () => {
  const [params] = useSearchParams();
  const [identificador, setIdentificador] = useState(params.get('identificador') || '');
  const [pin, setPin] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(pin)) return toast.error('Digite o PIN de 6 dígitos recebido por e-mail.');
    if (novaSenha !== confirmacao) return toast.error('As senhas não conferem.');
    if (novaSenha.length < 8) return toast.error('A nova senha deve ter pelo menos 8 caracteres.');
    setLoading(true);
    try {
      await api.post('/api/auth/reset-password', { identificador, pin, novaSenha });
      setDone(true); toast.success('Senha redefinida com sucesso!');
    } catch (error: any) { toast.error(error?.response?.data?.message || 'PIN inválido ou expirado.'); }
    finally { setLoading(false); }
  };

  return <div className="login-shell"><main className="login-content"><div className="w-full max-w-md">
    <div className="text-center mb-8"><div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl glass mb-4"><KeyRound className="w-8 h-8 neon" /></div><h1 className="text-3xl font-bold title-glow">Nova senha</h1><p className="txt-dim mt-2 text-sm">Use o PIN recebido por e-mail.</p></div>
    {done ? <div className="card text-center space-y-4"><Check className="w-8 h-8 neon mx-auto" /><p className="text-sm txt-dim">Sua senha foi alterada. Agora você já pode entrar.</p><Link to="/login" className="btn-primary w-full py-3">Ir para o login</Link></div> : <form onSubmit={handleSubmit} className="card space-y-5"><div><label htmlFor="reset-identificador" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Login ou e-mail</label><input id="reset-identificador" className="input-field" value={identificador} onChange={(e) => setIdentificador(e.target.value)} required /></div><div><label htmlFor="reset-pin" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">PIN</label><input id="reset-pin" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" className="input-field tracking-[0.5em]" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} required /></div><div><label htmlFor="nova-senha" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Nova senha</label><input id="nova-senha" type="password" className="input-field" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} autoComplete="new-password" minLength={8} required /></div><div><label htmlFor="confirmar-senha" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Confirmar nova senha</label><input id="confirmar-senha" type="password" className="input-field" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} autoComplete="new-password" minLength={8} required /></div><button type="submit" disabled={loading} className="btn-primary w-full py-3"><Check className="w-4 h-4" />{loading ? 'Salvando...' : 'Redefinir senha'}</button></form>}
  </div></main></div>;
};
export default ResetPasswordForm;
