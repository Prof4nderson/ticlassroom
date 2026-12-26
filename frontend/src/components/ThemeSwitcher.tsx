import React from 'react';
import { Sparkles, Zap, Sun, Moon } from 'lucide-react';
import { useUx, ThemeName } from '../contexts/UxContext';

export type { ThemeName };

/** Aplica o tema salvo antes da primeira pintura (evita flash claro/escuro). */
export function aplicarTemaSalvo(): ThemeName {
  try {
    const bruto = localStorage.getItem('devops-classroom-ux');
    if (bruto) {
      const cfg = JSON.parse(bruto) as { tema?: ThemeName; corFundo?: string | null };
      // Migração de valores antigos: 'dark' -> 'escuro' (preto/verde/laranja).
      const temaCfg = (cfg.tema as string) === 'dark' ? 'escuro' : cfg.tema;
      if (temaCfg) document.documentElement.setAttribute('data-theme', temaCfg);
      if (cfg.corFundo) {
        document.documentElement.style.setProperty('--bg-0', cfg.corFundo);
        document.documentElement.style.setProperty('--bg-solid', cfg.corFundo);
      }
      return (temaCfg ?? 'atual') as ThemeName;
    }
    const brutoLegado = localStorage.getItem('devops-classroom-theme');
    const salvo: ThemeName =
      brutoLegado === 'dark' ? 'escuro' : brutoLegado === 'light' ? 'atual' : ((brutoLegado as ThemeName) || 'atual');
    document.documentElement.setAttribute('data-theme', salvo);
    return salvo;
  } catch {
    return 'atual';
  }
}

const TEMAS: { id: ThemeName; label: string; icone: React.ReactNode; titulo: string }[] = [
  { id: 'atual', label: 'Claro', icone: <Sun className="w-3.5 h-3.5" />, titulo: 'Claro verde e laranja (padrão)' },
  { id: 'escuro', label: 'Escuro', icone: <Moon className="w-3.5 h-3.5" />, titulo: 'Modo escuro verde e laranja' },
  { id: 'holo', label: 'Holo', icone: <Sparkles className="w-3.5 h-3.5" />, titulo: 'Light holográfico' },
  { id: 'cyber', label: 'Cyber', icone: <Zap className="w-3.5 h-3.5" />, titulo: 'Dark neon cyberpunk' },
];

const ThemeSwitcher: React.FC = () => {
  const { ux, trocarTema } = useUx();

  return (
    <div className="theme-switch" role="group" aria-label="Selecionar tema visual">
      {TEMAS.map((t) => (
        <button
          key={t.id}
          type="button"
          title={t.titulo}
          aria-pressed={ux.tema === t.id}
          onClick={() => trocarTema(t.id)}
          className={`theme-chip ${ux.tema === t.id ? 'theme-chip-active' : ''}`}
        >
          {t.icone}
          {t.label}
        </button>
      ))}
    </div>
  );
};

export default ThemeSwitcher;
