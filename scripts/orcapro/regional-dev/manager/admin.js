'use strict';
const $=id=>document.getElementById(id),url='https://api.gestaodepredios.com.br/api/v1/orcapro/admin/regional';
const gids={
 CE:['.xls,.xlsx','Selecione as quatro planilhas de insumos e composições da SEINFRA. Use os nomes originais, como 028 e 028.1, ou identifique os regimes com SD e CD. Informe o mês da publicação.'],
 SE:['.txt','Selecione juntos os TXT da ORSE. São usados período, cadastros de serviços e insumos, preços, composição, equipamentos e mão de obra de equipamentos. Pode selecionar o conjunto completo.'],
 RJ:['.rar,.xls,.xlsx','Selecione o RAR da EMOP ou as seis planilhas da mesma competência com os prefixos COMP, DIPR, ELEM, EMOP, MAT e REUT.'],
 MG:['.xlsx','Selecione os dois relatórios XLSX de composição do SICOR da Região Central, com e sem desoneração. Mantenha os nomes originais iniciados por ano e mês.'],
 GO:['.pdf','Obras civis da GOINFRA. Selecione cinco PDFs com texto pesquisável da mesma data-base. Use um de material e dois pares de mão de obra e composição do serviço, identificados por SD e CD no nome.'],
 ES:['.xlsx','Selecione as três planilhas XLSX de Edificações do DER/ES, com os nomes originais de insumos, serviços e composições.']
};
const actions={review:'Revisar classificação',archive:'Arquivar',restore:'Reabrir como rascunho',default:'Usar como padrão',publish:'Publicar',validate:'Validar edição',import:'Importar'},statuses={draft:'Rascunho',published:'Publicada',validated:'Validada',archived:'Arquivada'},types={added:'Inclusão',changed:'Alteração',removed:'Retirada'};
const el=(tag,s='',cls='')=>{const e=document.createElement(tag);e.textContent=s;e.className=cls;return e},fmt=x=>Number(x).toLocaleString('pt-BR',{maximumFractionDigits:9}),price=x=>x==null||x===''?'—':fmt(x);
let state,u='CE',lock=false,showing;
function notice(s,error=false){$('notice').textContent=s;$('notice').className=error?'bad':''}
async function busy(fn){
 if(lock)return;lock=true;$('private').inert=true;$('progress').hidden=false;$('reload').disabled=true;
 try{await fn()}catch(e){notice(e.message,true);$('notice').scrollIntoView({block:'center'})}
 finally{lock=false;$('private').inert=false;$('progress').hidden=true;$('reload').disabled=false}
}
async function api(body,id){
 const r=await fetch(url+(id?'/'+id:''),{credentials:'include',cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 const a=await r.json().catch(()=>null);
 if([401,403].includes(r.status))throw Error('Acesso restrito. Entre no OrçaPro de desenvolvimento como administrador e abra a Base de dados.');
 if(!r.ok||!a)throw Error(a?.message||'Não foi possível confirmar a operação. Atualize a lista antes de repetir.');
 return a;
}
function button(s,fn,cls){const b=el('button',s,cls);b.type='button';b.onclick=()=>busy(fn);return b}
function line(id,items){const tr=el('tr');for(const text of items)tr.append(el('td',text));$(id).append(tr);return tr}
const entries=()=>state.editions.filter(r=>r.u===u),label=id=>entries().find(r=>r.id===id)?.ref||state.tables[u].ref+' · integrada';
function display(reset=false){
 $('private').hidden=false;$('report').hidden=true;$('validate').replaceChildren();showing=null;
 const t=state.tables[u],active=state.defaults[u]||'';
 $('tabs').replaceChildren();
 for(const k in gids){const b=button(state.tables[k].name,()=>{u=k;notice('');display(true)});b.setAttribute('aria-current',k===u?'true':'false');$('tabs').append(b)}
 $('title').textContent='Importar edição · '+t.name;$('guide').textContent=gids[u][1];$('default').textContent='Padrão · '+label(active);
 if(reset){$('upload').reset();$('selection').textContent='Selecione os arquivos desta edição de uma vez.'}
 $('files').accept=gids[u][0];$('against').replaceChildren(new Option(label(''),''));
 $('rows').replaceChildren();
 for(const r of [{...t,id:'',status:'base'},...entries()]){
  const st=r.status,tr=line('rows',[label(r.id),st==='base'?'Integrada':statuses[st]+(r.errors?' · revisar':''),fmt(r.inputs),fmt(r.comps)]),td=el('td');
  tr.append(td);if(active===r.id)tr.firstChild.append(el('span',' · padrão','active'));
  const act=key=>td.append(button(actions[key],()=>change(key,r),key==='publish'?'primary':''));
  if(r.id)td.append(button(st==='draft'?'Conferir e validar':'Relatório',()=>report(r)));
  if(st==='published')$('against').add(new Option(r.ref,r.id));
  if(st==='validated')act('publish');
  if((st==='published'||st==='base')&&active!==r.id)act('default');
  if(st==='archived')act('restore');else if(r.id&&active!==r.id)act('archive');
 }
 $('against').value=active;
 $('events').replaceChildren(...state.events.filter(x=>x.u===u).map(x=>el('p',[new Date(x.dt).toLocaleString('pt-BR'),actions[x.action],label(x.id),'Conta '+x.actor].join(' · '))));
}
async function change(action,r){
 if(action==='validate'&&dirty())throw Error('Salve a revisão antes de validar.');
 if(action==='validate'&&!$('agree').checked)throw Error('Confirme a revisão do relatório.');
 if(!confirm(actions[action]+' · '+state.tables[u].name+' · '+label(r.id)+'? Os itens salvos nos orçamentos serão preservados.'))return;
 state=await api({u,version:state.version,action,id:r.id,reviewed:action==='validate',approveDefaults:action==='validate'&&$('agree').checked});display();notice('Operação concluída.');$('rows').scrollIntoView({block:'center'});
}
function filter(){
 if(!showing)return;
 const rows=showing.data.diff.filter(x=>(!$('kind').value||x[1]===$('kind').value)&&(x[2]+' '+x[3]).toLowerCase().includes($('filter').value.trim().toLowerCase()));
 $('changes').replaceChildren();$('results').textContent=rows.length?'Exibindo '+Math.min(rows.length,150)+' de '+fmt(rows.length):'Nenhuma diferença encontrada';
 for(const [t,a,k,d,...p] of rows.slice(0,150))line('changes',[t==='i'?'Insumo':'Serviço',types[a],k,d,...p.map(price)]);
}
$('filter').oninput=$('kind').onchange=filter;
async function report(r){
 const data=await api(null,r.id);showing={r,data};$('report').hidden=false;$('rt').textContent=state.tables[u].name+' · '+r.ref;
 $('description').textContent='Comparação com '+label(r.against)+' · '+fmt(r.tested)+' custos conferidos nos regimes disponíveis. SD indica não desonerado e CD, desonerado. Traços indicam campos sem preço próprio.';
 $('summary').replaceChildren();
 for(const k of ['i','c']){const t=r.stats[k];line('summary',[k==='i'?'Insumos':'Composições',fmt(t.added),fmt(t.changed),fmt(t.removed)])}
 $('alerts').replaceChildren();
 for(const a of data.remarks)$('alerts').append(el('p',a,'note'));
 if(r.errors)$('alerts').append(el('div',r.errors+' impedimento(s). '+data.issues.slice(0,8).join(' · ')+'. Confira os arquivos e envie uma nova revisão.','note bad'));
 if(r.review)$('alerts').append(el('p',fmt(r.review)+' novos cadastros para conferir. '+data.review.slice(0,3).join(' · ')+'. Veja a lista inteira no relatório para download.','note'));
 $('kind').value=$('filter').value='';filter();openReview();$('validate').replaceChildren();
 if(r.status==='draft'&&!r.errors){
  const a=el('input');a.type='checkbox';a.id='agree';
  const l=el('label');l.append(a,' Conferi os valores e aceito os grupos e perfis de IVA mantidos ou ajustados.');
  $('validate').append(l,button('Validar edição',()=>change('validate',r),'primary'));
 }
 $('report').scrollIntoView({block:'start'});
}
$('export').onclick=()=>{const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(showing,null,2)],{type:'application/json'}));a.download='referencia-'+u+'-'+showing.r.month+'-r'+showing.r.revision+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
$('files').onchange=()=>{$('selection').textContent=$('files').files.length+' arquivo(s) selecionado(s).'};
$('upload').onsubmit=e=>{
 e.preventDefault();$('report').hidden=true;$('validate').replaceChildren();busy(async()=>{
  let files=[...$('files').files];if(!files.length||files.length>50||files.reduce((s,f)=>s+f.size,0)>350e6)throw Error('Selecione até 50 arquivos, no máximo 350 MB no total.');
  const msg=s=>{$('selection').textContent=s};notice('');msg('Lendo a edição…');
  if(u==='GO'){const texts=[];for(const f of files)texts.push(await extractPDF(f,msg));files=texts}
  const w=new Worker('leitura.js');let x;
  try{x=await new Promise((resolve,reject)=>{w.onerror=()=>reject(Error('Erro ao abrir os arquivos. Confira o formato.'));w.onmessage=({data:v})=>v.error?reject(Error(v.error)):v.status?msg(v.status):resolve(v);w.postMessage({u,files})})}finally{w.terminate()}
  const month=$('month').value;
  if(x.hint&&x.hint!==month){msg('Competência detectada · '+x.hint);throw Error('Os arquivos indicam '+x.hint+'. Confira o mês informado.')}
  msg('Verificando dependências, preços e diferenças…');
  const bytes=new Uint8Array(x.data);let s='';for(let i=0;i<bytes.length;i+=24576)s+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
  state=await api({content:s,u,action:'import',version:state.version,month,revision:Number($('revision').value),against:$('against').value});
  display(true);notice('Rascunho criado. Confira o relatório antes de validar.');await report(entries()[0]);
 });
};
$('reload').onclick=()=>busy(async()=>{state=await api();notice('');display(true)});
let edits={},page=0;
function dirty(){return !!showing&&JSON.stringify(edits)!==JSON.stringify(showing.data.fixes||{})}
function openReview(){
 const a=showing.data.candidates||[];edits={...showing.data.fixes};page=0;$('lookup').value='';$('scope').value=a.some(v=>v.op==='added')?'added':'changed';
 $('review').hidden=!a.length;if(a.length)drawReview();
}
function drawReview(){
 const {r,data}=showing,q=$('lookup').value.trim().toLowerCase(),mode=$('scope').value,write=r.status==='draft';
 const a=data.candidates.filter(x=>(mode==='saved'?Object.hasOwn(edits,x.id):mode===x.op)&&(x.k+' '+x.desc).toLowerCase().includes(q));
 page=Math.max(0,Math.min(page,Math.ceil(a.length/12)-1));
 const from=12*page;$('range').textContent=a.length?(from+1)+'–'+Math.min(a.length,from+12)+' de '+a.length:'Nenhum registro';
 $('prev').disabled=!page;$('next').disabled=from+12>=a.length;$('taxrows').replaceChildren();$('apply').hidden=!write;
 const status=()=>{$('pending').textContent=Object.keys(edits).length+' ajustes'+(dirty()?' · alterações ainda não salvas':'');$('apply').disabled=!dirty()};status();
 for(const x of a.slice(from,from+12)){
  const comp=x.type==='c',tr=line('taxrows',[comp?'Serviço':'Insumo',x.k,x.desc]),cell=el('td'),s=el('select');
  tr.append(cell);tr.children[2].className='serviceDesc';
  const automatic=comp?x.original.split(',').filter(Boolean).map(n=>data.groups[n]).join(' / ')||'Complementares':data.profiles[x.original]||x.original;
  if(x.locked){cell.textContent='Regra especial · '+automatic;continue}
  s.setAttribute('aria-label',(comp?'Grupo ':'Perfil ')+x.k);s.add(new Option('Original · '+automatic,''));
  for(const [v,name] of Object.entries(comp?data.groups:data.profiles))s.add(new Option(name,v));
  s.value=edits[x.id]??'';s.disabled=!write;
  s.onchange=()=>{if(s.value==='')delete edits[x.id];else edits[x.id]=comp?Number(s.value):s.value;status()};
  cell.append(s);
 }
}
$('prev').onclick=()=>{page--;drawReview()};$('next').onclick=()=>{page++;drawReview()};
$('scope').onchange=$('lookup').oninput=()=>{page=0;drawReview()};
$('apply').onclick=()=>busy(async()=>{
 const id=showing.r.id;state=await api({action:'review',u,id,version:state.version,fixes:edits});
 display();await report(entries().find(r=>r.id===id));$('review').scrollIntoView();notice('Revisão registrada. Confira o resultado e valide a edição.');
});
window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}});
$('reload').click();
