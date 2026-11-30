(()=>{
"use strict";
if(window.__RPG_SISTEMA_RACIAL_V87__)return;window.__RPG_SISTEMA_RACIAL_V87__=true;
const qs=new URLSearchParams(location.search),id=qs.get("id");
let auth=null,personagem=null,confronto=null,canal=null,processandoTurno=false;
const mestre=()=>auth?.perfil==="mestre";
const numero=v=>Number(v)||0;
const ativa=p=>p?.estado_racial?.kagune_ativa===true||p?.estado_racial?.kagune_ativa==="true";
const esperar=async()=>window.RPG_AUTH||new Promise(resolve=>document.addEventListener("rpg:auth-pronto",e=>resolve(e.detail),{once:true}));
const mensagem=(texto,sucesso=false)=>{const alvo=document.querySelector("#mensagem");if(alvo){alvo.textContent=texto;alvo.classList.toggle("sucesso",sucesso)}else alert(texto)};

async function buscarPersonagem(){
  const {data,error}=await auth.cliente.from("personagens").select("*").eq("id",id).maybeSingle();
  if(error)throw error;personagem=data;return data;
}
function valorAtributo(nome){
  const exibido=Number(document.querySelector(`.atributo[data-atributo="${nome}"] strong`)?.textContent);
  return Number.isFinite(exibido)?exibido:numero(personagem?.[nome]);
}
function bonusPericia(nome){
  const linha=[...document.querySelectorAll("#lista-pericias .pericia")].find(x=>(x.dataset.pericia||x.children?.[0]?.textContent||"").trim()===nome);
  return numero(linha?.children?.[2]?.textContent)+numero(linha?.children?.[3]?.textContent);
}
function fecharDialogo(dialogo,valor){dialogo.returnValue=String(valor);dialogo.close()}

function testeVontade(dificuldade,contexto="superar o instinto Ghoul"){
  return new Promise(resolve=>{
    const anterior=document.querySelector("#teste-vontade-racial-v86");if(anterior)anterior.remove();
    const presenca=valorAtributo("presenca"),quantidade=Math.min(5,Math.max(1,presenca)),bonus=bonusPericia("Vontade");
    const d=document.createElement("dialog");d.id="teste-vontade-racial-v86";d.className="modal-racial-v86";
    d.innerHTML=`<article><header><small>CONTROLE DO INSTINTO</small><h2>Teste de Vontade</h2><button type="button" data-fechar>×</button></header><p>Para ${contexto}, obtenha <strong>${dificuldade} ou mais</strong>.</p><div class="formula-racial-v86"><span>${quantidade}d20</span><b>${bonus>=0?"+":"−"} ${Math.abs(bonus)} Vontade</b></div><div class="resultado-vontade-v86"><span>Aguardando rolagem</span></div><footer><button type="button" data-cancelar>Cancelar</button><button type="button" class="principal" data-rolar>Rolar Vontade</button></footer></article>`;
    document.body.appendChild(d);let concluido=false;
    const cancelar=()=>{if(!concluido){concluido=true;resolve(false)}d.close()};
    d.querySelector("[data-fechar]").onclick=cancelar;d.querySelector("[data-cancelar]").onclick=cancelar;
    d.addEventListener("cancel",e=>{e.preventDefault();cancelar()});d.addEventListener("close",()=>d.remove());
    d.querySelector("[data-rolar]").onclick=async()=>{
      const botao=d.querySelector("[data-rolar]");botao.disabled=true;
      const dados=Array.from({length:quantidade},()=>Math.floor(Math.random()*20)+1),melhor=Math.max(...dados),total=melhor+bonus,passou=total>=dificuldade;
      d.querySelector(".resultado-vontade-v86").innerHTML=`<small>${dados.join(" · ")}</small><strong>${melhor}${bonus?` ${bonus>0?"+":"−"} ${Math.abs(bonus)}`:""} = ${total}</strong><b class="${passou?"sucesso":"falha"}">${passou?"SUCESSO":"FALHA"}</b>`;
      if(!mestre())await auth.cliente.from("rolagens_campanha").insert({personagem_id:id,usuario_id:auth.usuario.id,rpg:personagem.rpg,campanha:personagem.campanha,jogador_nome:auth.acesso?.nome_exibicao||"Jogador",personagem_nome:personagem.nome,faces:20,resultados:dados,total:dados.reduce((a,b)=>a+b,0),origem:`Vontade racial CD ${dificuldade}`,critico:dados.includes(20)});
      botao.textContent="Continuar";botao.disabled=false;botao.onclick=()=>{if(!concluido){concluido=true;resolve(passou)}d.close()};
    };
    d.showModal();
  });
}

async function autorizarAcao(tipo,detalhe=null){
  try{await buscarPersonagem()}catch(e){mensagem(e.message);return false}
  if(personagem?.raca!=="Ghoul")return true;
  const sanidade=numero(personagem.sanidade_atual),etapa=numero(personagem.etapa_raca);
  if(sanidade<=0){mensagem(`O instinto tomou ${personagem.nome}: com Sanidade zerada não é possível ${tipo==="defesa"?"se defender":tipo==="item"?"usar itens":"usar habilidades"}.`);return false}
  if(tipo==="habilidade"&&detalhe?.chave_racial==="salto-kagune"&&!ativa(personagem)){mensagem("O Salto de Kagune exige que as Kagunes estejam expostas.");return false}
  if(etapa===2&&ativa(personagem)&&(tipo==="habilidade"||tipo==="item")){mensagem("Com as três Kagunes expostas, o Ghoul não consegue usar itens ou habilidades. Recolha-as primeiro com um teste de Vontade 17.");return false}
  if(sanidade<30)return testeVontade(15,tipo==="defesa"?"tentar se defender":tipo==="item"?"usar este item":"usar esta habilidade");
  return true;
}

async function alternarKagune(){
  await buscarPersonagem();if(personagem.raca!=="Ghoul")return;
  const estavaAtiva=ativa(personagem),etapa=numero(personagem.etapa_raca),sanidade=numero(personagem.sanidade_atual);
  if(etapa>=3){mensagem("Na forma de Quatro Kagunes, os bônus são permanentes e a Sanidade permanece zerada.");return}
  if(sanidade<=0){mensagem("Com a Sanidade zerada, o Ghoul perdeu o controle e não consegue manipular suas Kagunes.");return}
  let aprovado=false;if(estavaAtiva&&etapa===2){aprovado=await testeVontade(17,"recolher as três Kagunes");if(!aprovado){mensagem("A fera resistiu: as três Kagunes continuam expostas.");return}}else if(sanidade<30){aprovado=await testeVontade(15,estavaAtiva?"recolher a Kagune":"expor a Kagune");if(!aprovado){mensagem("O instinto Ghoul venceu o teste de controle.");return}}
  const {data,error}=await auth.cliente.rpc("alternar_kagune",{personagem_alvo:id,teste_aprovado:aprovado});if(error){mensagem(error.message);return}
  mensagem(data?.ativa?`${data.quantidade} Kagune${data.quantidade>1?"s":""} exposta${data.quantidade>1?"s":""}. Bônus raciais ativados.`:"Kagunes recolhidas. Bônus temporários desativados.",true);
  setTimeout(()=>location.reload(),450);
}

async function iniciarSessao(){
  if(!mestre()||!confirm(`Iniciar uma nova sessão para ${personagem.nome} e restaurar a Sanidade do Uchiha?`))return;
  const {error}=await auth.cliente.rpc("iniciar_nova_sessao_racial",{personagem_alvo:id});if(error)return mensagem(error.message);
  mensagem("Nova sessão iniciada. A Sanidade do Uchiha foi restaurada.",true);setTimeout(()=>location.reload(),400);
}

async function abrirCopia(){
  if(!mestre())return mensagem("Somente o Mestre confirma uma habilidade presenciada.");
  const {data:personagens,error:e1}=await auth.cliente.from("personagens").select("id,nome").eq("rpg",personagem.rpg).eq("campanha",personagem.campanha).neq("id",id).order("nome");if(e1)return mensagem(e1.message);
  const ids=(personagens||[]).map(p=>p.id);let habilidades=[];
  if(ids.length){const {data,error}=await auth.cliente.from("habilidades_personagem").select("id,personagem_id,nome,categoria_magica,tipo_uso").in("personagem_id",ids).eq("origem_habilidade","comum").order("nome");if(error)return mensagem(error.message);habilidades=data||[]}
  const nomes=Object.fromEntries((personagens||[]).map(p=>[p.id,p.nome])),d=document.createElement("dialog");d.className="modal-racial-v86 copia-carmesim-v86";
  d.innerHTML=`<article><header><small>SHARINGAN</small><h2>Registrar Cópia Carmesim</h2><button type="button" data-fechar>×</button></header><p>Escolha uma habilidade comum que este Uchiha presenciou na sessão. A cópia anterior será substituída.</p><div class="lista-copia-v86">${habilidades.length?habilidades.map(h=>`<button type="button" data-habilidade="${h.id}"><small>${nomes[h.personagem_id]||"Personagem"}</small><strong>${h.nome}</strong><span>${h.categoria_magica||"técnica"} · ${(h.tipo_uso||"ação").replaceAll("_","/")}</span></button>`).join(""):"<em>Nenhuma habilidade comum disponível em outros personagens desta campanha.</em>"}</div><p class="status-copia-v86"></p><footer><button type="button" data-fechar>Cancelar</button></footer></article>`;
  document.body.appendChild(d);d.querySelectorAll("[data-fechar]").forEach(x=>x.onclick=()=>d.close());d.addEventListener("close",()=>d.remove());
  d.querySelectorAll("[data-habilidade]").forEach(x=>x.onclick=async()=>{d.querySelectorAll("button").forEach(b=>b.disabled=true);d.querySelector(".status-copia-v86").textContent="Gravando a técnica observada...";const {error}=await auth.cliente.rpc("copiar_habilidade_carmesim",{personagem_alvo:id,habilidade_fonte:x.dataset.habilidade});if(error){d.querySelector(".status-copia-v86").textContent=error.message;d.querySelectorAll("button").forEach(b=>b.disabled=false);return}d.close();mensagem("Habilidade copiada e adicionada ao arsenal do Uchiha.",true);window.dispatchEvent(new CustomEvent("rpg:habilidade-adicionada",{detail:{personagem_id:id}}))});
  d.showModal();
}

function painelEstado(){
  const raiz=document.querySelector(".progressao-racial-v62");if(!raiz||raiz.querySelector(".estado-racial-v86")||!personagem?.raca)return false;
  const p=document.createElement("section");p.className="estado-racial-v86";
  if(personagem.raca==="Ghoul"){
    const etapa=numero(personagem.etapa_raca),ligada=ativa(personagem),qtd=ligada?numero(personagem.estado_racial?.kagunes_expostas)||etapa+1:0,permanente=etapa>=3;
    p.innerHTML=`<div><small>ESTADO DA KAGUNE</small><strong>${permanente?"Predador completo":ligada?`${qtd} Kagune${qtd>1?"s":""} exposta${qtd>1?"s":""}`:"Kagune recolhida"}</strong><span>${permanente?"Bônus raciais permanentes · Sanidade zerada":ligada?"Bônus ativos · −5 Sanidade no início do turno":"Bônus raciais adormecidos"}</span></div><button type="button" ${permanente?"disabled":""}>${permanente?"Forma permanente":ligada?"Recolher Kagune":"Expor Kagune"}</button>`;
    p.querySelector("button").onclick=alternarKagune;
  }else if(personagem.raca==="Uchiha"){
    const etapa=numero(personagem.etapa_raca),nomes=["Sharingan adormecido","Sharingan de Um Tomoe","Cópia Carmesim","Cópia Carmesim Aprimorada","Mangekyou Sharingan"];
    p.innerHTML=`<div><small>ESTADO OCULAR</small><strong>${nomes[etapa]||"Linagem Uchiha"}</strong><span>${etapa<2?"Nenhuma habilidade racial disponível.":etapa===4?"Poderes do Mangekyou aguardam a definição do Mestre.":"Habilidades raciais sincronizadas automaticamente."} Sanidade não se recupera até a próxima sessão.</span></div>${mestre()?'<button type="button">Iniciar nova sessão</button>':""}`;
    p.querySelector("button")?.addEventListener("click",iniciarSessao);
  }else return true;
  raiz.querySelector(".bonus-raciais-v62")?.before(p);return true;
}

async function processarTurno(){
  if(processandoTurno||!confronto?.id)return;processandoTurno=true;
  try{const {data}=await auth.cliente.rpc("processar_turno_racial",{confronto_alvo:confronto.id});if(data?.personagem_id===id){personagem.vida_atual=data.vida_atual;personagem.sanidade_atual=data.sanidade_atual;mensagem(`Instinto Ghoul: +2 Vida${data.kagune_ativa?" e −5 Sanidade":""}.`,true);setTimeout(()=>location.reload(),650)}}finally{processandoTurno=false}
}
async function observarCombate(){
  const {data}=await auth.cliente.from("confrontos").select("*").eq("ativo",true).or(`personagem_a_id.eq.${id},personagem_b_id.eq.${id}`).order("criado_em",{ascending:false}).limit(1).maybeSingle();confronto=data;if(confronto)processarTurno();
  canal=auth.cliente.channel(`racial-v86-${id}`).on("postgres_changes",{event:"UPDATE",schema:"public",table:"confrontos",filter:`rpg=eq.${personagem.rpg}`},payload=>{if(payload.new?.id!==confronto?.id)return;confronto=payload.new;processarTurno()}).subscribe();
}
async function iniciar(){
  if(document.body.dataset.rpg!=="abismo"||!id)return;auth=await esperar();
  try{await buscarPersonagem();const {error}=await auth.cliente.rpc("sincronizar_habilidades_raciais",{personagem_alvo:id});if(error)throw error;await buscarPersonagem();setTimeout(()=>window.dispatchEvent(new CustomEvent("rpg:habilidade-adicionada",{detail:{personagem_id:id}})),1200)}catch(e){console.error("Sistema racial V87:",e);mensagem(/sincronizar_habilidades_raciais/.test(e.message||"")?"Execute o arquivo RACAS-HABILIDADES-V87 no Supabase antes de usar o sistema racial.":e.message);return}
  let tentativas=0;const timer=setInterval(()=>{if(painelEstado()||++tentativas>35)clearInterval(timer)},250);painelEstado();observarCombate();
}
window.RPG_RACIAL={autorizarAcao,alternarKagune,abrirCopia,testeVontade,iniciarSessao,get personagem(){return personagem}};
document.addEventListener("DOMContentLoaded",iniciar);
})();
