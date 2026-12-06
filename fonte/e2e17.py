import sys, json, glob
from playwright.sync_api import sync_playwright
URL = 'file:///home/claude/w/saida.html'
CORE = glob.glob('/mnt/user-data/attachments/*/1f257e5e-fenix-core.js')[0]
core_src = open(CORE, encoding='utf-8').read()
STUB = {k: open('stubs/%s.js' % k, encoding='utf-8').read() for k in ('fs', 'app', 'auth')}
falhas, erros = [], []
def ok(c, m):
    if not c: falhas.append(m)
    print(('  ok  ' if c else '  FALHA ') + m)
store, users = {}, {}
def fs(raw):
    o, a = json.loads(raw)
    if o == 'get': return json.dumps(store.get(a[0]))
    if o == 'set':
        p, d, merge = a; store[p] = ({**store.get(p, {}), **d} if merge else d); return 'null'
    if o == 'del': store.pop(a[0], None); return 'null'
    if o == 'list':
        q = a[0]; res = []
        for p, d in store.items():
            if p.rsplit('/', 1)[0] != q['col']: continue
            if all(c['op'] != '==' or d.get(c['f']) == c['v'] for c in q['cons']): res.append([p, d])
        return json.dumps(res)
    if o in ('login', 'signup'):
        e, s = a
        if o == 'login':
            u = users.get(e)
            if not u or u['s'] != s: return json.dumps({'err': 'auth/invalid-credential'})
        else:
            if e in users: return json.dumps({'err': 'auth/email-already-in-use'})
            users[e] = {'s': s, 'u': {'uid': 'u_' + e.split('@')[0], 'email': e, 'displayName': None}}
        return json.dumps({'user': users[e]['u']})
    if o == 'deluser': users.pop(a[0], None); return 'null'
def serve(ctx):
    ctx.expose_function('__fs', fs)
    def rota(r):
        u = r.request.url
        if u.endswith('fenix-core.js'): return r.fulfill(body=core_src, content_type='text/javascript', headers={'access-control-allow-origin': '*'})
        for k, n in (('firebase-app', 'app'), ('firebase-firestore', 'fs'), ('firebase-auth', 'auth')):
            if k in u: return r.fulfill(body=STUB[n], content_type='text/javascript', headers={'access-control-allow-origin': '*'})
        r.abort()
    ctx.route('**/fenix-core.js', rota); ctx.route('**gstatic.com/**', rota)
def novo(b):
    c = b.new_context(viewport={'width': 360, 'height': 740}, locale='pt-BR', timezone_id='America/Sao_Paulo')
    serve(c); p = c.new_page()
    p.on('pageerror', lambda e: erros.append('pageerror: %s' % e))
    p.on('console', lambda m: erros.append('console.%s: %s' % (m.type, m.text)) if m.type == 'error' else None)
    return c, p
