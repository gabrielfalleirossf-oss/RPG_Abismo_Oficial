(() => {
 'use strict';
 if(window.RPG_RESULTADO_COMBATE_V101)return;
 const lista=x=>Array.isArray(x)&&x.length?x.join(' · '):'sem rolagem';
 function linhas(e){
  if(e.tipo==='resolucao'){
   const ataque=Number(e.ataque_total)||0,defesa=e.defesa_total==null?null:Number(e.defesa_total);
   const a=e.atacante_nome||'Atacante',d=e.defensor_nome||'Defensor';
   const detalhes=[`${a} — ${e.ataque_pericia||'Ataque'}: dados ${lista(e.ataque_dados)} · bônus ${e.ataque_bonus??0} → ${ataque}.`];
   let titulo;
   if(e.guardiao_interceptou){titulo=`O Guardião interceptou o golpe contra ${d}.`;detalhes.push(`Guardião: −${e.guardiao_dano||0} de Vida. Dano excedente: ${e.guardiao_excesso||0}; aplica as proteções e vulnerabilidades da Fada.`)}
   else if(e.acerto_garantido){titulo=e.acertou?`${a} acertou ${d} automaticamente.`:`${d} não recebeu dano: proteção da forma ativa.`;detalhes.splice(0,1,e.kitsune_v117?.fada_v118&&e.kitsune_v117?.chave?.startsWith('girassol')?'Girassol — acerto garantido da configuração. Sem rolagem de ataque ou defesa.':`${e.ataque_pericia||'Ataque'} — poder ${e.kitsune_v117?.poder_atacante??'—'} contra ${e.kitsune_v117?.poder_alvo??'—'}. Sem rolagem de ataque ou defesa.`)}
   else if(e.esquiva_automatica){titulo=`${d} evitou o golpe com ${e.defesa||e.defesa_pericia||'Salto de Kagune'}.`;detalhes.push('Esquiva automática: não há dado nem disputa de defesa.');}
   else{
    detalhes.push(`${d} — ${e.defesa||e.defesa_pericia||'Defesa'}: dados ${lista(e.dados)}${defesa==null?'':` · bônus ${e.defesa_bonus??0} → ${defesa}`}.`);
    if((e.defesa||e.defesa_pericia)==='Sem defesa')titulo=`${a} acertou: não houve defesa.`;
    else if(defesa===ataque)titulo=`Empate em ${ataque}: ${d} venceu a defesa.`;
    else titulo=`${e.acertou?a:d} venceu por ${Math.abs(ataque-(defesa||0))} (${ataque} × ${defesa}).`;
   }
   detalhes.push(`Dano: ${e.dano||0} · Defesa −${e.dano_defesa||0} · Vida −${e.dano_vida||0}.`);
   if(e.dano_formula)detalhes.push(`Dano ${e.dano_formula}: dados ${lista(e.dano_dados)}.`);
   if(e.kitsune_v117?.fada_v118&&e.kitsune_v117?.chave==='fossilizacao'&&e.acertou)detalhes.push('Lança fixada: retire-a gastando sua ação, sem teste. Após duas rodadas sem retirada, a Fossilização causa morte.');
   if(e.paralisia_acao)detalhes.push(e.paralisia_reacao?'Paralisia: próxima ação e reações bloqueadas até passar essa ação.':'Paralisia: perde a próxima ação; pode reagir.');
   if(e.teste_instinto?.dados)detalhes.push(`Vontade: dados ${lista(e.teste_instinto.dados)} · total ${e.teste_instinto.total} contra CD ${e.teste_instinto.dificuldade} — ${e.teste_instinto.sucesso?'SUCESSO':'FALHA'}.`);
   if(e.vencedor_equipe)detalhes.push(`Confronto encerrado — equipe vencedora: ${e.vencedor_equipe}.`);
   return {titulo,detalhes};
  }
  if(e.tipo==='iniciativa')return {titulo:e.vencedor_nome?`${e.vencedor_nome} venceu a iniciativa${Number(e.diferenca)>0?' por '+e.diferenca:' no desempate'}.`:`${e.ator_nome||'Combatente'} rolou Iniciativa: ${e.total}.`,detalhes:[`Dados: ${lista(e.dados)} · melhor ${e.melhor??e.total}${e.bonus?' + '+e.bonus:''} = ${e.total}.`]};
  return {titulo:e.mensagem||`${e.ator_nome||'Combatente'} — ${e.pericia||e.tipo}: ${e.total??''}`,detalhes:e.dados?[`Dados: ${lista(e.dados)} · melhor ${e.melhor??e.total}${e.bonus?' + '+e.bonus:''} = ${e.total}.`]:[]};
 }
 function apresentar(e){
  if(!e)return;const box=document.querySelector('#resultado-dados');if(!box)return;
  const r=linhas(e),strong=document.createElement('strong');strong.textContent=r.titulo;
  box.replaceChildren(strong);box.classList.add('resultado-grupo-v101');
  box.classList.toggle('resultado-critico',Array.isArray(e.dados)&&e.dados.includes(20));
  for(const texto of r.detalhes){const p=document.createElement('p');p.textContent=texto;box.append(p)}
 }
 window.RPG_RESULTADO_COMBATE_V101={apresentar,linhas};
})();
