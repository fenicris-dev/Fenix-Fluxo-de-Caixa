/* ===== v1.7 — Fênix Core: login, escolha aparelho/nuvem, sincronia por tabela, licença, backup, Sobre ===== */
var NOME_APP = 'fenix-fluxo-de-caixa';
var URL_APP = 'https://fenicris-dev.github.io/Fenix-Fluxo-de-Caixa/';
var NV = { core: null, db: null, auth: null, user: null, sync: {}, snap: {}, estTab: {}, est: 'local', empurrando: false, leitura: false, ligado: false, tRender: null };

/* ---- Tabelas sincronizadas (cada registro vira um documento; o resto fica no registro "base") ---- */
function nvId(n) { return ('000000' + n).slice(-6); }
var TABS = [
  { n: 'lancamentos', get: function (e) { return e.lancamentos; }, set: function (e, a) { e.lancamentos = a; } },
  { n: 'recorrencias', get: function (e) { return e.recorrencias; }, set: function (e, a) { e.recorrencias = a; } },
  { n: 'ajustes', get: function (e) { return e.ajustes; }, set: function (e, a) { e.ajustes = a; } },
  { n: 'transferencias', get: function (e) { return e.transferencias; }, set: function (e, a) { e.transferencias = a; } },
  { n: 'acordos', get: function (e) { return e.acordos; }, set: function (e, a) { e.acordos = a; } },
  { n: 'instituicoes', get: function (e) { return e.cadastros.instituicoes; }, set: function (e, a) { e.cadastros.instituicoes = a; } },
  { n: 'cartoes', get: function (e) { return e.cadastros.cartoes; }, set: function (e, a) { e.cadastros.cartoes = a; } },
  { n: 'historico', emb: true,
    get: function (e) { return (e.historicoGeral || []).map(function (h, i) { return { id: nvId(i), v: h }; }); },
    set: function (e, a) { e.historicoGeral = a.slice().sort(function (x, y) { return x.id < y.id ? -1 : 1; }).map(function (r) { return r.v; }); } },
  { n: 'importados', emb: true,
    get: function (e) { return Object.keys(e.importados || {}).map(function (k) { return { id: encodeURIComponent(k), k: k, v: e.importados[k] }; }); },
    set: function (e, a) { var o = {}; a.forEach(function (r) { o[r.k] = r.v; }); e.importados = o; } },
  { n: 'base',
    get: function (e) {
      var cfg = {}; Object.keys(e.config || {}).forEach(function (k) { if (k.indexOf('lock') !== 0) cfg[k] = e.config[k]; });   // a senha do app é só deste aparelho
      var cad = {}; Object.keys(e.cadastros || {}).forEach(function (k) { if (k !== 'instituicoes' && k !== 'cartoes') cad[k] = e.cadastros[k]; });
      return [{ id: 'base', config: cfg, cadastros: cad, regras: e.regras || {}, perfil: e.perfil || {}, versaoEsquema: e.versaoEsquema }];
    },
    set: function (e, a) {
      var b = a.filter(function (r) { return r.id === 'base'; })[0]; if (!b) return;
      Object.keys(b.config || {}).forEach(function (k) { e.config[k] = b.config[k]; });
      Object.keys(b.cadastros || {}).forEach(function (k) { e.cadastros[k] = b.cadastros[k]; });
      e.regras = b.regras || {}; e.perfil = b.perfil || e.perfil;
    } }
];
function nvMapa(t) { var m = {}; t.get(E).forEach(function (r) { m[r.id] = JSON.stringify(r); }); return m; }
function nvGravarLocal() { try { localStorage.setItem(CHAVE, JSON.stringify(E)); storageOk = true; } catch (x) { storageOk = false; } }

