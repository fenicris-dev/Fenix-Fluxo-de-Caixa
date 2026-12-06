
/* ===== Base da interface: estado, formatação, modais, formulários, navegação ===== */
var F = window.FinCore;
var VERSAO = '1.7';
var CHAVE = 'fenix-controle-financeiro:dados:v1';
var E = null;            // estado dos dados
var OCULTAR = false;     // privacidade: valores ocultos
var LOCK_OK = false;
var dirty = false;       // formulário da tela com dados não salvos
var modalSujo = false, modalCfg = null;
var ACOES = {}, TELAS = {}, POS = {};
var UI = { tela: 'resumo', p: {}, ab: {}, mesDeb: null, mesCre: null, mesFluxo: null, mesComp: null,
  fluxoTab: 'cal', fluxoGran: 'dia', ano: null, fDeb: {}, fCre: {}, fLista: null, fExt: null, cartaoAvisado: false };
var storageOk = true;

function hoje() { return F.hojeLocal(); }
function qs(s, r) { return (r || document).querySelector(s); }
function qsa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function dp(o) { return ' data-p="' + esc(JSON.stringify(o)) + '"'; }
function pj(t) { try { return t && t.dataset.p ? JSON.parse(t.dataset.p) : {}; } catch (x) { return {}; } }

/* ---------- Persistência ---------- */
function carregar() {
  try {
    var t = localStorage.getItem(CHAVE);
    if (t) { E = F.migrar(JSON.parse(t)); }
  } catch (x) { storageOk = false; E = null; }
  if (!E) { E = F.estadoNovo(hoje()); }
  E.perfil = E.perfil || { nome: '' };
  try { OCULTAR = localStorage.getItem(CHAVE + ':ocultar') === '1'; } catch (x) {}
}
function salvar() {
  if (typeof nvSomenteLeitura === 'function' && nvSomenteLeitura()) { nvReverter(); return; }
  try { localStorage.setItem(CHAVE, JSON.stringify(E)); storageOk = true; }
  catch (x) { storageOk = false; toast('Não foi possível salvar neste aparelho. Exporte um backup em Configurações.', 'erro'); }
  if (typeof nvEmpurrar === 'function') nvEmpurrar();
}
function salvarOcultar() { try { localStorage.setItem(CHAVE + ':ocultar', OCULTAR ? '1' : '0'); } catch (x) {} }

/* ---------- Formatação (respeita a privacidade) ---------- */
function R(c) { return OCULTAR ? 'R$ •••••' : F.brl(c); }
function RS(c) { return OCULTAR ? '•••••' : F.brl(c, true); }
function P(p) { return OCULTAR ? '••%' : String(p == null ? 0 : p).replace('.', ',') + '%'; }
function compacto(c) {
  if (OCULTAR) return '•••';
  var a = Math.abs(c) / 100, s;
  if (a >= 1e6) s = (a / 1e6).toFixed(1).replace('.', ',') + 'M';
  else if (a >= 1e4) s = Math.round(a / 1000) + 'k';
  else if (a >= 1000) s = (a / 1000).toFixed(1).replace('.', ',') + 'k';
  else s = String(Math.round(a));
  return (c < 0 ? '-' : '') + s;
}
function D(iso) { return F.brData(iso); }
function dd(iso) { return F.brData(iso).slice(0, 5); }
function plural(n, s, p) { return n + ' ' + (n === 1 ? s : p); }
function iniciais(nome) {
  var p = String(nome || '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  return (p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase();
}

/* ---------- Ícones lineares ---------- */
var ICS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.5 7.6A17 17 0 0 0 2 12s3.5 6 10 6a9.7 9.7 0 0 0 4-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  debito: '<circle cx="12" cy="12" r="9"/><path d="M8 8l8 8M16 9v7H9"/>',
  credito: '<circle cx="12" cy="12" r="9"/><path d="M8 16l8-8M9 8h7v7"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  extrato: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  pasta: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  pie: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  chevL: '<path d="M15 5l-7 7 7 7"/>', chevR: '<path d="M9 5l7 7-7 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1"/>',
  printer: '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7"/>',
  pessoas: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c3 .2 5 2.3 5 5.8"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'
};
function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (ICS[n] || '') + '</svg>'; }

/* ---------- Mensagens ---------- */
function toast(msg, tipo) {
  var box = qs('#toast'), d = document.createElement('div');
  if (tipo) d.className = tipo; d.textContent = msg; box.appendChild(d);
  setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, tipo === 'erro' ? 5200 : 3000);
}

/* ---------- Modais ---------- */
function abrirModal(o) {
  modalSujo = false; modalCfg = o;
  qs('#modal').innerHTML =
    '<div class="modal-bg" data-act="mbg"><div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(o.titulo) + '">' +
    '<header><h2>' + esc(o.titulo) + '</h2><button class="ib" data-act="mfechar" aria-label="Fechar">' + ic('x') + '</button></header>' +
    '<div class="mc"' + (o.rastrear ? ' data-sujo="1"' : '') + '>' + o.corpo + '</div>' +
    (o.rodape ? '<footer>' + o.rodape + '</footer>' : '') + '</div></div>';
  var mc = qs('#modal .mc'), alvo = qs('input:not([type=hidden]):not([type=date]),select,textarea', mc);
  if (alvo && o.foco !== false) setTimeout(function () { try { alvo.focus(); } catch (x) {} }, 40);
  if (o.pos) o.pos();
}
function fecharModal(force) {
  if (!qs('#modal .modal')) return;
  if (!force && modalSujo && modalCfg && modalCfg.rastrear) {
    confirmar('Sair sem salvar? O que você digitou será perdido.', function () { fecharModal(true); }, { ok: 'Sair', cancel: 'Continuar editando' });
    return;
  }
  qs('#modal').innerHTML = ''; modalSujo = false; var c = modalCfg; modalCfg = null;
  if (c && c.aoFechar) c.aoFechar();
}
function modalAberto() { return !!qs('#modal .modal'); }

function dlgFechar() { qs('#dlg').innerHTML = ''; }
function confirmar(msg, onOk, o) {
  o = o || {};
  qs('#dlg').innerHTML = '<div class="modal-bg"><div class="modal" role="alertdialog" aria-modal="true"><header><h2>' + esc(o.titulo || 'Confirmar') + '</h2></header>' +
    '<div class="mc"><p style="margin:4px 0">' + (o.html ? msg : esc(msg)) + '</p></div>' +
    '<footer><button class="btn sec2" data-act="dlgNao">' + esc(o.cancel || 'Cancelar') + '</button><button class="btn' + (o.perigo ? ' perigo' : '') + '" data-act="dlgSim">' + esc(o.ok || 'Confirmar') + '</button></footer></div></div>';
  ACOES._dlgOk = onOk; ACOES._dlgNao = o.aoCancelar || null;
  var b = qs('#dlg [data-act=dlgNao]'); if (b) b.focus();
}
ACOES.dlgSim = function () { var f = ACOES._dlgOk; dlgFechar(); if (f) f(); };
ACOES.dlgNao = function () { var f = ACOES._dlgNao; dlgFechar(); if (f) f(); };
// ação destrutiva: exige digitar uma palavra
function confirmarPalavra(msg, palavra, onOk, rotulo) {
  qs('#dlg').innerHTML = '<div class="modal-bg"><div class="modal" role="alertdialog" aria-modal="true"><header><h2>Ação sem volta</h2></header>' +
    '<div class="mc"><p style="margin:4px 0 10px">' + esc(msg) + '</p><label class="f"><span>Digite <b>' + esc(palavra) + '</b> para liberar o botão</span>' +
    '<input type="text" id="palavraConf" autocomplete="off" autocapitalize="characters"></label></div>' +
    '<footer><button class="btn sec2" data-act="dlgNao">Cancelar</button><button class="btn perigo" id="btnPalavra" data-act="dlgSim" disabled>' + esc(rotulo || 'Confirmar') + '</button></footer></div></div>';
  ACOES._dlgOk = onOk; ACOES._dlgNao = null; ACOES._palavra = palavra;
  var i = qs('#palavraConf'); if (i) i.focus();
}

/* ---------- Campos de formulário ---------- */
function fCampo(id, rotulo, valor, o) {
  o = o || {};
  return '<label class="f"' + (o.cls ? ' ' + o.cls : '') + '><span>' + rotulo + '</span><input type="' + (o.tipo || 'text') + '" id="' + id + '" value="' + esc(valor == null ? '' : valor) + '"' +
    (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.lista ? ' list="' + o.lista + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') +
    (o.attrs ? ' ' + o.attrs : '') + ' autocomplete="off">' + (o.dica ? '<small>' + o.dica + '</small>' : '') + '</label>';
}
function fMoeda(id, rotulo, cents, o) {
  o = o || {};
  return '<label class="f"><span>' + rotulo + '</span><input type="text" id="' + id + '" inputmode="numeric" data-mask="moeda" autocomplete="off" placeholder="R$ 0,00"' + (o.attrs ? ' ' + o.attrs : '') + ' value="' +
    (cents ? 'R$ ' + F.brl(cents, true) : '') + '">' + (o.dica ? '<small>' + o.dica + '</small>' : '') + '</label>';
}
function fData(id, rotulo, iso, o) {
  o = o || {};
  return '<label class="f"><span>' + rotulo + '</span><span class="dt" style="display:flex;position:relative;font-weight:400;margin:0">' +
    '<input type="text" id="' + id + '" inputmode="numeric" data-mask="data" placeholder="dd/mm/aaaa" maxlength="10" autocomplete="off"' + (o.attrs ? ' ' + o.attrs : '') + ' value="' + (iso ? D(iso) : '') + '">' +
    '<button type="button" class="ib" data-act="datepick" data-for="' + id + '" aria-label="Abrir calendário">' + ic('cal') + '</button>' +
    '<input type="date" tabindex="-1" aria-hidden="true" data-dfor="' + id + '"></span>' + (o.dica ? '<small>' + o.dica + '</small>' : '') + '</label>';
}
function fSel(id, rotulo, opcoes, sel, o) {
  o = o || {};
  var h = '<label class="f"><span>' + rotulo + '</span><select id="' + id + '"' + (o.attrs ? ' ' + o.attrs : '') + '>';
  opcoes.forEach(function (x) { h += '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(sel) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; });
  return h + '</select>' + (o.dica ? '<small>' + o.dica + '</small>' : '') + '</label>';
}
function listaOpc(lista, vazio) {
  var r = vazio != null ? [['', vazio]] : [];
  (lista || []).forEach(function (x) { r.push([x.id, x.nome]); });
  return r;
}
function radios(nome, itens, sel, attrs) {
  var h = '<div class="radios" role="radiogroup">';
  itens.forEach(function (x) { h += '<label><input type="radio" name="' + nome + '" value="' + esc(x[0]) + '"' + (String(x[0]) === String(sel) ? ' checked' : '') + (attrs ? ' ' + attrs : '') + '> ' + esc(x[1]) + '</label>'; });
  return h + '</div>';
}
function rv(nome) { var e = qs('input[name=' + nome + ']:checked'); return e ? e.value : ''; }
function v(id) { var e = document.getElementById(id); return e ? String(e.value).trim() : ''; }
function vMoeda(id) { return F.parseBRL(v(id)); }
function vData(id) { return F.brDataParse(v(id)); }
function setV(id, val) { var e = document.getElementById(id); if (e) e.value = val; }
function acc(k, titulo, corpo) {
  return '<details class="acc" data-k="' + k + '"' + (UI.ab[k] ? ' open' : '') + '><summary>' + titulo + '</summary><div class="ac">' + corpo + '</div></details>';
}
function msgErro(el, texto) { var m = qs('.msg.erro', el); if (!m) { m = document.createElement('div'); m.className = 'msg erro'; m.setAttribute('role', 'alert'); el.insertBefore(m, el.firstChild); } m.textContent = texto; if (m.scrollIntoView) m.scrollIntoView({ block: 'nearest' }); }

/* ---------- Cadastros: nomes ---------- */
function nomeDe(lista, id) { var l = lista || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].nome; return ''; }
function catNome(id) { return nomeDe(E.cadastros.categoriasDebito, id) || nomeDe(E.cadastros.categoriasCredito, id) || ''; }
function locNome(id) { return nomeDe(E.cadastros.localizacoes, id); }
function cartaoNome(id) { return nomeDe(E.cadastros.cartoes, id); }
function instNome(id) { return nomeDe(E.cadastros.instituicoes, id); }
function catDeb(id) { var l = E.cadastros.categoriasDebito; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
function novoId(p) { return F.uid(p); }
function garantirInst(nome) {
  nome = String(nome || '').trim(); if (!nome) return '';
  var l = E.cadastros.instituicoes, i;
  for (i = 0; i < l.length; i++) if (l[i].nome.toLowerCase() === nome.toLowerCase()) return l[i].id;
  var n = { id: novoId('in'), nome: nome }; l.push(n); return n.id;
}

/* ---------- Máscaras e seletor de data ---------- */
document.addEventListener('input', function (ev) {
  var t = ev.target, m = t.dataset && t.dataset.mask;
  if (m === 'moeda') { var d = t.value.replace(/\D/g, ''); t.value = d ? 'R$ ' + F.mascaraMoeda(d) : ''; }
  else if (m === 'data') {
    var q = t.value.replace(/\D/g, '').slice(0, 8), s = q;
    if (q.length > 4) s = q.slice(0, 2) + '/' + q.slice(2, 4) + '/' + q.slice(4); else if (q.length > 2) s = q.slice(0, 2) + '/' + q.slice(2);
    t.value = s;
  } else if (m === 'inteiro') { t.value = t.value.replace(/\D/g, '').slice(0, 3); }
  if (t.closest) {
    if (t.closest('#modal .mc[data-sujo]')) modalSujo = true;
    else if (t.closest('[data-sujo]') && !t.closest('#modal')) dirty = true;
  }
  if (t.dataset && t.dataset.chg && t.type === 'text' && ACOES[t.dataset.chg]) ACOES[t.dataset.chg](t, ev);
  if (t.id === 'palavraConf') { var b = qs('#btnPalavra'); if (b) b.disabled = t.value.trim().toUpperCase() !== ACOES._palavra; }
}, true);
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.type === 'date' && t.dataset.dfor) { var al = document.getElementById(t.dataset.dfor); if (al && t.value) { al.value = D(t.value); al.dispatchEvent(new Event('input', { bubbles: true })); } }
  if (t.closest && t.closest('[data-sujo]')) { if (t.closest('#modal')) modalSujo = true; else dirty = true; }
  if (t.dataset && t.dataset.chg && ACOES[t.dataset.chg]) ACOES[t.dataset.chg](t, ev);
});
ACOES.datepick = function (b) {
  var txt = document.getElementById(b.dataset.for), dt = qs('input[type=date][data-dfor=' + b.dataset.for + ']');
  if (!dt) return; var iso = F.brDataParse(txt.value); dt.value = iso || '';
  try { if (dt.showPicker) dt.showPicker(); else dt.click(); } catch (x) { try { dt.click(); } catch (y) {} }
};
document.addEventListener('toggle', function (ev) {
  var d = ev.target; if (d && d.tagName === 'DETAILS' && d.dataset.k) UI.ab[d.dataset.k] = d.open;
}, true);

/* ---------- Imagem de comprovante (reduzida) ---------- */
function lerComprovante(file, cb) {
  if (!file) return cb('');
  if (!/^image\//.test(file.type)) { toast('Anexe uma imagem (foto ou print do comprovante).', 'erro'); return cb(''); }
  var fr = new FileReader();
  fr.onload = function () {
    var im = new Image();
    im.onload = function () {
      var max = 900, k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      cb(c.toDataURL('image/jpeg', 0.6));
    };
    im.onerror = function () { toast('Não foi possível ler a imagem.', 'erro'); cb(''); };
    im.src = fr.result;
  };
  fr.onerror = function () { cb(''); };
  fr.readAsDataURL(file);
}

/* ---------- Download de arquivos ---------- */
function baixar(nome, conteudo, tipo) {
  var b = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo || 'text/plain;charset=utf-8' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 800);
}

/* ---------- Navegação e shell ---------- */
var MENU = [
  ['resumo', 'Resumo do dia', 'home'], ['deb', 'Dashboard — Débitos', 'debito'], ['cre', 'Dashboard — Créditos', 'credito'],
  ['fluxo', 'Fluxo de Caixa', 'calendario'], ['contas', 'Contas', 'wallet'], ['faturas', 'Faturas do cartão', 'card'], ['acordos', 'Dívidas e acordos', 'pessoas'], ['lancD', 'Lançar Débito', 'mais'], ['lancC', 'Lançar Crédito', 'mais'],
  ['lista', 'Lançamentos', 'lista'], ['extrato', 'Extratos', 'extrato'], ['importar', 'Importar extrato', 'download'], ['comp', 'Comprometimento', 'pie'],
  ['cad', 'Cadastros', 'pasta'], ['config', 'Configurações', 'gear'], ['sobre', 'Sobre e Ajuda', 'info']
];
function tituloTela(t) { if (t === 'fatura') return 'Fatura do cartão'; if (t === 'acordo') return 'Acordo'; if (t === 'acordoNovo') return 'Novo acordo'; for (var i = 0; i < MENU.length; i++) if (MENU[i][0] === t) return MENU[i][1]; return 'Fluxo de Caixa'; }

function navegar(tela, params, force) {
  if (!force && dirty) {
    confirmar('Sair sem salvar? O que você digitou será perdido.', function () { dirty = false; navegar(tela, params, true); }, { ok: 'Sair', cancel: 'Continuar editando' });
    return;
  }
  fecharGaveta();
  if (modalAberto()) { qs('#modal').innerHTML = ''; modalSujo = false; modalCfg = null; }
  var mudou = tela !== UI.tela;
  UI.tela = tela; UI.p = params || {}; dirty = false;
  if (mudou) UI.ab = {};
  try { history.pushState({ t: tela }, '', '#' + tela); } catch (x) {}
  render(); window.scrollTo(0, 0);
  var m = qs('#main'); if (m) m.focus({ preventScroll: true });
}
window.addEventListener('popstate', function (ev) {
  // voltou até o marcador inicial: pergunta antes de sair do app (regra 71)
  if (ev && ev.state && ev.state.raiz) {
    try { history.pushState({ t: UI.tela }, '', '#' + UI.tela); } catch (x) {}
    confirmar('Deseja sair do aplicativo? O que não foi salvo será perdido.', function () { sairApp(); }, { ok: 'Sair', cancel: 'Ficar', titulo: 'Sair do Fluxo de Caixa' });
    return;
  }
  // com uma janela aberta, "voltar" fecha a janela (perguntando se há dados digitados)
  if (modalAberto()) { try { history.pushState({ t: UI.tela }, '', '#' + UI.tela); } catch (x) {} fecharModal(); return; }
  var t = (location.hash || '#resumo').slice(1); if (!TELAS[t]) t = 'resumo';
  if (dirty) {
    try { history.pushState({ t: UI.tela }, '', '#' + UI.tela); } catch (x) {}
    confirmar('Sair sem salvar? O que você digitou será perdido.', function () { dirty = false; UI.tela = t; UI.p = {}; render(); }, { ok: 'Sair', cancel: 'Continuar editando' });
    return;
  }
  UI.tela = t; UI.p = {}; render();
});
window.addEventListener('beforeunload', function (ev) { if (dirty) { ev.preventDefault(); ev.returnValue = ''; } });

function htmlSaldos() {
  var h = hoje(), S = F.saldos(E, h), fim = F.fimMes(F.mesDe(h)), s = F.serieDiaria(E, h, fim), proj = s[fim] ? s[fim].saldoProjetado : S.realizado;
  return '<button class="sld real' + (S.realizado < 0 ? ' neg' : '') + '" data-act="nav" data-t="fluxo" aria-label="Saldo realizado"><small>Saldo realizado</small><b>' + R(S.realizado) + '</b><em>Dinheiro disponível</em></button>' +
    '<button class="sld proj' + (proj < 0 ? ' neg' : '') + '" data-act="nav" data-t="fluxo" aria-label="Saldo projetado"><small>Saldo projetado</small><b>' + R(proj) + '</b><em>Estimativa até ' + dd(fim) + '</em></button>';
}
function htmlNav() {
  return MENU.map(function (m) { return '<button data-act="nav" data-t="' + m[0] + '"' + (UI.tela === m[0] ? ' class="on" aria-current="page"' : '') + '>' + ic(m[2]) + '<span>' + m[1] + '</span></button>'; }).join('');
}
function htmlTabbar() {
  function tb(t, n, i) { return '<button data-act="nav" data-t="' + t + '"' + (UI.tela === t ? ' class="on"' : '') + '>' + ic(i) + '<span>' + n + '</span></button>'; }
  return tb('resumo', 'Resumo', 'home') + tb('deb', 'Débitos', 'debito') +
    '<button class="central" data-act="novo" aria-label="Novo lançamento"><span class="bola">' + ic('mais') + '</span></button>' +
    tb('fluxo', 'Fluxo', 'calendario') + '<button data-act="gaveta"' + (['cre', 'lista', 'extrato', 'comp', 'cad', 'config', 'sobre', 'lancD', 'lancC', 'contas', 'faturas', 'fatura', 'acordos', 'acordo', 'acordoNovo', 'importar'].indexOf(UI.tela) >= 0 ? ' class="on"' : '') + '>' + ic('menu') + '<span>Mais</span></button>';
}
function renderShell() {
  qs('#nav').innerHTML = htmlNav(); qs('#tabbar').innerHTML = htmlTabbar(); qs('#saldos').innerHTML = htmlSaldos();
  qs('#titulo').textContent = tituloTela(UI.tela);
  qs('#btnMenu').innerHTML = ic('menu'); qs('#btnOcultar').innerHTML = ic(OCULTAR ? 'eyeoff' : 'eye');
  qs('#btnOcultar').setAttribute('aria-pressed', OCULTAR ? 'true' : 'false');
  var n = 0; try { n = F.alertas(E, hoje()).length; } catch (x) {}
  qs('#btnAlertas').innerHTML = ic('bell') + (n ? '<span class="badge">' + n + '</span>' : '');
  qs('#avatar').textContent = iniciais(E.perfil && E.perfil.nome);
  qs('#ano').textContent = new Date().getFullYear();
  atualizarRede();
}
var IDXF = {};
function render(manterRolagem) {
  var y = window.scrollY, t = TELAS[UI.tela] || TELAS.resumo;
  IDXF = F.indiceFaturas(E);
  renderShell();
  qs('#main').innerHTML = t(UI.p || {});
  if (POS[UI.tela]) POS[UI.tela](UI.p || {});
  if (manterRolagem) window.scrollTo(0, y);
}
function atualizarRede() {
  var n = qs('#net'); if (!n) return; var on = navigator.onLine !== false;
  var nuv = NV.ligado, rot = { sincronizado: 'sincronizado', sincronizando: 'sincronizando…', offline: 'offline', erro: 'erro ao sincronizar' };
  n.className = 'net' + (on ? '' : ' off'); n.innerHTML = '<i></i><span>' + (on ? 'Online' : 'Offline') + ' · ' + (nuv ? (rot[NV.est] || 'nuvem') : 'neste aparelho') + '</span>';
  n.title = nuv ? 'Dados na nuvem da Fênix (' + (rot[NV.est] || '') + ')' : 'Os dados ficam salvos neste aparelho';
}
window.addEventListener('online', atualizarRede); window.addEventListener('offline', atualizarRede);

function abrirGaveta() {
  var g = document.createElement('div'); g.className = 'gaveta'; g.id = 'gaveta'; g.setAttribute('data-act', 'gavetaBg');
  g.innerHTML = '<nav aria-label="Menu">' + htmlNav() + '</nav>'; document.body.appendChild(g);
}
function fecharGaveta() { var g = qs('#gaveta'); if (g) g.parentNode.removeChild(g); var m = qs('.menu-av'); if (m) m.parentNode.removeChild(m); }

/* ---------- Ações globais ---------- */
ACOES.nav = function (t) { navegar(t.dataset.t, t.dataset.p ? pj(t) : null); };
ACOES.lista = function (t) { navegar('lista', pj(t)); };
ACOES.gaveta = function () { if (qs('#gaveta')) fecharGaveta(); else abrirGaveta(); };
ACOES.gavetaBg = function (t, ev) { if (ev.target === t) fecharGaveta(); };
ACOES.mfechar = function () { fecharModal(); };
ACOES.mbg = function (t, ev) { if (ev.target === t) fecharModal(); };
ACOES.ocultar = function () { OCULTAR = !OCULTAR; salvarOcultar(); render(true); };
ACOES.novo = function () {
  abrirModal({ titulo: 'Novo lançamento', corpo: '<div class="sheet-b">' +
    '<button class="btn" data-act="novoGo" data-t="lancD">' + ic('debito') + ' Lançar débito</button>' +
    '<button class="btn" data-act="novoGo" data-t="lancC">' + ic('credito') + ' Lançar crédito (entrada)</button>' +
    '<button class="btn sec2" data-act="novoGo" data-t="ajuste">' + ic('wallet') + ' Ajustar saldo</button></div>', foco: false });
};
ACOES.novoGo = function (t) { var d = t.dataset.t; fecharModal(true); if (d === 'ajuste') { navegar('config', { abrir: 'saldo' }); } else navegar(d); };
ACOES.avatar = function () {
  var m = qs('.menu-av'); if (m) { fecharGaveta(); return; }
  var x = document.createElement('div'); x.className = 'menu-av'; x.setAttribute('role', 'menu');
  x.innerHTML = '<div class="nm"><b>' + esc((E.perfil && E.perfil.nome) || 'Usuário') + '</b><div class="sub">' + (NV.user ? esc(NV.user.email || '') + ' · ' + (NV.ligado ? 'nuvem' : 'neste aparelho') : 'Dados salvos neste aparelho') + '</div></div>' +
    '<button data-act="nav" data-t="sobre" data-p=\'{"abrir":"manual"}\'>' + ic('help') + ' Ajuda (manual)</button>' +
    '<button data-act="nav" data-t="config">' + ic('gear') + ' Configurações</button>' +
    (E.config.lockHash ? '<button data-act="bloquear">' + ic('lock') + ' Bloquear agora</button>' : '') +
    '<button data-act="nav" data-t="sobre">' + ic('info') + ' Sobre</button>';
  document.body.appendChild(x);
};
ACOES.alertas = function () {
  var al = F.alertas(E, hoje()), h = '';
  if (!al.length) h = '<div class="vazio">Nenhum alerta no momento. Tudo em dia.</div>';
  else {
    h = '<div class="lst">' + al.map(function (a, i) {
      return '<button class="it" style="border-left-color:' + (a.nivel === 'erro' ? 'var(--neg)' : a.nivel === 'aviso' ? 'var(--amarelo)' : 'var(--dell)') + '" data-act="alertaGo" data-i="' + i + '"><span class="m"><b style="white-space:normal">' + esc(a.t) + '</b></span>' +
        (a.v != null ? '<span class="v"><b style="color:var(--txt)">' + R(a.v) + '</b></span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  ACOES._alertas = al;
  abrirModal({ titulo: 'Alertas', corpo: h, foco: false });
};
ACOES.alertaGo = function (t) {
  var a = ACOES._alertas[+t.dataset.i]; if (!a) return; fecharModal(true); var n = a.nav || {};
  if (n.tela === 'lista') navegar('lista', { filtro: n.filtro, titulo: a.t });
  else if (n.tela === 'comprometimento') navegar('comp');
  else if (n.tela === 'fluxo') { UI.mesFluxo = n.mes; UI.fluxoTab = 'cal'; navegar('fluxo'); }
};

// clique central
document.addEventListener('click', function (ev) {
  var t = ev.target.closest ? ev.target.closest('[data-act]') : null;
  var av = qs('.menu-av');
  if (av && !(ev.target.closest && (ev.target.closest('.menu-av') || ev.target.closest('#avatar')))) av.parentNode.removeChild(av);
  if (!t) return;
  var f = ACOES[t.dataset.act];
  if (f) { try { f(t, ev); } catch (x) { console.error(x); toast('Algo deu errado: ' + x.message, 'erro'); } }
});
document.addEventListener('keydown', function (ev) {
  if (ev.key === 'Escape') {
    if (qs('#dlg .modal')) { ACOES.dlgNao(); return; }
    if (qs('#modal .modal')) fecharModal();
    else fecharGaveta();
  }
});

/* ===== Resumo do dia e Dashboards ===== */
var DIAS_SEM = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

function mesInit(k) { if (!UI[k]) UI[k] = F.mesDe(hoje()); return UI[k]; }
function mesNav(k) {
  var ym = mesInit(k);
  return '<div class="mes-nav"><button data-act="mesMov" data-k="' + k + '" data-n="-1" aria-label="Mês anterior">' + ic('chevL') + '</button><b>' + F.nomeMes(ym) + '</b>' +
    '<button data-act="mesMov" data-k="' + k + '" data-n="1" aria-label="Próximo mês">' + ic('chevR') + '</button></div>';
}
ACOES.mesMov = function (t) { UI[t.dataset.k] = F.addMesISO(mesInit(t.dataset.k), +t.dataset.n); render(true); };
ACOES.setF = function (t) { UI[t.dataset.o][t.dataset.k] = t.value; render(true); };

function barraHtml(pct, cls) {
  var p = Math.max(0, Math.min(100, pct || 0));
  return '<div class="barra' + (OCULTAR ? ' oculta' : '') + (cls ? ' ' + cls : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100"' + (OCULTAR ? '' : ' aria-valuenow="' + Math.round(p) + '"') + '><i style="width:' + p + '%"></i></div>';
}
function kpi(rot, valor, sub, p, cls) {
  return '<button class="kpi ' + (cls || '') + '" data-act="lista"' + dp(p || {}) + '><small>' + rot + '</small><b>' + valor + '</b>' + (sub ? '<span class="s">' + sub + '</span>' : '') + '</button>';
}
function quandoTxt(dias) { return dias === 0 ? 'vence hoje' : dias === 1 ? 'vence amanhã' : 'faltam ' + dias + ' dias'; }

function proxVencHtml(r) {
  var h = hoje(), cfg = E.config, out = '';
  if (r.vencido > 0) out += '<button class="prox vermelho" data-act="lista"' + dp({ filtro: { tipo: 'D', situacao: 'vencido' }, titulo: 'Débitos vencidos' }) + '><span><b>Vencido: ' + R(r.vencido) + '</b>Há pagamentos em atraso neste mês</span></button>';
  var p = r.proximo;
  if (!p) return out + '<div class="prox"><span>Nenhum vencimento futuro em aberto.</span></div>';
  var dias = F.diffDias(p.vencimento, h), cor = dias <= cfg.alertaDias ? 'amarelo' : 'verde';
  return out + '<button class="prox ' + cor + '" data-act="detalhe" data-id="' + esc(p.id) + '"><span><b>Próximo vencimento: ' + esc(p.descricao) + '</b>' + R(F.resto(p)) + ' · ' + D(p.vencimento) + ' · ' + quandoTxt(dias) + '</span></button>';
}
function proxRecHtml(r) {
  var h = hoje(), p = r.proximo;
  if (!p) return '<div class="prox"><span>Nenhum recebimento previsto pela frente.</span></div>';
  var dias = F.diffDias(p.vencimento, h);
  return '<button class="prox" data-act="detalhe" data-id="' + esc(p.id) + '"><span><b>Próximo recebimento previsto: ' + esc(p.origem || p.descricao) + '</b>' + R(F.resto(p)) + ' · ' + D(p.vencimento) + ' · ' + (dias === 0 ? 'previsto para hoje' : dias === 1 ? 'previsto para amanhã' : 'em ' + dias + ' dias') + '</span></button>';
}
function cardBarraQuit(r, f, ym) {
  var d = { tipo: 'D', de: F.inicioMes(ym), ate: F.fimMes(ym) };
  return '<div class="card"><h3>Quitação do mês</h3>' + barraHtml(r.pct, 'pos') +
    '<div class="bl"><span><b>' + R(r.quitado) + '</b> quitado de ' + R(r.total) + '</span><b>' + P(r.pct) + '</b></div>' + proxVencHtml(r) + '</div>';
}
function cardBarraRec(r) {
  return '<div class="card"><h3>Recebíveis previstos do mês</h3>' + barraHtml(r.pct) +
    '<div class="bl"><span><b>' + R(r.recebidoDoPrevisto) + '</b> recebido de ' + R(r.totalPrevisto) + ' previsto</span><b>' + P(r.pct) + '</b></div>' + proxRecHtml(r) + '</div>';
}

/* ---------- Resumo do dia ---------- */
TELAS.resumo = function () {
  var h = hoje(), ym = F.mesDe(h), rd = F.resumoDiario(E, h), rdm = F.resumoDebitosMes(E, ym, h), rcm = F.resumoCreditosMes(E, ym, h);
  var al = F.alertas(E, h), comp = F.comprometimento(E, ym, h), nome = E.perfil && E.perfil.nome ? ', ' + esc(E.perfil.nome.split(' ')[0]) : '';
  ACOES._alertas = al;
  var o = '<h2 class="pg">Olá' + nome + '</h2><div class="sub" style="margin:-8px 0 12px">' + DIAS_SEM[F.diaSemana(h)] + ', ' + D(h) + '</div>';
  if (E.config.perguntaDia !== h) {
    o += '<div class="card am"><h3>Houve alguma entrada de capital hoje?</h3><div class="sub" style="margin-bottom:6px">Registre agora para o saldo ficar sempre certo.</div>' +
      '<div class="btns"><button class="btn" data-act="entradaHoje">Sim, lançar entrada</button><button class="btn sec2" data-act="semEntrada">Não houve</button></div></div>';
  }
  o += '<div class="grid">' +
    kpi('Vence hoje', R(rd.venceHojeValor), plural(rd.venceHoje.length, 'lançamento', 'lançamentos'), { filtro: { tipo: 'D', de: h, ate: h, aberto: true }, titulo: 'Vence hoje' }, rd.venceHojeValor ? 'neg' : '') +
    kpi('Precisa ser pago', R(rd.aPagarValor), 'vencidos e de hoje · ' + rd.aPagar.length, { filtro: { tipo: 'D', ate: h, aberto: true }, titulo: 'A pagar (vencidos e de hoje)' }, rd.aPagarValor ? 'neg' : '') +
    kpi('Previsto para receber hoje', R(rd.recPrevValor), plural(rd.recPrev.length, 'recebível', 'recebíveis'), { filtro: { tipo: 'C', de: h, ate: h, aberto: true }, titulo: 'Previsto para receber hoje' }, 'pend dell') +
    kpi('Recebido hoje', R(rd.recebidoHoje), 'dinheiro que entrou', { filtro: { tipo: 'C', de: h, ate: h, base: 'real', comPagamento: true }, titulo: 'Recebido hoje' }, 'pos') +
    kpi('Pago hoje', R(rd.pagoHoje), 'dinheiro que saiu', { filtro: { tipo: 'D', de: h, ate: h, base: 'real', comPagamento: true }, titulo: 'Pago hoje' }) +
    '</div>';
  o += '<div class="g2"><div class="card"><small class="sub">Saldo realizado (disponível)</small><div style="font-size:20px;font-weight:700">' + R(rd.saldoRealizado) + '</div></div>' +
    '<div class="card" style="border:1px dashed var(--dell)"><small class="sub">Saldo projetado ao fim do dia (estimativa)</small><div style="font-size:20px;font-weight:700;color:' + (rd.saldoProjetadoFimDoDia < 0 && !OCULTAR ? 'var(--neg)' : 'inherit') + '">' + R(rd.saldoProjetadoFimDoDia) + '</div></div></div>';
  if (E.cadastros.instituicoes.length) {
    var SC = F.saldosContas(E, h);
    o += '<button class="card" style="width:100%;text-align:left;margin-bottom:12px" data-act="nav" data-t="contas"><b>Saldo por conta</b>' +
      SC.contas.map(function (c) { return '<div class="linha-total"><span>' + esc(c.nome) + '</span><b style="color:' + (c.saldo < 0 ? 'var(--neg)' : 'var(--txt)') + '">' + R(c.saldo) + '</b></div>'; }).join('') +
      (SC.sem.mostrar ? '<div class="linha-total"><span>Sem conta definida</span><b>' + R(SC.sem.saldo) + '</b></div>' : '') + '<small class="sub">Toque para transferir entre contas</small></button>';
  }
  o += cardBarraQuit(rdm, {}, ym) + cardBarraRec(rcm);
  o += '<button class="kpi" style="margin-bottom:12px" data-act="nav" data-t="comp"><small>Renda comprometida neste mês</small><b>' +
    (comp.pct == null ? 'Sem renda no mês' : P(comp.pct)) + ' <span class="chip ' + comp.faixa + '">' + ({ saudavel: 'Saudável', atencao: 'Atenção', critico: 'Crítico', semrenda: 'Sem renda base' })[comp.faixa] + '</span></b><span class="s">Toque para ver a análise completa</span></button>';
  o += '<div class="sec"><h3>Alertas</h3></div>';
  if (!al.length) o += '<div class="card vazio">Nenhum alerta. Tudo em dia.</div>';
  else o += '<div class="lst">' + al.map(function (a, i) {
    return '<button class="it" style="border-left-color:' + (a.nivel === 'erro' ? 'var(--neg)' : a.nivel === 'aviso' ? 'var(--amarelo)' : 'var(--dell)') + '" data-act="alertaGo" data-i="' + i + '"><span class="m"><b style="white-space:normal">' + esc(a.t) + '</b></span>' +
      (a.v != null ? '<span class="v"><b style="color:var(--txt)">' + R(a.v) + '</b></span>' : '') + '</button>';
  }).join('') + '</div>';
  return o;
};
ACOES.entradaHoje = function () { navegar('lancC', { recebido: true }); };
ACOES.semEntrada = function () { E.config.perguntaDia = hoje(); salvar(); render(true); };

/* ---------- Dashboard dos Débitos ---------- */
function opcoesInst() {
  var r = [['', 'Todos']];
  E.cadastros.cartoes.forEach(function (c) { r.push(['c:' + c.id, 'Cartão — ' + c.nome]); });
  E.cadastros.instituicoes.forEach(function (c) { r.push(['i:' + c.id, 'Instituição — ' + c.nome]); });
  return r;
}
function filtroDeb() {
  var f = UI.fDeb, o = {};
  if (f.categoriaId) o.categoriaId = f.categoriaId;
  if (f.localizacaoId) o.localizacaoId = f.localizacaoId;
  if (f.inst) { var p = f.inst.split(':'); if (p[0] === 'c') o.cartaoId = p[1]; else o.instituicaoId = p[1]; }
  if (f.situacao) o.situacao = f.situacao;
  return o;
}
var SIT_DEB = [['', 'Todas'], ['previsto', 'Previsto'], ['pendente', 'Pendente'], ['parcial', 'Pago parcialmente'], ['quitado', 'Quitado'], ['vencido', 'Vencido'], ['cancelado', 'Cancelado']];
var SIT_CRE = [['', 'Todas'], ['previsto', 'Previsto'], ['pendente', 'Pendente'], ['parcial', 'Recebido parcialmente'], ['recebido', 'Recebido'], ['inadimplido', 'Inadimplido'], ['cancelado', 'Cancelado']];

function cardLimites(ym, Lf) {
  var ls = F.limitesMes(E, ym, hoje()), ini = F.inicioMes(ym), fim = F.fimMes(ym);
  var o = '<div class="sec"><h3>Limites de gasto do mês</h3></div>';
  if (!ls.length) return o + '<div class="card"><div class="sub">Defina um limite mensal para categorias como Despesas pessoais ou Assinaturas e acompanhe aqui quanto já foi usado.</div><div class="btns"><button class="btn sec2 peq" data-act="nav" data-t="cad" data-p=\'{"abrir":"catD"}\'>Definir limites em Cadastros</button></div></div>';
  return o + '<div class="lst">' + ls.map(function (x) {
    var nome = x.faixa === 'critico' ? 'Estourou' : x.faixa === 'atencao' ? 'Atenção' : 'Dentro do limite';
    return '<button class="it" style="display:block;border-left-color:' + (x.faixa === 'critico' ? 'var(--neg)' : x.faixa === 'atencao' ? 'var(--amarelo)' : 'var(--pos)') + '" data-act="lista"' + dp(Lf({ de: ini, ate: fim, categoriaId: x.categoriaId }, x.nome + ' — ' + F.nomeMes(ym))) + '>' +
      '<span style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(x.nome) + '</b><span class="chip ' + (x.faixa === 'critico' ? 'vencido' : x.faixa === 'atencao' ? 'pendente' : 'quitado') + '">' + nome + '</span></span>' +
      barraHtml(Math.min(x.pct, 100), x.faixa) +
      '<span style="display:flex;justify-content:space-between;gap:8px;margin-top:4px"><span><b>' + R(x.comprometido) + '</b> de ' + R(x.limite) + '</span><b>' + P(x.pct) + '</b></span>' +
      '<small style="display:block;color:var(--mut)">' + (x.restante >= 0 ? 'Ainda cabem ' + R(x.restante) : 'Passou ' + R(-x.restante) + ' do limite') + ' · pago ' + R(x.pago) + '</small></button>';
  }).join('') + '</div>';
}
TELAS.deb = function () {
  var h = hoje(), ym = mesInit('mesDeb'), f = filtroDeb(), tot = F.totaisDebitos(E, h, f), r = F.resumoDebitosMes(E, ym, h, f);
  var ini = F.inicioMes(ym), fim = F.fimMes(ym), y = h.slice(0, 4);
  function L(extra, titulo) { return { filtro: Object.assign({}, f, { tipo: 'D' }, extra), titulo: titulo }; }
  var o = '<h2 class="pg">Dashboard — Dos Débitos</h2>';
  o += acc('fdeb', 'Filtros' + (Object.keys(UI.fDeb).some(function (k) { return UI.fDeb[k]; }) ? ' (ativos)' : ''),
    '<div class="g2 q">' +
    fSel('fd_cat', 'Categoria', listaOpc(E.cadastros.categoriasDebito, 'Todas'), UI.fDeb.categoriaId, { attrs: 'data-chg="setF" data-o="fDeb" data-k="categoriaId"' }) +
    fSel('fd_loc', 'Localização', listaOpc(E.cadastros.localizacoes, 'Todas'), UI.fDeb.localizacaoId, { attrs: 'data-chg="setF" data-o="fDeb" data-k="localizacaoId"' }) +
    fSel('fd_inst', 'Cartão ou instituição', opcoesInst(), UI.fDeb.inst, { attrs: 'data-chg="setF" data-o="fDeb" data-k="inst"' }) +
    fSel('fd_sit', 'Situação', SIT_DEB, UI.fDeb.situacao, { attrs: 'data-chg="setF" data-o="fDeb" data-k="situacao"' }) + '</div>' +
    '<button class="btn sec2 peq" data-act="limparF" data-o="fDeb">Limpar filtros</button>');
  o += '<div class="sec"><h3>Débitos por período</h3></div><div class="grid">' +
    kpi('Hoje', R(tot.hoje), D(h), L({ de: h, ate: h }, 'Débitos de hoje')) +
    kpi('Semana', R(tot.semana), dd(F.inicioSemana(h)) + ' a ' + dd(F.fimSemana(h)), L({ de: F.inicioSemana(h), ate: F.fimSemana(h) }, 'Débitos da semana')) +
    kpi('Mês', R(tot.mes), F.nomeMes(F.mesDe(h)), L({ de: F.inicioMes(F.mesDe(h)), ate: F.fimMes(F.mesDe(h)) }, 'Débitos do mês')) +
    kpi('Ano', R(tot.ano), y, L({ de: y + '-01-01', ate: y + '-12-31' }, 'Débitos do ano')) + '</div>';
  o += '<div class="sec"><h3>Situação financeira do mês</h3></div>' + mesNav('mesDeb');
  o += '<div class="grid">' +
    kpi('Total de débitos', R(r.total), plural(r.qtd, 'lançamento', 'lançamentos'), L({ de: ini, ate: fim }, 'Débitos de ' + F.nomeMes(ym))) +
    kpi('Quitados', R(r.quitado), P(r.pct) + ' do total', L({ de: ini, ate: fim, comPagamento: true }, 'Pagamentos de ' + F.nomeMes(ym)), 'pos') +
    kpi('Falta quitar', R(r.falta), 'ainda em aberto', L({ de: ini, ate: fim, aberto: true }, 'Em aberto em ' + F.nomeMes(ym)), r.falta ? 'neg' : '') +
    kpi('Vencidos', R(r.vencido), 'em atraso', L({ de: ini, ate: fim, situacao: 'vencido' }, 'Vencidos em ' + F.nomeMes(ym)), r.vencido ? 'neg' : '') +
    kpi('Pendentes', R(r.pendente), 'a vencer', L({ de: h > ini ? h : ini, ate: fim, aberto: true }, 'A vencer em ' + F.nomeMes(ym))) +
    kpi('% de quitação', P(r.pct), 'do mês', L({ de: ini, ate: fim }, 'Débitos de ' + F.nomeMes(ym))) + '</div>';
  o += '<div class="card"><div class="linha-total"><span>O que falta quitar no mês</span><b>' + R(r.falta) + '</b></div>' +
    '<div class="linha-total"><span>O que já foi quitado no mês</span><b>' + R(r.quitado) + '</b></div>' +
    '<div class="linha-total"><span>Total de débitos</span><b>' + R(r.total) + '</b></div></div>';
  o += cardBarraQuit(r, f, ym);
  o += cardLimites(ym, L);
  // por categoria
  var porCat = {};
  r.lista.forEach(function (l) { var k = l.categoriaId || '_'; (porCat[k] = porCat[k] || { v: 0, n: 0 }); porCat[k].v += l.valor; porCat[k].n++; });
  var cats = Object.keys(porCat).sort(function (a, b) { return porCat[b].v - porCat[a].v; });
  if (cats.length) {
    o += '<div class="sec"><h3>Por categoria</h3></div><div class="lst">' + cats.map(function (k) {
      return '<button class="it" data-act="lista"' + dp(L({ de: ini, ate: fim, categoriaId: k === '_' ? undefined : k }, (catNome(k) || 'Sem categoria') + ' — ' + F.nomeMes(ym))) + '><span class="m"><b>' + esc(catNome(k) || 'Sem categoria') + '</b><small>' + plural(porCat[k].n, 'lançamento', 'lançamentos') + '</small></span><span class="v"><b>' + R(porCat[k].v) + '</b></span></button>';
    }).join('') + '</div>';
  }
  o += '<div class="btns"><button class="btn sec2" data-act="nav" data-t="comp">' + ic('pie') + ' Análise de comprometimento da renda</button></div>';
  return o;
};
ACOES.limparF = function (t) { UI[t.dataset.o] = {}; render(true); };

/* ---------- Dashboard dos Créditos ---------- */
function opcoesOrigem() {
  var set = {}, r = [['', 'Todas']];
  E.lancamentos.forEach(function (l) { if (l.tipo === 'C' && l.origem) set[l.origem.trim()] = 1; });
  Object.keys(set).sort().forEach(function (k) { r.push([k, k]); });
  return r;
}
TELAS.cre = function () {
  var h = hoje(), ym = mesInit('mesCre'), f = {};
  if (UI.fCre.categoriaId) f.categoriaId = UI.fCre.categoriaId;
  if (UI.fCre.origem) f.origem = UI.fCre.origem;
  var tc = F.totaisCreditos(E, h, f), r = F.resumoCreditosMes(E, ym, h, f), ini = F.inicioMes(ym), fim = F.fimMes(ym), y = h.slice(0, 4);
  function Lr(de, ate, t) { return { filtro: Object.assign({}, f, { tipo: 'C', de: de, ate: ate, base: 'real', comPagamento: true }), titulo: t }; }
  function Lp(de, ate, t) { return { filtro: Object.assign({}, f, { tipo: 'C', de: de, ate: ate, aberto: true }), titulo: t }; }
  function Lm(extra, t) { return { filtro: Object.assign({}, f, { tipo: 'C', de: ini, ate: fim }, extra), titulo: t }; }
  var P4 = [['hoje', 'Hoje', h, h], ['semana', 'Semana', F.inicioSemana(h), F.fimSemana(h)], ['mes', 'Mês', F.inicioMes(F.mesDe(h)), F.fimMes(F.mesDe(h))], ['ano', 'Ano', y + '-01-01', y + '-12-31']];
  var o = '<h2 class="pg">Dashboard — Dos Créditos</h2>';
  o += acc('fcre', 'Filtros' + (UI.fCre.categoriaId || UI.fCre.origem ? ' (ativos)' : ''), '<div class="g2 q">' +
    fSel('fc_cat', 'Categoria', listaOpc(E.cadastros.categoriasCredito, 'Todas'), UI.fCre.categoriaId, { attrs: 'data-chg="setF" data-o="fCre" data-k="categoriaId"' }) +
    fSel('fc_or', 'Origem', opcoesOrigem(), UI.fCre.origem, { attrs: 'data-chg="setF" data-o="fCre" data-k="origem"' }) + '</div>' +
    '<button class="btn sec2 peq" data-act="limparF" data-o="fCre">Limpar filtros</button>');
  o += '<div class="sec"><h3>Créditos efetivamente recebidos</h3></div><div class="grid">' +
    P4.map(function (x) { return kpi(x[1], R(tc.recebidos[x[0]]), 'dinheiro que entrou', Lr(x[2], x[3], 'Recebidos — ' + x[1].toLowerCase()), 'pos'); }).join('') + '</div>';
  o += '<div class="sec"><h3>Recebíveis previstos</h3></div><div class="grid">' +
    P4.map(function (x) { return kpi(x[1], R(tc.previstos[x[0]]), 'ainda é previsão', Lp(x[2], x[3], 'Previstos — ' + x[1].toLowerCase()), 'pend dell'); }).join('') + '</div>';
  o += '<div class="sec"><h3>Situação de ' + F.nomeMes(ym) + '</h3></div>' + mesNav('mesCre');
  o += '<div class="grid">' +
    kpi('Total recebido', R(r.recebido), 'entrou no mês', Lr(ini, fim, 'Recebidos em ' + F.nomeMes(ym)), 'pos') +
    kpi('Total previsto', R(r.totalPrevisto), 'recebíveis do mês', Lm({ aberto: undefined }, 'Previstos em ' + F.nomeMes(ym)), 'pend dell') +
    kpi('A receber', R(r.aReceber), 'datas futuras', Lm({ aberto: true, de: h > ini ? h : ini }, 'A receber em ' + F.nomeMes(ym)), 'pend dell') +
    kpi('Pendente de recebimento', R(r.pendente), 'data passou, sem confirmação', Lm({ situacao: 'pendente' }, 'Pendentes de confirmação'), r.pendente ? 'neg' : '') +
    kpi('Recebido parcialmente', R(r.parcial), 'falta ' + R(r.parcialSaldo), Lm({ situacao: 'parcial' }, 'Recebidos parcialmente')) +
    kpi('Inadimplido', R(r.inadimplido), 'marcado como não recebido', Lm({ situacao: 'inadimplido' }, 'Inadimplidos'), r.inadimplido ? 'neg' : '') + '</div>';
  o += cardBarraRec(r);
  o += '<div class="msg info">Os valores previstos nunca entram no dinheiro disponível enquanto o recebimento não for confirmado.</div>';
  return o;
};

/* ===== Lançar débito / crédito, lista de lançamentos, detalhe e baixas ===== */
var PERIODOS = [['mensal', 'Mensal'], ['diaria', 'Diária'], ['semanal', 'Semanal'], ['quinzenal', 'Quinzenal'], ['bimestral', 'Bimestral'], ['trimestral', 'Trimestral'], ['semestral', 'Semestral'], ['anual', 'Anual']];
var CLASSES = [['fixa', 'Despesa fixa'], ['parcela', 'Parcela'], ['outra', 'Outra obrigação']];
var NOME_CLASSE = { fixa: 'Despesas fixas', parcela: 'Parcelas', outra: 'Outras obrigações' };
var BASE_DESC = { aluguel: 'Aluguel', energia: 'Energia elétrica', agua: 'Água', internet: 'Internet' };

function avisoFim() { return UI.ultimo ? '<div class="msg info" role="status">' + esc(UI.ultimo) + ' <button class="btn peq sec2" data-act="nav" data-t="lista">Ver lançamentos</button></div>' : ''; }

/* ---------- Lançar Débito ---------- */
TELAS.lancD = function (p) {
  var h = hoje(), cats = E.cadastros.categoriasDebito, ult = avisoFim(); UI.ultimo = '';
  var o = '<h2 class="pg">Lançar Débito</h2>' + ult + '<form id="fD" data-sujo="1" novalidate onsubmit="return false">';
  o += fSel('d_cat', 'Categoria', listaOpc(cats), (cats[0] || {}).id, { attrs: 'data-chg="atualizarD"' });
  o += '<div id="d_cartao">' +
    '<div id="d_semcartao" class="msg aviso" hidden>Nenhum cartão cadastrado. Preencha abaixo para criar o primeiro.</div>' +
    fSel('d_cartaoId', 'Cartão', listaOpc(E.cadastros.cartoes, '— escolha —'), '') +
    '<details class="acc" data-k="novoCartao"' + (UI.ab.novoCartao ? ' open' : '') + '><summary>+ Cadastrar novo cartão</summary><div class="ac">' +
    fCampo('d_ncNome', 'Nome do cartão', '', { ph: 'Ex.: Nubank Roxinho' }) + fCampo('d_ncInst', 'Operadora ou instituição bancária', '', { lista: 'dl_inst', ph: 'Ex.: Nubank' }) +
    '<button type="button" class="btn sec2 peq" data-act="addCartao">Cadastrar cartão</button></div></details>' +
    fSel('d_tipoCartao', 'O que você está lançando?', [['compra', 'Compra individual'], ['fatura', 'Fatura do cartão']], 'compra', { attrs: 'data-chg="atualizarD"', dica: 'Se lançar a fatura de um mês, as compras do mesmo cartão com vencimento nesse mês deixam de ser somadas (evita duplicidade). Depois de lançar a fatura, abra-a para detalhar cada compra.' }) +
    '<div id="d_dtCompra">' + fData('d_dataCompra', 'Data da compra', h) + '</div></div>';
  o += '<div id="d_util">' + fCampo('d_prov', '<span id="d_provRot">Concessionária</span>', '', { ph: 'Ex.: Energisa' }) + '<div id="d_ucBox">' + fCampo('d_uc', 'Unidade consumidora (opcional)', '') + '</div><div id="d_planoBox">' + fCampo('d_plano', 'Descrição do plano', '') + '</div></div>';
  o += '<div id="d_imovel">' + fCampo('d_imv', 'Identificação do imóvel (opcional)', '', { ph: 'Ex.: Apto 302' }) + '</div>';
  o += '<div id="d_instBox">' + fSel('d_inst', 'Conta de onde saiu o dinheiro (opcional)', listaOpc(E.cadastros.instituicoes, '— nenhuma —'), '') + '</div>';
  o += fCampo('d_desc', '<span id="d_descRot">Descrição</span>', '', { ph: 'Ex.: Notebook, Condomínio, Mensalidade…' });
  o += fSel('d_loc', 'Localização', listaOpc(E.cadastros.localizacoes, 'Sem localização'), '', { dica: 'Residência, escritório, sítio… (cadastre outras em Cadastros).' });
  o += '<div class="card" style="background:#f7f8fd;box-shadow:none;border:1px solid var(--linha)"><b style="color:var(--azul)">Como é esse débito?</b>' +
    radios('d_modo', [['unico', 'Único'], ['parcelado', 'Parcelado'], ['recorrente', 'Recorrente']], 'unico', 'data-chg="atualizarD"') +
    '<div id="d_porBox">' + '<span class="sub">Informar por:</span>' + radios('d_por', [['parcela', 'Valor da parcela'], ['total', 'Valor total']], 'parcela', 'data-chg="atualizarD"') + '</div>' +
    fMoeda('d_valor', '<span id="d_valorRot">Valor</span>', 0, { attrs: 'data-chg="atualizarD"' }) +
    '<div id="d_parcBox"><div class="g2 q">' + fCampo('d_n', 'Quantas parcelas foram contratadas?', '', { tipo: 'text', attrs: 'inputmode="numeric" data-mask="inteiro" data-chg="atualizarD"', ph: 'Ex.: 10' }) +
    fCampo('d_k', 'Qual parcela está sendo registrada?', '1', { attrs: 'inputmode="numeric" data-mask="inteiro" data-chg="atualizarD"', ph: 'Ex.: 5' }) + '</div></div>' +
    fData('d_venc', '<span id="d_vencRot">Vencimento</span>', p.data || h, { attrs: 'data-chg="atualizarD"' }) +
    '<div id="d_prev"></div>' +
    '<div id="d_recBox">' + fSel('d_per', 'Periodicidade', PERIODOS, 'mensal') + fData('d_fim', 'Data de encerramento (se houver)', '') +
    '<span class="sub">Valor:</span>' + radios('d_var', [['fixo', 'Fixo'], ['variavel', 'Variável (estimado)']], 'fixo', 'data-chg="atualizarD"') + '<div id="d_recAviso"></div></div>' +
    '</div>';
  o += fSel('d_classe', 'Tipo de obrigação (para a análise de comprometimento)', CLASSES, 'outra', { attrs: 'data-chg="classeManual"', dica: 'Sugerido automaticamente; você pode trocar.' });
  o += '<label class="f"><span>Observações</span><textarea id="d_obs" maxlength="500"></textarea></label>';
  o += '<datalist id="dl_inst">' + E.cadastros.instituicoes.map(function (i) { return '<option value="' + esc(i.nome) + '">'; }).join('') + '</datalist>';
  o += '<div class="btns"><button type="button" class="btn" data-act="salvarD">Salvar débito</button><button type="button" class="btn sec2" data-act="nav" data-t="resumo">Cancelar</button></div></form>';
  return o;
};
POS.lancD = function () { UI.classeManual = false; atualizarD(); };
ACOES.atualizarD = function () { atualizarD(); };
ACOES.classeManual = function () { UI.classeManual = true; };
function mostrar(id, on) { var e = document.getElementById(id); if (e) e.hidden = !on; }
function atualizarD() {
  var cat = catDeb(v('d_cat')) || { tipo: 'outra', classe: 'outra' }, modo = rv('d_modo') || 'unico', por = rv('d_por') || 'parcela', tp = cat.tipo, h = hoje();
  var cartao = tp === 'cartao', util = tp === 'energia' || tp === 'agua' || tp === 'internet';
  mostrar('d_cartao', cartao); mostrar('d_util', util); mostrar('d_imovel', tp === 'aluguel'); mostrar('d_instBox', !cartao);
  mostrar('d_semcartao', cartao && !E.cadastros.cartoes.length);
  mostrar('d_dtCompra', cartao && v('d_tipoCartao') === 'compra');
  mostrar('d_ucBox', tp === 'energia' || tp === 'agua'); mostrar('d_planoBox', tp === 'internet');
  var pr = qs('#d_provRot'); if (pr) pr.textContent = tp === 'internet' ? 'Operadora' : 'Concessionária';
  var dr = qs('#d_descRot'); if (dr) dr.textContent = (util || tp === 'aluguel') ? 'Descrição (opcional)' : 'Descrição';
  mostrar('d_porBox', modo === 'parcelado'); mostrar('d_parcBox', modo === 'parcelado'); mostrar('d_recBox', modo === 'recorrente');
  var vr = qs('#d_valorRot'), vv = qs('#d_vencRot');
  if (vr) vr.textContent = modo === 'parcelado' ? (por === 'total' ? 'Valor total da compra' : 'Valor da parcela') : modo === 'recorrente' ? (rv('d_var') === 'variavel' ? 'Valor estimado' : 'Valor') : 'Valor';
  if (vv) vv.textContent = modo === 'parcelado' ? 'Qual a data de vencimento da parcela registrada?' : modo === 'recorrente' ? 'Primeiro vencimento (define o dia de vencimento)' : 'Data de vencimento';
  if (!UI.classeManual) setV('d_classe', modo === 'parcelado' ? 'parcela' : (modo === 'recorrente' && rv('d_var') === 'fixo' ? (cat.classe === 'outra' ? 'fixa' : cat.classe) : cat.classe));
  var pv = qs('#d_prev'); if (pv) pv.innerHTML = modo === 'parcelado' ? previaParcelas() : '';
  var ra = qs('#d_recAviso'); if (ra) { var vd = vData('d_venc'); ra.innerHTML = modo === 'recorrente' && vd && vd < h ? '<div class="msg aviso">A data é anterior a hoje: serão criados lançamentos vencidos desde ' + D(vd) + '. Se quiser começar de agora, informe o próximo vencimento.</div>' : ''; }
}
function previaParcelas() {
  var n = parseInt(v('d_n'), 10), k = parseInt(v('d_k'), 10) || 1, val = vMoeda('d_valor'), venc = vData('d_venc'), por = rv('d_por');
  if (!(n >= 1) || !(val > 0) || !venc) return '<div class="sub">Preencha valor, número de parcelas e vencimento para ver as parcelas que serão criadas.</div>';
  try {
    var ps = F.gerarParcelas({ valorParcela: por === 'parcela' ? val : null, valorTotal: por === 'total' ? val : null, total: n, parcelaAtual: k, vencimentoAtual: venc });
    var soma = ps.reduce(function (s, x) { return s + x.valor; }, 0);
    return '<div class="msg info"><b>' + plural(ps.length, 'parcela será lançada', 'parcelas serão lançadas') + '</b> (' + R(soma) + ')' + (k > 1 ? ' — as anteriores à ' + k + '/' + n + ' não são lançadas' : '') + '<div style="max-height:150px;overflow:auto;margin-top:6px">' +
      ps.map(function (x) { return '<div class="linha-total"><span>' + F.rotuloParcela(x) + ' · ' + D(x.vencimento) + '</span><b>' + R(x.valor) + '</b></div>'; }).join('') + '</div></div>';
  } catch (e) { return '<div class="msg aviso">' + esc(e.message) + '</div>'; }
}
ACOES.addCartao = function () {
  var nome = v('d_ncNome'), inst = v('d_ncInst');
  if (!nome) return toast('Informe o nome do cartão.', 'erro');
  var iid = inst ? garantirInst(inst) : '', c = { id: novoId('ct'), nome: nome, instituicaoId: iid };
  E.cadastros.cartoes.push(c); salvar();
  var sel = document.getElementById('d_cartaoId'); sel.innerHTML = listaOpc(E.cadastros.cartoes, '— escolha —').map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join('');
  sel.value = c.id; setV('d_ncNome', ''); setV('d_ncInst', ''); UI.ab.novoCartao = false; var d = qs('details[data-k=novoCartao]'); if (d) d.open = false;
  atualizarD(); toast('Cartão cadastrado.', 'ok');
};
ACOES.salvarD = function () {
  var f = qs('#fD'), h = hoje(); var m0 = qs('.msg.erro', f); if (m0) m0.parentNode.removeChild(m0);
  try {
    var cat = catDeb(v('d_cat')); if (!cat) throw new Error('Escolha a categoria.');
    var modo = rv('d_modo'), tp = cat.tipo, valor = vMoeda('d_valor'), venc = vData('d_venc');
    var d = { categoriaId: cat.id, localizacaoId: v('d_loc'), classe: v('d_classe') || cat.classe, origemExterna: { app: '', id: '' } };
    var extras = [];
    if (tp === 'cartao') {
      var cid = v('d_cartaoId'); if (!cid) throw new Error('Escolha o cartão (ou cadastre um novo).');
      var ct = E.cadastros.cartoes.filter(function (c) { return c.id === cid; })[0];
      d.cartaoId = cid; d.instituicaoId = ct ? ct.instituicaoId : ''; d.tipoCartao = v('d_tipoCartao');
      if (d.tipoCartao === 'compra') { d.dataCompra = vData('d_dataCompra'); if (!d.dataCompra) throw new Error('Informe a data da compra (dd/mm/aaaa).'); }
      d.descricao = v('d_desc') || (d.tipoCartao === 'fatura' ? 'Fatura ' + (ct ? ct.nome : 'do cartão') : '');
    } else {
      d.descricao = v('d_desc');
      if (v('d_inst')) d.instituicaoId = v('d_inst');
      if (tp === 'energia' || tp === 'agua') { if (v('d_uc')) extras.push('Unidade consumidora: ' + v('d_uc')); }
      if (tp === 'internet' && v('d_plano')) extras.push('Plano: ' + v('d_plano'));
      if (tp === 'aluguel' && v('d_imv')) extras.push('Imóvel: ' + v('d_imv'));
      if ((tp === 'energia' || tp === 'agua' || tp === 'internet') && !d.descricao) d.descricao = BASE_DESC[tp] + (v('d_prov') ? ' — ' + v('d_prov') : '');
      else if (v('d_prov')) extras.push((tp === 'internet' ? 'Operadora: ' : 'Concessionária: ') + v('d_prov'));
      if (tp === 'aluguel' && !d.descricao) d.descricao = 'Aluguel' + (v('d_imv') ? ' — ' + v('d_imv') : '');
    }
    if (!d.descricao) throw new Error('Informe a descrição.');
    d.obs = [v('d_obs')].concat(extras).filter(Boolean).join('\n');
    if (!(valor > 0)) throw new Error('Informe um valor maior que zero.');
    if (!venc) throw new Error('Informe uma data de vencimento válida (dd/mm/aaaa).');
    if (modo === 'parcelado') {
      var n = parseInt(v('d_n'), 10), k = parseInt(v('d_k'), 10) || 1;
      if (!(n >= 1 && n <= 360)) throw new Error('Informe quantas parcelas foram contratadas.');
      if (!(k >= 1 && k <= n)) throw new Error('A parcela registrada deve estar entre 1 e ' + n + '.');
      d.parcelado = true; d.totalParcelas = n; d.parcelaAtual = k; d.vencimento = venc;
      if (rv('d_por') === 'total') d.valorTotal = valor; else d.valorParcela = valor;
    } else if (modo === 'recorrente') {
      var fim = vData('d_fim'); if (v('d_fim') && !fim) throw new Error('Data de encerramento inválida.');
      if (fim && fim < venc) throw new Error('A data de encerramento não pode ser anterior ao primeiro vencimento.');
      d.recorrente = true; d.periodicidade = v('d_per'); d.fim = fim; d.variavel = rv('d_var') === 'variavel'; d.valor = valor; d.vencimento = venc;
    } else { d.valor = valor; d.vencimento = venc; }
    var criados;
    try { criados = F.criarDebito(E, d, h); }
    catch (e) {
      if (e.duplicado) {
        confirmar('Já existe um débito igual (mesma descrição, valor e vencimento). Lançar mesmo assim?', function () {
          d.permitirDup = true; try { concluirD(F.criarDebito(E, d, h), d); } catch (x) { msgErro(f, x.message); }
        }, { ok: 'Lançar mesmo assim', cancel: 'Revisar', titulo: 'Possível duplicidade' });
        return;
      }
      throw e;
    }
    concluirD(criados, d);
  } catch (e) { msgErro(f, e.message); }
};
function concluirD(criados, d) {
  salvar(); dirty = false;
  UI.ultimo = '✔ ' + (criados.length > 1 ? criados.length + ' lançamentos criados: ' : 'Lançado: ') + d.descricao + '.';
  if (d.tipoCartao === 'fatura' && criados.length === 1) { UI.faturaId = criados[0].id; navegar('fatura', { id: criados[0].id }, true); toast('Fatura lançada. Detalhe as compras quando quiser.', 'ok'); return; }
  render(); window.scrollTo(0, 0); toast('Débito salvo.', 'ok');
}

/* ---------- Lançar Crédito ---------- */
TELAS.lancC = function (p) {
  var h = hoje(), ult = avisoFim(); UI.ultimo = '';
  var origens = {}; E.lancamentos.forEach(function (l) { if (l.tipo === 'C' && l.origem) origens[l.origem] = 1; });
  var o = '<h2 class="pg">Lançar Crédito</h2>' + ult + '<form id="fC" data-sujo="1" novalidate onsubmit="return false">';
  o += '<b style="color:var(--azul)">Esse dinheiro…</b>' + radios('c_estado', [['recebido', 'Já entrou (recebido)'], ['previsto', 'Ainda vai entrar (recebível previsto)']], p.recebido === false ? 'previsto' : 'recebido', 'data-chg="atualizarC"');
  o += fMoeda('c_valor', '<span id="c_valorRot">Valor recebido</span>', 0);
  o += fData('c_data', '<span id="c_dataRot">Data do recebimento</span>', p.data || h, { attrs: 'data-chg="atualizarC"' });
  o += fCampo('c_origem', 'Origem do recurso', '', { lista: 'dl_origem', ph: 'Ex.: Salário, Cliente João, Venda…' });
  o += '<datalist id="dl_origem">' + Object.keys(origens).sort().map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist>';
  o += fSel('c_cat', 'Categoria do crédito', listaOpc(E.cadastros.categoriasCredito), '');
  o += fSel('c_inst', 'Conta que recebeu (opcional)', listaOpc(E.cadastros.instituicoes, '— sem conta definida —'), '', { dica: 'Cadastre suas contas (Nubank, Mercado Pago, Uber Conta…) em Cadastros → Instituições financeiras.' });
  o += fCampo('c_desc', 'Descrição complementar (opcional)', '');
  o += '<b style="color:var(--azul)">Como esse recebimento acontece?</b>' + radios('c_modo', [['unico', 'Uma vez só'], ['parcelado', 'Parcelado (várias parcelas a receber)'], ['recorrente', 'Recorrente (diário, semanal, mensal…)']], 'unico', 'data-chg="atualizarC"');
  o += '<div id="c_parcBox" class="card" style="background:#f7f8fd;box-shadow:none;border:1px solid var(--linha)" hidden><span class="sub">Informar por:</span>' + radios('c_por', [['parcela', 'Valor da parcela'], ['total', 'Valor total']], 'parcela', 'data-chg="atualizarC"') +
    '<div class="g2 q">' + fCampo('c_n', 'Em quantas parcelas?', '', { attrs: 'inputmode="numeric" data-mask="inteiro" data-chg="atualizarC"', ph: 'Ex.: 6' }) +
    fCampo('c_k', 'Qual parcela está lançando?', '1', { attrs: 'inputmode="numeric" data-mask="inteiro" data-chg="atualizarC"', ph: 'Ex.: 1' }) + '</div><div id="c_prev"></div></div>';
  o += '<div id="c_recBox" class="card" style="background:#f7f8fd;box-shadow:none;border:1px solid var(--linha)" hidden>' +
    fSel('c_per', 'Qual a periodicidade?', PERIODOS, 'mensal') + fData('c_fim', 'Até quando haverá recorrência? (opcional)', '') + '<div id="c_recAviso"></div></div>';
  o += '<div id="c_varBox" class="card" style="background:#f7f8fd;box-shadow:none;border:1px solid var(--linha)"><span class="sub">O valor a receber é:</span>' + radios('c_var', [['fixo', 'Fixo (combinado)'], ['variavel', 'Variável (estimado)']], 'fixo', 'data-chg="atualizarC"') +
    '<div class="sub" id="c_varDica"></div><div class="sub">Os recebimentos futuros entram como <b>recebíveis previstos</b> e só viram dinheiro quando você confirmar.</div></div>';
  o += '<label class="f"><span>Observações</span><textarea id="c_obs" maxlength="500"></textarea></label>';
  o += '<div class="btns"><button type="button" class="btn" data-act="salvarC" data-outro="0">Salvar crédito</button><button type="button" class="btn sec2" data-act="salvarC" data-outro="1">Salvar e lançar outro</button></div></form>';
  return o;
};
POS.lancC = function () { atualizarC(); };
ACOES.atualizarC = function () { atualizarC(); };
function atualizarC() {
  var modo = rv('c_modo') || 'unico', est = rv('c_estado'), h = hoje(), por = rv('c_por') || 'parcela', vari = rv('c_var') === 'variavel';
  mostrar('c_parcBox', modo === 'parcelado'); mostrar('c_recBox', modo === 'recorrente'); mostrar('c_varBox', est === 'previsto' || modo !== 'unico');
  var vr = qs('#c_valorRot'), dr = qs('#c_dataRot');
  if (vr) vr.textContent = modo === 'parcelado' ? (por === 'total' ? 'Valor total' : 'Valor da parcela' + (vari ? ' (estimado)' : '')) : modo === 'recorrente' ? (vari ? 'Valor esperado (estimado)' : 'Valor esperado') : (est === 'recebido' ? 'Valor recebido' : (vari ? 'Valor estimado' : 'Valor previsto'));
  if (dr) dr.textContent = modo === 'parcelado' ? (est === 'recebido' ? 'Data da parcela que está lançando' : 'Vencimento da parcela que está lançando') : modo === 'recorrente' ? (est === 'recebido' ? 'Data deste recebimento (início da recorrência)' : 'Data prevista do próximo recebimento') : (est === 'recebido' ? 'Data do recebimento' : 'Data prevista do recebimento');
  var vd = qs('#c_varDica'); if (vd) vd.textContent = vari ? 'Na hora de receber, você informa o valor real; a diferença para a estimativa fica registrada no histórico.' : '';
  var ra = qs('#c_recAviso'), dt = vData('c_data');
  if (ra) ra.innerHTML = modo === 'recorrente' && est === 'previsto' && dt && dt < h ? '<div class="msg aviso">A data é anterior a hoje: serão criados recebíveis pendentes desde ' + D(dt) + '.</div>' : '';
  var pv = qs('#c_prev');
  if (pv) {
    pv.innerHTML = '';
    if (modo === 'parcelado') {
      var n = parseInt(v('c_n'), 10), k = parseInt(v('c_k'), 10) || 1, val = vMoeda('c_valor');
      if (n >= 2 && k >= 1 && k <= n && val > 0 && dt) {
        try {
          var ps = F.gerarParcelas(por === 'total' ? { valorTotal: val, total: n, parcelaAtual: k, vencimentoAtual: dt } : { valorParcela: val, total: n, parcelaAtual: k, vencimentoAtual: dt });
          pv.innerHTML = '<div class="msg info">' + plural(ps.length, 'parcela será lançada', 'parcelas serão lançadas') + ' como previstas, de ' + D(ps[0].vencimento) + ' a ' + D(ps[ps.length - 1].vencimento) + ' (total ' + R(ps.reduce(function (s, x) { return s + x.valor; }, 0)) + ').</div>' +
            ps.slice(0, 12).map(function (x) { return '<div class="linha-total"><span>' + F.rotuloParcela(x) + ' · ' + D(x.vencimento) + '</span><b>' + R(x.valor) + '</b></div>'; }).join('') + (ps.length > 12 ? '<div class="sub">… e mais ' + (ps.length - 12) + '</div>' : '');
        } catch (x) { pv.innerHTML = ''; }
      }
    }
  }
}
ACOES.salvarC = function (t) {
  var f = qs('#fC'), h = hoje(), outro = t.dataset.outro === '1'; var m0 = qs('.msg.erro', f); if (m0) m0.parentNode.removeChild(m0);
  try {
    var valor = vMoeda('c_valor'), data = vData('c_data'), origem = v('c_origem'), est = rv('c_estado'), modo = rv('c_modo') || 'unico', rec = modo !== 'unico';
    if (!(valor > 0)) throw new Error('Informe um valor maior que zero.');
    if (!data) throw new Error('Informe uma data válida (dd/mm/aaaa).');
    if (!origem) throw new Error('Informe a origem do recurso (ex.: salário, nome do cliente).');
    if (est === 'recebido' && data > h) throw new Error('Uma entrada já recebida não pode ter data futura. Marque "Ainda vai entrar" para lançar como previsão.');
    var d = { descricao: v('c_desc') || origem, categoriaId: v('c_cat'), origem: origem, valor: valor, vencimento: data, obs: v('c_obs'), instituicaoId: v('c_inst'), origemExterna: { app: '', id: '' } };
    var vari = rv('c_var') === 'variavel';
    if (modo === 'recorrente') {
      var fim = vData('c_fim'); if (v('c_fim') && !fim) throw new Error('Data final da recorrência inválida.');
      if (fim && fim < data) throw new Error('A data final não pode ser anterior à primeira data.');
      d.recorrente = true; d.periodicidade = v('c_per'); d.fim = fim; d.variavel = vari;
    } else if (modo === 'parcelado') {
      var n = parseInt(v('c_n'), 10), k = parseInt(v('c_k'), 10) || 1;
      if (!(n >= 2 && n <= 360)) throw new Error('Informe em quantas parcelas o valor será recebido (mínimo 2).');
      if (!(k >= 1 && k <= n)) throw new Error('A parcela que está lançando deve estar entre 1 e ' + n + '.');
      d.parcelado = true; d.totalParcelas = n; d.parcelaAtual = k; d.variavel = vari;
      if (rv('c_por') === 'total') d.valorTotal = valor; else d.valorParcela = valor;
    } else if (est === 'recebido') { d.jaRecebido = true; d.dataRecebimento = data; }
    else d.variavel = vari;
    var run = function (perm) {
      d.permitirDup = perm; var out = F.criarCredito(E, d, h);
      if (rec && est === 'recebido') { var pri = out.filter(function (l) { return l.vencimento === data; })[0]; if (pri) F.registrarPagamento(E, pri.id, { data: data, valor: modo === 'parcelado' ? pri.valor : valor, quitar: true }, h); }
      if (est === 'recebido' && data === h) E.config.perguntaDia = h;
      salvar(); dirty = false;
      UI.ultimo = '✔ ' + (out.length > 1 ? out.length + ' lançamentos criados: ' : (est === 'recebido' ? 'Entrada registrada: ' : 'Recebível previsto lançado: ')) + d.descricao + ' (' + F.brl(valor) + ').';
      if (outro) { UI.p = { data: data, recebido: est === 'recebido' }; }
      render(); window.scrollTo(0, 0); toast('Crédito salvo.', 'ok');
      if (!outro) { /* permanece no formulário vazio para a próxima entrada */ }
    };
    try { run(false); }
    catch (e) {
      if (e.duplicado) confirmar('Já existe um crédito igual nesse dia e valor. Lançar mesmo assim?', function () { try { run(true); } catch (x) { msgErro(f, x.message); } }, { ok: 'Lançar mesmo assim', cancel: 'Revisar', titulo: 'Possível duplicidade' });
      else throw e;
    }
  } catch (e) { msgErro(f, e.message); }
};

/* ---------- Lista de lançamentos ---------- */
function filtroDescricao(f) {
  var c = [];
  if (f.tipo) c.push(f.tipo === 'D' ? 'Débitos' : 'Créditos');
  if (f.de || f.ate) c.push((f.de ? D(f.de) : '…') + ' a ' + (f.ate ? D(f.ate) : '…'));
  if (f.situacao) c.push('situação: ' + f.situacao);
  if (f.aberto) c.push('em aberto');
  if (f.comPagamento) c.push('com ' + (f.tipo === 'C' ? 'recebimento' : 'pagamento'));
  if (f.categoriaId) c.push(catNome(f.categoriaId));
  if (f.classe) c.push(NOME_CLASSE[f.classe]);
  if (f.origem) c.push('origem: ' + f.origem);
  if (f.localizacaoId) c.push(locNome(f.localizacaoId));
  if (f.cartaoId) c.push('cartão ' + cartaoNome(f.cartaoId));
  if (f.instituicaoId) c.push(instNome(f.instituicaoId));
  return c;
}
TELAS.lista = function (p) {
  var h = hoje();
  if (UI.fListaFor !== p) { UI.fLista = Object.assign({}, p.filtro || {}); UI.fListaFor = p; UI.limite = 80; UI.busca = ''; }
  var f = UI.fLista, fq = Object.assign({}, f, { incluirNaoContabilizados: true, incluirCancelados: f.situacao === 'cancelado' });
  var ls = F.filtrar(E, h, fq);
  if (UI.busca) { var b = UI.busca.toLowerCase(); ls = ls.filter(function (l) { return (l.descricao + ' ' + l.origem + ' ' + catNome(l.categoriaId)).toLowerCase().indexOf(b) >= 0; }); }
  var idx = F.indiceFaturas(E), totD = 0, totC = 0, abD = 0, abC = 0;
  ls.forEach(function (l) { if (!F.contabiliza(l, idx)) return; if (l.tipo === 'D') { totD += l.valor; abD += F.resto(l); } else { totC += l.valor; abC += F.resto(l); } });
  var cats = (f.tipo === 'C' ? E.cadastros.categoriasCredito : f.tipo === 'D' ? E.cadastros.categoriasDebito : E.cadastros.categoriasDebito.concat(E.cadastros.categoriasCredito));
  var o = '<h2 class="pg">' + esc(p.titulo || 'Lançamentos') + '</h2>' + (UI.ultimo ? '<div class="msg info" role="status">' + esc(UI.ultimo) + '</div>' : ''); UI.ultimo = '';
  var chips = filtroDescricao(f);
  if (chips.length) o += '<div class="msg info" style="display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap"><span>Filtro: ' + chips.map(esc).join(' · ') + '</span><button class="btn peq sec2" data-act="listaLimpar">Limpar</button></div>';
  o += '<div class="seg">' + [['', 'Todos'], ['D', 'Débitos'], ['C', 'Créditos']].map(function (x) { return '<button data-act="listaTipo" data-v="' + x[0] + '"' + ((f.tipo || '') === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  o += acc('flista', 'Mais filtros', '<div class="g2 q">' +
    fSel('l_sit', 'Situação', f.tipo === 'C' ? SIT_CRE : SIT_DEB, f.situacao || '', { attrs: 'data-chg="listaSel" data-k="situacao"' }) +
    fSel('l_cat', 'Categoria', listaOpc(cats, 'Todas'), f.categoriaId || '', { attrs: 'data-chg="listaSel" data-k="categoriaId"' }) + '</div>' +
    '<div class="g2 q">' + fData('l_de', 'De', f.de || '') + fData('l_ate', 'Até', f.ate || '') + '</div>' +
    '<label class="chk"><input type="checkbox" id="l_aberto"' + (f.aberto ? ' checked' : '') + '> Somente o que ainda está em aberto</label>' +
    fCampo('l_busca', 'Buscar por texto', UI.busca || '') + '<button class="btn peq" data-act="listaAplicar">Aplicar</button>');
  o += '<div class="card"><div class="linha-total"><span>' + plural(ls.length, 'lançamento', 'lançamentos') + '</span><b></b></div>' +
    (totD ? '<div class="linha-total"><span>Débitos: ' + R(totD) + '</span><span>em aberto <b>' + R(abD) + '</b></span></div>' : '') +
    (totC ? '<div class="linha-total"><span>Créditos: ' + R(totC) + '</span><span>em aberto <b>' + R(abC) + '</b></span></div>' : '') + '</div>';
  if (!ls.length) return o + '<div class="card vazio">Nenhum lançamento encontrado com esse filtro.</div>';
  o += '<div class="lst">' + ls.slice(0, UI.limite).map(function (l) { return linhaLanc(l, h, true); }).join('') + '</div>';
  if (ls.length > UI.limite) o += '<div class="btns"><button class="btn sec2" data-act="listaMais">Mostrar mais (' + (ls.length - UI.limite) + ')</button></div>';
  return o;
};
ACOES.listaTipo = function (t) { UI.fLista.tipo = t.dataset.v || undefined; delete UI.fLista.situacao; delete UI.fLista.categoriaId; render(true); };
ACOES.listaSel = function (t) { UI.fLista[t.dataset.k] = t.value || undefined; render(true); };
ACOES.listaLimpar = function () { UI.fLista = {}; UI.busca = ''; render(true); };
ACOES.listaMais = function () { UI.limite += 80; render(true); };
ACOES.listaAplicar = function () {
  var de = vData('l_de'), ate = vData('l_ate');
  if ((v('l_de') && !de) || (v('l_ate') && !ate)) return toast('Data inválida. Use dd/mm/aaaa.', 'erro');
  UI.fLista.de = de || undefined; UI.fLista.ate = ate || undefined; UI.fLista.aberto = qs('#l_aberto').checked || undefined; UI.busca = v('l_busca'); UI.ab.flista = false; render(true);
};

/* ---------- Detalhe do lançamento ---------- */
ACOES.detalhe = function (t) { abrirDetalhe(t.dataset.id); };
function abrirDetalhe(id) {
  var l = F.achar(E, id); if (!l) return toast('Lançamento não encontrado.', 'erro');
  var h = hoje(), sit = F.situacao(l, h, E.config), r = F.resto(l), re = F.realizado(l), D_ = l.tipo === 'D', idx = F.indiceFaturas(E);
  function ln(k, val) { return val ? '<div class="linha-total"><span class="sub">' + k + '</span><span style="text-align:right">' + val + '</span></div>' : ''; }
  var c = '<div class="card" style="box-shadow:none;border:1px solid var(--linha)"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:6px"><b style="font-size:17px">' + esc(l.descricao) + '</b><span class="chip ' + sit.k + '">' + esc(sit.t) + '</span></div>' +
    ln('Tipo', D_ ? 'Débito' : 'Crédito') + ln('Categoria', esc(catNome(l.categoriaId))) + ln(D_ ? 'Classe' : 'Origem', D_ ? esc(NOME_CLASSE[l.classe] || '') : esc(l.origem)) +
    ln('Localização', esc(locNome(l.localizacaoId))) + ln('Cartão', esc(cartaoNome(l.cartaoId)) + (l.tipoCartao ? ' (' + (l.tipoCartao === 'fatura' ? 'fatura' : 'compra') + ')' : '')) + ln('Instituição', esc(instNome(l.instituicaoId))) +
    ln('Parcela', l.parcela ? F.rotuloParcela(l.parcela) + ' (' + l.parcela.n + 'ª de ' + l.parcela.total + ')' : '') + ln('Data da compra', l.dataCompra ? D(l.dataCompra) : '') +
    ln(D_ ? 'Vencimento' : 'Data prevista', D(l.vencimento)) + ln('Valor', '<b>' + R(l.valor) + '</b>') + ln('Valor original', l.valorOriginal != null ? R(l.valorOriginal) : '') +
    ln(D_ ? 'Já pago' : 'Já recebido', re ? R(re) : '') + ln('Restante', r ? '<b>' + R(r) + '</b>' : '') + ln('Observações', esc(l.obs).replace(/\n/g, '<br>')) +
    (l.tipo === 'D' && !F.contabiliza(l, idx) ? '<div class="msg info">Esta compra é coberta por uma fatura do mesmo cartão e mês; não é somada duas vezes.</div>' : '') +
    (l.comprovante ? '<div style="margin-top:8px"><span class="sub">Comprovante</span><br><img alt="Comprovante" src="' + l.comprovante + '" style="max-width:100%;max-height:220px;border-radius:10px;border:1px solid var(--linha)"></div>' : '') + '</div>';
  if (l.pagamentos.length) c += '<h3>' + (D_ ? 'Pagamentos' : 'Recebimentos') + '</h3><div class="card" style="box-shadow:none;border:1px solid var(--linha)">' + l.pagamentos.map(function (p) { return '<div class="linha-total"><span>' + D(p.data) + (p.obs ? ' · ' + esc(p.obs) : '') + '</span><b>' + R(p.valor) + '</b></div>'; }).join('') + '</div>';
  var A = '<div class="btns">';
  if (!l.cancelado && r > 0) A += '<button class="btn" data-act="baixa" data-id="' + esc(id) + '">' + (D_ ? 'Registrar pagamento' : 'Registrar recebimento') + '</button><button class="btn sec2" data-act="adiar" data-id="' + esc(id) + '">Adiar</button>';
  if (!l.cancelado && !D_ && r > 0 && !l.naoRecebido) A += '<button class="btn sec2" data-act="naoRec" data-id="' + esc(id) + '">Não recebido</button>';
  if (!l.cancelado && !D_ && r > 0 && (re > 0 || l.naoRecebido || l.vencimento < h)) A += '<button class="btn sec2" data-act="novaPrev" data-id="' + esc(id) + '">Nova previsão do saldo</button>';
  if (F.ehFatura(l) && !l.cancelado) A += '<button class="btn sec2" data-act="faturaAbrir" data-id="' + esc(id) + '">Abrir fatura (compras)</button>';
  if (!l.cancelado) A += '<button class="btn sec2" data-act="editar" data-id="' + esc(id) + '">Editar</button>';
  if (l.recorrenciaId && !l.cancelado) A += '<button class="btn sec2" data-act="recValor" data-id="' + esc(id) + '">Mudar valor daqui pra frente</button><button class="btn sec2" data-act="recFim" data-id="' + esc(id) + '">Encerrar recorrência</button>';
  A += l.cancelado ? '<button class="btn sec2" data-act="reabrir" data-id="' + esc(id) + '">Reabrir</button>' : '<button class="btn perigo" data-act="cancelarL" data-id="' + esc(id) + '">Cancelar lançamento</button>';
  A += '</div>';
  c += A;
  c += acc('hist' + id, 'Histórico de alterações (' + (l.historico || []).length + ')', '<div>' + (l.historico || []).slice().reverse().map(function (x) {
    return '<div class="linha-total" style="display:block"><b>' + esc(x.acao) + '</b> <span class="sub">' + new Date(x.em).toLocaleString('pt-BR') + '</span><div class="sub">' + esc(x.detalhe) + '</div></div>'; }).join('') + '</div>');
  abrirModal({ titulo: D_ ? 'Débito' : 'Crédito', corpo: c, foco: false });
}
function fimLanc(msg) { salvar(); fecharModal(true); render(true); if (msg) toast(msg, 'ok'); }
function nomeBaixa(l) { return l.tipo === 'D' ? 'pagamento' : 'recebimento'; }

function re_(l) { return F.realizado(l) > 0; }
function dicaMedia(l) { var m = F.mediaRecebidosIrmaos(E, l); return m ? ' Média dos últimos ' + m.n + ' recebimentos: <b>' + R(m.media) + '</b>.' : ''; }
ACOES.baixa = function (t) {
  var l = F.achar(E, t.dataset.id); if (!l) return; var h = hoje(), r = F.resto(l), D_ = l.tipo === 'D';
  var corpo = '<div class="sub" style="margin-bottom:8px"><b>' + esc(l.descricao) + '</b> · ' + (D_ ? 'vence ' : 'previsto para ') + D(l.vencimento) + ' · falta ' + R(r) + '</div>' +
    (l.variavel && !re_(l) ? '<div class="msg info">Valor <b>variável</b>: o previsto é só uma estimativa. Informe o valor real recebido.' + dicaMedia(l) + '</div>' : '') +
    fData('b_data', D_ ? 'Data real do pagamento' : 'Data real do recebimento', h) + fMoeda('b_valor', D_ ? 'Valor efetivamente pago' : 'Valor efetivamente recebido', r) +
    '<span class="sub">O que aconteceu?</span>' + radios('b_modo', [['quitar', D_ ? 'Quitei (este é o valor final)' : 'Recebi tudo (este é o valor final)'], ['parcial', 'Foi parcial (o restante continua pendente)']], 'quitar') +
    (l.cartaoId ? '' : fSel('b_conta', D_ ? 'Conta de onde saiu' : 'Conta que recebeu', listaOpc(E.cadastros.instituicoes, '— sem conta definida —'), l.instituicaoId || '')) +
    '<label class="f"><span>Comprovante (foto ou print, opcional)</span><input type="file" id="b_file" accept="image/*"></label><label class="f"><span>Observação (opcional)</span><input type="text" id="b_obs" maxlength="200"></label>';
  abrirModal({ titulo: D_ ? 'Registrar pagamento' : 'Registrar recebimento', corpo: corpo, rastrear: true,
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="baixaOk" data-id="' + esc(l.id) + '">Confirmar</button>' });
};
ACOES.baixaOk = function (t) {
  var id = t.dataset.id, l = F.achar(E, id), h = hoje(), data = vData('b_data'), valor = vMoeda('b_valor'), modo = rv('b_modo');
  if (!data) return toast('Data inválida (dd/mm/aaaa).', 'erro');
  if (data > h) return toast('A data real não pode ser futura. Para agendar, use "Adiar".', 'erro');
  if (!(valor > 0)) return toast('Informe o valor.', 'erro');
  var fil = qs('#b_file').files[0], obs = v('b_obs');
  var go = function (comp) {
    try {
      if (qs('#b_conta') && v('b_conta') !== (l.instituicaoId || '')) F.editar(E, id, { instituicaoId: v('b_conta') });
      F.registrarPagamento(E, id, { data: data, valor: valor, quitar: modo === 'quitar', obs: obs, comprovante: comp }, h);
      if (l.tipo === 'C' && data === h) E.config.perguntaDia = h;
      fimLanc(l.tipo === 'D' ? 'Pagamento registrado.' : 'Recebimento registrado.');
    } catch (e) { toast(e.message, 'erro'); }
  };
  if (fil) lerComprovante(fil, go); else go('');
};
ACOES.adiar = function (t) {
  var l = F.achar(E, t.dataset.id); if (!l) return;
  abrirModal({ titulo: 'Adiar ' + (l.tipo === 'D' ? 'vencimento' : 'recebimento'), rastrear: true,
    corpo: '<div class="sub" style="margin-bottom:8px">' + esc(l.descricao) + ' · hoje em ' + D(l.vencimento) + '</div>' + fData('a_data', 'Nova data', l.vencimento),
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="adiarOk" data-id="' + esc(l.id) + '">Adiar</button>' });
};
ACOES.adiarOk = function (t) { var d = vData('a_data'); if (!d) return toast('Data inválida (dd/mm/aaaa).', 'erro'); try { F.adiar(E, t.dataset.id, d); fimLanc('Data atualizada.'); } catch (e) { toast(e.message, 'erro'); } };
ACOES.naoRec = function (t) { confirmar('Marcar como não recebido? Enquanto a data passou, ele aparece como inadimplido e sai da projeção.', function () { try { F.marcarNaoRecebido(E, t.dataset.id); fimLanc('Marcado como não recebido.'); } catch (e) { toast(e.message, 'erro'); } }, { ok: 'Marcar' }); };
ACOES.novaPrev = function (t) {
  var l = F.achar(E, t.dataset.id); if (!l) return;
  abrirModal({ titulo: 'Nova previsão do saldo', rastrear: true,
    corpo: '<div class="sub" style="margin-bottom:8px">O saldo pendente de <b>' + R(F.resto(l)) + '</b> vira um novo recebível previsto. O que já entrou fica registrado.</div>' + fData('np_data', 'Nova data prevista', F.addDias(hoje(), 7)),
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="novaPrevOk" data-id="' + esc(l.id) + '">Registrar</button>' });
};
ACOES.novaPrevOk = function (t) { var d = vData('np_data'); if (!d) return toast('Data inválida.', 'erro'); try { F.novaPrevisao(E, t.dataset.id, d, hoje()); fimLanc('Nova previsão registrada.'); } catch (e) { toast(e.message, 'erro'); } };
ACOES.cancelarL = function (t) { confirmar('Cancelar este lançamento? Ele deixa de contar nos saldos, mas o histórico é mantido e você pode reabrir depois.', function () { F.cancelar(E, t.dataset.id, 'Cancelado pelo usuário'); fimLanc('Lançamento cancelado.'); }, { ok: 'Cancelar lançamento', cancel: 'Voltar', perigo: true }); };
ACOES.reabrir = function (t) { F.reabrir(E, t.dataset.id); fimLanc('Lançamento reaberto.'); };
ACOES.editar = function (t) {
  var l = F.achar(E, t.dataset.id); if (!l) return; var D_ = l.tipo === 'D';
  var corpo = fCampo('e_desc', 'Descrição', l.descricao) + fMoeda('e_valor', 'Valor', l.valor, { dica: F.realizado(l) ? 'Não pode ser menor que ' + F.brl(F.realizado(l)) + ' (já ' + (D_ ? 'pago' : 'recebido') + ').' : '' }) +
    fData('e_venc', D_ ? 'Vencimento' : 'Data prevista', l.vencimento) + fSel('e_cat', 'Categoria', listaOpc(D_ ? E.cadastros.categoriasDebito : E.cadastros.categoriasCredito, '— sem categoria —'), l.categoriaId) +
    (D_ ? fSel('e_loc', 'Localização', listaOpc(E.cadastros.localizacoes, 'Sem localização'), l.localizacaoId) + fSel('e_classe', 'Tipo de obrigação', CLASSES, l.classe) : fCampo('e_origem', 'Origem', l.origem)) +
    '<label class="f"><span>Observações</span><textarea id="e_obs" maxlength="500">' + esc(l.obs) + '</textarea></label>' + (l.recorrenciaId ? '<div class="msg info">Edita só esta ocorrência. Para mudar as próximas, use "Mudar valor daqui pra frente".</div>' : '');
  abrirModal({ titulo: 'Editar lançamento', corpo: corpo, rastrear: true, rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="editarOk" data-id="' + esc(l.id) + '">Salvar</button>' });
};
ACOES.editarOk = function (t) {
  var l = F.achar(E, t.dataset.id), venc = vData('e_venc'); if (!venc) return toast('Data inválida.', 'erro');
  var c = { descricao: v('e_desc'), valor: vMoeda('e_valor'), vencimento: venc, categoriaId: v('e_cat'), obs: qs('#e_obs').value };
  if (!c.descricao) return toast('Informe a descrição.', 'erro');
  if (l.tipo === 'D') { c.localizacaoId = v('e_loc'); c.classe = v('e_classe'); } else c.origem = v('e_origem');
  try { F.editar(E, t.dataset.id, c); fimLanc('Lançamento atualizado.'); } catch (e) { toast(e.message, 'erro'); }
};
ACOES.recValor = function (t) {
  var l = F.achar(E, t.dataset.id); if (!l) return;
  abrirModal({ titulo: 'Mudar valor da recorrência', rastrear: true,
    corpo: '<div class="sub" style="margin-bottom:8px">Altera só as ocorrências ainda em aberto, a partir da data escolhida. O que já foi ' + (l.tipo === 'D' ? 'pago' : 'recebido') + ' não muda.</div>' + fMoeda('rv_valor', 'Novo valor', l.valor) + fData('rv_de', 'A partir de', l.vencimento),
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="recValorOk" data-id="' + esc(l.id) + '">Aplicar</button>' });
};
ACOES.recValorOk = function (t) {
  var l = F.achar(E, t.dataset.id), val = vMoeda('rv_valor'), de = vData('rv_de'); if (!(val > 0) || !de) return toast('Informe o valor e a data.', 'erro');
  var n = F.alterarValorRecorrencia(E, l.recorrenciaId, val, de); fimLanc(plural(n, 'ocorrência atualizada', 'ocorrências atualizadas') + '.');
};
ACOES.recFim = function (t) {
  var l = F.achar(E, t.dataset.id); if (!l) return;
  abrirModal({ titulo: 'Encerrar recorrência', rastrear: true,
    corpo: '<div class="sub" style="margin-bottom:8px">As ocorrências <b>depois</b> da data escolhida e sem movimento serão canceladas (o histórico fica guardado).</div>' + fData('rf_data', 'Última ocorrência válida', l.vencimento),
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn perigo" data-act="recFimOk" data-id="' + esc(l.id) + '">Encerrar</button>' });
};
ACOES.recFimOk = function (t) { var l = F.achar(E, t.dataset.id), d = vData('rf_data'); if (!d) return toast('Data inválida.', 'erro'); var n = F.encerrarRecorrencia(E, l.recorrenciaId, d); fimLanc('Recorrência encerrada (' + plural(n, 'ocorrência cancelada', 'ocorrências canceladas') + ').'); };

/* ===== Fluxo de Caixa: calendário, linha do tempo e lista ===== */
ACOES.setU = function (t) { UI[t.dataset.k] = t.dataset.v; render(true); };
ACOES.anoMov = function (t) { UI.ano = (UI.ano || +hoje().slice(0, 4)) + (+t.dataset.n); render(true); };

function agrega(s, de, ate) {
  var r = { entR: 0, entP: 0, saiR: 0, saiP: 0, saldo: null, min: null, temMov: false }, d, x;
  for (d = de; d <= ate; d = F.addDias(d, 1)) {
    x = s[d]; if (!x || typeof x !== 'object') continue;
    r.entR += x.entR; r.entP += x.entP; r.saiR += x.saiR; r.saiP += x.saiP; r.saldo = x.saldoProjetado;
    if (r.min == null || x.saldoProjetado < r.min) r.min = x.saldoProjetado;
  }
  r.temMov = !!(r.entR || r.entP || r.saiR || r.saiP);
  return r;
}

TELAS.fluxo = function () {
  var h = hoje(), ym = mesInit('mesFluxo'), ini = F.inicioMes(ym), fim = F.fimMes(ym);
  if (!UI.ano) UI.ano = +h.slice(0, 4);
  var cal = F.calendarioMes(E, ym, h), tot = { entR: 0, entP: 0, saiR: 0, saiP: 0 }, saldoFim = null;
  cal.dias.forEach(function (d) { tot.entR += d.entR; tot.entP += d.entP; tot.saiR += d.saiR; tot.saiP += d.saiP; if (d.saldo != null) saldoFim = d.saldo; });
  var S = F.saldos(E, h);
  var o = '<h2 class="pg">Fluxo de Caixa</h2>';
  o += '<div class="grid">' +
    '<div class="kpi" style="border-left:5px solid var(--azul)"><small>Disponível agora (realizado)</small><b>' + R(S.realizado) + '</b><span class="s">dinheiro de verdade</span></div>' +
    kpi('Comprometido no mês', R(tot.saiP), 'a pagar · pendente', { filtro: { tipo: 'D', de: ini, ate: fim, aberto: true }, titulo: 'A pagar em ' + F.nomeMes(ym) }, tot.saiP ? 'neg' : '') +
    kpi('Previsto a receber no mês', R(tot.entP), 'ainda é previsão', { filtro: { tipo: 'C', de: ini, ate: fim, aberto: true }, titulo: 'A receber em ' + F.nomeMes(ym) }, 'pend dell') +
    '<div class="kpi' + (saldoFim != null && saldoFim < 0 ? ' neg' : ' pos') + '" style="border:1px dashed var(--dell)"><small>' + (saldoFim != null && saldoFim < 0 ? 'Poderá faltar até o fim do mês' : 'Poderá sobrar no fim do mês') + '</small><b>' + (saldoFim == null ? '—' : R(saldoFim)) + '</b><span class="s">estimativa, não é saldo bancário</span></div></div>';
  if (cal.primeiroNegativo) o += '<button class="prox vermelho" data-act="dia" data-d="' + cal.primeiroNegativo + '"><span><b>Risco de saldo negativo a partir de ' + D(cal.primeiroNegativo) + '</b>Toque para ver o que pesa nesse dia</span></button>';
  else o += '<div class="prox verde"><span><b>Nenhum dia com saldo projetado negativo em ' + F.nomeMes(ym) + '</b></span></div>';
  o += '<div class="leg" style="margin-top:12px"><span><i class="d"></i>Realizado (já aconteceu)</span><span><i class="c"></i>Comprometido (a pagar)</span><span><i class="p"></i>Previsto (a receber)</span></div>';
  o += '<div class="seg" role="tablist">' + [['cal', 'Calendário'], ['linha', 'Linha do tempo'], ['lista', 'Lista']].map(function (x) {
    return '<button role="tab" data-act="setU" data-k="fluxoTab" data-v="' + x[0] + '"' + (UI.fluxoTab === x[0] ? ' class="on" aria-selected="true"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  if (UI.fluxoTab === 'cal') o += mesNav('mesFluxo') + htmlCalendario(cal, h);
  else if (UI.fluxoTab === 'linha') o += htmlLinha(ym, h);
  else o += mesNav('mesFluxo') + htmlListaFluxo(ini, fim, h);
  return o;
};

function htmlCalendario(c, h) {
  var A = E.config.alertaDias, hd = 'DSTQQSS'.split('').map(function (x) { return '<div class="sem">' + x + '</div>'; }).join(''), cells = '', i;
  for (i = 0; i < c.primeiraSemana; i++) cells += '<div class="dia vz"></div>';
  c.dias.forEach(function (x) {
    var cls = 'dia' + (x.hoje ? ' hj' : '') + (x.negativo ? ' neg' : '') + (x.saiP > 0 && x.data >= h && F.diffDias(x.data, h) <= A ? ' venc' : '');
    var e = (x.entR ? '<span class="e r">+' + compacto(x.entR) + '</span>' : '') + (x.entP ? '<span class="e p">+' + compacto(x.entP) + '</span>' : '');
    var s = (x.saiR ? '<span class="s r">-' + compacto(x.saiR) + '</span>' : '') + (x.saiP ? '<span class="s p">-' + compacto(x.saiP) + '</span>' : '');
    var sd = x.saldo == null ? '' : '<span class="sd">' + compacto(x.saldo) + '</span>';
    var al = 'Dia ' + (+x.data.slice(8)) + (OCULTAR ? '' : ': entradas ' + F.brl(x.entR + x.entP) + ', saídas ' + F.brl(x.saiR + x.saiP) + (x.saldo == null ? '' : ', saldo ' + F.brl(x.saldo))) + (x.negativo ? ', saldo negativo' : '');
    cells += '<button class="' + cls + '" data-act="dia" data-d="' + x.data + '" aria-label="' + esc(al) + '"><b>' + (+x.data.slice(8)) + '</b>' + e + s + sd + '</button>';
  });
  return '<div class="cal" role="grid">' + hd + cells + '</div><div class="sub" style="margin-top:8px">Cada dia mostra: <span style="color:var(--pos)">entradas</span>, <span style="color:var(--neg)">saídas</span> e o saldo projetado ao fim do dia. Itálico tracejado = previsto. Toque em um dia para ver os lançamentos.</div>';
}

function grafSaldo(pontos, rotulos) {
  if (OCULTAR) return '<div class="ocultado">Gráfico oculto enquanto os valores estiverem ocultos</div>';
  if (pontos.length < 2) return '';
  var W = 600, H = 170, pad = 14, min = Math.min.apply(null, pontos.concat([0])), max = Math.max.apply(null, pontos.concat([0]));
  if (max === min) max = min + 100;
  function X(i) { return pad + (W - 2 * pad) * i / (pontos.length - 1); }
  function Y(v) { return pad + (H - 2 * pad) * (1 - (v - min) / (max - min)); }
  var pts = pontos.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
  var y0 = Y(0).toFixed(1), area = pad + ',' + y0 + ' ' + pts + ' ' + (W - pad) + ',' + y0;
  var negs = pontos.map(function (v, i) { return v < 0 ? '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="3" fill="#c4251d"/>' : ''; }).join('');
  return '<svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolução do saldo projetado"><polygon points="' + area + '" fill="rgba(0,118,206,.12)"/>' +
    '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + y0 + '" y2="' + y0 + '" stroke="#5b6080" stroke-dasharray="4 4" stroke-width="1"/>' +
    '<polyline points="' + pts + '" fill="none" stroke="#0076CE" stroke-width="2.5" stroke-linejoin="round"/>' + negs +
    '<text x="' + pad + '" y="' + (H - 2) + '" font-size="11" fill="#5b6080">' + esc(rotulos[0]) + '</text><text x="' + (W - pad) + '" y="' + (H - 2) + '" text-anchor="end" font-size="11" fill="#5b6080">' + esc(rotulos[1]) + '</text></svg>';
}

function celMov(real, prev, sinal) {
  var h = '';
  if (real) h += '<div style="font-weight:700">' + sinal + RS(real) + '</div>';
  if (prev) h += '<div style="font-style:italic;color:var(--mut);border-bottom:1px dashed var(--mut);display:inline-block">' + sinal + RS(prev) + ' prev.</div>';
  return h || '<span class="sub">—</span>';
}

function htmlLinha(ym, h) {
  var g = UI.fluxoGran, ini, fim, rows = [], pontos = [], rot = ['', ''], o = '';
  o += '<div class="seg">' + [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].map(function (x) {
    return '<button data-act="setU" data-k="fluxoGran" data-v="' + x[0] + '"' + (g === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  var fimBusca;
  if (g === 'dia' || g === 'semana') { ini = F.inicioMes(ym); fim = F.fimMes(ym); o += mesNav('mesFluxo'); }
  else if (g === 'mes') { ini = UI.ano + '-01-01'; fim = UI.ano + '-12-31'; o += '<div class="mes-nav"><button data-act="anoMov" data-n="-1" aria-label="Ano anterior">' + ic('chevL') + '</button><b>' + UI.ano + '</b><button data-act="anoMov" data-n="1" aria-label="Próximo ano">' + ic('chevR') + '</button></div>'; }
  else { ini = (+h.slice(0, 4) - 2) + '-01-01'; fim = (+h.slice(0, 4) + 2) + '-12-31'; }
  var s = F.serieDiaria(E, h, fim), d, x;
  if (g === 'dia') {
    for (d = ini; d <= fim; d = F.addDias(d, 1)) { x = s[d]; if (x) pontos.push(x.saldoProjetado); }
    rot = [dd(ini), dd(fim)];
    for (d = ini; d <= fim; d = F.addDias(d, 1)) {
      x = s[d]; if (!x) continue;
      if (x.entR || x.entP || x.saiR || x.saiP || d === h) rows.push({ k: d, t: dd(d) + ' · ' + DIAS_SEM[F.diaSemana(d)].slice(0, 3), a: { entR: x.entR, entP: x.entP, saiR: x.saiR, saiP: x.saiP, saldo: x.saldoProjetado }, hoje: d === h });
    }
  } else if (g === 'semana') {
    var w = F.inicioSemana(ini);
    for (; w <= fim; w = F.addDias(w, 7)) {
      var a = agrega(s, w < ini ? ini : w, F.fimSemana(w) > fim ? fim : F.fimSemana(w)); if (a.saldo != null) pontos.push(a.saldo);
      rows.push({ k: w, t: dd(w < ini ? ini : w) + ' a ' + dd(F.fimSemana(w) > fim ? fim : F.fimSemana(w)), a: a, de: w < ini ? ini : w, ate: F.fimSemana(w) > fim ? fim : F.fimSemana(w) });
    }
    rot = ['sem. 1', 'última'];
  } else if (g === 'mes') {
    for (var m = 1; m <= 12; m++) {
      var ym2 = UI.ano + '-' + (m < 10 ? '0' : '') + m, a2 = agrega(s, F.inicioMes(ym2), F.fimMes(ym2)); if (a2.saldo != null) pontos.push(a2.saldo);
      rows.push({ k: ym2, t: F.MESES[m - 1], a: a2, de: F.inicioMes(ym2), ate: F.fimMes(ym2), mes: ym2 });
    }
    rot = ['jan', 'dez'];
  } else {
    var y0 = +h.slice(0, 4) - 2;
    for (var yy = y0; yy <= y0 + 4; yy++) { var a3 = agrega(s, yy + '-01-01', yy + '-12-31'); if (a3.saldo != null) pontos.push(a3.saldo); rows.push({ k: yy, t: String(yy), a: a3 }); }
    rot = [String(y0), String(y0 + 4)];
  }
  o += '<div class="card">' + grafSaldo(pontos, rot) + '<div class="sub">Linha: saldo projetado ao fim de cada período (estimativa). Pontos vermelhos: saldo negativo.</div></div>';
  if (!rows.length) return o + '<div class="card vazio">Nenhuma movimentação neste período.</div>';
  o += '<div class="card rolar"><table class="tb"><thead><tr><th>Período</th><th class="n">Entradas</th><th class="n">Saídas</th><th class="n">Saldo proj.</th></tr></thead><tbody>';
  rows.forEach(function (r) {
    var neg = r.a.saldo != null && r.a.saldo < 0, alvo = g === 'dia' ? ' data-act="dia" data-d="' + r.k + '"' : (g === 'semana' ? ' data-act="lista"' + dp({ filtro: { de: r.de, ate: r.ate }, titulo: 'Semana ' + r.t }) : (g === 'mes' ? ' data-act="mesFluxoGo" data-m="' + r.mes + '"' : ''));
    o += '<tr class="' + (neg ? 'neg' : '') + '"' + alvo + (alvo ? ' style="cursor:pointer"' : '') + '><td><b>' + esc(r.t) + '</b>' + (r.hoje ? ' <span class="chip previsto">hoje</span>' : '') + '</td><td class="n">' + celMov(r.a.entR, r.a.entP, '+') + '</td><td class="n">' + celMov(r.a.saiR, r.a.saiP, '-') + '</td><td class="n"><b style="color:' + (neg && !OCULTAR ? 'var(--neg)' : 'inherit') + '">' + (r.a.saldo == null ? '—' : R(r.a.saldo)) + '</b></td></tr>';
  });
  return o + '</tbody></table></div>';
}
ACOES.mesFluxoGo = function (t) { UI.mesFluxo = t.dataset.m; UI.fluxoGran = 'dia'; render(); window.scrollTo(0, 0); };

function htmlListaFluxo(ini, fim, h) {
  var ex = F.extrato(E, h, { de: ini, ate: fim });
  if (!ex.linhas.length) return '<div class="card vazio">Nenhum lançamento neste mês.</div>';
  return extLinhasHtml(ex.linhas);
}

/* ---------- Detalhe do dia ---------- */
function lancsDoDia(d) {
  var h = hoje(), idx = F.indiceFaturas(E);
  return E.lancamentos.filter(function (l) {
    if (l.cancelado || !F.contabiliza(l, idx)) return false;
    if (l.vencimento === d) return true;
    if (l.pagamentos.some(function (p) { return p.data === d; })) return true;
    if (d === h && l.tipo === 'D' && F.resto(l) > 0 && l.vencimento < h) return true;
    return false;
  });
}
function linhaLanc(l, h, comAcao) {
  var sit = F.situacao(l, h, E.config), r = F.resto(l), re = F.realizado(l), coberta = l.tipo === 'D' && !l.cancelado && !F.contabiliza(l, IDXF);
  var sub = (coberta ? '<i>coberta pela fatura</i> · ' : '') + esc(catNome(l.categoriaId) || (l.tipo === 'C' ? 'Crédito' : 'Débito')) + (l.parcela ? ' · parcela ' + F.rotuloParcela(l.parcela) : '') + (l.variavel && r > 0 && !l.cancelado ? ' · <i>valor estimado</i>' : '') + chipFatura(l) + (l.cartaoId ? ' · ' + esc(cartaoNome(l.cartaoId)) : '') + (l.tipo === 'D' && l.vencimento < h && r > 0 ? ' · venceu ' + dd(l.vencimento) : '');
  var corpo = '<button class="it ' + l.tipo + (l.cancelado ? ' cancelado' : '') + '" data-act="detalhe" data-id="' + esc(l.id) + '"><span class="m"><b>' + esc(l.descricao) + '</b><small>' + sub + '</small></span>' +
    '<span class="v"><b>' + R(r > 0 && re > 0 ? r : l.valor) + '</b><span class="chip ' + sit.k + '">' + esc(sit.t) + '</span></span></button>';
  if (!comAcao || r <= 0 || l.cancelado) return corpo;
  return '<div class="lw" style="display:flex;gap:6px;align-items:stretch">' + corpo.replace('class="it ', 'style="flex:1" class="it ') +
    '<button class="btn peq" data-act="baixa" data-id="' + esc(l.id) + '" style="flex:none">' + (l.tipo === 'D' ? 'Pagar' : 'Receber') + '</button></div>';
}
ACOES.dia = function (t) {
  var d = t.dataset.d, h = hoje(), s = F.serieDiaria(E, h, d > h ? d : h), x = s[d] || { entR: 0, entP: 0, saiR: 0, saiP: 0, saldoRealizado: null, saldoProjetado: null };
  var ls = lancsDoDia(d);
  var corpo = '<div class="grid" style="grid-template-columns:1fr 1fr">' +
    '<div class="kpi"><small>Entradas</small><b style="color:var(--pos)">' + R(x.entR + x.entP) + '</b><span class="s">' + R(x.entR) + ' realizado · ' + R(x.entP) + ' previsto</span></div>' +
    '<div class="kpi"><small>Saídas</small><b style="color:var(--neg)">' + R(x.saiR + x.saiP) + '</b><span class="s">' + R(x.saiR) + ' pago · ' + R(x.saiP) + ' a pagar</span></div></div>' +
    (x.saldoProjetado == null ? '<div class="msg info">Este dia é anterior ao saldo inicial informado.</div>' :
      '<div class="card' + (x.saldoProjetado < 0 ? '" style="background:var(--neg-bg)' : '') + '"><div class="linha-total"><span>' + (d <= h ? 'Saldo realizado ao fim do dia' : 'Saldo realizado') + '</span><b>' + (x.saldoRealizado == null ? '—' : R(x.saldoRealizado)) + '</b></div>' +
      '<div class="linha-total"><span>Saldo projetado ao fim do dia <small class="sub">(estimativa)</small></span><b>' + R(x.saldoProjetado) + '</b></div></div>');
  corpo += ls.length ? '<div class="lst">' + ls.map(function (l) { return linhaLanc(l, h, true); }).join('') + '</div>' : '<div class="vazio">Nenhum lançamento neste dia.</div>';
  abrirModal({ titulo: D(d) + ' · ' + DIAS_SEM[F.diaSemana(d)], corpo: corpo, foco: false,
    rodape: '<button class="btn sec2" data-act="novoNoDia" data-t="lancD" data-d="' + d + '">+ Débito</button><button class="btn sec2" data-act="novoNoDia" data-t="lancC" data-d="' + d + '">+ Crédito</button>' });
};
ACOES.novoNoDia = function (t) { fecharModal(true); navegar(t.dataset.t, { data: t.dataset.d }); };

/* ===== Extratos personalizados: tela, CSV, PDF e impressão ===== */
var SIT_TODAS = [['', 'Todas'], ['previsto', 'Previsto'], ['pendente', 'Pendente'], ['parcial', 'Parcial'], ['quitado', 'Quitado'], ['recebido', 'Recebido'], ['vencido', 'Vencido'], ['inadimplido', 'Inadimplido'], ['cancelado', 'Cancelado']];
var EST_NOME = { realizado: 'Realizado', pendente: 'Pendente', projetado: 'Projetado', cancelado: 'Cancelado' };

function extInit() {
  if (!UI.fExt) UI.fExt = { modo: 'mes', ref: hoje(), de: '', ate: '', tipo: '', categoriaId: '', localizacaoId: '', inst: '', origem: '', classe: '', situacao: '' };
  return UI.fExt;
}
function periodoExt() {
  var x = extInit(), r = x.ref;
  if (x.modo === 'dia') return [r, r];
  if (x.modo === 'semana') return [F.inicioSemana(r), F.fimSemana(r)];
  if (x.modo === 'ano') return [r.slice(0, 4) + '-01-01', r.slice(0, 4) + '-12-31'];
  if (x.modo === 'custom') return [x.de, x.ate];
  return [F.inicioMes(F.mesDe(r)), F.fimMes(F.mesDe(r))];
}
function rotuloPeriodo() {
  var x = extInit(), p = periodoExt();
  if (x.modo === 'dia') return D(x.ref);
  if (x.modo === 'mes') return F.nomeMes(F.mesDe(x.ref));
  if (x.modo === 'ano') return x.ref.slice(0, 4);
  return (p[0] ? D(p[0]) : '…') + ' a ' + (p[1] ? D(p[1]) : '…');
}
function filtroExt() {
  var x = extInit(), p = periodoExt(), f = { de: p[0] || undefined, ate: p[1] || undefined };
  ['tipo', 'categoriaId', 'localizacaoId', 'origem', 'classe', 'situacao'].forEach(function (k) { if (x[k]) f[k] = x[k]; });
  if (x.inst) { var q = x.inst.split(':'); if (q[0] === 'c') f.cartaoId = q[1]; else f.instituicaoId = q[1]; }
  return f;
}
function destinoLanc(id) {
  var l = F.achar(E, id); if (!l) return '';
  if (l.tipo === 'C') return l.origem || '';
  return cartaoNome(l.cartaoId) || instNome(l.instituicaoId) || locNome(l.localizacaoId) || '';
}
function sinal(x) { return x.tipo === 'C' ? '+' : '-'; }

function extLinhasHtml(linhas, limite) {
  var lim = limite || 300, vis = linhas.slice(0, lim), o = '';
  o += '<div class="ext so-m">' + vis.map(function (x) {
    return '<button class="l ' + x.tipo + '" data-act="detalhe" data-id="' + esc(x.id) + '"><span><b>' + esc(x.descricao) + (x.parcela ? ' (' + F.rotuloParcela(x.parcela) + ')' : '') + '</b><br><small>' + D(x.data) + ' · ' + esc(catNome(x.categoriaId) || (x.tipo === 'C' ? 'Crédito' : 'Débito')) + (destinoLanc(x.id) ? ' · ' + esc(destinoLanc(x.id)) : '') + '</small></span>' +
      '<span class="v">' + sinal(x) + R(x.valor) + '<br><span class="chip ' + (x.estado === 'realizado' ? 'realizado' : x.estado === 'cancelado' ? 'cancelado' : x.estado) + '">' + EST_NOME[x.estado] + '</span> <span class="chip ' + x.sit.k + '">' + esc(x.sit.t) + '</span></span></button>';
  }).join('') + '</div>';
  o += '<div class="card rolar so-d"><table class="tb"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Origem / destino</th><th>Tipo</th><th>Estado</th><th>Situação</th><th class="n">Valor</th></tr></thead><tbody>' +
    vis.map(function (x) {
      return '<tr data-act="detalhe" data-id="' + esc(x.id) + '" style="cursor:pointer"><td>' + D(x.data) + (x.ref !== x.data ? '<br><small class="sub">venc. ' + dd(x.ref) + '</small>' : '') + '</td><td><b>' + esc(x.descricao) + '</b>' + (x.parcela ? ' <small class="sub">' + F.rotuloParcela(x.parcela) + '</small>' : '') + '</td><td>' + esc(catNome(x.categoriaId)) + '</td><td>' + esc(destinoLanc(x.id)) + '</td><td>' + (x.tipo === 'C' ? 'Crédito' : 'Débito') + '</td>' +
        '<td><span class="chip ' + (x.estado === 'realizado' ? 'realizado' : x.estado) + '">' + EST_NOME[x.estado] + '</span></td><td><span class="chip ' + x.sit.k + '">' + esc(x.sit.t) + '</span></td><td class="n"><b style="color:var(--' + (x.tipo === 'C' ? 'pos' : 'neg') + ')">' + sinal(x) + R(x.valor) + '</b></td></tr>';
    }).join('') + '</tbody></table></div>';
  if (linhas.length > lim) o += '<div class="btns naoimprime"><button class="btn sec2" data-act="extMais">Mostrar mais (' + (linhas.length - lim) + ')</button></div>';
  return o;
}
ACOES.extMais = function () { UI.limiteExt = (UI.limiteExt || 300) + 300; render(true); };

TELAS.extrato = function () {
  var x = extInit(), h = hoje(), f = filtroExt(), o = '<h2 class="pg">Extratos</h2>';
  o += '<div class="seg naoimprime">' + [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano'], ['custom', 'Personalizado']].map(function (m) {
    return '<button data-act="extModo" data-v="' + m[0] + '"' + (x.modo === m[0] ? ' class="on"' : '') + '>' + m[1] + '</button>'; }).join('') + '</div>';
  if (x.modo !== 'custom') o += '<div class="mes-nav naoimprime"><button data-act="extNav" data-n="-1" aria-label="Período anterior">' + ic('chevL') + '</button><b>' + esc(rotuloPeriodo()) + '</b><button data-act="extNav" data-n="1" aria-label="Próximo período">' + ic('chevR') + '</button></div>';
  else o += '<div class="g2 q naoimprime">' + fData('x_de', 'De', x.de) + fData('x_ate', 'Até', x.ate) + '</div><div class="btns naoimprime" style="margin:0 0 10px"><button class="btn peq" data-act="extAplicar">Gerar extrato</button></div>';
  o += '<div class="so-print"><h3>Extrato — ' + esc(rotuloPeriodo()) + '</h3><div class="sub">' + esc((E.perfil && E.perfil.nome) || '') + ' · gerado em ' + D(h) + '</div></div>';
  var ativos = ['tipo', 'categoriaId', 'localizacaoId', 'inst', 'origem', 'classe', 'situacao'].some(function (k) { return x[k]; });
  o += '<div class="naoimprime">' + acc('fext', 'Filtros avançados' + (ativos ? ' (ativos)' : ''), '<div class="g2 q">' +
    fSel('x_tipo', 'Tipo', [['', 'Créditos e débitos'], ['C', 'Só créditos'], ['D', 'Só débitos']], x.tipo, { attrs: 'data-chg="extSel" data-k="tipo"' }) +
    fSel('x_cat', 'Categoria / tipo de despesa', listaOpc(E.cadastros.categoriasDebito.concat(E.cadastros.categoriasCredito), 'Todas'), x.categoriaId, { attrs: 'data-chg="extSel" data-k="categoriaId"' }) +
    fSel('x_loc', 'Localização', listaOpc(E.cadastros.localizacoes, 'Todas'), x.localizacaoId, { attrs: 'data-chg="extSel" data-k="localizacaoId"' }) +
    fSel('x_inst', 'Cartão ou instituição', opcoesInst(), x.inst, { attrs: 'data-chg="extSel" data-k="inst"' }) +
    fSel('x_or', 'Origem do crédito', opcoesOrigem(), x.origem, { attrs: 'data-chg="extSel" data-k="origem"' }) +
    fSel('x_cl', 'Classe da obrigação', [['', 'Todas']].concat(CLASSES), x.classe, { attrs: 'data-chg="extSel" data-k="classe"' }) +
    fSel('x_sit', 'Situação do lançamento', SIT_TODAS, x.situacao, { attrs: 'data-chg="extSel" data-k="situacao"' }) + '</div>' +
    '<button class="btn sec2 peq" data-act="extLimpar">Limpar filtros</button>') + '</div>';
  if (x.modo === 'custom' && (!f.de || !f.ate)) return o + '<div class="msg info">Informe as duas datas e toque em "Gerar extrato".</div>';
  if (f.de && f.ate && f.de > f.ate) return o + '<div class="msg erro">A data inicial não pode ser depois da final.</div>';
  var ex = F.extrato(E, h, f), t = ex.totais;
  o += '<div class="grid">' +
    '<div class="kpi pos"><small>Entradas realizadas</small><b>' + R(t.entR) + '</b><span class="s">dinheiro que entrou</span></div>' +
    '<div class="kpi neg"><small>Saídas realizadas</small><b>' + R(t.saiR) + '</b><span class="s">dinheiro que saiu</span></div>' +
    '<div class="kpi ' + (t.resultadoReal < 0 ? 'neg' : 'pos') + '"><small>Resultado realizado</small><b>' + R(t.resultadoReal) + '</b><span class="s">entradas − saídas</span></div></div>';
  o += '<div class="grid">' +
    '<div class="kpi pend"><small>A receber (previsto)</small><b>' + R(t.entP) + '</b><span class="s">ainda é previsão</span></div>' +
    '<div class="kpi pend"><small>A pagar (pendente)</small><b>' + R(t.saiP) + '</b><span class="s">comprometido</span></div>' +
    '<div class="kpi pend ' + (t.resultadoProj < 0 ? 'neg' : '') + '"><small>Resultado projetado</small><b>' + R(t.resultadoProj) + '</b><span class="s">estimativa do período</span></div></div>';
  o += '<div class="btns naoimprime"><button class="btn sec2" data-act="extCsv">' + ic('download') + ' CSV</button><button class="btn sec2" data-act="extPdf">' + ic('download') + ' PDF</button><button class="btn sec2" data-act="extPrint">' + ic('printer') + ' Imprimir</button></div>';
  o += '<div class="sec"><h3>' + plural(ex.linhas.length, 'registro', 'registros') + '</h3></div>';
  o += ex.linhas.length ? extLinhasHtml(ex.linhas, UI.limiteExt) : '<div class="card vazio">Nenhum lançamento neste período com esses filtros.</div>';
  return o;
};
ACOES.extModo = function (t) { var x = extInit(); x.modo = t.dataset.v; UI.limiteExt = 300; render(true); };
ACOES.extNav = function (t) {
  var x = extInit(), n = +t.dataset.n;
  if (x.modo === 'dia') x.ref = F.addDias(x.ref, n); else if (x.modo === 'semana') x.ref = F.addDias(x.ref, 7 * n);
  else if (x.modo === 'mes') x.ref = F.addMeses(x.ref.slice(0, 8) + '01', n); else x.ref = (+x.ref.slice(0, 4) + n) + x.ref.slice(4);
  UI.limiteExt = 300; render(true);
};
ACOES.extSel = function (t) { extInit()[t.dataset.k] = t.value; UI.limiteExt = 300; render(true); };
ACOES.extLimpar = function () { var x = extInit(); ['tipo', 'categoriaId', 'localizacaoId', 'inst', 'origem', 'classe', 'situacao'].forEach(function (k) { x[k] = ''; }); render(true); };
ACOES.extAplicar = function () {
  var de = vData('x_de'), ate = vData('x_ate'); if (!de || !ate) return toast('Informe as duas datas (dd/mm/aaaa).', 'erro');
  var x = extInit(); x.de = de; x.ate = ate; render(true);
};

function dadosExtrato() { var f = filtroExt(); return F.extrato(E, hoje(), f); }
function nomeArq(ext) { var p = periodoExt(); return 'fenix-extrato-' + (p[0] || 'inicio') + '_a_' + (p[1] || 'fim') + '.' + ext; }
ACOES.extCsv = function () {
  var ex = dadosExtrato(), rows = [['Data', 'Descrição', 'Categoria', 'Origem/Destino', 'Tipo', 'Estado', 'Situação', 'Vencimento/Recebimento', 'Valor']];
  ex.linhas.forEach(function (x) { rows.push([D(x.data), x.descricao + (x.parcela ? ' (' + F.rotuloParcela(x.parcela) + ')' : ''), catNome(x.categoriaId), destinoLanc(x.id), x.tipo === 'C' ? 'Crédito' : 'Débito', EST_NOME[x.estado], x.sit.t, D(x.ref), (x.tipo === 'C' ? '' : '-') + F.brl(x.valor, true)]); });
  var t = ex.totais; rows.push([]); rows.push(['', 'Entradas realizadas', '', '', '', '', '', '', F.brl(t.entR, true)]); rows.push(['', 'Saídas realizadas', '', '', '', '', '', '', F.brl(t.saiR, true)]); rows.push(['', 'Resultado realizado', '', '', '', '', '', '', F.brl(t.resultadoReal, true)]);
  baixar(nomeArq('csv'), F.csv(rows), 'text/csv;charset=utf-8'); toast('CSV gerado.', 'ok');
};
ACOES.extPrint = function () { UI.limiteExt = 1e9; render(true); setTimeout(function () { window.print(); UI.limiteExt = 300; }, 250); };

/* ---------- PDF (jsPDF) ---------- */
function pdfCab(doc, titulo, sub, primeira) {
  doc.setFillColor(4, 7, 152); doc.rect(0, 0, 210, primeira ? 26 : 14, 'F');
  doc.setFillColor(0, 118, 206); doc.rect(105, 0, 105, primeira ? 26 : 14, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(primeira ? 15 : 10);
  doc.text('Fênix Fluxo de Caixa', 12, primeira ? 11 : 9);
  if (primeira) { doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(titulo, 12, 18); doc.setFontSize(8.5); doc.text(sub, 12, 23); }
  doc.setTextColor(2, 7, 51);
}
function pdfRodape(doc, nome) {
  var n = doc.getNumberOfPages(), i;
  for (i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(91, 96, 128); doc.setFont('helvetica', 'normal');
    doc.text('Fênix Fluxo de Caixa v' + VERSAO + ' · ' + new Date().getFullYear() + ' Fênix Soluções Tecnológicas', 12, 291);
    doc.text('Página ' + i + ' de ' + n, 198, 291, { align: 'right' });
  }
}
ACOES.extPdf = function () {
  if (!window.jspdf || !window.jspdf.jsPDF) return toast('A biblioteca de PDF não carregou. Use "Imprimir" e salve como PDF.', 'erro');
  var J = window.jspdf.jsPDF, doc = new J({ unit: 'mm', format: 'a4' }), ex = dadosExtrato(), h = hoje(), t = ex.totais;
  var sub = ((E.perfil && E.perfil.nome) ? E.perfil.nome + ' · ' : '') + 'gerado em ' + D(h) + ' ' + new Date().toTimeString().slice(0, 5);
  pdfCab(doc, 'Extrato — ' + rotuloPeriodo(), sub, true);
  var col = [{ t: 'Data', w: 17 }, { t: 'Descrição', w: 52 }, { t: 'Categoria', w: 28 }, { t: 'Origem/destino', w: 28 }, { t: 'Estado', w: 21 }, { t: 'Situação', w: 18 }, { t: 'Valor', w: 22, r: true }], M = 12, y = 33;
  function cabTab() {
    doc.setFillColor(233, 235, 245); doc.rect(M, y - 4.5, 186, 6.5, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(4, 18, 115);
    var x = M + 1; col.forEach(function (c) { doc.text(c.t, c.r ? x + c.w - 2 : x, y, c.r ? { align: 'right' } : undefined); x += c.w; }); y += 5; doc.setTextColor(2, 7, 51);
  }
  // totais no topo
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
  var bl = [['Entradas realizadas', t.entR, [10, 125, 79]], ['Saídas realizadas', t.saiR, [196, 37, 29]], ['Resultado realizado', t.resultadoReal, t.resultadoReal < 0 ? [196, 37, 29] : [10, 125, 79]]], bx = M;
  bl.forEach(function (b) { doc.setFontSize(7.5); doc.setFont('helvetica', 'normal'); doc.setTextColor(91, 96, 128); doc.text(b[0], bx, y); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(b[2][0], b[2][1], b[2][2]); doc.text(F.brl(b[1]), bx, y + 5); bx += 62; });
  y += 10; bx = M; doc.setFont('helvetica', 'normal');
  [['A receber (previsto)', t.entP], ['A pagar (pendente)', t.saiP], ['Resultado projetado (estimativa)', t.resultadoProj]].forEach(function (b) { doc.setFontSize(7.5); doc.setTextColor(91, 96, 128); doc.text(b[0], bx, y); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(2, 7, 51); doc.text(F.brl(b[1]), bx, y + 5); doc.setFont('helvetica', 'normal'); bx += 62; });
  y += 13; cabTab();
  doc.setFontSize(8);
  ex.linhas.forEach(function (x) {
    var cels = [D(x.data), x.descricao + (x.parcela ? ' (' + F.rotuloParcela(x.parcela) + ')' : ''), catNome(x.categoriaId), destinoLanc(x.id), EST_NOME[x.estado], x.sit.t, sinal(x) + F.brl(x.valor)];
    var linhas = cels.map(function (c, i) { return doc.splitTextToSize(String(c), col[i].w - 2); }), n = Math.max.apply(null, linhas.map(function (l) { return l.length; })), alt = n * 3.7 + 2;
    if (y + alt > 282) { doc.addPage(); pdfCab(doc, '', '', false); y = 22; cabTab(); doc.setFontSize(8); }
    var cx = M + 1;
    linhas.forEach(function (l, i) {
      doc.setFont('helvetica', i === 6 ? 'bold' : 'normal');
      if (i === 6) { var c = x.tipo === 'C' ? [10, 125, 79] : [196, 37, 29]; doc.setTextColor(c[0], c[1], c[2]); } else doc.setTextColor(2, 7, 51);
      doc.text(l, col[i].r ? cx + col[i].w - 2 : cx, y, col[i].r ? { align: 'right' } : undefined); cx += col[i].w;
    });
    doc.setDrawColor(227, 229, 240); doc.line(M, y + alt - 3, M + 186, y + alt - 3); y += alt;
  });
  if (!ex.linhas.length) { doc.setTextColor(91, 96, 128); doc.text('Nenhum lançamento neste período com os filtros escolhidos.', M, y + 4); }
  pdfRodape(doc);
  doc.save(nomeArq('pdf')); toast('PDF gerado.', 'ok');
};

/* ===== Importar extrato bancário (OFX / CSV): v1.1 ===== */
UI.imp = null;
var NOME_ESTADO = { jaImportado: ['Já importado', 'cancelado'], conciliar: ['Parece já lançado', 'quitado'], conciliarIncerto: ['Confira', 'pendente'], possivelDuplicata: ['Possível duplicata', 'pendente'], novo: ['Novo', 'previsto'], futuro: ['Data futura', 'vencido'] };

function decodificarArquivo(buf) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch (x) { try { return new TextDecoder('windows-1252').decode(buf); } catch (y) { return new TextDecoder().decode(buf); } }
}
function analisarImp(inverter) {
  var I = UI.imp, r = F.lerExtrato(I.texto, { inverter: !!inverter });
  I.inverter = !!inverter; I.res = r; I.analise = F.analisarExtrato(E, r.itens, hoje());
}
document.addEventListener('change', function (ev) {
  var t = ev.target; if (!t || t.id !== 'imp_file' || !t.files[0]) return;
  var f = t.files[0], fr = new FileReader(), inv = !!(qs('#imp_inv') && qs('#imp_inv').checked);
  fr.onload = function () {
    try { UI.imp = { nome: f.name, texto: decodificarArquivo(fr.result) }; analisarImp(inv); render(); window.scrollTo(0, 0); }
    catch (e) { UI.imp = null; var m = qs('#imp_msg'); if (m) m.innerHTML = '<div class="msg erro" role="alert">' + esc(e.message) + '</div>'; }
  };
  fr.readAsArrayBuffer(f);
});

function categoriasImp(tipo) { return listaOpc(tipo === 'D' ? E.cadastros.categoriasDebito : E.cadastros.categoriasCredito); }
function contagemImp() {
  var c = { conciliar: 0, novo: 0, transf: 0, ignorar: 0, entradas: 0, saidas: 0 };
  UI.imp.analise.forEach(function (a) {
    if (a.acao === 'conciliar') c.conciliar++; else if (a.acao === 'novo') c.novo++; else if (a.acao === 'transferir') c.transf++; else c.ignorar++;
    if (a.acao !== 'ignorar' && a.acao !== 'transferir') { if (a.tipo === 'C') c.entradas += Math.abs(a.item.valor); else c.saidas += Math.abs(a.item.valor); }
  });
  return c;
}
function resumoImpHtml() {
  var c = contagemImp();
  return '<div class="linha-total"><span>Dar baixa em lançamentos que já existem</span><b>' + c.conciliar + '</b></div>' +
    '<div class="linha-total"><span>Lançar como novos (já pagos/recebidos)</span><b>' + c.novo + '</b></div>' +
    '<div class="linha-total"><span>Transferências entre minhas contas</span><b>' + c.transf + '</b></div>' +
    '<div class="linha-total"><span>Ignorar</span><b>' + c.ignorar + '</b></div>' +
    '<div class="linha-total"><span>Entradas que vão para o saldo</span><b style="color:var(--pos)">' + R(c.entradas) + '</b></div>' +
    '<div class="linha-total"><span>Saídas que vão para o saldo</span><b style="color:var(--neg)">' + R(c.saidas) + '</b></div>';
}

TELAS.importar = function () {
  var h = hoje(), o = '<h2 class="pg">Importar extrato</h2>', I = UI.imp;
  if (!I) {
    o += '<div class="card"><p style="margin-top:0">Traga o extrato do banco (arquivo <b>.ofx</b> ou <b>.csv</b>). O app compara com o que você já lançou, evita duplicidade e mostra tudo para você conferir <b>antes</b> de gravar qualquer coisa.</p>' +
      '<div id="imp_msg"></div>' +
      fSel('imp_conta', 'De qual conta é este extrato?', listaOpc(E.cadastros.instituicoes, '— não informar —'), UI.impConta || '', { attrs: 'data-chg="impConta"', dica: 'Os lançamentos importados ficam nesta conta, e é o que permite reconhecer transferências entre as suas contas.' }) +
      '<label class="f"><span>Arquivo do extrato</span><input type="file" id="imp_file" accept=".ofx,.qfx,.csv,.txt,text/csv,application/x-ofx"></label>' +
      '<label class="chk"><input type="checkbox" id="imp_inv"><span>Neste arquivo, valores positivos são <b>saídas</b> (ex.: fatura de cartão)</span></label></div>' +
      '<div class="msg info"><b>Como funciona</b><br>• Movimento que bate com um débito ou crédito em aberto (mesmo valor, data próxima): o app sugere <b>dar baixa</b> nele.<br>• Movimento que não existe: entra como <b>novo, já pago ou recebido</b>, e muda o saldo realizado.<br>• Se o mesmo movimento já foi importado antes, ele é reconhecido e não duplica.</div>' +
      '<div class="msg aviso">Seu saldo inicial vale a partir de <b>' + D(E.config.dataSaldoInicial) + '</b>. Movimentos realizados anteriores a essa data também passam a contar no saldo, a partir do dia em que aconteceram. Se o saldo do app ficar diferente do banco depois de importar, use <b>Ajustar saldo</b> em Configurações.</div>';
    return o;
  }
  o += '<div class="card"><div class="linha-total"><span>Arquivo</span><b style="word-break:break-all;text-align:right">' + esc(I.nome) + '</b></div>' +
    '<div class="linha-total"><span>Formato</span><b>' + I.res.formato.toUpperCase() + '</b></div>' +
    fSel('imp_conta', 'Conta deste extrato', listaOpc(E.cadastros.instituicoes, '— não informar —'), UI.impConta || '', { attrs: 'data-chg="impConta"' }) +
    '<div class="linha-total"><span>Movimentos lidos</span><b>' + I.res.itens.length + (I.res.ignoradas ? ' (' + plural(I.res.ignoradas, 'linha ignorada', 'linhas ignoradas') + ')' : '') + '</b></div>' +
    '<label class="chk" style="margin-top:8px"><input type="checkbox" id="imp_inv2" data-chg="impInv' + (I.inverter ? '" checked' : '"') + '><span>Valores positivos são <b>saídas</b> (fatura de cartão)</span></label></div>';
  o += '<div class="card" id="imp_resumo">' + resumoImpHtml() + '</div>';
  o += '<div class="btns"><button type="button" class="btn" data-act="impAplicar">Importar agora</button><button type="button" class="btn sec2" data-act="impOutro">Escolher outro arquivo</button></div>';
  o += '<div class="lst" style="margin-top:12px">' + I.analise.map(function (a, i) { return linhaImp(a, i, h); }).join('') + '</div>';
  o += '<div class="btns"><button type="button" class="btn" data-act="impAplicar">Importar agora</button></div>';
  return o;
};
function linhaImp(a, i, h) {
  var it = a.item, ne = NOME_ESTADO[a.estado] || ['', ''], cor = a.tipo === 'C' ? 'var(--pos)' : 'var(--neg)';
  var s = '<div class="card" style="padding:12px;border-left:5px solid ' + cor + '"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">' +
    '<div style="min-width:0"><b style="display:block;overflow-wrap:anywhere">' + esc(it.descricao) + '</b><span class="sub">' + D(it.data) + '</span></div>' +
    '<div style="text-align:right;white-space:nowrap"><b style="color:' + cor + '">' + (a.tipo === 'D' ? '−' : '+') + R(Math.abs(it.valor)) + '</b><br><span class="chip ' + ne[1] + '">' + ne[0] + '</span></div></div>';
  if (a.aviso) s += '<div class="sub" style="margin-top:6px">' + esc(a.aviso) + '</div>';
  if (a.estado === 'jaImportado') return s + '</div>';
  var opc = [];
  a.candidatos.forEach(function (c) { opc.push(['c:' + c.id, 'Dar baixa em: ' + c.descricao + ' (' + dd(c.vencimento) + ', ' + F.brl(c.valor) + ')']); });
  opc.push(['n', a.tipo === 'D' ? 'Lançar como débito novo, já pago' : 'Lançar como crédito novo, já recebido']); if (E.cadastros.instituicoes.length > 1) opc.push(['t', a.tipo === 'D' ? 'Transferência para outra conta minha' : 'Transferência recebida de outra conta minha']);
  opc.push(['i', 'Ignorar este movimento']);
  var sel = a.acao === 'conciliar' ? 'c:' + a.lancId : a.acao === 'novo' ? 'n' : a.acao === 'transferir' ? 't' : 'i';
  s += fSel('imp_a' + i, 'O que fazer', opc, sel, { attrs: 'data-chg="impSel" data-i="' + i + '"' });
  s += '<div id="imp_cbox' + i + '"' + (a.acao === 'novo' ? '' : ' hidden') + '>' + fSel('imp_c' + i, 'Categoria', categoriasImp(a.tipo), a.categoriaId, { attrs: 'data-chg="impCat" data-i="' + i + '"' }) + '</div>';
  s += '<div id="imp_tbox' + i + '"' + (a.acao === 'transferir' ? '' : ' hidden') + '>' + fSel('imp_t' + i, a.tipo === 'D' ? 'Conta de destino' : 'Conta de origem', listaOpc(E.cadastros.instituicoes.filter(function (c) { return c.id !== UI.impConta; }), '— escolha —'), a.contraId || '', { attrs: 'data-chg="impContra" data-i="' + i + '"' }) + '</div>';
  return s + '</div>';
}
ACOES.impSel = function (t) {
  var i = +t.dataset.i, a = UI.imp.analise[i], v_ = t.value;
  if (v_ === 'n') { a.acao = 'novo'; a.lancId = ''; } else if (v_ === 't') { a.acao = 'transferir'; a.lancId = ''; } else if (v_ === 'i') { a.acao = 'ignorar'; a.lancId = ''; } else { a.acao = 'conciliar'; a.lancId = v_.slice(2); }
  mostrar('imp_cbox' + i, a.acao === 'novo'); mostrar('imp_tbox' + i, a.acao === 'transferir'); var r = qs('#imp_resumo'); if (r) r.innerHTML = resumoImpHtml();
};
ACOES.impContra = function (t) { UI.imp.analise[+t.dataset.i].contraId = t.value; };
ACOES.impConta = function (t) { UI.impConta = t.value; if (UI.imp) render(true); };
ACOES.impCat = function (t) { UI.imp.analise[+t.dataset.i].categoriaId = t.value; };
ACOES.impInv = function (t) { try { analisarImp(t.checked); render(true); } catch (e) { toast(e.message, 'erro'); t.checked = !t.checked; } };
ACOES.impOutro = function () { UI.imp = null; render(); window.scrollTo(0, 0); };
ACOES.impAplicar = function () {
  var c = contagemImp(), n = c.conciliar + c.novo + c.transf;
  var semContra = UI.imp.analise.filter(function (a) { return a.acao === 'transferir' && (!a.contraId || a.contraId === UI.impConta); }).length;
  if (c.transf && !UI.impConta) return toast('Para marcar transferências, escolha de qual conta é este extrato.', 'erro');
  if (semContra) return toast('Escolha a outra conta em cada transferência marcada.', 'erro');
  if (!UI.imp.analise.some(function (a) { return a.estado !== 'jaImportado'; })) return toast('Todos os movimentos deste arquivo já foram importados.', 'erro');
  var msg = n ? 'Importar agora? ' + plural(c.conciliar, 'baixa em lançamento existente', 'baixas em lançamentos existentes') + ' e ' + plural(c.novo, 'lançamento novo', 'lançamentos novos') + ', ' + plural(c.transf, 'transferência entre contas', 'transferências entre contas') + '. O saldo realizado vai mudar em ' + R(c.entradas - c.saidas) + '.' : 'Nenhum movimento será lançado; os marcados como ignorados não serão perguntados de novo. Continuar?';
  confirmar(msg, function () {
    try {
      var dec = UI.imp.analise.filter(function (a) { return a.estado !== 'jaImportado'; }).map(function (a) { return { item: a.item, acao: a.acao, lancId: a.lancId, categoriaId: a.categoriaId, contaId: UI.impConta || '', contraId: a.contraId || '' }; });
      var r = F.aplicarExtrato(E, dec, hoje()); salvar();
      UI.imp = null; UI.ultimo = '✔ Extrato importado: ' + plural(r.conciliados, 'baixa', 'baixas') + ', ' + plural(r.novos, 'lançamento novo', 'lançamentos novos') + ', ' + plural(r.transferencias || 0, 'transferência', 'transferências') + ', ' + plural(r.ignorados, 'ignorado', 'ignorados') + '.';
      navegar('lista', { titulo: 'Lançamentos' }, true); toast('Extrato importado.', 'ok');
    } catch (e) { toast(e.message, 'erro'); }
  }, { ok: 'Importar', cancel: 'Revisar', titulo: 'Confirmar importação' });
};

/* ===== Contas e transferências entre contas (v1.3) ===== */
function saldoCor(c) { return c < 0 ? 'var(--neg)' : 'var(--txt)'; }
function nomeContaOuSem(id) { return id ? (instNome(id) || '—') : 'Sem conta definida'; }

TELAS.contas = function () {
  var h = hoje(), S = F.saldosContas(E, h), o = '<h2 class="pg">Contas e transferências</h2>';
  o += '<div class="card"><small class="sub">Saldo realizado total (todas as contas)</small><div style="font-size:24px;font-weight:700">' + R(S.total) + '</div>' +
    '<div class="sub">Transferir entre suas contas não muda esse total.</div></div>';
  o += '<div class="btns"><button class="btn" data-act="transfNova"' + (S.contas.length < 2 ? ' disabled' : '') + '>Transferir entre contas</button>' +
    '<button class="btn sec2" data-act="cadEdit" data-k="inst" data-id="">+ Nova conta</button></div>';
  if (S.contas.length < 2) o += '<div class="msg info">Para transferir, cadastre pelo menos duas contas (por exemplo, Uber Conta e Inter), com o saldo que cada uma tem hoje.</div>';
  var lista = S.contas.slice(); if (S.sem.mostrar) lista.push(S.sem);
  if (!lista.length) o += '<div class="card vazio">Nenhuma conta cadastrada ainda. Toque em <b>+ Nova conta</b>.</div>';
  else o += lista.map(function (c) {
    var det = [];
    if (c.inicial) det.push('saldo inicial ' + R(c.inicial));
    if (c.entradas) det.push('entrou ' + R(c.entradas)); if (c.saidas) det.push('saiu ' + R(c.saidas));
    if (c.transfIn) det.push('transf. recebidas ' + R(c.transfIn)); if (c.transfOut) det.push('transf. enviadas ' + R(c.transfOut));
    return '<div class="card" style="padding:12px;margin-top:10px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="overflow-wrap:anywhere">' + esc(c.nome) + '</b>' +
      '<b style="font-size:18px;white-space:nowrap;color:' + saldoCor(c.saldo) + '">' + R(c.saldo) + '</b></div>' +
      (det.length ? '<div class="sub" style="margin:4px 0 8px">' + esc(det.join(' · ')) + '</div>' : '') +
      '<button class="btn peq sec2" data-act="contaExtrato" data-id="' + esc(c.id) + '">Ver extrato</button></div>';
  }).join('');
  if (S.sem.mostrar) o += '<div class="sub" style="margin-top:6px">“Sem conta definida” reúne o saldo inicial geral e os lançamentos em que você não indicou a conta. Ao registrar um pagamento ou recebimento, escolha a conta para o saldo de cada uma ficar completo.</div>';
  var ts = (E.transferencias || []).slice().sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : (a.criadoEm < b.criadoEm ? 1 : -1); }).slice(0, 30);
  o += '<div class="sec"><h3>Transferências</h3></div>';
  if (!ts.length) o += '<div class="card vazio">Nenhuma transferência registrada.</div>';
  else o += ts.map(function (t) {
    return '<div class="card" style="padding:12px;margin-top:10px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="overflow-wrap:anywhere">' + esc(nomeContaOuSem(t.origemId)) + ' → ' + esc(nomeContaOuSem(t.destinoId)) + '</b>' +
      '<b style="white-space:nowrap;' + (t.cancelada ? 'text-decoration:line-through;opacity:.6' : '') + '">' + R(t.valor) + '</b></div>' +
      '<div class="sub" style="margin:4px 0 ' + (t.cancelada ? '0' : '8px') + '">' + D(t.data) + (t.taxa ? ' · taxa ' + R(t.taxa) : '') + (t.cancelada ? ' · cancelada' : '') + (t.obs ? ' · ' + esc(t.obs) : '') + '</div>' +
      (t.cancelada ? '' : '<button class="btn peq sec2" data-act="transfCancelar" data-id="' + esc(t.id) + '">Cancelar transferência</button>') + '</div>';
  }).join('');
  return o;
};

ACOES.transfNova = function () {
  var contas = E.cadastros.instituicoes;
  if (contas.length < 2) return toast('Cadastre pelo menos duas contas para transferir.', 'erro');
  var corpo = '<div class="sub" style="margin-bottom:8px">Move dinheiro entre as suas contas. <b>Não é entrada nem saída</b>: não entra nos totais, só muda o saldo de cada conta. A taxa, se houver, é uma despesa.</div>' +
    fSel('tf_ori', 'Conta de origem (de onde sai)', listaOpc(contas), contas[0].id) +
    fSel('tf_des', 'Conta de destino (para onde vai)', listaOpc(contas), contas[1].id) +
    fMoeda('tf_valor', 'Valor transferido', 0) + fData('tf_data', 'Data', hoje()) +
    fMoeda('tf_taxa', 'Taxa cobrada (opcional)', 0, { dica: 'Sai da conta de origem, além do valor transferido, e entra como despesa em Tarifas bancárias.' }) +
    fCampo('tf_obs', 'Observação (opcional)', '', { max: 120 });
  abrirModal({ titulo: 'Transferir entre contas', corpo: corpo, rastrear: true,
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="transfOk">Transferir</button>' });
};
ACOES.transfOk = function () {
  var d = { origemId: v('tf_ori'), destinoId: v('tf_des'), valor: vMoeda('tf_valor'), data: vData('tf_data'), taxa: vMoeda('tf_taxa'), obs: v('tf_obs') };
  if (!d.data) return toast('Data inválida (dd/mm/aaaa).', 'erro');
  var go = function () {
    try { F.transferir(E, d, hoje()); salvar(); fecharModal(true); render(true); toast('Transferência registrada.', 'ok'); }
    catch (e) { toast(e.message, 'erro'); }
  };
  var S = F.saldosContas(E, hoje()), c = S.contas.filter(function (x) { return x.id === d.origemId; })[0];
  if (c && d.valor + (d.taxa || 0) > c.saldo && d.valor > 0 && d.origemId !== d.destinoId)
    return confirmar('O saldo de ' + c.nome + ' é ' + R(c.saldo) + ', menor que o valor a sair. Transferir mesmo assim?', go, { ok: 'Transferir', cancel: 'Revisar', titulo: 'Saldo insuficiente' });
  go();
};
ACOES.transfCancelar = function (t) {
  confirmar('Cancelar esta transferência? Os saldos das duas contas voltam ao que eram antes' + ' (e a taxa, se houver, também é cancelada).', function () {
    try { F.cancelarTransferencia(E, t.dataset.id); salvar(); render(true); toast('Transferência cancelada.', 'ok'); } catch (e) { toast(e.message, 'erro'); }
  }, { ok: 'Cancelar transferência', cancel: 'Manter', perigo: true });
};
ACOES.contaExtrato = function (t) {
  var id = t.dataset.id, x = F.extratoConta(E, id, hoje()), nome = nomeContaOuSem(id);
  var corpo = '';
  if (!id) corpo = '<div class="sub">Saldo inicial geral, ajustes de saldo e lançamentos sem conta indicada.</div>';
  corpo += '<div class="linha-total"><span>Saldo inicial</span><b>' + R(x.inicial) + '</b></div>';
  corpo += x.linhas.length ? '<div class="lst">' + x.linhas.slice().reverse().map(function (l) {
    return '<div class="it cad"><span class="m"><b>' + esc(l.descricao) + '</b><small>' + D(l.data) + (l.tipo === 'T' ? ' · transferência' : '') + '</small></span>' +
      '<span class="v"><b style="color:var(--' + (l.valor < 0 ? 'neg' : 'pos') + ')">' + (l.valor < 0 ? '−' : '+') + R(Math.abs(l.valor)) + '</b><br><small class="sub">saldo ' + R(l.saldo) + '</small></span></div>';
  }).join('') + '</div>' : '<div class="vazio">Nenhum movimento nesta conta ainda.</div>';
  corpo += '<div class="linha-total"><span>Saldo atual</span><b style="color:' + saldoCor(x.saldo) + '">' + R(x.saldo) + '</b></div>';
  abrirModal({ titulo: 'Extrato — ' + nome, corpo: corpo, foco: false });
};

/* ===== Fatura aberta: compras dentro da fatura do cartão (v1.4) ===== */
function chaveNorm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
function fatPct(r) { return r.base > 0 ? r.pct : 0; }
function chipFatura(l) {
  if (!F.ehFatura(l) || l.cancelado) return '';
  var r = F.resumoFatura(E, l.id); if (!r.itens.length && !r.vinculadas.length) return '';
  return ' · detalhada ' + Math.round(fatPct(r)) + '%';
}
ACOES.faturaAbrir = function (t) { fecharModal(true); UI.faturaId = t.dataset.id; navegar('fatura', { id: t.dataset.id }); };

TELAS.faturas = function () {
  var h = hoje(), fs = E.lancamentos.filter(function (l) { return F.ehFatura(l) && !l.cancelado; }).sort(function (a, b) { return a.vencimento < b.vencimento ? 1 : -1; });
  var o = '<h2 class="pg">Faturas do cartão</h2><div class="sub" style="margin-bottom:8px">O valor bruto da fatura é o que conta no saldo e no comprometimento. Abra uma fatura para detalhar de onde veio cada compra.</div>';
  if (!fs.length) return o + '<div class="card vazio">Nenhuma fatura lançada ainda. Em <b>Lançar Débito</b>, escolha a categoria <b>Cartão de crédito</b> e <b>Fatura do cartão</b>.</div>';
  return o + fs.map(function (l) {
    var r = F.resumoFatura(E, l.id), sit = F.situacao(l, h, E.config);
    return '<button class="card" style="width:100%;text-align:left;margin-top:10px" data-act="faturaAbrir" data-id="' + esc(l.id) + '">' +
      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="overflow-wrap:anywhere">' + esc(l.descricao) + '</b><b style="white-space:nowrap">' + R(r.base) + '</b></div>' +
      '<div class="sub" style="margin:2px 0 4px">vence ' + D(l.vencimento) + ' · ' + esc(cartaoNome(l.cartaoId)) + ' · <span class="chip ' + sit.k + '">' + esc(sit.t) + '</span></div>' +
      barraHtml(fatPct(r), r.excede ? 'critico' : 'pos') + '<div class="sub">' + (r.excede ? 'itens acima da fatura em ' + R(r.excede) : 'detalhado ' + R(r.detalhado) + (r.falta ? ' · falta detalhar ' + R(r.falta) : ' · completa')) + '</div></button>';
  }).join('');
};

TELAS.fatura = function (p) {
  var id = (p && p.id) || UI.faturaId, l = id ? F.achar(E, id) : null;
  if (!F.ehFatura(l)) return '<h2 class="pg">Fatura do cartão</h2><div class="card vazio">Fatura não encontrada. <button class="btn peq sec2" data-act="nav" data-t="faturas">Ver faturas</button></div>';
  UI.faturaId = id;
  var h = hoje(), r = F.resumoFatura(E, id), sit = F.situacao(l, h, E.config), aberta = !l.cancelado && !l.baixado && r.resto > 0;
  var o = '<button class="btn peq sec2" data-act="nav" data-t="faturas" style="margin-bottom:8px">← Faturas</button>' +
    '<h2 class="pg" style="margin-top:0;overflow-wrap:anywhere">' + esc(l.descricao) + '</h2>' +
    '<div class="card"><div class="sub">' + esc(cartaoNome(l.cartaoId)) + ' · vence ' + D(l.vencimento) + ' <span class="chip ' + sit.k + '">' + esc(sit.t) + '</span></div>' +
    '<div class="linha-total"><span>Valor da fatura (bruto)</span><b>' + R(r.base) + '</b></div>' +
    (r.pago ? '<div class="linha-total"><span>Já pago</span><b style="color:var(--pos)">' + R(r.pago) + '</b></div>' : '') +
    (r.resto > 0 ? '<div class="linha-total"><span>Falta pagar</span><b style="color:var(--neg)">' + R(r.resto) + '</b></div>' : '') +
    (l.roladoPara ? '<div class="msg info" style="margin-top:8px">O saldo desta fatura foi rolado para a próxima. <button class="btn peq sec2" data-act="faturaAbrir" data-id="' + esc(l.roladoPara) + '">Abrir próxima fatura</button></div>' : '') + '</div>';
  o += '<div class="card"><b>Detalhamento das compras</b>' + barraHtml(fatPct(r), r.excede ? 'critico' : 'pos') +
    '<div class="linha-total"><span>Detalhado</span><b>' + R(r.detalhado) + '</b></div>' +
    (r.excede ? '<div class="msg erro" style="display:block">Os itens somam ' + R(r.excede) + ' a mais que a fatura. Confira o valor da fatura ou os itens.</div>' :
      '<div class="linha-total"><span>' + (r.falta ? 'Falta detalhar' : 'Fatura completa') + '</span><b>' + (r.falta ? R(r.falta) : '✔') + '</b></div>') +
    (r.somaVinc ? '<div class="sub">Inclui ' + R(r.somaVinc) + ' de compras lançadas à parte neste cartão.</div>' : '') + '</div>';
  o += '<div class="btns">' + (l.cancelado ? '' : '<button class="btn" data-act="itemNovo" data-id="' + esc(id) + '">+ Adicionar compra</button>') +
    (aberta ? '<button class="btn sec2" data-act="baixa" data-id="' + esc(id) + '">Pagar fatura</button>' : '') +
    (aberta && r.pago > 0 ? '<button class="btn sec2" data-act="rolarAbrir" data-id="' + esc(id) + '">Rolar saldo para a próxima</button>' : '') +
    '<button class="btn sec2" data-act="detalhe" data-id="' + esc(id) + '">Detalhes do lançamento</button></div>';
  if (aberta && r.pago > 0) o += '<div class="msg info">Pagamento parcial: o restante continua pendente. Quando for pagar menos que o total, use <b>Rolar saldo</b> para levar o que sobrou (com juros e encargos, se houver) para a próxima fatura.</div>';
  // por categoria
  var porCat = r.porCategoria.map(function (c) { return { n: c.categoriaId === '__saldo' ? 'Saldo da fatura anterior' : (c.categoriaId ? (catNome(c.categoriaId) || 'Sem categoria') : 'Sem categoria'), v: c.valor }; });
  if (r.falta > 0) porCat.push({ n: 'Não detalhado', v: r.falta, cls: 'x' });
  if (porCat.length) {
    var max = Math.max.apply(null, porCat.map(function (c) { return c.v; }));
    o += '<div class="sec"><h3>Por categoria</h3></div><div class="card">' + porCat.map(function (c) {
      return '<div class="linha-total" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><span' + (c.cls ? ' class="sub"' : '') + '>' + esc(c.n) + '</span><b>' + R(c.v) + '</b></div>' + barraHtml(max ? c.v * 100 / max : 0, c.cls ? '' : 'pos') + '</div>';
    }).join('') + '</div>';
  }
  // compras
  o += '<div class="sec"><h3>Compras desta fatura</h3></div>';
  var its = r.itens.slice().sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
  if (!its.length && !r.vinculadas.length) o += '<div class="card vazio">Nenhuma compra detalhada ainda. Toque em <b>+ Adicionar compra</b>: informe a data, de onde veio, por que (categoria) e o valor.</div>';
  o += its.map(function (i) {
    var saldoAnt = i.tipoItem === 'saldoAnterior', cn = saldoAnt ? 'Saldo da fatura anterior' : (i.categoriaId ? catNome(i.categoriaId) : 'Sem categoria');
    return '<div class="card" style="padding:12px;margin-top:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="overflow-wrap:anywhere">' + esc(i.descricao) + '</b><b style="white-space:nowrap">' + R(i.valor) + '</b></div>' +
      '<div class="sub" style="margin:3px 0 ' + (saldoAnt ? '0' : '8px') + '">' + D(i.data) + ' · ' + esc(cn) + (i.parcela ? ' · parcela ' + F.rotuloParcela(i.parcela) : '') + (i.obs ? ' · ' + esc(i.obs) : '') + '</div>' +
      (saldoAnt || l.cancelado ? '' : '<div class="btns" style="margin:0"><button class="btn peq sec2" data-act="itemEditar" data-id="' + esc(id) + '" data-i="' + esc(i.id) + '">Editar</button><button class="btn peq sec2" data-act="itemRemover" data-id="' + esc(id) + '" data-i="' + esc(i.id) + '">Remover</button></div>') + '</div>';
  }).join('');
  if (r.vinculadas.length) {
    o += '<div class="sub" style="margin:12px 0 4px">Lançadas à parte neste cartão e mês (já contam como detalhadas):</div>' + r.vinculadas.map(function (x) {
      return '<button class="card" style="width:100%;text-align:left;padding:12px;margin-top:8px" data-act="detalhe" data-id="' + esc(x.id) + '"><div style="display:flex;justify-content:space-between;gap:8px"><b style="overflow-wrap:anywhere">' + esc(x.descricao) + '</b><b>' + R(x.valor) + '</b></div><div class="sub">' + D(x.dataCompra || x.vencimento) + ' · ' + esc(catNome(x.categoriaId) || 'Sem categoria') + (x.parcela ? ' · parcela ' + F.rotuloParcela(x.parcela) : '') + '</div></button>';
    }).join('');
  }
  return o;
};

function formItem(faturaId, it) {
  var l = F.achar(E, faturaId), sug = {}; E.lancamentos.forEach(function (x) { F.itensAtivos(x).forEach(function (i) { if (i.tipoItem !== 'saldoAnterior') sug[i.descricao] = 1; }); if (x.tipoCartao === 'compra') sug[x.descricao] = 1; });
  var cats = [['', '— escolha a categoria —']].concat(listaOpc(E.cadastros.categoriasDebito).filter(function (c) { return c[0] !== 'cd_tar'; }));
  var parc = it && it.parcela;
  return '<datalist id="dl_item">' + Object.keys(sug).sort().map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
    fData('i_data', 'Data da compra', it ? it.data : (UI.ultimaDataItem || hoje())) +
    fCampo('i_desc', 'De onde veio (estabelecimento)', it ? it.descricao : '', { lista: 'dl_item', ph: 'Ex.: Supermercado, Posto, Netflix…', max: 80, attrs: 'data-chg="itemSug"' }) +
    fSel('i_cat', 'Por que veio (categoria)', cats, it ? it.categoriaId : '', { dica: 'Esta categoria alimenta o limite de gasto do mês da compra.' }) +
    fMoeda('i_valor', 'Valor', it ? it.valor : 0) +
    '<label class="chk"><input type="checkbox" id="i_parc"' + (parc ? ' checked' : '') + ' data-chg="itemParc"> Compra parcelada</label>' +
    '<div id="i_parcBox"' + (parc ? '' : ' hidden') + ' style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
    fCampo('i_pt', 'Total de parcelas', parc ? parc.total : '', { ph: '10', attrs: 'inputmode="numeric" maxlength="2"' }) + fCampo('i_pa', 'Parcela desta fatura', parc ? parc.n : '', { ph: '3', attrs: 'inputmode="numeric" maxlength="2"' }) +
    '<small style="grid-column:1/-1" class="sub">Formato total/atual: <b>10/03</b> é a 3ª de 10 parcelas. O valor é o da parcela cobrada nesta fatura.</small></div>' +
    fCampo('i_obs', 'Observação (opcional)', it ? it.obs : '', { max: 120 });
}
ACOES.itemParc = function () { var b = qs('#i_parc'); mostrar('i_parcBox', b && b.checked); var bx = qs('#i_parcBox'); if (bx) bx.style.display = b && b.checked ? 'grid' : 'none'; };
ACOES.itemSug = function () {
  var d = chaveNorm(v('i_desc')); if (!d || v('i_cat')) return; var achou = '';
  E.lancamentos.forEach(function (x) { F.itensAtivos(x).forEach(function (i) { if (chaveNorm(i.descricao) === d && i.categoriaId) achou = i.categoriaId; }); if (x.tipoCartao === 'compra' && chaveNorm(x.descricao) === d && x.categoriaId) achou = x.categoriaId; });
  if (achou && qs('#i_cat')) qs('#i_cat').value = achou;
};
ACOES.itemNovo = function (t) {
  var id = t.dataset.id;
  abrirModal({ titulo: 'Adicionar compra', corpo: formItem(id, null), rastrear: true, pos: ACOES.itemParc,
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn sec2" data-act="itemOk" data-id="' + esc(id) + '" data-outra="1">Salvar e outra</button><button class="btn" data-act="itemOk" data-id="' + esc(id) + '">Salvar</button>' });
};
ACOES.itemEditar = function (t) {
  var l = F.achar(E, t.dataset.id), it = l && (l.itens || []).filter(function (x) { return x.id === t.dataset.i; })[0]; if (!it) return;
  abrirModal({ titulo: 'Editar compra', corpo: formItem(l.id, it), rastrear: true, pos: ACOES.itemParc,
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="itemOk" data-id="' + esc(l.id) + '" data-i="' + esc(it.id) + '">Salvar</button>' });
};
ACOES.itemOk = function (t) {
  var o = { data: vData('i_data'), descricao: v('i_desc'), categoriaId: v('i_cat'), valor: vMoeda('i_valor'), obs: v('i_obs') };
  if (qs('#i_parc') && qs('#i_parc').checked) { o.parcelaTotal = v('i_pt'); o.parcelaAtual = v('i_pa'); if (!o.parcelaTotal) return toast('Informe o total de parcelas (ex.: 10).', 'erro'); }
  try {
    if (t.dataset.i) F.editarItem(E, t.dataset.id, t.dataset.i, o); else F.adicionarItem(E, t.dataset.id, o);
  } catch (e) { return toast(e.message, 'erro'); }
  UI.ultimaDataItem = o.data; salvar();
  if (t.dataset.outra) { render(true); ACOES.itemNovo(t); toast('Compra adicionada. Pode lançar a próxima.', 'ok'); }
  else fimLanc(t.dataset.i ? 'Compra atualizada.' : 'Compra adicionada.');
};
ACOES.itemRemover = function (t) {
  confirmar('Remover esta compra da fatura? O valor da fatura não muda; só deixa de ser detalhado. O histórico é mantido.', function () {
    try { F.removerItem(E, t.dataset.id, t.dataset.i); fimLanc('Compra removida.'); } catch (e) { toast(e.message, 'erro'); }
  }, { ok: 'Remover', cancel: 'Manter', perigo: true });
};
ACOES.rolarAbrir = function (t) {
  var l = F.achar(E, t.dataset.id); if (!l) return;
  var corpo = '<div class="sub" style="margin-bottom:8px">Fatura de <b>' + D(l.vencimento) + '</b>: já pago <b>' + R(F.realizado(l)) + '</b> · saldo <b>' + R(F.resto(l)) + '</b>.</div>' +
    '<div class="msg info">Esta fatura é encerrada no valor pago. O saldo (mais os encargos) vai para a fatura do novo vencimento: se ela já existir, é somado a ela; se não, é criada.</div>' +
    fData('r_venc', 'Vencimento da próxima fatura', F.addMeses(l.vencimento, 1, parseInt(l.vencimento.slice(8, 10), 10))) +
    fMoeda('r_enc', 'Juros e encargos do rotativo (opcional)', 0, { dica: 'Se o banco já informou juros, multa e IOF, coloque aqui. Entram na próxima fatura em "Juros e encargos".' });
  abrirModal({ titulo: 'Rolar saldo da fatura', corpo: corpo, rastrear: true,
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="rolarOk" data-id="' + esc(l.id) + '">Rolar saldo</button>' });
};
ACOES.rolarOk = function (t) {
  var venc = vData('r_venc'); if (!venc) return toast('Data inválida (dd/mm/aaaa).', 'erro');
  try { var n = F.rolarSaldo(E, t.dataset.id, { vencimento: venc, encargos: vMoeda('r_enc') }, hoje()); salvar(); fecharModal(true); UI.faturaId = n.id; navegar('fatura', { id: n.id }, true); toast('Saldo rolado para a fatura de ' + D(n.vencimento) + '.', 'ok'); }
  catch (e) { toast(e.message, 'erro'); }
};


/* ===== Dívidas e acordos (v1.6) ===== */
var FORMAS_ACORDO = [['', 'A combinar'], ['pix', 'Pix'], ['maos', 'Em mãos (dinheiro)'], ['pix_maos', 'Pix ou em mãos'], ['outra', 'Outra forma']];
function formaAcordo(k) { for (var i = 0; i < FORMAS_ACORDO.length; i++) if (FORMAS_ACORDO[i][0] === (k || '')) return FORMAS_ACORDO[i][1]; return ''; }
ACOES.acordoAbrir = function (t) { fecharModal(true); UI.acordoId = t.dataset.id; navegar('acordo', { id: t.dataset.id }); };
function chipAcordo(r, h) {
  if (r.acordo.cancelado) return '<span class="chip cancelado">Cancelado</span>';
  if (r.quitado) return '<span class="chip pago">Quitado</span>';
  if (r.atrasadas) return '<span class="chip vencido">' + plural(r.atrasadas, 'parcela atrasada', 'parcelas atrasadas') + '</span>';
  return '<span class="chip aberto">Em dia</span>';
}
TELAS.acordos = function () {
  var h = hoje(), g = F.resumoAcordos(E, h), lista = E.acordos.slice().sort(function (a, b) { return a.criadoEm < b.criadoEm ? 1 : -1; });
  var o = '<h2 class="pg">Dívidas e acordos</h2><div class="sub" style="margin-bottom:8px">Combinados com pessoas, pagos em parcelas: o que você deve e o que vão te pagar. Cada parcela é um lançamento comum, com data, conta e comprovante.</div>';
  o += '<div class="btns"><button class="btn" data-act="nav" data-t="acordoNovo">+ Novo acordo</button></div>';
  if (g.devo.n || g.receber.n) {
    o += '<div class="card"><div class="linha-total"><span>Você deve (falta pagar)</span><b style="color:var(--neg)">' + R(g.devo.falta) + '</b></div>' +
      (g.devo.atrasado ? '<div class="linha-total"><span>… já vencido</span><b style="color:var(--neg)">' + R(g.devo.atrasado) + '</b></div>' : '') +
      '<div class="linha-total"><span>Têm a te pagar (falta receber)</span><b style="color:var(--pos)">' + R(g.receber.falta) + '</b></div>' +
      (g.receber.atrasado ? '<div class="linha-total"><span>… já vencido</span><b>' + R(g.receber.atrasado) + '</b></div>' : '') + '</div>';
  }
  if (!lista.length) return o + '<div class="card vazio">Nenhum acordo ainda. Toque em <b>+ Novo acordo</b>. Exemplo: você deve R$ 1.000,00 à Manoela e combinou pagar R$ 100,00 por mês.</div>';
  return o + lista.map(function (a) {
    var r = F.resumoAcordo(E, a.id, h), dev = a.sentido === 'devo';
    return '<button class="card" style="width:100%;text-align:left;margin-top:10px" data-act="acordoAbrir" data-id="' + esc(a.id) + '">' +
      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="overflow-wrap:anywhere">' + (dev ? 'Devo a ' : 'A receber de ') + esc(a.pessoa) + '</b><b style="white-space:nowrap">' + R(r.total) + '</b></div>' +
      '<div class="sub" style="margin:2px 0 4px">' + chipAcordo(r, h) + (r.proxima ? ' · próxima ' + D(r.proxima.vencimento) + ' · ' + R(F.resto(r.proxima)) : '') + (a.forma ? ' · ' + esc(formaAcordo(a.forma)) : '') + '</div>' +
      barraHtml(r.pct, r.atrasadas ? 'critico' : 'pos') + '<div class="sub">' + (dev ? 'pago ' : 'recebido ') + R(r.pago) + ' · falta ' + R(r.falta) + ' (' + r.pct + '%)</div></button>';
  }).join('');
};
TELAS.acordoNovo = function () {
  var h = hoje(), o = '<button class="btn peq sec2" data-act="nav" data-t="acordos" style="margin-bottom:8px">← Dívidas e acordos</button><h2 class="pg" style="margin-top:0">Novo acordo</h2><form id="fA" data-sujo="1" novalidate onsubmit="return false">';
  o += '<b style="color:var(--azul)">Qual é o acordo?</b>' + radios('a_sentido', [['devo', 'Eu devo (vou pagar)'], ['receber', 'Vão me pagar (a receber)']], 'devo', 'data-chg="atualizarA"');
  o += fCampo('a_pessoa', '<span id="a_pessoaRot">Com quem?</span>', '', { ph: 'Ex.: Manoela' });
  o += fMoeda('a_total', 'Valor total do acordo', 0, { attrs: 'data-chg="atualizarA"' });
  o += '<span class="sub">Como são as parcelas?</span>' + radios('a_modo', [['valor', 'Sei o valor de cada parcela'], ['n', 'Sei em quantas parcelas']], 'valor', 'data-chg="atualizarA"');
  o += '<div id="a_valorBox">' + fMoeda('a_vp', 'Valor de cada parcela', 0, { attrs: 'data-chg="atualizarA"' }) + '</div>';
  o += '<div id="a_nBox" hidden>' + fCampo('a_n', 'Em quantas parcelas?', '', { attrs: 'inputmode="numeric" data-mask="inteiro" data-chg="atualizarA"', ph: 'Ex.: 10' }) + '</div>';
  o += fData('a_data', 'Vencimento da 1ª parcela (as outras seguem todo mês)', h, { attrs: 'data-chg="atualizarA"' });
  o += '<span class="sub">Forma de pagamento combinada</span>' + radios('a_forma', FORMAS_ACORDO, 'pix_maos');
  o += fSel('a_inst', '<span id="a_instRot">Conta que usará (opcional)</span>', listaOpc(E.cadastros.instituicoes, '— sem conta definida —'), '');
  o += '<label class="f"><span>Observações</span><textarea id="a_obs" rows="2" maxlength="300"></textarea></label><div id="a_prev"></div>';
  o += '<div class="btns"><button type="button" class="btn" data-act="acordoSalvar">Criar acordo</button></div></form>';
  return o;
};
function atualizarA() {
  var dev = rv('a_sentido') !== 'receber', modo = rv('a_modo'), total = vMoeda('a_total'), vp = vMoeda('a_vp'), n = parseInt(v('a_n'), 10), dt = vData('a_data');
  mostrar('a_valorBox', modo !== 'n'); mostrar('a_nBox', modo === 'n');
  var pr = qs('#a_pessoaRot'); if (pr) pr.textContent = dev ? 'A quem você deve?' : 'Quem vai te pagar?';
  var pv = qs('#a_prev'); if (!pv) return; pv.innerHTML = '';
  var nn = modo === 'n' ? n : (vp > 0 ? Math.ceil(total / vp) : 0);
  if (total > 0 && nn >= 1 && nn <= 360 && dt) {
    var ps = []; var rest = total, vv = modo === 'n' ? Math.floor(total / nn) : vp;
    for (var i = 1; i <= nn; i++) { var val = i === nn ? rest : Math.min(vv, rest); rest -= val; ps.push({ n: i, total: nn, valor: val }); }
    var primeira = F.gerarParcelas({ valorTotal: total, total: nn, parcelaAtual: 1, vencimentoAtual: dt });
    pv.innerHTML = '<div class="msg info">' + plural(nn, 'parcela', 'parcelas') + ' de ' + R(ps[0].valor) + (ps[nn - 1].valor !== ps[0].valor ? ' (a última de ' + R(ps[nn - 1].valor) + ')' : '') + ', de ' + D(primeira[0].vencimento) + ' a ' + D(primeira[nn - 1].vencimento) + '. Total ' + R(total) + '.</div>';
  }
}
ACOES.atualizarA = function () { atualizarA(); };
ACOES.acordoSalvar = function () {
  var f = qs('#fA'), m0 = qs('.msg.erro', f); if (m0) m0.parentNode.removeChild(m0);
  try {
    var modo = rv('a_modo'), d = { sentido: rv('a_sentido'), pessoa: v('a_pessoa'), total: vMoeda('a_total'), primeiroVencimento: vData('a_data'), forma: rv('a_forma'), instituicaoId: v('a_inst'), obs: v('a_obs') };
    if (!d.primeiroVencimento) throw new Error('Informe uma data válida (dd/mm/aaaa).');
    if (modo === 'n') d.nParcelas = parseInt(v('a_n'), 10); else d.valorParcela = vMoeda('a_vp');
    var a = F.criarAcordo(E, d, hoje()); salvar(); dirty = false; UI.acordoId = a.id; UI.ultimo = '';
    navegar('acordo', { id: a.id }, true); toast('Acordo criado com as parcelas.', 'ok');
  } catch (e) { msgErro(f, e.message); }
};
TELAS.acordo = function (p) {
  var id = (p && p.id) || UI.acordoId, h = hoje(), r = id ? F.resumoAcordo(E, id, h) : null;
  if (!r) return '<h2 class="pg">Acordo</h2><div class="card vazio">Acordo não encontrado. <button class="btn peq sec2" data-act="nav" data-t="acordos">Ver acordos</button></div>';
  UI.acordoId = id; var a = r.acordo, dev = a.sentido === 'devo';
  var o = '<button class="btn peq sec2" data-act="nav" data-t="acordos" style="margin-bottom:8px">← Dívidas e acordos</button>' +
    '<h2 class="pg" style="margin-top:0;overflow-wrap:anywhere">' + (dev ? 'Dívida com ' : 'Acordo com ') + esc(a.pessoa) + '</h2>' +
    '<div class="card"><div class="sub">' + chipAcordo(r, h) + (a.forma ? ' · pagamento: ' + esc(formaAcordo(a.forma)) : '') + '</div>' +
    '<div class="linha-total"><span>Valor do acordo</span><b>' + R(r.total) + '</b></div>' +
    '<div class="linha-total"><span>' + (dev ? 'Já pago' : 'Já recebido') + '</span><b style="color:var(--pos)">' + R(r.pago) + '</b></div>' +
    '<div class="linha-total"><span>' + (dev ? 'Falta pagar' : 'Falta receber') + '</span><b style="color:' + (dev ? 'var(--neg)' : 'var(--azul)') + '">' + R(r.falta) + '</b></div>' +
    barraHtml(r.pct, r.atrasadas ? 'critico' : 'pos') + '<div class="sub">' + r.pct + '% quitado' + (r.ultima ? ' · última parcela em ' + D(r.ultima) : '') + (r.atrasadas ? ' · atrasado ' + R(r.valorAtrasado) : '') + '</div>' +
    (a.obs ? '<div class="sub" style="margin-top:6px">' + esc(a.obs).replace(/\n/g, '<br>') + '</div>' : '') + '</div>';
  o += '<div class="btns">' + (r.proxima && !a.cancelado ? '<button class="btn" data-act="baixa" data-id="' + esc(r.proxima.id) + '">' + (dev ? 'Pagar a próxima parcela' : 'Receber a próxima parcela') + ' (' + R(F.resto(r.proxima)) + ')</button>' : '') +
    (a.cancelado ? '<button class="btn sec2" data-act="acordoReabrir" data-id="' + esc(a.id) + '">Reabrir acordo</button>' : '<button class="btn perigo" data-act="acordoCancelar" data-id="' + esc(a.id) + '">Cancelar acordo</button>') + '</div>';
  o += '<h3>Parcelas</h3><div class="lista">' + r.parcelas.map(function (l) { return linhaLanc(l, h, true); }).join('') + '</div>';
  return o;
};
ACOES.acordoCancelar = function (t) {
  confirmar('Cancelar o acordo? As parcelas ainda sem pagamento serão canceladas; o que já foi ' + 'pago ou recebido continua registrado.', function () { F.cancelarAcordo(E, t.dataset.id); salvar(); render(true); toast('Acordo cancelado.', 'ok'); }, { ok: 'Cancelar acordo', cancel: 'Voltar' });
};
ACOES.acordoReabrir = function (t) { F.reabrirAcordo(E, t.dataset.id); salvar(); render(true); toast('Acordo reaberto.', 'ok'); };

/* ===== Análise de comprometimento da renda ===== */
var COR_CLASSE = { fixa: '#041273', parcela: '#0076CE', outra: '#ffcb00' };
var NOME_FAIXA = { saudavel: 'Saudável', atencao: 'Atenção', critico: 'Crítico', semrenda: 'Sem renda base' };
var NOME_BASE = { recebida: 'Renda recebida', prevista: 'Renda prevista', total: 'Renda total (recebida + prevista)' };

function mesCurto(ym) { return F.MESES[+ym.slice(5) - 1].slice(0, 3); }
function varHtml(v) {
  if (v == null) return '<span class="sub">—</span>';
  if (OCULTAR) return '•••';
  if (v === 0) return '<span class="sub">igual</span>';
  return '<b style="color:var(--' + (v > 0 ? 'neg' : 'pos') + ')">' + (v > 0 ? '▲ +' : '▼ −') + F.brl(Math.abs(v)) + '</b>';
}
function varPctHtml(v) {
  if (v == null) return '<span class="sub">—</span>';
  if (OCULTAR) return '••';
  if (v === 0) return '<span class="sub">igual</span>';
  return '<b style="color:var(--' + (v > 0 ? 'neg' : 'pos') + ')">' + (v > 0 ? '+' : '−') + String(Math.abs(v)).replace('.', ',') + ' p.p.</b>';
}

function donutSvg(c) {
  var t = c.total;
  if (!(t > 0)) return '';
  var h = '<svg class="donut" viewBox="0 0 42 42" role="img" aria-label="Divisão do comprometimento por tipo de obrigação"><circle cx="21" cy="21" r="15.9155" fill="none" stroke="#e3e7f5" stroke-width="6"/>', off = 25;
  ['fixa', 'parcela', 'outra'].forEach(function (k) {
    var v = c.porClasse[k] || 0; if (!v) return;
    var p = v * 100 / t;
    h += '<circle cx="21" cy="21" r="15.9155" fill="none" stroke="' + COR_CLASSE[k] + '" stroke-width="6" stroke-dasharray="' + p.toFixed(3) + ' ' + (100 - p).toFixed(3) + '" stroke-dashoffset="' + off.toFixed(3) + '"/>';
    off -= p;
  });
  return h + '</svg>';
}

function barrasEvolucao(serie) {
  if (OCULTAR) return '<div class="ocultado">Gráfico oculto enquanto os valores estiverem ocultos</div>';
  var W = 600, H = 200, pad = 18, topo = 22, base = H - 24, n = serie.length;
  var max = Math.max.apply(null, serie.map(function (x) { return x.total; }).concat([1]));
  var slot = (W - 2 * pad) / n, bw = slot * 0.58, svg = '<svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolução das despesas nos últimos meses">';
  svg += '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + base + '" y2="' + base + '" stroke="#c9cde3" stroke-width="1"/>';
  serie.forEach(function (x, i) {
    var cx = pad + slot * i + (slot - bw) / 2, y = base, atual = i === n - 1;
    ['fixa', 'parcela', 'outra'].forEach(function (k) {
      var v = x.porClasse[k] || 0; if (!v) return;
      var hh = (base - topo) * v / max; y -= hh;
      svg += '<rect x="' + cx.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(1) + '" fill="' + COR_CLASSE[k] + '"' + (atual ? '' : ' opacity=".8"') + '/>';
    });
    svg += '<text x="' + (cx + bw / 2).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="' + (atual ? 700 : 400) + '" fill="#020733">' + (x.total ? compacto(x.total) : '') + '</text>';
    svg += '<text x="' + (cx + bw / 2).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="12" font-weight="' + (atual ? 700 : 400) + '" fill="#5b6080">' + mesCurto(x.mes) + '</text>';
  });
  return svg + '</svg>';
}

TELAS.comp = function () {
  var h = hoje(), ym = mesInit('mesComp'), c = F.comprometimento(E, ym, h), serie = F.comprometimentoSerie(E, ym, 6, h), ini = F.inicioMes(ym), fim = F.fimMes(ym);
  var cfg = E.config, base = cfg.rendaBase || 'total';
  var o = '<h2 class="pg">Comprometimento da renda</h2>' + mesNav('mesComp');
  o += '<div class="seg" role="tablist" aria-label="Base da renda">' + [['recebida', 'Recebida'], ['prevista', 'Prevista'], ['total', 'Total']].map(function (x) {
    return '<button role="tab" data-act="rendaBase" data-v="' + x[0] + '"' + (base === x[0] ? ' class="on" aria-selected="true"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  o += '<div class="sub" style="margin:-4px 2px 10px">Base usada: <b>' + NOME_BASE[base] + '</b> — ' + R(c.renda) + ' em ' + F.nomeMes(ym) + '.</div>';
  if (c.pct == null) {
    o += '<div class="msg aviso"><b>Sem renda neste mês pela base escolhida.</b> Não dá para calcular o percentual comprometido. Lance suas entradas (ou troque a base acima) para ver a análise.' +
      (c.total ? ' As obrigações do mês somam ' + R(c.total) + '.' : '') + '</div>';
  } else {
    o += '<div class="card" style="text-align:center"><div class="pct-g">' + P(c.pct) + '</div><span class="chip ' + c.faixa + '">' + NOME_FAIXA[c.faixa] + '</span>' +
      barraHtml(Math.min(c.pct, 100), c.faixa) +
      '<div class="sub">' + R(c.total) + ' de obrigações para ' + R(c.renda) + ' de renda</div>' +
      '<div class="sub" style="margin-top:4px">Saudável até ' + P(cfg.faixaSaudavel) + ' · Atenção até ' + P(cfg.faixaAtencao) + ' · Crítico acima. <button class="lk" data-act="nav" data-t="config" data-p=\'{"abrir":"alertas"}\'>Mudar faixas</button></div></div>';
  }
  // divisão por tipo
  o += '<div class="sec"><h3>Divisão por tipo de obrigação</h3></div><div class="card">';
  if (!(c.total > 0)) o += '<div class="vazio">Nenhuma obrigação neste mês.</div>';
  else {
    o += '<div class="donut-wrap">' + (OCULTAR ? '<div class="ocultado" style="width:150px;padding:50px 6px">Oculto</div>' : donutSvg(c)) + '<div class="legd">' +
      ['fixa', 'parcela', 'outra'].map(function (k) {
        var v = c.porClasse[k] || 0;
        return '<button data-act="lista"' + dp({ filtro: { tipo: 'D', de: ini, ate: fim, classe: k }, titulo: NOME_CLASSE[k] + ' — ' + F.nomeMes(ym) }) + '><i style="background:' + COR_CLASSE[k] + '"></i><span><b>' + NOME_CLASSE[k] + '</b><br><small>' + R(v) + (c.total ? ' · ' + P(Math.round(v * 1000 / c.total) / 10) : '') + '</small></span></button>';
      }).join('') + '</div></div>';
  }
  o += '<div class="sub" style="margin-top:8px">Parcelas e faturas de cartão entram uma única vez: a compra coberta por uma fatura do mesmo cartão e mês não é somada de novo.</div></div>';
  // comparativo
  o += '<div class="sec"><h3>Comparativo mês a mês</h3></div><div class="card rolar"><table class="tb"><thead><tr><th>Mês</th><th class="n">Renda</th><th class="n">Obrigações</th><th class="n">%</th><th class="n">Variação</th><th class="n">p.p.</th></tr></thead><tbody>';
  serie.slice().reverse().forEach(function (x) {
    o += '<tr' + (x.mes === ym ? ' style="background:#eef6fd"' : '') + '><td><b>' + F.nomeMes(x.mes).replace(' de ', '/') + '</b></td><td class="n">' + R(x.renda) + '</td><td class="n">' + R(x.total) + '</td><td class="n">' + (x.pct == null ? '<span class="sub">sem renda</span>' : '<span class="chip ' + x.faixa + '">' + P(x.pct) + '</span>') + '</td><td class="n">' + varHtml(x.varValor) + '</td><td class="n">' + varPctHtml(x.varPct) + '</td></tr>';
  });
  o += '</tbody></table></div>';
  // evolução
  o += '<div class="sec"><h3>Evolução das despesas</h3></div><div class="card">' + barrasEvolucao(serie) +
    '<div class="leg" style="justify-content:center">' + ['fixa', 'parcela', 'outra'].map(function (k) { return '<span><i style="background:' + COR_CLASSE[k] + '"></i>' + NOME_CLASSE[k] + '</span>'; }).join('') + '</div></div>';
  var ult = serie[serie.length - 1], pen = serie[serie.length - 2];
  if (ult && pen && ult.varValor > 0 && !OCULTAR) o += '<div class="msg aviso">As obrigações de ' + F.nomeMes(ult.mes) + ' ficaram <b>' + R(ult.varValor) + '</b> acima de ' + F.nomeMes(pen.mes) + '. Vale conferir o que cresceu.</div>';
  return o;
};
ACOES.rendaBase = function (t) { E.config.rendaBase = t.dataset.v; salvar(); render(true); };

/* ===== Cadastros: categorias, localizações, instituições, cartões e recorrências ===== */
var CAD = {
  catD: { rot: 'Categorias de débito', un: 'categoria de débito', lista: function () { return E.cadastros.categoriasDebito; }, pre: 'cd', campo: 'categoriaId' },
  catC: { rot: 'Categorias de crédito', un: 'categoria de crédito', lista: function () { return E.cadastros.categoriasCredito; }, pre: 'cc', campo: 'categoriaId' },
  loc: { rot: 'Localizações', un: 'localização', lista: function () { return E.cadastros.localizacoes; }, pre: 'lo', campo: 'localizacaoId' },
  inst: { rot: 'Contas e instituições financeiras', un: 'instituição', lista: function () { return E.cadastros.instituicoes; }, pre: 'in', campo: 'instituicaoId' },
  cartao: { rot: 'Cartões de crédito', un: 'cartão', lista: function () { return E.cadastros.cartoes; }, pre: 'ct', campo: 'cartaoId' }
};
var NOME_PER = {}; PERIODOS.forEach(function (p) { NOME_PER[p[0]] = p[1]; });

function usosCad(k, id) {
  var c = CAD[k], n = 0;
  E.lancamentos.forEach(function (l) { if (l[c.campo] === id) n++; });
  E.recorrencias.forEach(function (r) { if (r.modelo && r.modelo[c.campo] === id) n++; });
  if (k === 'inst') E.cadastros.cartoes.forEach(function (ct) { if (ct.instituicaoId === id) n++; });
  return n;
}
function subCad(k, x) {
  if (k === 'catD') { var lm = (E.config.limites || {})[x.id]; return (NOME_CLASSE[x.classe] || '') + (lm ? ' · limite ' + R(lm) + '/mês' : ''); }
  if (k === 'cartao') return x.instituicaoId ? instNome(x.instituicaoId) : 'Sem instituição';
  if (k === 'inst') return x.saldoInicial ? 'saldo inicial ' + R(x.saldoInicial) : '';
  return '';
}

TELAS.cad = function (p) {
  if (p && p.abrir) UI.ab['cad_' + p.abrir] = true;
  var o = '<h2 class="pg">Cadastros</h2><div class="sub" style="margin:-8px 0 12px">Crie e organize o que aparece nas listas dos lançamentos. Nada aqui altera valores já lançados.</div>';
  ['catD', 'catC', 'loc', 'inst', 'cartao'].forEach(function (k) {
    var c = CAD[k], ls = c.lista();
    o += acc('cad_' + k, c.rot + ' (' + ls.length + ')',
      (ls.length ? '<div class="lst">' + ls.map(function (x) {
        return '<div class="it cad"><span class="m"><b>' + esc(x.nome) + '</b>' + (subCad(k, x) ? '<small>' + esc(subCad(k, x)) + '</small>' : '') + '</span>' +
          '<button class="btn peq sec2" data-act="cadEdit" data-k="' + k + '" data-id="' + esc(x.id) + '">Editar</button>' +
          '<button class="btn peq sec2" data-act="cadDel" data-k="' + k + '" data-id="' + esc(x.id) + '" aria-label="Excluir ' + esc(x.nome) + '">Excluir</button></div>';
      }).join('') + '</div>' : '<div class="vazio">Nada cadastrado ainda.</div>') +
      '<div class="btns"><button class="btn" data-act="cadEdit" data-k="' + k + '" data-id="">+ Adicionar ' + c.un + '</button></div>');
  });
  var recs = E.recorrencias.filter(function (r) { return r.ativa; });
  o += acc('cad_rec', 'Recorrências ativas (' + recs.length + ')', recs.length ? '<div class="lst">' + recs.map(function (r) {
    var m = r.modelo || {};
    return '<div class="it cad ' + r.tipo + '"><span class="m"><b>' + esc(m.descricao || '(sem descrição)') + '</b><small>' + (r.tipo === 'D' ? 'Débito' : 'Crédito') + ' · ' + NOME_PER[r.periodicidade] + ' · dia ' + r.diaVenc + (r.variavel ? ' · valor estimado' : '') + (r.fim ? ' · até ' + D(r.fim) : '') + '</small></span>' +
      '<span class="v"><b>' + R(r.valor) + '</b></span><button class="btn peq sec2" data-act="cadRecFim" data-id="' + esc(r.id) + '">Encerrar</button></div>';
  }).join('') + '</div>' : '<div class="vazio">Nenhuma recorrência ativa. Elas nascem quando você lança um débito ou crédito recorrente.</div>');
  return o;
};

ACOES.cadEdit = function (t) {
  var k = t.dataset.k, id = t.dataset.id, c = CAD[k], x = id ? c.lista().filter(function (i) { return i.id === id; })[0] : null;
  var corpo = fCampo('cd_nome', 'Nome', x ? x.nome : '', { max: 60 });
  if (k === 'catD') corpo += fSel('cd_classe', 'Tipo de obrigação (para o comprometimento da renda)', CLASSES, x ? x.classe : 'outra') +
      fMoeda('cd_limite', 'Limite de gasto mensal (opcional)', x ? ((E.config.limites || {})[x.id] || 0) : 0, { dica: 'Quando as obrigações do mês nessa categoria chegarem a 80% do limite, o app avisa; passando de 100%, avisa que estourou. Deixe em branco para não ter limite.' });
  if (k === 'inst') corpo += fMoeda('cd_saldo', 'Saldo desta conta em ' + D(E.config.dataSaldoInicial) + ' (opcional)', x ? Math.abs(x.saldoInicial || 0) : 0, { dica: 'Informe quanto havia nesta conta na data de referência do saldo. Depois, o saldo é calculado sozinho a partir dos lançamentos e das transferências. Esse valor é somado ao saldo total.' }) +
    '<label class="chk"><input type="checkbox" id="cd_saldoneg"' + (x && x.saldoInicial < 0 ? ' checked' : '') + '> O saldo era negativo</label>';
  if (k === 'cartao') {
    corpo += fCampo('cd_inst', 'Operadora ou instituição bancária', x && x.instituicaoId ? instNome(x.instituicaoId) : '', { lista: 'dl_inst2', ph: 'Ex.: Nubank' }) +
      '<datalist id="dl_inst2">' + E.cadastros.instituicoes.map(function (i) { return '<option value="' + esc(i.nome) + '">'; }).join('') + '</datalist>';
  }
  if (x && k === 'catD' && x.tipo !== 'outra') corpo += '<div class="msg info">Categoria padrão do app: você pode renomear, mas ela mantém o formulário especial (cartão, aluguel, energia…).</div>';
  abrirModal({ titulo: (x ? 'Editar ' : 'Nova ') + c.un, corpo: corpo, rastrear: true,
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="cadSalvar" data-k="' + k + '" data-id="' + esc(id) + '">Salvar</button>' });
};
ACOES.cadSalvar = function (t) {
  var k = t.dataset.k, id = t.dataset.id, c = CAD[k], nome = v('cd_nome');
  if (!nome) return toast('Informe o nome.', 'erro');
  var dup = c.lista().some(function (x) { return x.id !== id && x.nome.toLowerCase() === nome.toLowerCase(); });
  if (dup) return toast('Já existe um item com esse nome.', 'erro');
  var x = id ? c.lista().filter(function (i) { return i.id === id; })[0] : null;
  if (!x) { x = { id: novoId(c.pre), nome: nome }; if (k === 'catD') x.tipo = 'outra'; c.lista().push(x); }
  x.nome = nome;
  if (k === 'catD') { x.classe = v('cd_classe') || 'outra'; F.definirLimite(E, x.id, vMoeda('cd_limite')); }
  if (k === 'inst') x.saldoInicial = vMoeda('cd_saldo') * (qs('#cd_saldoneg').checked ? -1 : 1);
  if (k === 'cartao') x.instituicaoId = v('cd_inst') ? garantirInst(v('cd_inst')) : '';
  salvar(); fecharModal(true); render(true); toast('Cadastro salvo.', 'ok');
};
ACOES.cadDel = function (t) {
  var k = t.dataset.k, id = t.dataset.id, c = CAD[k], x = c.lista().filter(function (i) { return i.id === id; })[0]; if (!x) return;
  if (k === 'catD' && x.tipo !== 'outra') return toast('Categoria padrão do app não pode ser excluída. Renomeie, se quiser.', 'erro');
  var n = usosCad(k, id);
  if (n) return toast('"' + x.nome + '" está em uso (' + plural(n, 'vez', 'vezes') + '). Renomeie em vez de excluir.', 'erro');
  confirmar('Excluir "' + x.nome + '"?', function () {
    var l = c.lista(); l.splice(l.indexOf(x), 1); salvar(); render(true); toast('Excluído.', 'ok');
  }, { ok: 'Excluir', perigo: true });
};
ACOES.cadRecFim = function (t) {
  var r = E.recorrencias.filter(function (x) { return x.id === t.dataset.id; })[0]; if (!r) return;
  abrirModal({ titulo: 'Encerrar recorrência', rastrear: true,
    corpo: '<div class="sub" style="margin-bottom:8px"><b>' + esc((r.modelo || {}).descricao || '') + '</b><br>As ocorrências <b>depois</b> da data escolhida e sem movimento serão canceladas. O que já foi ' + (r.tipo === 'D' ? 'pago' : 'recebido') + ' e o histórico ficam guardados.</div>' + fData('rf2_data', 'Última ocorrência válida', hoje()),
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn perigo" data-act="cadRecFimOk" data-id="' + esc(r.id) + '">Encerrar</button>' });
};
ACOES.cadRecFimOk = function (t) {
  var d = vData('rf2_data'); if (!d) return toast('Data inválida (dd/mm/aaaa).', 'erro');
  var n = F.encerrarRecorrencia(E, t.dataset.id, d); salvar(); fecharModal(true); render(true);
  toast('Recorrência encerrada (' + plural(n, 'ocorrência cancelada', 'ocorrências canceladas') + ').', 'ok');
};

/* ===== Configurações: perfil, saldo, alertas, privacidade e acesso, backup, histórico ===== */
function hashSenha(sal, senha) {
  var txt = sal + '|' + senha;
  if (window.crypto && window.crypto.subtle && window.TextEncoder) {
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  var h = 5381, i; for (i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) | 0;
  return Promise.resolve('d' + (h >>> 0).toString(16));
}
function salAleatorio() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }

function historicoGeral(lim) {
  var h = [];
  E.lancamentos.forEach(function (l) { (l.historico || []).forEach(function (x) { h.push({ em: x.em, acao: x.acao, det: x.detalhe, id: l.id, nome: l.descricao }); }); });
  E.ajustes.forEach(function (a) { h.push({ em: a.criadoEm, acao: 'ajuste de saldo', det: F.brl(a.saldoAntes) + ' → ' + F.brl(a.saldoDepois) + (a.obs ? ' · ' + a.obs : ''), id: '', nome: 'Saldo' }); });
  h.sort(function (a, b) { return a.em < b.em ? 1 : a.em > b.em ? -1 : 0; });
  return h.slice(0, lim);
}

TELAS.config = function (p) {
  if (p && p.abrir) UI.ab['cf_' + p.abrir] = true;
  var h = hoje(), S = F.saldos(E, h), cfg = E.config, o = '<h2 class="pg">Configurações</h2>';
  o += nvCartaoConta();
  // Perfil
  o += acc('cf_perfil', 'Perfil', fCampo('cf_nome', 'Primeiro nome', (E.perfil && E.perfil.nome) || '', { max: 40 }) + '<button class="btn" data-act="cfNome">Salvar nome</button>');
  // Saldo
  var aj = E.ajustes.slice().reverse().slice(0, 8);
  o += acc('cf_saldo', 'Saldo inicial e ajuste de saldo',
    '<div class="card" style="box-shadow:none;border:1px solid var(--linha)"><div class="linha-total"><span>Saldo inicial informado</span><b>' + R(cfg.saldoInicial) + '</b></div>' +
    '<div class="linha-total"><span>Data de referência</span><b>' + D(cfg.dataSaldoInicial) + '</b></div>' +
    '<div class="linha-total"><span>Saldo realizado hoje</span><b>' + R(S.realizado) + '</b></div></div>' +
    '<div class="msg info">O saldo realizado é o saldo inicial mais o que você confirmou como recebido, menos o que confirmou como pago, a partir da data de referência. Movimentos de datas anteriores não mudam o saldo.</div>' +
    '<h3>Ajustar ao saldo real do banco</h3><div class="sub" style="margin-bottom:6px">Se o saldo do banco não bate com o do app, informe o valor real. O app cria um ajuste identificado, sem apagar nada.</div>' +
    fMoeda('cf_aj', 'Saldo real agora', 0) + '<label class="chk"><input type="checkbox" id="cf_ajneg"> O saldo está negativo</label>' + fCampo('cf_ajobs', 'Motivo (opcional)', '', { max: 120 }) +
    '<button class="btn" data-act="cfAjustar">Ajustar saldo</button>' +
    (aj.length ? '<h3 style="margin-top:14px">Últimos ajustes</h3>' + aj.map(function (a) { return '<div class="linha-total" style="display:block"><b>' + D(a.data) + '</b> · ' + R(a.saldoAntes) + ' → ' + R(a.saldoDepois) + ' <span class="sub">(' + (a.valor >= 0 ? '+' : '−') + R(Math.abs(a.valor)).replace('-', '') + ')</span>' + (a.obs ? '<div class="sub">' + esc(a.obs) + '</div>' : '') + '</div>'; }).join('') : '') +
    '<h3 style="margin-top:14px">Corrigir o saldo inicial</h3>' +
    fMoeda('cf_si', 'Saldo inicial', Math.abs(cfg.saldoInicial)) + '<label class="chk"><input type="checkbox" id="cf_sineg"' + (cfg.saldoInicial < 0 ? ' checked' : '') + '> O saldo inicial era negativo</label>' + fData('cf_sid', 'Data de referência', cfg.dataSaldoInicial) +
    '<button class="btn sec2" data-act="cfSaldoIni">Salvar saldo inicial</button>');
  // Alertas e análise
  o += acc('cf_alertas', 'Alertas e análise de renda',
    '<div class="g2 q">' + fCampo('cf_ad', 'Avisar com quantos dias de antecedência?', cfg.alertaDias, { attrs: 'inputmode="numeric" data-mask="inteiro"' }) +
    fSel('cf_rb', 'Renda base padrão', [['recebida', 'Renda recebida'], ['prevista', 'Renda prevista'], ['total', 'Total (recebida + prevista)']], cfg.rendaBase) + '</div>' +
    '<div class="g2 q">' + fCampo('cf_fs', 'Saudável até (% da renda)', cfg.faixaSaudavel, { attrs: 'inputmode="numeric" data-mask="inteiro"' }) +
    fCampo('cf_fa', 'Atenção até (% da renda)', cfg.faixaAtencao, { attrs: 'inputmode="numeric" data-mask="inteiro"' }) + '</div>' +
    '<div class="sub" style="margin-bottom:8px">Acima da segunda faixa o comprometimento é considerado crítico.</div><button class="btn" data-act="cfAlertas">Salvar</button>');
  // Privacidade e acesso
  o += acc('cf_priv', 'Privacidade e acesso',
    '<div class="btns" style="margin:0 0 10px"><button class="btn sec2" data-act="ocultar">' + ic(OCULTAR ? 'eye' : 'eyeoff') + (OCULTAR ? ' Mostrar valores' : ' Ocultar valores') + '</button></div>' +
    '<h3>Senha deste aparelho</h3>' +
    (cfg.lockHash
      ? '<div class="msg info">Senha ativa. O app pede a senha ao abrir e depois de ficar ' + (cfg.lockMin || 5) + ' min em segundo plano.</div>' +
        fSel('cf_lm', 'Pedir a senha depois de', [[1, '1 minuto'], [5, '5 minutos'], [15, '15 minutos'], [30, '30 minutos']], cfg.lockMin || 5, { attrs: 'data-chg="cfLockMin"' }) +
        '<div class="btns"><button class="btn sec2" data-act="bloquear">' + ic('lock') + ' Bloquear agora</button><button class="btn sec2" data-act="lockAlt">Trocar senha</button><button class="btn sec2" data-act="lockRem">Remover senha</button></div>'
      : '<div class="sub" style="margin-bottom:8px">Opcional. Impede que outra pessoa que pegue este aparelho abra seus dados financeiros.</div><button class="btn" data-act="lockDef">' + ic('lock') + ' Definir senha</button>') +
    '<div class="msg aviso" style="margin-top:10px">A senha protege o acesso ao app, mas os dados ficam salvos neste aparelho sem criptografia. Quem tiver acesso ao aparelho desbloqueado e ao navegador consegue ler os arquivos. Faça backups.</div>');
  // Backup
  o += acc('cf_backup', 'Backup e restauração',
    '<div class="sub" style="margin-bottom:8px">Seus dados ficam só neste aparelho. Baixe um backup de vez em quando e guarde em outro lugar.</div>' +
    '<div class="btns" style="margin:0 0 12px"><button class="btn" data-act="bkExport">' + ic('download') + ' Baixar backup (JSON)</button></div>' +
    '<label class="f"><span>Restaurar de um backup</span><input type="file" id="bk_file" accept=".json,application/json"></label>' +
    '<button class="btn sec2" data-act="bkImport">Restaurar backup</button>' +
    '<div class="sub" style="margin-top:10px">O arquivo tem o esquema versionado (v' + F.VERSAO_ESQUEMA + ') e cada lançamento guarda o campo <i>origemExterna</i>, preparado para integrar no futuro com Precificação Pro, Recibo Pro e Gestor de Contratos. Nenhuma integração está ativa nesta versão.</div>');
  // Histórico
  var hg = historicoGeral(100);
  o += acc('cf_hist', 'Histórico de operações (últimas ' + hg.length + ')', hg.length ? '<div class="lst">' + hg.map(function (x) {
    return (x.id ? '<button class="it hs" data-act="detalhe" data-id="' + esc(x.id) + '">' : '<div class="it hs">') + '<span class="m"><b style="white-space:normal">' + esc(x.nome) + ' · ' + esc(x.acao) + '</b><small style="white-space:normal">' + esc(x.det) + '</small></span><span class="v"><small class="sub">' + new Date(x.em).toLocaleString('pt-BR') + '</small></span>' + (x.id ? '</button>' : '</div>');
  }).join('') + '</div>' : '<div class="vazio">Nada registrado ainda.</div>');
  // Perigo
  o += acc('cf_perigo', 'Apagar todos os dados',
    '<div class="msg erro">Apaga lançamentos, cadastros, saldos e configurações <b>deste aparelho</b>. Não tem volta. Baixe um backup antes.</div><button class="btn perigo" data-act="cfApagar">Apagar tudo</button>');
  return o;
};

ACOES.cfNome = function () { var n = v('cf_nome'); if (!n) return toast('Informe o nome.', 'erro'); E.perfil = E.perfil || {}; E.perfil.nome = n; salvar(); render(true); toast('Nome salvo.', 'ok'); };
ACOES.cfSaldoIni = function () {
  var val = vMoeda('cf_si') * (qs('#cf_sineg').checked ? -1 : 1), d = vData('cf_sid');
  if (!d) return toast('Data de referência inválida (dd/mm/aaaa).', 'erro');
  if (d > hoje()) return toast('A data de referência não pode ser futura.', 'erro');
  confirmar('Mudar o saldo inicial altera o saldo realizado e os saldos projetados. Continuar?', function () {
    F.definirSaldoInicial(E, val, d); salvar(); render(true); toast('Saldo inicial atualizado.', 'ok');
  }, { ok: 'Mudar saldo inicial' });
};
ACOES.cfAjustar = function () {
  var val = vMoeda('cf_aj') * (qs('#cf_ajneg').checked ? -1 : 1), h = hoje(), atual = F.saldos(E, h).realizado, dif = val - atual;
  if (!v('cf_aj') && !qs('#cf_ajneg').checked) return toast('Informe o saldo real do banco.', 'erro');
  if (dif === 0) return toast('O saldo do app já é igual ao informado.', 'ok');
  confirmar('O app mostra ' + F.brl(atual) + ' e você informou ' + F.brl(val) + '. Será criado um ajuste de ' + (dif > 0 ? '+' : '−') + F.brl(Math.abs(dif)) + ', que fica no histórico.', function () {
    F.ajustarSaldo(E, val, h, v('cf_ajobs'), h); salvar(); render(true); toast('Saldo ajustado.', 'ok');
  }, { ok: 'Ajustar', titulo: 'Ajustar saldo' });
};
ACOES.cfAlertas = function () {
  var ad = parseInt(v('cf_ad'), 10), fs = parseInt(v('cf_fs'), 10), fa = parseInt(v('cf_fa'), 10);
  if (isNaN(ad) || ad < 0 || ad > 60) return toast('Antecedência dos alertas: de 0 a 60 dias.', 'erro');
  if (isNaN(fs) || isNaN(fa) || fs < 1 || fa <= fs) return toast('A faixa de atenção precisa ser maior que a saudável.', 'erro');
  E.config.alertaDias = ad; E.config.faixaSaudavel = fs; E.config.faixaAtencao = fa; E.config.rendaBase = v('cf_rb') || 'total';
  salvar(); render(true); toast('Configurações salvas.', 'ok');
};
ACOES.cfLockMin = function (t) { E.config.lockMin = +t.value; salvar(); toast('Salvo.', 'ok'); };

/* ---------- Senha ---------- */
function formSenha(atual, nova, rotuloNova) {
  return (atual ? '<label class="f"><span>Senha atual</span><input type="password" id="lk_atual" autocomplete="current-password"></label>' : '') +
    (nova ? '<label class="f"><span>' + rotuloNova + '</span><input type="password" id="lk_nova" autocomplete="new-password"><small>Mínimo de 4 caracteres.</small></label>' +
      '<label class="f"><span>Repita a senha</span><input type="password" id="lk_rep" autocomplete="new-password"></label>' : '');
}
ACOES.lockDef = function () { abrirModal({ titulo: 'Definir senha', rastrear: true, corpo: formSenha(false, true, 'Nova senha'), rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="lockDefOk">Salvar senha</button>' }); };
ACOES.lockAlt = function () { abrirModal({ titulo: 'Trocar senha', rastrear: true, corpo: formSenha(true, true, 'Nova senha'), rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="lockDefOk" data-alt="1">Trocar senha</button>' }); };
ACOES.lockRem = function () { abrirModal({ titulo: 'Remover senha', rastrear: true, corpo: formSenha(true, false), rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn perigo" data-act="lockRemOk">Remover senha</button>' }); };
function conferirSenhaAtual(cb) {
  var s = v('lk_atual'); if (!s) return toast('Digite a senha atual.', 'erro');
  hashSenha(E.config.lockSal, document.getElementById('lk_atual').value).then(function (h) { if (h !== E.config.lockHash) toast('Senha atual incorreta.', 'erro'); else cb(); });
}
ACOES.lockDefOk = function (t) {
  var go = function () {
    var a = document.getElementById('lk_nova').value, b = document.getElementById('lk_rep').value;
    if (a.length < 4) return toast('A senha precisa ter pelo menos 4 caracteres.', 'erro');
    if (a !== b) return toast('As duas senhas não são iguais.', 'erro');
    var sal = salAleatorio();
    hashSenha(sal, a).then(function (h) { E.config.lockSal = sal; E.config.lockHash = h; E.config.lockMin = E.config.lockMin || 5; LOCK_OK = true; salvar(); fecharModal(true); render(true); toast('Senha definida.', 'ok'); });
  };
  if (t.dataset.alt === '1') conferirSenhaAtual(go); else go();
};
ACOES.lockRemOk = function () { conferirSenhaAtual(function () { delete E.config.lockHash; delete E.config.lockSal; salvar(); fecharModal(true); render(true); toast('Senha removida.', 'ok'); }); };

/* ---------- Backup ---------- */
ACOES.bkExport = function () {
  var c = JSON.parse(JSON.stringify(E)); delete c.config.lockHash; delete c.config.lockSal;
  baixar('fenix-fluxo-de-caixa-backup-' + hoje() + '.json', F.exportar(c), 'application/json'); nvRegistrarBackup(); toast('Backup gerado.', 'ok');
};
ACOES.bkImport = function () {
  var f = qs('#bk_file').files[0]; if (!f) return toast('Escolha o arquivo de backup (.json).', 'erro');
  var fr = new FileReader();
  fr.onload = function () {
    var novo; try { novo = F.importar(String(fr.result)); } catch (e) { return toast(e.message, 'erro'); }
    confirmarPalavra('Substituir TODOS os dados deste aparelho pelos do backup (' + plural(novo.lancamentos.length, 'lançamento', 'lançamentos') + ')? O que existe hoje será perdido.', 'SUBSTITUIR', function () {
      novo.perfil = novo.perfil || { nome: (E.perfil && E.perfil.nome) || '' };
      if (E.config.lockHash) { novo.config.lockHash = E.config.lockHash; novo.config.lockSal = E.config.lockSal; novo.config.lockMin = E.config.lockMin; } else { delete novo.config.lockHash; delete novo.config.lockSal; }
      E = novo; F.gerarRecorrencias(E, hoje()); salvar(); UI.ab = {}; render(); toast('Backup restaurado.', 'ok');
    }, 'Restaurar backup');
  };
  fr.onerror = function () { toast('Não foi possível ler o arquivo.', 'erro'); };
  fr.readAsText(f);
};

/* ---------- Apagar tudo ---------- */
function apagarTudo() {
  try { localStorage.removeItem(CHAVE); localStorage.removeItem(CHAVE + ':ocultar'); } catch (x) {}
  E = F.estadoNovo(hoje()); E.perfil = { nome: '' }; OCULTAR = false; LOCK_OK = false; dirty = false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (x) {}
  location.reload();
}
ACOES.cfApagar = function () {
  confirmarPalavra('Isto apaga todos os lançamentos, cadastros, saldos e configurações deste aparelho. Não tem volta.', 'APAGAR', apagarTudo, 'Apagar tudo');
};

/* ===== Sobre, Changelog e Manual (somente para ler e baixar) ===== */
var SELO_LIVRO = '6.8';
var MANUAL_MD = "# Manual do usuário — Fênix | Fluxo de Caixa v{{VERSAO}}\n\nEste manual mostra, passo a passo, como usar cada tela. Os exemplos usam a data de hoje como **02/11/2026** (e **06/11/2026** na parte de importação de extrato).\n\n## 1. A ideia do aplicativo\n\nO app mostra **quanto você tem, quanto deve, quanto vai receber e quando**. A regra principal é separar três coisas:\n\n- **Realizado:** dinheiro que de fato entrou ou saiu.\n- **Pendente:** conta ou recebimento que já deveria ter acontecido e ainda não foi confirmado.\n- **Projetado:** movimento futuro esperado (só estimativa).\n\nPor isso existem **dois saldos**, sempre no topo da tela:\n\n| Saldo | O que é |\n|---|---|\n| **Saldo realizado** | Seu saldo inicial + o que você já recebeu − o que você já pagou. É o único que vale como \"dinheiro disponível\". |\n| **Saldo projetado** | O saldo realizado + recebíveis previstos − débitos futuros e pendentes. É **estimativa**, nunca saldo do banco. |\n\nO app **nunca marca nada como pago ou recebido sozinho**. Você sempre confirma.\n\n## 2. Primeiro acesso\n\n![Tela de abertura](img/01-abertura.png)\n\nNa primeira vez o app pergunta:\n\n1. **Como podemos te chamar?** Digite só o primeiro nome. Exemplo: `Cristiano`.\n2. **Quanto você tem em conta hoje?** É o saldo inicial. Digite apenas os números: `800000` vira `R$ 8.000,00` (a máscara coloca vírgula e ponto sozinha). Exemplo: `80000` vira `R$ 800,00`.\n3. **O saldo está negativo:** marque se você começa devendo ao banco.\n4. **Data de referência do saldo:** o dia a que esse saldo se refere. Movimentos a partir dessa data entram na conta.\n5. Toque em **Começar**.\n\n![Tela de abertura preenchida](img/01b-abertura-preenchida.png)\n\nSe você já tem um backup, toque em **Já tenho um backup — restaurar** e escolha o arquivo `.json`.\n\n## 3. Conhecendo a tela\n\n![Menu lateral](img/20-menu.png)\n\n- **Topo:** menu (☰), alertas (sino), ocultar valores (olho) e seu avatar. O ponto verde mostra que o aparelho está online; amarelo significa offline (o app continua funcionando).\n- **Barra de baixo:** Resumo, Débitos, o botão **+** no centro (novo lançamento), Fluxo e Mais.\n- **Menu (☰):** todas as telas: Resumo, Dashboard dos Débitos, Dashboard dos Créditos, Fluxo de Caixa, **Contas**, **Faturas do cartão**, Lançar Débito, Lançar Crédito, Lançamentos, Extratos, **Importar extrato**, Comprometimento, Cadastros, Configurações e Sobre.\n\nTodos os cartões e números do app são **clicáveis**: ao tocar, você abre a lista dos lançamentos que formam aquele valor.\n\n## 4. Lançar um débito\n\nToque em **+** e depois em **Lançar débito** (ou use o menu).\n\n![Lançar débito](img/02-debito-parcelado.png)\n\n**Campos comuns a todos os débitos**\n\n- **Categoria:** Cartão de crédito, Aluguel, Energia elétrica, Água, Internet, Condomínio, Financiamento, Empréstimo, Seguro, Telefonia, Assinaturas, Mensalidades, Impostos, Despesas pessoais ou Outras despesas. Você cria outras em **Cadastros**.\n- **Descrição:** o nome que vai aparecer nas listas. Exemplo: `Notebook`.\n- **Localização:** a qual imóvel ou estabelecimento a conta pertence (Residência, Escritório, Sítio…). Pode ficar em branco.\n- **Como é esse débito?** **Único** (uma vez só), **Parcelado** ou **Recorrente** (repete todo período).\n- **Valor** e **Vencimento:** digite o valor só com números e a data como `12112026` (vira 12/11/2026). O ícone de calendário ao lado abre um seletor.\n- **Tipo de obrigação:** Despesa fixa, Parcela ou Outra obrigação. O app sugere sozinho (recorrente de valor fixo = fixa; parcelado = parcela) e você pode trocar. Esse tipo alimenta a análise de comprometimento da renda.\n- **Observações:** texto livre.\n\n**Cartão de crédito**\n\n1. Se ainda não tem cartão, abra **+ Cadastrar novo cartão**, digite o nome (`Nubank`) e a instituição, e toque em **Cadastrar cartão**.\n2. Em **O que você está lançando?** escolha **Compra individual** ou **Fatura do cartão**. Se você lançar a fatura de um mês, as compras do mesmo cartão que vencem nesse mês deixam de ser somadas, para o mesmo gasto não contar duas vezes. Depois de salvar a fatura, o app abre a tela dela para você detalhar as compras (veja a próxima seção).\n3. Em compra, informe a **Data da compra**.\n\n**Compra parcelada** (exemplo: notebook em 10x de R$ 200,00, você está na parcela 5)\n\n1. Marque **Parcelado**.\n2. Escolha **Informar por: Valor da parcela** (ou **Valor total**; nesse caso o app divide e ajusta os centavos na última parcela).\n3. **Valor da parcela:** `20000` (R$ 200,00).\n4. **Quantas parcelas foram contratadas?** `10`.\n5. **Qual parcela está sendo registrada?** `5`.\n6. **Qual a data de vencimento da parcela registrada?** `12/11/2026`.\n\n![Prévia das parcelas](img/02b-debito-previa.png)\n\nO app mostra a prévia: **6 parcelas** (5/10 até 10/10), cada uma no mesmo dia dos meses seguintes. As parcelas anteriores (1 a 4) **não** são lançadas. Toque em **Salvar débito**.\n\n**Recorrente** (exemplo: aluguel de R$ 1.600,00 todo dia 12)\n\n![Débito recorrente](img/03-debito-recorrente.png)\n\n1. Marque **Recorrente**.\n2. **Periodicidade:** diária, semanal, quinzenal, mensal, bimestral, trimestral, semestral ou anual.\n3. **Primeiro vencimento:** define o dia de vencimento (`12/11/2026`). Em meses curtos o app usa o último dia do mês.\n4. **Data de encerramento:** opcional. Em branco, o app mantém gerando os próximos lançamentos.\n5. **Valor:** **Fixo** ou **Variável (estimado)**, como a conta de luz. No variável, o valor digitado é a estimativa e você corrige quando a conta chegar.\n\nOs lançamentos futuros entram como **previstos**. Se você tentar lançar um débito idêntico a outro (mesma descrição, valor e vencimento), o app avisa sobre a possível duplicidade.\n\n## 5. Fatura do cartão: abrir e detalhar as compras\n\nPara ter **controle imediato**, lance a fatura pelo **valor bruto** e vá detalhando as compras quando puder. O valor bruto é o que conta no saldo, no comprometimento e nos extratos; as compras só mostram **de onde veio** cada gasto, sem somar de novo.\n\n**1. Lançar a fatura.** Menu → **Lançar Débito** → categoria **Cartão de crédito** → escolha o cartão → **O que você está lançando? Fatura do cartão** → valor e vencimento.\n\n![Lançando a fatura](img/34-lancar-fatura.png)\n\nAo salvar, o app abre a **tela da fatura**. Ela também fica em **Menu → Faturas do cartão** e, em **Lançamentos**, o botão **Abrir fatura (compras)** no detalhe de qualquer fatura.\n\n![Fatura recém-lançada](img/35-fatura-vazia.png)\n\n**2. Adicionar compras.** Toque em **+ Adicionar compra** e preencha:\n\n- **Data da compra**.\n- **De onde veio (estabelecimento)**: o app sugere os que você já usou e já escolhe a categoria que você usou da última vez.\n- **Por que veio (categoria)**: alimenta o limite de gasto.\n- **Valor**.\n- **Compra parcelada** (opcional): total de parcelas e a parcela desta fatura. Aqui o formato é **total/atual**: **10/03** é a 3ª de 10 parcelas, e o valor é o da parcela cobrada nesta fatura.\n- **Observação** (opcional).\n\n![Adicionando uma compra](img/36-adicionar-compra.png)\n\n![Compra parcelada](img/37-compra-parcelada.png)\n\nUse **Salvar e outra** para lançar várias compras seguidas: o formulário continua aberto e mantém a data da última.\n\n**3. Acompanhar.** A barra mostra quanto da fatura já foi detalhado e quanto **falta detalhar**. Abaixo, o resumo **por categoria** (com o que ainda está como \"Não detalhado\") e a lista de compras, que você pode **editar** ou **remover** (o histórico é mantido). Compras que você lançou à parte nesse mesmo cartão e mês também contam como detalhadas.\n\n![Fatura detalhada](img/38-fatura-detalhada.png)\n\nSe os itens somarem **mais** que a fatura, o app avisa para você conferir o valor da fatura ou os itens.\n\n**Limites por categoria.** As compras da fatura entram no limite do **mês da compra** (uma compra de 20/11 conta em novembro, mesmo que a fatura venza em dezembro). As parcelas **a partir da 2ª** contam no mês em que são cobradas. A parte ainda não detalhada fica na categoria da própria fatura, no mês do vencimento, então nada some nem conta duas vezes.\n\n**4. Pagar a fatura.** Toque em **Pagar fatura**: é uma baixa só, como em qualquer débito. A saída de dinheiro é o pagamento da fatura; as compras não geram saída.\n\n**E se pagar só uma parte?** Escolha **Foi parcial (o restante continua pendente)**. A fatura passa a mostrar quanto já foi pago e quanto falta.\n\n![Fatura paga parcialmente](img/39-fatura-parcial.png)\n\nPara levar o que sobrou para a próxima fatura, toque em **Rolar saldo para a próxima**:\n\n![Rolando o saldo](img/40-rolar-saldo.png)\n\n- A fatura atual é encerrada no valor que você pagou.\n- O saldo (mais os **juros e encargos** do rotativo, se você informar) vai para a fatura do novo vencimento: se ela já existir, é somada a ela; se não, é criada.\n- Na nova fatura aparecem os itens **Saldo da fatura de…** e **Juros e encargos**. O saldo rolado não conta de novo nos limites; os juros contam em \"Juros e encargos\".\n\n![Fatura com saldo rolado](img/41-fatura-rolada.png)\n\nA lista **Faturas do cartão** mostra todas, com vencimento, situação e o quanto cada uma já foi detalhada.\n\n![Lista de faturas](img/42-faturas.png)\n\n## 6. Lançar um crédito (entrada de dinheiro)\n\n![Crédito previsto](img/04-credito-previsto.png)\n\n1. **Esse dinheiro…:** **Já entrou (recebido)** ou **Ainda vai entrar (recebível previsto)**. Um recebível previsto **não** soma no saldo realizado.\n2. **Valor** e **Data do recebimento** (ou data prevista).\n3. **Origem do recurso:** de onde veio. Exemplos: `Salário`, `Cliente João`, `Venda balcão`. O app lembra as origens já usadas.\n4. **Categoria do crédito** e **Descrição complementar** (opcional).\n5. **Como esse recebimento acontece?** **Uma vez só**, **Parcelado** (várias parcelas a receber) ou **Recorrente** (diário, semanal, quinzenal, mensal…).\n6. **O valor a receber é fixo ou variável?** Quando o dinheiro ainda vai entrar (ou é parcelado/recorrente), o app pergunta:\n   - **Fixo (combinado):** o valor lançado é o que você espera receber.\n   - **Variável (estimado):** o valor lançado é só uma estimativa. Nas listas aparece **valor estimado** e, na hora de receber, o app pede o **valor real**. A diferença para a estimativa fica registrada no histórico.\n\n![Crédito parcelado](img/43-credito-parcelado.png)\n\n### Recebível parcelado\n\nMarque **Parcelado**, informe em **quantas parcelas**, se o valor digitado é **da parcela** ou **o total** e **qual parcela** está lançando. O app mostra a prévia e cria todas as parcelas como **recebíveis previstos**, uma por vencimento. As parcelas aparecem no formato **total/atual** (`06/01` = 1ª de 6).\n\nExemplo: serviço de manutenção em 6 vezes de `500,00`, a partir de `15/12/2026`, valor **variável**. Entram 6 recebíveis previstos (dezembro a maio).\n\n### Recebível recorrente (diário, semanal, mensal…)\n\nMarque **Recorrente**, escolha a **periodicidade** e, se quiser, a data final. Cada ocorrência entra como recebível previsto no fluxo de caixa. Exemplo de salário: **Ainda vai entrar**, valor `300000`, data `05/12/2026`, origem `Salário`, **Recorrente**, **Mensal**.\n\n![Crédito recorrente](img/05-credito-recorrente.png)\n\n### Receber um valor variável\n\nEm **Receber**, o app avisa que o valor é variável e, quando já existem recebimentos anteriores do mesmo parcelamento ou da mesma recorrência, mostra a **média dos últimos recebimentos** para ajudar a estimar os próximos. Informe o valor real; o saldo realizado só muda nesse momento.\n\n![Baixa de valor variável](img/45-baixa-variavel.png)\n\n![Recebíveis estimados](img/44-recebiveis-estimados.png)\n\n> **Previsão de caixa.** Os recebíveis previstos entram no **saldo projetado** e no **fluxo de caixa**, mas nunca no saldo realizado.\n\nVocê pode lançar **quantas entradas quiser no mesmo dia**. Use **Salvar e lançar outro** para repetir mais rápido.\n\nNo **Resumo**, o app pergunta todo dia: **\"Houve alguma entrada de capital hoje?\"** Toque em **Sim, lançar entrada** ou **Não houve**.\n\n## 7. Resumo do dia\n\n![Resumo](img/06-resumo.png)\n\nMostra o que **vence hoje**, o que **precisa ser pago** (vencidos e de hoje), o que está **previsto para receber hoje**, o que **entrou hoje** e o que **saiu hoje**.\n\n### Barras de evolução\n\n![Barras de evolução](img/06b-barras.png)\n\n- **Quitação do mês:** quanto do total de débitos do mês já foi pago. Pagamento parcial conta só o valor pago. Abaixo da barra aparece o **próximo vencimento** (descrição, valor, data e \"faltam X dias\"). A cor avisa: verde longe, amarelo perto (conforme a antecedência dos alertas) e vermelho vencido.\n- **Recebíveis previstos do mês:** quanto do que estava previsto para receber no mês já foi **realmente recebido**. O previsto nunca preenche a barra até você confirmar. Abaixo, o **próximo recebimento previsto**.\n\nToque em qualquer barra para ver a lista detalhada.\n\n## 8. Dashboard dos débitos\n\n![Dashboard dos débitos](img/07-dash-debitos.png)\n\n- **Débitos por período:** hoje, semana, mês e ano.\n- **Filtros:** categoria, localização, cartão ou instituição, situação e período.\n\n![Situação do mês](img/07b-dash-debitos-mes.png)\n\n- **Situação financeira do mês:** total de débitos, quitados, pendentes, vencidos, percentual de quitação e **o que falta quitar**. Use as setas para trocar de mês.\n- **Limites de gasto do mês:** para cada categoria que tem limite, uma barra mostra quanto do limite as obrigações do mês já ocupam, quanto ainda cabe e quanto já foi pago (veja a seção \"Limite de gasto por categoria\").\n- Há um atalho para a análise de comprometimento da renda.\n\n## 9. Dashboard dos créditos\n\n![Dashboard dos créditos](img/08-dash-creditos.png)\n\nMostra **separadamente** o que foi recebido e o que é previsto (hoje, semana, mês e ano), além de total pendente de recebimento, recebido parcialmente e inadimplido. Esses dois grupos nunca se misturam.\n\n## 10. Fluxo de caixa\n\nO Fluxo tem três visões, nas abas **Calendário**, **Linha do tempo** e **Lista**.\n\nNa parte de cima ficam os cartões: **Disponível agora (realizado)**, **Comprometido no mês**, **Previsto a receber no mês** e **Poderá sobrar no fim do mês** (estimativa). Um aviso mostra se algum dia do mês fica com saldo projetado negativo.\n\n### Calendário\n\n![Calendário financeiro](img/09-calendario.png)\n\nCada dia mostra as **entradas** (verde), as **saídas** (vermelho) e, embaixo, o **saldo projetado** ao fim do dia. Valores **previstos** aparecem em itálico com traço; os realizados, em negrito. Dias com saldo projetado **negativo** ficam em vermelho, e o dia de hoje fica marcado. Use as setas para mudar de mês.\n\nNo exemplo, o dia 10 tem dinheiro entrando, mas no dia 12 vencem várias contas e o saldo projetado fica negativo.\n\n### Detalhe do dia\n\n![Detalhe do dia](img/10-dia.png)\n\nToque em um dia para ver entradas, saídas, saldos e todos os lançamentos dele. Em cada um, o botão **Pagar** (ou **Receber**) confirma na hora. Embaixo, **+ Débito** e **+ Crédito** já abrem o lançamento com aquela data.\n\n### Linha do tempo\n\nMostra o saldo projetado por **dia, semana, mês ou ano**. Deslize para ver meses anteriores e futuros.\n\n## 11. Comprometimento da renda\n\n![Comprometimento da renda](img/11-comprometimento.png)\n\nResponde: **quanto da minha renda do mês já está comprometido?**\n\n- Escolha a **base da renda**: **Recebida**, **Prevista** ou **Total (recebida + prevista)**. O app diz qual está usando.\n- O **percentual** aparece com a faixa: **Saudável** (até 50%), **Atenção** (até 70%) ou **Crítico** (acima). Toque em **Mudar faixas** para ajustar.\n- Mais abaixo: a divisão por tipo (**despesas fixas, parcelas, outras obrigações**), o **comparativo com os meses anteriores** e a **evolução das despesas**.\n- Parcelas e faturas contam uma única vez. Sem renda no mês, o app avisa em vez de mostrar um percentual enganoso.\n\n## 12. Lista de lançamentos, detalhe e baixas\n\n![Lista de lançamentos](img/12-lista.png)\n\nA lista tem as abas **Todos / Débitos / Créditos**, **Mais filtros** (situação, categoria, período, \"somente em aberto\" e busca por texto) e o botão **Pagar/Receber** em cada linha. As situações são:\n\n- **Débitos:** Previsto, Pendente, Pago parcialmente, Quitado, Vencido, Cancelado.\n- **Créditos:** Previsto, Recebido parcialmente, Recebido, Pendente, Inadimplido, Cancelado.\n\nToque em uma linha para abrir o detalhe.\n\n![Detalhe do lançamento](img/13-detalhe.png)\n\nNo detalhe você vê todos os dados, os pagamentos já feitos e o **Histórico de alterações**. Os botões:\n\n- **Registrar pagamento / recebimento**\n- **Adiar:** muda a data.\n- **Não recebido** (créditos): o valor deixa de entrar na projeção e, passada a data, fica como inadimplido.\n- **Nova previsão do saldo** (créditos): o que faltou receber vira um novo recebível previsto.\n- **Editar:** descrição, valor, data, categoria, localização e observações.\n- **Mudar valor daqui pra frente** e **Encerrar recorrência** (lançamentos recorrentes). Só mexem no que ainda está em aberto.\n- **Cancelar lançamento:** o lançamento sai dos saldos, mas o histórico fica guardado e você pode **Reabrir**.\n\n### Registrar um pagamento\n\n![Registrar pagamento](img/14-pagamento.png)\n\n1. **Data real do pagamento:** não pode ser futura.\n2. **Valor efetivamente pago:** já vem com o que falta; altere se pagou outro valor.\n3. **O que aconteceu?** **Quitei** (este é o valor final) ou **Foi parcial** (o restante continua pendente).\n4. **Comprovante:** foto ou print, opcional.\n5. **Observação:** opcional. Toque em **Confirmar**.\n\nAo confirmar, o **saldo realizado** diminui (no pagamento) ou aumenta (no recebimento). O projetado só se ajusta pela diferença.\n\n## 13. Extratos\n\n![Extratos](img/15-extrato.png)\n\nEscolha o período (**dia, semana, mês, ano ou intervalo personalizado**) e abra **Mais filtros** para filtrar por categoria, localização, instituição, origem do crédito, tipo de despesa e situação. O extrato traz data, descrição, categoria, origem ou destino, valor, tipo, situação e vencimento ou recebimento, com os **totais de entradas, saídas e o resultado**.\n\nBotões: **CSV** (para planilha), **PDF** e **Imprimir**.\n\n## 14. Contas e transferências entre contas\n\nCadastre as suas contas (Nubank, Mercado Pago, Bradesco, Itaú, Uber Conta, Inter, BV, dinheiro em espécie…) e o app passa a mostrar **quanto há em cada uma**. Menu (☰) → **Contas**.\n\n![Tela Contas vazia](img/27-contas-vazio.png)\n\n**1. Cadastrar a conta.** Toque em **+ Nova conta**, escreva o nome e, se quiser, o **saldo que ela tinha na data de referência** do seu saldo. Esse valor é somado ao saldo total. (Também dá para fazer isso em Cadastros → Contas e instituições financeiras.)\n\n![Cadastro da conta](img/28-conta-cadastro.png)\n\n**2. Dizer de qual conta é cada movimento.** Ao lançar um débito, um crédito ou registrar um pagamento ou recebimento, escolha a **conta** (é opcional). O saldo de cada conta é calculado sozinho a partir disso. O que não tem conta aparece em **Sem conta definida**, e o total geral nunca muda por causa disso.\n\n![Contas com saldos](img/29-contas.png)\n\n**3. Transferir entre contas.** Toque em **Transferir entre contas**:\n\n![Transferir](img/30-transferir.png)\n\n- **Conta de origem** e **conta de destino** (precisam ser diferentes).\n- **Valor** e **data** (não pode ser futura).\n- **Taxa** (opcional), se o banco cobrou alguma.\n\n![Contas depois da transferência](img/31-contas-depois.png)\n\nComo funciona a contabilidade:\n\n- A transferência é só **dinheiro mudando de lugar**. Ela **não é entrada nem saída**: não entra nos extratos, nos dashboards, nos limites nem no comprometimento da renda. O saldo total continua igual.\n- A **taxa**, se houver, é uma **despesa de verdade**: sai da conta de origem, além do valor transferido, e entra em **Tarifas bancárias**.\n- Se o saldo da conta de origem for menor que o valor, o app avisa antes de transferir.\n- **Cancelar** uma transferência desfaz tudo: os saldos voltam ao que eram e a taxa também é cancelada.\n\n**Extrato da conta.** Em **Ver extrato**, cada conta mostra os seus movimentos e as transferências, com o saldo depois de cada um.\n\n![Extrato da conta](img/32-extrato-conta.png)\n\n**Na importação de extrato**, escolha de qual conta é o arquivo. Um movimento como \"PIX enviado para o Inter\" pode ser marcado como **Transferência para outra conta minha**, em vez de despesa. Se você importar também o extrato da outra conta, a mesma transferência não é duplicada.\n\n![Importando uma transferência](img/33-importar-transferencia.png)\n\n## 15. Dívidas e acordos (parcelas com pessoas)\n\nUse quando você **deve** a alguém, ou alguém **vai te pagar**, em parcelas combinadas. Menu → **Dívidas e acordos** → **+ Novo acordo**.\n\n![Novo acordo](img/46-novo-acordo.png)\n\n1. **Qual é o acordo?** **Eu devo (vou pagar)** ou **Vão me pagar (a receber)**.\n2. **Com quem?** O nome da pessoa. Exemplo: `Manoela`.\n3. **Valor total do acordo.** Exemplo: `1.000,00`.\n4. **Como são as parcelas?** Informe o **valor de cada parcela** (`100,00`) ou **em quantas parcelas**. Se o total não dividir certinho, a última parcela leva o que sobra.\n5. **Vencimento da 1ª parcela.** As demais seguem todo mês.\n6. **Forma de pagamento combinada:** Pix, em mãos (dinheiro), Pix ou em mãos, ou a combinar. Serve de lembrete.\n7. **Conta** (opcional) e **observações**.\n\nO app mostra a prévia e, ao criar, gera todas as parcelas: se você deve, viram **débitos** (categoria **Dívidas e acordos**); se vão te pagar, viram **recebíveis previstos** (categoria **Acordos a receber**).\n\n![Acordo com a primeira parcela paga](img/48-acordo-pago.png)\n\n### Acompanhar e pagar\n\nA tela do acordo mostra o **valor do acordo**, **quanto já foi pago (ou recebido)**, **quanto falta**, a barra de quitação, a última parcela e, se houver, o valor atrasado. O botão **Pagar a próxima parcela** (ou **Receber**) abre a baixa: informe a **data real**, o **valor** e a **conta de onde saiu** (sua conta do Pix ou **Espécie**, se foi em mãos). Anote \"Pix\" ou \"em mãos\" na observação e, se quiser, anexe o comprovante.\n\n![Lista de acordos](img/49-acordos.png)\n\n- Cada parcela é um lançamento comum: aparece na lista, no calendário e no fluxo de caixa, e só mexe no saldo realizado quando você registra o pagamento.\n- A tela **Dívidas e acordos** soma tudo o que você deve e tudo o que têm a te pagar, com o valor já vencido.\n- **Cancelar acordo** cancela as parcelas ainda sem pagamento; o que já foi pago ou recebido continua registrado. **Reabrir acordo** desfaz.\n- Para adiar ou mudar o valor de uma parcela, abra-a na lista (**Adiar** ou **Editar**).\n\n## 16. Importar extrato do banco\n\nEm vez de digitar tudo, você pode trazer o extrato do banco. Menu (☰) → **Importar extrato**.\n\n![Importar extrato](img/22-importar-inicio.png)\n\n1. Baixe o extrato no app ou no site do seu banco, em **OFX** (o melhor formato) ou **CSV**.\n2. Toque em **Arquivo do extrato** e escolha o arquivo. Se for **fatura de cartão** cujos valores positivos são compras, marque **Neste arquivo, valores positivos são saídas** antes de escolher o arquivo (dá para marcar depois também).\n\nNada é gravado ainda. O app lê o arquivo e mostra cada movimento para você conferir:\n\n![Conferindo o extrato](img/23-importar-conferir.png)\n\n![Lista de movimentos](img/23b-importar-lista.png)\n\nEscolha, no alto, **de qual conta é o extrato** (opcional, mas necessário para marcar transferências). Cada movimento recebe uma etiqueta e uma sugestão:\n\n| Etiqueta | O que significa | Sugestão |\n|---|---|---|\n| **Parece já lançado** | Existe um débito ou crédito em aberto com o mesmo valor e data próxima | **Dar baixa** nele (registra o pagamento ou recebimento) |\n| **Confira** | Existem lançamentos parecidos, mas não iguais | Você escolhe: dar baixa em um deles ou lançar como novo |\n| **Novo** | Não existe nada parecido | **Lançar como novo, já pago ou recebido**, na categoria sugerida |\n| **Possível duplicata** | Você já registrou um pagamento ou recebimento igual naquele dia | **Ignorar**, para não contar duas vezes |\n| **Já importado** | Esse movimento já veio de uma importação anterior | Nada a fazer |\n| **Data futura** | O app só registra o que já aconteceu | Ignorar |\n\nEm cada movimento você pode trocar o **O que fazer** (dar baixa em um lançamento, lançar como novo ou ignorar) e, nos novos, escolher a **Categoria**. O app aprende: da próxima vez, um movimento parecido já vem com a categoria que você escolheu.\n\nQuando estiver tudo certo, toque em **Importar agora** e confirme.\n\n![Confirmando](img/24-importar-confirmar.png)\n\nDepois de importar:\n\n- As baixas e os novos lançamentos mudam o **saldo realizado**. Os movimentos marcados como \"ignorar\" não são perguntados de novo.\n- Importar o **mesmo arquivo de novo** não duplica nada: o app reconhece os movimentos.\n- Movimentos realizados **anteriores à data de referência do saldo** também contam: o saldo e o calendário passam a começar no dia em que o movimento aconteceu. Se o saldo do app não bater com o do banco no fim, use **Ajustar saldo** (Configurações).\n\n**Dicas:** importe a partir do dia em que você começou a usar o app, e confira sempre a coluna de valores (positivo/negativo) no primeiro arquivo de cada banco.\n\n## 17. Cadastros\n\n![Cadastros](img/16-cadastros.png)\n\nAqui você cria e edita, sem mexer na estrutura do app (e define o **limite mensal** das categorias de débito): **categorias de débito**, **categorias de crédito**, **localizações**, **instituições financeiras** e **cartões**. As categorias padrão do app e qualquer item que já tem lançamentos não podem ser excluídos (para não perder histórico), mas podem ser renomeados.\n\n### Limite de gasto por categoria\n\n![Definindo o limite](img/21-limite-cadastro.png)\n\nEm **Cadastros → Categorias de débito → Editar**, preencha **Limite de gasto mensal (opcional)**. Exemplo: `Despesas pessoais`, limite de `R$ 100,00` (digite `10000`). Deixe em branco para não ter limite.\n\nO app soma as **obrigações do mês** da categoria (pagas e a pagar, sem contar duas vezes compra e fatura) e compara com o limite:\n\n![Limites no dashboard](img/25-limites-dashboard.png)\n\n- **Dentro do limite:** abaixo de 80%.\n- **Atenção:** de 80% até 100%. O app avisa no sino.\n- **Estourou:** acima de 100%. Alerta em vermelho.\n\n![Alerta de limite](img/26-alerta-limite.png)\n\nAs barras ficam no **Dashboard dos débitos** e são clicáveis: ao tocar, você vê os lançamentos daquela categoria no mês.\n\n## 18. Configurações\n\n![Configurações](img/17-config.png)\n\n- **Nome** exibido no app.\n- **Saldo inicial** e **Ajustar saldo:** se o saldo do banco for diferente do saldo do app, informe o valor real. O app cria um lançamento \"Ajuste de saldo\" com histórico, sem apagar nada.\n- **Alertas e análise de renda:** quantos dias antes do vencimento o app avisa, qual a renda base padrão e as faixas do comprometimento (débitos próximos, vencidos, recebimentos do dia e não confirmados, parcelas futuras, comprometimento excessivo e saldo projetado negativo).\n- **Senha do aparelho:** opcional. Protege o acesso ao app e bloqueia sozinho depois de 1, 5, 15 ou 30 minutos fora da tela (você escolhe). Ela não criptografa os dados guardados no aparelho. **Sem a senha não há como abrir os dados**, então guarde um backup.\n- **Backup:** **Exportar** baixa um arquivo `.json` com tudo. **Importar** restaura. O arquivo traz a versão do esquema e um campo de origem externa em cada lançamento, preparado para conversar no futuro com outros apps Fênix (Precificação Pro, Recibo Pro e Gestor de Contratos).\n- **Apagar tudo:** exige digitar **APAGAR** para liberar o botão.\n\n## 19. Ocultar valores\n\n![Valores ocultos](img/18-ocultos.png)\n\nToque no **olho** no topo: todos os valores em reais viram `•••••`, inclusive saldos e barras. Datas e descrições continuam visíveis. A escolha fica valendo enquanto você navega, até tocar de novo.\n\n## 20. Sobre, Changelog e Manual\n\n![Sobre](img/19-sobre.png)\n\nEm **Sobre** ficam a versão do app e do Livro das Regras, onde os dados ficam guardados, os links dos **Termos de Uso** e da **Política de Privacidade**, o **Changelog** e este **Manual** (para ler e baixar em `.md` ou `.pdf`).\n\n## 21. Conta, login e onde ficam seus dados\n\nNa **v1.7** o app passou a usar o **Fênix Core** (o núcleo comum dos apps Fênix). Isso traz **login** e a opção de **guardar os dados na nuvem**, para usar o mesmo Fluxo de Caixa em mais de um aparelho. Você escolhe:\n\n- **Continuar sem conta (só neste aparelho)** — o jeito de antes: nada sai do aparelho e o app funciona sem internet. Faça **backup** com frequência (Configurações → Backup → Exportar). Limpar os dados do navegador apaga tudo.\n- **Entrar ou criar conta + guardar na nuvem** — seus dados ficam ligados à sua conta e **sincronizam entre aparelhos**, em tempo real. Sem internet, o app continua funcionando e envia o que mudou quando a conexão volta.\n\n![Tela de login](img/50-login.png)\n\n**Como entrar.** Na primeira abertura aparece a tela de login: informe e-mail e senha e toque em **Entrar**, ou em **Criar conta** (mínimo de 6 caracteres). **Esqueci a senha** envia um e-mail de redefinição. O botão **Entrar com Google** só aparece para quem tem a **licença definitiva** (regra da Fênix).\n\n![Onde guardar](img/51-onde-guardar.png)\n\n**Onde guardar.** Depois do login o app pergunta: **na nuvem** (recomendado) ou **só neste aparelho**. Dá para mudar depois em **Configurações → Conta e armazenamento**. Ao passar para a nuvem, os dados do aparelho são enviados; ao voltar para o aparelho, a sincronia é desligada e o que você registrar daí em diante fica só aqui.\n\n![Conta e armazenamento](img/52-conta.png)\n\n**O indicador no topo** mostra *Online · sincronizado*, *sincronizando…*, *offline* ou *erro ao sincronizar*. Em **Sobre** aparece o selo de versões (ex.: `v1.7 | c 6.8`: versão do app e versão do Core) e o botão **Compartilhar**.\n\n**O que sincroniza.** Lançamentos, recorrências, contas, cartões, transferências, acordos, ajustes, histórico, itens importados do extrato e suas configurações. A **senha de bloqueio do app** é só deste aparelho e **não** vai para a nuvem.\n\n**Dois aparelhos ao mesmo tempo.** Se o mesmo registro for alterado nos dois, vale a alteração mais recente (por registro). Mantenha a hora do aparelho certa.\n\n**Licença.** Se a licença da sua conta estiver vencida, o app entra em **somente leitura**: você consulta tudo e exporta backup, mas não cria, edita nem apaga até regularizar. Nada é apagado por isso.\n\n**Backup.** O app lembra de fazer backup quando passam mais de 7 dias sem cópia, mesmo usando a nuvem.\n\n**Sair da conta** e **Excluir minha conta** ficam em Configurações → Conta e armazenamento. Para excluir é preciso digitar **APAGAR** e a senha. Os dados deste aparelho continuam nele.\n\nSe o Fênix Core não puder ser carregado (sem internet e sem cópia guardada), o app abre normalmente em modo **só neste aparelho**.\n\n## 22. Dúvidas comuns\n\n- **O saldo realizado não bate com o banco.** Use **Ajustar saldo**. O app registra o ajuste.\n- **Lancei a fatura e a compra e o total não dobrou.** Correto: compra do mesmo cartão e mês de uma fatura lançada não é somada duas vezes.\n- **Mudei de celular, como levo meus dados?** Entre com a mesma conta e escolha a nuvem: tudo chega sozinho. Sem conta, exporte o backup no antigo e importe no novo.\n- **Esqueci a senha do aparelho.** Só é possível apagar tudo e restaurar um backup.\n- **O valor que recebo muda a cada vez.** Lance como **Variável (estimado)**; na hora de receber, informe o valor real.\n- **Um recebimento não veio.** Abra o lançamento e toque em **Não recebido** ou **Nova previsão do saldo**.\n\n---\n\n**Fênix Soluções Tecnológicas**\n";
var MANUAL_HTML = "<h1>Manual do usuário — Fênix | Fluxo de Caixa v{{VERSAO}}<\/h1>\n<p>Este manual mostra, passo a passo, como usar cada tela. Os exemplos usam a data de hoje como <strong>02/11/2026<\/strong> (e <strong>06/11/2026<\/strong> na parte de importação de extrato).<\/p>\n<h2>1. A ideia do aplicativo<\/h2>\n<p>O app mostra <strong>quanto você tem, quanto deve, quanto vai receber e quando<\/strong>. A regra principal é separar três coisas:<\/p>\n<ul>\n<li><strong>Realizado:<\/strong> dinheiro que de fato entrou ou saiu.<\/li>\n<li><strong>Pendente:<\/strong> conta ou recebimento que já deveria ter acontecido e ainda não foi confirmado.<\/li>\n<li><strong>Projetado:<\/strong> movimento futuro esperado (só estimativa).<\/li>\n<\/ul>\n<p>Por isso existem <strong>dois saldos<\/strong>, sempre no topo da tela:<\/p>\n<table>\n<thead>\n<tr>\n<th>Saldo<\/th>\n<th>O que é<\/th>\n<\/tr>\n<\/thead>\n<tbody>\n<tr>\n<td><strong>Saldo realizado<\/strong><\/td>\n<td>Seu saldo inicial + o que você já recebeu − o que você já pagou. É o único que vale como \"dinheiro disponível\".<\/td>\n<\/tr>\n<tr>\n<td><strong>Saldo projetado<\/strong><\/td>\n<td>O saldo realizado + recebíveis previstos − débitos futuros e pendentes. É <strong>estimativa<\/strong>, nunca saldo do banco.<\/td>\n<\/tr>\n<\/tbody>\n<\/table>\n<p>O app <strong>nunca marca nada como pago ou recebido sozinho<\/strong>. Você sempre confirma.<\/p>\n<h2>2. Primeiro acesso<\/h2>\n<p>Na primeira vez o app pergunta:<\/p>\n<ol>\n<li><strong>Como podemos te chamar?<\/strong> Digite só o primeiro nome. Exemplo: <code>Cristiano<\/code>.<\/li>\n<li><strong>Quanto você tem em conta hoje?<\/strong> É o saldo inicial. Digite apenas os números: <code>800000<\/code> vira <code>R$ 8.000,00<\/code> (a máscara coloca vírgula e ponto sozinha). Exemplo: <code>80000<\/code> vira <code>R$ 800,00<\/code>.<\/li>\n<li><strong>O saldo está negativo:<\/strong> marque se você começa devendo ao banco.<\/li>\n<li><strong>Data de referência do saldo:<\/strong> o dia a que esse saldo se refere. Movimentos a partir dessa data entram na conta.<\/li>\n<li>Toque em <strong>Começar<\/strong>.<\/li>\n<\/ol>\n<p>Se você já tem um backup, toque em <strong>Já tenho um backup — restaurar<\/strong> e escolha o arquivo <code>.json<\/code>.<\/p>\n<h2>3. Conhecendo a tela<\/h2>\n<ul>\n<li><strong>Topo:<\/strong> menu (☰), alertas (sino), ocultar valores (olho) e seu avatar. O ponto verde mostra que o aparelho está online; amarelo significa offline (o app continua funcionando).<\/li>\n<li><strong>Barra de baixo:<\/strong> Resumo, Débitos, o botão <strong>+<\/strong> no centro (novo lançamento), Fluxo e Mais.<\/li>\n<li><strong>Menu (☰):<\/strong> todas as telas: Resumo, Dashboard dos Débitos, Dashboard dos Créditos, Fluxo de Caixa, <strong>Contas<\/strong>, <strong>Faturas do cartão<\/strong>, Lançar Débito, Lançar Crédito, Lançamentos, Extratos, <strong>Importar extrato<\/strong>, Comprometimento, Cadastros, Configurações e Sobre.<\/li>\n<\/ul>\n<p>Todos os cartões e números do app são <strong>clicáveis<\/strong>: ao tocar, você abre a lista dos lançamentos que formam aquele valor.<\/p>\n<h2>4. Lançar um débito<\/h2>\n<p>Toque em <strong>+<\/strong> e depois em <strong>Lançar débito<\/strong> (ou use o menu).<\/p>\n<p><strong>Campos comuns a todos os débitos<\/strong><\/p>\n<ul>\n<li><strong>Categoria:<\/strong> Cartão de crédito, Aluguel, Energia elétrica, Água, Internet, Condomínio, Financiamento, Empréstimo, Seguro, Telefonia, Assinaturas, Mensalidades, Impostos, Despesas pessoais ou Outras despesas. Você cria outras em <strong>Cadastros<\/strong>.<\/li>\n<li><strong>Descrição:<\/strong> o nome que vai aparecer nas listas. Exemplo: <code>Notebook<\/code>.<\/li>\n<li><strong>Localização:<\/strong> a qual imóvel ou estabelecimento a conta pertence (Residência, Escritório, Sítio…). Pode ficar em branco.<\/li>\n<li><strong>Como é esse débito?<\/strong> <strong>Único<\/strong> (uma vez só), <strong>Parcelado<\/strong> ou <strong>Recorrente<\/strong> (repete todo período).<\/li>\n<li><strong>Valor<\/strong> e <strong>Vencimento:<\/strong> digite o valor só com números e a data como <code>12112026<\/code> (vira 12/11/2026). O ícone de calendário ao lado abre um seletor.<\/li>\n<li><strong>Tipo de obrigação:<\/strong> Despesa fixa, Parcela ou Outra obrigação. O app sugere sozinho (recorrente de valor fixo = fixa; parcelado = parcela) e você pode trocar. Esse tipo alimenta a análise de comprometimento da renda.<\/li>\n<li><strong>Observações:<\/strong> texto livre.<\/li>\n<\/ul>\n<p><strong>Cartão de crédito<\/strong><\/p>\n<ol>\n<li>Se ainda não tem cartão, abra <strong>+ Cadastrar novo cartão<\/strong>, digite o nome (<code>Nubank<\/code>) e a instituição, e toque em <strong>Cadastrar cartão<\/strong>.<\/li>\n<li>Em <strong>O que você está lançando?<\/strong> escolha <strong>Compra individual<\/strong> ou <strong>Fatura do cartão<\/strong>. Se você lançar a fatura de um mês, as compras do mesmo cartão que vencem nesse mês deixam de ser somadas, para o mesmo gasto não contar duas vezes. Depois de salvar a fatura, o app abre a tela dela para você detalhar as compras (veja a próxima seção).<\/li>\n<li>Em compra, informe a <strong>Data da compra<\/strong>.<\/li>\n<\/ol>\n<p><strong>Compra parcelada<\/strong> (exemplo: notebook em 10x de R$ 200,00, você está na parcela 5)<\/p>\n<ol>\n<li>Marque <strong>Parcelado<\/strong>.<\/li>\n<li>Escolha <strong>Informar por: Valor da parcela<\/strong> (ou <strong>Valor total<\/strong>; nesse caso o app divide e ajusta os centavos na última parcela).<\/li>\n<li><strong>Valor da parcela:<\/strong> <code>20000<\/code> (R$ 200,00).<\/li>\n<li><strong>Quantas parcelas foram contratadas?<\/strong> <code>10<\/code>.<\/li>\n<li><strong>Qual parcela está sendo registrada?<\/strong> <code>5<\/code>.<\/li>\n<li><strong>Qual a data de vencimento da parcela registrada?<\/strong> <code>12/11/2026<\/code>.<\/li>\n<\/ol>\n<p>O app mostra a prévia: <strong>6 parcelas<\/strong> (5/10 até 10/10), cada uma no mesmo dia dos meses seguintes. As parcelas anteriores (1 a 4) <strong>não<\/strong> são lançadas. Toque em <strong>Salvar débito<\/strong>.<\/p>\n<p><strong>Recorrente<\/strong> (exemplo: aluguel de R$ 1.600,00 todo dia 12)<\/p>\n<ol>\n<li>Marque <strong>Recorrente<\/strong>.<\/li>\n<li><strong>Periodicidade:<\/strong> diária, semanal, quinzenal, mensal, bimestral, trimestral, semestral ou anual.<\/li>\n<li><strong>Primeiro vencimento:<\/strong> define o dia de vencimento (<code>12/11/2026<\/code>). Em meses curtos o app usa o último dia do mês.<\/li>\n<li><strong>Data de encerramento:<\/strong> opcional. Em branco, o app mantém gerando os próximos lançamentos.<\/li>\n<li><strong>Valor:<\/strong> <strong>Fixo<\/strong> ou <strong>Variável (estimado)<\/strong>, como a conta de luz. No variável, o valor digitado é a estimativa e você corrige quando a conta chegar.<\/li>\n<\/ol>\n<p>Os lançamentos futuros entram como <strong>previstos<\/strong>. Se você tentar lançar um débito idêntico a outro (mesma descrição, valor e vencimento), o app avisa sobre a possível duplicidade.<\/p>\n<h2>5. Fatura do cartão: abrir e detalhar as compras<\/h2>\n<p>Para ter <strong>controle imediato<\/strong>, lance a fatura pelo <strong>valor bruto<\/strong> e vá detalhando as compras quando puder. O valor bruto é o que conta no saldo, no comprometimento e nos extratos; as compras só mostram <strong>de onde veio<\/strong> cada gasto, sem somar de novo.<\/p>\n<p><strong>1. Lançar a fatura.<\/strong> Menu → <strong>Lançar Débito<\/strong> → categoria <strong>Cartão de crédito<\/strong> → escolha o cartão → <strong>O que você está lançando? Fatura do cartão<\/strong> → valor e vencimento.<\/p>\n<p>Ao salvar, o app abre a <strong>tela da fatura<\/strong>. Ela também fica em <strong>Menu → Faturas do cartão<\/strong> e, em <strong>Lançamentos<\/strong>, o botão <strong>Abrir fatura (compras)<\/strong> no detalhe de qualquer fatura.<\/p>\n<p><strong>2. Adicionar compras.<\/strong> Toque em <strong>+ Adicionar compra<\/strong> e preencha:<\/p>\n<ul>\n<li><strong>Data da compra<\/strong>.<\/li>\n<li><strong>De onde veio (estabelecimento)<\/strong>: o app sugere os que você já usou e já escolhe a categoria que você usou da última vez.<\/li>\n<li><strong>Por que veio (categoria)<\/strong>: alimenta o limite de gasto.<\/li>\n<li><strong>Valor<\/strong>.<\/li>\n<li><strong>Compra parcelada<\/strong> (opcional): total de parcelas e a parcela desta fatura. Aqui o formato é <strong>total/atual<\/strong>: <strong>10/03<\/strong> é a 3ª de 10 parcelas, e o valor é o da parcela cobrada nesta fatura.<\/li>\n<li><strong>Observação<\/strong> (opcional).<\/li>\n<\/ul>\n<p>Use <strong>Salvar e outra<\/strong> para lançar várias compras seguidas: o formulário continua aberto e mantém a data da última.<\/p>\n<p><strong>3. Acompanhar.<\/strong> A barra mostra quanto da fatura já foi detalhado e quanto <strong>falta detalhar<\/strong>. Abaixo, o resumo <strong>por categoria<\/strong> (com o que ainda está como \"Não detalhado\") e a lista de compras, que você pode <strong>editar<\/strong> ou <strong>remover<\/strong> (o histórico é mantido). Compras que você lançou à parte nesse mesmo cartão e mês também contam como detalhadas.<\/p>\n<p>Se os itens somarem <strong>mais<\/strong> que a fatura, o app avisa para você conferir o valor da fatura ou os itens.<\/p>\n<p><strong>Limites por categoria.<\/strong> As compras da fatura entram no limite do <strong>mês da compra<\/strong> (uma compra de 20/11 conta em novembro, mesmo que a fatura venza em dezembro). As parcelas <strong>a partir da 2ª<\/strong> contam no mês em que são cobradas. A parte ainda não detalhada fica na categoria da própria fatura, no mês do vencimento, então nada some nem conta duas vezes.<\/p>\n<p><strong>4. Pagar a fatura.<\/strong> Toque em <strong>Pagar fatura<\/strong>: é uma baixa só, como em qualquer débito. A saída de dinheiro é o pagamento da fatura; as compras não geram saída.<\/p>\n<p><strong>E se pagar só uma parte?<\/strong> Escolha <strong>Foi parcial (o restante continua pendente)<\/strong>. A fatura passa a mostrar quanto já foi pago e quanto falta.<\/p>\n<p>Para levar o que sobrou para a próxima fatura, toque em <strong>Rolar saldo para a próxima<\/strong>:<\/p>\n<ul>\n<li>A fatura atual é encerrada no valor que você pagou.<\/li>\n<li>O saldo (mais os <strong>juros e encargos<\/strong> do rotativo, se você informar) vai para a fatura do novo vencimento: se ela já existir, é somada a ela; se não, é criada.<\/li>\n<li>Na nova fatura aparecem os itens <strong>Saldo da fatura de…<\/strong> e <strong>Juros e encargos<\/strong>. O saldo rolado não conta de novo nos limites; os juros contam em \"Juros e encargos\".<\/li>\n<\/ul>\n<p>A lista <strong>Faturas do cartão<\/strong> mostra todas, com vencimento, situação e o quanto cada uma já foi detalhada.<\/p>\n<h2>6. Lançar um crédito (entrada de dinheiro)<\/h2>\n<ol>\n<li><strong>Esse dinheiro…:<\/strong> <strong>Já entrou (recebido)<\/strong> ou <strong>Ainda vai entrar (recebível previsto)<\/strong>. Um recebível previsto <strong>não<\/strong> soma no saldo realizado.<\/li>\n<li><strong>Valor<\/strong> e <strong>Data do recebimento<\/strong> (ou data prevista).<\/li>\n<li><strong>Origem do recurso:<\/strong> de onde veio. Exemplos: <code>Salário<\/code>, <code>Cliente João<\/code>, <code>Venda balcão<\/code>. O app lembra as origens já usadas.<\/li>\n<li><strong>Categoria do crédito<\/strong> e <strong>Descrição complementar<\/strong> (opcional).<\/li>\n<li><strong>Como esse recebimento acontece?<\/strong> <strong>Uma vez só<\/strong>, <strong>Parcelado<\/strong> (várias parcelas a receber) ou <strong>Recorrente<\/strong> (diário, semanal, quinzenal, mensal…).<\/li>\n<li><strong>O valor a receber é fixo ou variável?<\/strong> Quando o dinheiro ainda vai entrar (ou é parcelado/recorrente), o app pergunta:<\/li>\n<li><strong>Fixo (combinado):<\/strong> o valor lançado é o que você espera receber.<\/li>\n<li><strong>Variável (estimado):<\/strong> o valor lançado é só uma estimativa. Nas listas aparece <strong>valor estimado<\/strong> e, na hora de receber, o app pede o <strong>valor real<\/strong>. A diferença para a estimativa fica registrada no histórico.<\/li>\n<\/ol>\n<h3>Recebível parcelado<\/h3>\n<p>Marque <strong>Parcelado<\/strong>, informe em <strong>quantas parcelas<\/strong>, se o valor digitado é <strong>da parcela<\/strong> ou <strong>o total<\/strong> e <strong>qual parcela<\/strong> está lançando. O app mostra a prévia e cria todas as parcelas como <strong>recebíveis previstos<\/strong>, uma por vencimento. As parcelas aparecem no formato <strong>total/atual<\/strong> (<code>06/01<\/code> = 1ª de 6).<\/p>\n<p>Exemplo: serviço de manutenção em 6 vezes de <code>500,00<\/code>, a partir de <code>15/12/2026<\/code>, valor <strong>variável<\/strong>. Entram 6 recebíveis previstos (dezembro a maio).<\/p>\n<h3>Recebível recorrente (diário, semanal, mensal…)<\/h3>\n<p>Marque <strong>Recorrente<\/strong>, escolha a <strong>periodicidade<\/strong> e, se quiser, a data final. Cada ocorrência entra como recebível previsto no fluxo de caixa. Exemplo de salário: <strong>Ainda vai entrar<\/strong>, valor <code>300000<\/code>, data <code>05/12/2026<\/code>, origem <code>Salário<\/code>, <strong>Recorrente<\/strong>, <strong>Mensal<\/strong>.<\/p>\n<h3>Receber um valor variável<\/h3>\n<p>Em <strong>Receber<\/strong>, o app avisa que o valor é variável e, quando já existem recebimentos anteriores do mesmo parcelamento ou da mesma recorrência, mostra a <strong>média dos últimos recebimentos<\/strong> para ajudar a estimar os próximos. Informe o valor real; o saldo realizado só muda nesse momento.<\/p>\n<blockquote>\n<p><strong>Previsão de caixa.<\/strong> Os recebíveis previstos entram no <strong>saldo projetado<\/strong> e no <strong>fluxo de caixa<\/strong>, mas nunca no saldo realizado.<\/p>\n<\/blockquote>\n<p>Você pode lançar <strong>quantas entradas quiser no mesmo dia<\/strong>. Use <strong>Salvar e lançar outro<\/strong> para repetir mais rápido.<\/p>\n<p>No <strong>Resumo<\/strong>, o app pergunta todo dia: <strong>\"Houve alguma entrada de capital hoje?\"<\/strong> Toque em <strong>Sim, lançar entrada<\/strong> ou <strong>Não houve<\/strong>.<\/p>\n<h2>7. Resumo do dia<\/h2>\n<p>Mostra o que <strong>vence hoje<\/strong>, o que <strong>precisa ser pago<\/strong> (vencidos e de hoje), o que está <strong>previsto para receber hoje<\/strong>, o que <strong>entrou hoje<\/strong> e o que <strong>saiu hoje<\/strong>.<\/p>\n<h3>Barras de evolução<\/h3>\n<ul>\n<li><strong>Quitação do mês:<\/strong> quanto do total de débitos do mês já foi pago. Pagamento parcial conta só o valor pago. Abaixo da barra aparece o <strong>próximo vencimento<\/strong> (descrição, valor, data e \"faltam X dias\"). A cor avisa: verde longe, amarelo perto (conforme a antecedência dos alertas) e vermelho vencido.<\/li>\n<li><strong>Recebíveis previstos do mês:<\/strong> quanto do que estava previsto para receber no mês já foi <strong>realmente recebido<\/strong>. O previsto nunca preenche a barra até você confirmar. Abaixo, o <strong>próximo recebimento previsto<\/strong>.<\/li>\n<\/ul>\n<p>Toque em qualquer barra para ver a lista detalhada.<\/p>\n<h2>8. Dashboard dos débitos<\/h2>\n<ul>\n<li><strong>Débitos por período:<\/strong> hoje, semana, mês e ano.<\/li>\n<li>\n<p><strong>Filtros:<\/strong> categoria, localização, cartão ou instituição, situação e período.<\/p>\n<\/li>\n<li>\n<p><strong>Situação financeira do mês:<\/strong> total de débitos, quitados, pendentes, vencidos, percentual de quitação e <strong>o que falta quitar<\/strong>. Use as setas para trocar de mês.<\/p>\n<\/li>\n<li><strong>Limites de gasto do mês:<\/strong> para cada categoria que tem limite, uma barra mostra quanto do limite as obrigações do mês já ocupam, quanto ainda cabe e quanto já foi pago (veja a seção \"Limite de gasto por categoria\").<\/li>\n<li>Há um atalho para a análise de comprometimento da renda.<\/li>\n<\/ul>\n<h2>9. Dashboard dos créditos<\/h2>\n<p>Mostra <strong>separadamente<\/strong> o que foi recebido e o que é previsto (hoje, semana, mês e ano), além de total pendente de recebimento, recebido parcialmente e inadimplido. Esses dois grupos nunca se misturam.<\/p>\n<h2>10. Fluxo de caixa<\/h2>\n<p>O Fluxo tem três visões, nas abas <strong>Calendário<\/strong>, <strong>Linha do tempo<\/strong> e <strong>Lista<\/strong>.<\/p>\n<p>Na parte de cima ficam os cartões: <strong>Disponível agora (realizado)<\/strong>, <strong>Comprometido no mês<\/strong>, <strong>Previsto a receber no mês<\/strong> e <strong>Poderá sobrar no fim do mês<\/strong> (estimativa). Um aviso mostra se algum dia do mês fica com saldo projetado negativo.<\/p>\n<h3>Calendário<\/h3>\n<p>Cada dia mostra as <strong>entradas<\/strong> (verde), as <strong>saídas<\/strong> (vermelho) e, embaixo, o <strong>saldo projetado<\/strong> ao fim do dia. Valores <strong>previstos<\/strong> aparecem em itálico com traço; os realizados, em negrito. Dias com saldo projetado <strong>negativo<\/strong> ficam em vermelho, e o dia de hoje fica marcado. Use as setas para mudar de mês.<\/p>\n<p>No exemplo, o dia 10 tem dinheiro entrando, mas no dia 12 vencem várias contas e o saldo projetado fica negativo.<\/p>\n<h3>Detalhe do dia<\/h3>\n<p>Toque em um dia para ver entradas, saídas, saldos e todos os lançamentos dele. Em cada um, o botão <strong>Pagar<\/strong> (ou <strong>Receber<\/strong>) confirma na hora. Embaixo, <strong>+ Débito<\/strong> e <strong>+ Crédito<\/strong> já abrem o lançamento com aquela data.<\/p>\n<h3>Linha do tempo<\/h3>\n<p>Mostra o saldo projetado por <strong>dia, semana, mês ou ano<\/strong>. Deslize para ver meses anteriores e futuros.<\/p>\n<h2>11. Comprometimento da renda<\/h2>\n<p>Responde: <strong>quanto da minha renda do mês já está comprometido?<\/strong><\/p>\n<ul>\n<li>Escolha a <strong>base da renda<\/strong>: <strong>Recebida<\/strong>, <strong>Prevista<\/strong> ou <strong>Total (recebida + prevista)<\/strong>. O app diz qual está usando.<\/li>\n<li>O <strong>percentual<\/strong> aparece com a faixa: <strong>Saudável<\/strong> (até 50%), <strong>Atenção<\/strong> (até 70%) ou <strong>Crítico<\/strong> (acima). Toque em <strong>Mudar faixas<\/strong> para ajustar.<\/li>\n<li>Mais abaixo: a divisão por tipo (<strong>despesas fixas, parcelas, outras obrigações<\/strong>), o <strong>comparativo com os meses anteriores<\/strong> e a <strong>evolução das despesas<\/strong>.<\/li>\n<li>Parcelas e faturas contam uma única vez. Sem renda no mês, o app avisa em vez de mostrar um percentual enganoso.<\/li>\n<\/ul>\n<h2>12. Lista de lançamentos, detalhe e baixas<\/h2>\n<p>A lista tem as abas <strong>Todos / Débitos / Créditos<\/strong>, <strong>Mais filtros<\/strong> (situação, categoria, período, \"somente em aberto\" e busca por texto) e o botão <strong>Pagar/Receber<\/strong> em cada linha. As situações são:<\/p>\n<ul>\n<li><strong>Débitos:<\/strong> Previsto, Pendente, Pago parcialmente, Quitado, Vencido, Cancelado.<\/li>\n<li><strong>Créditos:<\/strong> Previsto, Recebido parcialmente, Recebido, Pendente, Inadimplido, Cancelado.<\/li>\n<\/ul>\n<p>Toque em uma linha para abrir o detalhe.<\/p>\n<p>No detalhe você vê todos os dados, os pagamentos já feitos e o <strong>Histórico de alterações<\/strong>. Os botões:<\/p>\n<ul>\n<li><strong>Registrar pagamento / recebimento<\/strong><\/li>\n<li><strong>Adiar:<\/strong> muda a data.<\/li>\n<li><strong>Não recebido<\/strong> (créditos): o valor deixa de entrar na projeção e, passada a data, fica como inadimplido.<\/li>\n<li><strong>Nova previsão do saldo<\/strong> (créditos): o que faltou receber vira um novo recebível previsto.<\/li>\n<li><strong>Editar:<\/strong> descrição, valor, data, categoria, localização e observações.<\/li>\n<li><strong>Mudar valor daqui pra frente<\/strong> e <strong>Encerrar recorrência<\/strong> (lançamentos recorrentes). Só mexem no que ainda está em aberto.<\/li>\n<li><strong>Cancelar lançamento:<\/strong> o lançamento sai dos saldos, mas o histórico fica guardado e você pode <strong>Reabrir<\/strong>.<\/li>\n<\/ul>\n<h3>Registrar um pagamento<\/h3>\n<ol>\n<li><strong>Data real do pagamento:<\/strong> não pode ser futura.<\/li>\n<li><strong>Valor efetivamente pago:<\/strong> já vem com o que falta; altere se pagou outro valor.<\/li>\n<li><strong>O que aconteceu?<\/strong> <strong>Quitei<\/strong> (este é o valor final) ou <strong>Foi parcial<\/strong> (o restante continua pendente).<\/li>\n<li><strong>Comprovante:<\/strong> foto ou print, opcional.<\/li>\n<li><strong>Observação:<\/strong> opcional. Toque em <strong>Confirmar<\/strong>.<\/li>\n<\/ol>\n<p>Ao confirmar, o <strong>saldo realizado<\/strong> diminui (no pagamento) ou aumenta (no recebimento). O projetado só se ajusta pela diferença.<\/p>\n<h2>13. Extratos<\/h2>\n<p>Escolha o período (<strong>dia, semana, mês, ano ou intervalo personalizado<\/strong>) e abra <strong>Mais filtros<\/strong> para filtrar por categoria, localização, instituição, origem do crédito, tipo de despesa e situação. O extrato traz data, descrição, categoria, origem ou destino, valor, tipo, situação e vencimento ou recebimento, com os <strong>totais de entradas, saídas e o resultado<\/strong>.<\/p>\n<p>Botões: <strong>CSV<\/strong> (para planilha), <strong>PDF<\/strong> e <strong>Imprimir<\/strong>.<\/p>\n<h2>14. Contas e transferências entre contas<\/h2>\n<p>Cadastre as suas contas (Nubank, Mercado Pago, Bradesco, Itaú, Uber Conta, Inter, BV, dinheiro em espécie…) e o app passa a mostrar <strong>quanto há em cada uma<\/strong>. Menu (☰) → <strong>Contas<\/strong>.<\/p>\n<p><strong>1. Cadastrar a conta.<\/strong> Toque em <strong>+ Nova conta<\/strong>, escreva o nome e, se quiser, o <strong>saldo que ela tinha na data de referência<\/strong> do seu saldo. Esse valor é somado ao saldo total. (Também dá para fazer isso em Cadastros → Contas e instituições financeiras.)<\/p>\n<p><strong>2. Dizer de qual conta é cada movimento.<\/strong> Ao lançar um débito, um crédito ou registrar um pagamento ou recebimento, escolha a <strong>conta<\/strong> (é opcional). O saldo de cada conta é calculado sozinho a partir disso. O que não tem conta aparece em <strong>Sem conta definida<\/strong>, e o total geral nunca muda por causa disso.<\/p>\n<p><strong>3. Transferir entre contas.<\/strong> Toque em <strong>Transferir entre contas<\/strong>:<\/p>\n<ul>\n<li><strong>Conta de origem<\/strong> e <strong>conta de destino<\/strong> (precisam ser diferentes).<\/li>\n<li><strong>Valor<\/strong> e <strong>data<\/strong> (não pode ser futura).<\/li>\n<li><strong>Taxa<\/strong> (opcional), se o banco cobrou alguma.<\/li>\n<\/ul>\n<p>Como funciona a contabilidade:<\/p>\n<ul>\n<li>A transferência é só <strong>dinheiro mudando de lugar<\/strong>. Ela <strong>não é entrada nem saída<\/strong>: não entra nos extratos, nos dashboards, nos limites nem no comprometimento da renda. O saldo total continua igual.<\/li>\n<li>A <strong>taxa<\/strong>, se houver, é uma <strong>despesa de verdade<\/strong>: sai da conta de origem, além do valor transferido, e entra em <strong>Tarifas bancárias<\/strong>.<\/li>\n<li>Se o saldo da conta de origem for menor que o valor, o app avisa antes de transferir.<\/li>\n<li><strong>Cancelar<\/strong> uma transferência desfaz tudo: os saldos voltam ao que eram e a taxa também é cancelada.<\/li>\n<\/ul>\n<p><strong>Extrato da conta.<\/strong> Em <strong>Ver extrato<\/strong>, cada conta mostra os seus movimentos e as transferências, com o saldo depois de cada um.<\/p>\n<p><strong>Na importação de extrato<\/strong>, escolha de qual conta é o arquivo. Um movimento como \"PIX enviado para o Inter\" pode ser marcado como <strong>Transferência para outra conta minha<\/strong>, em vez de despesa. Se você importar também o extrato da outra conta, a mesma transferência não é duplicada.<\/p>\n<h2>15. Dívidas e acordos (parcelas com pessoas)<\/h2>\n<p>Use quando você <strong>deve<\/strong> a alguém, ou alguém <strong>vai te pagar<\/strong>, em parcelas combinadas. Menu → <strong>Dívidas e acordos<\/strong> → <strong>+ Novo acordo<\/strong>.<\/p>\n<ol>\n<li><strong>Qual é o acordo?<\/strong> <strong>Eu devo (vou pagar)<\/strong> ou <strong>Vão me pagar (a receber)<\/strong>.<\/li>\n<li><strong>Com quem?<\/strong> O nome da pessoa. Exemplo: <code>Manoela<\/code>.<\/li>\n<li><strong>Valor total do acordo.<\/strong> Exemplo: <code>1.000,00<\/code>.<\/li>\n<li><strong>Como são as parcelas?<\/strong> Informe o <strong>valor de cada parcela<\/strong> (<code>100,00<\/code>) ou <strong>em quantas parcelas<\/strong>. Se o total não dividir certinho, a última parcela leva o que sobra.<\/li>\n<li><strong>Vencimento da 1ª parcela.<\/strong> As demais seguem todo mês.<\/li>\n<li><strong>Forma de pagamento combinada:<\/strong> Pix, em mãos (dinheiro), Pix ou em mãos, ou a combinar. Serve de lembrete.<\/li>\n<li><strong>Conta<\/strong> (opcional) e <strong>observações<\/strong>.<\/li>\n<\/ol>\n<p>O app mostra a prévia e, ao criar, gera todas as parcelas: se você deve, viram <strong>débitos<\/strong> (categoria <strong>Dívidas e acordos<\/strong>); se vão te pagar, viram <strong>recebíveis previstos<\/strong> (categoria <strong>Acordos a receber<\/strong>).<\/p>\n<h3>Acompanhar e pagar<\/h3>\n<p>A tela do acordo mostra o <strong>valor do acordo<\/strong>, <strong>quanto já foi pago (ou recebido)<\/strong>, <strong>quanto falta<\/strong>, a barra de quitação, a última parcela e, se houver, o valor atrasado. O botão <strong>Pagar a próxima parcela<\/strong> (ou <strong>Receber<\/strong>) abre a baixa: informe a <strong>data real<\/strong>, o <strong>valor<\/strong> e a <strong>conta de onde saiu<\/strong> (sua conta do Pix ou <strong>Espécie<\/strong>, se foi em mãos). Anote \"Pix\" ou \"em mãos\" na observação e, se quiser, anexe o comprovante.<\/p>\n<ul>\n<li>Cada parcela é um lançamento comum: aparece na lista, no calendário e no fluxo de caixa, e só mexe no saldo realizado quando você registra o pagamento.<\/li>\n<li>A tela <strong>Dívidas e acordos<\/strong> soma tudo o que você deve e tudo o que têm a te pagar, com o valor já vencido.<\/li>\n<li><strong>Cancelar acordo<\/strong> cancela as parcelas ainda sem pagamento; o que já foi pago ou recebido continua registrado. <strong>Reabrir acordo<\/strong> desfaz.<\/li>\n<li>Para adiar ou mudar o valor de uma parcela, abra-a na lista (<strong>Adiar<\/strong> ou <strong>Editar<\/strong>).<\/li>\n<\/ul>\n<h2>16. Importar extrato do banco<\/h2>\n<p>Em vez de digitar tudo, você pode trazer o extrato do banco. Menu (☰) → <strong>Importar extrato<\/strong>.<\/p>\n<ol>\n<li>Baixe o extrato no app ou no site do seu banco, em <strong>OFX<\/strong> (o melhor formato) ou <strong>CSV<\/strong>.<\/li>\n<li>Toque em <strong>Arquivo do extrato<\/strong> e escolha o arquivo. Se for <strong>fatura de cartão<\/strong> cujos valores positivos são compras, marque <strong>Neste arquivo, valores positivos são saídas<\/strong> antes de escolher o arquivo (dá para marcar depois também).<\/li>\n<\/ol>\n<p>Nada é gravado ainda. O app lê o arquivo e mostra cada movimento para você conferir:<\/p>\n<p>Escolha, no alto, <strong>de qual conta é o extrato<\/strong> (opcional, mas necessário para marcar transferências). Cada movimento recebe uma etiqueta e uma sugestão:<\/p>\n<table>\n<thead>\n<tr>\n<th>Etiqueta<\/th>\n<th>O que significa<\/th>\n<th>Sugestão<\/th>\n<\/tr>\n<\/thead>\n<tbody>\n<tr>\n<td><strong>Parece já lançado<\/strong><\/td>\n<td>Existe um débito ou crédito em aberto com o mesmo valor e data próxima<\/td>\n<td><strong>Dar baixa<\/strong> nele (registra o pagamento ou recebimento)<\/td>\n<\/tr>\n<tr>\n<td><strong>Confira<\/strong><\/td>\n<td>Existem lançamentos parecidos, mas não iguais<\/td>\n<td>Você escolhe: dar baixa em um deles ou lançar como novo<\/td>\n<\/tr>\n<tr>\n<td><strong>Novo<\/strong><\/td>\n<td>Não existe nada parecido<\/td>\n<td><strong>Lançar como novo, já pago ou recebido<\/strong>, na categoria sugerida<\/td>\n<\/tr>\n<tr>\n<td><strong>Possível duplicata<\/strong><\/td>\n<td>Você já registrou um pagamento ou recebimento igual naquele dia<\/td>\n<td><strong>Ignorar<\/strong>, para não contar duas vezes<\/td>\n<\/tr>\n<tr>\n<td><strong>Já importado<\/strong><\/td>\n<td>Esse movimento já veio de uma importação anterior<\/td>\n<td>Nada a fazer<\/td>\n<\/tr>\n<tr>\n<td><strong>Data futura<\/strong><\/td>\n<td>O app só registra o que já aconteceu<\/td>\n<td>Ignorar<\/td>\n<\/tr>\n<\/tbody>\n<\/table>\n<p>Em cada movimento você pode trocar o <strong>O que fazer<\/strong> (dar baixa em um lançamento, lançar como novo ou ignorar) e, nos novos, escolher a <strong>Categoria<\/strong>. O app aprende: da próxima vez, um movimento parecido já vem com a categoria que você escolheu.<\/p>\n<p>Quando estiver tudo certo, toque em <strong>Importar agora<\/strong> e confirme.<\/p>\n<p>Depois de importar:<\/p>\n<ul>\n<li>As baixas e os novos lançamentos mudam o <strong>saldo realizado<\/strong>. Os movimentos marcados como \"ignorar\" não são perguntados de novo.<\/li>\n<li>Importar o <strong>mesmo arquivo de novo<\/strong> não duplica nada: o app reconhece os movimentos.<\/li>\n<li>Movimentos realizados <strong>anteriores à data de referência do saldo<\/strong> também contam: o saldo e o calendário passam a começar no dia em que o movimento aconteceu. Se o saldo do app não bater com o do banco no fim, use <strong>Ajustar saldo<\/strong> (Configurações).<\/li>\n<\/ul>\n<p><strong>Dicas:<\/strong> importe a partir do dia em que você começou a usar o app, e confira sempre a coluna de valores (positivo/negativo) no primeiro arquivo de cada banco.<\/p>\n<h2>17. Cadastros<\/h2>\n<p>Aqui você cria e edita, sem mexer na estrutura do app (e define o <strong>limite mensal<\/strong> das categorias de débito): <strong>categorias de débito<\/strong>, <strong>categorias de crédito<\/strong>, <strong>localizações<\/strong>, <strong>instituições financeiras<\/strong> e <strong>cartões<\/strong>. As categorias padrão do app e qualquer item que já tem lançamentos não podem ser excluídos (para não perder histórico), mas podem ser renomeados.<\/p>\n<h3>Limite de gasto por categoria<\/h3>\n<p>Em <strong>Cadastros → Categorias de débito → Editar<\/strong>, preencha <strong>Limite de gasto mensal (opcional)<\/strong>. Exemplo: <code>Despesas pessoais<\/code>, limite de <code>R$ 100,00<\/code> (digite <code>10000<\/code>). Deixe em branco para não ter limite.<\/p>\n<p>O app soma as <strong>obrigações do mês<\/strong> da categoria (pagas e a pagar, sem contar duas vezes compra e fatura) e compara com o limite:<\/p>\n<ul>\n<li><strong>Dentro do limite:<\/strong> abaixo de 80%.<\/li>\n<li><strong>Atenção:<\/strong> de 80% até 100%. O app avisa no sino.<\/li>\n<li><strong>Estourou:<\/strong> acima de 100%. Alerta em vermelho.<\/li>\n<\/ul>\n<p>As barras ficam no <strong>Dashboard dos débitos<\/strong> e são clicáveis: ao tocar, você vê os lançamentos daquela categoria no mês.<\/p>\n<h2>18. Configurações<\/h2>\n<ul>\n<li><strong>Nome<\/strong> exibido no app.<\/li>\n<li><strong>Saldo inicial<\/strong> e <strong>Ajustar saldo:<\/strong> se o saldo do banco for diferente do saldo do app, informe o valor real. O app cria um lançamento \"Ajuste de saldo\" com histórico, sem apagar nada.<\/li>\n<li><strong>Alertas e análise de renda:<\/strong> quantos dias antes do vencimento o app avisa, qual a renda base padrão e as faixas do comprometimento (débitos próximos, vencidos, recebimentos do dia e não confirmados, parcelas futuras, comprometimento excessivo e saldo projetado negativo).<\/li>\n<li><strong>Senha do aparelho:<\/strong> opcional. Protege o acesso ao app e bloqueia sozinho depois de 1, 5, 15 ou 30 minutos fora da tela (você escolhe). Ela não criptografa os dados guardados no aparelho. <strong>Sem a senha não há como abrir os dados<\/strong>, então guarde um backup.<\/li>\n<li><strong>Backup:<\/strong> <strong>Exportar<\/strong> baixa um arquivo <code>.json<\/code> com tudo. <strong>Importar<\/strong> restaura. O arquivo traz a versão do esquema e um campo de origem externa em cada lançamento, preparado para conversar no futuro com outros apps Fênix (Precificação Pro, Recibo Pro e Gestor de Contratos).<\/li>\n<li><strong>Apagar tudo:<\/strong> exige digitar <strong>APAGAR<\/strong> para liberar o botão.<\/li>\n<\/ul>\n<h2>19. Ocultar valores<\/h2>\n<p>Toque no <strong>olho<\/strong> no topo: todos os valores em reais viram <code>•••••<\/code>, inclusive saldos e barras. Datas e descrições continuam visíveis. A escolha fica valendo enquanto você navega, até tocar de novo.<\/p>\n<h2>20. Sobre, Changelog e Manual<\/h2>\n<p>Em <strong>Sobre<\/strong> ficam a versão do app e do Livro das Regras, onde os dados ficam guardados, os links dos <strong>Termos de Uso<\/strong> e da <strong>Política de Privacidade<\/strong>, o <strong>Changelog<\/strong> e este <strong>Manual<\/strong> (para ler e baixar em <code>.md<\/code> ou <code>.pdf<\/code>).<\/p>\n<h2>21. Conta, login e onde ficam seus dados<\/h2>\n<p>Na <strong>v1.7<\/strong> o app passou a usar o <strong>Fênix Core<\/strong> (o núcleo comum dos apps Fênix). Isso traz <strong>login<\/strong> e a opção de <strong>guardar os dados na nuvem<\/strong>, para usar o mesmo Fluxo de Caixa em mais de um aparelho. Você escolhe:<\/p>\n<ul>\n<li><strong>Continuar sem conta (só neste aparelho)<\/strong> — o jeito de antes: nada sai do aparelho e o app funciona sem internet. Faça <strong>backup<\/strong> com frequência (Configurações → Backup → Exportar). Limpar os dados do navegador apaga tudo.<\/li>\n<li><strong>Entrar ou criar conta + guardar na nuvem<\/strong> — seus dados ficam ligados à sua conta e <strong>sincronizam entre aparelhos<\/strong>, em tempo real. Sem internet, o app continua funcionando e envia o que mudou quando a conexão volta.<\/li>\n<\/ul>\n<p><strong>Como entrar.<\/strong> Na primeira abertura aparece a tela de login: informe e-mail e senha e toque em <strong>Entrar<\/strong>, ou em <strong>Criar conta<\/strong> (mínimo de 6 caracteres). <strong>Esqueci a senha<\/strong> envia um e-mail de redefinição. O botão <strong>Entrar com Google<\/strong> só aparece para quem tem a <strong>licença definitiva<\/strong> (regra da Fênix).<\/p>\n<p><strong>Onde guardar.<\/strong> Depois do login o app pergunta: <strong>na nuvem<\/strong> (recomendado) ou <strong>só neste aparelho<\/strong>. Dá para mudar depois em <strong>Configurações → Conta e armazenamento<\/strong>. Ao passar para a nuvem, os dados do aparelho são enviados; ao voltar para o aparelho, a sincronia é desligada e o que você registrar daí em diante fica só aqui.<\/p>\n<p><strong>O indicador no topo<\/strong> mostra <em>Online · sincronizado<\/em>, <em>sincronizando…<\/em>, <em>offline<\/em> ou <em>erro ao sincronizar<\/em>. Em <strong>Sobre<\/strong> aparece o selo de versões (ex.: <code>v1.7 | c 6.8<\/code>: versão do app e versão do Core) e o botão <strong>Compartilhar<\/strong>.<\/p>\n<p><strong>O que sincroniza.<\/strong> Lançamentos, recorrências, contas, cartões, transferências, acordos, ajustes, histórico, itens importados do extrato e suas configurações. A <strong>senha de bloqueio do app<\/strong> é só deste aparelho e <strong>não<\/strong> vai para a nuvem.<\/p>\n<p><strong>Dois aparelhos ao mesmo tempo.<\/strong> Se o mesmo registro for alterado nos dois, vale a alteração mais recente (por registro). Mantenha a hora do aparelho certa.<\/p>\n<p><strong>Licença.<\/strong> Se a licença da sua conta estiver vencida, o app entra em <strong>somente leitura<\/strong>: você consulta tudo e exporta backup, mas não cria, edita nem apaga até regularizar. Nada é apagado por isso.<\/p>\n<p><strong>Backup.<\/strong> O app lembra de fazer backup quando passam mais de 7 dias sem cópia, mesmo usando a nuvem.<\/p>\n<p><strong>Sair da conta<\/strong> e <strong>Excluir minha conta<\/strong> ficam em Configurações → Conta e armazenamento. Para excluir é preciso digitar <strong>APAGAR<\/strong> e a senha. Os dados deste aparelho continuam nele.<\/p>\n<p>Se o Fênix Core não puder ser carregado (sem internet e sem cópia guardada), o app abre normalmente em modo <strong>só neste aparelho<\/strong>.<\/p>\n<h2>22. Dúvidas comuns<\/h2>\n<ul>\n<li><strong>O saldo realizado não bate com o banco.<\/strong> Use <strong>Ajustar saldo<\/strong>. O app registra o ajuste.<\/li>\n<li><strong>Lancei a fatura e a compra e o total não dobrou.<\/strong> Correto: compra do mesmo cartão e mês de uma fatura lançada não é somada duas vezes.<\/li>\n<li><strong>Mudei de celular, como levo meus dados?<\/strong> Entre com a mesma conta e escolha a nuvem: tudo chega sozinho. Sem conta, exporte o backup no antigo e importe no novo.<\/li>\n<li><strong>Esqueci a senha do aparelho.<\/strong> Só é possível apagar tudo e restaurar um backup.<\/li>\n<li><strong>O valor que recebo muda a cada vez.<\/strong> Lance como <strong>Variável (estimado)<\/strong>; na hora de receber, informe o valor real.<\/li>\n<li><strong>Um recebimento não veio.<\/strong> Abra o lançamento e toque em <strong>Não recebido<\/strong> ou <strong>Nova previsão do saldo<\/strong>.<\/li>\n<\/ul>\n<hr />\n<p><strong>Fênix Soluções Tecnológicas<\/strong><\/p>";
var CHANGELOG_MD = "# Fênix | Fluxo de Caixa — Changelog\n\n## v1.7 — criada em 06/12/2026 · modificada em 06/12/2026\n\n- **Fênix Core v6.8 integrado**: carregador oficial (com cópia em cache para offline), selo de versões `v | c` e Livro das Regras 6.8 (meta tags `fenix-livro` e Ficha de funções A, B, E, F, H e I).\n- **Login** com e-mail e senha (criar conta, entrar, esqueci a senha). **Entrar com Google** só aparece para quem tem licença definitiva.\n- **Onde guardar os dados**: só neste aparelho (como antes, continua sendo o caminho sem conta) ou na **nuvem**, com troca em Configurações → Conta e armazenamento.\n- **Sincronia entre aparelhos** em tempo real, por registro, com fila offline; a senha de bloqueio do app não sobe.\n- **Licença**: com teste ou licença vencida o app passa a **somente leitura** (nada é apagado).\n- **Lembrete de backup** (mais de 7 dias sem cópia), **Compartilhar** na tela Sobre, **Sair da conta** e **Excluir minha conta** (digitar APAGAR + senha).\n- Indicador de conexão no topo mostra o estado da sincronia.\n- Quem já usava o app **não perde nada**: os dados continuam no aparelho e podem ser enviados à nuvem quando você quiser.\n\n## v1.6 — criada em 05/12/2026 · modificada em 05/12/2026\n\n- **Dívidas e acordos**: nova tela (menu) para compromissos em parcelas com pessoas. Dois sentidos: **eu devo** (gera débitos) e **vão me pagar** (gera recebíveis previstos).\n- Cadastro do acordo: pessoa, valor total, valor de cada parcela **ou** número de parcelas, 1º vencimento, forma de pagamento combinada (Pix, em mãos, Pix ou em mãos, a combinar), conta e observações. Prévia antes de criar; a última parcela fecha o total quando a divisão não é exata.\n- Tela do acordo com **valor, pago/recebido, falta, % quitado, última parcela e valor atrasado**, botão **Pagar/Receber a próxima parcela** e lista das parcelas (total/atual).\n- Painel com o **total que você deve** e o **total que têm a te pagar**, incluindo o já vencido.\n- **Cancelar/Reabrir acordo** preservando o que já foi pago. Novas categorias **Dívidas e acordos** e **Acordos a receber**.\n- Backup inclui os acordos; backups anteriores continuam abrindo.\n\n## v1.5 — criada em 05/12/2026 · modificada em 05/12/2026\n\n- **Crédito parcelado**: recebíveis a prazo (ex.: serviço vendido em 6x). Informe as parcelas, se o valor é da parcela ou o total e qual parcela está lançando; o app cria todas como recebíveis previstos, com prévia.\n- **Pergunta \"valor fixo ou variável?\"** no lançamento de crédito (único previsto, parcelado e recorrente). Recebível variável aparece como **valor estimado** nas listas.\n- **Receber valor variável**: aviso na baixa, valor real informado na hora e **média dos últimos recebimentos** do mesmo parcelamento/recorrência como referência.\n- Formulário de crédito reorganizado: **Uma vez só · Parcelado · Recorrente** (periodicidades diária, semanal, quinzenal, mensal, bimestral, trimestral, semestral e anual).\n- **Parcelas no formato total/atual** (06/01) em todo o app (lista, detalhe, extratos e fatura). Mudança só de exibição; os dados não mudam.\n- Backups anteriores continuam abrindo.\n\n## v1.4 — criada em 05/12/2026 · modificada em 05/12/2026\n\n- **Fatura aberta**: a fatura do cartão continua sendo lançada pelo valor bruto (controle imediato e mensal), e agora pode ser aberta para detalhar cada compra: data, de onde veio, por que veio (categoria), valor, parcela e observação. As compras não mexem no saldo, no comprometimento nem nos extratos: só detalham a fatura.\n- Tela da fatura com barra de **quanto já foi detalhado**, quanto falta detalhar, resumo por categoria e lista de compras (editar e remover mantêm o histórico). Compras lançadas à parte no mesmo cartão e mês contam como detalhadas.\n- **Parcelas das compras da fatura no formato total/atual** (10/03 = 3ª de 10).\n- **Limites por categoria pelo mês da compra**: compra à vista e 1ª parcela contam no mês em que foram feitas; da 2ª parcela em diante, no mês em que são cobradas. A parte ainda não detalhada fica na categoria da fatura.\n- **Pagamento parcial da fatura** com **Rolar saldo para a próxima**: encerra a fatura no valor pago e leva o saldo, com juros e encargos opcionais, para a fatura do novo vencimento (somando a uma existente ou criando outra). Nova categoria **Juros e encargos**.\n- Nova tela **Faturas do cartão** (menu), com o quanto cada fatura já foi detalhada, e o atalho **Abrir fatura (compras)** no detalhe do lançamento.\n- Backup inclui as compras das faturas; backups anteriores continuam abrindo.\n\n## v1.3 — criada em 03/11/2026 · modificada em 03/11/2026\n\n- **Contas**: cadastro das suas contas (Nubank, Mercado Pago, Bradesco, Itaú, Uber Conta, Inter, BV, espécie…) com saldo por conta, calculado a partir dos lançamentos. Nova tela **Contas** e card \"Saldo por conta\" no Resumo.\n- **Transferência entre contas**: origem, destino, valor, data e taxa opcional. A transferência não é entrada nem saída (não entra em extratos, dashboards, limites nem comprometimento) e o saldo total não muda; só a taxa conta como despesa (Tarifas bancárias). Dá para cancelar, e o saldo é avisado se a origem não tiver o valor.\n- Débitos, créditos e baixas passam a aceitar a **conta** do movimento.\n- **Extrato de cada conta** com saldo corrido, incluindo as transferências.\n- **Importação de extrato**: escolha da conta do arquivo e nova opção \"Transferência para outra conta minha\"; importar os dois lados da mesma transferência não duplica.\n- Backup inclui contas (saldo inicial) e transferências; backups anteriores continuam abrindo.\n\n## v1.2 — criada em 02/11/2026 · modificada em 02/11/2026\n\n- Correção: recebimentos e pagamentos com data anterior à data de referência do saldo (ex.: 01/11 com referência em 02/11) agora aparecem no calendário e entram no saldo e nos totais. O saldo passa a começar no dia do movimento realizado mais antigo; a importação de extrato segue a mesma regra.\n\n## v1.1 — criada em 02/11/2026 · modificada em 02/11/2026\n\n- O app passa a se chamar **Fênix | Fluxo de Caixa**, com o ícone oficial (a arte enviada, sem alterações) no cabeçalho, na abertura, no login, no Sobre, no favicon e no manifesto.\n- **Importar extrato do banco** (OFX e CSV): confere cada movimento antes de gravar, sugere dar baixa em lançamentos em aberto, cria os novos já pagos ou recebidos, aprende a categoria, avisa de possível duplicata e reconhece movimentos já importados (reimportar não duplica). Entende CSV com colunas Débito/Crédito separadas, valores com sinal invertido (fatura de cartão) e arquivos em UTF-8 ou Windows-1252.\n- **Limite de gasto por categoria**: limite mensal por categoria de débito (Cadastros), barras no Dashboard dos débitos e alertas de atenção (a partir de 80%) e de estouro.\n- Links dos **Termos de Uso** e da **Política de Privacidade** na abertura e em Sobre.\n- Backup com novo identificador do app, compatível com os backups da v1.0; o backup agora leva também os limites, os movimentos importados e as categorias aprendidas.\n- Correções: lista de lançamentos que passava da largura em telas de 360 px, título do cabeçalho cortado e aviso de formulário na abertura.\n- Os dados da v1.0 neste aparelho continuam valendo (mesmo armazenamento).\n\n## v1.0 — criada em 01/11/2026 · modificada em 02/11/2026\n\nPrimeira versão do aplicativo (então chamado Fênix | Controle Financeiro).\n\n- Débitos: cartão de crédito (compra parcelada com parcela atual, compra única e fatura), aluguel, energia, água, internet e outras despesas, com localização, recorrência e classificação (fixa, parcela, outra).\n- Créditos: entradas recebidas e recebíveis previstos, recorrentes ou não, com confirmação integral, parcial, não recebido, adiar e nova previsão.\n- Pergunta diária \"Houve alguma entrada de capital hoje?\" e resumo do dia.\n- Dois saldos sempre separados: realizado (dinheiro disponível) e projetado (estimativa).\n- Dashboard dos débitos e dos créditos, com filtros e todos os indicadores clicáveis.\n- Barra de quitação do mês e barra de recebíveis previstos, com o próximo vencimento e o próximo recebimento.\n- Fluxo de caixa: calendário financeiro, linha do tempo (dia, semana, mês, ano) e lista, com aviso de risco de saldo negativo.\n- Análise de comprometimento da renda: percentual, divisão por tipo de obrigação, comparativo mês a mês e evolução.\n- Extratos com filtros, exportação em CSV e PDF e impressão.\n- Alertas com antecedência configurável.\n- Saldo inicial, ajuste de saldo com histórico, ocultar valores, senha opcional do aparelho.\n- Cadastros livres de categorias, localizações, instituições e cartões.\n- Backup e restauração em JSON (esquema v1, com campo de origem externa para integrações futuras).\n- Histórico de alterações de cada lançamento; nada é apagado ao editar ou cancelar.\n- Manual e changelog dentro do app, para ler e baixar.\n";
var CHANGELOG_HTML = "<h1>Fênix | Fluxo de Caixa — Changelog<\/h1>\n<h2>v1.7 — criada em 06/12/2026 · modificada em 06/12/2026<\/h2>\n<ul>\n<li><strong>Fênix Core v6.8 integrado<\/strong>: carregador oficial (com cópia em cache para offline), selo de versões <code>v | c<\/code> e Livro das Regras 6.8 (meta tags <code>fenix-livro<\/code> e Ficha de funções A, B, E, F, H e I).<\/li>\n<li><strong>Login<\/strong> com e-mail e senha (criar conta, entrar, esqueci a senha). <strong>Entrar com Google<\/strong> só aparece para quem tem licença definitiva.<\/li>\n<li><strong>Onde guardar os dados<\/strong>: só neste aparelho (como antes, continua sendo o caminho sem conta) ou na <strong>nuvem<\/strong>, com troca em Configurações → Conta e armazenamento.<\/li>\n<li><strong>Sincronia entre aparelhos<\/strong> em tempo real, por registro, com fila offline; a senha de bloqueio do app não sobe.<\/li>\n<li><strong>Licença<\/strong>: com teste ou licença vencida o app passa a <strong>somente leitura<\/strong> (nada é apagado).<\/li>\n<li><strong>Lembrete de backup<\/strong> (mais de 7 dias sem cópia), <strong>Compartilhar<\/strong> na tela Sobre, <strong>Sair da conta<\/strong> e <strong>Excluir minha conta<\/strong> (digitar APAGAR + senha).<\/li>\n<li>Indicador de conexão no topo mostra o estado da sincronia.<\/li>\n<li>Quem já usava o app <strong>não perde nada<\/strong>: os dados continuam no aparelho e podem ser enviados à nuvem quando você quiser.<\/li>\n<\/ul>\n<h2>v1.6 — criada em 05/12/2026 · modificada em 05/12/2026<\/h2>\n<ul>\n<li><strong>Dívidas e acordos<\/strong>: nova tela (menu) para compromissos em parcelas com pessoas. Dois sentidos: <strong>eu devo<\/strong> (gera débitos) e <strong>vão me pagar<\/strong> (gera recebíveis previstos).<\/li>\n<li>Cadastro do acordo: pessoa, valor total, valor de cada parcela <strong>ou<\/strong> número de parcelas, 1º vencimento, forma de pagamento combinada (Pix, em mãos, Pix ou em mãos, a combinar), conta e observações. Prévia antes de criar; a última parcela fecha o total quando a divisão não é exata.<\/li>\n<li>Tela do acordo com <strong>valor, pago/recebido, falta, % quitado, última parcela e valor atrasado<\/strong>, botão <strong>Pagar/Receber a próxima parcela<\/strong> e lista das parcelas (total/atual).<\/li>\n<li>Painel com o <strong>total que você deve<\/strong> e o <strong>total que têm a te pagar<\/strong>, incluindo o já vencido.<\/li>\n<li><strong>Cancelar/Reabrir acordo<\/strong> preservando o que já foi pago. Novas categorias <strong>Dívidas e acordos<\/strong> e <strong>Acordos a receber<\/strong>.<\/li>\n<li>Backup inclui os acordos; backups anteriores continuam abrindo.<\/li>\n<\/ul>\n<h2>v1.5 — criada em 05/12/2026 · modificada em 05/12/2026<\/h2>\n<ul>\n<li><strong>Crédito parcelado<\/strong>: recebíveis a prazo (ex.: serviço vendido em 6x). Informe as parcelas, se o valor é da parcela ou o total e qual parcela está lançando; o app cria todas como recebíveis previstos, com prévia.<\/li>\n<li><strong>Pergunta \"valor fixo ou variável?\"<\/strong> no lançamento de crédito (único previsto, parcelado e recorrente). Recebível variável aparece como <strong>valor estimado<\/strong> nas listas.<\/li>\n<li><strong>Receber valor variável<\/strong>: aviso na baixa, valor real informado na hora e <strong>média dos últimos recebimentos<\/strong> do mesmo parcelamento/recorrência como referência.<\/li>\n<li>Formulário de crédito reorganizado: <strong>Uma vez só · Parcelado · Recorrente<\/strong> (periodicidades diária, semanal, quinzenal, mensal, bimestral, trimestral, semestral e anual).<\/li>\n<li><strong>Parcelas no formato total/atual<\/strong> (06/01) em todo o app (lista, detalhe, extratos e fatura). Mudança só de exibição; os dados não mudam.<\/li>\n<li>Backups anteriores continuam abrindo.<\/li>\n<\/ul>\n<h2>v1.4 — criada em 05/12/2026 · modificada em 05/12/2026<\/h2>\n<ul>\n<li><strong>Fatura aberta<\/strong>: a fatura do cartão continua sendo lançada pelo valor bruto (controle imediato e mensal), e agora pode ser aberta para detalhar cada compra: data, de onde veio, por que veio (categoria), valor, parcela e observação. As compras não mexem no saldo, no comprometimento nem nos extratos: só detalham a fatura.<\/li>\n<li>Tela da fatura com barra de <strong>quanto já foi detalhado<\/strong>, quanto falta detalhar, resumo por categoria e lista de compras (editar e remover mantêm o histórico). Compras lançadas à parte no mesmo cartão e mês contam como detalhadas.<\/li>\n<li><strong>Parcelas das compras da fatura no formato total/atual<\/strong> (10/03 = 3ª de 10).<\/li>\n<li><strong>Limites por categoria pelo mês da compra<\/strong>: compra à vista e 1ª parcela contam no mês em que foram feitas; da 2ª parcela em diante, no mês em que são cobradas. A parte ainda não detalhada fica na categoria da fatura.<\/li>\n<li><strong>Pagamento parcial da fatura<\/strong> com <strong>Rolar saldo para a próxima<\/strong>: encerra a fatura no valor pago e leva o saldo, com juros e encargos opcionais, para a fatura do novo vencimento (somando a uma existente ou criando outra). Nova categoria <strong>Juros e encargos<\/strong>.<\/li>\n<li>Nova tela <strong>Faturas do cartão<\/strong> (menu), com o quanto cada fatura já foi detalhada, e o atalho <strong>Abrir fatura (compras)<\/strong> no detalhe do lançamento.<\/li>\n<li>Backup inclui as compras das faturas; backups anteriores continuam abrindo.<\/li>\n<\/ul>\n<h2>v1.3 — criada em 03/11/2026 · modificada em 03/11/2026<\/h2>\n<ul>\n<li><strong>Contas<\/strong>: cadastro das suas contas (Nubank, Mercado Pago, Bradesco, Itaú, Uber Conta, Inter, BV, espécie…) com saldo por conta, calculado a partir dos lançamentos. Nova tela <strong>Contas<\/strong> e card \"Saldo por conta\" no Resumo.<\/li>\n<li><strong>Transferência entre contas<\/strong>: origem, destino, valor, data e taxa opcional. A transferência não é entrada nem saída (não entra em extratos, dashboards, limites nem comprometimento) e o saldo total não muda; só a taxa conta como despesa (Tarifas bancárias). Dá para cancelar, e o saldo é avisado se a origem não tiver o valor.<\/li>\n<li>Débitos, créditos e baixas passam a aceitar a <strong>conta<\/strong> do movimento.<\/li>\n<li><strong>Extrato de cada conta<\/strong> com saldo corrido, incluindo as transferências.<\/li>\n<li><strong>Importação de extrato<\/strong>: escolha da conta do arquivo e nova opção \"Transferência para outra conta minha\"; importar os dois lados da mesma transferência não duplica.<\/li>\n<li>Backup inclui contas (saldo inicial) e transferências; backups anteriores continuam abrindo.<\/li>\n<\/ul>\n<h2>v1.2 — criada em 02/11/2026 · modificada em 02/11/2026<\/h2>\n<ul>\n<li>Correção: recebimentos e pagamentos com data anterior à data de referência do saldo (ex.: 01/11 com referência em 02/11) agora aparecem no calendário e entram no saldo e nos totais. O saldo passa a começar no dia do movimento realizado mais antigo; a importação de extrato segue a mesma regra.<\/li>\n<\/ul>\n<h2>v1.1 — criada em 02/11/2026 · modificada em 02/11/2026<\/h2>\n<ul>\n<li>O app passa a se chamar <strong>Fênix | Fluxo de Caixa<\/strong>, com o ícone oficial (a arte enviada, sem alterações) no cabeçalho, na abertura, no login, no Sobre, no favicon e no manifesto.<\/li>\n<li><strong>Importar extrato do banco<\/strong> (OFX e CSV): confere cada movimento antes de gravar, sugere dar baixa em lançamentos em aberto, cria os novos já pagos ou recebidos, aprende a categoria, avisa de possível duplicata e reconhece movimentos já importados (reimportar não duplica). Entende CSV com colunas Débito/Crédito separadas, valores com sinal invertido (fatura de cartão) e arquivos em UTF-8 ou Windows-1252.<\/li>\n<li><strong>Limite de gasto por categoria<\/strong>: limite mensal por categoria de débito (Cadastros), barras no Dashboard dos débitos e alertas de atenção (a partir de 80%) e de estouro.<\/li>\n<li>Links dos <strong>Termos de Uso<\/strong> e da <strong>Política de Privacidade<\/strong> na abertura e em Sobre.<\/li>\n<li>Backup com novo identificador do app, compatível com os backups da v1.0; o backup agora leva também os limites, os movimentos importados e as categorias aprendidas.<\/li>\n<li>Correções: lista de lançamentos que passava da largura em telas de 360 px, título do cabeçalho cortado e aviso de formulário na abertura.<\/li>\n<li>Os dados da v1.0 neste aparelho continuam valendo (mesmo armazenamento).<\/li>\n<\/ul>\n<h2>v1.0 — criada em 01/11/2026 · modificada em 02/11/2026<\/h2>\n<p>Primeira versão do aplicativo (então chamado Fênix | Controle Financeiro).<\/p>\n<ul>\n<li>Débitos: cartão de crédito (compra parcelada com parcela atual, compra única e fatura), aluguel, energia, água, internet e outras despesas, com localização, recorrência e classificação (fixa, parcela, outra).<\/li>\n<li>Créditos: entradas recebidas e recebíveis previstos, recorrentes ou não, com confirmação integral, parcial, não recebido, adiar e nova previsão.<\/li>\n<li>Pergunta diária \"Houve alguma entrada de capital hoje?\" e resumo do dia.<\/li>\n<li>Dois saldos sempre separados: realizado (dinheiro disponível) e projetado (estimativa).<\/li>\n<li>Dashboard dos débitos e dos créditos, com filtros e todos os indicadores clicáveis.<\/li>\n<li>Barra de quitação do mês e barra de recebíveis previstos, com o próximo vencimento e o próximo recebimento.<\/li>\n<li>Fluxo de caixa: calendário financeiro, linha do tempo (dia, semana, mês, ano) e lista, com aviso de risco de saldo negativo.<\/li>\n<li>Análise de comprometimento da renda: percentual, divisão por tipo de obrigação, comparativo mês a mês e evolução.<\/li>\n<li>Extratos com filtros, exportação em CSV e PDF e impressão.<\/li>\n<li>Alertas com antecedência configurável.<\/li>\n<li>Saldo inicial, ajuste de saldo com histórico, ocultar valores, senha opcional do aparelho.<\/li>\n<li>Cadastros livres de categorias, localizações, instituições e cartões.<\/li>\n<li>Backup e restauração em JSON (esquema v1, com campo de origem externa para integrações futuras).<\/li>\n<li>Histórico de alterações de cada lançamento; nada é apagado ao editar ou cancelar.<\/li>\n<li>Manual e changelog dentro do app, para ler e baixar.<\/li>\n<\/ul>";

TELAS.sobre = function (p) {
  if (p && p.abrir) UI.ab['sb_' + p.abrir] = true;
  var o = '<h2 class="pg">Sobre e Ajuda</h2>';
  o += '<div class="card" style="text-align:center"><img src="' + ICONE_URI + '" alt="" width="112" height="112" style="border-radius:21px"><h3 style="margin:8px 0 2px;font-size:19px">Fênix | Fluxo de Caixa</h3>' +
    '<div class="sub">Gestão de débitos, créditos e fluxo de caixa</div><div style="margin-top:8px"><span class="chip previsto" title="Versão do app | versão do Livro das Regras aplicada">' + esc(nvSelo()) + ' | livro ' + SELO_LIVRO + '</span></div><div id="cmp" style="margin-top:10px"></div>' +
    '<div class="sub" style="margin-top:8px">Fênix Soluções Tecnológicas · Aracaju/SE</div></div>';
  o += '<div class="card"><div class="linha-total"><span>Onde ficam os dados</span><b>' + (NV.ligado ? 'Na nuvem (sincronizado entre aparelhos)' : 'Neste aparelho') + '</b></div><div class="linha-total"><span>Fênix Core</span><b>' + (NV.core ? 'Carregado (' + esc(nvSelo()) + ')' : 'Indisponível agora') + '</b></div>' +
    '<div class="linha-total"><span>Esquema dos dados</span><b>v' + F.VERSAO_ESQUEMA + '</b></div><div class="linha-total"><span>Conexão agora</span><b>' + (navigator.onLine === false ? 'Offline' : 'Online') + '</b></div></div>';
  o += '<div class="card"><div class="linha-total"><span>Termos de Uso</span><a href="https://fenicris-dev.github.io/Fenix-Core/Termos/fenix-termos-de-uso.html" target="_blank" rel="noopener">Abrir</a></div><div class="linha-total"><span>Política de Privacidade</span><a href="https://fenicris-dev.github.io/Fenix-Core/Termos/fenix-politica-de-privacidade.html" target="_blank" rel="noopener">Abrir</a></div></div>';
  o += acc('sb_changelog', 'Changelog (histórico de versões)', '<div class="manual">' + CHANGELOG_HTML + '</div><div class="btns"><button class="btn sec2" data-act="sbBaixarChangelog">' + ic('download') + ' Baixar changelog (.md)</button></div>');
  o += acc('sb_manual', 'Manual do usuário', '<div class="manual">' + MANUAL_HTML + '</div><div class="btns"><button class="btn sec2" data-act="sbBaixarManual">' + ic('download') + ' Baixar manual (.md)</button><button class="btn sec2" data-act="sbManualPdf">' + ic('printer') + ' Manual em PDF</button></div>' +
    '<div class="sub" style="margin-top:8px">O PDF do manual (com imagens) também vem junto com o pacote do app.</div>');
  return o;
};
POS.sobre = function () { nvCompartilhar(qs('#cmp')); };
ACOES.sbBaixarChangelog = function () { baixar('fenix-fluxo-de-caixa-changelog-v' + VERSAO + '.md', CHANGELOG_MD, 'text/markdown;charset=utf-8'); };
ACOES.sbBaixarManual = function () { baixar('fenix-fluxo-de-caixa-manual-v' + VERSAO + '.md', MANUAL_MD, 'text/markdown;charset=utf-8'); };
ACOES.sbManualPdf = function () {
  var a = document.createElement('div'); a.id = 'print-manual'; a.className = 'manual'; a.innerHTML = '<h1>Fênix | Fluxo de Caixa — Manual v' + VERSAO + '</h1>' + MANUAL_HTML;
  document.body.appendChild(a); document.body.classList.add('imp-manual');
  setTimeout(function () { window.print(); setTimeout(function () { document.body.classList.remove('imp-manual'); if (a.parentNode) a.parentNode.removeChild(a); }, 400); }, 150);
};

/*@@NUVEM@@*/
/* ===== Inicialização: splash, senha, abertura (nome + saldo inicial), virada de dia ===== */
var diaRef = null, ocultoEm = 0;

function removerSplash() {
  var s = qs('#splash'); if (!s) return;
  s.style.opacity = 0; setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 240);
}
function cheia(html) { var c = qs('#tela-cheia'); c.hidden = false; c.innerHTML = html; qs('#app').hidden = true; var i = qs('input:not([type=hidden]):not([type=file])', c); if (i) setTimeout(function () { try { i.focus(); } catch (x) {} }, 60); }
function topoCheia(titulo, sub) { return '<div class="topo-c"><img src="' + ICONE_URI + '" alt=""><h1>' + esc(titulo) + '</h1><p>' + esc(sub) + '</p></div>'; }

/* ---------- Senha do aparelho ---------- */
function telaLock() {
  cheia(topoCheia('Fluxo de Caixa', 'Fênix Soluções Tecnológicas') + '<div class="cx"><div class="card"><h3>Digite sua senha</h3>' +
    '<label class="f"><span>Senha</span><input type="password" id="lk_senha" autocomplete="current-password"></label><div id="lk_msg" role="alert"></div>' +
    '<div class="btns"><button class="btn" data-act="lockEntrar">Entrar</button></div>' +
    '<div class="btns"><button class="btn sec2 peq" data-act="lockEsqueci">Esqueci a senha</button></div></div></div>' + rodapeCheia());
  removerSplash();
}
function rodapeCheia() { return '<div class="rodape" style="margin-top:auto">' + new Date().getFullYear() + ' &lt;Cristiano Fênix/&gt; | © Fênix Soluções Tecnológicas · v' + VERSAO + '</div>'; }
ACOES.lockEntrar = function () {
  var el = document.getElementById('lk_senha'); if (!el || !el.value) return;
  hashSenha(E.config.lockSal, el.value).then(function (h) {
    if (h === E.config.lockHash) { LOCK_OK = true; seguir(); }
    else { qs('#lk_msg').innerHTML = '<div class="msg erro">Senha incorreta.</div>'; el.value = ''; el.focus(); }
  });
};
ACOES.lockEsqueci = function () {
  confirmarPalavra('Sem a senha não há como abrir os dados deste aparelho. O único caminho é apagar tudo e começar de novo (depois você pode restaurar um backup).', 'APAGAR', apagarTudo, 'Apagar tudo');
};
ACOES.bloquear = function () {
  if (!E.config.lockHash) return;
  LOCK_OK = false; fecharGaveta(); var m = qs('#modal'); if (m) m.innerHTML = ''; modalSujo = false; modalCfg = null; dirty = false; telaLock();
};

/* ---------- Primeira abertura ---------- */
function telaAbertura() {
  var h = hoje();
  cheia(topoCheia('Bem-vindo(a)!', 'Vamos deixar o Fluxo de Caixa com a sua cara') + '<div class="cx"><div class="card"><h3>Para começar</h3><form id="fAb" onsubmit="return false" novalidate>' +
    fCampo('ab_nome', 'Como podemos te chamar? (primeiro nome)', '', { max: 40 }) +
    fMoeda('ab_saldo', 'Quanto você tem em conta hoje? (saldo inicial)', 0, { dica: 'É o ponto de partida do saldo realizado. Você pode corrigir depois em Configurações.' }) +
    '<label class="chk"><input type="checkbox" id="ab_neg"> O saldo está negativo</label>' +
    fData('ab_data', 'Data de referência do saldo', h, { dica: 'Os movimentos a partir dessa data entram no saldo.' }) +
    '<div id="ab_msg" role="alert"></div><div class="btns"><button type="button" class="btn" data-act="abOk">Começar</button></div>' +
    '<div class="btns"><button type="button" class="btn sec2 peq" data-act="abRestaurar">Já tenho um backup — restaurar</button></div>' +
    '<input type="file" id="ab_file" accept=".json,application/json" hidden></form>' +
    '<div class="sub" style="margin-top:10px">Seus dados ficam salvos só neste aparelho. Em Configurações você baixa backups e pode proteger o app com senha.</div>' + '<div class="sub" style="margin-top:10px">Ao começar, você concorda com os <a href="https://fenicris-dev.github.io/Fenix-Core/Termos/fenix-termos-de-uso.html" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="https://fenicris-dev.github.io/Fenix-Core/Termos/fenix-politica-de-privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</div>' + '</div></div>' + rodapeCheia());
  removerSplash();
}
ACOES.abOk = function () {
  var nome = v('ab_nome'), d = vData('ab_data'), val = vMoeda('ab_saldo') * (qs('#ab_neg').checked ? -1 : 1), m = qs('#ab_msg');
  function erro(t) { m.innerHTML = '<div class="msg erro">' + esc(t) + '</div>'; }
  if (!nome) return erro('Informe seu nome.');
  if (!d) return erro('Data de referência inválida (dd/mm/aaaa).');
  if (d > hoje()) return erro('A data de referência não pode ser futura.');
  E.perfil = { nome: nome }; F.definirSaldoInicial(E, val, d); salvar(); seguir();
};
ACOES.abRestaurar = function () { qs('#ab_file').click(); };
document.addEventListener('change', function (ev) {
  var t = ev.target; if (!t || t.id !== 'ab_file' || !t.files[0]) return;
  var fr = new FileReader();
  fr.onload = function () {
    try { var novo = F.importar(String(fr.result)); novo.perfil = novo.perfil || { nome: '' }; delete novo.config.lockHash; delete novo.config.lockSal; E = novo; F.gerarRecorrencias(E, hoje()); salvar(); seguir(); toast('Backup restaurado.', 'ok'); }
    catch (e) { qs('#ab_msg').innerHTML = '<div class="msg erro">' + esc(e.message) + '</div>'; }
  };
  fr.readAsText(t.files[0]);
});

/* ---------- Arranque ---------- */
function seguir() {
  if (!NV_BOOT) { NV_BOOT = true; return nvBoot(); }
  if (!E.config.saldoConfigurado || !(E.perfil && E.perfil.nome)) return telaAbertura();
  var c = qs('#tela-cheia'); c.hidden = true; c.innerHTML = ''; qs('#app').hidden = false;
  var t = (location.hash || '').slice(1); if (t && TELAS[t] && t !== 'lancD' && t !== 'lancC') UI.tela = t; else UI.tela = 'resumo';
  try { history.replaceState({ raiz: true }, '', location.pathname + location.search); history.pushState({ t: UI.tela }, '', '#' + UI.tela); } catch (x) {}
  render(); removerSplash();
  if (!NV_BK && NV.core) { NV_BK = true; setTimeout(nvLembreteBackup, 1500); }
}
function sairApp() { history.go(-2); setTimeout(function () { toast('Para sair, feche o aplicativo pelo próprio aparelho.'); }, 500); }

function viradaDeDia() {
  diaRef = hoje(); var n = F.gerarRecorrencias(E, diaRef); if (n.length) salvar();
  if (!dirty && !modalAberto() && !qs('#app').hidden) render(true);
}
document.addEventListener('visibilitychange', function () {
  if (document.hidden) { ocultoEm = Date.now(); return; }
  if (!E) return;
  if (E.config.lockHash && LOCK_OK && ocultoEm && (Date.now() - ocultoEm) > (E.config.lockMin || 5) * 60000) { ACOES.bloquear(); return; }
  if (hoje() !== diaRef) viradaDeDia();
});
setInterval(function () { if (E && !document.hidden && diaRef && hoje() !== diaRef) viradaDeDia(); }, 60000);
window.addEventListener('storage', function (ev) {
  if (ev.key !== CHAVE || !ev.newValue || dirty || modalAberto() || !LOCK_OK && E.config.lockHash) return;
  try { var novo = F.migrar(JSON.parse(ev.newValue)); novo.perfil = novo.perfil || { nome: '' }; E = novo; if (!qs('#app').hidden) render(true); } catch (x) {}
});
document.addEventListener('keydown', function (ev) {
  if (ev.key === 'Enter' && ev.target && ev.target.id === 'lk_senha') ACOES.lockEntrar();
});
window.addEventListener('error', function (ev) { try { console.error(ev.error || ev.message); } catch (x) {} });

function iniciar() {
  try { carregar(); } catch (x) { E = F.estadoNovo(hoje()); E.perfil = { nome: '' }; }
  diaRef = hoje();
  var n = F.gerarRecorrencias(E, diaRef); if (n.length) salvar();
  var ano = qs('#ano'); if (ano) ano.textContent = new Date().getFullYear();
  var sel = qs('#seloVersao'); if (sel) sel.textContent = 'v' + VERSAO + ' | livro ' + SELO_LIVRO;
  window.nvAtualizarSelo = function () { var s2 = qs('#seloVersao'); if (s2) s2.textContent = nvSelo() + ' | livro ' + SELO_LIVRO; };
  if (E.config.lockHash && !LOCK_OK) telaLock(); else seguir();
}
var NV_BOOT = false, NV_BK = false;
function nvBoot() {
  nvCarregarCore().then(function (core) {
    if (!core || !nvIniciarCore(core)) { return seguir(); }
    window.nvAtualizarSelo && window.nvAtualizarSelo();
    nvPrimeiroUsuario().then(function (u) {
      NV.user = u;
      if (u) return nvAposLogin(u);
      if (nvEscolha() === 'local') return seguir();
      nvTelaLogin();
    });
  });
}
setTimeout(removerSplash, 1200);   // teto de segurança do splash
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

