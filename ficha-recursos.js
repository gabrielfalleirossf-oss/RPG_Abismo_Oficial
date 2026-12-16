// V98: carrega a integração também quando a página estiver sem o script no head.
window.RPG_RECURSOS_ORIGEM_V98=document.currentScript?.src||new URL('../../../ficha-recursos.js',location.href).href;
window.RPG_CARREGAR_UCHIHA_V98=async function(){
  if(document.body.dataset.rpg!=='abismo')return;
  if(!document.querySelector('link[href*="uchiha-habilidades-v98.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('uchiha-habilidades-v98.css?v=98',window.RPG_RECURSOS_ORIGEM_V98).href;document.head.appendChild(css)}
  if(window.RPG_UCHIHA)return;
  if(!window.RPG_UCHIHA_CARREGANDO_V98)window.RPG_UCHIHA_CARREGANDO_V98=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL('uchiha-habilidades-v98.js?v=105',window.RPG_RECURSOS_ORIGEM_V98).href;script.onload=()=>window.RPG_UCHIHA?resolve():reject(Error('O módulo Uchiha não iniciou.'));script.onerror=()=>reject(Error('Não foi possível carregar uchiha-habilidades-v98.js.'));document.head.appendChild(script)}).catch(e=>{window.RPG_UCHIHA_CARREGANDO_V98=null;throw e});
  return window.RPG_UCHIHA_CARREGANDO_V98;
};
window.iniciarRecursosFicha=async function(){
  const auth=window.RPG_AUTH,id=new URLSearchParams(location.search).get("id"),rpg=document.body.dataset.rpg,ehMestre=auth?.perfil==="mestre";
  try{await window.RPG_CARREGAR_UCHIHA_V98()}catch(e){const msg=document.querySelector('#mensagem');if(msg)msg.textContent='As artes e o menu Uchiha não carregaram. Confira os arquivos V98 e atualize a página. '+e.message;console.warn(e.message)}
  if(rpg==='abismo')try{
    if(!document.querySelector('link[href*="vampiro-habilidades-v106.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('vampiro-habilidades-v106.css?v=109',window.RPG_RECURSOS_ORIGEM_V98).href;document.head.append(css)}
    for(const [global,arquivo] of [['RPG_VAMPIRO_CATALOGO_V106','vampiro-catalogo-v106.js'],['RPG_VAMPIRO','vampiro-habilidades-v106.js']])if(!window[global])await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL(arquivo+'?v=109',window.RPG_RECURSOS_ORIGEM_V98).href;s.onload=()=>window[global]?resolve():reject(Error('O módulo Vampiro não iniciou.'));s.onerror=()=>reject(Error('Não foi possível carregar '+arquivo));document.head.appendChild(s)});
  }catch(e){const msg=document.querySelector('#mensagem');if(msg)msg.textContent=e.message;console.warn(e.message)}
  if(rpg==='abismo')try{for(const [global,arquivo] of [['RPG_KITSUNE_CATALOGO_V110','kitsune-catalogo-v110.js'],['RPG_KITSUNE','kitsune-habilidades-v110.js']])if(!window[global])await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL(arquivo+'?v=110',window.RPG_RECURSOS_ORIGEM_V98).href;s.onload=resolve;s.onerror=()=>reject(Error('Não foi possível carregar '+arquivo));document.head.appendChild(s)});if(!document.querySelector('link[href*="kitsune-habilidades-v110.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('kitsune-habilidades-v110.css?v=110',window.RPG_RECURSOS_ORIGEM_V98).href;document.head.appendChild(l)}}catch(e){console.warn(e.message)}
  if(!document.querySelector('link[data-sistema-racial="v87"]')){const racial=document.createElement("link");racial.rel="stylesheet";racial.href="../../../sistema-racial-v87.css?v=87";racial.dataset.sistemaRacial="v87";document.head.appendChild(racial)}
  const estiloTreino=document.createElement("link");estiloTreino.rel="stylesheet";estiloTreino.href="../../../ficha-treino-v21.css?v=23";document.head.appendChild(estiloTreino);
  if(!auth||!id||document.body.dataset.recursosProntos)return;document.body.dataset.recursosProntos="1";
  const grade=document.querySelector(".ficha-grade"),abas=document.querySelector(".ficha-abas");if(!grade||!abas)return;
  const botoes=[...abas.querySelectorAll(".ficha-aba")];botoes[0].textContent="Combate";botoes[0].dataset.aba="combate";
  const obter=(nome)=>[...abas.querySelectorAll(".ficha-aba")].find(b=>b.textContent.trim().toLowerCase()===nome);
  let hab=obter("habilidades"),inv=obter("inventário"),desc=obter("descrição");
  if(!hab){hab=document.createElement("button");hab.className="ficha-aba";hab.type="button";hab.textContent="Habilidades";abas.insertBefore(hab,desc||null)}
  if(!inv){inv=document.createElement("button");inv.className="ficha-aba";inv.type="button";inv.textContent="Inventário";abas.insertBefore(inv,desc||null)}
  if(!desc){desc=document.createElement("button");desc.className="ficha-aba";desc.type="button";desc.textContent="Descrição";abas.appendChild(desc)}
  hab.dataset.aba="habilidades";inv.dataset.aba="inventario";desc.dataset.aba="descricao";
  grade.id="painel-combate";grade.classList.add("painel-recurso-ficha");
  const criarPainel=(nome,html)=>{let p=document.querySelector(`#painel-${nome}`);if(!p){p=document.createElement("section");p.id=`painel-${nome}`;p.className="painel-recurso-ficha painel-alternativo";p.hidden=true;p.innerHTML=html;grade.parentNode.insertBefore(p,grade.nextSibling)}return p};
  const painelHab=criarPainel("habilidades",`<header class="painel-recurso-topo"><div><span>Arsenal especial</span><h1>Habilidades</h1></div>${ehMestre?'<button class="botao principal" id="adicionar-habilidade">+ Adicionar habilidade</button>':""}</header><div id="lista-habilidades" class="lista-habilidades"></div><div class="respiro-ficha"></div>`);
  const painelInv=criarPainel("inventario",`<header class="painel-recurso-topo"><div><span>Equipamentos</span><h1>Inventário</h1></div><button class="botao principal" id="adicionar-item">+ Adicionar item</button></header><div id="grade-inventario" class="grade-inventario"></div><div class="respiro-ficha"></div>`);
  let painelDesc=document.querySelector("#aba-descricao");
  if(!painelDesc){painelDesc=criarPainel("descricao","")}
  painelDesc.id="painel-descricao";painelDesc.classList.add("painel-recurso-ficha");
  let {data:personagem}=await auth.cliente.from("personagens").select("*").eq("id",id).eq("rpg",rpg).maybeSingle();
  if(!personagem)return;
  window.RPG_FICHA_ESTADO?.iniciar(personagem,auth);
  window.RPG_VISUAIS_RACIAIS?.aplicar(personagem);
  if(!ehMestre)painelDesc.innerHTML=montarDescricao(personagem);else painelDesc.innerHTML=montarDescricaoMestreDireta(personagem);
  let abaAtiva="combate",editando=false,habilidadesCarregadas=[],versaoHabilidades=0;
  const trocar=nome=>{if(editando&&!confirm("Cancelar a edição atual e trocar de aba?"))return;if(editando)cancelarEdicao();abaAtiva=nome;document.querySelectorAll(".painel-recurso-ficha").forEach(p=>p.hidden=p.id!==`painel-${nome}`);abas.querySelectorAll(".ficha-aba").forEach(b=>b.classList.toggle("ativa",b.dataset.aba===nome))};
  abas.querySelectorAll(".ficha-aba").forEach(b=>b.addEventListener("click",()=>trocar(b.dataset.aba)));
  async function urlFoto(path){if(!path)return "";const {data}=await auth.cliente.storage.from("personagens").createSignedUrl(path,3600);return data?.signedUrl||""}
  function kaguneAtiva(){return personagem?.raca==="Ghoul"&&(personagem?.estado_racial?.kagune_ativa===true||personagem?.estado_racial?.kagune_ativa==="true")}
  function atualizarBotoesKagune(){
    document.querySelectorAll('.cartao-habilidade[data-chave-racial="controle-kagune"] .usar-habilidade').forEach(botao=>{
      botao.textContent=kaguneAtiva()?"Recolher Kagune":Number(personagem?.etapa_raca)>=3?"Expor 4 Kagunes · zera Sanidade":"Expor Kagune";
      botao.setAttribute("aria-pressed",String(kaguneAtiva()));
      botao.disabled=botao.getAttribute("aria-busy")==="true";
    });
  }
  function habilidadeAtiva(h){if(window.RPG_KITSUNE?.definicao(h,personagem))return window.RPG_KITSUNE.ativa(h,personagem);if(window.RPG_VAMPIRO?.definicao(h,personagem))return window.RPG_VAMPIRO.ativa(h,personagem);if(window.RPG_GHOUL_PASSIVAS?.obter(h))return window.RPG_GHOUL_PASSIVAS.ativa(h,personagem);if(h.chave_racial==="vontade-humana")return window.RPG_VONTADE_HUMANA?.ativa===true;const passiva=h.passiva===true||h.tipo_uso==="passiva";if(passiva)return true;if(h.chave_racial==="controle-kagune")return kaguneAtiva();return h.ativa===true}
  function atualizarPassivasGhoul(){
    for(const h of habilidadesCarregadas){
      const d=window.RPG_GHOUL_PASSIVAS?.obter(h);if(!d)continue;
      const el=[...document.querySelectorAll('.cartao-habilidade[data-chave-racial]')].find(el=>el.dataset.chaveRacial===h.chave_racial);if(!el)continue;
      const ativa=habilidadeAtiva(h),b=el.querySelector('.usar-habilidade');
      el.classList.toggle('passiva-condicional-inativa-v93',!ativa);
      b.disabled=true;b.textContent=ativa?'Passiva ativa · automática':'Passiva condicional · inativa';b.title=d.condicao;b.setAttribute('aria-pressed',String(ativa));
    }
    window.RPG_GHOUL_PASSIVAS?.controleSangue(personagem,auth);
  }
  function simboloHabilidade(h){if(h.passiva===true||h.tipo_uso==="passiva")return "◆";if(h.chave_racial==="controle-kagune")return "✦";return h.categoria_magica==="magia"?"✦":h.categoria_magica==="feitico"?"⌁":"⚔"}
  function renderizarEfeitosCombate(habilidades=habilidadesCarregadas){
    const coluna=document.querySelector("#painel-combate .ficha-identidade")||document.querySelector("#painel-combate .ficha-coluna");if(!coluna)return;
    let painel=coluna.querySelector(".efeitos-combate-v87");if(!painel){painel=document.createElement("section");painel.className="efeitos-combate-v87";painel.innerHTML='<header><span>Passivas e efeitos ativos</span><small>Estado atual</small></header><div class="lista-efeitos-v87"></div>';const cabecalho=coluna.querySelector(".identidade-cabecalho");cabecalho?.after(painel)}
    const lista=painel.querySelector(".lista-efeitos-v87"),ativos=(habilidades||[]).filter(habilidadeAtiva);lista.replaceChildren();
    if(!ativos.length){const vazio=document.createElement("span");vazio.className="efeitos-vazio-v87";vazio.textContent="Nenhuma passiva ou habilidade ativa.";lista.appendChild(vazio);return}
    ativos.forEach(h=>{
      const passiva=h.chave_racial!=="vontade-humana"&&(h.passiva===true||h.tipo_uso==="passiva"),icone=document.createElement("span"),arte=window.RPG_VISUAIS_RACIAIS?.arteHabilidade(h,personagem);
      icone.className=`efeito-ativo-v87 ${passiva?"passiva":"habilidade"} ${h.origem_habilidade==="racial"?"racial":""} ${h.chave_racial==="controle-kagune"?"kagune":""}`;
      icone.dataset.efeitoRacial=h.chave_racial||"";
      icone.title=`${h.nome} — ${passiva?"passiva ativa":"habilidade ativa"}`;
      if(arte?.quantidade){
        icone.classList.add("mini-kagune-v91");icone.dataset.kagunes=String(arte.quantidade);
        const imagem=document.createElement("img");imagem.src=arte.url;imagem.alt="";imagem.setAttribute("aria-hidden","true");imagem.decoding="async";
        const quantidade=document.createElement("small");quantidade.textContent=String(arte.quantidade);quantidade.setAttribute("aria-hidden","true");
        icone.append(imagem,quantidade);icone.title=`${h.nome} — ${arte.quantidade} Kagune${arte.quantidade>1?"s":""} exposta${arte.quantidade>1?"s":""}${Number(personagem.etapa_raca)>=3?" · bônus permanentes":""}`;
      }else if(arte){icone.classList.add(window.RPG_UCHIHA?.reconhece(h,personagem)?"mini-uchiha-v97":window.RPG_GHOUL_PASSIVAS?.obter(h)?"mini-passiva-v93":"mini-vontade-v92");const imagem=document.createElement("img");imagem.src=arte.url;imagem.alt="";imagem.setAttribute("aria-hidden","true");icone.append(imagem)}else icone.textContent=simboloHabilidade(h);
      icone.setAttribute("role","img");icone.setAttribute("aria-label",icone.title);lista.appendChild(icone);
    })
  }
  async function definirHabilidadeAtiva(h,novaAtiva,botao){
    botao.disabled=true;const {error}=await auth.cliente.rpc("definir_habilidade_ativa",{habilidade_alvo:h.id,nova_ativa:novaAtiva});botao.disabled=false;
    if(error){mostrarMensagem(/definir_habilidade_ativa/.test(error.message||"")?"Execute o SQL RACAS-HABILIDADES-V87 no Supabase. "+error.message:error.message);return false}
    h.ativa=novaAtiva;botao.textContent=novaAtiva?"Desativar habilidade":"Ativar habilidade";renderizarEfeitosCombate();mostrarMensagem(`${h.nome} ${novaAtiva?"ativada":"desativada"}.`,true);return true
  }
  async function carregarHabilidades(){
    if(rpg==='abismo')await window.RPG_RACIAL?.pronto;
    const lista=document.querySelector("#lista-habilidades");if(!lista?.isConnected)return;
    const versao=++versaoHabilidades,{data,error}=await auth.cliente.from("habilidades_personagem").select("*").eq("personagem_id",id).order("criado_em");
    if(versao!==versaoHabilidades||!lista.isConnected)return;
    if(error){lista.innerHTML='<p class="recurso-vazio">Execute database/HABILIDADES-V85-EXECUTAR.sql no Supabase.</p>';return}
    const fragmento=document.createDocumentFragment();habilidadesCarregadas=(data||[]).map(h=>{let racial=window.RPG_UCHIHA?.normalizar(h,personagem)||h;racial=window.RPG_GHOUL_PASSIVAS?.normalizar(racial,personagem)||racial;racial=window.RPG_VAMPIRO?.normalizar(racial,personagem)||racial;return window.RPG_KITSUNE?.normalizar(racial,personagem)||racial});window.RPG_UCHIHA?.registrar(habilidadesCarregadas,personagem,auth);window.RPG_VAMPIRO?.registrar(habilidadesCarregadas,personagem,auth);window.RPG_KITSUNE?.registrar(habilidadesCarregadas,personagem,auth);renderizarEfeitosCombate();
    if(!data.length){lista.innerHTML='<p class="recurso-vazio">Nenhuma habilidade adicionada pelo Mestre.</p>';return}
    const categorias={magia:"Magia",feitico:"Feitiço",tecnica:"Técnica"},usos={acao:"Ação",reacao:"Reação",acao_reacao:"Ação/Reação",passiva:"Passiva"},origens={comum:"Habilidade especial",racial:"Habilidade racial",copiada:"Cópia Carmesim"};
    for(const h of habilidadesCarregadas.filter(h=>!window.RPG_UCHIHA?.oculta(h,personagem)&&!window.RPG_VAMPIRO?.oculta(h,personagem))){
      const arteRacial=window.RPG_VISUAIS_RACIAIS?.arteHabilidade(h,personagem),foto=arteRacial?.url||await urlFoto(h.foto_path),categoria=categorias[h.categoria_magica]?h.categoria_magica:"tecnica",uso=usos[h.tipo_uso]?h.tipo_uso:"acao",el=document.createElement("article");
      if(versao!==versaoHabilidades||!lista.isConnected)return;
      const origem=h.origem_habilidade||"comum",protegida=h.protegida===true,passiva=h.chave_racial!=="vontade-humana"&&(h.passiva===true||h.tipo_uso==="passiva");
      el.className=`cartao-habilidade habilidade-v85${passiva?" passiva-v86":""}`;el.dataset.categoria=categoria;el.dataset.origem=origem;el.style.setProperty("--raca-cor",h.raca_origem==="Uchiha"?"#ef304f":h.raca_origem==="Ghoul"?"#c92735":"#37bdf2");
      el.dataset.chaveRacial=h.chave_racial||"";el.dataset.uso=uso;
      if(arteRacial){el.classList.add("habilidade-kagune-v89");if(arteRacial.quantidade)el.dataset.kagunes=String(arteRacial.quantidade)}
      if(foto)el.style.setProperty("--habilidade-fundo",`url("${foto}")`);
      const botaoCopia=ehMestre&&["copia-carmesim","copia-carmesim-aprimorada"].includes(h.chave_racial)?'<button class="botao registrar-copia-v86" type="button">Registrar cópia</button>':"";
      const instantanea=/^instant[aâ]nea$/i.test(String(h.duracao||"").trim()),podeAlternar=!passiva&&!instantanea&&(!['copia-carmesim','copia-carmesim-aprimorada'].includes(h.chave_racial)||window.RPG_UCHIHA?.reconhece(h,personagem));
      const textoUso=passiva?"Passiva narrativa":h.chave_racial==="controle-kagune"?"Controlar Kagune":podeAlternar?(habilidadeAtiva(h)?"Desativar habilidade":"Ativar habilidade"):"Usar habilidade";
      el.innerHTML=`<div class="habilidade-arte-v85"><div class="habilidade-selos-v85"><span class="habilidade-selo-v85 categoria"></span><span class="habilidade-selo-v85 uso"></span></div>${foto?'<img alt="">':'<span class="habilidade-icone-v85">✦</span>'}</div><div class="habilidade-corpo-v85"><header class="habilidade-cabecalho-v85"><small>${origens[origem]||origens.comum}</small><h2></h2></header><p class="habilidade-descricao-v85"></p><dl class="habilidade-metricas-v85"><div class="mana"><dt>Custo mágico</dt><dd></dd></div><div><dt>Duração</dt><dd></dd></div><div class="recarga"><dt>Recarga</dt><dd></dd></div></dl><div class="habilidade-legado-v85"></div><div class="acoes-recurso-jogador"><button class="botao usar-habilidade" type="button">${textoUso}</button>${botaoCopia}${ehMestre&&!protegida?'<button class="botao editar-recurso-jogador" type="button">Editar</button><button class="botao excluir-recurso-jogador" type="button">Apagar</button>':""}</div></div>`;
      if(foto){const imagem=el.querySelector(".habilidade-arte-v85 img");imagem.src=foto;if(arteRacial)imagem.alt=arteRacial.alt}
      el.querySelector(".habilidade-selo-v85.categoria").textContent=categorias[categoria];el.querySelector(".habilidade-selo-v85.uso").textContent=usos[uso];el.querySelector("h2").textContent=h.nome;el.querySelector(".habilidade-descricao-v85").textContent=h.descricao||"Sem descrição.";
      const valores=el.querySelectorAll(".habilidade-metricas-v85 dd");valores[0].textContent=h.custo_magico===null||h.custo_magico===undefined?"Sem custo":`${Number(h.custo_magico)} PM`;valores[1].textContent=h.duracao||"Instantânea";valores[2].textContent=h.recarga||"Sem recarga";
      const legado=el.querySelector(".habilidade-legado-v85");
      if(h.dano){const dano=document.createElement("span");dano.className="tag-habilidade dano";dano.textContent=`⚔ Dano: ${h.dano}`;legado.appendChild(dano)}
      if(h.efeito){const ef=document.createElement("section");ef.className=`habilidade-efeito ${h.tipo_efeito||"neutro"}`;ef.innerHTML="<strong></strong><span></span>";ef.querySelector("strong").textContent=`Efeito${h.tipo_efeito?" · "+h.tipo_efeito:""}`;ef.querySelector("span").textContent=h.efeito;legado.appendChild(ef)}
      const usar=el.querySelector(".usar-habilidade");usar.disabled=passiva;usar.onclick=async()=>{
        if(passiva||usar.disabled)return;usar.disabled=true;usar.setAttribute("aria-busy","true");
        try{
          if(window.RPG_UCHIHA?.reconhece(h,personagem))return await window.RPG_UCHIHA.usar(h);
          if(window.RPG_VAMPIRO?.definicao(h,personagem))return await window.RPG_VAMPIRO.usar(h);
          if(window.RPG_KITSUNE?.definicao(h,personagem))return await window.RPG_KITSUNE.usar(h);
          if(h.origem_habilidade==='racial'&&h.raca_origem==='Kitsune')throw Error('O módulo Kitsune V110 não carregou.');
          if(window.RPG_KITSUNE&&!window.RPG_KITSUNE.permiteComum())throw Error('Nesta forma espiritual, habilidades comuns estão bloqueadas.');
          if(h.origem_habilidade==='racial'&&h.raca_origem==='Vampiro')throw Error('O módulo Vampiro V106 não carregou. Confira os arquivos antes de usar.');
          if(h.chave_racial==="vontade-humana"){if(!window.RPG_VONTADE_HUMANA)throw new Error("Vontade Humana não carregou. Abra a ficha atualizada V92.");return await window.RPG_VONTADE_HUMANA.ativar()}
          if(h.chave_racial==="controle-kagune")return await window.RPG_RACIAL?.alternarKagune();
          if(h.chave_racial==="salto-kagune"&&window.RPG_AJUSTES_HABILIDADES_V104)return await window.RPG_AJUSTES_HABILIDADES_V104.usarSalto(h);
          if(h.chave_racial==="salto-kagune"&&window.RPG_GRUPO_V101?.aplica)return await window.RPG_GRUPO_V101.usarSalto(h);
          if(h.chave_racial==="salto-kagune"&&window.RPG_GHOUL_COMBATE?.aplica())return await window.RPG_GHOUL_COMBATE.usarSalto(h);
          if(window.RPG_RACIAL&&!await window.RPG_RACIAL.autorizarAcao("habilidade",h))return;
          if(podeAlternar)return await definirHabilidadeAtiva(h,!habilidadeAtiva(h),usar);
          mostrarMensagem(`${h.nome} preparada · ${usos[uso]} · custo ${h.custo_magico??0} PM · recarga ${h.recarga||"sem recarga"}.`,true);
        }catch(erro){mostrarMensagem(erro.message||"Não foi possível concluir a ação.")}
        finally{usar.removeAttribute("aria-busy");usar.disabled=passiva;atualizarBotoesKagune();window.RPG_VONTADE_HUMANA?.renderizar();window.RPG_UCHIHA?.renderizar();window.RPG_AJUSTES_HABILIDADES_V104?.renderizar();window.RPG_VAMPIRO?.renderizar()}
      };
      window.RPG_UCHIHA?.decorar(h,el,personagem);
      window.RPG_VAMPIRO?.decorar(h,el,personagem);window.RPG_KITSUNE?.decorar(h,el,personagem);
      el.querySelector(".registrar-copia-v86")?.addEventListener("click",()=>window.RPG_RACIAL?.abrirCopia());
      el.querySelector(".editar-recurso-jogador")?.addEventListener("click",()=>modalCadastro("habilidade",h));el.querySelector(".excluir-recurso-jogador")?.addEventListener("click",()=>excluirRecurso("habilidade",h));fragmento.appendChild(el)
    }
    if(versao!==versaoHabilidades||!lista.isConnected)return;lista.replaceChildren(fragmento);atualizarBotoesKagune();atualizarPassivasGhoul();window.RPG_VONTADE_HUMANA?.renderizar();window.RPG_UCHIHA?.renderizar();window.RPG_AJUSTES_HABILIDADES_V104?.filtrar();window.RPG_AJUSTES_HABILIDADES_V104?.renderizar();
    window.RPG_VAMPIRO?.renderizar();window.RPG_KITSUNE?.renderizar();
    await window.RPG_GHOUL_PASSIVAS?.conferirBanco(personagem,habilidadesCarregadas,auth);
    painelHab.classList.toggle("modo-edicao-mestre",editando&&abaAtiva==="habilidades")
  }
  async function carregarItens(){const gradeInv=document.querySelector("#grade-inventario"),{data,error}=await auth.cliente.from("itens_personagem").select("*").eq("personagem_id",id).order("criado_em");if(error){gradeInv.innerHTML='<p class="recurso-vazio">Execute database/ficha-recursos-schema.sql no Supabase.</p>';return}gradeInv.innerHTML="";for(const item of data){const arte=window.RPG_VAMPIRO?.arteItem(item),foto=arte?.url||await urlFoto(item.foto_path),el=document.createElement("article");el.className="slot-item";el.innerHTML=`${foto?`<img src="${foto}" alt="">`:'<span class="item-vazio">◇</span>'}<h2></h2><strong></strong><p></p><button class="usar-item-v86" type="button">Usar item</button>${ehMestre?'<div class="acoes-item-jogador"><button class="editar-recurso-jogador" type="button">✎</button><button class="excluir-recurso-jogador" type="button">×</button></div>':""}`;if(arte?.classe)el.classList.add(arte.classe);if(arte?.alt&&el.querySelector("img"))el.querySelector("img").alt=arte.alt;el.querySelector("h2").textContent=item.nome;el.querySelector("strong").textContent=item.bonus||"Sem bônus";el.querySelector("p").textContent=item.descricao||"Sem descrição.";el.querySelector(".usar-item-v86").onclick=async()=>{if(window.RPG_KITSUNE&&!window.RPG_KITSUNE.permiteComum()){mostrarMensagem("Nesta forma espiritual não pode usar itens.");return}if(window.RPG_RACIAL&&!await window.RPG_RACIAL.autorizarAcao("item"))return;if(window.RPG_VAMPIRO?.arteItem(item))return await window.RPG_VAMPIRO.usarItem(item);mostrarMensagem(`${item.nome} foi preparado para uso.`,true)};el.querySelector(".editar-recurso-jogador")?.addEventListener("click",()=>modalCadastro("item",item));el.querySelector(".excluir-recurso-jogador")?.addEventListener("click",()=>excluirRecurso("item",item));gradeInv.appendChild(el)}for(let i=(data?.length||0);i<12;i++){const vazio=document.createElement("div");vazio.className="slot-item slot-vazio";vazio.innerHTML="<span>+</span>";gradeInv.appendChild(vazio)}painelInv.classList.toggle("modo-edicao-mestre",editando&&abaAtiva==="inventario")}
  function mostrarMensagem(t,s=false){const el=document.querySelector("#mensagem");if(el){el.textContent=t;el.classList.toggle("sucesso",s)}}
  async function excluirRecurso(tipo,item){if(!confirm(`Apagar ${item.nome}?`))return;const tabela=tipo==="habilidade"?"habilidades_personagem":"itens_personagem",{error}=await auth.cliente.from(tabela).delete().eq("id",item.id);if(error)return mostrarMensagem(error.message);tipo==="habilidade"?await carregarHabilidades():await carregarItens();mostrarMensagem(`${tipo==="habilidade"?"Habilidade":"Item"} apagado.`,true)}
  async function modalCadastro(tipo,item=null){
    const habilidade=tipo==="habilidade",dialog=document.createElement("dialog");
    if(!habilidade){
      dialog.className="modal-recurso";dialog.innerHTML=`<form><header><h2>${item?"Editar":"Adicionar"} item</h2><button type="button" class="fechar-modal">×</button></header><label>Imagem<input name="foto" type="file" accept="image/png,image/jpeg,image/webp"></label><label>Nome<input name="nome" required maxlength="100"></label><label>Descrição<textarea name="descricao" required maxlength="3000"></textarea></label><label>Bônus<input name="bonus" maxlength="200" placeholder="+2 em defesa, cura 5 de vida..."></label><footer><button type="button" class="botao fechar-modal">Cancelar</button><button class="botao principal" type="submit">${item?"Salvar":"Adicionar"}</button></footer></form>`;document.body.appendChild(dialog);const f=dialog.querySelector("form");f.nome.value=item?.nome||"";f.descricao.value=item?.descricao||"";f.bonus.value=item?.bonus||"";dialog.querySelectorAll(".fechar-modal").forEach(b=>b.onclick=()=>dialog.close());f.onsubmit=async e=>{e.preventDefault();const botao=f.querySelector('[type="submit"]');botao.disabled=true;let foto_path=item?.foto_path||null,arquivo=f.foto.files[0];if(arquivo){const ext=(arquivo.name.split(".").pop()||"jpg").toLowerCase();foto_path=`${auth.usuario.id}/${rpg}/recursos/${crypto.randomUUID()}.${ext}`;const up=await auth.cliente.storage.from("personagens").upload(foto_path,arquivo);if(up.error){mostrarMensagem(up.error.message);botao.disabled=false;return}}const registro={personagem_id:id,nome:f.nome.value.trim(),descricao:f.descricao.value.trim(),foto_path,bonus:f.bonus.value.trim()},consulta=item?auth.cliente.from("itens_personagem").update(registro).eq("id",item.id):auth.cliente.from("itens_personagem").insert(registro),{error}=await consulta;if(error){mostrarMensagem(error.message);botao.disabled=false}else{dialog.close();await carregarItens();mostrarMensagem(`Item ${item?"atualizado":"adicionado"}!`,true)}};dialog.addEventListener("close",()=>dialog.remove(),{once:true});dialog.showModal();return
    }
    dialog.className="modal-recurso modal-habilidade-v85";const fotoAtual=await urlFoto(item?.foto_path);
    dialog.innerHTML=`<form><header><h2>${item?"Editar":"Criar"} habilidade</h2><button type="button" class="fechar-modal" aria-label="Fechar">×</button></header><label class="habilidade-upload-v85"><input name="foto" type="file" accept="image/png,image/jpeg,image/webp"><img alt="Prévia da habilidade"><span>Selecionar arte da habilidade</span></label><div class="habilidade-form-v85"><label class="campo-largo">Nome<input name="nome" required maxlength="100" placeholder="Nome da habilidade"></label><label>Categoria<select name="categoria_magica" required><option value="magia">Magia</option><option value="feitico">Feitiço</option><option value="tecnica">Técnica</option></select></label><label>Tipo de uso<select name="tipo_uso" required><option value="acao">Ação</option><option value="reacao">Reação</option><option value="acao_reacao">Ação/Reação</option><option value="passiva">Passiva</option></select></label><label>Custo mágico<input name="custo_magico" type="number" min="0" max="9999" placeholder="0"></label><label>Duração<input name="duracao" required maxlength="120" placeholder="Ex.: Instantânea ou 3 turnos"></label><label class="campo-largo">Tempo de recarga<input name="recarga" required maxlength="120" placeholder="Ex.: 2 turnos ou 1 vez por cena"></label><label class="campo-largo">Descrição<textarea name="descricao" required maxlength="3000" placeholder="Descreva o funcionamento, alcance e consequências da habilidade."></textarea></label></div><p class="status-modal-habilidade"></p><footer><button type="button" class="botao fechar-modal">Cancelar</button><button class="botao principal" type="submit">${item?"Salvar alterações":"Criar habilidade"}</button></footer></form>`;
    document.body.appendChild(dialog);const f=dialog.querySelector("form"),preview=f.querySelector(".habilidade-upload-v85 img");f.nome.value=item?.nome||"";f.descricao.value=item?.descricao||"";f.categoria_magica.value=item?.categoria_magica||"tecnica";f.tipo_uso.value=item?.tipo_uso||"acao";f.custo_magico.value=item?.custo_magico??"";f.duracao.value=item?.duracao||"Instantânea";f.recarga.value=item?.recarga||"Sem recarga";preview.hidden=!fotoAtual;if(fotoAtual)preview.src=fotoAtual;
    f.foto.onchange=()=>{const arquivo=f.foto.files[0];if(arquivo){preview.src=URL.createObjectURL(arquivo);preview.hidden=false}};dialog.querySelectorAll(".fechar-modal").forEach(b=>b.onclick=()=>dialog.close());
    f.onsubmit=async e=>{e.preventDefault();const botao=f.querySelector('[type="submit"]'),status=f.querySelector(".status-modal-habilidade");botao.disabled=true;status.textContent="Salvando habilidade...";try{let foto_path=item?.foto_path||null,arquivo=f.foto.files[0];if(arquivo){if(arquivo.size>5242880)throw Error("A imagem deve ter no máximo 5 MB.");const ext=(arquivo.name.split(".").pop()||"jpg").toLowerCase();foto_path=`${auth.usuario.id}/${rpg}/habilidades/${crypto.randomUUID()}.${ext}`;const up=await auth.cliente.storage.from("personagens").upload(foto_path,arquivo);if(up.error)throw up.error}const registro={personagem_id:id,nome:f.nome.value.trim(),descricao:f.descricao.value.trim(),foto_path,categoria_magica:f.categoria_magica.value,tipo_uso:f.tipo_uso.value,custo_magico:f.custo_magico.value===""?null:Number(f.custo_magico.value),duracao:f.duracao.value.trim(),recarga:f.recarga.value.trim()},consulta=item?auth.cliente.from("habilidades_personagem").update(registro).eq("id",item.id):auth.cliente.from("habilidades_personagem").insert(registro),{error}=await consulta;if(error)throw error;dialog.close();await carregarHabilidades();mostrarMensagem(`Habilidade ${item?"atualizada":"criada"}!`,true)}catch(error){status.textContent=/categoria_magica|tipo_uso|duracao|recarga/.test(error.message)?"Execute database/HABILIDADES-V85-EXECUTAR.sql no Supabase. "+error.message:error.message;botao.disabled=false}};
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});dialog.showModal()
  }

  function campoNumero(valor,nome){const x=document.createElement("input");x.type="number";x.className="campo-direto-jogador";x.dataset.field=nome;x.value=Number(valor)||0;if(nome==='vida_max'&&rpg==='abismo'){x.readOnly=true;x.title='Calculada por 15 + 5 × Resistência total. Não concede cura.'}return x}
  function encerrarEdicaoLocal(){
    editando=false;document.body.classList.remove("edicao-direta-mestre");document.querySelector("#editar-personagem")?.classList.remove("ativo");
    document.querySelectorAll(".painel-recurso-ficha").forEach(p=>{p.classList.remove("modo-edicao-mestre");p.querySelector(".barra-edicao-jogador")?.remove()});
    for(const [campo,seletor] of [["vida_atual","vida-ficha"],["energia_atual","energia-ficha"],["sanidade_atual","sanidade-ficha"]]){
      const grupo=document.querySelector(`.duplo-direto-jogador [data-field="${campo}"]`)?.closest(".duplo-direto-jogador");
      if(grupo){const forte=document.createElement("strong");forte.id=seletor;grupo.replaceWith(forte)}
    }
    document.querySelectorAll(".campo-direto-jogador").forEach(input=>{
      const forte=document.createElement(input.dataset.field==="pericia"?"span":"strong");
      if(input.dataset.field==="nivel")forte.id="nivel-ficha";if(input.dataset.field==="experiencia")forte.id="experiencia-ficha";
      input.replaceWith(forte);
    });
    const painel=document.querySelector("#painel-descricao");
    painel.querySelectorAll("[data-field]").forEach(input=>{const campo=input.dataset.field;input.disabled=true;if(campo==="foto")input.value="";else if(personagem[campo]!==undefined)input.value=personagem[campo]??""});
    const botao=painel.querySelector("#editar-identidade-mestre");if(botao)botao.hidden=false;
  }
  function barraEdicao(painel,salvar){painel.querySelector(".barra-edicao-jogador")?.remove();const b=document.createElement("div");b.className="barra-edicao-jogador";b.innerHTML='<strong>Modo de edição do Mestre</strong><span>Edite diretamente os valores desta aba.</span><button class="botao cancelar-edicao-jogador" type="button">Cancelar</button><button class="botao principal salvar-edicao-jogador" type="button">Salvar alterações</button>';b.querySelector(".cancelar-edicao-jogador").onclick=cancelarEdicao;b.querySelector(".salvar-edicao-jogador").onclick=salvar;painel.prepend(b)}
  function editarCombate(){const painel=document.querySelector("#painel-combate");painel.classList.add("modo-edicao-mestre");const bonusOrigem=window.mestreOrigens?.[personagem.origem]?.atributos||{},bonusRaca=(window.RPG_bonusRacial?window.RPG_bonusRacial(personagem):{atributos:{}}).atributos||{};document.querySelectorAll(".atributo[data-atributo]").forEach(a=>{const nome=a.dataset.atributo,forte=a.querySelector("strong"),input=campoNumero(forte.textContent,nome);input.dataset.origem=(Number(bonusOrigem[nome])||0)+(Number(bonusRaca[nome])||0);input.min=String(input.dataset.origem);input.title=`A origem acrescenta ${Number(input.dataset.origem)>0?"+":""}${input.dataset.origem}. O atributo base deve ser pelo menos 0.`;forte.replaceWith(input)});const defesa=document.querySelector(".defesa-pentagrama strong");if(defesa)defesa.replaceWith(campoNumero(personagem.defesa??10,"defesa"));document.querySelector("#nivel-ficha")?.replaceWith(campoNumero(personagem.nivel,"nivel"));document.querySelector("#experiencia-ficha")?.replaceWith(campoNumero(personagem.experiencia,"experiencia"));[["#vida-ficha","vida_atual","vida_max"],["#energia-ficha","energia_atual","energia_max"],["#sanidade-ficha","sanidade_atual","sanidade_max"]].forEach(([sel,a,m])=>{const alvo=document.querySelector(sel);if(!alvo)return;const w=document.createElement("span");w.className="duplo-direto-jogador";w.append(campoNumero(personagem[a],a)," / ",campoNumero(personagem[m],m));alvo.replaceWith(w)});document.querySelectorAll("#lista-pericias .pericia").forEach(l=>{const nome=l.dataset.pericia||l.children[0].textContent,input=campoNumero(l.children[2].textContent.replace("+",""),"pericia");input.dataset.pericia=nome;l.children[2].replaceWith(input)});barraEdicao(painel,salvarCombate)}
  async function salvarCombate(){
    const painel=document.querySelector("#painel-combate"),valores={},bonus={},racial=window.RPG_bonusRacial?.(personagem)?.pericias||{},botao=painel.querySelector(".salvar-edicao-jogador");
    if(botao?.disabled)return;if(botao)botao.disabled=true;
    try{
      painel.querySelectorAll(".campo-direto-jogador").forEach(x=>{if(x.dataset.field==="pericia")bonus[x.dataset.pericia]=(Number(x.value)||0)-(Number(racial[x.dataset.pericia])||0);else if(["agilidade","forca","apt_magica","presenca","resistencia"].includes(x.dataset.field))valores[x.dataset.field]=Math.max(0,(Number(x.value)||0)-(Number(x.dataset.origem)||0));else valores[x.dataset.field]=Math.max(0,Number(x.value)||0)});
      valores.bonus_pericias=bonus;const{data,error}=await auth.cliente.from("personagens").update(valores).eq("id",id).eq("rpg",rpg).select("*").single();if(error)throw error;
      personagem=data;window.mestrePersonagem=data;
      if(window.RPG_FICHA_ESTADO){encerrarEdicaoLocal();window.RPG_FICHA_ESTADO.atualizar(data);mostrarMensagem("Alterações salvas.",true)}else location.reload();
    }catch(erro){mostrarMensagem(erro.message)}finally{if(botao?.isConnected)botao.disabled=false}
  }
  function editarDescricao(){const painel=document.querySelector("#painel-descricao");if(painel.classList.contains("modo-edicao-mestre"))return;editando=true;abaAtiva="descricao";document.body.classList.add("edicao-direta-mestre");document.querySelector("#editar-personagem")?.classList.add("ativo");painel.classList.add("modo-edicao-mestre");painel.querySelectorAll("[data-field]").forEach(x=>x.disabled=false);const direto=painel.querySelector("#editar-identidade-mestre");if(direto)direto.hidden=true;barraEdicao(painel,salvarDescricaoMestreDireta)}
  async function salvarDescricaoMestreDireta(){
    const painel=document.querySelector("#painel-descricao"),get=n=>painel.querySelector(`[data-field="${n}"]`),botao=painel.querySelector(".salvar-edicao-jogador");if(botao?.disabled)return;if(botao)botao.disabled=true;
    try{
      const valores={nome:get("nome").value.trim(),origem:get("origem").value||null,historia:get("historia").value,personalidade:get("personalidade").value,objetivos:get("objetivos").value,anotacoes:get("anotacoes").value},arquivo=get("foto").files[0];
      if(arquivo){const ext=(arquivo.name.split(".").pop()||"jpg").toLowerCase();valores.foto_path=`${auth.usuario.id}/${rpg}/personagens/${id}-${Date.now()}.${ext}`;const{error}=await auth.cliente.storage.from("personagens").upload(valores.foto_path,arquivo);if(error)throw error}
      const{data,error}=await auth.cliente.from("personagens").update(valores).eq("id",id).eq("rpg",rpg).select("*").single();if(error)throw error;
      personagem=data;if(window.RPG_FICHA_ESTADO){encerrarEdicaoLocal();window.RPG_FICHA_ESTADO.atualizar(data);mostrarMensagem("Descrição salva.",true)}else location.reload();
    }catch(erro){mostrarMensagem(erro.message)}finally{if(botao?.isConnected)botao.disabled=false}
  }
  function cancelarEdicao(){if(window.RPG_FICHA_ESTADO){encerrarEdicaoLocal();window.RPG_FICHA_ESTADO.atualizar(personagem)}else{editando=false;document.body.classList.remove("edicao-direta-mestre");document.querySelector("#editar-personagem")?.classList.remove("ativo");location.reload()}}
  function alternarEdicao(){if(editando)return cancelarEdicao();const visivel=[...document.querySelectorAll(".painel-recurso-ficha")].find(p=>!p.hidden);if(visivel?.id?.startsWith("painel-"))abaAtiva=visivel.id.replace("painel-","");editando=true;document.body.classList.add("edicao-direta-mestre");document.querySelector("#editar-personagem")?.classList.add("ativo");if(abaAtiva==="combate")editarCombate();else if(abaAtiva==="descricao")editarDescricao();else{const painel=document.querySelector(`#painel-${abaAtiva}`);painel.classList.add("modo-edicao-mestre");barraEdicao(painel,()=>{editando=false;document.body.classList.remove("edicao-direta-mestre");painel.classList.remove("modo-edicao-mestre");painel.querySelector(".barra-edicao-jogador")?.remove();document.querySelector("#editar-personagem")?.classList.remove("ativo")})}}
  function configurarResetMestre(){
    if(!ehMestre||personagem.campanha!=="Testes")return;const coluna=document.querySelector("#painel-combate .ficha-identidade");if(!coluna||coluna.querySelector(".reset-combate-mestre-v87"))return;
    const botao=document.createElement("button");botao.type="button";botao.className="reset-combate-mestre-v87";botao.textContent="↻ Restaurar Vida, Defesa e Sanidade";botao.title="Restaura apenas os recursos de combate; nível, XP, atributos, habilidades e inventário não são alterados.";
    const efeitos=coluna.querySelector(".efeitos-combate-v87");(efeitos||coluna.querySelector(".identidade-cabecalho"))?.after(botao);
    botao.onclick=async()=>{
      if(botao.disabled||!confirm(`Restaurar os recursos de combate de ${personagem.nome}?\n\nVida voltará ao máximo, Defesa voltará para 10 e Sanidade voltará ao máximo permitido pela raça. Nível, XP, atributos, Energia, habilidades e itens serão preservados.`))return;
      botao.disabled=true;botao.textContent="Restaurando...";
      try{const {data,error}=await auth.cliente.rpc("resetar_recursos_combate",{personagem_alvo:personagem.id});if(error)throw error;Object.assign(personagem,data||{});if(window.RPG_FICHA_ESTADO)window.RPG_FICHA_ESTADO.atualizar(data);else location.reload();mostrarMensagem("Vida, Defesa e Sanidade restauradas. Todo o restante foi preservado.",true)}
      catch(erro){mostrarMensagem(erro.message)}finally{botao.disabled=false;botao.textContent="↻ Restaurar Vida, Defesa e Sanidade"}
    }
  }
  async function configurarResetCompletoMestre(){
    if(!ehMestre)return;
    const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('reset-ficha-v108.css?v=108',window.RPG_RECURSOS_ORIGEM_V98).href;document.head.appendChild(css);
    if(!window.RPG_RESET_FICHA_V108)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL('reset-ficha-v108.js?v=108',window.RPG_RECURSOS_ORIGEM_V98).href;s.onload=resolve;s.onerror=()=>reject(Error('Não foi possível carregar o reset da ficha V108.'));document.head.appendChild(s)});
    const select=painelDesc.querySelector('[data-field="origem"]');if(select){if(![...select.options].some(o=>o.value==='')){const vazio=document.createElement('option');vazio.value='';vazio.textContent='Origem não definida';select.prepend(vazio)}for(const nome of Object.keys(window.mestreOrigens||{})){if(![...select.options].some(o=>o.value===nome)){const o=document.createElement('option');o.value=nome;o.textContent=nome;select.append(o)}}select.value=personagem.origem||''}
    window.RPG_RESET_FICHA_V108.iniciar({auth,personagem,aoResetar:async data=>{
      personagem=data.personagem;
      if(window.RPG_FICHA_ESTADO)window.RPG_FICHA_ESTADO.atualizar(personagem);else{window.dispatchEvent(new CustomEvent('rpg:ficha-atualizada',{detail:personagem}));window.aplicarFichaMestre?.(personagem)}
      const origem=painelDesc.querySelector('[data-field="origem"]');if(origem)origem.value=personagem.origem||'';
      window.dispatchEvent(new CustomEvent('rpg:ficha-resetada',{detail:data}));
      await carregarHabilidades();renderizarEfeitosCombate();mostrarMensagem(data.mensagem,true);
    }});
  }
  document.querySelector("#adicionar-habilidade")?.addEventListener("click",()=>modalCadastro("habilidade"));document.querySelector("#adicionar-item")?.addEventListener("click",()=>modalCadastro("item"));
  window.addEventListener("rpg:habilidade-adicionada",e=>{if(e.detail?.personagem_id===id)carregarHabilidades()});
  window.addEventListener("rpg:item-adicionado",e=>{if(e.detail?.personagem_id===id)carregarItens()});
  window.addEventListener("rpg:vontade-humana-atualizada",()=>{renderizarEfeitosCombate();atualizarPassivasGhoul();window.RPG_VONTADE_HUMANA?.renderizar()});
  window.addEventListener("rpg:uchiha-atualizada",e=>{if(e.detail?.personagem_id===id)renderizarEfeitosCombate()});
  window.addEventListener('rpg:kitsune-atualizada',e=>{if(e.detail?.personagem_id===id)renderizarEfeitosCombate()});
  window.addEventListener('rpg:vampiro-atualizado',e=>{if(e.detail?.personagem_id===id)renderizarEfeitosCombate()});
  window.addEventListener("rpg:ficha-atualizada",e=>{
    const atualizada=e.detail;if(atualizada?.id!==id)return;
    const trocarArte=(atualizada.raca!==undefined&&atualizada.raca!==personagem.raca)||(atualizada.etapa_raca!==undefined&&atualizada.etapa_raca!==personagem.etapa_raca);
    personagem={...personagem,...atualizada};window.RPG_VISUAIS_RACIAIS?.aplicar(personagem);
    renderizarEfeitosCombate();if(trocarArte)carregarHabilidades();atualizarBotoesKagune();atualizarPassivasGhoul();
  });
  if(!ehMestre)configurarDescricao(personagem,urlFoto,mostrarMensagem);else{const foto=await urlFoto(personagem.foto_path),preview=painelDesc.querySelector("#foto-descricao-mestre");if(foto&&preview)preview.src=foto;document.querySelector("#editar-personagem")?.addEventListener("click",alternarEdicao);painelDesc.querySelector("#editar-identidade-mestre")?.addEventListener("click",editarDescricao)}
  await Promise.all([carregarHabilidades(),carregarItens()]);configurarResetMestre();try{await configurarResetCompletoMestre()}catch(e){mostrarMensagem(e.message)}trocar("combate");
  await new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="../../../ficha-dados-v5.js?v=87";script.onload=resolve;script.onerror=reject;document.head.appendChild(script)});
  await window.atualizarFichaV5(personagem);
  window.RPG_FICHA_ESTADO?.renderizar();
  if(!ehMestre&&personagem.campanha==="Testes")configurarEdicaoTreino(personagem,auth,mostrarMensagem);
};
function montarDescricao(p){const origem=p.campanha==="Testes"?`<section class="origem-descricao-controle"><span>Origem atual</span><strong>${p.origem||"Desconhecida"}</strong><button id="alterar-origem" class="botao" type="button">Alterar a origem</button></section>`:`<label>Origem<input value="${p.origem||"Desconhecida"}" disabled><small>Na campanha principal, somente o Mestre pode alterar a origem.</small></label>`;return `<article class="editor-descricao-jogador"><header><div><span>Identidade do personagem</span><h1>Descrição</h1></div></header><form id="form-descricao"><div class="descricao-edicao-grade"><label class="foto-descricao"><input name="foto" type="file" accept="image/png,image/jpeg,image/webp"><img id="foto-descricao-preview" alt=""><span>Alterar imagem</span></label><div><label>Nome<input name="nome" maxlength="80" required></label>${origem}<label>História<textarea name="historia" maxlength="5000"></textarea></label><label>Personalidade<textarea name="personalidade" maxlength="2500"></textarea></label><label>Objetivos durante a campanha<textarea name="objetivos" maxlength="2500"></textarea></label><label>Anotações<textarea name="anotacoes" maxlength="5000"></textarea></label></div></div><footer><button class="botao principal" type="submit">Salvar descrição</button></footer></form><div class="respiro-ficha"></div></article>`}
function montarDescricaoMestreDireta(p){const e=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));return `<article class="editor-descricao-jogador descricao-mestre-direta"><header><div><span>Arquivo do personagem</span><h1>Descrição</h1></div><div><small>Edite a identidade e a história diretamente.</small><button id="editar-identidade-mestre" class="botao" type="button">✎ Editar identidade</button></div></header><div class="descricao-edicao-grade"><label class="foto-descricao"><img id="foto-descricao-mestre" alt=""><span>Alterar imagem</span><input data-field="foto" type="file" accept="image/png,image/jpeg,image/webp" disabled></label><div><label>Nome<input data-field="nome" value="${e(p.nome)}" disabled></label><label>Origem<select data-field="origem" disabled><option value="" ${!p.origem?"selected":""}>Origem não definida</option><option ${p.origem==="Nerd"?"selected":""}>Nerd</option><option ${p.origem==="Lutador"?"selected":""}>Lutador</option><option ${p.origem==="Bodybuilder"?"selected":""}>Bodybuilder</option></select></label><label>História<textarea data-field="historia" disabled>${e(p.historia)}</textarea></label><label>Personalidade<textarea data-field="personalidade" disabled>${e(p.personalidade)}</textarea></label><label>Objetivos durante a campanha<textarea data-field="objetivos" disabled>${e(p.objetivos)}</textarea></label><label>Anotações<textarea data-field="anotacoes" disabled>${e(p.anotacoes)}</textarea></label></div></div><div class="respiro-ficha"></div></article>`}
async function configurarDescricao(p,urlFoto,msg){const form=document.querySelector("#form-descricao");["nome","historia","personalidade","objetivos","anotacoes"].forEach(c=>form.elements[c].value=p[c]||"");const preview=document.querySelector("#foto-descricao-preview"),foto=await urlFoto(p.foto_path);if(foto)preview.src=foto;form.foto.onchange=()=>{if(form.foto.files[0])preview.src=URL.createObjectURL(form.foto.files[0])};document.querySelector("#alterar-origem")?.addEventListener("click",()=>abrirSeletorOrigem(window.RPG_FICHA_ESTADO?.personagem||p,msg));form.onsubmit=async e=>{e.preventDefault();const auth=window.RPG_AUTH,id=new URLSearchParams(location.search).get("id"),valores={nome:form.nome.value.trim(),historia:form.historia.value.trim(),personalidade:form.personalidade.value.trim(),objetivos:form.objetivos.value.trim(),anotacoes:form.anotacoes.value.trim()},arquivo=form.foto.files[0];if(arquivo){const ext=(arquivo.name.split(".").pop()||"jpg").toLowerCase(),path=`${auth.usuario.id}/${document.body.dataset.rpg}/personagens/${id}-${Date.now()}.${ext}`;const {error}=await auth.cliente.storage.from("personagens").upload(path,arquivo);if(error){msg(error.message);return}valores.foto_path=path}const {data,error}=await auth.cliente.from("personagens").update(valores).eq("id",id).eq("usuario_id",auth.usuario.id).select("*").single();if(error)msg(error.message);else{Object.assign(p,data);form.foto.value="";window.RPG_FICHA_ESTADO?.atualizar(data);document.querySelector("#nome-ficha").textContent=valores.nome;if(valores.foto_path)document.querySelector("#foto-ficha").src=preview.src;msg("Descrição atualizada!",true)}}}

