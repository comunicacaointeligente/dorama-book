/* =========================================================
   entrada.js — tela de entrada por código. Cobre o app até a pessoa entrar.
   ========================================================= */
import { acessoEntrar, acessoAtual, acessoSair, acessoDoLink } from "../js/acesso.js";

let entradaAoEntrar = () => {};
const entradaEl = () => document.getElementById("entrada");

export function entradaMontar(onEntrar) {
  entradaAoEntrar = onEntrar;
  const el = entradaEl();
  el.innerHTML = `
    <main class="entrada-conteudo">
      <section class="entrada-lado">
        <div class="entrada-logo"><img src="assets/icons/icone-192.png" width="44" height="44" alt=""><span>dorama <b>book</b></span></div>
        <h1>Esse dorama eu já vi?</h1>
        <p>Mais de 900 doramas em português, com onde assistir no Brasil. Marque o que já viu, dê sua nota e monte suas listas.</p>
      </section>
      <section class="entrada-cartao" aria-label="Entrar no dorama book">
        <form class="entrada-form" novalidate>
          <label>Seu código de acesso
            <input name="codigo" placeholder="DOR-ABCD-2345" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="20" required></label>
          <p class="entrada-erro" role="alert"></p>
          <button class="entrada-botao" type="submit">Entrar</button>
          <p class="entrada-aviso">Você digita o código uma vez neste aparelho.</p>
        </form>
      </section>
    </main>`;
  el.addEventListener("submit", entradaEnviar);
  entradaDoLink();
  addEventListener("hashchange", entradaDoLink);
}

/* Quem chega pelo link pessoal encontra o código já preenchido. */
function entradaDoLink() {
  const codigo = acessoDoLink();
  if (!codigo) return;
  entradaEl().querySelector("[name=codigo]").value = codigo;
  entradaEl().querySelector(".entrada-aviso").textContent = "Seu código já está preenchido. Guarde: no iPhone, o ícone pede o código mais uma vez.";
}

function entradaMostrar(sim) {
  entradaEl().hidden = !sim;
  document.body.classList.toggle("sem-conta", sim);
}

/* Devolve o acesso já salvo neste aparelho, ou null (mostra a tela do código). */
export async function entradaVerificar() {
  const a = await acessoAtual().catch(() => null);
  entradaEl().classList.remove("conferindo");
  entradaMostrar(!a);
  return a;
}

export async function entradaSair() {
  await acessoSair();
  location.hash = "";
  location.reload();   // tira a lista da memória
}

async function entradaEnviar(e) {
  e.preventDefault();
  const form = e.target, erro = form.querySelector(".entrada-erro"), botao = form.querySelector(".entrada-botao");
  erro.textContent = ""; botao.disabled = true; botao.textContent = "Conferindo…";
  try {
    const r = await acessoEntrar(form.codigo.value);
    if (r.erro) { erro.textContent = r.erro; return; }
    form.reset();
    entradaMostrar(false);
    entradaAoEntrar(r);
  } catch {
    erro.textContent = "Não foi possível entrar agora. Tente de novo.";
  } finally {
    botao.disabled = false; botao.textContent = "Entrar";
  }
}
