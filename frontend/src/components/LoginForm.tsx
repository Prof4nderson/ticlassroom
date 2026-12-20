import { useEffect, useState } from 'react';
import { BookOpen, Clock3, LogIn, Radio, Users, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import DeveloperBadge from './DeveloperBadge';

interface TurmaDisponivel {
  id?: number;
  nome: string;
  aula: string;
  duracao?: string;
}

interface CursoDisponivel {
  id: number;
  nome: string;
  codigo?: string;
  turmas: TurmaDisponivel[];
}

const LoginForm: React.FC = () => {
  const { login } = useAuth();
  const [formData, setFormData] = useState({ login: '', senha: '' });
  const [loading, setLoading] = useState(false);
  const [cursos, setCursos] = useState<CursoDisponivel[]>([]);
  const [carregandoCursos, setCarregandoCursos] = useState(true);

  useEffect(() => {
    let ativo = true;
    const carregarCursos = async () => {
      try {
        const response = await fetch('/api/publico/aulas/cursos-disponiveis');
        if (!response.ok) throw new Error('Não foi possível carregar os cursos');
        const data = await response.json();
        if (ativo) setCursos(Array.isArray(data) ? data : []);
      } catch {
        if (ativo) setCursos([]);
      } finally {
        if (ativo) setCarregandoCursos(false);
      }
    };
    carregarCursos();
    const intervalo = window.setInterval(carregarCursos, 30000);
    return () => {
      ativo = false;
      window.clearInterval(intervalo);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(formData.login, formData.senha);
      toast.success('Login realizado com sucesso!');
    } catch (err: any) {
      toast.error(err.message || 'Erro ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell">
      <main className="login-content login-layout">
        <section className="login-form-column">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl glass mb-4">
              <BookOpen className="w-8 h-8 neon" />
            </div>
            <h1 className="text-3xl font-bold title-glow">TI Classroom</h1>
            <p className="txt-dim mt-2 text-sm">Gerenciamento inteligente de aulas</p>
          </div>

          <form onSubmit={handleSubmit} className="card space-y-5">
            <div>
              <label htmlFor="login-usuario" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Login</label>
              <input id="login-usuario" type="text" className="input-field" value={formData.login} onChange={(e) => setFormData({ ...formData, login: e.target.value })} placeholder="Seu login" autoComplete="username" required />
            </div>
            <div>
              <label htmlFor="login-senha" className="block text-xs font-semibold uppercase tracking-wider txt-dim mb-2">Senha</label>
              <input id="login-senha" type="password" className="input-field" value={formData.senha} onChange={(e) => setFormData({ ...formData, senha: e.target.value })} placeholder="Sua senha" autoComplete="current-password" required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              <LogIn className="w-4 h-4" />
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/forgot-password" className="text-sm txt-dim hover:neon transition-colors">Esqueci minha senha</Link>
          </div>
          <div className="mt-3 text-center">
            <Link to="/register" className="text-sm neon hover:opacity-80 transition-opacity">Criar nova conta</Link>
          </div>
        </section>

        <section className="login-classes-panel" aria-labelledby="cursos-disponiveis-titulo">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2 mb-2"><Radio className="w-4 h-4 neon-lime live-pulse" /><span className="chip-info">Ao vivo agora</span></div>
              <h2 id="cursos-disponiveis-titulo" className="text-xl font-bold title-glow">Cursos Disponíveis</h2>
              <p className="txt-dim text-sm mt-1">Cursos com turmas em andamento agora.</p>
            </div>
            <span className="login-class-count">{cursos.length}</span>
          </div>
          {carregandoCursos ? (
            <div className="login-empty-state"><Clock3 className="w-5 h-5 animate-pulse" /><span>Atualizando agenda...</span></div>
          ) : cursos.length === 0 ? (
            <div className="login-empty-state"><Clock3 className="w-5 h-5" /><span>Nenhum curso com turma em andamento.</span></div>
          ) : (
            <div className="login-class-list">
              {cursos.map((curso) => (
                <article key={curso.id} className="login-class-card items-start">
                  <div className="login-class-icon"><BookOpen className="w-4 h-4 neon" /></div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold truncate">{curso.nome}</h3>
                    {curso.codigo && <p className="text-xs txt-dim truncate">{curso.codigo}</p>}
                    <div className="mt-2 space-y-1.5">
                      {curso.turmas.map((turma, index) => <div key={`${turma.id ?? 'turma'}-${index}`} className="text-[11px] txt-faint"><span className="inline-flex items-center gap-1"><Layers className="w-3 h-3 neon-violet" /> {turma.nome}</span><span className="ml-2">{turma.aula}</span>{turma.duracao && <span className="ml-2 inline-flex items-center gap-1"><Clock3 className="w-3 h-3" /> {turma.duracao}</span>}</div>)}
                    </div>
                  </div>
                  <span className="login-live-dot" title="Aula em andamento" />
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      <footer className="login-footer"><DeveloperBadge /></footer>
    </div>
  );
};

export default LoginForm;
