
/* Fênix Fluxo de Caixa — núcleo de cálculos (sem interface)
 * Valores monetários SEMPRE em centavos inteiros. Datas SEMPRE 'AAAA-MM-DD'.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FinCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSAO_ESQUEMA = 1;

  /* ---------- Dinheiro ---------- */
  function brl(c, semSimbolo) {
    c = Math.round(Number(c) || 0);
    var neg = c < 0; if (neg) c = -c;
    var reais = Math.floor(c / 100), cent = c % 100;
    var s = String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + (cent < 10 ? '0' : '') + cent;
    return (neg ? '-' : '') + (semSimbolo ? '' : 'R$ ') + s;
  }
  // "1.234,56" | "1234,56" | "R$ 10,5" -> centavos
  function parseBRL(txt) {
    if (typeof txt === 'number') return Math.round(txt * 100);
    var t = String(txt == null ? '' : txt).replace(/[^\d,.-]/g, '');
    if (!t) return 0;
    var neg = t.indexOf('-') >= 0; t = t.replace(/-/g, '');
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    var p = t.split('.');
    var v = Math.round(parseFloat(p[0] || '0') * 100) + (p[1] ? Math.round(parseFloat('0.' + p[1].slice(0, 2).padEnd(2, '0')) * 100) : 0);
    if (isNaN(v)) v = 0;
    return neg ? -v : v;
  }
  // Máscara de moeda Fênix (livro v4.0), sobre os dígitos digitados:
  // 1 dígito → "1" · 2 → "1,0" · 3 → "1,00" · 4 → "10,00" · 6 → "1.000,00"
  // começando com zero vêm os decimais: "01" → "0,1" · "010" → "0,10"
  function mascaraMoeda(txt) {
    var d = String(txt || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.length > 12) d = d.slice(0, 12);
    var inteiro, dec = '';
    if (d.length === 1) inteiro = d;
    else if (d.length === 2) { inteiro = d.charAt(0); dec = d.charAt(1); }
    else { inteiro = d.slice(0, -2); dec = d.slice(-2); }
    inteiro = inteiro.replace(/^0+(?=\d)/, '');
    inteiro = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return dec === '' ? inteiro : inteiro + ',' + dec;
  }
  // Divide total em n parcelas; diferença de centavos vai para a última
  function dividir(total, n) {
    var base = Math.floor(total / n), arr = [], soma = 0, i;
    for (i = 0; i < n - 1; i++) { arr.push(base); soma += base; }
    arr.push(total - soma);
    return arr;
  }

  /* ---------- Datas ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function parse(s) { var p = String(s).split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
  function valida(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false;
    var p = parse(s); if (p.m < 1 || p.m > 12 || p.d < 1) return false;
    return p.d <= diasNoMes(p.y, p.m);
  }
  function bissexto(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function diasNoMes(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function toUTC(s) { var p = parse(s); return Date.UTC(p.y, p.m - 1, p.d); }
  function fromUTC(ms) { var d = new Date(ms); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
  function addDias(s, n) { return fromUTC(toUTC(s) + n * 86400000); }
  function diffDias(a, b) { return Math.round((toUTC(a) - toUTC(b)) / 86400000); } // a - b
  // soma meses preservando o dia (ou diaAlvo), recuando para o último dia do mês quando preciso
  function addMeses(s, n, diaAlvo) {
    var p = parse(s), total = p.y * 12 + (p.m - 1) + n;
    var y = Math.floor(total / 12), m = (total % 12 + 12) % 12 + 1;
    var d = Math.min(diaAlvo || p.d, diasNoMes(y, m));
    return iso(y, m, d);
  }
  function mesDe(s) { return String(s).slice(0, 7); }
  function addMesISO(ym, n) { return addMeses(ym + '-01', n).slice(0, 7); }
  function inicioMes(ym) { return ym + '-01'; }
  function fimMes(ym) { var p = ym.split('-'); return iso(+p[0], +p[1], diasNoMes(+p[0], +p[1])); }
  function diaSemana(s) { return new Date(toUTC(s)).getUTCDay(); } // 0=dom
  function inicioSemana(s) { var w = diaSemana(s); return addDias(s, -((w + 6) % 7)); } // segunda
  function fimSemana(s) { return addDias(inicioSemana(s), 6); }
  function brData(s) { if (!s) return ''; var p = parse(s); return pad(p.d) + '/' + pad(p.m) + '/' + p.y; }
  function brDataParse(t) { // dd/mm/aaaa -> iso ('' se inválida)
    var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(t || '').trim());
    if (!m) return ''; var r = m[3] + '-' + m[2] + '-' + m[1]; return valida(r) ? r : '';
  }
  var MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  function nomeMes(ym) { var p = ym.split('-'); return MESES[+p[1] - 1] + ' de ' + p[0]; }
  function hojeLocal() { var d = new Date(); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); }

  /* ---------- Parcelas ---------- */
  // opts: {valorParcela?|valorTotal?, total, parcelaAtual, vencimentoAtual, dataCompra?}
  function gerarParcelas(o) {
    var n = +o.total, k = +o.parcelaAtual || 1;
    if (!(n >= 1) || k < 1 || k > n) throw new Error('Parcela atual inválida para o total informado.');
    if (!valida(o.vencimentoAtual)) throw new Error('Data de vencimento inválida.');
    var valores = [], i;
    if (o.valorTotal != null && o.valorTotal > 0) valores = dividir(o.valorTotal, n);
    else if (o.valorParcela > 0) { for (i = 0; i < n; i++) valores.push(o.valorParcela); }
    else throw new Error('Informe o valor da parcela ou o valor total.');
    var dia = parse(o.vencimentoAtual).d, out = [];
    for (i = k; i <= n; i++) {
      out.push({ n: i, total: n, valor: valores[i - 1], vencimento: addMeses(o.vencimentoAtual, i - k, dia) });
    }
    return out;
  }

  /* ---------- Recorrência ---------- */
  var PASSO_MESES = { mensal: 1, bimestral: 2, trimestral: 3, semestral: 6, anual: 12 };
  var PASSO_DIAS = { diaria: 1, semanal: 7, quinzenal: 14 };
  function ocorrencias(rec, ate) {
    var fim = rec.fim && rec.fim < ate ? rec.fim : ate, out = [], i, d, guard = 0;
    if (!valida(rec.inicio)) return out;
    if (PASSO_DIAS[rec.periodicidade]) {
      var pd = PASSO_DIAS[rec.periodicidade];
      for (i = 0; guard < 2000; i++, guard++) { d = addDias(rec.inicio, i * pd); if (d > fim) break; out.push(d); }
    } else {
      var pm = PASSO_MESES[rec.periodicidade] || 1, dia = rec.diaVenc || parse(rec.inicio).d;
      var base = addMeses(rec.inicio.slice(0, 8) + '01', 0, dia); // mês do início, no dia pedido
      var k = base < rec.inicio ? 1 : 0;
      for (i = k; guard < 600; i++, guard++) { d = addMeses(rec.inicio.slice(0, 8) + '01', i * pm, dia); if (d > fim) break; out.push(d); }
    }
    return out;
  }

  /* ---------- Estado ---------- */
  var uidN = 0;
  function uid(p) { uidN++; return (p || 'id') + '_' + Date.now().toString(36) + '_' + uidN + Math.floor(Math.random() * 1e4).toString(36); }

  function estadoNovo(hoje) {
    return {
      versaoEsquema: VERSAO_ESQUEMA,
      config: {
        saldoInicial: 0, dataSaldoInicial: hoje, saldoConfigurado: false,
        ocultar: false, alertaDias: 3, faixaSaudavel: 50, faixaAtencao: 70, rendaBase: 'total',
        horizonteMeses: 24, limites: {}
      },
      ajustes: [],
      cadastros: {
        categoriasDebito: [
          { id: 'cd_cartao', nome: 'Cartão de crédito', classe: 'parcela', tipo: 'cartao' },
          { id: 'cd_aluguel', nome: 'Aluguel', classe: 'fixa', tipo: 'aluguel' },
          { id: 'cd_energia', nome: 'Energia elétrica', classe: 'fixa', tipo: 'energia' },
          { id: 'cd_agua', nome: 'Água', classe: 'fixa', tipo: 'agua' },
          { id: 'cd_internet', nome: 'Internet', classe: 'fixa', tipo: 'internet' },
          { id: 'cd_cond', nome: 'Condomínio', classe: 'fixa', tipo: 'outra' },
          { id: 'cd_fin', nome: 'Financiamento', classe: 'parcela', tipo: 'outra' },
          { id: 'cd_emp', nome: 'Empréstimo', classe: 'parcela', tipo: 'outra' },
          { id: 'cd_seg', nome: 'Seguro', classe: 'fixa', tipo: 'outra' },
          { id: 'cd_tel', nome: 'Telefonia', classe: 'fixa', tipo: 'outra' },
          { id: 'cd_ass', nome: 'Assinaturas', classe: 'fixa', tipo: 'outra' },
          { id: 'cd_mens', nome: 'Mensalidades', classe: 'fixa', tipo: 'outra' },
          { id: 'cd_imp', nome: 'Impostos', classe: 'outra', tipo: 'outra' },
          { id: 'cd_tar', nome: 'Tarifas bancárias', classe: 'outra', tipo: 'outra' },
          { id: 'cd_pes', nome: 'Despesas pessoais', classe: 'outra', tipo: 'outra' },
          { id: 'cd_acordo', nome: 'Dívidas e acordos', classe: 'parcela', tipo: 'outra' },
          { id: 'cd_outras', nome: 'Outras despesas', classe: 'outra', tipo: 'outra' }
        ],
        categoriasCredito: [
          { id: 'cc_sal', nome: 'Salário' }, { id: 'cc_pro', nome: 'Pró-labore' },
          { id: 'cc_serv', nome: 'Serviços prestados' }, { id: 'cc_com', nome: 'Comissões' },
          { id: 'cc_alu', nome: 'Aluguéis recebidos' }, { id: 'cc_ven', nome: 'Vendas' },
          { id: 'cc_ren', nome: 'Rendimentos' }, { id: 'cc_tra', nome: 'Transferências recebidas' },
          { id: 'cc_acordo', nome: 'Acordos a receber' }, { id: 'cc_out', nome: 'Outros' }
        ],
        instituicoes: [],
        cartoes: [],
        localizacoes: [
          { id: 'lo_res', nome: 'Residência' }, { id: 'lo_esc', nome: 'Escritório' },
          { id: 'lo_sit', nome: 'Sítio' }, { id: 'lo_faz', nome: 'Fazenda' },
          { id: 'lo_pra', nome: 'Casa de praia' }, { id: 'lo_out', nome: 'Outros' }
        ]
      },
      recorrencias: [],
      lancamentos: [],
      historicoGeral: [],
      importados: {}, regras: {}, transferencias: [], acordos: []
    };
  }
  function migrar(e) {
    if (!e || typeof e !== 'object') throw new Error('Arquivo inválido.');
    if (!e.versaoEsquema) e.versaoEsquema = 1;
    if (e.versaoEsquema > VERSAO_ESQUEMA) throw new Error('Este backup foi gerado por uma versão mais nova do app.');
    var base = estadoNovo(hojeLocal());
    e.config = Object.assign(base.config, e.config || {});
    e.cadastros = Object.assign(base.cadastros, e.cadastros || {});
    e.ajustes = e.ajustes || []; e.recorrencias = e.recorrencias || [];
    e.lancamentos = e.lancamentos || []; e.historicoGeral = e.historicoGeral || [];
    e.importados = e.importados || {}; e.regras = e.regras || {}; e.config.limites = e.config.limites || {};
    e.transferencias = e.transferencias || []; e.acordos = e.acordos || [];
    if (!e.cadastros.categoriasDebito.some(function (c) { return c.id === 'cd_acordo'; })) e.cadastros.categoriasDebito.push({ id: 'cd_acordo', nome: 'Dívidas e acordos', classe: 'parcela', tipo: 'outra' });
    if (!e.cadastros.categoriasCredito.some(function (c) { return c.id === 'cc_acordo'; })) e.cadastros.categoriasCredito.push({ id: 'cc_acordo', nome: 'Acordos a receber' });
    e.lancamentos.forEach(function (l) { if (!l.itens) l.itens = []; });
    if (!e.cadastros.categoriasDebito.some(function (c) { return c.id === 'cd_juros'; })) e.cadastros.categoriasDebito.push({ id: 'cd_juros', nome: 'Juros e encargos', classe: 'outra', tipo: 'outra' });
    if (!e.cadastros.categoriasDebito.some(function (c) { return c.id === 'cd_tar'; })) e.cadastros.categoriasDebito.push({ id: 'cd_tar', nome: 'Tarifas bancárias', classe: 'outra', tipo: 'outra' });
    return e;
  }

  function hist(l, acao, detalhe) {
    (l.historico = l.historico || []).push({ em: new Date().toISOString(), acao: acao, detalhe: detalhe || '' });
  }
  function achar(e, id) { for (var i = 0; i < e.lancamentos.length; i++) if (e.lancamentos[i].id === id) return e.lancamentos[i]; return null; }
  function normTxt(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }

  /* ---------- Lançamentos ---------- */
  function novoLanc(tipo, o) {
    return {
      id: o.id || uid('l'), tipo: tipo, // 'D' | 'C'
      descricao: String(o.descricao || '').trim(), categoriaId: o.categoriaId || '',
      valor: Math.round(o.valor), vencimento: o.vencimento,
      localizacaoId: o.localizacaoId || '', cartaoId: o.cartaoId || '', instituicaoId: o.instituicaoId || '',
      tipoCartao: o.tipoCartao || '', // 'compra' | 'fatura' | ''
      classe: o.classe || 'outra', origem: o.origem || '', parcela: o.parcela || null,
      recorrenciaId: o.recorrenciaId || '', foiPrevisto: o.foiPrevisto !== false,
      dataCompra: o.dataCompra || '', obs: o.obs || '', variavel: !!o.variavel,
      origemExterna: o.origemExterna || { app: '', id: '' },
      pagamentos: [], itens: [], baixado: false, cancelado: false, naoRecebido: false,
      valorOriginal: null, comprovante: '', criadoEm: new Date().toISOString(), historico: []
    };
  }
  function chaveDup(l) {
    return [l.tipo, normTxt(l.descricao), l.vencimento, l.valor, l.cartaoId, l.parcela ? l.parcela.n + '/' + l.parcela.total : '', l.tipoCartao].join('|');
  }
  function acharDup(e, l) {
    var k = chaveDup(l);
    for (var i = 0; i < e.lancamentos.length; i++) {
      var x = e.lancamentos[i];
      if (!x.cancelado && x.id !== l.id && chaveDup(x) === k) return x;
    }
    return null;
  }
  function adicionar(e, l, permitirDup) {
    if (!(l.valor > 0)) throw new Error('Informe um valor maior que zero.');
    if (!valida(l.vencimento)) throw new Error('Data inválida.');
    if (!l.descricao) throw new Error('Informe a descrição.');
    if (!permitirDup && acharDup(e, l)) { var er = new Error('Lançamento duplicado.'); er.duplicado = true; throw er; }
    hist(l, 'criado', brl(l.valor) + ' em ' + brData(l.vencimento));
    e.lancamentos.push(l); return l;
  }

  // Cria débito simples/recorrente/parcelado. d: dados do formulário
  function criarDebito(e, d, hoje) {
    var cat = e.cadastros.categoriasDebito.filter(function (c) { return c.id === d.categoriaId; })[0];
    var classe = d.classe || (cat && cat.classe) || 'outra';
    var base = {
      descricao: d.descricao, categoriaId: d.categoriaId, localizacaoId: d.localizacaoId,
      cartaoId: d.cartaoId, instituicaoId: d.instituicaoId, tipoCartao: d.tipoCartao || '',
      classe: classe, dataCompra: d.dataCompra, obs: d.obs, origemExterna: d.origemExterna
    };
    var criados = [], i;
    if (d.parcelado) {
      var ps = gerarParcelas({ valorParcela: d.valorParcela, valorTotal: d.valorTotal, total: d.totalParcelas, parcelaAtual: d.parcelaAtual, vencimentoAtual: d.vencimento });
      var gid = uid('g');
      base.classe = d.classe || 'parcela';
      // checa duplicidade de todo o grupo antes de gravar
      var novos = ps.map(function (p) {
        var l = novoLanc('D', Object.assign({}, base, { valor: p.valor, vencimento: p.vencimento, parcela: { n: p.n, total: p.total, grupoId: gid } }));
        return l;
      });
      if (!d.permitirDup) for (i = 0; i < novos.length; i++) { if (acharDup(e, novos[i])) { var er = new Error('Lançamento duplicado.'); er.duplicado = true; throw er; } }
      novos.forEach(function (l) { criados.push(adicionar(e, l, true)); });
      return criados;
    }
    if (d.recorrente) {
      var rec = {
        id: uid('r'), tipo: 'D', periodicidade: d.periodicidade || 'mensal', inicio: d.vencimento,
        fim: d.fim || '', diaVenc: parse(d.vencimento).d, variavel: !!d.variavel, valor: d.valor, modelo: base, ativa: true
      };
      e.recorrencias.push(rec);
      return gerarRecorrencias(e, hoje).filter(function (l) { return l.recorrenciaId === rec.id; });
    }
    var l1 = novoLanc('D', Object.assign({}, base, { valor: d.valor, vencimento: d.vencimento }));
    return [adicionar(e, l1, d.permitirDup)];
  }

  function criarCredito(e, d, hoje) {
    var base = {
      descricao: d.descricao, categoriaId: d.categoriaId, origem: d.origem, obs: d.obs,
      instituicaoId: d.instituicaoId, origemExterna: d.origemExterna
    };
    if (d.recorrente) {
      var rec = {
        id: uid('r'), tipo: 'C', periodicidade: d.periodicidade || 'mensal', inicio: d.vencimento,
        fim: d.fim || '', diaVenc: parse(d.vencimento).d, variavel: !!d.variavel, valor: d.valor, modelo: base, ativa: true
      };
      e.recorrencias.push(rec);
      return gerarRecorrencias(e, hoje).filter(function (l) { return l.recorrenciaId === rec.id; });
    }
    if (d.parcelado) {
      // recebível parcelado (ex.: serviço vendido em 6x): cada parcela é um recebível previsto
      var ps = gerarParcelas({ valorParcela: d.valorParcela, valorTotal: d.valorTotal, total: d.totalParcelas, parcelaAtual: d.parcelaAtual, vencimentoAtual: d.vencimento });
      var gid = uid('g');
      var novos = ps.map(function (p) {
        return novoLanc('C', Object.assign({}, base, { valor: p.valor, vencimento: p.vencimento, variavel: !!d.variavel, foiPrevisto: true, parcela: { n: p.n, total: p.total, grupoId: gid } }));
      });
      if (!d.permitirDup) for (var i = 0; i < novos.length; i++) { if (acharDup(e, novos[i])) { var er = new Error('Lançamento duplicado.'); er.duplicado = true; throw er; } }
      novos.forEach(function (l) { adicionar(e, l, true); });
      return novos;
    }
    var l = novoLanc('C', Object.assign({}, base, { valor: d.valor, vencimento: d.vencimento, variavel: !!d.variavel && !d.jaRecebido, foiPrevisto: !d.jaRecebido }));
    adicionar(e, l, d.permitirDup);
    if (d.jaRecebido) {
      var dt = d.dataRecebimento || d.vencimento;
      if (dt > hoje) throw new Error('A data do recebimento não pode ser futura.');
      e.lancamentos.pop(); // reinsere já recebido (evita histórico inconsistente)
      l.historico = []; hist(l, 'criado', 'Entrada de ' + brl(l.valor) + ' em ' + brData(dt));
      l.vencimento = dt; l.pagamentos.push({ id: uid('p'), data: dt, valor: l.valor }); l.baixado = true;
      hist(l, 'recebido', brl(l.valor) + ' em ' + brData(dt));
      e.lancamentos.push(l);
    }
    return [l];
  }

  // Gera (idempotente) as ocorrências das recorrências até o horizonte
  function gerarRecorrencias(e, hoje) {
    var ate = addMeses(hoje, e.config.horizonteMeses || 24), novos = [];
    var existentes = {}; e.lancamentos.forEach(function (l) { if (l.recorrenciaId) existentes[l.id] = 1; });
    e.recorrencias.forEach(function (r) {
      if (!r.ativa) return;
      ocorrencias(r, ate).forEach(function (dt) {
        var id = r.id + ':' + dt;
        if (existentes[id]) return;
        var l = novoLanc(r.tipo, Object.assign({}, r.modelo, { id: id, valor: r.valor, vencimento: dt, recorrenciaId: r.id, variavel: r.variavel, foiPrevisto: true }));
        hist(l, 'criado', 'Gerado pela recorrência (' + r.periodicidade + ')');
        e.lancamentos.push(l); novos.push(l); existentes[id] = 1;
      });
    });
    return novos;
  }
  // Encerra recorrência: cancela ocorrências futuras sem movimento
  function encerrarRecorrencia(e, recId, dataFim) {
    var r = e.recorrencias.filter(function (x) { return x.id === recId; })[0]; if (!r) return 0;
    r.fim = dataFim; r.ativa = false; var n = 0;
    e.lancamentos.forEach(function (l) {
      if (l.recorrenciaId === recId && l.vencimento > dataFim && !l.pagamentos.length && !l.cancelado) { l.cancelado = true; hist(l, 'cancelado', 'Recorrência encerrada em ' + brData(dataFim)); n++; }
    });
    return n;
  }
  // Muda o valor das ocorrências em aberto a partir de uma data
  function alterarValorRecorrencia(e, recId, valor, aPartirDe) {
    var r = e.recorrencias.filter(function (x) { return x.id === recId; })[0]; if (!r) return 0;
    r.valor = valor; var n = 0;
    e.lancamentos.forEach(function (l) {
      if (l.recorrenciaId === recId && l.vencimento >= aPartirDe && !l.pagamentos.length && !l.cancelado && !l.baixado) {
        hist(l, 'valor alterado', brl(l.valor) + ' → ' + brl(valor)); l.valor = valor; n++;
      }
    });
    return n;
  }

  /* ---------- Operações (nunca apagam histórico) ---------- */
  function realizado(l) { return l.pagamentos.reduce(function (s, p) { return s + p.valor; }, 0); }
  function resto(l) { return (l.cancelado || l.baixado) ? 0 : Math.max(0, l.valor - realizado(l)); }
  function ultimaData(l) { var d = ''; l.pagamentos.forEach(function (p) { if (p.data > d) d = p.data; }); return d; }

  // quitar=true: baixa integral (valor passa a ser o efetivamente movimentado)
  function registrarPagamento(e, id, o, hoje) {
    var l = achar(e, id); if (!l) throw new Error('Lançamento não encontrado.');
    if (l.cancelado) throw new Error('Lançamento cancelado.');
    if (!valida(o.data)) throw new Error('Data inválida.');
    if (o.data > hoje) throw new Error('A data real não pode ser futura. Para agendar, use "Adiar".');
    if (!(o.valor > 0)) throw new Error('Informe o valor efetivamente ' + (l.tipo === 'D' ? 'pago.' : 'recebido.'));
    var verbo = l.tipo === 'D' ? 'pago' : 'recebido';
    l.pagamentos.push({ id: uid('p'), data: o.data, valor: Math.round(o.valor), obs: o.obs || '' });
    l.naoRecebido = false;
    if (o.comprovante) l.comprovante = o.comprovante;
    var total = realizado(l);
    if (o.quitar || total >= l.valor) {
      if (total !== l.valor) { if (l.valorOriginal == null) l.valorOriginal = l.valor; hist(l, 'valor ajustado', brl(l.valor) + ' → ' + brl(total) + ' (valor efetivo)'); l.valor = total; }
      l.baixado = true; hist(l, verbo + ' integralmente', brl(o.valor) + ' em ' + brData(o.data));
    } else {
      hist(l, verbo + ' parcialmente', brl(o.valor) + ' em ' + brData(o.data) + ' · saldo ' + brl(l.valor - total));
    }
    if (o.obs) l.obs = o.obs;
    return l;
  }
  function adiar(e, id, novaData) {
    var l = achar(e, id); if (!l) throw new Error('Lançamento não encontrado.');
    if (!valida(novaData)) throw new Error('Data inválida.');
    hist(l, 'adiado', brData(l.vencimento) + ' → ' + brData(novaData)); l.vencimento = novaData; l.naoRecebido = false; return l;
  }
  function marcarNaoRecebido(e, id) {
    var l = achar(e, id); if (!l || l.tipo !== 'C') throw new Error('Só vale para créditos.');
    l.naoRecebido = true; hist(l, 'não recebido', 'Marcado como não recebido'); return l;
  }
  // "Registrar nova previsão": o saldo pendente vira um novo recebível e o original é encerrado no que já entrou
  function novaPrevisao(e, id, novaData, hoje) {
    var l = achar(e, id); if (!l || l.tipo !== 'C') throw new Error('Só vale para créditos.');
    var saldo = resto(l); if (saldo <= 0) throw new Error('Não há saldo pendente.');
    if (!valida(novaData)) throw new Error('Data inválida.');
    var n = novoLanc('C', { descricao: l.descricao, categoriaId: l.categoriaId, origem: l.origem, valor: saldo, vencimento: novaData, obs: 'Nova previsão do saldo de ' + brData(l.vencimento), origemExterna: l.origemExterna });
    adicionar(e, n, true);
    if (l.pagamentos.length) { if (l.valorOriginal == null) l.valorOriginal = l.valor; l.valor = realizado(l); l.baixado = true; }
    else { l.cancelado = true; }
    hist(l, 'nova previsão', 'Saldo de ' + brl(saldo) + ' reprogramado para ' + brData(novaData));
    return n;
  }
  function cancelar(e, id, motivo) {
    var l = achar(e, id); if (!l) throw new Error('Lançamento não encontrado.');
    l.cancelado = true; hist(l, 'cancelado', motivo || ''); return l;
  }
  function reabrir(e, id) { var l = achar(e, id); if (l && l.cancelado) { l.cancelado = false; hist(l, 'reaberto', ''); } return l; }
  function editar(e, id, campos) {
    var l = achar(e, id); if (!l) throw new Error('Lançamento não encontrado.');
    var mud = [];
    ['descricao', 'valor', 'vencimento', 'obs', 'categoriaId', 'localizacaoId', 'cartaoId', 'instituicaoId', 'classe', 'origem'].forEach(function (k) {
      if (campos[k] !== undefined && campos[k] !== l[k]) {
        if (k === 'valor') { if (!(campos[k] > 0)) throw new Error('Valor inválido.'); if (campos[k] < realizado(l)) throw new Error('O valor não pode ser menor que o já ' + (l.tipo === 'D' ? 'pago.' : 'recebido.')); }
        if (k === 'vencimento' && !valida(campos[k])) throw new Error('Data inválida.');
        mud.push(k + ': ' + l[k] + ' → ' + campos[k]); l[k] = campos[k];
      }
    });
    if (mud.length) hist(l, 'editado', mud.join('; '));
    return l;
  }
  // Ajuste de saldo: corrige o saldo realizado sem apagar nada
  function ajustarSaldo(e, saldoReal, data, obs, hoje) {
    var atual = saldoRealizadoEm(e, hoje, hoje), dif = Math.round(saldoReal) - atual;
    var a = { id: uid('a'), data: data || hoje, valor: dif, saldoAntes: atual, saldoDepois: Math.round(saldoReal), obs: obs || '', criadoEm: new Date().toISOString() };
    e.ajustes.push(a); return a;
  }
  function definirSaldoInicial(e, valor, data) {
    e.config.saldoInicial = Math.round(valor); e.config.dataSaldoInicial = data; e.config.saldoConfigurado = true;
  }

  // Média do que já foi efetivamente recebido nos lançamentos irmãos (mesma recorrência ou mesmo parcelamento): ajuda a estimar valores variáveis
  function mediaRecebidosIrmaos(e, l) {
    var chave = l.recorrenciaId ? 'recorrenciaId' : (l.parcela && l.parcela.grupoId ? 'g' : '');
    if (!chave) return null;
    var irm = e.lancamentos.filter(function (x) {
      if (x.id === l.id || x.cancelado || x.tipo !== l.tipo || !x.baixado || !x.pagamentos.length) return false;
      return chave === 'g' ? (x.parcela && x.parcela.grupoId === l.parcela.grupoId) : x.recorrenciaId === l.recorrenciaId;
    }).sort(function (a, b) { return a.vencimento < b.vencimento ? 1 : -1; }).slice(0, 4);
    if (irm.length < 2) return null;
    return { n: irm.length, media: Math.round(irm.reduce(function (s, x) { return s + realizado(x); }, 0) / irm.length) };
  }

  /* ---------- Dívidas e acordos (v1.6) ----------
     Acordo = compromisso combinado com uma pessoa (devo / a receber), pago em parcelas.
     As parcelas são lançamentos comuns (débito ou crédito) ligados pelo grupoId; o acordo guarda só quem, quanto e como. */
  function criarAcordo(e, d, hoje) {
    var sentido = d.sentido === 'receber' ? 'receber' : 'devo';
    var pessoa = String(d.pessoa || '').trim(); if (!pessoa) throw new Error('Informe com quem é o acordo.');
    var total = Math.round(d.total); if (!(total > 0)) throw new Error('Informe o valor total do acordo.');
    if (!valida(d.primeiroVencimento)) throw new Error('Informe a data da primeira parcela.');
    var n = parseInt(d.nParcelas, 10), vp = Math.round(d.valorParcela || 0);
    if (!(n >= 1) && vp > 0) n = Math.ceil(total / vp);
    if (!(n >= 1 && n <= 360)) throw new Error('Informe em quantas parcelas ou o valor de cada parcela.');
    var gerados, desc = (sentido === 'devo' ? 'Dívida com ' : 'Acordo com ') + pessoa;
    var comum = { descricao: desc, vencimento: d.primeiroVencimento, obs: d.obs || '', instituicaoId: d.instituicaoId || '', permitirDup: !!d.permitirDup, parcelado: true, totalParcelas: n, parcelaAtual: 1 };
    var usaVp = vp > 0 && !(d.nParcelas > 0);
    if (usaVp && total % vp !== 0) comum.valorParcela = vp; else comum.valorTotal = total;
    if (n === 1) { comum.parcelado = false; comum.valor = total; }
    if (sentido === 'devo') { comum.categoriaId = d.categoriaId || 'cd_acordo'; comum.classe = 'parcela'; gerados = criarDebito(e, comum, hoje); }
    else { comum.categoriaId = d.categoriaId || 'cc_acordo'; comum.origem = pessoa; gerados = criarCredito(e, comum, hoje); }
    gerados = [].concat(gerados);
    if (usaVp && total % vp !== 0 && gerados.length) { // a última parcela leva o que sobra, para fechar o total
      var ult = gerados[gerados.length - 1], soma = gerados.slice(0, -1).reduce(function (s, l) { return s + l.valor; }, 0);
      ult.valor = total - soma; if (!(ult.valor > 0)) throw new Error('Valor da parcela incompatível com o total.');
    }
    var gid = gerados[0].parcela ? gerados[0].parcela.grupoId : uid('g');
    var a = { id: uid('ac'), sentido: sentido, pessoa: pessoa, total: total, nParcelas: gerados.length, grupoId: gid, loneId: gerados[0].parcela ? '' : gerados[0].id,
      forma: d.forma || '', obs: d.obs || '', criadoEm: new Date().toISOString(), cancelado: false };
    e.acordos.push(a);
    return a;
  }
  function parcelasAcordo(e, a) {
    return e.lancamentos.filter(function (l) { return a.loneId ? l.id === a.loneId : (l.parcela && l.parcela.grupoId === a.grupoId); })
      .sort(function (x, y) { return x.vencimento < y.vencimento ? -1 : 1; });
  }
  function resumoAcordo(e, id, hoje) {
    var a = e.acordos.filter(function (x) { return x.id === id; })[0]; if (!a) return null;
    var ps = parcelasAcordo(e, a), ativas = ps.filter(function (l) { return !l.cancelado; });
    var total = ativas.reduce(function (s, l) { return s + l.valor; }, 0), pago = ativas.reduce(function (s, l) { return s + Math.min(l.valor, realizado(l)); }, 0);
    var abertas = ativas.filter(function (l) { return resto(l) > 0; });
    var atrasadas = abertas.filter(function (l) { return l.vencimento < hoje; });
    return { acordo: a, parcelas: ps, total: total, pago: pago, falta: Math.max(0, total - pago), pct: total > 0 ? Math.min(100, Math.round(pago * 100 / total)) : 0,
      proxima: abertas[0] || null, atrasadas: atrasadas.length, valorAtrasado: atrasadas.reduce(function (s, l) { return s + resto(l); }, 0),
      quitado: total > 0 && abertas.length === 0, canceladas: ps.length - ativas.length, ultima: abertas.length ? abertas[abertas.length - 1].vencimento : '' };
  }
  function cancelarAcordo(e, id, motivo) {
    var r = resumoAcordo(e, id, '9999-12-31'); if (!r) throw new Error('Acordo não encontrado.');
    r.parcelas.forEach(function (l) { if (!l.cancelado && realizado(l) === 0) cancelar(e, l.id, motivo || 'Acordo cancelado'); });
    r.acordo.cancelado = true; return r.acordo;
  }
  function reabrirAcordo(e, id) { var a = e.acordos.filter(function (x) { return x.id === id; })[0]; if (!a) return null; a.cancelado = false; parcelasAcordo(e, a).forEach(function (l) { if (l.cancelado && realizado(l) === 0) reabrir(e, l.id); }); return a; }
  function resumoAcordos(e, hoje) {
    var o = { devo: { total: 0, pago: 0, falta: 0, atrasado: 0, n: 0 }, receber: { total: 0, pago: 0, falta: 0, atrasado: 0, n: 0 } };
    e.acordos.forEach(function (a) { if (a.cancelado) return; var r = resumoAcordo(e, a.id, hoje), x = o[a.sentido]; x.total += r.total; x.pago += r.pago; x.falta += r.falta; x.atrasado += r.valorAtrasado; if (!r.quitado) x.n++; });
    return o;
  }

  /* ---------- Situação (derivada, nunca gravada) ---------- */
  // compra de cartão cujo mês/cartão já tem fatura lançada não conta duas vezes
  function indiceFaturas(e) {
    var idx = {};
    e.lancamentos.forEach(function (l) {
      if (l.tipo === 'D' && l.tipoCartao === 'fatura' && !l.cancelado && l.cartaoId) idx[l.cartaoId + '|' + mesDe(l.vencimento)] = 1;
    });
    return idx;
  }
  function contabiliza(l, idxF) {
    if (l.cancelado) return false;
    if (l.tipo === 'D' && l.tipoCartao === 'compra' && l.cartaoId && idxF[l.cartaoId + '|' + mesDe(l.vencimento)]) return false;
    return true;
  }
  function vencido(l, hoje) { return l.tipo === 'D' ? (resto(l) > 0 && l.vencimento < hoje) : false; }
  function situacao(l, hoje, cfg) {
    var alerta = (cfg && cfg.alertaDias) || 3, r = resto(l), re = realizado(l);
    if (l.cancelado) return { k: 'cancelado', t: 'Cancelado' };
    if (l.tipo === 'D') {
      if (l.baixado) return { k: 'quitado', t: 'Quitado' };
      if (l.vencimento < hoje) return re > 0 ? { k: 'vencido', t: 'Vencido (pago parcial)' } : { k: 'vencido', t: 'Vencido' };
      if (re > 0) return { k: 'parcial', t: 'Pago parcialmente' };
      if (diffDias(l.vencimento, hoje) <= alerta) return { k: 'pendente', t: 'Pendente' };
      return { k: 'previsto', t: 'Previsto' };
    }
    if (l.baixado) return { k: 'recebido', t: 'Recebido' };
    if (l.naoRecebido && l.vencimento <= hoje) return { k: 'inadimplido', t: 'Inadimplido' };
    if (re > 0) return { k: 'parcial', t: 'Recebido parcialmente' };
    if (l.vencimento <= hoje) return { k: 'pendente', t: 'Pendente de recebimento' };
    return { k: 'previsto', t: 'Previsto' };
  }

  /* ---------- Saldos e série diária ---------- */
  function fluxos(e, hoje) {
    var idxF = indiceFaturas(e), f = { entR: {}, saiR: {}, entP: {}, saiP: {}, aj: {} };
    function soma(m, d, v) { m[d] = (m[d] || 0) + v; }
    e.lancamentos.forEach(function (l) {
      if (l.cancelado) return;
      l.pagamentos.forEach(function (p) { soma(l.tipo === 'C' ? f.entR : f.saiR, p.data, p.valor); });
      if (!contabiliza(l, idxF)) return;
      var r = resto(l); if (r <= 0) return;
      if (l.tipo === 'D') soma(f.saiP, l.vencimento < hoje ? hoje : l.vencimento, r);
      else if (l.vencimento >= hoje && !l.naoRecebido) soma(f.entP, l.vencimento, r);
    });
    e.ajustes.forEach(function (a) { soma(f.aj, a.data, a.valor); });
    return f;
  }
  // saldo inicial efetivo = saldo geral (fora das contas) + saldo inicial de cada conta cadastrada
  function saldoInicialTotal(e) {
    var t = e.config.saldoInicial; (e.cadastros.instituicoes || []).forEach(function (i) { t += i.saldoInicial || 0; }); return t;
  }
  function serieDiaria(e, hoje, ate) {
    var f = fluxos(e, hoje), ini = e.config.dataSaldoInicial || hoje, out = {};
    var balR = saldoInicialTotal(e), proj = 0, d, fim = ate > hoje ? ate : hoje;
    if (ini > hoje) ini = hoje;
    // movimentos realizados anteriores à data de referência passam a contar: a série começa no mais antigo
    ['entR', 'saiR', 'aj'].forEach(function (k) { Object.keys(f[k]).forEach(function (dt) { if (dt < ini) ini = dt; }); });
    var guard = 0;
    for (d = ini; d <= fim && guard < 20000; d = addDias(d, 1), guard++) {
      var eR = f.entR[d] || 0, sR = f.saiR[d] || 0, eP = f.entP[d] || 0, sP = f.saiP[d] || 0, aj = f.aj[d] || 0;
      if (d <= hoje) balR += eR - sR + aj;
      if (d >= hoje) { if (d > hoje) { /* só projeção */ } proj += eP - sP; }
      var saldoProj = d < hoje ? balR : balR + proj;
      out[d] = { entR: eR, saiR: sR, entP: eP, saiP: sP, ajuste: aj, saldoRealizado: d <= hoje ? balR : null, saldoProjetado: saldoProj };
      if (d === hoje) out._hojeReal = balR;
    }
    out._ini = ini; return out;
  }
  function saldoRealizadoEm(e, data, hoje) {
    var s = serieDiaria(e, hoje, hoje), dd = data > hoje ? hoje : data;
    if (dd < s._ini) return saldoInicialTotal(e);
    return s[dd] ? s[dd].saldoRealizado : saldoInicialTotal(e);
  }
  function saldos(e, hoje, ate) {
    var s = serieDiaria(e, hoje, ate || hoje);
    return { realizado: s._hojeReal != null ? s._hojeReal : saldoInicialTotal(e), projetadoFimDoDia: s[hoje].saldoProjetado, serie: s };
  }
  // Calendário do mês: dias com totais; dias antes do saldo inicial ficam sem saldo
  function calendarioMes(e, ym, hoje) {
    var s = serieDiaria(e, hoje, fimMes(ym)), dias = [], d = inicioMes(ym), fim = fimMes(ym), minNeg = null;
    for (; d <= fim; d = addDias(d, 1)) {
      var x = s[d] || { entR: 0, saiR: 0, entP: 0, saiP: 0, saldoRealizado: null, saldoProjetado: null };
      var sp = (d < s._ini) ? null : x.saldoProjetado;
      var o = { data: d, entR: x.entR, saiR: x.saiR, entP: x.entP, saiP: x.saiP, saldo: sp, real: d <= hoje, negativo: sp != null && sp < 0, hoje: d === hoje };
      dias.push(o); if (o.negativo && minNeg === null) minNeg = d;
    }
    return { mes: ym, dias: dias, primeiroNegativo: minNeg, primeiraSemana: diaSemana(inicioMes(ym)) };
  }
  // Primeiro dia com saldo projetado negativo dentro de N dias a partir de hoje
  function primeiroNegativo(e, hoje, dias) {
    var s = serieDiaria(e, hoje, addDias(hoje, dias)), d;
    for (d = hoje; d <= addDias(hoje, dias); d = addDias(d, 1)) if (s[d] && s[d].saldoProjetado < 0) return { data: d, saldo: s[d].saldoProjetado };
    return null;
  }

  /* ---------- Consultas / totais ---------- */
  function filtrar(e, hoje, f) {
    f = f || {}; var idxF = indiceFaturas(e), cfg = e.config;
    return e.lancamentos.filter(function (l) {
      if (f.tipo && l.tipo !== f.tipo) return false;
      if (!f.incluirCancelados && l.cancelado) return false;
      if (!f.incluirNaoContabilizados && !contabiliza(l, idxF)) return false;
      if (f.categoriaId && l.categoriaId !== f.categoriaId) return false;
      if (f.localizacaoId && l.localizacaoId !== f.localizacaoId) return false;
      if (f.cartaoId && l.cartaoId !== f.cartaoId) return false;
      if (f.instituicaoId && l.instituicaoId !== f.instituicaoId) return false;
      if (f.origem && normTxt(l.origem) !== normTxt(f.origem)) return false;
      if (f.classe && l.classe !== f.classe) return false;
      if (f.aberto && resto(l) <= 0) return false;
      if (f.comPagamento && !l.pagamentos.length) return false;
      if (f.situacao && situacao(l, hoje, cfg).k !== f.situacao) return false;
      if (f.de || f.ate) {
        var dt = f.base === 'real' ? (ultimaData(l) || l.vencimento) : l.vencimento;
        if (f.de && dt < f.de) return false; if (f.ate && dt > f.ate) return false;
      }
      return true;
    }).sort(function (a, b) { return a.vencimento < b.vencimento ? -1 : a.vencimento > b.vencimento ? 1 : 0; });
  }
  function somaValor(ls) { return ls.reduce(function (s, l) { return s + l.valor; }, 0); }
  function somaResto(ls) { return ls.reduce(function (s, l) { return s + resto(l); }, 0); }
  function somaReal(ls) { return ls.reduce(function (s, l) { return s + Math.min(realizado(l), l.valor); }, 0); }

  function totaisDebitos(e, hoje, f) {
    var base = Object.assign({}, f || {}, { tipo: 'D' });
    function per(de, ate) { return somaValor(filtrar(e, hoje, Object.assign({}, base, { de: de, ate: ate }))); }
    var mes = mesDe(hoje);
    return {
      hoje: per(hoje, hoje), semana: per(inicioSemana(hoje), fimSemana(hoje)),
      mes: per(inicioMes(mes), fimMes(mes)), ano: per(hoje.slice(0, 4) + '-01-01', hoje.slice(0, 4) + '-12-31')
    };
  }
  function resumoDebitosMes(e, ym, hoje, f) {
    var ls = filtrar(e, hoje, Object.assign({}, f || {}, { tipo: 'D', de: inicioMes(ym), ate: fimMes(ym) }));
    var total = somaValor(ls), falta = somaResto(ls), quitado = somaReal(ls);
    var vencidos = somaResto(ls.filter(function (l) { return l.vencimento < hoje; }));
    var prox = null;
    filtrar(e, hoje, Object.assign({}, f || {}, { tipo: 'D' })).forEach(function (l) { if (resto(l) > 0 && l.vencimento >= hoje && (!prox || l.vencimento < prox.vencimento)) prox = l; });
    return {
      mes: ym, total: total, quitado: quitado, falta: falta, vencido: vencidos, pendente: falta - vencidos,
      pct: total > 0 ? Math.round(quitado * 1000 / total) / 10 : 0, qtd: ls.length, proximo: prox, lista: ls
    };
  }
  function resumoCreditosMes(e, ym, hoje, f) {
    var de = inicioMes(ym), ate = fimMes(ym);
    var todos = filtrar(e, hoje, Object.assign({}, f || {}, { tipo: 'C' }));
    var recebidoMes = 0;
    todos.forEach(function (l) { l.pagamentos.forEach(function (p) { if (p.data >= de && p.data <= ate) recebidoMes += p.valor; }); });
    var prev = todos.filter(function (l) { return l.foiPrevisto && l.vencimento >= de && l.vencimento <= ate; });
    var totalPrevisto = somaValor(prev), recebidoDoPrevisto = somaReal(prev);
    var futuro = somaResto(prev.filter(function (l) { return l.vencimento >= hoje && !l.naoRecebido; }));
    var pendente = somaResto(prev.filter(function (l) { return l.vencimento < hoje && !l.naoRecebido; }));
    var inadimplido = somaResto(prev.filter(function (l) { return l.naoRecebido && l.vencimento <= hoje; }));
    var parcialLs = prev.filter(function (l) { return realizado(l) > 0 && !l.baixado && !l.cancelado; });
    var prox = null;
    todos.forEach(function (l) { if (l.foiPrevisto && resto(l) > 0 && l.vencimento >= hoje && !l.naoRecebido && (!prox || l.vencimento < prox.vencimento)) prox = l; });
    return {
      mes: ym, recebido: recebidoMes, totalPrevisto: totalPrevisto, recebidoDoPrevisto: recebidoDoPrevisto,
      aReceber: futuro, pendente: pendente, inadimplido: inadimplido, parcial: somaReal(parcialLs), parcialSaldo: somaResto(parcialLs),
      pct: totalPrevisto > 0 ? Math.round(recebidoDoPrevisto * 1000 / totalPrevisto) / 10 : 0, proximo: prox, listaPrevistos: prev
    };
  }
  function recebidosPeriodo(e, hoje, de, ate, f) {
    var s = 0; filtrar(e, hoje, Object.assign({}, f || {}, { tipo: 'C' })).forEach(function (l) { l.pagamentos.forEach(function (p) { if (p.data >= de && p.data <= ate) s += p.valor; }); }); return s;
  }
  function previstosPeriodo(e, hoje, de, ate, f) {
    var ls = filtrar(e, hoje, Object.assign({}, f || {}, { tipo: 'C', de: de, ate: ate }));
    return somaResto(ls.filter(function (l) { return l.vencimento >= hoje && !l.naoRecebido; }));
  }
  function totaisCreditos(e, hoje, f) {
    var m = mesDe(hoje), y = hoje.slice(0, 4);
    var P = [['hoje', hoje, hoje], ['semana', inicioSemana(hoje), fimSemana(hoje)], ['mes', inicioMes(m), fimMes(m)], ['ano', y + '-01-01', y + '-12-31']];
    var r = {}, p = {};
    P.forEach(function (x) { r[x[0]] = recebidosPeriodo(e, hoje, x[1], x[2], f); p[x[0]] = previstosPeriodo(e, hoje, x[1], x[2], f); });
    return { recebidos: r, previstos: p };
  }

  /* ---------- Comprometimento ---------- */
  function comprometimento(e, ym, hoje) {
    var de = inicioMes(ym), ate = fimMes(ym), modo = e.config.rendaBase || 'total';
    var cs = filtrar(e, hoje, { tipo: 'C' }), rec = 0, prevOrig = 0, restoPrev = 0;
    cs.forEach(function (l) {
      l.pagamentos.forEach(function (p) { if (p.data >= de && p.data <= ate) rec += p.valor; });
      if (l.foiPrevisto && l.vencimento >= de && l.vencimento <= ate) { prevOrig += l.valor; if (!l.naoRecebido) restoPrev += resto(l); }
    });
    var renda = modo === 'recebida' ? rec : modo === 'prevista' ? prevOrig : rec + restoPrev;
    var ds = filtrar(e, hoje, { tipo: 'D', de: de, ate: ate }), por = { fixa: 0, parcela: 0, outra: 0 };
    ds.forEach(function (l) { por[l.classe || 'outra'] = (por[l.classe || 'outra'] || 0) + l.valor; });
    var total = por.fixa + por.parcela + por.outra;
    var pct = renda > 0 ? Math.round(total * 1000 / renda) / 10 : null;
    var faixa = pct == null ? 'semrenda' : pct <= e.config.faixaSaudavel ? 'saudavel' : pct <= e.config.faixaAtencao ? 'atencao' : 'critico';
    return { mes: ym, renda: renda, modo: modo, recebida: rec, prevista: prevOrig, total: total, porClasse: por, pct: pct, faixa: faixa };
  }
  function comprometimentoSerie(e, ymFim, n, hoje) {
    var out = [], i; for (i = n - 1; i >= 0; i--) out.push(comprometimento(e, addMesISO(ymFim, -i), hoje));
    for (i = 1; i < out.length; i++) { out[i].varValor = out[i].total - out[i - 1].total; out[i].varPct = (out[i].pct != null && out[i - 1].pct != null) ? Math.round((out[i].pct - out[i - 1].pct) * 10) / 10 : null; }
    return out;
  }

  /* ---------- Alertas e resumo diário ---------- */
  function alertas(e, hoje) {
    var cfg = e.config, out = [], A = cfg.alertaDias, ds = filtrar(e, hoje, { tipo: 'D' }), cs = filtrar(e, hoje, { tipo: 'C' });
    var venc = ds.filter(function (l) { return resto(l) > 0 && l.vencimento < hoje; });
    if (venc.length) out.push({ k: 'vencidos', nivel: 'erro', t: venc.length + ' débito(s) vencido(s)', v: somaResto(venc), nav: { tela: 'lista', filtro: { tipo: 'D', situacao: 'vencido' } } });
    var prox = ds.filter(function (l) { return resto(l) > 0 && l.vencimento >= hoje && diffDias(l.vencimento, hoje) <= A; });
    if (prox.length) out.push({ k: 'proximos', nivel: 'aviso', t: prox.length + ' débito(s) vencem em até ' + A + ' dia(s)', v: somaResto(prox), nav: { tela: 'lista', filtro: { tipo: 'D', de: hoje, ate: addDias(hoje, A), situacao: '' } } });
    var rHoje = cs.filter(function (l) { return l.foiPrevisto && resto(l) > 0 && l.vencimento === hoje; });
    if (rHoje.length) out.push({ k: 'recHoje', nivel: 'info', t: rHoje.length + ' recebimento(s) previsto(s) para hoje', v: somaResto(rHoje), nav: { tela: 'lista', filtro: { tipo: 'C', de: hoje, ate: hoje } } });
    var nConf = cs.filter(function (l) { return l.foiPrevisto && resto(l) > 0 && l.vencimento < hoje && !l.naoRecebido; });
    if (nConf.length) out.push({ k: 'naoConf', nivel: 'aviso', t: nConf.length + ' recebimento(s) não confirmado(s)', v: somaResto(nConf), nav: { tela: 'lista', filtro: { tipo: 'C', situacao: 'pendente' } } });
    var inad = cs.filter(function (l) { return l.naoRecebido && l.vencimento <= hoje && resto(l) > 0; });
    if (inad.length) out.push({ k: 'inad', nivel: 'erro', t: inad.length + ' recebimento(s) inadimplido(s)', v: somaResto(inad), nav: { tela: 'lista', filtro: { tipo: 'C', situacao: 'inadimplido' } } });
    var pf = ds.filter(function (l) { return l.parcela && resto(l) > 0 && l.vencimento > hoje && l.vencimento <= addDias(hoje, 30); });
    if (pf.length) out.push({ k: 'parcelas', nivel: 'info', t: pf.length + ' parcela(s) a vencer nos próximos 30 dias', v: somaResto(pf), nav: { tela: 'lista', filtro: { tipo: 'D', de: addDias(hoje, 1), ate: addDias(hoje, 30) } } });
    var comp = comprometimento(e, mesDe(hoje), hoje);
    if (comp.faixa === 'critico' || comp.faixa === 'atencao') out.push({ k: 'comp', nivel: comp.faixa === 'critico' ? 'erro' : 'aviso', t: 'Renda comprometida em ' + String(comp.pct).replace('.', ',') + '% neste mês', nav: { tela: 'comprometimento' } });
    limitesMes(e, mesDe(hoje), hoje).forEach(function (L) {
      if (L.faixa === 'saudavel') return;
      out.push({ k: 'limite', nivel: L.faixa === 'critico' ? 'erro' : 'aviso', t: 'Limite de ' + L.nome + (L.faixa === 'critico' ? ' estourado (' : ' perto do fim (') + Math.round(L.pct) + '%)', v: L.comprometido,
        nav: { tela: 'lista', filtro: { tipo: 'D', categoriaId: L.categoriaId, de: inicioMes(mesDe(hoje)), ate: fimMes(mesDe(hoje)) } } });
    });
    var neg = primeiroNegativo(e, hoje, 90);
    if (neg) out.push({ k: 'negativo', nivel: 'erro', t: 'Saldo projetado negativo a partir de ' + brData(neg.data), v: neg.saldo, nav: { tela: 'fluxo', mes: mesDe(neg.data) } });
    return out;
  }
  function resumoDiario(e, hoje) {
    var ds = filtrar(e, hoje, { tipo: 'D' }), cs = filtrar(e, hoje, { tipo: 'C' }), s = saldos(e, hoje);
    var venceHoje = ds.filter(function (l) { return resto(l) > 0 && l.vencimento === hoje; });
    var aPagar = ds.filter(function (l) { return resto(l) > 0 && l.vencimento <= hoje; });
    var recPrev = cs.filter(function (l) { return l.foiPrevisto && resto(l) > 0 && l.vencimento === hoje && !l.naoRecebido; });
    return {
      venceHoje: venceHoje, venceHojeValor: somaResto(venceHoje), aPagar: aPagar, aPagarValor: somaResto(aPagar),
      recPrev: recPrev, recPrevValor: somaResto(recPrev), recebidoHoje: recebidosPeriodo(e, hoje, hoje, hoje),
      pagoHoje: ds.reduce(function (t, l) { return t + l.pagamentos.filter(function (p) { return p.data === hoje; }).reduce(function (a, p) { return a + p.valor; }, 0); }, 0),
      saldoRealizado: s.realizado, saldoProjetadoFimDoDia: s.projetadoFimDoDia
    };
  }

  /* ---------- Extrato ---------- */
  function extrato(e, hoje, f) {
    var idxF = indiceFaturas(e), cfg = e.config, linhas = [], f2 = Object.assign({}, f, { de: undefined, ate: undefined });
    var ls = filtrar(e, hoje, Object.assign({}, f2, { incluirCancelados: !!(f && f.situacao === 'cancelado') }));
    ls.forEach(function (l) {
      var sit = situacao(l, hoje, cfg), cat = '';
      var pags = l.pagamentos.filter(function (p) { return (!f.de || p.data >= f.de) && (!f.ate || p.data <= f.ate); });
      var r = resto(l), dentroVenc = (!f.de || l.vencimento >= f.de) && (!f.ate || l.vencimento <= f.ate);
      pags.forEach(function (p) { linhas.push({ id: l.id, data: p.data, descricao: l.descricao, categoriaId: l.categoriaId, origem: l.origem, valor: p.valor, tipo: l.tipo, sit: sit, estado: 'realizado', ref: l.vencimento, parcela: l.parcela }); });
      if (r > 0 && dentroVenc) linhas.push({ id: l.id, data: l.vencimento, descricao: l.descricao, categoriaId: l.categoriaId, origem: l.origem, valor: r, tipo: l.tipo, sit: sit, estado: l.tipo === 'D' ? 'pendente' : (l.vencimento < hoje ? 'pendente' : 'projetado'), ref: l.vencimento, parcela: l.parcela });
      if (!pags.length && r === 0 && l.cancelado && dentroVenc) linhas.push({ id: l.id, data: l.vencimento, descricao: l.descricao, categoriaId: l.categoriaId, origem: l.origem, valor: l.valor, tipo: l.tipo, sit: sit, estado: 'cancelado', ref: l.vencimento, parcela: l.parcela });
    });
    linhas.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
    var t = { entR: 0, saiR: 0, entP: 0, saiP: 0 };
    linhas.forEach(function (x) {
      if (x.estado === 'realizado') { if (x.tipo === 'C') t.entR += x.valor; else t.saiR += x.valor; }
      else if (x.estado !== 'cancelado') { if (x.tipo === 'C') t.entP += x.valor; else t.saiP += x.valor; }
    });
    t.resultadoReal = t.entR - t.saiR; t.resultadoProj = t.entR + t.entP - t.saiR - t.saiP;
    return { linhas: linhas, totais: t };
  }
  function csv(linhasFmt) {
    return '﻿' + linhasFmt.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n');
  }


  /* ---------- Fatura aberta: compras dentro da fatura do cartão (v1.4) ---------- */
  // A fatura continua sendo o valor bruto que conta nos saldos, no comprometimento e nos extratos.
  // Os itens só detalham de onde veio cada gasto; nunca somam de novo no saldo.
  function ehFatura(l) { return !!l && l.tipo === 'D' && l.tipoCartao === 'fatura'; }
  function itensAtivos(l) { return (l.itens || []).filter(function (i) { return !i.removido; }); }
  function comprasVinculadas(e, f) {
    return e.lancamentos.filter(function (x) {
      return x.tipo === 'D' && x.tipoCartao === 'compra' && !x.cancelado && x.cartaoId && x.cartaoId === f.cartaoId && mesDe(x.vencimento) === mesDe(f.vencimento);
    });
  }
  function baseFatura(l) { return l.valorOriginal != null ? l.valorOriginal : l.valor; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  // parcela no formato total/atual: 10/03 = 3ª de 10
  function rotuloParcela(p) { return p ? p2(p.total) + '/' + p2(p.n) : ''; }
  // mês em que o gasto conta para o limite: à vista e 1ª parcela no mês da compra; demais parcelas no mês em que são cobradas
  function mesGastoItem(it, f) { return (it.parcela && it.parcela.n > 1) ? mesDe(f.vencimento) : mesDe(it.data || f.vencimento); }
  function mesGastoCompra(x) { return (x.parcela && x.parcela.n > 1) ? mesDe(x.vencimento) : mesDe(x.dataCompra || x.vencimento); }

  function resumoFatura(e, id) {
    var l = achar(e, id); if (!ehFatura(l)) throw new Error('Este lançamento não é uma fatura de cartão.');
    var itens = itensAtivos(l), vinc = comprasVinculadas(e, l), base = baseFatura(l), cat = {};
    var somaItens = 0, somaVinc = 0;
    function acum(cid, v) { cat[cid || ''] = (cat[cid || ''] || 0) + v; }
    itens.forEach(function (i) { somaItens += i.valor; acum(i.tipoItem === 'saldoAnterior' ? '__saldo' : i.categoriaId, i.valor); });
    vinc.forEach(function (x) { somaVinc += x.valor; acum(x.categoriaId, x.valor); });
    var det = somaItens + somaVinc;
    return {
      fatura: l, base: base, itens: itens, vinculadas: vinc, somaItens: somaItens, somaVinc: somaVinc, detalhado: det,
      falta: Math.max(0, base - det), excede: Math.max(0, det - base), pct: base > 0 ? Math.min(100, Math.round(det * 1000 / base) / 10) : 0,
      pago: realizado(l), resto: resto(l),
      porCategoria: Object.keys(cat).map(function (k) { return { categoriaId: k, valor: cat[k] }; }).sort(function (a, b) { return b.valor - a.valor; })
    };
  }
  function montarItem(o, antigo) {
    var desc = String(o.descricao || '').trim(), valor = Math.round(o.valor), parcela = null;
    if (!desc) throw new Error('Informe de onde veio a compra (estabelecimento).');
    if (!(valor > 0)) throw new Error('Informe um valor maior que zero.');
    if (!valida(o.data)) throw new Error('Informe a data da compra (dd/mm/aaaa).');
    if (o.parcelaTotal) {
      var t = parseInt(o.parcelaTotal, 10), n = parseInt(o.parcelaAtual || 1, 10);
      if (!(t >= 2 && t <= 99)) throw new Error('O total de parcelas deve ficar entre 2 e 99.');
      if (!(n >= 1 && n <= t)) throw new Error('A parcela atual deve estar entre 1 e ' + t + '.');
      parcela = { n: n, total: t };
    }
    return { id: antigo ? antigo.id : uid('i'), data: o.data, descricao: desc, categoriaId: o.categoriaId || '', valor: valor, parcela: parcela,
      obs: String(o.obs || '').trim(), tipoItem: (antigo && antigo.tipoItem) || o.tipoItem || '', removido: false, criadoEm: antigo ? antigo.criadoEm : new Date().toISOString() };
  }
  function faturaAberta(e, id) {
    var l = achar(e, id); if (!ehFatura(l)) throw new Error('Só faturas de cartão aceitam compras detalhadas.');
    if (l.cancelado) throw new Error('Esta fatura está cancelada.');
    l.itens = l.itens || []; return l;
  }
  function adicionarItem(e, faturaId, o) {
    var l = faturaAberta(e, faturaId), it = montarItem(o); l.itens.push(it);
    hist(l, 'compra adicionada', it.descricao + ' · ' + brl(it.valor)); return it;
  }
  function editarItem(e, faturaId, itemId, o) {
    var l = faturaAberta(e, faturaId), i = l.itens.findIndex(function (x) { return x.id === itemId && !x.removido; });
    if (i < 0) throw new Error('Compra não encontrada.');
    var novo = montarItem(o, l.itens[i]); l.itens[i] = novo; hist(l, 'compra editada', novo.descricao + ' · ' + brl(novo.valor)); return novo;
  }
  function removerItem(e, faturaId, itemId) {
    var l = faturaAberta(e, faturaId), it = l.itens.filter(function (x) { return x.id === itemId && !x.removido; })[0];
    if (!it) throw new Error('Compra não encontrada.');
    it.removido = true; hist(l, 'compra removida', it.descricao + ' · ' + brl(it.valor)); return it;
  }

  // Pagamento parcial da fatura: o restante pode ficar pendente ou ser rolado para a próxima fatura (com juros/encargos opcionais)
  function rolarSaldo(e, id, o, hoje) {
    var l = faturaAberta(e, id), saldo = resto(l);
    if (saldo <= 0) throw new Error('Esta fatura não tem saldo a rolar.');
    if (!l.pagamentos.length) throw new Error('Registre antes o pagamento parcial. Se não pagou nada, use "Adiar".');
    if (!valida(o.vencimento) || o.vencimento <= l.vencimento) throw new Error('O novo vencimento deve ser depois do vencimento desta fatura.');
    var enc = Math.round(o.encargos || 0); if (enc < 0) throw new Error('Os encargos não podem ser negativos.');
    var nome = l.descricao;
    var itSaldo = { id: uid('i'), data: hoje, descricao: 'Saldo da fatura de ' + brData(l.vencimento), categoriaId: '', valor: saldo, parcela: null, obs: '', tipoItem: 'saldoAnterior', removido: false, criadoEm: new Date().toISOString() };
    var itEnc = enc > 0 ? { id: uid('i'), data: hoje, descricao: 'Juros e encargos do rotativo', categoriaId: 'cd_juros', valor: enc, parcela: null, obs: '', tipoItem: '', removido: false, criadoEm: new Date().toISOString() } : null;
    var dest = e.lancamentos.filter(function (x) { return x.id !== l.id && ehFatura(x) && !x.cancelado && !x.baixado && x.cartaoId === l.cartaoId && mesDe(x.vencimento) === mesDe(o.vencimento); })[0];
    if (dest) {
      dest.itens = dest.itens || []; dest.itens.push(itSaldo); if (itEnc) dest.itens.push(itEnc);
      hist(dest, 'saldo rolado', brl(saldo + enc) + ' vindos da fatura de ' + brData(l.vencimento));
      dest.valor += saldo + enc;
    } else {
      dest = novoLanc('D', { descricao: nome, categoriaId: l.categoriaId, localizacaoId: l.localizacaoId, cartaoId: l.cartaoId, instituicaoId: l.instituicaoId, tipoCartao: 'fatura',
        classe: l.classe, valor: saldo + enc, vencimento: o.vencimento, obs: 'Inclui saldo rolado da fatura de ' + brData(l.vencimento) });
      dest.itens = [itSaldo].concat(itEnc ? [itEnc] : []);
      adicionar(e, dest, true);
    }
    if (l.valorOriginal == null) l.valorOriginal = l.valor;
    l.valor = realizado(l); l.baixado = true; l.roladoPara = dest.id;
    hist(l, 'saldo rolado', brl(saldo) + ' → fatura de ' + brData(dest.vencimento) + (enc ? ' (+ ' + brl(enc) + ' de encargos)' : ''));
    return dest;
  }

  /* ---------- Gasto por categoria no mês (v1.4: pelo mês da compra) ---------- */
  function gastosPorCategoriaMes(e, ym) {
    var out = {}, usadas = {}, idxF = indiceFaturas(e);
    function add(cid, v, pago) { var o = out[cid] = out[cid] || { valor: 0, pago: 0 }; o.valor += v; o.pago += pago; }
    e.lancamentos.forEach(function (l) {
      if (l.tipo !== 'D' || l.cancelado) return;
      if (ehFatura(l)) {
        var base = baseFatura(l), ratio = base > 0 ? Math.min(1, realizado(l) / base) : 0, cob = 0;
        itensAtivos(l).forEach(function (it) { cob += it.valor; if (it.tipoItem !== 'saldoAnterior' && mesGastoItem(it, l) === ym) add(it.categoriaId, it.valor, Math.round(it.valor * ratio)); });
        var chave = l.cartaoId + '|' + mesDe(l.vencimento);
        if (l.cartaoId && !usadas[chave]) { usadas[chave] = 1; comprasVinculadas(e, l).forEach(function (x) { cob += x.valor; if (mesGastoCompra(x) === ym) add(x.categoriaId, x.valor, Math.min(realizado(x), x.valor)); }); }
        if (mesDe(l.vencimento) === ym) { var rem = Math.max(0, base - cob); if (rem > 0) add(l.categoriaId, rem, Math.round(rem * ratio)); }
        return;
      }
      if (l.tipoCartao === 'compra' && l.cartaoId) {
        if (!contabiliza(l, idxF)) return; // já contada dentro da fatura
        if (mesGastoCompra(l) === ym) add(l.categoriaId, l.valor, Math.min(realizado(l), l.valor));
        return;
      }
      if (mesDe(l.vencimento) === ym) add(l.categoriaId, l.valor, Math.min(realizado(l), l.valor));
    });
    return out;
  }

  /* ---------- Limite de gasto por categoria (v1.1) ---------- */
  var LIMITE_ALERTA = 80; // % do limite a partir do qual a categoria fica em atenção
  function limitesMes(e, ym, hoje) {
    var lim = e.config.limites || {}, out = [], G = gastosPorCategoriaMes(e, ym);
    Object.keys(lim).forEach(function (cid) {
      var limite = lim[cid]; if (!(limite > 0)) return;
      var cat = e.cadastros.categoriasDebito.filter(function (c) { return c.id === cid; })[0]; if (!cat) return;
      var g = G[cid] || { valor: 0, pago: 0 }, comprometido = g.valor, pago = g.pago, pct = comprometido / limite * 100;
      out.push({ categoriaId: cid, nome: cat.nome, limite: limite, comprometido: comprometido, pago: pago, restante: limite - comprometido, pct: pct,
        faixa: pct > 100 ? 'critico' : pct >= LIMITE_ALERTA ? 'atencao' : 'saudavel' });
    });
    out.sort(function (a, b) { return b.pct - a.pct; });
    return out;
  }
  function definirLimite(e, categoriaId, centavos) {
    e.config.limites = e.config.limites || {};
    if (centavos > 0) e.config.limites[categoriaId] = Math.round(centavos); else delete e.config.limites[categoriaId];
  }

  /* ---------- Importação de extrato bancário (OFX / CSV) (v1.1) ---------- */
  var PALAVRAS_GENERICAS = { pix: 1, compra: 1, pagamento: 1, pagto: 1, transferencia: 1, transf: 1, debito: 1, credito: 1, saque: 1, tarifa: 1, recebido: 1, recebida: 1, enviado: 1, enviada: 1, cartao: 1, boleto: 1, deposito: 1, debit: 1, ted: 1, doc: 1, fatura: 1, estorno: 1, lancamento: 1, conta: 1 };
  function semAcento(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function tokenChave(desc) {
    var ts = semAcento(desc).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/);
    for (var i = 0; i < ts.length; i++) if (ts[i].length >= 4 && !/^\d+$/.test(ts[i]) && !PALAVRAS_GENERICAS[ts[i]]) return ts[i];
    return '';
  }
  function hashTxt(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }

  // aceita "1.234,56", "1234.56", "-45,90", "(45,90)", "45,90-", "R$ 10,00", "45,90 D". pontoDec: o ponto é sempre decimal (OFX)
  function numCents(txt, pontoDec) {
    var t = String(txt == null ? '' : txt).trim(), neg = false, m; if (!t) return null;
    if ((m = /^\((.*)\)$/.exec(t))) { neg = true; t = m[1]; }
    if ((m = /^(.*?)\s*([DC])$/i.exec(t)) && /\d/.test(m[1])) { if (m[2].toUpperCase() === 'D') neg = true; t = m[1]; }
    if (/-\s*$/.test(t)) { neg = true; t = t.replace(/-\s*$/, ''); }
    if (/^\s*-/.test(t)) { neg = true; t = t.replace(/^\s*-\s*/, ''); }
    t = t.replace(/^\+/, '').replace(/R\$|\s/g, '');
    if (!/^\d[\d.,]*$/.test(t)) return null;
    var c = t.lastIndexOf(','), p = t.lastIndexOf('.'), dec = '';
    if (c > -1 && p > -1) dec = c > p ? ',' : '.';
    else if (c > -1) dec = (!pontoDec && t.length - c - 1 === 3 && t.indexOf(',') === c) ? '' : ',';
    else if (p > -1) dec = (pontoDec || t.length - p - 1 !== 3 || t.indexOf('.') !== p) ? '.' : '';
    var inteiro = t, frac = '';
    if (dec) { var i = t.lastIndexOf(dec); inteiro = t.slice(0, i); frac = t.slice(i + 1); }
    inteiro = inteiro.replace(/[.,]/g, '') || '0';
    var d3 = (frac + '000').slice(0, 3), cents = parseInt(inteiro, 10) * 100 + parseInt(d3.slice(0, 2), 10) + (+d3[2] >= 5 ? 1 : 0);
    if (!isFinite(cents)) return null;
    return neg ? -cents : cents;
  }
  function dataExtrato(txt) {
    var t = String(txt || '').trim(), m, y, mo, d;
    if ((m = /^(\d{4})(\d{2})(\d{2})/.exec(t)) && !/[\/.-]/.test(t.slice(0, 8))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2}|\d{4})\b/.exec(t))) { d = +m[1]; mo = +m[2]; y = +m[3]; if (y < 100) y += 2000; }
    else return '';
    var s = iso(y, mo, d); return valida(s) ? s : '';
  }
  function decodeEnt(s) { return String(s).replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&apos;/gi, "'"); }

  function lerOFX(txt) {
    var itens = [], ignoradas = 0, mc = /<ACCTID>\s*([^<\r\n]*)/i.exec(txt), conta = mc ? mc[1].trim() : '';
    txt.split(/<STMTTRN>/i).slice(1).forEach(function (b) {
      b = b.split(/<\/STMTTRN>/i)[0];
      var tag = function (n) { var m = new RegExp('<' + n + '>\\s*([^<\\r\\n]*)', 'i').exec(b); return m ? decodeEnt(m[1]).trim() : ''; };
      var data = dataExtrato(tag('DTPOSTED')), valor = numCents(tag('TRNAMT'), true), fit = tag('FITID');
      if (!data || valor == null || valor === 0) { ignoradas++; return; }
      var desc = (tag('MEMO') || tag('NAME') || 'Movimento do extrato').replace(/\s+/g, ' ');
      itens.push({ data: data, valor: valor, descricao: desc, chave: 'ofx:' + conta + ':' + (fit || hashTxt(data + '|' + valor + '|' + desc)) });
    });
    return { formato: 'ofx', itens: itens, ignoradas: ignoradas };
  }

  function linhasCSV(txt, sep) {
    var rows = [], row = [], cel = '', q = false;
    for (var i = 0; i < txt.length; i++) {
      var ch = txt[i];
      if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cel += '"'; i++; } else q = false; } else cel += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { row.push(cel); cel = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; row.push(cel); cel = ''; if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row); row = []; }
      else cel += ch;
    }
    row.push(cel); if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row);
    return rows;
  }
  function detectarSep(txt) {
    var amostra = txt.split(/\r?\n/).filter(function (l) { return l.trim(); }).slice(0, 12).join('\n'), melhor = ';', n = -1;
    [';', '\t', ','].forEach(function (s) { var c = linhasCSV(amostra, s).reduce(function (a, r) { return a + (r.length > 1 ? r.length : 0); }, 0); if (c > n) { n = c; melhor = s; } });
    return melhor;
  }
  function lerCSV(txt, opc) {
    txt = txt.replace(/^﻿/, ''); var rows = linhasCSV(txt, detectarSep(txt)), norm = function (s) { return semAcento(s).toLowerCase().trim(); };
    var hi = -1, col = { data: -1, desc: -1, valor: -1, deb: -1, cred: -1, tipo: -1 }, i, j;
    for (i = 0; i < Math.min(rows.length, 40) && hi < 0; i++) {
      var h = rows[i].map(norm);
      var d = h.findIndex(function (c) { return /^(data|date|dt\b|dia\b)|^data /.test(c); });
      var v = h.findIndex(function (c) { return /^(valor|value|amount|montante|quantia)/.test(c) || /^(debito|credito|entrada|saida)/.test(c) || /^(debitos|creditos)/.test(c); });
      if (d > -1 && v > -1) { hi = i; col.data = d; h.forEach(function (c, k) {
        if (col.valor < 0 && /^(valor|value|amount|montante|quantia)/.test(c) && !/saldo/.test(c)) col.valor = k;
        else if (col.deb < 0 && /^(debito|debitos|saida|saidas|saque)/.test(c)) col.deb = k;
        else if (col.cred < 0 && /^(credito|creditos|entrada|entradas|deposito)/.test(c)) col.cred = k;
        else if (col.tipo < 0 && /^(tipo|natureza|d\/c|dc)$/.test(c)) col.tipo = k;
        else if (col.desc < 0 && /descri|historico|lancamento|memo|estabelecimento|detalhe|title|titulo|nome/.test(c) && k !== d) col.desc = k; }); }
    }
    var corpo, itens = [], ignoradas = 0, vistos = {};
    if (hi < 0) { // sem cabeçalho: acha data, valor e o texto mais longo
      var ex = rows.find(function (r) { return r.some(function (c) { return dataExtrato(c); }); }) || [];
      col.data = ex.findIndex(function (c) { return dataExtrato(c); });
      ex.forEach(function (c, k) { if (k !== col.data && col.valor < 0 && false) return; });
      for (j = ex.length - 1; j >= 0; j--) if (j !== col.data && numCents(ex[j]) != null && /\d/.test(ex[j]) && /[,.]\d{1,2}\s*[DC-]?$|^-?\d+$/.test(ex[j].trim())) { col.valor = j; break; }
      var mx = -1; ex.forEach(function (c, k) { if (k !== col.data && k !== col.valor && c.length > mx && numCents(c) == null) { mx = c.length; col.desc = k; } });
      corpo = rows;
    } else corpo = rows.slice(hi + 1);
    if (col.data < 0 || (col.valor < 0 && col.deb < 0 && col.cred < 0)) throw new Error('Não encontrei as colunas de data e valor neste CSV. Confira se o arquivo é um extrato com cabeçalho (Data, Descrição, Valor).');
    corpo.forEach(function (r) {
      var data = dataExtrato(r[col.data]), valor = null;
      if (col.valor > -1) { valor = numCents(r[col.valor]); if (valor != null && col.tipo > -1 && /^d/i.test(norm(r[col.tipo])) && valor > 0) valor = -valor; }
      else { var dd = col.deb > -1 ? numCents(r[col.deb]) : null, cc = col.cred > -1 ? numCents(r[col.cred]) : null; valor = (cc ? Math.abs(cc) : 0) - (dd ? Math.abs(dd) : 0); }
      if (!data || valor == null || valor === 0) { ignoradas++; return; }
      if (opc && opc.inverter) valor = -valor;
      var desc = String(col.desc > -1 ? r[col.desc] : '').replace(/\s+/g, ' ').trim() || 'Movimento do extrato';
      var base = data + '|' + valor + '|' + normTxt(desc); vistos[base] = (vistos[base] || 0) + 1;
      itens.push({ data: data, valor: valor, descricao: desc, chave: 'csv:' + hashTxt(base) + '#' + vistos[base] });
    });
    return { formato: 'csv', itens: itens, ignoradas: ignoradas };
  }
  function lerExtrato(txt, opc) {
    txt = String(txt || ''); if (!txt.trim()) throw new Error('O arquivo está vazio.');
    var r = /<OFX>|<STMTTRN>/i.test(txt) ? lerOFX(txt) : lerCSV(txt, opc);
    if (r.formato === 'ofx' && opc && opc.inverter) r.itens.forEach(function (it) { it.valor = -it.valor; });
    if (!r.itens.length) throw new Error('Não encontrei movimentos neste arquivo.');
    r.itens.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
    return r;
  }

  function similar(a, b) {
    var ta = semAcento(a).toLowerCase().split(/[^a-z0-9]+/).filter(function (x) { return x.length >= 4 && !PALAVRAS_GENERICAS[x]; }), tb = semAcento(b).toLowerCase();
    return ta.some(function (x) { return tb.indexOf(x) > -1; });
  }
  function sugerirCategoria(e, tipo, descricao) {
    var k = tokenChave(descricao), regras = e.regras || {};
    if (k && regras[tipo + ':' + k]) return regras[tipo + ':' + k];
    var lista = e.lancamentos.filter(function (l) { return l.tipo === tipo && l.categoriaId && !l.cancelado; });
    for (var i = lista.length - 1; i >= 0 && k; i--) if (semAcento(lista[i].descricao + ' ' + lista[i].origem).toLowerCase().indexOf(k) > -1) return lista[i].categoriaId;
    return tipo === 'D' ? 'cd_outras' : 'cc_out';
  }
  // classifica cada movimento: jaImportado | conciliar (sugestão) | possivelDuplicata | novo
  function analisarExtrato(e, itens, hoje) {
    var imp = e.importados || {}, idx = indiceFaturas(e), usados = {};
    return itens.map(function (it) {
      var tipo = it.valor < 0 ? 'D' : 'C', abs = Math.abs(it.valor);
      var r = { item: it, tipo: tipo, estado: 'novo', acao: 'novo', candidatos: [], lancId: '', categoriaId: sugerirCategoria(e, tipo, it.descricao), aviso: '' };
      if (imp[it.chave]) { r.estado = 'jaImportado'; r.acao = 'ignorar'; r.aviso = 'Já importado antes'; return r; }
      if (it.data > hoje) { r.estado = 'futuro'; r.acao = 'ignorar'; r.aviso = 'Data futura: o app só registra o que já aconteceu'; return r; }
      var janela = tipo === 'D' ? 10 : 15;
      var cands = e.lancamentos.filter(function (l) {
        return l.tipo === tipo && !l.cancelado && resto(l) > 0 && !usados[l.id] && contabiliza(l, idx) && Math.abs(diffDias(l.vencimento, it.data)) <= janela && (resto(l) === abs || l.valor === abs || Math.abs(resto(l) - abs) <= Math.max(100, abs * 0.02));
      }).map(function (l) {
        var exato = resto(l) === abs || l.valor === abs, dist = Math.abs(diffDias(l.vencimento, it.data)), txt = similar(it.descricao, l.descricao + ' ' + l.origem);
        return { id: l.id, descricao: l.descricao, vencimento: l.vencimento, valor: resto(l), exato: exato, dist: dist, txt: txt, ponto: (exato ? 100 : 0) + (txt ? 20 : 0) - dist };
      }).sort(function (a, b) { return b.ponto - a.ponto; }).slice(0, 4);
      r.candidatos = cands;
      if (cands.length && cands[0].exato && (cands[0].dist <= 5 || cands[0].txt)) { r.estado = 'conciliar'; r.acao = 'conciliar'; r.lancId = cands[0].id; usados[cands[0].id] = 1; }
      else if (cands.length) { r.estado = 'conciliarIncerto'; r.acao = 'novo'; r.aviso = 'Há lançamentos parecidos em aberto: confira se algum é este'; }
      if (r.estado === 'novo' || r.estado === 'conciliarIncerto') {
        var dup = e.lancamentos.filter(function (l) { return l.tipo === tipo && !l.cancelado && l.pagamentos.some(function (p) { return p.data === it.data && p.valor === abs; }); })[0];
        if (dup) { r.estado = 'possivelDuplicata'; r.acao = 'ignorar'; r.aviso = 'Já existe ' + (tipo === 'D' ? 'um pagamento' : 'um recebimento') + ' igual neste dia (' + dup.descricao + ')'; }
      }
      if (r.acao !== 'ignorar' && it.data < e.config.dataSaldoInicial) { r.aviso = (r.aviso ? r.aviso + '. ' : '') + 'Anterior à data de referência do saldo: o saldo passa a contar desde esta data'; }
      return r;
    });
  }
  // decisoes: [{ item, acao: 'conciliar'|'novo'|'ignorar', lancId, categoriaId }]
  function aplicarExtrato(e, decisoes, hoje) {
    e.importados = e.importados || {}; e.regras = e.regras || {};
    var res = { conciliados: 0, novos: 0, ignorados: 0, transferencias: 0 };
    decisoes.forEach(function (d) {
      var it = d.item; if (!it || e.importados[it.chave]) return;
      var tipo = it.valor < 0 ? 'D' : 'C', abs = Math.abs(it.valor);
      if (d.acao === 'ignorar') { e.importados[it.chave] = 'ignorado'; res.ignorados++; return; }
      if (it.data > hoje) throw new Error('Movimento com data futura não pode ser importado.');
      if (d.acao === 'transferir') {
        if (!d.contaId || !d.contraId) throw new Error('Para transferir, informe a conta deste extrato e a outra conta.');
        var par = tipo === 'D' ? { origemId: d.contaId, destinoId: d.contraId } : { origemId: d.contraId, destinoId: d.contaId };
        var ja = transferenciaIgual(e, { data: it.data, valor: abs, origemId: par.origemId, destinoId: par.destinoId });
        if (ja) { e.importados[it.chave] = ja.id; res.transferencias++; return; }
        var tr = transferir(e, { data: it.data, valor: abs, origemId: par.origemId, destinoId: par.destinoId, obs: 'Importado do extrato: ' + it.descricao, extratoId: it.chave }, hoje);
        e.importados[it.chave] = tr.id; res.transferencias++; return;
      }
      if (d.acao === 'conciliar') {
        var l = achar(e, d.lancId); if (!l || l.tipo !== tipo) throw new Error('Escolha o lançamento que corresponde a "' + it.descricao + '".');
        registrarPagamento(e, l.id, { data: it.data, valor: abs, quitar: abs >= resto(l), obs: 'Conciliado com o extrato' }, hoje);
        l.pagamentos[l.pagamentos.length - 1].extratoId = it.chave; if (d.contaId && !l.instituicaoId && !l.cartaoId) l.instituicaoId = d.contaId; e.importados[it.chave] = l.id; res.conciliados++; return;
      }
      var cid = d.categoriaId || (tipo === 'D' ? 'cd_outras' : 'cc_out'), id;
      if (tipo === 'D') {
        var cat = e.cadastros.categoriasDebito.filter(function (c) { return c.id === cid; })[0];
        var cr = criarDebito(e, { categoriaId: cid, descricao: it.descricao, valor: abs, vencimento: it.data, classe: cat ? cat.classe : 'outra', permitirDup: true, instituicaoId: d.contaId || '', obs: 'Importado do extrato bancário', origemExterna: { app: 'extrato', id: it.chave } }, hoje);
        registrarPagamento(e, cr[0].id, { data: it.data, valor: abs, quitar: true }, hoje); cr[0].pagamentos[0].extratoId = it.chave; id = cr[0].id;
      } else {
        var cc = criarCredito(e, { categoriaId: cid, descricao: it.descricao, origem: it.descricao.slice(0, 60), valor: abs, vencimento: it.data, jaRecebido: true, dataRecebimento: it.data, permitirDup: true, instituicaoId: d.contaId || '', obs: 'Importado do extrato bancário', origemExterna: { app: 'extrato', id: it.chave } }, hoje);
        cc[0].pagamentos[0].extratoId = it.chave; id = cc[0].id;
      }
      e.importados[it.chave] = id; res.novos++;
      var k = tokenChave(it.descricao); if (k) e.regras[tipo + ':' + k] = cid;
    });
    return res;
  }

  /* ---------- Contas e transferências (v1.3) ---------- */
  function nomeInst(e, id) { var r = (e.cadastros.instituicoes || []).filter(function (i) { return i.id === id; })[0]; return r ? r.nome : ''; }
  function instExiste(e, id) { return !!nomeInst(e, id); }
  // Transferência entre contas próprias: não é entrada nem saída (não entra em extratos, totais, limites nem comprometimento);
  // só muda o saldo de cada conta. A taxa, se houver, vira uma despesa de verdade (débito já pago, na conta de origem).
  function transferir(e, o, hoje) {
    if (!instExiste(e, o.origemId) || !instExiste(e, o.destinoId)) throw new Error('Escolha a conta de origem e a de destino.');
    if (o.origemId === o.destinoId) throw new Error('A conta de origem e a de destino precisam ser diferentes.');
    var valor = Math.round(o.valor), taxa = Math.round(o.taxa || 0);
    if (!(valor > 0)) throw new Error('Informe o valor da transferência.');
    if (taxa < 0) throw new Error('A taxa não pode ser negativa.');
    if (!valida(o.data)) throw new Error('Data inválida.');
    if (o.data > hoje) throw new Error('A data da transferência não pode ser futura.');
    e.transferencias = e.transferencias || [];
    var t = { id: uid('t'), data: o.data, origemId: o.origemId, destinoId: o.destinoId, valor: valor, taxa: taxa, obs: String(o.obs || '').trim(), taxaLancId: '', cancelada: false, criadoEm: new Date().toISOString() };
    if (o.extratoId) t.extratoId = o.extratoId;
    if (taxa > 0) {
      var cr = criarDebito(e, { categoriaId: 'cd_tar', descricao: 'Taxa de transferência ' + nomeInst(e, o.origemId) + ' → ' + nomeInst(e, o.destinoId), valor: taxa, vencimento: o.data, classe: 'outra', instituicaoId: o.origemId, permitirDup: true, obs: 'Taxa de uma transferência entre contas' }, hoje);
      registrarPagamento(e, cr[0].id, { data: o.data, valor: taxa, quitar: true }, hoje);
      cr[0].transferenciaId = t.id; t.taxaLancId = cr[0].id;
    }
    e.transferencias.push(t); return t;
  }
  function transferenciaIgual(e, o) {
    return (e.transferencias || []).filter(function (t) { return !t.cancelada && t.data === o.data && t.origemId === o.origemId && t.destinoId === o.destinoId && t.valor === Math.round(o.valor); })[0] || null;
  }
  function cancelarTransferencia(e, id) {
    var t = (e.transferencias || []).filter(function (x) { return x.id === id; })[0]; if (!t) throw new Error('Transferência não encontrada.');
    if (t.cancelada) return t;
    t.cancelada = true;
    if (t.taxaLancId && achar(e, t.taxaLancId)) cancelar(e, t.taxaLancId, 'Transferência cancelada');
    return t;
  }
  // Saldo de cada conta + "sem conta definida" (saldo geral e lançamentos sem instituição). A soma sempre fecha com o saldo total.
  function saldosContas(e, hoje) {
    var m = {}, lista = [], sem = { id: '', nome: 'Sem conta definida', inicial: e.config.saldoInicial, entradas: 0, saidas: 0, transfIn: 0, transfOut: 0, ajustes: 0, qtd: 0 };
    (e.cadastros.instituicoes || []).forEach(function (i) {
      var c = { id: i.id, nome: i.nome, inicial: i.saldoInicial || 0, entradas: 0, saidas: 0, transfIn: 0, transfOut: 0, ajustes: 0, qtd: 0 }; m[i.id] = c; lista.push(c);
    });
    e.lancamentos.forEach(function (l) {
      if (l.cancelado) return;
      var c = m[l.instituicaoId] || sem;
      l.pagamentos.forEach(function (p) { if (p.data > hoje) return; c.qtd++; if (l.tipo === 'C') c.entradas += p.valor; else c.saidas += p.valor; });
    });
    (e.transferencias || []).forEach(function (t) {
      if (t.cancelada || t.data > hoje) return;
      if (m[t.origemId]) { m[t.origemId].transfOut += t.valor; m[t.origemId].qtd++; }
      if (m[t.destinoId]) { m[t.destinoId].transfIn += t.valor; m[t.destinoId].qtd++; }
    });
    (e.ajustes || []).forEach(function (a) { if (a.data <= hoje) sem.ajustes += a.valor; });
    var tot = 0;
    lista.concat([sem]).forEach(function (c) { c.saldo = c.inicial + c.entradas - c.saidas + c.transfIn - c.transfOut + c.ajustes; tot += c.saldo; });
    sem.mostrar = !!(sem.qtd || sem.ajustes || sem.inicial) && lista.length > 0;
    return { contas: lista, sem: sem, total: tot };
  }
  // Extrato de uma conta: lançamentos pagos/recebidos nela + transferências, com saldo corrido
  function extratoConta(e, instId, hoje) {
    var ls = [], c = (e.cadastros.instituicoes || []).filter(function (i) { return i.id === instId; })[0], ini = c ? (c.saldoInicial || 0) : (instId ? 0 : e.config.saldoInicial);
    e.lancamentos.forEach(function (l) {
      if (l.cancelado || (l.instituicaoId || '') !== (instId || '')) return;
      l.pagamentos.forEach(function (p) { if (p.data <= hoje) ls.push({ data: p.data, descricao: l.descricao, valor: l.tipo === 'C' ? p.valor : -p.valor, tipo: l.tipo, lancId: l.id }); });
    });
    (e.transferencias || []).forEach(function (t) {
      if (t.cancelada || t.data > hoje) return;
      if (t.origemId === instId) ls.push({ data: t.data, descricao: 'Transferência para ' + nomeInst(e, t.destinoId), valor: -t.valor, tipo: 'T', transfId: t.id });
      if (t.destinoId === instId) ls.push({ data: t.data, descricao: 'Transferência de ' + nomeInst(e, t.origemId), valor: t.valor, tipo: 'T', transfId: t.id });
    });
    if (!instId) (e.ajustes || []).forEach(function (a) { if (a.data <= hoje) ls.push({ data: a.data, descricao: 'Ajuste de saldo', valor: a.valor, tipo: 'A' }); });
    ls.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
    var s = ini; ls.forEach(function (x) { s += x.valor; x.saldo = s; });
    return { inicial: ini, linhas: ls, saldo: s };
  }

  /* ---------- Backup ---------- */
  function exportar(e) {
    return JSON.stringify({ app: 'fenix-fluxo-de-caixa', versaoEsquema: VERSAO_ESQUEMA, exportadoEm: new Date().toISOString(), dados: e }, null, 2);
  }
  function importar(txt) {
    var o; try { o = JSON.parse(txt); } catch (x) { throw new Error('Arquivo inválido (não é JSON).'); }
    if (!o || (o.app !== 'fenix-fluxo-de-caixa' && o.app !== 'fenix-controle-financeiro') || !o.dados) throw new Error('Este arquivo não é um backup do Fênix Fluxo de Caixa.');
    o.dados.versaoEsquema = o.versaoEsquema || o.dados.versaoEsquema || 1;
    return migrar(o.dados);
  }

  return {
    VERSAO_ESQUEMA: VERSAO_ESQUEMA, brl: brl, parseBRL: parseBRL, mascaraMoeda: mascaraMoeda, dividir: dividir,
    valida: valida, bissexto: bissexto, diasNoMes: diasNoMes, addDias: addDias, diffDias: diffDias, addMeses: addMeses, mesDe: mesDe, addMesISO: addMesISO,
    inicioMes: inicioMes, fimMes: fimMes, inicioSemana: inicioSemana, fimSemana: fimSemana, diaSemana: diaSemana, brData: brData, brDataParse: brDataParse, nomeMes: nomeMes, hojeLocal: hojeLocal, MESES: MESES,
    gerarParcelas: gerarParcelas, ocorrencias: ocorrencias, estadoNovo: estadoNovo, migrar: migrar, achar: achar, uid: uid,
    criarDebito: criarDebito, criarCredito: criarCredito, gerarRecorrencias: gerarRecorrencias, encerrarRecorrencia: encerrarRecorrencia, alterarValorRecorrencia: alterarValorRecorrencia,
    registrarPagamento: registrarPagamento, transferir: transferir, cancelarTransferencia: cancelarTransferencia, transferenciaIgual: transferenciaIgual, saldosContas: saldosContas, extratoConta: extratoConta, saldoInicialTotal: saldoInicialTotal, adiar: adiar, marcarNaoRecebido: marcarNaoRecebido, novaPrevisao: novaPrevisao, cancelar: cancelar, reabrir: reabrir, editar: editar,
    ajustarSaldo: ajustarSaldo, definirSaldoInicial: definirSaldoInicial, realizado: realizado, resto: resto, ultimaData: ultimaData, situacao: situacao, vencido: vencido,
    contabiliza: contabiliza, indiceFaturas: indiceFaturas, acharDup: acharDup, serieDiaria: serieDiaria, saldos: saldos, saldoRealizadoEm: saldoRealizadoEm,
    calendarioMes: calendarioMes, primeiroNegativo: primeiroNegativo, filtrar: filtrar, totaisDebitos: totaisDebitos, resumoDebitosMes: resumoDebitosMes,
    resumoCreditosMes: resumoCreditosMes, totaisCreditos: totaisCreditos, comprometimento: comprometimento, comprometimentoSerie: comprometimentoSerie,
    alertas: alertas, resumoDiario: resumoDiario, extrato: extrato, csv: csv, exportar: exportar, importar: importar, novoLanc: novoLanc, adicionar: adicionar,
    ehFatura: ehFatura, itensAtivos: itensAtivos, comprasVinculadas: comprasVinculadas, resumoFatura: resumoFatura, adicionarItem: adicionarItem, editarItem: editarItem, removerItem: removerItem,
    criarAcordo: criarAcordo, parcelasAcordo: parcelasAcordo, resumoAcordo: resumoAcordo, resumoAcordos: resumoAcordos, cancelarAcordo: cancelarAcordo, reabrirAcordo: reabrirAcordo,
    rolarSaldo: rolarSaldo, mediaRecebidosIrmaos: mediaRecebidosIrmaos, rotuloParcela: rotuloParcela, gastosPorCategoriaMes: gastosPorCategoriaMes,
    limitesMes: limitesMes, definirLimite: definirLimite, numCents: numCents, dataExtrato: dataExtrato, lerExtrato: lerExtrato, analisarExtrato: analisarExtrato, aplicarExtrato: aplicarExtrato, sugerirCategoria: sugerirCategoria
  };
});

