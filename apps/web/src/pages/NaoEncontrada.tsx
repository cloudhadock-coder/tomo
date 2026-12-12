import { Link } from "react-router-dom";
import { Publico } from "../components/Publico";
import { useTitulo } from "../hooks";
import { buttonClass } from "../ui";

export default function NaoEncontrada() {
  useTitulo("Página não encontrada");
  return (
    <Publico>
      <div className="grid-12 items-center py-10">
        <p aria-hidden="true" className="col-span-4 bg-primary px-6 py-4 text-display leading-none text-on-primary md:col-span-5">404</p>
        <div className="col-span-4 mt-6 md:col-span-7 md:mt-0">
          <h1 className="mb-3">Esta página não está na estante.</h1>
          <p className="mb-6 text-muted">O endereço pode ter mudado ou nunca existiu. Volte ao início e recomece por lá.</p>
          <Link to="/" className={buttonClass("primary")}>Voltar ao início</Link>
        </div>
      </div>
    </Publico>
  );
}
