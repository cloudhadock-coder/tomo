import { useProfile } from "../hooks";
import { Avatar } from "../ui";

/** Avatar + nome do usuário logado; o esqueleto ocupa o mesmo tamanho. */
export function UserBadge({ grande, semNome, className = "" }: { grande?: boolean; semNome?: boolean; className?: string }) {
  const { nome, foto, carregando } = useProfile();
  const tamanho = grande ? "h-16 w-16 text-h2" : "h-10 w-10";
  if (carregando)
    return (
      <div role="status" aria-label="Carregando seu nome e foto" className={`flex min-w-0 items-center gap-2 ${className}`}>
        <span className={`shrink-0 animate-pulse border bg-soft ${tamanho}`} />
        {!semNome && <span className="h-5 w-24 min-w-0 animate-pulse bg-soft" />}
      </div>
    );
  return (
    <div className={`flex min-w-0 items-center gap-2 ${className}`}>
      <Avatar src={foto} nome={nome} className={tamanho} />
      {!semNome && <span className="max-w-32 truncate text-small font-extrabold md:max-w-64">{nome ?? "Leitor"}</span>}
    </div>
  );
}
