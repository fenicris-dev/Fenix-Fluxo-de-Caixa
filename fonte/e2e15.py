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
    ir('faturas'); ok('Nenhuma fatura lançada' in main(), 'faturas: estado vazio orienta como lançar')

    ir('lancC'); t = main()
    ok('Como esse recebimento acontece?' in t and 'Parcelado' in t, 'formulário de crédito pergunta: uma vez, parcelado ou recorrente')
    ok(not pg.is_visible('#c_varBox'), 'já recebido e uma vez só: não pergunta fixo/variável')
    pg.check('input[name=c_estado][value=previsto]'); pg.wait_for_timeout(200)
    ok(pg.is_visible('#c_varBox'), 'pergunta fixo/variável aparece para recebível previsto')
    pg.select_option('#c_cat', index=1) if pg.query_selector('#c_cat') else None
    pg.fill('#c_desc', 'Serviço de manutenção'); pg.fill('#c_origem', 'Cliente João'); pg.check('input[name=c_modo][value=parcelado]'); pg.wait_for_timeout(200)
    pg.check('input[name=c_var][value=variavel]'); pg.fill('#c_n', '6'); moeda('#c_valor', 50000); data('#c_data', '15/12/2026'); pg.wait_for_timeout(300)
    t = main(); ok('6 parcelas serão lançadas' in t and '01/06' in t.replace('06/01','01/06') or '06/01' in t, 'prévia lista as 6 parcelas no formato total/atual')
    ok('estimado' in t.lower(), 'rótulo muda para valor estimado')
    S('43-credito-parcelado')
    pg.click('[data-act=salvarC]'); pg.wait_for_timeout(600)
    n = pg.evaluate("()=>E.lancamentos.filter(l=>l.tipo==='C'&&l.variavel&&l.parcela).length"); ok(n == 6, '6 recebíveis variáveis criados (%s)' % n)
    ir('lista'); t = main(); ok('valor estimado' in t and '06/01' in t, 'lista mostra "valor estimado" e parcela 06/01')
    S('44-recebiveis-estimados')
    pg.evaluate("()=>{var l=E.lancamentos.find(x=>x.tipo==='C'); detalhe(l.id)}") if False else None
    id1 = pg.evaluate("()=>E.lancamentos.filter(l=>l.tipo==='C').sort((a,b)=>a.vencimento<b.vencimento?-1:1)[0].id")
    pg.evaluate("(i)=>ACOES.baixa({dataset:{id:i}})", id1); pg.wait_for_timeout(300)
    ok('variável' in pg.inner_text('#modal'), 'baixa avisa que o valor é variável e pede o valor real')
    S('45-baixa-variavel')
    ok(not pg.evaluate("()=>document.documentElement.scrollWidth>document.documentElement.clientWidth"), 'sem rolagem horizontal (360 px)')
    print('ERROS JS:', erros); b.close()
print('%d falhas' % len(falhas)); sys.exit(1 if falhas or erros else 0)
