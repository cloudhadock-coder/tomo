import type { ReactNode } from "react";

export const Stat = ({ num, rotulo, valor }: { num: string; rotulo: string; valor: ReactNode }) => (
  <div className="glass border-t-8 p-4 md:p-5">
    <p className="rotulo">{num} · {rotulo}</p>
    <p className="mt-1 text-h2 tabular-nums md:mt-2 md:text-h1">{valor}</p>
  </div>
);
