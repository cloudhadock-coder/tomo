import { useState } from "react";

/** Capa 2:3 com carregamento tardio; sem capa (ou com erro) mostra a capa padrão desenhada. */
export function Cover({ src, titulo, className = "w-16" }: { src?: string | null; titulo: string; className?: string }) {
  const [falhou, setFalhou] = useState(false);
  if (src && /^https?:\/\//i.test(src) && !falhou)
    return <img src={src} alt={`Capa de ${titulo}`} width={200} height={300} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFalhou(true)} className={`aspect-[2/3] h-auto border bg-surface object-cover ${className}`} />;
  return (
    <svg role="img" aria-label={`Sem capa: ${titulo}`} viewBox="0 0 200 300" width={200} height={300} className={`aspect-[2/3] h-auto border ${className}`}>
      <rect width="200" height="300" fill="#D42A1A" />
      <rect x="24" y="0" width="20" height="150" fill="#FFCF24" />
      <circle cx="132" cy="96" r="38" fill="none" stroke="#FBF6EC" strokeWidth="14" />
      <path d="M0 214 200 178v122H0z" fill="#14110F" />
      <rect x="24" y="240" width="72" height="8" fill="#FBF6EC" />
      <rect x="24" y="258" width="44" height="8" fill="#FBF6EC" />
    </svg>
  );
}
