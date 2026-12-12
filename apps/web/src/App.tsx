import { Component, lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import { Shell } from "./Shell";
import Landing from "./pages/Landing";
import Privacidade from "./pages/Privacidade";

const Painel = lazy(() => import("./pages/Painel"));
const Biblioteca = lazy(() => import("./pages/Biblioteca"));
const Busca = lazy(() => import("./pages/Busca"));
const Livro = lazy(() => import("./pages/Livro"));
const Sugestoes = lazy(() => import("./pages/Sugestoes"));
const Perfil = lazy(() => import("./pages/Perfil"));
const NaoEncontrada = lazy(() => import("./pages/NaoEncontrada"));

const Carregando = () => <p role="status" className="p-8 text-small font-extrabold uppercase tracking-wider">Carregando…</p>;

/** Falha ao baixar um pedaço de rota (rede, versão nova no ar): oferece recarregar em vez de tela em branco. */
class Falha extends Component<{ children: ReactNode }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  render() {
    return this.state.erro ? (
      <div role="alert" className="p-8"><p className="mb-4 text-h3">Não foi possível carregar esta tela.</p><button className="underline" onClick={() => location.reload()}>Recarregar a página</button></div>
    ) : this.props.children;
  }
}

function Protegida() {
  const { carregando, user } = useAuth();
  if (carregando) return <Carregando />;
  return user ? <Shell /> : <Navigate to="/" replace />;
}

export function App() {
  return (
    <Falha>
      <Suspense fallback={<Carregando />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route element={<Protegida />}>
            <Route path="/painel" element={<Painel />} />
            <Route path="/biblioteca" element={<Biblioteca />} />
            <Route path="/busca" element={<Busca />} />
            <Route path="/livro/:id" element={<Livro />} />
            <Route path="/sugestoes" element={<Sugestoes />} />
            <Route path="/perfil" element={<Perfil />} />
          </Route>
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </Suspense>
    </Falha>
  );
}