/* ---- Carregar o Core (com tempo limite) e iniciar Firebase ---- */
function nvCarregarCore() {
  if (!window.fenixCoreReady) return Promise.resolve(null);
  return new Promise(function (res) {
    var fim = false; function ok(v) { if (!fim) { fim = true; res(v); } }
    setTimeout(function () { ok(null); }, 9000);
    window.fenixCoreReady.then(function (c) { ok(c || null); }, function () { ok(null); });
  });
}
function nvIniciarCore(core) {
  try {
    core.init(NOME_APP);
    var r = core.initFirebaseComCache(); NV.db = r.db;
    NV.auth = core.criarModuloAuth(r.app); NV.core = core;
    return true;
  } catch (x) { try { console.error(x); } catch (y) {} NV.core = null; return false; }
}
function nvPrimeiroUsuario() {   // 1º estado de autenticação (usuário ou null)
  return new Promise(function (res) {
    var fim = false;
    try {
      NV.auth.aoMudarEstado(function (u) {
        if (!fim) { fim = true; res(u || null); return; }
        if ((u && NV.user && u.uid === NV.user.uid) || (!u && !NV.user)) return;
        if (!u && NV.user) { NV.user = null; nvPararSync(); location.reload(); }
      });
      setTimeout(function () { if (!fim) { fim = true; res(null); } }, 6000);
    } catch (x) { res(null); }
  });
}
function nvEscolha() { try { return NV.core && NV.core.armazenamento.escolheu(NOME_APP) ? NV.core.armazenamento.modo(NOME_APP) : null; } catch (x) { return null; } }
function nvDefinirEscolha(m) { try { NV.core.armazenamento.definir(NOME_APP, m); } catch (x) {} }

/* ---- Sincronia ---- */
function nvEstadoGeral() {
  var v = Object.keys(NV.estTab).map(function (k) { return NV.estTab[k]; });
  if (v.indexOf('erro') >= 0) return 'erro'; if (v.indexOf('offline') >= 0) return 'offline';
  if (v.indexOf('sincronizando') >= 0) return 'sincronizando'; return 'sincronizado';
}
function nvRenderAgendado() {
  clearTimeout(NV.tRender);
  NV.tRender = setTimeout(function () {
    var app = qs('#app'); if (!app || app.hidden || dirty || modalAberto()) return;
    try { E = F.migrar(E); } catch (x) {}
    render(true);
  }, 250);
}
function nvIniciarSync() {
  if (NV.ligado || !NV.core || !NV.user) return Promise.resolve();
  NV.ligado = true;
  var primeira = null, espera = new Promise(function (r) { primeira = r; });
  TABS.forEach(function (t) {
    NV.snap[t.n] = nvMapa(t);
    var s = NV.core.criarSincronia(NV.db, {
      escopo: 'pessoal', uid: NV.user.uid, nomeApp: NOME_APP, tabela: t.n,
      lerLocal: function () { return t.get(E); },
      gravarLocal: function (arr) {
        var atual = {}; t.get(E).forEach(function (r, i) { atual[r.id] = i; });
        var nova = arr.slice().sort(function (a, b) { var x = atual[a.id], y = atual[b.id]; return (x == null ? 1e9 : x) - (y == null ? 1e9 : y); });
        t.set(E, nova); if (!NV.empurrando) nvGravarLocal();
      },
      aoMudar: function (arr, info) {
        if (!info || info.origem !== 'nuvem') return;
        NV.snap[t.n] = nvMapa(t); try { E = F.migrar(E); } catch (x) {} nvGravarLocal(); nvRenderAgendado();
        if (t.n === 'base' && primeira) primeira();
      },
      aoMudarEstado: function (est) { NV.estTab[t.n] = est; NV.est = nvEstadoGeral(); atualizarRede(); }
    });
    NV.sync[t.n] = s; s.iniciar();
  });
  setTimeout(function () { if (primeira) primeira(); }, navigator.onLine === false ? 50 : 3500);
  return espera;
}
function nvPararSync() { Object.keys(NV.sync).forEach(function (k) { try { NV.sync[k].parar(); } catch (x) {} }); NV.sync = {}; NV.ligado = false; NV.est = 'local'; }
function nvEmpurrar() {   // chamada por salvar(): envia só o que mudou
  if (!NV.ligado) return;
  NV.empurrando = true;
  try {
    TABS.forEach(function (t) {
      var s = NV.sync[t.n]; if (!s) return;
      var cur = t.get(E), old = NV.snap[t.n] || {}, nova = {}, mud = [], tem = {};
      cur.forEach(function (r) { var j = JSON.stringify(r); nova[r.id] = j; tem[r.id] = 1; if (old[r.id] !== j) mud.push(r); });
      var del = Object.keys(old).filter(function (id) { return !tem[id]; });
      NV.snap[t.n] = nova;
      function falha(x) { try { console.error(x); } catch (y) {} }
      if (mud.length > 1) s.importarLista(mud).catch(falha); else if (mud.length === 1) s.salvar(mud[0]).catch(falha);
      del.forEach(function (id) { s.excluir(id).catch(falha); });
    });
  } finally { NV.empurrando = false; }
}
function nvEnviarTudo() {   // ao mudar de "aparelho" para "nuvem": sobe tudo que existe no aparelho
  TABS.forEach(function (t) { var s = NV.sync[t.n]; var l = t.get(E); if (s && l.length) { NV.empurrando = true; try { s.importarLista(l); } finally { NV.empurrando = false; } } });
}

