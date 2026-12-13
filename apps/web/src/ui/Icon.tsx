const D = {
  chart: "M4 20h16 M7 20v-7 M12 20V6 M17 20v-10",
  shelf: "M4 4h4v16H4z M10 4h4v16h-4z M16.5 5l3.8 1-3.3 13.5-3.8-1z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4",
  spark: "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2",
  play: "M7 4l13 8-13 8z",
  pause: "M6 4h4v16H6z M14 4h4v16h-4z",
  stop: "M5 5h14v14H5z",
  check: "M4 12l5 5L20 6",
  alert: "M12 3L2 21h20z M12 10v5 M12 18v.01",
  x: "M5 5l14 14 M19 5L5 19",
  plus: "M12 4v16 M4 12h16",
  trash: "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6 M14 11v6",
  download: "M12 4v11 M7 11l5 5 5-5 M4 20h16",
  external: "M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7 M12 17v.01",
  logout: "M10 4H4v16h6 M15 8l4 4-4 4 M19 12H9",
  arrow: "M4 12h16 M14 6l6 6-6 6",
  bell: "M6 17V11a6 6 0 0 1 12 0v6 M4 17h16 M10 20h4 M12 3v2",
} as const;
export type IconName = keyof typeof D;
const SOLIDOS = new Set<IconName>(["play", "pause", "stop"]);

/** Ícone inline decorativo (aria-hidden); o texto acessível fica no elemento que o contém. */
export function Icon({ nome, cheio, className = "h-5 w-5" }: { nome: IconName; cheio?: boolean; className?: string }) {
  const solido = cheio || SOLIDOS.has(nome);
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill={solido ? "currentColor" : "none"} stroke="currentColor" strokeWidth={solido ? 0 : 2} strokeLinecap="square" strokeLinejoin="miter" focusable="false">
      <path d={D[nome]} />
    </svg>
  );
}

/** Marca do Tomo (brand/logo.svg) com o bloco inferior seguindo a cor do texto, para funcionar no tema escuro. */
export function Logo({ className = "h-9" }: { className?: string }) {
  return (
    <svg role="img" aria-label="Tomo" viewBox="0 0 262 64" className={className}>
      <rect x="12" y="6" width="40" height="52" fill="#D42A1A" />
      <path d="M28 6h14v26l-7-6-7 6z" fill="#FFCF24" />
      <path d="M12 46 52 38v20H12z" fill="currentColor" />
      <g fill="currentColor" transform="translate(84 12)">
        <path d="M0 0h32v9H20.5v31h-9V9H0z" />
        <circle cx="58" cy="20" r="15.5" fill="none" stroke="currentColor" strokeWidth="9" />
        <path transform="translate(84 0)" d="M0 40V0h9.5L22 20 34.5 0H44v40h-9V16L22 37 9 16v24z" />
        <circle cx="154" cy="20" r="15.5" fill="none" stroke="currentColor" strokeWidth="9" />
      </g>
    </svg>
  );
}
