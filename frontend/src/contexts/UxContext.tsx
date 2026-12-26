import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ThemeName = 'atual' | 'escuro' | 'cyber' | 'holo';

export interface UxSettings {
  tema: ThemeName;
  corBase: string;
  corApoio: string;
  /** Cor de fundo personalizada escolhida nas configurações de UX.
   *  `null` = fundo padrão do tema (gradiente). String hex = fundo sólido derivado. */
  corFundo: string | null;
  escalaFonte: number; // 0.85 – 1.25
  arredondamento: number; // px do raio dos cartões
  brilho: number; // px do glow neon
  densidade: number; // 0.8 – 1.2
  reduzirAnimacoes: boolean;
}

export const UX_PADRAO: UxSettings = {
  tema: 'atual',
  corBase: '#197347',
  corApoio: '#ef9a2b',
  corFundo: null,
  escalaFonte: 1,
  arredondamento: 16,
  brilho: 18,
  densidade: 1,
  reduzirAnimacoes: false,
};

/** Cores padrão de cada tema — usadas quando o usuário restaura ou troca de tema. */
export const CORES_DO_TEMA: Record<ThemeName, { base: string; apoio: string; fundo: string }> = {
  atual: { base: '#197347', apoio: '#ef9a2b', fundo: '#f3f6f2' },
  escuro: { base: '#2fae6e', apoio: '#ef9a2b', fundo: '#000000' },
  cyber: { base: '#00e5ff', apoio: '#ff3ea5', fundo: '#06040f' },
  holo: { base: '#0091a7', apoio: '#1f9d55', fundo: '#eef2fb' },
};

/** Tons sugeridos de fundo no painel de UX (sólidos, legíveis em texto claro/escuro conforme o tema). */
export const FUNDOS_SUGERIDOS: { valor: string | null; rotulo: string }[] = [
  { valor: null, rotulo: 'Padrão do tema' },
  { valor: '#000000', rotulo: 'Preto' },
  { valor: '#0a120d', rotulo: 'Verde-noite' },
  { valor: '#0b0f14', rotulo: 'Grafite' },
  { valor: '#101827', rotulo: 'Azul-noite' },
  { valor: '#17102a', rotulo: 'Violeta-noite' },
  { valor: '#1a120b', rotulo: 'Marrom quente' },
  { valor: '#f3f6f2', rotulo: 'Verde gelo' },
  { valor: '#f7f3ee', rotulo: 'Areia' },
  { valor: '#eef2fb', rotulo: 'Azul gelo' },
  { valor: '#fdf0ec', rotulo: 'Pêssego claro' },
];

const STORAGE_KEY = 'devops-classroom-ux';
const LEGACY_THEME_KEY = 'devops-classroom-theme';

