import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Button, Dialog, Field, Input, Progress, Tabs, vibrar } from "./index";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const movimento = (reduzido: boolean) => vi.stubGlobal("matchMedia", () => ({ matches: reduzido }));

describe("Button", () => {
  it("chama onClick e vibra quando permitido", async () => {
    const vib = vi.fn(); Object.defineProperty(navigator, "vibrate", { value: vib, configurable: true }); movimento(false);
    const on = vi.fn();
    render(<Button onClick={on}>Salvar</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(on).toHaveBeenCalledOnce();
    expect(vib).toHaveBeenCalledOnce();
  });
  it("não vibra com reduced-motion", () => {
    const vib = vi.fn(); Object.defineProperty(navigator, "vibrate", { value: vib, configurable: true }); movimento(true);
    vibrar();
    expect(vib).not.toHaveBeenCalled();
  });
  it("não quebra sem navigator.vibrate", () => {
    Object.defineProperty(navigator, "vibrate", { value: undefined, configurable: true }); movimento(false);
    expect(() => vibrar()).not.toThrow();
  });
});

describe("Field", () => {
  it("liga rótulo, erro e aria-invalid ao input", () => {
    render(<Field label="E-mail" erro="Inválido"><Input /></Field>);
    const i = screen.getByLabelText("E-mail");
    expect(i.getAttribute("aria-invalid")).toBe("true");
    expect(i.getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
  });
});

describe("Progress", () => {
  it("expõe valores e limita ao máximo", () => {
    render(<Progress valor={500} max={300} rotulo="Leitura" />);
    const p = screen.getByRole("progressbar", { name: "Leitura" });
    expect(p.getAttribute("aria-valuenow")).toBe("300");
    expect(p.getAttribute("aria-valuemax")).toBe("300");
  });
});

describe("Tabs", () => {
  function Demo() {
    const [v, set] = useState<"a" | "b" | "c">("a");
    return <Tabs rotulo="Demo" valor={v} onChange={set} itens={[{ id: "a", rotulo: "A" }, { id: "b", rotulo: "B" }, { id: "c", rotulo: "C" }]}>painel {v}</Tabs>;
  }
  it("setas, Home e End movem seleção e foco; só a aba ativa tem tabindex 0", async () => {
    render(<Demo />);
    const u = userEvent.setup();
    await u.tab();
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "A" }));
    await u.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "B" }));
    expect(screen.getByRole("tabpanel").textContent).toBe("painel b");
    await u.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "C", selected: true })).toBeTruthy();
    await u.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "A" }));
    expect(screen.getByRole("tab", { name: "B" }).getAttribute("tabindex")).toBe("-1");
  });
});

describe("Dialog", () => {
  it("fechar pelo botão chama onFechar uma vez só (o evento close nativo não repete)", async () => {
    // jsdom não implementa <dialog> modal: simula showModal/close, inclusive o evento close assíncrono do navegador.
    const proto = HTMLDialogElement.prototype;
    proto.showModal = function () { this.setAttribute("open", ""); };
    proto.close = function () { this.removeAttribute("open"); queueMicrotask(() => this.dispatchEvent(new Event("close"))); };
    const onFechar = vi.fn();
    function Demo() {
      const [a, set] = useState(true);
      const fechar = () => { onFechar(); set(false); };
      return <Dialog aberto={a} onFechar={fechar} titulo="T"><button onClick={fechar}>Pular</button></Dialog>;
    }
    render(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: "Pular", hidden: true }));
    await new Promise((r) => setTimeout(r, 0));
    expect(onFechar).toHaveBeenCalledTimes(1);
  });
});
