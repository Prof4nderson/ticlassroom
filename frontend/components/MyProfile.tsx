import React, { useEffect, useState } from 'react';
import { Camera, MapPin, Save, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Usuario } from '../types';

type Profile = Usuario & { cpf?: string; cep?: string; logradouro?: string; numero?: string; complemento?: string; bairro?: string; cidade?: string; uf?: string };
const onlyDigits = (value: string) => value.replace(/\D/g, '');
const maskCpf = (value: string) => { const v = onlyDigits(value).slice(0, 11); return v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'); };
const maskCep = (value: string) => { const v = onlyDigits(value).slice(0, 8); return v.replace(/(\d{5})(\d)/, '$1-$2'); };

const MyProfile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  useEffect(() => { api.get('/api/auth/me/profile').then(({ data }) => setForm(data)).catch(() => toast.error('Não foi possível carregar seus dados.')); }, []);
  const set = (key: keyof Profile, value: string) => setForm((old) => old ? { ...old, [key]: value } : old);
  const buscarCep = async () => {
    const cep = onlyDigits(form?.cep || ''); if (cep.length !== 8) return;
    setLoadingCep(true);
    try { const { data } = await fetch(`https://viacep.com.br/ws/${cep}/json/`).then((r) => r.json()); if (data?.erro) throw new Error(); setForm((old) => old ? { ...old, logradouro: data.logradouro || old.logradouro, bairro: data.bairro || old.bairro, cidade: data.localidade || old.cidade, uf: data.uf || old.uf } : old); }
    catch { toast.error('CEP não encontrado.'); } finally { setLoadingCep(false); }
  };
  const choosePhoto = (file?: File) => { if (!file) return; const reader = new FileReader(); reader.onload = () => { const img = new Image(); img.onload = () => { const scale = Math.min(1, 480 / Math.max(img.width, img.height)); const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale); canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height); set('avatar', canvas.toDataURL('image/jpeg', .78)); }; img.src = String(reader.result); }; reader.readAsDataURL(file); };
  const save = async (event: React.FormEvent) => { event.preventDefault(); if (!form) return; setSaving(true); try { const { data } = await api.put('/api/auth/me/profile', form); updateUser({ ...user!, ...data }); setForm(data); toast.success('Seus dados foram atualizados.'); } catch (error: any) { toast.error(error?.response?.data?.message || 'Não foi possível salvar seus dados.'); } finally { setSaving(false); } };
  if (!form) return <div className="card txt-dim">Carregando seu perfil…</div>;
  const field = (label: string, key: keyof Profile, placeholder = '') => <label className="space-y-1 text-sm"><span className="txt-dim">{label}</span><input className="input-field" value={String(form[key] || '')} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} /></label>;
  return <form onSubmit={save} className="space-y-5 max-w-4xl">
    <section className="card flex flex-col sm:flex-row items-center gap-5"><div className="relative">{form.avatar ? <img src={form.avatar} className="profile-photo-preview" alt="Sua foto" /> : <div className="profile-photo-preview grid place-items-center"><UserRound className="h-10 w-10 neon" /></div>}<label className="absolute -right-2 -bottom-2 btn-primary !rounded-full !p-2 cursor-pointer" title="Escolher foto"><Camera className="h-4 w-4" /><input type="file" accept="image/*" className="hidden" onChange={(e) => choosePhoto(e.target.files?.[0])} /></label></div><div><h2 className="text-lg font-semibold title-glow">Personalize seu perfil</h2><p className="text-sm txt-dim mt-1">A foto e o nome podem aparecer no card de perfil do chat. CPF e endereço ficam privados.</p></div></section>
    <section className="card space-y-4"><h2 className="font-semibold flex items-center gap-2"><UserRound className="h-4 w-4 neon" />Dados pessoais</h2><div className="grid md:grid-cols-2 gap-4">{field('Nome completo', 'nome')}{field('E-mail', 'email')} {field('Telefone', 'telefone')}<label className="space-y-1 text-sm"><span className="txt-dim">CPF</span><input className="input-field" value={form.cpf || ''} onChange={(e) => set('cpf', maskCpf(e.target.value))} placeholder="000.000.000-00" /></label></div><label className="space-y-1 text-sm block"><span className="txt-dim">Sobre você</span><textarea className="input-field" rows={3} value={form.bio || ''} onChange={(e) => set('bio', e.target.value)} /></label></section>
    <section className="card space-y-4"><h2 className="font-semibold flex items-center gap-2"><MapPin className="h-4 w-4 neon-lime" />Endereço</h2><div className="grid md:grid-cols-3 gap-4"><label className="space-y-1 text-sm"><span className="txt-dim">CEP</span><div className="flex gap-2"><input className="input-field" value={form.cep || ''} onChange={(e) => set('cep', maskCep(e.target.value))} onBlur={buscarCep} placeholder="00000-000" /><button type="button" onClick={buscarCep} className="btn-secondary px-3" disabled={loadingCep}>{loadingCep ? '…' : 'Buscar'}</button></div></label>{field('Logradouro', 'logradouro')}{field('Número', 'numero')}{field('Complemento', 'complemento')}{field('Bairro', 'bairro')}{field('Cidade', 'cidade')}{field('UF', 'uf')}</div></section>
    <button className="btn-primary" disabled={saving}>{saving ? 'Salvando…' : <><Save className="h-4 w-4" /> Salvar Meus Dados</>}</button>
  </form>;
};
export default MyProfile;