/* ---- Licença / somente leitura ---- */
function nvSomenteLeitura() { return !!(NV.core && NV.user && NV.ligado && NV.core.licenca && NV.core.licenca.podeGravar() === false); }
function nvReverter() {
  try { E = F.migrar(JSON.parse(localStorage.getItem(CHAVE))); E.perfil = E.perfil || { nome: '' }; } catch (x) {}
  toast('Acesso somente leitura: a licença não permite gravar. Nada foi alterado.', 'erro');
  setTimeout(function () { try { render(true); } catch (x) {} }, 0);
}

/* ---- Telas: login ---- */
function nvTelaLogin(msg) {
  cheia(topoCheia('Fluxo de Caixa', 'Entre para guardar e sincronizar seus dados') +
    '<div class="cx"><div class="card"><h3>Entrar na sua conta</h3><form id="fLg" onsubmit="return false" novalidate>' +
    fCampo('lg_email', 'E-mail', '', { tipo: 'email', max: 120 }) +
    '<label class="f"><span>Senha</span><input type="password" id="lg_senha" autocomplete="current-password" maxlength="80"></label>' +
    '<div id="lg_msg" role="alert">' + (msg ? '<div class="msg erro">' + esc(msg) + '</div>' : '') + '</div>' +
    '<div class="btns"><button type="button" class="btn" data-act="lgEntrar">Entrar</button></div>' +
    '<div class="btns"><button type="button" class="btn sec2" data-act="lgCriar">Criar conta</button>' +
    '<button type="button" class="btn sec2 peq" data-act="lgEsqueci">Esqueci a senha</button></div>' +
    '<div class="btns" id="lg_google" hidden><button type="button" class="btn sec2" data-act="lgGoogle">Entrar com Google</button></div></form>' +
    '<div class="sub" style="margin-top:10px">O login com Google é exclusivo da licença definitiva. Para usar sem conta, seus dados ficam só neste aparelho.</div>' +
    '<div class="btns" style="margin-top:8px"><button type="button" class="btn sec2 peq" data-act="lgLocal">Continuar sem conta (só neste aparelho)</button></div></div></div>' + rodapeCheia());
  removerSplash();
}
function nvLgMsg(t, tipo) { var m = qs('#lg_msg'); if (m) m.innerHTML = '<div class="msg ' + (tipo || 'erro') + '">' + esc(t) + '</div>'; }
function nvErroAuth(x) {
  var c = (x && x.code) || '';
  if (/invalid-email/.test(c)) return 'E-mail inválido.';
  if (/user-not-found|wrong-password|invalid-credential/.test(c)) return 'E-mail ou senha incorretos.';
  if (/email-already-in-use/.test(c)) return 'Já existe uma conta com este e-mail. Use Entrar.';
  if (/weak-password/.test(c)) return 'Senha fraca: use ao menos 6 caracteres.';
  if (/network/.test(c)) return 'Sem conexão. Tente de novo quando estiver online.';
  if (/too-many/.test(c)) return 'Muitas tentativas. Aguarde um pouco.';
  return 'Não foi possível concluir. Tente de novo.';
}
function nvCred() { return { e: (v('lg_email') || '').trim(), s: (qs('#lg_senha') || {}).value || '' }; }
ACOES.lgEntrar = function () {
  var c = nvCred(); if (!c.e || !c.s) return nvLgMsg('Informe e-mail e senha.');
  NV.auth.entrar(c.e, c.s).then(function (u) { nvAposLogin(u); }, function (x) { nvLgMsg(nvErroAuth(x)); });
};
ACOES.lgCriar = function () {
  var c = nvCred(); if (!c.e || !c.s) return nvLgMsg('Informe e-mail e senha.');
  if (c.s.length < 6) return nvLgMsg('A senha precisa ter ao menos 6 caracteres.');
  NV.auth.criarConta(c.e, c.s).then(function (u) { nvAposLogin(u, true); }, function (x) { nvLgMsg(nvErroAuth(x)); });
};
ACOES.lgEsqueci = function () {
  var c = nvCred(); if (!c.e) return nvLgMsg('Digite o e-mail e toque em Esqueci a senha.');
  NV.auth.redefinirSenha(c.e).then(function () { nvLgMsg('Enviamos um e-mail para redefinir a senha.', 'ok'); }, function (x) { nvLgMsg(nvErroAuth(x)); });
};
ACOES.lgGoogle = function () {
  NV.auth.entrarComGoogle().then(function (u) {
    if (!u) return;
    NV.core.licenca.confirmarAposGoogle(NV.db, NV.auth, u, NOME_APP).then(function (ok) {
      if (ok) nvAposLogin(u); else nvTelaLogin(NV.core.licenca.MENSAGEM_GOOGLE);
    }, function () { nvTelaLogin(NV.core.licenca.MENSAGEM_GOOGLE); });
  }, function (x) { nvLgMsg(nvErroAuth(x)); });
};
ACOES.lgLocal = function () { nvDefinirEscolha('local'); seguir(); };
document.addEventListener('change', function (ev) {   // o botão do Google só aparece com licença definitiva
  if (!ev.target || ev.target.id !== 'lg_email' || !NV.core) return;
  var em = (ev.target.value || '').trim(); if (!em) return;
  NV.core.licenca.liberaGoogle(NV.db, { app: NOME_APP, email: em }).then(function (ok) { var g = qs('#lg_google'); if (g) g.hidden = !ok; }, function () {});
});

