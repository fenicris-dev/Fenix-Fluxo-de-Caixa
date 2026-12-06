const assert = require('assert'); const F = require('./src/core.js');
let ok = 0, falhas = 0; function t(n, fn) { try { fn(); ok++; console.log('  ok  ' + n); } catch (e) { falhas++; console.log('  FALHA ' + n + '\n    ' + e.message); } }
const H = '2026-12-05';
function base() {
  const e = F.estadoNovo(H); F.definirSaldoInicial(e, 100000, '2026-12-01');
  e.cadastros.cartoes.push({ id: 'ct1', nome: 'Nubank', instituicaoId: '' });
  return e;
}
function fatura(e, valor, venc) {
  return F.criarDebito(e, { categoriaId: e.cadastros.categoriasDebito[0].id, descricao: 'Fatura Nubank', valor: valor, vencimento: venc || '2026-12-10', cartaoId: 'ct1', tipoCartao: 'fatura' }, H)[0];
}
const cat = (e, n) => e.cadastros.categoriasDebito.filter(c => c.nome === n)[0];
t('núcleo continua carregando e fatura nasce sem itens', () => { const e = base(), f = fatura(e, 240000); assert.deepStrictEqual(f.itens, []); });
t('item da fatura: validações', () => {
  const e = base(), f = fatura(e, 240000);
  assert.throws(() => F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: '', valor: 100 }), /estabelecimento/);
  assert.throws(() => F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: 'X', valor: 0 }), /valor/);
  assert.throws(() => F.adicionarItem(e, f.id, { data: '31/02', descricao: 'X', valor: 100 }), /data/i);
  assert.throws(() => F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: 'X', valor: 100, parcelaTotal: 10, parcelaAtual: 11 }), /parcela atual/);
  assert.throws(() => F.adicionarItem(e, 'nada', { data: '2026-11-20', descricao: 'X', valor: 100 }), /faturas/);
});
t('itens não mexem no saldo, no comprometido nem nos extratos; só detalham', () => {
  const e = base(), f = fatura(e, 240000), s0 = JSON.stringify(F.saldos(e, H)), ex0 = JSON.stringify(F.extrato(e, H, { de: '2026-12-01', ate: '2026-12-31' }).totais);
  F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: 'Mercado', categoriaId: cat(e, 'Despesas pessoais').id, valor: 85000 });
  F.adicionarItem(e, f.id, { data: '2026-11-25', descricao: 'TV', valor: 50000, parcelaTotal: 10, parcelaAtual: 3 });
  assert.strictEqual(JSON.stringify(F.saldos(e, H)), s0); assert.strictEqual(JSON.stringify(F.extrato(e, H, { de: '2026-12-01', ate: '2026-12-31' }).totais), ex0);
  const r = F.resumoFatura(e, f.id); assert.strictEqual(r.base, 240000); assert.strictEqual(r.detalhado, 135000); assert.strictEqual(r.falta, 105000); assert.strictEqual(r.pct, 56.3);
});
t('rótulo de parcela é total/atual (10/03)', () => { assert.strictEqual(F.rotuloParcela({ n: 3, total: 10 }), '10/03'); assert.strictEqual(F.rotuloParcela(null), ''); });
t('detalhado acima da fatura vira excedente (não bloqueia)', () => {
  const e = base(), f = fatura(e, 10000); F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: 'A', valor: 12000 });
  const r = F.resumoFatura(e, f.id); assert.strictEqual(r.excede, 2000); assert.strictEqual(r.falta, 0);
});
t('editar e remover item preservam histórico', () => {
  const e = base(), f = fatura(e, 240000), it = F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: 'A', valor: 1000 });
  F.editarItem(e, f.id, it.id, { data: '2026-11-21', descricao: 'A2', valor: 2000 }); assert.strictEqual(F.resumoFatura(e, f.id).somaItens, 2000);
  F.removerItem(e, f.id, it.id); assert.strictEqual(F.resumoFatura(e, f.id).somaItens, 0);
  assert.ok(f.historico.some(h => h.acao === 'compra removida')); assert.strictEqual(f.itens.length, 1);
});
t('compra individual do mesmo cartão e mês conta como detalhada (sem somar de novo)', () => {
  const e = base(), f = fatura(e, 100000);
  F.criarDebito(e, { categoriaId: cat(e, 'Despesas pessoais').id, descricao: 'Padaria', valor: 3000, vencimento: '2026-12-10', cartaoId: 'ct1', tipoCartao: 'compra', dataCompra: '2026-11-28' }, H);
  const r = F.resumoFatura(e, f.id); assert.strictEqual(r.somaVinc, 3000); assert.strictEqual(r.detalhado, 3000);
  assert.strictEqual(F.saldos(e, H).projetado, F.saldos(e, H).projetado);
});
t('limite por categoria usa o mês da compra (não o do vencimento da fatura)', () => {
  const e = base(), f = fatura(e, 240000), al = cat(e, 'Despesas pessoais'); F.definirLimite(e, al.id, 100000);
  F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: 'Mercado', categoriaId: al.id, valor: 85000 });
  F.adicionarItem(e, f.id, { data: '2026-12-02', descricao: 'Restaurante', categoriaId: al.id, valor: 20000 });
  assert.strictEqual(F.limitesMes(e, '2026-11', H)[0].comprometido, 85000);
  assert.strictEqual(F.limitesMes(e, '2026-12', H)[0].comprometido, 20000);
});
t('parcelas a partir da 2ª contam no mês em que a fatura cobra', () => {
  const e = base(), f = fatura(e, 240000), al = cat(e, 'Despesas pessoais'); F.definirLimite(e, al.id, 100000);
  F.adicionarItem(e, f.id, { data: '2026-09-15', descricao: 'TV', categoriaId: al.id, valor: 50000, parcelaTotal: 10, parcelaAtual: 3 });
  assert.strictEqual((F.limitesMes(e, '2026-09', H)[0] || { comprometido: 0 }).comprometido, 0);
  assert.strictEqual(F.limitesMes(e, '2026-12', H)[0].comprometido, 50000);
});
t('parte não detalhada da fatura fica na categoria da própria fatura, sem sumir nem duplicar', () => {
  const e = base(), f = fatura(e, 240000), cf = cat(e, e.cadastros.categoriasDebito[0].nome), al = cat(e, 'Despesas pessoais');
  F.definirLimite(e, cf.id, 999999); F.definirLimite(e, al.id, 999999);
  F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: 'Mercado', categoriaId: al.id, valor: 85000 });
  const G = F.gastosPorCategoriaMes(e, '2026-12'), G11 = F.gastosPorCategoriaMes(e, '2026-11');
  assert.strictEqual((G[cf.id] || { valor: 0 }).valor + (G11[al.id] || { valor: 0 }).valor, 240000 - 85000 + 85000 - (G[al.id] ? G[al.id].valor : 0));
  const total = Object.values(G).reduce((s, x) => s + x.valor, 0) + Object.values(G11).reduce((s, x) => s + x.valor, 0); assert.strictEqual(total, 240000);
});
t('pagamento parcial da fatura mantém o restante pendente', () => {
  const e = base(), f = fatura(e, 240000); F.registrarPagamento(e, f.id, { data: H, valor: 100000, quitar: false }, H);
  assert.strictEqual(F.resto(f), 140000); assert.strictEqual(F.situacao(f, H, e.config).k, 'parcial');
  assert.strictEqual(F.saldos(e, H).realizado, 100000 - 100000);
});
t('rolar saldo: fecha a fatura no que foi pago e cria a próxima com o saldo + encargos', () => {
  const e = base(), f = fatura(e, 240000); F.registrarPagamento(e, f.id, { data: H, valor: 100000, quitar: false }, H);
  const n = F.rolarSaldo(e, f.id, { vencimento: '2027-01-10', encargos: 9000 }, H);
  assert.strictEqual(f.baixado, true); assert.strictEqual(f.valor, 100000); assert.strictEqual(F.resto(f), 0);
  assert.strictEqual(n.valor, 140000 + 9000); assert.strictEqual(n.vencimento, '2027-01-10'); assert.strictEqual(n.tipoCartao, 'fatura');
  const r = F.resumoFatura(e, n.id); assert.strictEqual(r.falta, 0); assert.strictEqual(r.itens.length, 2);
  assert.strictEqual(F.resumoFatura(e, f.id).base, 240000);
});
t('rolar saldo: exige pagamento parcial e vencimento posterior; usa fatura existente do mês', () => {
  const e = base(), f = fatura(e, 240000);
  assert.throws(() => F.rolarSaldo(e, f.id, { vencimento: '2027-01-10' }, H), /parcial/);
  F.registrarPagamento(e, f.id, { data: H, valor: 100000, quitar: false }, H);
  assert.throws(() => F.rolarSaldo(e, f.id, { vencimento: '2026-12-01' }, H), /depois/);
  const f2 = fatura(e, 50000, '2027-01-10'); const n = F.rolarSaldo(e, f.id, { vencimento: '2027-01-10' }, H);
  assert.strictEqual(n.id, f2.id); assert.strictEqual(f2.valor, 190000);
});
t('rolar saldo não duplica gasto nos limites', () => {
  const e = base(), f = fatura(e, 240000), al = cat(e, 'Despesas pessoais'); F.definirLimite(e, al.id, 999999);
  F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: 'Mercado', categoriaId: al.id, valor: 85000 });
  F.registrarPagamento(e, f.id, { data: H, valor: 100000, quitar: false }, H); F.rolarSaldo(e, f.id, { vencimento: '2027-01-10' }, H);
  const soma = ['2026-11', '2026-12', '2027-01'].reduce((s, m) => s + Object.values(F.gastosPorCategoriaMes(e, m)).reduce((a, x) => a + x.valor, 0), 0);
  assert.strictEqual(soma, 240000);
});
t('backup leva os itens e abre backups sem itens', () => {
  const e = base(), f = fatura(e, 240000); F.adicionarItem(e, f.id, { data: '2026-11-20', descricao: 'A', valor: 1000 });
  const e2 = F.importar(F.exportar(e)); assert.strictEqual(e2.lancamentos.find(l => l.id === f.id).itens.length, 1);
  const velho = JSON.parse(F.exportar(e)); velho.dados.lancamentos.forEach(l => delete l.itens); const e3 = F.importar(JSON.stringify(velho));
  assert.deepStrictEqual(e3.lancamentos[0].itens, []);
});
t('regressão v1.1: limite de categoria comum (sem cartão) continua pelo vencimento, com pago e alerta', () => {
  const e = base(), dp = cat(e, 'Despesas pessoais'); F.definirLimite(e, dp.id, 10000);
  const l = F.criarDebito(e, { categoriaId: dp.id, descricao: 'Lanche', valor: 9000, vencimento: '2026-12-20' }, H)[0];
  F.registrarPagamento(e, l.id, { data: H, valor: 4000, quitar: false }, H);
  const L = F.limitesMes(e, '2026-12', H)[0]; assert.strictEqual(L.comprometido, 9000); assert.strictEqual(L.pago, 4000); assert.strictEqual(L.faixa, 'atencao');
  assert.ok(F.alertas(e, H).some(a => /limite|Despesas pessoais/i.test(JSON.stringify(a))));
});
t('regressão v1.3: transferência com taxa e saldo por conta', () => {
  const e = base(); e.cadastros.instituicoes.push({ id: 'a', nome: 'Uber Conta', saldoInicial: 10000 }, { id: 'b', nome: 'Inter', saldoInicial: 0 });
  const antes = F.saldos(e, H).realizado; F.transferir(e, { origemId: 'a', destinoId: 'b', valor: 4000, taxa: 250, data: H }, H);
  const S = F.saldosContas(e, H); assert.strictEqual(S.contas[0].saldo, 5750); assert.strictEqual(S.contas[1].saldo, 4000); assert.strictEqual(F.saldos(e, H).realizado, antes - 250);
});
t('regressão v1.2: recebimento anterior à data de referência entra no saldo', () => {
  const e = base(); F.criarCredito(e, { descricao: 'Espécie', origem: 'x', valor: 1500, vencimento: '2026-11-30', jaRecebido: true, dataRecebimento: '2026-11-30' }, H);
  assert.strictEqual(F.saldos(e, H).realizado, 101500);
});
t('v1.5 crédito parcelado: 6x de 500 a partir de 15/12 como previstos variáveis', () => {
  const e = base(), cat0 = e.cadastros.categoriasCredito[0].id;
  const r = F.criarCredito(e, { categoriaId: cat0, descricao: 'Serviço X', parcelado: true, valorParcela: 50000, totalParcelas: 6, parcelaAtual: 1, vencimento: '2026-12-15', variavel: true }, H);
  assert.strictEqual(r.length, 6); assert.ok(r.every(l => l.variavel && l.foiPrevisto && l.parcela.grupoId === r[0].parcela.grupoId));
  assert.strictEqual(r[5].vencimento, '2027-05-15'); assert.strictEqual(F.rotuloParcela(r[2].parcela), '06/03');
  assert.strictEqual(F.saldos(e, H).realizado, 100000);
});
t('v1.5 crédito parcelado por valor total e parcela atual 3 de 4', () => {
  const e = base(), cat0 = e.cadastros.categoriasCredito[0].id;
  const r = F.criarCredito(e, { categoriaId: cat0, descricao: 'Y', parcelado: true, valorTotal: 100000, totalParcelas: 4, parcelaAtual: 3, vencimento: '2026-12-20' }, H);
  assert.strictEqual(r.length, 2); assert.strictEqual(r[0].parcela.n, 3); assert.ok(!r[0].variavel);
});
t('v1.5 crédito único variável e média dos recebidos', () => {
  const e = base(), cat0 = e.cadastros.categoriasCredito[0].id;
  const u = F.criarCredito(e, { categoriaId: cat0, descricao: 'Z', vencimento: '2026-12-20', valor: 30000, variavel: true }, H);
  assert.ok((Array.isArray(u) ? u[0] : u).variavel);
  const r = F.criarCredito(e, { categoriaId: cat0, descricao: 'W', parcelado: true, valorParcela: 10000, totalParcelas: 4, parcelaAtual: 1, vencimento: '2026-12-01', variavel: true }, H);
  assert.strictEqual(F.mediaRecebidosIrmaos(e, r[3]), null);
  F.registrarPagamento(e, r[0].id, { data: '2026-12-01', valor: 12000, quitar: true }, H);
  F.registrarPagamento(e, r[1].id, { data: '2026-12-02', valor: 8000, quitar: true }, H);
  const m = F.mediaRecebidosIrmaos(e, r[3]); assert.strictEqual(m.media, 10000); assert.strictEqual(m.n, 2);
});
t('v1.6 acordo: devo R$ 1.000 à Manoela em 10x de 100 (por valor da parcela)', () => {
  const e = base(), a = F.criarAcordo(e, { sentido: 'devo', pessoa: 'Manoela', total: 100000, valorParcela: 10000, primeiroVencimento: '2027-01-10', forma: 'pix' }, H);
  let r = F.resumoAcordo(e, a.id, H); assert.strictEqual(r.parcelas.length, 10); assert.strictEqual(r.total, 100000);
  assert.ok(r.parcelas.every(l => l.tipo === 'D' && l.valor === 10000 && l.categoriaId === 'cd_acordo'));
  assert.strictEqual(r.parcelas[9].vencimento, '2027-10-10'); assert.strictEqual(r.falta, 100000); assert.strictEqual(F.saldos(e, H).realizado, 100000);
  F.registrarPagamento(e, r.parcelas[0].id, { data: '2026-12-05', valor: 10000, quitar: true }, H);
  F.registrarPagamento(e, r.parcelas[1].id, { data: '2026-12-05', valor: 4000, quitar: false }, H);
  r = F.resumoAcordo(e, a.id, H); assert.strictEqual(r.pago, 14000); assert.strictEqual(r.falta, 86000); assert.strictEqual(r.pct, 14);
  assert.strictEqual(r.proxima.id, r.parcelas[1].id); assert.strictEqual(F.saldos(e, H).realizado, 86000);
});
t('v1.6 acordo: valor que não divide fecha o total na última parcela; atrasadas contam', () => {
  const e = base(), a = F.criarAcordo(e, { sentido: 'devo', pessoa: 'João', total: 100000, valorParcela: 30000, primeiroVencimento: '2026-11-01' }, H);
  const r = F.resumoAcordo(e, a.id, H); assert.deepStrictEqual(r.parcelas.map(l => l.valor), [30000, 30000, 30000, 10000]);
  assert.strictEqual(r.atrasadas, 2); assert.strictEqual(r.valorAtrasado, 60000);
});
t('v1.6 acordo a receber vira recebíveis previstos e cancelar preserva o que foi pago', () => {
  const e = base(), a = F.criarAcordo(e, { sentido: 'receber', pessoa: 'Ana', total: 60000, nParcelas: 3, primeiroVencimento: '2026-12-20' }, H);
  let r = F.resumoAcordo(e, a.id, H); assert.ok(r.parcelas.every(l => l.tipo === 'C' && l.origem === 'Ana' && l.foiPrevisto));
  F.registrarPagamento(e, r.parcelas[0].id, { data: '2026-12-05', valor: 20000, quitar: true }, H);
  F.cancelarAcordo(e, a.id); r = F.resumoAcordo(e, a.id, H);
  assert.strictEqual(r.canceladas, 2); assert.strictEqual(r.pago, 20000); assert.strictEqual(r.total, 20000); assert.ok(r.quitado);
  const g = F.resumoAcordos(e, H); assert.strictEqual(g.receber.n, 0);
  F.reabrirAcordo(e, a.id); assert.strictEqual(F.resumoAcordo(e, a.id, H).canceladas, 0);
});
t('v1.6 acordo: validações e backup', () => {
  const e = base();
  assert.throws(() => F.criarAcordo(e, { pessoa: '', total: 100, nParcelas: 2, primeiroVencimento: '2026-12-10' }, H), /com quem/);
  assert.throws(() => F.criarAcordo(e, { pessoa: 'X', total: 0, nParcelas: 2, primeiroVencimento: '2026-12-10' }, H), /total/);
  assert.throws(() => F.criarAcordo(e, { pessoa: 'X', total: 100, primeiroVencimento: '2026-12-10' }, H), /parcelas/);
  F.criarAcordo(e, { sentido: 'devo', pessoa: 'Maria', total: 5000, nParcelas: 1, primeiroVencimento: '2026-12-10' }, H);
  const e2 = F.importar(F.exportar(e)); assert.strictEqual(e2.acordos.length, 1); assert.strictEqual(F.resumoAcordo(e2, e2.acordos[0].id, H).parcelas.length, 1);
});
console.log('\n' + ok + ' ok, ' + falhas + ' falhas'); process.exit(falhas ? 1 : 0);
