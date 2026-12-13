import { useState } from "react";

/** Foto quadrada ou iniciais; o tamanho vem de `className` e é o mesmo nos dois casos. */
export function Avatar({ src, nome, className = "h-10 w-10" }: { src: string | null; nome: string | null; className?: string }) {
  const [falhou, setFalhou] = useState<string | null>(null); // guarda qual src falhou: um novo tenta de novo
  const iniciais = (nome ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => [...p][0]).join("").toUpperCase() || "T";
  return src && falhou !== src ? (
    <img src={src} alt={nome ? `Foto de ${nome}` : "Sua foto de perfil"} width={256} height={256} onError={() => setFalhou(src)} className={`shrink-0 border object-cover ${className}`} />
  ) : (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center border bg-primary font-extrabold text-on-primary ${className}`}>{iniciais}</span>
  );
}
