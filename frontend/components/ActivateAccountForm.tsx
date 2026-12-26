import React, { useState } from 'react';
import { Check, KeyRound, Mail } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

const ActivateAccountForm: React.FC = () => {
  const [params] = useSearchParams();
  const [identificador, setIdentificador] = useState(params.get('identificador') || '');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const ativar = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(pin)) return toast.error('Digite o PIN de 6 dígitos recebido por e-mail.');
    setLoading(true);
    try {
      await api.post('/api/auth/activate', { identificador, pin });
      setDone(true);
      toast.success('Conta ativada com sucesso!');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'PIN inválido ou expirado.');
    } finally {
      setLoading(false);
    }
  };

  const reenviar = async () => {
    if (!identificador.trim()) return toast.error('Informe seu login ou e-mail.');
    try {
      await api.post('/api/auth/resend-activation', { identificador });
      toast.success('Se a conta ainda não estiver ativa, um novo PIN foi enviado.');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível reenviar o PIN.');
    }
  };

  return (
    <div className="login-shell"><main className="login-content"><div className="w-full max-w-md">
      <div className="text-center mb-8"><div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl glass mb-4"><Mail className="w-8 h-8 neon" /></div><h1 className="text-3xl font-bold title-glow">Ativar conta</h1><p className="txt-dim mt-2 text-sm">Confirme o PIN enviado para seu e-mail.</p></div>
      {done ? <div className="card text-center space-y-4"><Check className="w-8 h-8 neon mx-auto" /><p className="text-sm txt-dim">Sua conta está ativa. Agora você já pode entrar.</p><Link to="/login" className="btn-primary w-full py-3">Ir para o login</Link></div> : <form onSubmit={ativar} className="card space-y-5">
        <div><label htmlFor="ativar-identificador" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Login ou e-mail</label><input id="ativar-identificador" className="input-field" value={identificador} onChange={(e) => setIdentificador(e.target.value)} required /></div>
        <div><label htmlFor="ativar-pin" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">PIN de ativação</label><input id="ativar-pin" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" className="input-field tracking-[0.5em]" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} required /></div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3"><KeyRound className="w-4 h-4" />{loading ? 'Ativando...' : 'Ativar conta'}</button>
        <button type="button" onClick={reenviar} className="btn-ghost w-full justify-center">Reenviar PIN</button>
      </form>}
      <div className="mt-6 text-center"><Link to="/login" className="text-sm neon hover:opacity-80 transition-opacity">Voltar para o login</Link></div>
    </div></main></div>
  );
};

export default ActivateAccountForm;
