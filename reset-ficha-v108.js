(() => {
 'use strict';
 if(window.RPG_RESET_FICHA_V108)return;
 function iniciar({auth,personagem,aoResetar}){
  if(auth?.perfil!=='mestre'||!personagem?.id)return;
  const painel=document.querySelector('#painel-descricao');if(!painel||painel.querySelector('[data-reset-ficha-v108]'))return;
  let p=personagem,ocupado=false,dialog=null;
  const botao=document.createElement('button');botao.type='button';botao.className='botao reset-ficha-v108';botao.dataset.resetFichaV108='1';botao.textContent='Resetar ficha do zero';
  (painel.querySelector('.editor-descricao-jogador header > div:last-child')||painel).append(botao);
  const avisar=t=>{const el=document.querySelector('#mensagem');if(el)el.textContent=t;const out=dialog?.querySelector('output');if(out)out.textContent=t};
  function abrir(){
   if(ocupado||dialog)return;
   if(document.body.classList.contains('edicao-direta-mestre')){avisar('Salve ou cancele a edição antes de resetar a ficha.');return}
   dialog=document.createElement('dialog');const d=dialog,tentativa=crypto.randomUUID();d.className='reset-modal-v108';d.setAttribute('aria-labelledby','reset-titulo-v108');
   d.innerHTML='<form><header><h2 id="reset-titulo-v108">Resetar ficha do zero</h2><button type="button" data-cancelar aria-label="Fechar">×</button></header><p data-personagem></p><ul><li>Nível e XP voltam a zero.</li><li>Atributos voltam a zero, com 5 pontos disponíveis.</li><li>Origem, raça, evolução racial e bônus de perícia são removidos.</li><li>Vida 15, Defesa 10, Energia 0 e Sanidade 100.</li><li>Habilidades raciais e cópias são removidas; outros efeitos ativos são encerrados.</li><li>O histórico da jornada e as rolagens pessoais são limpos.</li></ul><p>Nome, foto, textos da descrição, inventário e habilidades comuns serão preservados. Será criada uma cópia de segurança administrativa. Encerre qualquer confronto antes de continuar.</p><label>Digite RESETAR <input name="confirmacao" autocomplete="off" required pattern="RESETAR"></label><label class="reset-ciencia-v108"><input type="checkbox" name="ciencia" required> Entendi que o histórico será apagado desta ficha.</label><output role="status" aria-live="polite"></output><footer><button type="button" data-cancelar>Cancelar</button><button type="submit" class="reset-confirmar-v108" disabled>Confirmar reset</button></footer></form>';
   d.querySelector('[data-personagem]').textContent='Personagem: '+(p.nome||'Sem nome');
   const form=d.querySelector('form'),entrada=form.elements.confirmacao,ciencia=form.elements.ciencia,confirmar=form.querySelector('[type=submit]');
   const atualizar=()=>{confirmar.disabled=ocupado||entrada.value!=='RESETAR'||!ciencia.checked};entrada.addEventListener('input',atualizar);ciencia.addEventListener('change',atualizar);
   d.querySelectorAll('[data-cancelar]').forEach(b=>b.onclick=()=>{if(!ocupado)d.close()});
   d.addEventListener('cancel',e=>{if(ocupado)e.preventDefault()});
   d.addEventListener('close',()=>{d.remove();dialog=null;botao.focus()},{once:true});
   form.onsubmit=async e=>{
    e.preventDefault();if(ocupado||entrada.value!=='RESETAR'||!ciencia.checked)return;
    ocupado=true;botao.disabled=true;d.querySelectorAll('button,input').forEach(el=>el.disabled=true);avisar('Resetando a ficha com segurança…');
    let confirmado=false;
    try{
     const {data,error}=await auth.cliente.rpc('resetar_ficha_mestre_v108',{personagem_alvo:p.id,confirmacao:entrada.value,tentativa});if(error)throw error;
     if(data?.versao!==108||data.personagem?.id!==p.id)throw Error('O banco não confirmou o reset.');
     confirmado=true;p=data.personagem;await aoResetar(data);
     avisar(data.mensagem||'Ficha resetada com histórico limpo.');d.close();
    }catch(e){avisar(confirmado?'O banco confirmou o reset, mas a tela não sincronizou. Atualize a ficha para conferir.':/function|schema cache|v108/i.test(e.message||'')?'Execute database/RESET-FICHA-MESTRE-V108-EXECUTAR.sql no Supabase.':e.message||'Não foi possível resetar.');}
    finally{ocupado=false;botao.disabled=false;if(d.isConnected){d.querySelectorAll('button,input').forEach(el=>el.disabled=false);atualizar()}}
   };
   document.body.append(d);d.showModal();entrada.focus();
  }
  botao.onclick=abrir;
  window.addEventListener('rpg:ficha-atualizada',e=>{if(e.detail?.id===p.id)p={...p,...e.detail}});
 }
 window.RPG_RESET_FICHA_V108={iniciar};
})();
