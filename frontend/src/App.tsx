import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import LoginForm from "./components/LoginForm";
import RegisterForm from "./components/RegisterForm";
import ForgotPasswordForm from "./components/ForgotPasswordForm";
import ResetPasswordForm from "./components/ResetPasswordForm";
import ActivateAccountForm from "./components/ActivateAccountForm";
import ChangePasswordForm from "./components/ChangePasswordForm";
import ChatRoom from "./components/ChatRoom";
import { Aula, Usuario } from "./types";
import api from "./services/api";
import { formatDateRio, formatDateTimeRio, RIO_TIME_ZONE } from "./utils/timezone";
import AdminPanel from "./components/AdminPanel";
import GroupActivities from "./components/GroupActivities";
import Diario from "./components/Diario";
import UxBadge from "./components/UxBadge";
import MyFiles from "./components/MyFiles";
import LessonPlanner from "./components/LessonPlanner";
import MyTasks from "./components/MyTasks";
import NoticeBoard from "./components/NoticeBoard";
import MyProfile from "./components/MyProfile";
import Blog from "./components/Blog";
import TrainerHub from "./components/TrainerHub";
import SpringBootTrail from "./components/SpringBootTrail";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Calendar,
  MessageSquare,
  LogOut,
  Terminal,
  GraduationCap,
  Play,
  Loader2,
  Menu,
  X,
  Download,
  FileDown,
  FolderOpen,
  Newspaper,
  ClipboardList,
  ExternalLink,
  Building2,
  Layers,
  Target,
  Clock,
  Settings,
  UsersRound,
  BookMarked,
  CalendarDays,
  ListChecks,
  UserRound,
  Bell,
  ChevronRight,
  ArrowUpRight,
  Sparkles,
  Activity as ActivityIcon,
} from "lucide-react";

type Page =
  | "dashboard"
  | "trainer"
  | "planner"
  | "tarefas"
  | "cursos"
  | "alunos"
  | "downloads"
  | "myfiles"
  | "artigos"
  | "conteudos"
  | "grupos"
  | "admin"
  | "diario"
  | "profile"
  | "aula";
type DownloadItem = {
  id: string;
  titulo: string;
  descricao: string;
  tipo: string;
  tamanho: string;
  arquivo: string;
};
type Trilha = {
  id: string;
  titulo: string;
  descricao: string;
  nivel: string;
  duracao: string;
  itens: string[];
};
type TrilhaPayload = Partial<Trilha> & { conteudoJson?: string | string[] | null };

const normalizarTrilha = (trilha: TrilhaPayload, index: number): Trilha => {
  let itens = Array.isArray(trilha.itens) ? trilha.itens : [];
  if (itens.length === 0 && trilha.conteudoJson) {
    try {
      const conteudo =
        typeof trilha.conteudoJson === "string"
          ? JSON.parse(trilha.conteudoJson)
          : trilha.conteudoJson;
      if (Array.isArray(conteudo)) itens = conteudo.map(String);
    } catch {
      // Conteúdo digitado manualmente pode não ser JSON; a trilha ainda deve ser exibida.
    }
  }
  return {
    id: String(trilha.id ?? `trilha-${index}`),
    titulo: trilha.titulo ?? "Trilha sem título",
    descricao: trilha.descricao ?? "",
    nivel: trilha.nivel ?? "Todos os níveis",
    duracao: trilha.duracao ?? "Duração não informada",
    itens,
  };
};
type Artigo = {
  id: string;
  titulo: string;
  resumo: string;
  categoria: string;
  autor: string;
  leitura: string;
  tags: string[];
  link?: string;
};
type Conteudo = {
  id: string;
  titulo: string;
  descricao: string;
  nivel: string;
  duracao: string;
  topicos: string[];
  objetivo: string;
};
type Contexto = {
  instituicao?: string;
  curso?: string;
  cursoCodigo?: string;
  turma?: string;
  turmaCodigo?: string;
  periodo?: string;
};

const formatarPrazoAtividade = (prazo: string): string => {
  const valor = prazo.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return formatDateRio(valor, prazo);
  if (
    /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?$/.test(valor)
  ) {
    return formatDateTimeRio(valor, { dateStyle: "short", timeStyle: "short" }, prazo);
  }
  return prazo;
};

