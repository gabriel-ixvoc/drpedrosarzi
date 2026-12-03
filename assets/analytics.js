/* Google Analytics 4 com Consent Mode v2 e aviso de cookies (LGPD).
   Guia: docs/site.md, seção "Analytics e privacidade". Incluído em todas as páginas, logo depois do site.js (defer).
   1. Consentimento padrão negado para tudo ANTES de carregar o gtag.js.
   2. Aceitou: só analytics_storage vira 'granted'. Anúncios ficam sempre negados (o site não faz publicidade).
   3. A escolha fica no localStorage (ps-cookies) por 12 meses; depois o aviso volta.
   4. Qualquer [data-cookies-preferencias] (rodapé, /privacidade/, /links/) reabre o aviso. */
(function () {
  'use strict';
  var ID = 'G-DPLE45RG05';
  var CHAVE = 'ps-cookies';
  var VALIDADE = 365 * 24 * 60 * 60 * 1000;
  var script = document.currentScript;
  var RAIZ = script && script.src ? new URL('../', script.src).href : '/';

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  function ler() {
    try {
      var v = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (v && (v.escolha === 'aceito' || v.escolha === 'recusado') && Date.now() - (v.em || 0) < VALIDADE) return v.escolha;
    } catch (e) { /* localStorage bloqueado ou valor inválido: pergunta de novo */ }
    return null;
  }
  function gravar(escolha) {
    try { localStorage.setItem(CHAVE, JSON.stringify({ escolha: escolha, em: Date.now() })); } catch (e) { /* modo privado: vale só nesta página */ }
  }

  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    wait_for_update: 500
  });
  var escolha = ler();
  if (escolha === 'aceito') gtag('consent', 'update', { analytics_storage: 'granted' });
  gtag('js', new Date());
  /* sem Google Signals nem personalização de anúncios; cookie _ga com 13 meses (o padrão do Google é 2 anos),
     como diz a /privacidade/ */
  gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 60 * 60 * 24 * 395 });

  var tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(tag);

  /* Recusou depois de ter aceitado: apaga os cookies _ga deste domínio e dos domínios-pai. */
  function apagarCookiesGa() {
    var nomes = document.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); })
      .filter(function (n) { return /^_ga(_|$)/.test(n) || n === '_gid'; });
    var partes = location.hostname.split('.');
    var dominios = [''];
    for (var i = 0; i < partes.length - 1; i++) dominios.push('; domain=.' + partes.slice(i).join('.'));
    nomes.forEach(function (n) {
      dominios.forEach(function (d) { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d; });
    });
  }

  /* ---------- aviso ---------- */
  /* Pílula discreta: uma linha no computador e no tablet, duas no celular. Nunca cobre a linha do CFM
     (capa, rodapé, /links/) nem as chamadas da capa: enquanto estaria por cima delas, fica recolhida
     (.cookies--recolhido, fora do Tab) e aparece assim que a pessoa rola um pouco. Reaberta pelo
     "Preferências de cookies", aparece sempre (foi pedida). */
  var aviso, origem = null, forcado = false, quadro = 0;
  var raiz = document.documentElement;
  var EVITAR = '.id-medico, main .capa .acoes a, main .capa__texto .btn';

  function medir() {
    if (aviso && !aviso.hidden) raiz.style.setProperty('--cookies-h', Math.ceil(aviso.getBoundingClientRect().height) + 'px');
  }
  function cobre() {
    /* lugar de repouso: tira o deslocamento vertical do recolhido (e da transição em curso) */
    var r0 = aviso.getBoundingClientRect(), dy = 0;
    try { dy = new DOMMatrixReadOnly(getComputedStyle(aviso).transform).f || 0; } catch (e) {}
    var a = { left: r0.left, right: r0.right, top: r0.top - dy, bottom: r0.bottom - dy };
    var alvos = document.querySelectorAll(EVITAR);
    for (var i = 0; i < alvos.length; i++) {
      var el = alvos[i];
      if (el.closest('.gaveta, .cookies')) continue;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.right > a.left && r.left < a.right && r.bottom > a.top + 1 && r.top < a.bottom - 1) return true;
    }
    return false;
  }
  function posicionar() {
    quadro = 0;
    if (!aviso || aviso.hidden) return;
    var recolher = !forcado && cobre();
    if (recolher && aviso.contains(document.activeElement)) recolher = false; /* nunca some com o foco dentro */
    aviso.classList.toggle('cookies--recolhido', recolher);
    if (recolher) aviso.setAttribute('aria-hidden', 'true'); else aviso.removeAttribute('aria-hidden');
  }
  function agendar() { if (!quadro) quadro = requestAnimationFrame(posicionar); }

  function montar() {
    if (aviso) return aviso;
    aviso = document.createElement('section');
    aviso.className = 'cookies';
    aviso.id = 'avisoCookies';
    aviso.setAttribute('aria-labelledby', 'cookiesTexto');
    aviso.hidden = true;
    aviso.innerHTML =
      '<p class="cookies__texto" id="cookiesTexto">Usamos cookies para medir visitas.</p>' +
      '<div class="cookies__acoes">' +
        '<a class="cookies__link" href="' + RAIZ + 'privacidade/" aria-label="Política de privacidade">Política</a>' +
        '<button class="cookies__btn cookies__btn--recusar" type="button" data-cookies="recusado">Recusar</button>' +
        '<button class="cookies__btn cookies__btn--aceitar" type="button" data-cookies="aceito">Aceitar</button>' +
      '</div>';
    /* logo depois do "Pular para o conteúdo": o leitor de tela e o Tab encontram cedo */
    var pular = document.querySelector('body > .pular');
    if (pular) pular.after(aviso); else document.body.prepend(aviso);
    aviso.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cookies]');
      if (b) escolher(b.getAttribute('data-cookies'));
    });
    aviso.addEventListener('keydown', function (e) {
      /* Esc só fecha quando já existe uma escolha (aviso reaberto pelo rodapé) */
      if (e.key === 'Escape' && ler()) { e.preventDefault(); fechar(); }
    });
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(agendar);
    window.addEventListener('load', agendar);
    /* a abertura da capa mexe na posição da linha do CFM (transform): confere de novo quando termina */
    document.addEventListener('animationend', agendar, true);
    document.addEventListener('transitionend', agendar, true);
    setTimeout(agendar, 1000); setTimeout(agendar, 2500);
    if ('ResizeObserver' in window) new ResizeObserver(function () { medir(); agendar(); }).observe(aviso);
    return aviso;
  }

  function abrir(focar) {
    montar();
    forcado = !!focar;
    aviso.hidden = false;
    raiz.classList.add('cookies-aberto');
    medir();
    posicionar();
    if (focar) aviso.querySelector('.cookies__btn').focus({ preventScroll: true });
  }

  function fechar() {
    if (!aviso) return;
    var dentro = aviso.contains(document.activeElement);
    aviso.hidden = true;
    raiz.classList.remove('cookies-aberto');
    if (origem && document.contains(origem)) origem.focus({ preventScroll: true });
    else if (dentro) {
      var alvo = document.getElementById('conteudo') || document.querySelector('main') || document.body;
      if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
      alvo.focus({ preventScroll: true });
    }
    origem = null;
    forcado = false;
  }

  function escolher(v) {
    gravar(v);
    gtag('consent', 'update', { analytics_storage: v === 'aceito' ? 'granted' : 'denied' });
    if (v === 'recusado') apagarCookiesGa();
    document.documentElement.setAttribute('data-cookies', v);
    document.dispatchEvent(new CustomEvent('cookieschange', { detail: { escolha: v } }));
    fechar();
  }

  if (escolha) raiz.setAttribute('data-cookies', escolha);
  else abrir(false);

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cookies-preferencias]');
    if (!b) return;
    e.preventDefault();
    origem = b;
    abrir(true);
  });

  /* para testes e para o console: PS.cookies.estado(), PS.cookies.abrir() */
  window.PS = window.PS || {};
  window.PS.cookies = {
    estado: ler,
    abrir: function () { abrir(true); },
    escolher: escolher
  };
})();
