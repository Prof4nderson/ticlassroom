import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

const ForgotPasswordForm: React.FC = () => {
  const [identificador, setIdentificador] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      await api.post('/api/auth/forgot-password', { identificador });
      setSent(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Não foi possível solicitar a recuperação.');
    } finally { setLoading(false); }
  };

  return <div className="login-shell"><main className="login-content"><div className="w-full max-w-md">
    <div className="text-center mb-8"><div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl glass mb-4"><KeyRound className="w-8 h-8 neon" /></div><h1 className="text-3xl font-bold title-glow">Recuperar senha</h1><p className="txt-dim mt-2 text-sm">Enviaremos um PIN para o e-mail cadastrado.</p></div>
    {sent ? <div className="card space-y-4 text-center"><Mail className="w-8 h-8 neon mx-auto" /><p className="text-sm txt-dim">Se os dados estiverem cadastrados, o PIN foi enviado para o e-mail associado.</p><Link to={`/reset-password?identificador=${encodeURIComponent(identificador)}`} className="btn-primary w-full py-3">Informar PIN</Link></div> : <form onSubmit={handleSubmit} className="card space-y-5"><div><label htmlFor="recuperar-identificador" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Login ou e-mail</label><input id="recuperar-identificador" type="text" className="input-field" value={identificador} onChange={(event) => setIdentificador(event.target.value)} autoComplete="username" required /></div><button type="submit" disabled={loading} className="btn-primary w-full py-3"><KeyRound className="w-4 h-4" />{loading ? 'Enviando...' : 'Enviar PIN'}</button></form>}
    <div className="mt-6 text-center"><Link to="/login" className="text-sm neon hover:opacity-80 transition-opacity inline-flex items-center gap-2"><ArrowLeft className="w-4 h-4" /> Voltar para o login</Link></div>
  </div></main></div>;
};
export default ForgotPasswordForm;
