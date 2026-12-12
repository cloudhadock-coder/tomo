export const contarNaoLidas = (itens: { lida: boolean }[]) => itens.filter((i) => !i.lida).length;

/** "Fantasia, romance," -> ["Fantasia", "romance"] */
// shortcut: separa por vírgula, então "Sobrenome, Nome" vira dois; trocar por campo de itens se incomodar
export const separarLista = (texto: string) => [...new Set(texto.split(",").map((t) => t.trim()).filter(Boolean))];