const DashboardView: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");
  const [aulas, setAulas] = useState<Aula[]>([]);
  const [selectedAula, setSelectedAula] = useState<Aula | null>(null);
  const [cursos, setCursos] = useState<any[]>([]);
  const [alunos, setAlunos] = useState<Usuario[]>([]);
  const [trilhas, setTrilhas] = useState<Trilha[]>([]);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [artigos, setArtigos] = useState<Artigo[]>([]);
  const [conteudos, setConteudos] = useState<Conteudo[]>([]);
  const [contexto, setContexto] = useState<Contexto>({});
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [trainerPontuacao, setTrainerPontuacao] = useState(0);

  // 1. Carregar dados do backend
  const loadData = async () => {
    try {
      const tipoAtual = String((user as any)?.tipo ?? (user as any)?.tipoUsuario ?? "")
        .trim()
        .toUpperCase();
      const ehProfessorOuAdmin = tipoAtual === "PROFESSOR" || tipoAtual === "ADMIN";
      const [aulasResp, cursosResp] = await Promise.all([
        api.get("/api/aulas/em-andamento"),
        api.get("/api/cursos"),
      ]);

      setAulas(aulasResp.data);
      setCursos(cursosResp.data);
      // Pontuação salva do Trainer/trilhas: antes o card "Seu Progresso"
      // usava só o estado local (0) e só era atualizado se o TrainerHub
      // montasse na sessão — pontos já ganhos sumiam ao abrir o dashboard.
      try {
        const progressoResp = await api.get("/api/progresso/meu");
        const salva = Number(progressoResp.data?.trainerPontuacao) || 0;
        if (salva > 0) setTrainerPontuacao(salva);
      } catch {
        // Mantém o valor atual em memória se o progresso não carregar.
      }
      // Alunos têm carregamento próprio: uma falha aqui (ex.: 403 transitório,
      // rede ou payload inesperado) NÃO pode zerar aulas/cursos nem o contador
      // silenciosamente — antes, tudo estava num único Promise.all e qualquer
      // rejeição abortava antes de setAlunos(), deixando o card em 0.
      if (ehProfessorOuAdmin) {
        try {
          const alunosResp = await api.get("/api/auth/users/alunos");
          const lista = Array.isArray(alunosResp.data) ? alunosResp.data : [];
          setAlunos(
            lista.filter((u: any) => {
              const tipo = String(u?.tipo ?? u?.tipoUsuario ?? "").trim().toUpperCase();
              return tipo === "ALUNO" || tipo === "USER";
            }),
          );
        } catch (alunosError: any) {
          console.warn(
            "Não foi possível carregar os alunos cadastrados; o contador pode estar desatualizado.",
            alunosError?.response?.status ?? alunosError?.message ?? alunosError,
          );
        }
      } else if (user) {
        // Visão do ALUNO: o endpoint de professor (/users/alunos) é 403 para
        // ele, por isso o contador ficava em 0 mesmo matriculado. Carrega os
        // colegas da turma via /classmates (qualquer usuário autenticado).
        try {
          const colegasResp = await api.get("/api/auth/classmates");
          const colegas = Array.isArray(colegasResp.data) ? colegasResp.data : [];
          const normalizados = colegas
            .filter((u: any) => u && (u.id != null || u.nome))
            .map((u: any) => ({
              ...u,
              tipo: String(u?.tipo ?? u?.tipoUsuario ?? "ALUNO").trim().toUpperCase() || "ALUNO",
              email: u?.email ?? "",
            }));
          if (normalizados.length > 0) {
            setAlunos(normalizados);
          } else if ((user as any)?.id != null) {
            // Fallback: matriculado nunca pode aparecer como 0 na própria tela.
            setAlunos([{ ...(user as any), email: (user as any)?.email ?? "" } as Usuario]);
          }
        } catch (colegasError: any) {
          console.warn(
            "Não foi possível carregar os colegas da turma; usando o próprio aluno matriculado no contador.",
            colegasError?.response?.status ?? colegasError?.message ?? colegasError,
          );
          if ((user as any)?.id != null) {
            setAlunos([{ ...(user as any), email: (user as any)?.email ?? "" } as Usuario]);
          }
        }
      }
      try {
        const trilhasResp = await api.get("/api/aprendizado/trilhas");
        const trilhasApi = Array.isArray(trilhasResp.data) ? trilhasResp.data : [];
        setTrilhas(trilhasApi.map(normalizarTrilha));
      } catch {
        const fallback = await fetch("/trilhas.json").then((response) =>
          response.ok ? response.json() : [],
        );
        setTrilhas(Array.isArray(fallback) ? fallback.map(normalizarTrilha) : []);
      }
      const downloadsResp = await fetch("/downloads.json");
      if (downloadsResp.ok) setDownloads(await downloadsResp.json());

      const [artigosResp, conteudosResp] = await Promise.all([
        fetch("/artigos.json"),
        fetch("/conteudos.json"),
      ]);
      if (artigosResp.ok) setArtigos(await artigosResp.json());
      if (conteudosResp.ok) setConteudos(await conteudosResp.json());

      try {
        const ctxResp = await api.get("/api/contexto/meu");
        setContexto(ctxResp.data || {});
      } catch {
        setContexto({ instituicao: user?.instituicao });
      }
    } catch (error: any) {
      console.error("Erro ao carregar dados:", error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        logout();
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 2. Ações do Dashboard
  const iniciarAula = async (aulaId: number | string) => {
    try {
      const aula = aulas.find((a) => a.id === aulaId);
      if (aula) {
        setSelectedAula(aula);
        setCurrentPage("aula");
      } else {
        const response = await api.get(`/api/aulas/${aulaId}`);
        setSelectedAula(response.data);
        setCurrentPage("aula");
      }
    } catch (error) {
      console.error("Erro ao abrir aula:", error);
    }
  };

  const handleVoltarAoDashboard = () => {
    setSelectedAula(null);
    setCurrentPage("dashboard");
  };

  // 3. Verificações de segurança e redirecionamento de tela
  if (!user) return <Navigate to="/login" replace />;

  if (currentPage === "aula" && selectedAula) {
    return <ChatRoom aula={selectedAula!} user={user} onLeave={handleVoltarAoDashboard} />;
  }

  const pageLabels: Record<Page, string> = {
    dashboard: "Visão geral",
    trainer: "Trainer",
    planner: user.tipo === "ALUNO" ? "Calendário de aulas" : "Planner de aulas",
    tarefas: "Minhas tarefas",
    cursos: "Cursos",
    alunos: "Alunos",
    downloads: "Downloads",
    myfiles: "Meus arquivos",
    artigos: "Blog",
    conteudos: "Conteúdos",
    grupos: "Atividades em grupo",
    admin: "Administração",
    diario: user.tipo === "ALUNO" ? "Meu boletim" : "Diário de classe",
    profile: "Meus Dados",
    aula: "Aula",
  };

  // 4. Interface Principal
  return (
    <div className="app-shell min-h-screen flex flex-col md:flex-row">
      {/* 📱 BARRA SUPERIOR MOBILE */}
      <div className="mobile-topbar md:hidden flex items-center justify-between p-4 glass-bar border-b divider z-50">
        <div className="flex items-center gap-2">
          <Terminal className="w-6 h-6 neon" />
          <span className="font-bold title-glow">TI Classroom</span>
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-xl text-white/80 hover:bg-white/10"
        >
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* 💻 SIDEBAR */}
      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-40 w-64 glass-bar sidebar-mobile border-r flex flex-col justify-between transition-transform duration-300 ease-in-out
          ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        <div>
          <div className="hidden md:flex sidebar-brand p-5 border-b divider items-center gap-3">
            <div className="brand-mark">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold title-glow block">TI Classroom</span>
              <span className="brand-kicker">learning platform</span>
            </div>
          </div>

          <nav className="p-3 space-y-1.5 mt-14 md:mt-0 sidebar-nav">
            <p className="sidebar-section-label">Workspace</p>
            <button
              onClick={() => {
                setCurrentPage("dashboard");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "dashboard" ? "nav-item-active" : ""}`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Matérias e Aulas
            </button>

            <button
              onClick={() => {
                setCurrentPage("trainer");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "trainer" ? "nav-item-active" : ""}`}
            >
              <Sparkles className="w-4 h-4" />
              Trainer
            </button>

            <button
              onClick={() => {
                setCurrentPage("planner");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "planner" ? "nav-item-active" : ""}`}
            >
              <CalendarDays className="w-4 h-4" />
              {user.tipo === "ALUNO" ? "Calendário de aulas" : "Planner de aulas"}
            </button>

            {user.tipo === "ALUNO" && (
              <button
                onClick={() => {
                  setCurrentPage("tarefas");
                  setIsMobileMenuOpen(false);
                }}
                className={`nav-item w-full ${currentPage === "tarefas" ? "nav-item-active" : ""}`}
              >
                <ListChecks className="w-4 h-4" />
                Minhas tarefas
              </button>
            )}

            <button
              onClick={() => {
                setCurrentPage("cursos");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "cursos" ? "nav-item-active" : ""}`}
            >
              <BookOpen className="w-4 h-4" />
              Cursos
            </button>

            <button
              onClick={() => {
                setCurrentPage("artigos");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "artigos" ? "nav-item-active" : ""}`}
            >
              <Newspaper className="w-4 h-4" />
              Blog
            </button>

            <button
              onClick={() => {
                setCurrentPage("conteudos");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "conteudos" ? "nav-item-active" : ""}`}
            >
              <ClipboardList className="w-4 h-4" />
              Conteúdos
            </button>

            <button
              onClick={() => {
                setCurrentPage("grupos");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "grupos" ? "nav-item-active" : ""}`}
            >
              <UsersRound className="w-4 h-4" />
              Atividades em grupo
            </button>

            <button
              onClick={() => {
                setCurrentPage("diario");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "diario" ? "nav-item-active" : ""}`}
            >
              <BookMarked className="w-4 h-4" />
              {user.tipo === "ALUNO" ? "Meu boletim" : "Diário de classe"}
            </button>

            <button
              onClick={() => {
                setCurrentPage("downloads");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "downloads" ? "nav-item-active" : ""}`}
            >
              <Download className="w-4 h-4" />
              Downloads
            </button>

            <button
              onClick={() => {
                setCurrentPage("myfiles");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "myfiles" ? "nav-item-active" : ""}`}
            >
              <FolderOpen className="w-4 h-4" />
              Meus arquivos
            </button>

            <button
              onClick={() => {
                setCurrentPage("profile");
                setIsMobileMenuOpen(false);
              }}
              className={`nav-item w-full ${currentPage === "profile" ? "nav-item-active" : ""}`}
            >
              <UserRound className="w-4 h-4" />
              Meus Dados
            </button>

            {(user.tipo === "PROFESSOR" || user.tipo === "ADMIN") && (
              <button
                onClick={() => {
                  setCurrentPage("alunos");
                  setIsMobileMenuOpen(false);
                }}
                className={`nav-item w-full ${currentPage === "alunos" ? "nav-item-active" : ""}`}
              >
                <Users className="w-4 h-4" />
                Alunos
              </button>
            )}

            {(user.tipo === "PROFESSOR" || user.tipo === "ADMIN") && (
              <button
                onClick={() => {
                  setCurrentPage("admin");
                  setIsMobileMenuOpen(false);
                }}
                className={`nav-item w-full ${currentPage === "admin" ? "nav-item-active" : ""}`}
              >
                <Settings className="w-4 h-4" />
                Administração
              </button>
            )}
          </nav>
        </div>

        <div className="p-4 border-t divider">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl glass flex items-center justify-center shrink-0 overflow-hidden">
              {user.avatar ? (
                <img src={user.avatar} alt={`Foto de ${user.nome}`} className="h-full w-full object-cover" />
              ) : (
                <span className="font-bold neon">{user.nome?.slice(0, 1).toUpperCase()}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user.nome}</p>
              <p className="text-xs txt-faint">{user.tipo}</p>
            </div>
          </div>
          <button onClick={logout} className="btn-ghost w-full">
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </aside>

      {/* OVERLAY MOBILE */}
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
        />
      )}

      {/* 📄 CONTEÚDO PRINCIPAL */}
      <div className="flex-1 overflow-x-hidden min-w-0">
        <header className="topbar p-4 md:px-8 md:py-5 border-b divider glass-bar">
          <div className="topbar-row">
            <div className="breadcrumb text-xs md:text-sm txt-dim">
              <span>Workspace</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <strong>{pageLabels[currentPage]}</strong>
            </div>
            <div className="topbar-actions">
              <button className="icon-btn notification-btn" aria-label="Notificações">
                <Bell className="h-4 w-4" />
                <span />
              </button>
              <div className="topbar-profile">
                <div className="profile-avatar overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt={`Foto de ${user.nome}`} className="h-full w-full object-cover" />
                  ) : (
                    user.nome?.slice(0, 1).toUpperCase()
                  )}
                </div>
                <div className="hidden sm:block">
                  <strong>{user.nome}</strong>
                  <span>{user.tipo}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="chip-info">
              <Building2 className="h-3.5 w-3.5 neon" />
              {contexto.instituicao || user.instituicao || "Instituição não informada"}
            </span>
            <span className="chip-info">
              <BookOpen className="h-3.5 w-3.5 neon-lime" />
              {contexto.curso || "Curso não informado"}
              {contexto.cursoCodigo ? ` · ${contexto.cursoCodigo}` : ""}
            </span>
            <span className="chip-info">
              <Layers className="h-3.5 w-3.5 neon-violet" />
              Turma {contexto.turma || contexto.turmaCodigo || "não informada"}
            </span>
            {contexto.periodo && (
              <span className="chip-info">
                <Calendar className="h-3.5 w-3.5 neon-amber" />
                {contexto.periodo}
              </span>
            )}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h1 className="text-xl md:text-2xl font-bold title-glow">
              {currentPage === "dashboard" && "Matérias e Aulas"}
              {currentPage === "trainer" && "Trainer"}
              {currentPage === "planner" &&
                (user.tipo === "ALUNO" ? "Calendário de aulas" : "Planner de aulas")}
              {currentPage === "tarefas" && "Minhas tarefas"}
              {currentPage === "cursos" && "Cursos"}
              {currentPage === "alunos" && "Alunos"}
              {currentPage === "downloads" && "Downloads"}
              {currentPage === "myfiles" && "Meus arquivos"}
              {currentPage === "profile" && "Meus Dados"}
              {currentPage === "artigos" && "Blog"}
              {currentPage === "conteudos" && "Conteúdos"}
              {currentPage === "grupos" && "Atividades em grupo"}
              {currentPage === "admin" && "Administração"}
              {currentPage === "diario" &&
                (user.tipo === "ALUNO" ? "Meu boletim" : "Diário de classe")}
            </h1>
            <div className="flex items-center gap-3">
              <span className="text-xs md:text-sm txt-dim">
                {formatDateTimeRio(new Date(), {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  timeZone: RIO_TIME_ZONE,
                })}
              </span>
            </div>
          </div>
        </header>

        <main className="p-4 md:p-6">
          {currentPage === "planner" && (
            <LessonPlanner
              isProfessor={user.tipo === "PROFESSOR" || user.tipo === "ADMIN"}
              onAbrirAula={(id) => iniciarAula(id)}
            />
          )}

          {currentPage === "trainer" && <TrainerHub onScoreChange={setTrainerPontuacao} />}

          {currentPage === "tarefas" && user.tipo === "ALUNO" && <MyTasks />}

          {currentPage === "admin" && (user.tipo === "PROFESSOR" || user.tipo === "ADMIN") && (
            <AdminPanel />
          )}

          {currentPage === "myfiles" && <MyFiles />}

          {currentPage === "profile" && (
            <div className="space-y-6">
              <MyProfile />
              <section className="max-w-4xl">
                <ChangePasswordForm embedded />
              </section>
            </div>
          )}

          {currentPage === "diario" && (
            <Diario isProfessor={user.tipo === "PROFESSOR" || user.tipo === "ADMIN"} />
          )}

          {currentPage === "grupos" && (
            <GroupActivities isProfessor={user.tipo === "PROFESSOR" || user.tipo === "ADMIN"} />
          )}

          {currentPage === "downloads" && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {downloads.map((item) => (
                <article key={item.id} className="card flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl glass p-3">
                        <FileDown className="h-5 w-5 neon" />
                      </div>
                      <div>
                        <h2 className="font-semibold">{item.titulo}</h2>
                        <p className="text-xs txt-faint mt-1">
                          {item.tipo} · {item.tamanho}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm txt-dim mt-4">{item.descricao}</p>
                  </div>
                  <a href={item.arquivo} download className="btn-primary w-full justify-center">
                    <Download className="h-4 w-4" /> Baixar material
                  </a>
                </article>
              ))}
              {downloads.length === 0 && (
                <p className="card txt-dim">Nenhum material disponível no momento.</p>
              )}
            </section>
          )}

          {currentPage === "artigos" && <Blog />}

          {currentPage === "conteudos" && <SpringBootTrail />}

          {currentPage === "dashboard" && (
            <div className="space-y-6">
              <div className="dashboard-top-grid">
                <section className="dashboard-hero">
                  <div className="hero-copy">
                    <span className="hero-eyebrow">
                      <Sparkles className="h-3.5 w-3.5" /> SEU ESPAÇO DE APRENDIZADO
                    </span>
                    <h2>
                      Olá, {user.nome?.split(" ")[0] || "estudante"}
                      <br />
                      <span>vamos evoluir hoje?</span>
                    </h2>
                    <p>Acompanhe suas aulas, conteúdos e trilhas em um só lugar.</p>
                    <div className="hero-actions">
                      <button className="btn-primary" onClick={() => setCurrentPage("planner")}>
                        <CalendarDays className="h-4 w-4" /> Ver agenda{" "}
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                      <button className="btn-secondary" onClick={() => setCurrentPage("cursos")}>
                        <BookOpen className="h-4 w-4" /> Ver cursos
                      </button>
                    </div>
                  </div>
                  <img
                    className="hero-book-image"
                    src="/book-neon.png"
                    alt="Livro neon aberto sobre uma plataforma luminosa"
                  />
                </section>
                <section className="progress-card card">
                  <div className="progress-heading">
                    <span>
                      <ActivityIcon />
                    </span>
                    <div>
                      <p>Seu Progresso</p>
                      <small>Visão atual</small>
                    </div>
                  </div>
                  <div className="progress-body">
                    <div className="progress-donut">
                      <strong>{aulas.length}</strong>
                      <span>
                        aulas
                        <br />
                        ativas
                      </span>
                    </div>
                    <div className="progress-facts">
                      <div>
                        <b>{cursos.length}</b>
                        <span>Cursos</span>
                      </div>
                      <div>
                        <b>{trilhas.length}</b>
                        <span>Trilhas</span>
                      </div>
                      <div>
                        <b>{conteudos.length}</b>
                        <span>Conteúdos</span>
                      </div>
                      <div>
                        <b>{trainerPontuacao}</b>
                        <span>Pontos Trainer</span>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
              <NoticeBoard isProfessor={user.tipo === "PROFESSOR" || user.tipo === "ADMIN"} />

              <div>
                <h2 className="text-lg font-semibold mb-4 title-glow">Aulas em Andamento</h2>
                <div className="space-y-3">
                  {aulas.map((aula) => (
                    <div
                      key={aula.id}
                      className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={
                            aula.status === "EM_ANDAMENTO"
                              ? "dot-live animate-pulse shrink-0"
                              : "w-2 h-2 rounded-full bg-amber-300 shrink-0"
                          }
                        />
                        <div className="min-w-0">
                          <p className="font-medium truncate">{aula.titulo}</p>
                          <p className="text-sm txt-dim truncate">
                            {aula.curso?.nome} • {aula.duracao}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => iniciarAula(aula.id)}
                        className="btn-primary w-full sm:w-auto justify-center"
                      >
                        <Play className="w-4 h-4" />
                        Entrar
                      </button>
                    </div>
                  ))}
                  {aulas.length === 0 && (
                    <p className="txt-faint text-center py-8">Nenhuma aula em andamento</p>
                  )}
                </div>
              </div>

              <section className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider txt-dim">
                      Desenvolvimento contínuo
                    </p>
                    <h2 className="text-lg font-semibold title-glow">Trilhas de aprendizado</h2>
                  </div>
                  <span className="badge-neon">{trilhas.length} disponíveis</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {trilhas.map((trilha) => (
                    <article
                      key={trilha.id}
                      className="card border border-cyan-400/10 hover:border-cyan-400/30 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-semibold">{trilha.titulo}</h3>
                        <span className="text-xs neon-violet">{trilha.nivel}</span>
                      </div>
                      <p className="text-sm txt-dim mt-2">{trilha.descricao}</p>
                      <div className="flex items-center justify-between mt-4 text-xs txt-faint">
                        <span>{trilha.duracao}</span>
                        <span>{trilha.itens.length} etapas</span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <div className="stats-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="card flex items-center gap-3">
                  <BookOpen className="w-8 h-8 neon shrink-0" />
                  <div>
                    <p className="text-2xl font-bold">{cursos.length}</p>
                    <p className="text-sm txt-dim">Cursos</p>
                  </div>
                </div>
                <div className="card flex items-center gap-3">
                  <Users className="w-8 h-8 neon-lime shrink-0" />
                  <div>
                    <p className="text-2xl font-bold">{alunos.length}</p>
                    <p className="text-sm txt-dim">Alunos</p>
                  </div>
                </div>
                <div className="card flex items-center gap-3">
                  <MessageSquare className="w-8 h-8 neon-violet shrink-0" />
                  <div>
                    <p className="text-2xl font-bold">{aulas.length}</p>
                    <p className="text-sm txt-dim">Aulas Ativas</p>
                  </div>
                </div>
                <div className="card flex items-center gap-3">
                  <Calendar className="w-8 h-8 neon-amber shrink-0" />
                  <div>
                    <p className="text-2xl font-bold">0</p>
                    <p className="text-sm txt-dim">Quizzes Hoje</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentPage === "cursos" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cursos.map((curso) => (
                <div key={curso.id} className="card">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold">{curso.nome}</h3>
                    <span className="badge-neon">{curso.codigo}</span>
                  </div>
                  <p className="text-sm txt-dim mb-3">{curso.descricao || "Sem descrição"}</p>
                  <p className="text-xs txt-faint">
                    Professor: {curso.professorNome || (typeof curso.professor === "string" ? curso.professor : curso.professor?.nome) || "Não informado"}
                  </p>
                </div>
              ))}
            </div>
          )}

          {(user.tipo === "PROFESSOR" || user.tipo === "ADMIN") && currentPage === "alunos" && (
            <div className="card overflow-x-auto">
              <h3 className="text-lg font-semibold title-glow mb-4">Alunos Cadastrados</h3>
              <table className="w-full text-sm min-w-[400px]">
                <thead>
                  <tr className="border-b divider">
                    <th className="text-left py-3 px-4 txt-dim font-medium">Nome</th>
                    <th className="text-left py-3 px-4 txt-dim font-medium">Email</th>
                  </tr>
                </thead>
                <tbody>
                  {alunos.map((aluno) => (
                    <tr key={aluno.id} className="border-b divider">
                      <td className="py-3 px-4">{aluno.nome}</td>
                      <td className="py-3 px-4 txt-dim">{aluno.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

    </div>
  );
};

// Gerenciador de Rotas Principal
function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 neon animate-spin" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={!user ? <LoginForm /> : <Navigate to="/dashboard" replace />}
        />
        <Route
          path="/register"
          element={!user ? <RegisterForm /> : <Navigate to="/dashboard" replace />}
        />
        <Route
          path="/activate"
          element={!user ? <ActivateAccountForm /> : <Navigate to="/dashboard" replace />}
        />
        <Route
          path="/forgot-password"
          element={!user ? <ForgotPasswordForm /> : <Navigate to="/dashboard" replace />}
        />
        <Route
          path="/reset-password"
          element={!user ? <ResetPasswordForm /> : <Navigate to="/dashboard" replace />}
        />
        <Route
          path="/change-password"
          element={user ? <ChangePasswordForm /> : <Navigate to="/login" replace />}
        />
        <Route path="/dashboard" element={<DashboardView />} />
        <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
      </Routes>
      <UxBadge />
    </BrowserRouter>
  );
}

export default App;