function textoBonusOrigem(o){return [...Object.entries(o.pericias||{}).map(([n,v])=>`${v>0?"+":""}${v} em ${n}`),...Object.entries(o.atributos||{}).map(([n,v])=>`${v>0?"+":""}${v} em ${n.replace("apt_magica","Apt. Mágica").replace("presenca","Presença").replace("resistencia","Resistência").replace("agilidade","Agilidade").replace("forca","Força")}`)].join(" · ")}
function abrirSeletorOrigem(p,msg){const origens=window.RPG_ORIGENS||{},dialog=document.createElement("dialog");dialog.className="modal-origens";dialog.innerHTML='<section class="origens-etapa"><header><div><small>Campanha Testes</small><h2>Escolha uma origem</h2></div><button class="fechar-origens" type="button">×</button></header><div class="lista-origens-modal"></div><article class="detalhe-origem" hidden><img alt=""><div><small>Origem selecionada</small><h3></h3><p></p><strong></strong><button class="botao principal confirmar-origem" type="button"></button></div></article></section>';document.body.appendChild(dialog);const lista=dialog.querySelector(".lista-origens-modal"),detalhe=dialog.querySelector(".detalhe-origem");Object.entries(origens).forEach(([nome,o])=>{const b=document.createElement("button");b.type="button";b.className="opcao-origem-modal";b.innerHTML=`<img src="${o.imagem}" alt=""><strong>${nome}</strong><span>Ver detalhes →</span>`;b.onclick=()=>{lista.hidden=true;detalhe.hidden=false;detalhe.querySelector("img").src=o.imagem;detalhe.querySelector("h3").textContent=nome;detalhe.querySelector("p").textContent=o.descricao;detalhe.querySelector("strong").textContent=textoBonusOrigem(o);const confirmar=detalhe.querySelector(".confirmar-origem");confirmar.textContent=nome===p.origem?"Esta é sua origem atual":`Alterar origem para ${nome}`;confirmar.disabled=nome===p.origem;confirmar.onclick=async()=>{confirmar.disabled=true;confirmar.textContent="Alterando...";const {data,error}=await window.RPG_AUTH.cliente.from("personagens").update({origem:nome}).eq("id",p.id).eq("usuario_id",window.RPG_AUTH.usuario.id).eq("campanha","Testes").select("*").single();if(error){msg(error.message);confirmar.disabled=false;confirmar.textContent=`Alterar origem para ${nome}`;return}msg(`Origem alterada para ${nome}!`,true);Object.assign(p,data);dialog.close();if(window.RPG_FICHA_ESTADO)window.RPG_FICHA_ESTADO.atualizar(data);else location.reload()}};lista.appendChild(b)});dialog.querySelector(".fechar-origens").onclick=()=>dialog.close();dialog.addEventListener("close",()=>dialog.remove());dialog.showModal()}

