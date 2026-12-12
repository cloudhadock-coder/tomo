import { useEffect, useState } from "react";
import { Button, Dialog } from "../ui";

const PASSOS = [
  { t: "Monte sua estante", d: "Procure um livro na aba Busca e adicione como Quero ler, Lendo ou Lido. Tudo fica na Biblioteca." },
  { t: "Registre o progresso", d: "Na página do livro, atualize a página atual e mude o status. As datas de início e fim são preenchidas por você ou pelo status." },
  { t: "Cronometre a leitura", d: "Inicie o cronômetro ao começar a ler e pare ao terminar. O tempo vai para o Painel. Também dá para lançar um tempo manualmente." },
  { t: "Acompanhe a meta", d: "Defina quantos livros quer ler no ano em Perfil. O Painel mostra o progresso, as páginas e as horas por mês." },
];

/** Passo a passo de primeiro acesso. Pular e concluir fecham igual; quem chama marca tutorialVisto. */
export function Tutorial({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => { if (aberto) setI(0); }, [aberto]);
  const ultimo = i === PASSOS.length - 1;
  return (
    <Dialog aberto={aberto} onFechar={onFechar} titulo="Como o Tomo funciona">
      <p className="rotulo mb-2">Passo {i + 1} de {PASSOS.length}</p>
      <h3 className="mb-2">{PASSOS[i].t}</h3>
      <p className="mb-6" aria-live="polite">{PASSOS[i].d}</p>
      <div className="flex flex-wrap justify-between gap-3">
        <Button variante="ghost" onClick={onFechar}>Pular</Button>
        <div className="flex gap-3">
          {i > 0 && <Button variante="secondary" onClick={() => setI(i - 1)}>Voltar</Button>}
          <Button onClick={() => (ultimo ? onFechar() : setI(i + 1))}>{ultimo ? "Concluir" : "Próximo"}</Button>
        </div>
      </div>
    </Dialog>
  );
}