/* ---- Depois do login: licença, onde guardar, sincronia ---- */
function nvAposLogin(u, nova) {
  NV.user = u;
  var p = NV.core.licenca.carregar(NV.db, u.uid); p = (p && p.then) ? p : Promise.resolve();
  p.catch(function () {}).then(function () {
    var esc = nvEscolha();
    if (!esc) return nvPerguntarOnde(nova);
    if (esc === 'local') return seguir();
    nvLigarNuvem();
  });
}
function nvPerguntarOnde() {
  var A = NV.core.armazenamento;
  cheia(topoCheia('Onde guardar seus dados?', (NV.user && NV.user.email) || '') +
    '<div class="cx"><div class="card"><h3>Escolha</h3>' +
    '<div class="msg info">' + esc(A.AVISO_NUVEM) + '</div><div class="btns"><button type="button" class="btn" data-act="ondeNuvem">Guardar na nuvem (recomendado)</button></div>' +
    '<div class="msg info" style="margin-top:12px">' + esc(A.AVISO_LOCAL) + '</div><div class="btns"><button type="button" class="btn sec2" data-act="ondeLocal">Guardar só neste aparelho</button></div></div></div>' + rodapeCheia());
  removerSplash();
}
ACOES.ondeNuvem = function () { nvDefinirEscolha('nuvem'); nvLigarNuvem(); };
ACOES.ondeLocal = function () { nvDefinirEscolha('local'); seguir(); };
function nvLigarNuvem() {
  cheia(topoCheia('Fluxo de Caixa', 'Sincronizando seus dados…') + rodapeCheia());
  nvIniciarSync().then(function () {
    nvSomenteLeituraAviso();
    if (E.perfil && !E.perfil.nome && NV.user && NV.user.displayName) E.perfil.nome = NV.user.displayName.split(' ')[0];
    salvarSemEmpurrar(); seguir();
  });
}
function salvarSemEmpurrar() { nvGravarLocal(); }
function nvSomenteLeituraAviso() { NV.leitura = nvSomenteLeitura(); }