def moeda(p, s, c): p.fill(s, ''); p.type(s, str(c))
def data(p, s, d): p.fill(s, ''); p.type(s, d.replace('/', ''))
with sync_playwright() as pw:
    b = pw.chromium.launch()
    cA, A = novo(b)
    A.goto(URL); A.wait_for_selector('#lg_email', timeout=15000); A.wait_for_timeout(300)
    ok(True, 'sem escolha anterior: abre a tela de login')
    ok(A.evaluate("()=>!!NV.core && /c 6\\.8/.test(nvSelo())"), 'core carregado; selo mostra v1.7 | c 6.8: ' + A.evaluate("()=>nvSelo()"))
    # senha curta e conta nova
    A.fill('#lg_email', 'ana@x.com'); A.fill('#lg_senha', '123'); A.click('[data-act=lgCriar]'); A.wait_for_selector('#lg_msg .msg', timeout=10000)
    ok('6 caracteres' in A.inner_text('#lg_msg'), 'criar conta: senha curta é recusada')
    A.fill('#lg_senha', '123456'); A.click('[data-act=lgCriar]'); A.wait_for_selector('[data-act=ondeNuvem]', timeout=20000)
    ok('Onde guardar' in A.inner_text('#tela-cheia'), 'conta criada: pergunta onde guardar os dados')
    A.click('[data-act=ondeNuvem]'); A.wait_for_selector('#ab_nome', timeout=10000)
    ok(True, 'escolheu nuvem: segue para as primeiras informações')
    A.fill('#ab_nome', 'Ana'); moeda(A, '#ab_saldo', 100000); data(A, '#ab_data', '01/12/2026'); A.click('[data-act=abOk]'); A.wait_for_timeout(600)
    ok(A.evaluate("()=>!qs('#app').hidden && NV.ligado"), 'app aberto com a sincronia ligada')
    A.evaluate("""()=>{var l=F.criarDebito(E,{descricao:'Aluguel',valor:150000,vencimento:'2026-12-10',categoriaId:'cd_outras'}); salvar();}""")
    A.wait_for_timeout(900)
    docs = [k for k in store if k.startswith('dados_pessoais/u_ana/fenix-fluxo-de-caixa/lancamentos__')]
    ok(len(docs) == 1, 'lançamento subiu para a nuvem (%d doc)' % len(docs))
    ok('dados_pessoais/u_ana/fenix-fluxo-de-caixa/base__base' in store, 'registro base (nome, config) subiu')
    ok(not any('lock' in json.dumps(v) for k, v in store.items() if 'base__' in k), 'senha de bloqueio local não vai para a nuvem')
    # aparelho B
    cB, B = novo(b)
    B.goto(URL); B.wait_for_selector('#lg_email', timeout=15000); B.wait_for_timeout(300)
    B.fill('#lg_email', 'ana@x.com'); B.fill('#lg_senha', 'errada'); B.click('[data-act=lgEntrar]'); B.wait_for_selector('#lg_msg .msg', timeout=10000)
    ok('incorretos' in B.inner_text('#lg_msg'), 'senha errada: mensagem clara [' + B.inner_text('#lg_msg') + ']')
    B.fill('#lg_senha', '123456'); B.click('[data-act=lgEntrar]'); B.wait_for_selector('[data-act=ondeNuvem]', timeout=20000)
    B.click('[data-act=ondeNuvem]'); B.wait_for_selector('#app:not([hidden])', timeout=10000)
    ok(B.evaluate("()=>E.perfil.nome==='Ana' && E.lancamentos.some(function(l){return l.descricao==='Aluguel'})"), 'aparelho B: nome e lançamento chegaram da nuvem, sem repetir a abertura')
    # B edita, A recebe
    B.evaluate("""()=>{var l=F.criarDebito(E,{descricao:'Internet',valor:12000,vencimento:'2026-12-12',categoriaId:'cd_outras'}); salvar();}""")
    A.wait_for_timeout(1500)
    ok(A.evaluate("()=>E.lancamentos.some(function(l){return l.descricao==='Internet'})"), 'lançamento criado em B aparece em A')
    # exclusão propaga
    A.evaluate("()=>{E.lancamentos=E.lancamentos.filter(function(l){return l.descricao!=='Aluguel'}); salvar();}"); B.wait_for_timeout(1500)
    ok(B.evaluate("()=>!E.lancamentos.some(function(l){return l.descricao==='Aluguel'})"), 'exclusão feita em A some em B')
    ok('Conta e armazenamento' in (A.evaluate("()=>{navegar('config');return qs('#main').innerText}")) , 'Configurações mostra Conta e armazenamento')
    A.evaluate("()=>navegar('sobre')"); A.wait_for_timeout(300)
    t = A.inner_text('#main'); ok('c 6.8' in t and 'Na nuvem' in t, 'Sobre: selo v|c e armazenamento na nuvem')
    ok(A.evaluate("()=>!!qs('[data-fx-botao-compartilhar]')"), 'Sobre: botão Compartilhar do core')
    # somente leitura
    store['usuarios_empresa/u_ana'] = {'empresaId': 'e1'}
    store['empresas/e1'] = {'licenca': 'teste', 'testeInicio': '2026-09-01T00:00:00.000Z'}
    cB.close(); cB, B = novo(b)
    B.goto(URL); B.wait_for_selector('#lg_email', timeout=15000); B.wait_for_timeout(300)
    B.fill('#lg_email', 'ana@x.com'); B.fill('#lg_senha', '123456'); B.click('[data-act=lgEntrar]'); B.wait_for_selector('[data-act=ondeNuvem]', timeout=20000)
    B.click('[data-act=ondeNuvem]'); B.wait_for_selector('#app:not([hidden])', timeout=10000)
    ro = B.evaluate("()=>NV.leitura")
    ok(ro, 'teste vencido: aparelho entra em somente leitura')
    n0 = B.evaluate("()=>E.lancamentos.length")
    B.evaluate("()=>{F.criarDebito(E,{descricao:'Proibido',valor:100,vencimento:'2026-12-12',categoriaId:'cd_outras'}); salvar();}"); B.wait_for_timeout(500)
    ok(B.evaluate("()=>E.lancamentos.length")==n0 and not any('Proibido' in json.dumps(v) for v in store.values()), 'somente leitura: gravação é desfeita e não sobe')
    # modo aparelho (sem conta)
    cC, C = novo(b)
    C.goto(URL); C.wait_for_selector('#lg_email', timeout=15000); C.wait_for_timeout(300); C.click('[data-act=lgLocal]'); C.wait_for_selector('#ab_nome', timeout=20000)
    C.fill('#ab_nome', 'Local'); moeda(C, '#ab_saldo', 5000); data(C, '#ab_data', '01/12/2026'); C.click('[data-act=abOk]'); C.wait_for_timeout(500)
    ok(C.evaluate("()=>!NV.ligado && !NV.user"), 'sem conta: funciona só no aparelho, sem sincronia')
    C.reload(); C.wait_for_selector('#app:not([hidden])', timeout=25000)
    ok(C.evaluate("()=>E.perfil.nome==='Local'"), 'sem conta: na 2ª abertura entra direto (escolha lembrada)')
    # core indisponível
    c2 = b.new_context(); p2 = c2.new_page(); c2.route('**/fenix-core.js', lambda r: r.abort())
    p2.goto(URL); p2.wait_for_selector('#ab_nome', timeout=15000)
    ok(p2.evaluate("()=>!NV.core"), 'core indisponível: o app abre normalmente, só no aparelho')
    b.close()
print('erros:', erros[:5]); print('FALHAS:', falhas if falhas else 'nenhuma')
sys.exit(1 if falhas else 0)
