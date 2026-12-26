/* =========================================================
   instalar.js — convite para pôr o ícone na tela do celular.
   Android/Chrome: botão Instalar. iPhone: passo a passo do Safari.
   ========================================================= */
const INSTALAR_LS = "dramabook_instalar_adiar";
const INSTALAR_DIAS = 14;

export function instalarLigar() {
  const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (instalado) return;
  try { const t = +localStorage.getItem(INSTALAR_LS) || 0; if (t && Date.now() - t < INSTALAR_DIAS * 864e5) return; } catch { /* ok */ }
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua);
  const android = /Android/.test(ua);
  const embutido = /; wv\)|FBAN|FBAV|Instagram|WhatsApp|Line\//.test(ua);
  const safari = ios && !embutido && !/CriOS|FxiOS|EdgiOS/.test(ua);
  let convite = null;

  const barra = document.createElement("div");
  barra.className = "instalar"; barra.hidden = true;
  barra.innerHTML = `<img src="assets/icons/icone-192.png" width="44" height="44" alt="">
    <div class="instalar-txt"><b>dorama book no seu celular</b><span></span></div>
    <button class="instalar-ok" type="button">Instalar</button>
    <button class="instalar-x" type="button" aria-label="Agora não">✕</button>
    <ol class="instalar-passos" hidden></ol>`;
  document.body.appendChild(barra);
  const sub = barra.querySelector("span"), ok = barra.querySelector(".instalar-ok"), passos = barra.querySelector(".instalar-passos");
  const mostrar = (texto, botao) => { sub.textContent = texto; ok.hidden = !botao; ok.textContent = botao || ""; barra.hidden = false; };

  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); convite = e; passos.hidden = true; mostrar("Abra com um toque.", "Instalar"); });
  addEventListener("appinstalled", () => { barra.hidden = true; });
  barra.querySelector(".instalar-x").addEventListener("click", () => {
    barra.hidden = true; try { localStorage.setItem(INSTALAR_LS, String(Date.now())); } catch { /* ok */ }
  });
  ok.addEventListener("click", async () => {
    if (convite) { convite.prompt(); await convite.userChoice; convite = null; barra.hidden = true; return; }
    passos.innerHTML = ios
      ? "<li>Toque em <b>Compartilhar</b> no Safari.</li><li>Toque em <b>Adicionar à Tela de Início</b>.</li><li>Toque em <b>Adicionar</b> e abra pelo ícone.</li>"
      : "<li>Toque no <b>menu do navegador</b> (três pontinhos).</li><li>Toque em <b>Adicionar à tela inicial</b> ou <b>Instalar aplicativo</b>.</li><li>Confirme e abra pelo ícone.</li>";
    passos.hidden = !passos.hidden;
  });
  if (ios) setTimeout(() => (safari ? mostrar("São três toques no Safari.", "Ver como") : mostrar("Para instalar, abra este endereço no Safari.")), 1500);
  if (android) setTimeout(() => { if (!convite) embutido ? mostrar("Para instalar, abra este endereço no Chrome.") : mostrar("Pelo menu do navegador.", "Ver como"); }, 3500);
}
