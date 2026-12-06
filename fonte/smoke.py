from playwright.sync_api import sync_playwright
URL='file:///home/claude/w/saida.html'; erros=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':360,'height':740},locale='pt-BR',timezone_id='America/Sao_Paulo',is_mobile=True,has_touch=True)
    pg=ctx.new_page(); pg.clock.set_fixed_time('2026-12-05T10:00:00-03:00')
    pg.on('console',lambda m: erros.append(m.text) if m.type in('error','warning') else None); pg.on('pageerror',lambda e: erros.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(400)
    pg.fill('#ab_nome','C'); pg.fill('#ab_saldo',''); pg.type('#ab_saldo','100000'); pg.fill('#ab_data',''); pg.type('#ab_data','01122026'); pg.click('[data-act=abOk]'); pg.wait_for_timeout(300)
    pg.evaluate("""()=>{var h='2026-12-05';E.cadastros.cartoes.push({id:'ct1',nome:'Nubank',instituicaoId:''});
      E.cadastros.instituicoes.push({id:'in_u',nome:'Uber Conta',saldoInicial:20000},{id:'in_i',nome:'Inter',saldoInicial:0});
      var f=F.criarDebito(E,{categoriaId:'cd_cartao',descricao:'Fatura Nubank',valor:100000,vencimento:'2026-12-10',cartaoId:'ct1',tipoCartao:'fatura'},h)[0];
      F.adicionarItem(E,f.id,{data:'2026-11-20',descricao:'Mercado',valor:30000});
      F.criarCredito(E,{descricao:'99',origem:'99',valor:5000,vencimento:h,jaRecebido:true,dataRecebimento:h,instituicaoId:'in_i'},h);
      F.transferir(E,{origemId:'in_u',destinoId:'in_i',valor:4000,taxa:250,data:h},h); salvar();}""")
    telas=pg.evaluate("()=>Object.keys(TELAS)"); print(telas)
    for t in telas:
        pg.evaluate("(t)=>navegar(t, t==='fatura'?{id:E.lancamentos.find(l=>l.tipoCartao==='fatura').id}:null, true)", t); pg.wait_for_timeout(150)
        txt=pg.inner_text('#main'); assert len(txt)>20, t
    pg.evaluate("()=>navegar('contas')"); pg.wait_for_timeout(150); t=pg.inner_text('#main')
    print('contas ok' if 'Uber Conta' in t and 'Inter' in t else 'CONTAS FALHOU')
    print('ERROS:',erros); b.close()
