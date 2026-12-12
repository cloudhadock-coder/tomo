import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Busca from "./Busca";
import { ToastProvider } from "../ui";

const item = (id: string, t: string) => ({ openLibraryId: id, isbn: null, titulo: t, autores: ["Autor"], generos: [], capaUrl: null, paginas: 100 });

beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const montar = () => render(<MemoryRouter><ToastProvider><Busca /></ToastProvider></MemoryRouter>);
const digitar = (v: string) => fireEvent.change(screen.getByLabelText(/Título, autor/), { target: { value: v } });

describe("Busca", () => {
  it("espera 300 ms, cancela a requisição anterior e mostra só a última resposta", async () => {
    const sinais: AbortSignal[] = [];
    const f = vi.spyOn(globalThis, "fetch").mockImplementation((url, init) => {
      sinais.push(init!.signal!);
      const q = new URL(String(url), "http://x").searchParams.get("q");
      if (q === "dom") return new Promise(() => {}); // fica pendente até ser cancelada
      return Promise.resolve(new Response(JSON.stringify([item("OL2", "Dom Casmurro")]), { status: 200 }));
    });
    montar();
    digitar("dom");
    await act(() => vi.advanceTimersByTimeAsync(299));
    expect(f).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(2));
    expect(f).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status").textContent).toBe("Buscando…");
    digitar("dom casmurro");
    await act(() => vi.advanceTimersByTimeAsync(301));
    expect(sinais[0].aborted).toBe(true);
    expect(f).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Dom Casmurro")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("1 resultados");
  });

  it("estado vazio e de erro", async () => {
    const f = vi.spyOn(globalThis, "fetch");
    f.mockResolvedValueOnce(new Response("[]", { status: 200 }));
    montar();
    digitar("zzz");
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(screen.getByText(/Nada encontrado/)).toBeTruthy();
    f.mockResolvedValueOnce(new Response(JSON.stringify({ erro: "LIMITE", mensagem: "Muitas buscas." }), { status: 429 }));
    digitar("zzzz");
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(screen.getByRole("alert").textContent).toBe("Muitas buscas.");
  });

  it("menos de 2 caracteres não consulta", async () => {
    const f = vi.spyOn(globalThis, "fetch");
    montar();
    digitar("a");
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(f).not.toHaveBeenCalled();
  });
});
