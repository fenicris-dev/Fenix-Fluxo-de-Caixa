import sys
from playwright.sync_api import sync_playwright
URL = 'file:///home/claude/w/saida.html'
erros, falhas = [], []
def ok(c, msg):
    if not c: falhas.append(msg)
    print(('  ok  ' if c else '  FALHA ') + msg)
SH = len(sys.argv) > 1 and sys.argv[1] == 'prints'
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 360, 'height': 740}, locale='pt-BR', timezone_id='America/Sao_Paulo', device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = ctx.new_page(); pg.clock.set_fixed_time('2026-12-05T10:00:00-03:00')
    pg.on('console', lambda m: erros.append('console.%s: %s' % (m.type, m.text)) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: erros.append('pageerror: %s' % e))
    pg.goto(URL); pg.wait_for_timeout(500)
    def S(n):
        if SH:
            pg.wait_for_timeout(300); pg.evaluate("()=>{var t=document.querySelector('#toast'); if(t) t.innerHTML='';}"); pg.screenshot(path='img/%s.png' % n)
    def ir(t, a=None): pg.evaluate("(a)=>navegar(a[0],a[1])", [t, a]); pg.wait_for_timeout(250)
    def moeda(s, c): pg.fill(s, ''); pg.type(s, str(c))
    def data(s, d): pg.fill(s, ''); pg.type(s, d.replace('/', ''))
    def main(): return pg.inner_text('#main')
    pg.fill('#ab_nome', 'Cristiano'); moeda('#ab_saldo', 100000); data('#ab_data', '01/12/2026'); pg.click('[data-act=abOk]'); pg.wait_for_timeout(300)
    pg.evaluate("()=>{E.cadastros.cartoes.push({id:'ct1',nome:'Nubank',instituicaoId:''}); salvar();}")

    ir('acordos'); ok('Nenhum acordo ainda' in main(), 'acordos: estado vazio explica com o exemplo')
    pg.click('[data-act=nav][data-t=acordoNovo]'); pg.wait_for_timeout(250)
    pg.fill('#a_pessoa', 'Manoela'); moeda('#a_total', 100000); moeda('#a_vp', 10000); data('#a_data', '10/01/2027'); pg.wait_for_timeout(300)
    t = main(); ok('10 parcelas de R$ 100,00' in t and '10/01/2027' in t and '10/10/2027' in t, 'prévia: 10 parcelas de R$ 100,00 de 10/01 a 10/10/2027')
    S('46-novo-acordo')
    pg.click('[data-act=acordoSalvar]'); pg.wait_for_timeout(600)
    t = main(); ok('Dívida com Manoela' in t and 'Falta pagar' in t and 'R$ 1.000,00' in t and '10/01' in t, 'tela do acordo mostra total, falta pagar e parcelas total/atual')
    S('47-acordo')
    pg.click('[data-act=baixa]'); pg.wait_for_timeout(300); moeda('#b_valor', 10000); data('#b_data', '05/12/2026')
    pg.click('[data-act=baixaOk]'); pg.wait_for_timeout(500)
    t = main(); ok('R$ 900,00' in t and '10%' in t, 'pagar a 1ª parcela: falta R$ 900,00 e 10% quitado')
    S('48-acordo-pago')
    ir('acordos'); t = main(); ok('Devo a Manoela' in t and 'R$ 900,00' in t, 'lista de acordos mostra a dívida e o quanto falta')
    S('49-acordos')
    ir('lancD'); ir('lista'); ok('Dívida com Manoela' in main(), 'parcelas aparecem na lista de lançamentos')
    saldo = pg.evaluate("()=>F.saldos(E,'2026-12-05').realizado"); ok(saldo == 90000, 'saldo realizado caiu só R$ 100,00 (%s)' % saldo)
    ir('acordos'); pg.click('[data-act=acordoAbrir]'); pg.wait_for_timeout(300); pg.click('[data-act=acordoCancelar]'); pg.wait_for_timeout(300)
    pg.click('#dlg [data-act=dlgSim]'); pg.wait_for_timeout(400)
    ok('Cancelado' in main() and 'R$ 100,00' in main(), 'cancelar acordo preserva o pago e cancela o resto')
    ok(not pg.evaluate("()=>document.documentElement.scrollWidth>document.documentElement.clientWidth"), 'sem rolagem horizontal (360 px)')
    print('ERROS JS:', erros); b.close()
print('%d falhas' % len(falhas)); sys.exit(1 if falhas or erros else 0)
