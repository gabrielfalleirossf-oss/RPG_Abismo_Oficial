(() => {
 'use strict';if(document.body.dataset.rpg!=='abismo'||window.RPG_UCHIHA_BONUS_V122)return;
 const id=new URLSearchParams(location.search).get('id');let personagem,auth,estado=null,erro='',lendo=false,pendente=false,geracao=0,timer,intervalo,encerrado=false;
 const valido=p=>p?.id===id&&p.raca==='Uchiha'&&p.rpg!=='marvel';
 const ativo=p=>valido(p)&&Number(p.etapa_raca)>=1&&estado?.personagem_id===p.id&&estado.ativo===true&&!erro;
 const txt=(el,s)=>{if(el&&el.textContent!==s)el.textContent=s};
 function publicar(){
  window.RPG_FICHA_ESTADO?.renderizar();
  window.dispatchEvent(new CustomEvent('rpg:sharingan-bonus-v122',{detail:{personagem_id:id,ativo:ativo(personagem)}}));
  renderizar();
 }
 function renderizar(){
  let box=document.querySelector('[data-sharingan-bonus-v122]');if(!valido(personagem)){box?.remove();return}
  if(!box){const anchor=document.querySelector('#painel-habilidades .painel-recurso-topo')||document.querySelector('#painel-combate .ficha-identidade');if(!anchor)return;box=document.createElement('p');box.dataset.sharinganBonusV122='1';box.className='sharingan-bonus-v122';box.setAttribute('role','status');box.setAttribute('aria-live','polite');anchor.after(box)}
  box.dataset.ativo=String(ativo(personagem));
  txt(box,erro||(!estado?'Conferindo os bônus do Sharingan no servidor…':Number(personagem.etapa_raca)<1?'Sharingan ainda não despertou · sem bônus oculares.':ativo(personagem)?'Sharingan ativo · +3 Agilidade · +1 Presença · +10 Percepção · +6 Esquiva e Bloqueio.':'Sharingan desligado · bônus oculares inativos. Os pontos-base e os bônus de origem permanecem.'));
 }
 async function atualizar(){
  if(!auth||!id||encerrado||!valido(personagem)){estado=null;erro='';publicar();return}
  if(lendo){pendente=true;return}lendo=true;pendente=false;const g=geracao;
  try{const{data,error}=await auth.cliente.rpc('obter_bonus_sharingan_v122',{personagem_alvo:id});if(error)throw error;if(data?.versao!==122||data.personagem_id!==id||typeof data.ativo!=='boolean')throw Error('Resposta de bônus inválida. Execute a correção Sharingan V122 no Supabase.');if(g!==geracao||encerrado)return;const mudou=JSON.stringify(estado)!==JSON.stringify(data)||!!erro;estado=data;erro='';if(mudou)publicar();else renderizar()}
  catch(e){if(g===geracao&&!encerrado){estado=null;erro=/function|schema cache|PGRST202/i.test(e.message||'')?'Execute a correção Sharingan V122 no Supabase para conferir os bônus oculares.':(e.message||'Não foi possível conferir os bônus.');publicar()}}
  finally{lendo=false;if(pendente&&!encerrado){pendente=false;timer=setTimeout(()=>void atualizar(),0)}}
 }
 function agendar(invalidar=false){if(encerrado)return;if(invalidar){++geracao;estado=null;erro='';publicar()}clearTimeout(timer);timer=setTimeout(()=>void atualizar(),50)}
 function registrar(p,acesso){if(p?.id!==id)return;const mudou=personagem?.raca!==p.raca||personagem?.etapa_raca!==p.etapa_raca;personagem={...p};auth=acesso;encerrado=false;if(mudou){++geracao;estado=null;erro=''}renderizar();void atualizar();if(!intervalo)intervalo=setInterval(()=>{if(!document.hidden&&valido(personagem))void atualizar()},1800)}
 window.addEventListener('rpg:uchiha-atualizada',e=>{if(e.detail?.personagem_id===id)agendar(true)});
 window.addEventListener('rpg:ficha-atualizada',e=>{if(e.detail?.id!==id)return;const mudou=(e.detail.raca!==undefined&&personagem?.raca!==e.detail.raca)||(e.detail.etapa_raca!==undefined&&personagem?.etapa_raca!==e.detail.etapa_raca);personagem={...personagem,...e.detail};if(mudou)agendar(true);else renderizar()});
 window.addEventListener('focus',()=>{if(valido(personagem))agendar()});
 window.addEventListener('pagehide',()=>{encerrado=true;++geracao;clearTimeout(timer);clearInterval(intervalo);intervalo=null});
 window.addEventListener('pageshow',e=>{if(e.persisted&&personagem&&auth)registrar(personagem,auth)});
 window.RPG_UCHIHA_BONUS_V122={ativo,registrar,atualizar,renderizar,get estado(){return estado},get erro(){return erro}};
})();
