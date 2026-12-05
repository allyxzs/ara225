(() => {
  'use strict';
  const KEY='ara225-nexo-tasks-v1';
  const $=s=>document.querySelector(s);
  const todayISO=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
  let tasks;try{tasks=JSON.parse(localStorage.getItem(KEY)||'null');if(!Array.isArray(tasks))tasks=[]}catch{tasks=[]}
  let view='all', query='', priorityFilter='all', sortBy='smart', toastTimer;
  const labels={all:'Visão geral',today:'Hoje',upcoming:'Próximas',done:'Concluídas'};
  const pLabel={high:'Alta',medium:'Média',low:'Baixa'};
  const fmtDate=iso=>{if(!iso)return 'Sem prazo';const d=new Date(iso+'T12:00:00');return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}).replace('.','')};
  const escapeText=s=>String(s??'');
  function save(){localStorage.setItem(KEY,JSON.stringify(tasks))}
  function suggestion(){
    const open=tasks.filter(t=>!t.done);if(!open.length)return 'Adicione uma tarefa e o Nexo sugere por onde começar.';
    const late=open.filter(t=>t.due&&t.due<todayISO()).length;
    if(late)return `Você tem ${late} ${late===1?'tarefa atrasada':'tarefas atrasadas'}. Resolver uma delas pode liberar espaço mental.`;
    const today=open.filter(t=>t.due===todayISO()).sort((a,b)=>rank(b.priority)-rank(a.priority));
    if(today.length)return `Comece por “${today[0].title}”. Ela vence hoje${today[0].priority==='high'?' e tem prioridade alta':''}.`;
    const next=open.filter(t=>t.due).sort((a,b)=>a.due.localeCompare(b.due))[0];
    if(next)return `Seu próximo prazo é ${fmtDate(next.due)}: “${next.title}”. Um pequeno avanço hoje ajuda.`;
    return `Você tem ${open.length} ${open.length===1?'tarefa aberta':'tarefas abertas'}. Escolha uma e avance por 15 minutos.`;
  }
  function rank(p){return p==='high'?3:p==='medium'?2:1}
  function visible(){return tasks.filter(t=>{
    if(view==='today'&&t.due!==todayISO())return false;
    if(view==='upcoming'&&(t.done||!t.due||t.due<=todayISO()))return false;
    if(view==='done'&&!t.done)return false;
    if(view!=='done'&&view!=='all'&&t.done)return false;
    if(view==='all'&&t.done)return false;
    if(priorityFilter!=='all'&&t.priority!==priorityFilter)return false;
    return !query||`${t.title} ${t.notes}`.toLowerCase().includes(query);
  }).sort((a,b)=>{
    if(sortBy==='date')return (a.due||'9999').localeCompare(b.due||'9999');
    if(sortBy==='priority')return rank(b.priority)-rank(a.priority)||(a.due||'9999').localeCompare(b.due||'9999');
    if(sortBy==='newest')return b.created-a.created;
    return (a.due||'9999').localeCompare(b.due||'9999')||rank(b.priority)-rank(a.priority)||b.created-a.created;
  })}
  function dateClass(t){return t.due&&t.due<todayISO()?'overdue':t.due===todayISO()?'today':''}
  function dateText(t){if(t.due&&t.due<todayISO())return `Atrasada · ${fmtDate(t.due)}`;if(t.due===todayISO())return 'Hoje';return fmtDate(t.due)}
  function render(){
    const open=tasks.filter(t=>!t.done), done=tasks.filter(t=>t.done), todays=open.filter(t=>t.due===todayISO());
    $('#stat-open').textContent=open.length;$('#stat-today').textContent=todays.length;$('#stat-done').textContent=done.length;
    $('#stat-rate').textContent=tasks.length?`${Math.round(done.length/tasks.length*100)}%`:'—';
    $('#nav-all').textContent=open.length;$('#nav-today').textContent=todays.length;
    $('#today-label').textContent=new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}).replace('.','');
    $('#date-sub').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',year:'numeric'});
    $('#insight-text').textContent=suggestion();$('#crumb-title').textContent=labels[view];
    const title={all:'Todas as tarefas',today:'Para hoje',upcoming:'Próximas tarefas',done:'Concluídas'}[view];$('#list-title').childNodes[0].textContent=title+' ';
    const list=visible();$('#list-total').textContent=list.length;
    const box=$('#task-list'),empty=$('#empty-state');box.replaceChildren();
    $('#empty-title').textContent=query?'Nenhum resultado por aqui.':view==='today'?'Seu dia está livre de tarefas.':view==='done'?'Ainda não há tarefas concluídas.':'Tudo começa com um próximo passo.';
    $('#empty-copy').textContent=query?'Tente buscar por outro termo ou ajuste os filtros.':view==='today'?'Adicione uma tarefa com prazo para hoje.':'Adicione uma tarefa para o Nexo ajudar você a organizar o dia.';
    empty.classList.toggle('show',list.length===0);
    for(const t of list){
      const row=document.createElement('article');row.className='task-row'+(t.done?' is-done':'');
      const check=document.createElement('button');check.className='check';check.setAttribute('aria-label',t.done?'Reabrir tarefa':'Concluir tarefa');check.textContent=t.done?'✓':'';check.onclick=()=>{t.done=!t.done;save();render();toast(t.done?'Tarefa concluída. Bom trabalho!':'Tarefa reaberta.')};
      const main=document.createElement('div');main.className='task-main';const title=document.createElement('span');title.className='task-title';title.textContent=escapeText(t.title);main.append(title);
      if(t.notes){const note=document.createElement('span');note.className='task-notes';note.textContent=escapeText(t.notes);main.append(note)}
      const badge=document.createElement('span');badge.className=`badge priority-${t.priority}`;badge.textContent=`${t.priority==='high'?'↑':t.priority==='low'?'↓':'•'} ${pLabel[t.priority]}`;
      const date=document.createElement('span');date.className='task-date '+(t.done?'':dateClass(t));date.textContent=t.done?'Concluída':dateText(t);
      const del=document.createElement('button');del.className='delete-task';del.setAttribute('aria-label',`Excluir ${t.title}`);del.title='Excluir tarefa';del.textContent='×';del.onclick=()=>{tasks=tasks.filter(x=>x.id!==t.id);save();render();toast('Tarefa removida.')};
      row.append(check,main,badge,date,del);box.append(row);
    }
    $('#clear-done').style.visibility=done.length?'visible':'hidden';
    $('#footer-text').textContent=`${open.length} ${open.length===1?'tarefa em aberto':'tarefas em aberto'} · salvamento automático neste dispositivo`;
  }
  function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2400)}
  function openDialog(){$('#task-form').reset();$('#task-priority').value='medium';$('#task-date').value='';$('#task-dialog').showModal();$('#task-title').focus()}
  function closeDialog(){$('#task-dialog').close()}
  function updateHint(){const due=$('#task-date').value;const text=due&&due<todayISO()?'Esse prazo já passou. Que tal escolher uma nova data?':due===todayISO()?'Prazo para hoje: avalie se esta tarefa deve ser prioridade alta.':'O Nexo sugere prioridade com base no prazo e no contexto.';$('#agent-hint').lastElementChild.textContent=text}
  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x===b));render()}));
  $('#new-task-btn').onclick=openDialog;$('#empty-add').onclick=openDialog;$('#close-dialog').onclick=closeDialog;$('#cancel-dialog').onclick=closeDialog;
  $('#task-date').addEventListener('change',updateHint);
  $('#task-form').addEventListener('submit',e=>{e.preventDefault();const title=$('#task-title').value.trim();if(!title)return;const due=$('#task-date').value;let priority=$('#task-priority').value;if(due===todayISO()&&priority==='low')priority='medium';tasks.unshift({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),title,notes:$('#task-notes').value.trim(),due,priority,done:false,created:Date.now()});save();closeDialog();render();toast('Tarefa adicionada ao seu planejamento.')});
  $('#search').addEventListener('input',e=>{query=e.target.value.trim().toLowerCase();render()});$('#priority-filter').addEventListener('change',e=>{priorityFilter=e.target.value;render()});$('#sort-select').addEventListener('change',e=>{sortBy=e.target.value;render()});
  $('#clear-done').onclick=()=>{const n=tasks.filter(t=>t.done).length;tasks=tasks.filter(t=>!t.done);save();render();toast(`${n} ${n===1?'tarefa concluída removida':'tarefas concluídas removidas'}.`)};
  $('#export-btn').onclick=()=>{const blob=new Blob([JSON.stringify({app:'ARA 225 Nexo',version:1,exportedAt:new Date().toISOString(),tasks},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ara225-nexo-backup.json';a.click();URL.revokeObjectURL(a.href);toast('Backup exportado.')};
  $('#import-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text()),items=Array.isArray(data)?data:data.tasks;if(!Array.isArray(items)||items.some(t=>!t||typeof t.title!=='string'))throw Error('invalid');tasks=items.map(t=>({id:String(t.id||Date.now()+Math.random()),title:t.title.slice(0,120),notes:String(t.notes||'').slice(0,300),due:/^\d{4}-\d{2}-\d{2}$/.test(t.due||'')?t.due:'',priority:['high','medium','low'].includes(t.priority)?t.priority:'medium',done:Boolean(t.done),created:Number(t.created)||Date.now()}));save();render();toast('Backup importado com sucesso.')}catch{toast('Não foi possível ler esse arquivo JSON.')}e.target.value=''});
  render();
})();
