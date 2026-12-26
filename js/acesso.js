/* =========================================================
   acesso.js — entrada por CÓDIGO (DOR-XXXX-XXXX).
   A lista de doramas nunca fica aberta no site. Dois modos:
   • SERVIDOR: ACESSO.url preenchida; o servidor confere o código e entrega a lista.
   • TESTE: a lista está em acervo.bin, cifrada (AES-256-GCM); só um código válido abre.
   Depois de entrar, a lista fica guardada no aparelho para abrir sem internet.
   ========================================================= */
import { ACESSO } from "./config.js";

const ACESSO_LS = "dramabook_acesso_v1";
const ACESSO_CACHE = "dorama-catalogo-v1";
const ACESSO_CHAVE = "./catalogo-guardado.json";
const ACESSO_ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const acessoModo = () => (ACESSO.url ? "servidor" : "teste");

/* Aceita minúscula, sem traço e com espaço: "dor abcd 2345" → "DOR-ABCD-2345". */
export function acessoNormalizar(txt) {
  const s = String(txt || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const corpo = s.startsWith("DOR") && s.length === 11 ? s.slice(3) : s;
  if (corpo.length !== 8 || [...corpo].some((c) => !ACESSO_ALFABETO.includes(c))) return "";
  return `DOR-${corpo.slice(0, 4)}-${corpo.slice(4)}`;
}

/* Link pessoal: .../dorama-book/#codigo=DOR-XXXX-XXXX (o que vem depois do # não vai para o servidor). */
export const acessoDoLink = () => acessoNormalizar((/[#&]codigo=([^&]+)/.exec(location.hash) || [])[1]);

const acessoLer = () => { try { return JSON.parse(localStorage.getItem(ACESSO_LS)); } catch { return null; } };
const acessoGravar = (v) => { try { localStorage.setItem(ACESSO_LS, JSON.stringify(v)); } catch { /* bloqueado */ } };

async function acessoGuardarLista(lista) {
  try { const c = await caches.open(ACESSO_CACHE); await c.put(ACESSO_CHAVE, new Response(JSON.stringify(lista))); } catch { /* sem espaço */ }
}
async function acessoListaGuardada() {
  try { const c = await caches.open(ACESSO_CACHE); const r = await c.match(ACESSO_CHAVE); return r ? await r.json() : null; } catch { return null; }
}

/* acervo.bin = [4 bytes: tamanho do cabeçalho][cabeçalho JSON][iv 12][lista cifrada].
   Cada código abre a sua cópia da chave da lista; assim dá para desligar um só. */
const acessoB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function acessoAbrirCifrado(codigo) {
  const r = await fetch("acervo.bin", { cache: "no-cache" });
  if (!r.ok) throw new Error("rede");
  const b = new Uint8Array(await r.arrayBuffer());
  const fim = 4 + new DataView(b.buffer).getUint32(0);
  const cab = JSON.parse(new TextDecoder().decode(b.slice(4, fim)));
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(codigo), "PBKDF2", false, ["deriveKey"]);
  const minha = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: acessoB64(cab.sal), iterations: 600000 },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  let crua = null;
  for (const k of cab.chaves) {
    try { crua = await crypto.subtle.decrypt({ name: "AES-GCM", iv: acessoB64(k.iv) }, minha, acessoB64(k.c)); break; } catch { /* não é a deste código */ }
  }
  if (!crua) return { negado: true };
  const chave = await crypto.subtle.importKey("raw", crua, "AES-GCM", false, ["decrypt"]);
  const claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(fim, fim + 12) }, chave, b.slice(fim + 12));
  const fluxo = new Blob([claro]).stream().pipeThrough(new DecompressionStream("gzip"));
  return { lista: await new Response(fluxo).json() };
}

async function acessoPedirServidor(codigo) {
  const r = await fetch(ACESSO.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "entrar", codigo }) });
  if (r.status === 401 || r.status === 403) return { negado: true };
  if (r.status === 429) return { erro: "Muitas tentativas. Espere alguns minutos e tente de novo." };
  if (!r.ok) throw new Error("rede");
  const j = await r.json();
  return { lista: j.lista, nome: j.nome };
}

const acessoConferir = (codigo) => (acessoModo() === "servidor" ? acessoPedirServidor(codigo) : acessoAbrirCifrado(codigo));

export async function acessoEntrar(texto) {
  const codigo = acessoNormalizar(texto);
  if (!codigo) return { erro: "Confira o código. Ele tem este formato: DOR-ABCD-2345." };
  let r;
  try { r = await acessoConferir(codigo); }
  catch { return { erro: "Não conseguimos conferir o código. Veja a internet e tente de novo." }; }
  if (r.erro) return r;
  if (r.negado) return { erro: "Não encontramos esse código. Confira e digite de novo." };
  acessoGravar({ codigo, nome: r.nome || "", conferido: Date.now() });
  await acessoGuardarLista(r.lista);
  return { lista: r.lista, nome: r.nome || "" };
}

/* Ao abrir o aplicativo: usa a internet para renovar; sem internet, a lista guardada. */
export async function acessoAtual() {
  const s = acessoLer();
  if (!s?.codigo) return null;
  try {
    const r = await acessoConferir(s.codigo);
    if (r.negado) { await acessoSair(); return null; }
    if (r.lista) {
      acessoGravar({ ...s, nome: r.nome || s.nome || "", conferido: Date.now() });
      await acessoGuardarLista(r.lista);
      return { lista: r.lista, nome: r.nome || s.nome || "" };
    }
  } catch { /* sem internet: segue com o que está guardado */ }
  const dias = (Date.now() - (s.conferido || 0)) / 864e5;
  const lista = dias <= ACESSO.diasSemInternet ? await acessoListaGuardada() : null;
  return lista ? { lista, nome: s.nome || "", offline: true } : null;
}

/* Sai deste aparelho. Favoritos, notas e listas pessoais continuam guardados. */
export async function acessoSair() {
  try { localStorage.removeItem(ACESSO_LS); await caches.delete(ACESSO_CACHE); } catch { /* ok */ }
}