function hexParaRgb(hex: string): [number, number, number] {
  const limpo = hex.replace('#', '').trim();
  const completo = limpo.length === 3 ? limpo.split('').map((c) => c + c).join('') : limpo;
  const valor = parseInt(completo.slice(0, 6) || '000000', 16);
  return [(valor >> 16) & 255, (valor >> 8) & 255, valor & 255];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexParaRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Clareia (fator > 0) ou escurece (fator < 0) uma cor hexadecimal. */
function ajustar(hex: string, fator: number): string {
  const [r, g, b] = hexParaRgb(hex);
  const mover = (c: number) => Math.round(fator >= 0 ? c + (255 - c) * fator : c * (1 + fator));
  return `#${[mover(r), mover(g), mover(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Luminância relativa percebida (0–1) para decidir se o fundo é claro ou escuro. */
function luminancia(hex: string): number {
  const [r, g, b] = hexParaRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Preto ou branco, conforme o contraste com a cor escolhida. */
function corDeContraste(hex: string): string {
  return luminancia(hex) > 0.6 ? '#05110f' : '#ffffff';
}

const HEX_VALIDO = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function carregar(): UxSettings {
  if (typeof window === 'undefined') return UX_PADRAO;
  try {
    const bruto = localStorage.getItem(STORAGE_KEY);
    if (bruto) {
      const salvo = JSON.parse(bruto) as Partial<UxSettings>;
      const mesclado = { ...UX_PADRAO, ...salvo } as UxSettings;
      // Higiene: descarta valores inválidos vindos de versões antigas.
      if (!CORES_DO_TEMA[mesclado.tema]) mesclado.tema = UX_PADRAO.tema;
      if (mesclado.corFundo !== null && !HEX_VALIDO.test(mesclado.corFundo)) mesclado.corFundo = null;
      return mesclado;
    }
    const temaBruto = localStorage.getItem(LEGACY_THEME_KEY);
    // Migração: versões antigas salvavam 'dark'/'light' (ou 'atual' rotulado
    // como escuro, mas com CSS claro). 'dark' vira o novo tema 'escuro'
    // (fundo preto, verde/laranja); 'light' vira 'atual' (claro).
    const temaMigrado: ThemeName | null =
      temaBruto === 'dark' ? 'escuro' : temaBruto === 'light' ? 'atual' : (temaBruto as ThemeName | null);
    if (temaMigrado && CORES_DO_TEMA[temaMigrado]) {
      return { ...UX_PADRAO, tema: temaMigrado, corBase: CORES_DO_TEMA[temaMigrado].base, corApoio: CORES_DO_TEMA[temaMigrado].apoio };
    }
  } catch {
    /* preferências inválidas: volta ao padrão */
  }
  return UX_PADRAO;
}

/**
 * Aplica a cor de fundo personalizada derivando toda a escala do fundo:
 * --bg-0 (base), --bg-1 (topo, levemente clareado/escurecido), gradiente do body,
 * --bg-solid (sidebar mobile/toasts) e --bar-bg translúcido.
 * Quando corFundo é null, remove as propriedades inline e volta ao gradiente do tema.
 */
function aplicarCorFundo(raiz: HTMLElement, corFundo: string | null) {
  if (!corFundo || !HEX_VALIDO.test(corFundo)) {
    raiz.style.removeProperty('--bg-0');
    raiz.style.removeProperty('--bg-1');
    raiz.style.removeProperty('--bg-solid');
    raiz.style.removeProperty('--body-gradient');
    raiz.style.removeProperty('--bar-bg');
    raiz.style.removeProperty('--toast-bg');
    return;
  }
  const escuro = luminancia(corFundo) < 0.5;
  // bg-1 é o tom do topo do gradiente: um passo em direção ao contraste do tema.
  const topo = escuro ? ajustar(corFundo, 0.1) : ajustar(corFundo, -0.04);
  raiz.style.setProperty('--bg-0', corFundo);
  raiz.style.setProperty('--bg-1', topo);
  raiz.style.setProperty('--bg-solid', corFundo);
  raiz.style.setProperty(
    '--body-gradient',
    escuro
      ? `radial-gradient(60rem 40rem at 12% -10%, ${rgba(corFundo, 0.55)}, transparent 60%), linear-gradient(180deg, ${topo} 0%, ${corFundo} 100%)`
      : `radial-gradient(60rem 40rem at 12% -10%, ${rgba(corFundo, 0.8)}, transparent 60%), linear-gradient(180deg, ${topo} 0%, ${corFundo} 100%)`
  );
  raiz.style.setProperty('--bar-bg', rgba(corFundo, escuro ? 0.72 : 0.88));
  raiz.style.setProperty('--toast-bg', rgba(corFundo, escuro ? 0.96 : 0.94));
}

export function aplicarUx(cfg: UxSettings) {
  if (typeof document === 'undefined') return;
  const raiz = document.documentElement;

  raiz.setAttribute('data-theme', cfg.tema);

  raiz.style.setProperty('--neon', cfg.corBase);
  raiz.style.setProperty('--neon-2', cfg.corApoio);
  raiz.style.setProperty('--neon-soft', rgba(cfg.corBase, 0.14));
  raiz.style.setProperty('--glass-border-lit', rgba(cfg.corBase, 0.45));
  raiz.style.setProperty('--on-accent', corDeContraste(cfg.corBase));
  raiz.style.setProperty('--code-fg', cfg.corApoio);
  raiz.style.setProperty(
    '--title-shadow',
    cfg.tema === 'holo' || cfg.tema === 'atual' ? '0 1px 0 rgba(255,255,255,0.9)' : `0 0 26px ${rgba(cfg.corBase, 0.35)}`
  );
  raiz.style.setProperty('--neon-hover', ajustar(cfg.corBase, 0.18));

  aplicarCorFundo(raiz, cfg.corFundo);

  raiz.style.setProperty('--glow-strength', `${cfg.brilho}px`);
  raiz.style.setProperty('--radius-card', `${cfg.arredondamento}px`);
  raiz.style.setProperty('--pad-scale', String(cfg.densidade));
  raiz.style.fontSize = `${16 * cfg.escalaFonte}px`;

  raiz.classList.toggle('ux-sem-animacao', cfg.reduzirAnimacoes);
  // Classe utilitária: permite ao CSS saber se o fundo customizado é claro ou escuro.
  raiz.classList.toggle('ux-fundo-claro', !!cfg.corFundo && luminancia(cfg.corFundo) >= 0.5);
  raiz.classList.toggle('ux-fundo-escuro', !!cfg.corFundo && luminancia(cfg.corFundo) < 0.5);
}

interface UxContextValue {
  ux: UxSettings;
  atualizar: (parcial: Partial<UxSettings>) => void;
  trocarTema: (tema: ThemeName) => void;
  restaurar: () => void;
}

const UxContext = createContext<UxContextValue | null>(null);

export const UxProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ux, setUx] = useState<UxSettings>(() => carregar());

  useEffect(() => {
    aplicarUx(ux);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ux));
    } catch {
      /* armazenamento indisponível */
    }
  }, [ux]);

  const atualizar = useCallback((parcial: Partial<UxSettings>) => {
    setUx((atual) => ({ ...atual, ...parcial }));
  }, []);

  const trocarTema = useCallback((tema: ThemeName) => {
    setUx((atual) => {
      const padraoAnterior = CORES_DO_TEMA[atual.tema];
      const novoPadrao = CORES_DO_TEMA[tema];
      // Só troca as cores automaticamente se o usuário ainda usa as do tema atual.
      const usaPadrao =
        atual.corBase.toLowerCase() === padraoAnterior.base.toLowerCase() &&
        atual.corApoio.toLowerCase() === padraoAnterior.apoio.toLowerCase();
      // Fundo personalizado só é mantido se ainda combina com o novo tema (claro/escuro).
      // Temas claros: atual e holo. Temas escuros: escuro e cyber.
      const anteriorEscuro = atual.tema === 'escuro' || atual.tema === 'cyber';
      const novoEscuro = tema === 'escuro' || tema === 'cyber';
      const fundoCompativel =
        atual.corFundo === null || luminancia(atual.corFundo) < 0.5 === novoEscuro;
      void anteriorEscuro;
      return {
        ...atual,
        tema,
        ...(usaPadrao ? { corBase: novoPadrao.base, corApoio: novoPadrao.apoio } : {}),
        corFundo: fundoCompativel ? atual.corFundo : null,
      };
    });
  }, []);

  const restaurar = useCallback(() => setUx(UX_PADRAO), []);

  const valor = useMemo(() => ({ ux, atualizar, trocarTema, restaurar }), [ux, atualizar, trocarTema, restaurar]);

  return <UxContext.Provider value={valor}>{children}</UxContext.Provider>;
};

export function useUx(): UxContextValue {
  const ctx = useContext(UxContext);
  if (!ctx) throw new Error('useUx precisa estar dentro de UxProvider');
  return ctx;
}