/* ---- Config: conta e armazenamento, excluir conta ---- */
function nvCartaoConta() {
  var nuv = !!NV.ligado, h = '<div class="card"><h3>Conta e armazenamento</h3>';
  if (!NV.core) h += '<div class="msg info">O Fênix Core não pôde ser carregado agora (sem internet e sem cópia guardada). O app funciona normalmente, só neste aparelho.</div>';
  else if (NV.user) {
    h += '<div class="linha-total"><span>Conta</span><b>' + esc(NV.user.email || '') + '</b></div>' +
      '<div class="linha-total"><span>Dados guardados</span><b>' + (nuv ? 'Na nuvem' : 'Neste aparelho') + '</b></div>' +
      (nuv ? '<div class="linha-total"><span>Sincronia</span><b>' + esc(NV.est) + '</b></div>' : '') +
      '<div class="btns">' + (nuv ? '<button class="btn sec2" data-act="nvParaLocal">Guardar só neste aparelho</button>' : '<button class="btn sec2" data-act="nvParaNuvem">Guardar na nuvem</button>') +
      '<button class="btn sec2" data-act="nvSair">Sair da conta</button></div>' +
      '<div class="btns"><button class="btn perigo peq" data-act="nvExcluirConta">Excluir minha conta</button></div>';
  } else h += '<div class="linha-total"><span>Dados guardados</span><b>Neste aparelho</b></div><div class="btns"><button class="btn" data-act="nvEntrar">Entrar ou criar conta</button></div>' +
    '<div class="sub">Com uma conta você usa os mesmos dados em outros aparelhos.</div>';
  return h + '</div>';
}
ACOES.nvEntrar = function () { if (NV.core) nvTelaLogin(); else toast('O Fênix Core não está disponível agora.', 'erro'); };
ACOES.nvSair = function () { NV.auth.sair().then(function () { nvPararSync(); NV.user = null; try { localStorage.removeItem(CHAVE); } catch (x) {} location.reload(); }); };
ACOES.nvParaNuvem = function () {
  abrirModal({ titulo: 'Guardar na nuvem', corpo: '<p>' + esc(NV.core.armazenamento.AVISO_PARA_NUVEM) + '</p>', foco: false,
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="nvParaNuvemOk">Enviar para a nuvem</button>' });
};
ACOES.nvParaNuvemOk = function () { fecharModal(true); nvDefinirEscolha('nuvem'); nvIniciarSync().then(function () { nvEnviarTudo(); toast('Dados enviados para a nuvem.', 'ok'); render(); }); };
ACOES.nvParaLocal = function () {
  abrirModal({ titulo: 'Guardar só neste aparelho', corpo: '<p>' + esc(NV.core.armazenamento.AVISO_PARA_LOCAL) + '</p>', foco: false,
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn" data-act="nvParaLocalOk">Desligar a sincronia</button>' });
};
ACOES.nvParaLocalOk = function () { fecharModal(true); nvDefinirEscolha('local'); nvPararSync(); render(); };
ACOES.nvExcluirConta = function () {
  abrirModal({ titulo: 'Excluir minha conta', corpo: '<p>Isto apaga a sua conta de acesso. Os dados que estão neste aparelho continuam aqui; os da nuvem deixam de ser acessíveis. Para confirmar, digite <b>APAGAR</b> e a sua senha.</p>' +
    fCampo('ex_txt', 'Digite APAGAR', '', { max: 10 }) + '<label class="f"><span>Senha</span><input type="password" id="ex_senha" autocomplete="current-password"></label><div id="ex_msg" role="alert"></div>',
    rodape: '<button class="btn sec2" data-act="mfechar">Cancelar</button><button class="btn perigo" data-act="nvExcluirOk">Excluir conta</button>' });
};
ACOES.nvExcluirOk = function () {
  if ((v('ex_txt') || '').trim() !== 'APAGAR') { qs('#ex_msg').innerHTML = '<div class="msg erro">Digite APAGAR para confirmar.</div>'; return; }
  NV.auth.excluirConta(qs('#ex_senha').value).then(function () { nvPararSync(); try { NV.core.armazenamento.definir(NOME_APP, 'local'); } catch (x) {} NV.user = null; location.reload(); },
    function (x) { var m = qs('#ex_msg'); if (m) m.innerHTML = '<div class="msg erro">' + esc(nvErroAuth(x)) + '</div>'; });
};

/* ---- Backup, selo e compartilhar ---- */
function nvRegistrarBackup() { try { if (NV.core) NV.core.backup.registrar(NOME_APP); } catch (x) {} }
function nvLembreteBackup() {
  try { NV.core.backup.verificarLembrete(NOME_APP, { dias: 7, aoFazerBackup: function () { baixar('fenix-fluxo-de-caixa-backup-' + hoje() + '.json', F.exportar(E), 'application/json'); return true; } }); } catch (x) {}
}
function nvSelo() { try { if (NV.core) return NV.core.versoes.selo(VERSAO); } catch (x) {} return 'v' + VERSAO; }
function nvCompartilhar(cont) { try { if (NV.core && cont) NV.core.compartilhar.montarBotao(cont, { nomeApp: NOME_APP, url: URL_APP, email: (NV.user && NV.user.email) || '' }); } catch (x) {} }
