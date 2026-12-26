/* =========================================================
   components/hero.js — banner giratório "Destaques de hoje"
   Foto nítida que se dissolve no fundo; texto ao lado (computador) ou abaixo (celular).
   Desliza com o dedo, gira sozinho e para quando a pessoa mexe.
   ========================================================= */
import { resolveBackdrop, fmtNota, getNota, streamingList, inList } from "../js/store.js";
import { ehStreaming } from "../js/plataformas.js";
import { statusHTML } from "./card.js";

const HERO_TEMPO = 7000;
let heroRelogio = 0;

function heroQuadro(d, i, total) {
  const onde = streamingList(d).filter(ehStreaming).slice(0, 2).join(" e ");
  const nota = getNota(d);
  return `
  <article class="hero-quadro" aria-roledescription="quadro" aria-label="${i + 1} de ${total}: ${d.titulo}">
    <div class="hero-foto"><img src="${resolveBackdrop(d)}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} draggable="false"></div>
    <div class="hero-text">
      <h2 class="hero-title">${d.titulo_br || d.titulo}</h2>
      ${d.titulo_br && d.titulo_br !== d.titulo ? `<p class="hero-orig">${d.titulo}</p>` : ""}
      <p class="hero-meta">
        ${nota > 0 ? `<span>★ ${fmtNota(nota)}</span>` : ""}${d.ano ? `<span>${d.ano}</span>` : ""}
        ${onde ? `<span>${onde}</span>` : ""}${d.dublado ? "<span>Dublado</span>" : ""}
      </p>
      <p class="hero-syn">${d.sinopse || ""}</p>
      <div class="hero-status" data-id="${d.id}">${statusHTML(d.id)}</div>
      <div class="hero-actions">
        <button class="chip-btn" data-open="${d.id}">Ver ficha</button>
        <button class="chip-btn ghost" data-qa="quero" data-id="${d.id}" aria-pressed="${inList("quero", d.id)}">${inList("quero", d.id) ? "✓ Na sua lista" : "Quero assistir"}</button>
      </div>
    </div>
  </article>`;
}

export function renderHero(lista) {
  const hero = document.getElementById("hero");
  clearInterval(heroRelogio);
  if (!hero) return;
  const itens = (lista || []).filter((d) => d && resolveBackdrop(d));
  hero.hidden = !itens.length;
  if (!itens.length) return;

  hero.setAttribute("aria-roledescription", "carrossel");
  hero.setAttribute("aria-label", "Destaques de hoje");
  hero.innerHTML = `
    <div class="hero-trilho">${itens.map((d, i) => heroQuadro(d, i, itens.length)).join("")}</div>
    <div class="hero-pontos">${itens.map((d, i) => `<button type="button" aria-label="Ver destaque ${i + 1}: ${d.titulo}"></button>`).join("")}</div>`;

  const trilho = hero.querySelector(".hero-trilho");
  const quadros = [...trilho.children], pontos = [...hero.querySelectorAll(".hero-pontos button")];
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let atual = 0;
  const marcar = () => {
    atual = Math.max(0, Math.min(itens.length - 1, Math.round(trilho.scrollLeft / (trilho.clientWidth || 1))));
    pontos.forEach((p, i) => p.setAttribute("aria-current", i === atual));
    quadros.forEach((q, i) => (q.inert = i !== atual));   // Tab não entra em quadro escondido
  };
  const irPara = (i) => trilho.scrollTo({ left: i * trilho.clientWidth, behavior: calmo ? "auto" : "smooth" });
  const parar = () => clearInterval(heroRelogio);

  trilho.addEventListener("scroll", marcar, { passive: true });
  pontos.forEach((p, i) => p.addEventListener("click", () => { parar(); irPara(i); }));
  hero.onpointerdown = parar;
  hero.onfocusin = parar;
  hero.onwheel = parar;
  marcar();

  /* Foto que não abre: o quadro segue só com o texto, sem buraco. */
  hero.querySelectorAll(".hero-foto img").forEach((img) =>
    img.addEventListener("error", () => img.closest(".hero-quadro").classList.add("sem-foto"), { once: true }));

  if (calmo || itens.length < 2) return;
  heroRelogio = setInterval(() => {
    if (document.hidden || hero.hidden || hero.matches(":hover") || !document.getElementById("modal").hidden) return;
    irPara((atual + 1) % itens.length);
  }, HERO_TEMPO);
}