function configurarEdicaoTreino(p,auth,msg){
  const topo=document.querySelector(".ficha-topo"),lapis=document.createElement("button");
  lapis.type="button";lapis.className="lapis-treino";lapis.title="Editar recursos da ficha";lapis.setAttribute("aria-label","Editar recursos da ficha");lapis.textContent="✎";topo.appendChild(lapis);
  const retrato=document.querySelector(".retrato-wrap"),colunaRetrato=document.createElement("div"),resetar=document.createElement("button");
  colunaRetrato.className="retrato-coluna-treino";retrato.parentNode.insertBefore(colunaRetrato,retrato);colunaRetrato.appendChild(retrato);
  resetar.type="button";resetar.className="resetar-ficha-treino";resetar.textContent="↻ Restaurar combate";resetar.title="Restaurar Vida, Defesa e Sanidade sem alterar o restante da ficha";colunaRetrato.insertBefore(resetar,retrato);
  let ativo=false;
  const campos={vida:{atual:"vida_atual",max:"vida_max",saida:"#vida-ficha",barra:"#barra-vida"},energia:{atual:"energia_atual",max:"energia_max",saida:"#energia-ficha",barra:"#barra-energia"},sanidade:{atual:"sanidade_atual",max:"sanidade_max",saida:"#sanidade-ficha",barra:"#barra-sanidade"}};
  window.addEventListener("rpg:ficha-atualizada",e=>{if(e.detail?.id===p.id)Object.assign(p,e.detail)});
  const atualizar=(dados,campo)=>{Object.assign(p,dados);if(window.RPG_FICHA_ESTADO){window.RPG_FICHA_ESTADO.atualizar({...dados,id:p.id});return}if(campo==="defesa"){document.querySelector(".defesa-pentagrama strong").textContent=p.defesa??10;document.querySelector('.controles-treino[data-campo="defesa"] .valor-controle').textContent=p.defesa??10;return}const c=campos[campo],atual=Number(p[c.atual])||0,max=Number(p[c.max])||0,texto=`${atual} / ${max}`;document.querySelector(c.saida).textContent=texto;document.querySelector(c.barra).style.setProperty("--valor",`${max?Math.max(0,Math.min(100,atual/max*100)):0}%`);document.querySelector(`.controles-treino[data-campo="${campo}"] .valor-controle`).textContent=texto};
  const ajustar=async(campo,delta,botao)=>{botao.disabled=true;const {data,error}=await auth.cliente.rpc("ajustar_recurso_treino",{alvo_personagem:p.id,campo_recurso:campo,variacao:delta});botao.disabled=false;if(error){msg(error.message);return}atualizar(data,campo);msg(`${campo[0].toUpperCase()+campo.slice(1)} ajustada!`,true)};
  const controles=(campo)=>{const d=document.createElement("div");d.className="controles-treino";d.dataset.campo=campo;const valor=document.createElement("strong");valor.className="valor-controle";valor.textContent=campo==="defesa"?(p.defesa??10):`${p[campos[campo].atual]??0} / ${p[campos[campo].max]??0}`;[[-5,"«"],[-1,"‹"],[null,valor],[1,"›"],[5,"»"]].forEach(([delta,conteudo])=>{if(delta===null){d.appendChild(conteudo);return}const b=document.createElement("button");b.type="button";b.textContent=conteudo;b.title=`${delta>0?"Aumentar":"Diminuir"} ${Math.abs(delta)}`;b.setAttribute("aria-label",b.title);b.onclick=()=>ajustar(campo,delta,b);d.appendChild(b)});return d};
  Object.keys(campos).forEach(campo=>document.querySelector(`.recurso.${campo}`)?.appendChild(controles(campo)));
  document.querySelector(".defesa-pentagrama")?.appendChild(controles("defesa"));
  resetar.onclick=async()=>{
    if(!confirm("Restaurar os recursos de combate? Vida voltará ao máximo, Defesa voltará para 10 e Sanidade voltará ao máximo permitido pela raça. Todo o restante da ficha será mantido."))return;
    resetar.disabled=true;resetar.textContent="Resetando...";
    try{const {data,error}=await auth.cliente.rpc("resetar_recursos_combate",{personagem_alvo:p.id});if(error)throw error;if(window.RPG_FICHA_ESTADO)window.RPG_FICHA_ESTADO.atualizar(data);else location.reload();msg("Vida, Defesa e Sanidade restauradas!",true)}
    catch(erro){msg(erro.message)}finally{resetar.disabled=false;resetar.textContent="↻ Restaurar combate"}
  };
  lapis.onclick=()=>{ativo=!ativo;document.body.classList.toggle("edicao-treino-ativa",ativo);lapis.classList.toggle("ativo",ativo);lapis.textContent=ativo?"✓":"✎"};
}
