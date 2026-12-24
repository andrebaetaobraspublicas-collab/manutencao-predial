'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),z=require('node:zlib'),{Worker}=require('node:worker_threads');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function service({dir,source,assets}){
 const tables=JSON.parse(fs.readFileSync(dir+'/registry.json')),file=dir+'/editions.json',read=fs.readFileSync;
 const state=()=>fs.existsSync(file)?JSON.parse(read(file)):{version:0,defaults:{},editions:[],events:[]};
 const ok=(x,t)=>{if(!x)throw Error(t)};
 function data(id,report=false){
  const row=state().editions.find(e=>e.id===id);
  ok(row&&(report||row.status==='published'),'Edição indisponível.');
  const b=read(dir+'/'+(row.asset||id)+(report?'.report':'.bin'));
  ok(hash(b)===(report?row.reportSha:row.sha),'A integridade do arquivo não foi confirmada.');
  return report?JSON.parse(z.gunzipSync(b)):b;
 }
 function list(admin=false){
  const s=state();
  if(admin)return {...s,tables,events:s.events.slice(-120).reverse()};
  return {defaults:s.defaults,version:s.version,editions:s.editions.filter(x=>x.status==='published').map(({id,u,ref,sha,inputs,comps})=>({id,u,ref,sha,inputs,comps}))};
 }
 const exclusive=(f,b)=>fs.writeFileSync(f,b,{mode:0o600,flag:'wx'});
 async function change(actor,body){
  const {action,u,version}=body||{};
  ok(Object.hasOwn(tables,u)&&typeof actor==='string'&&actor,'Fonte ou conta inválida.');
  const lock=dir+'/writing';
  try{fs.mkdirSync(lock)}catch{throw Error('Há uma operação em andamento. Aguarde e recarregue.')}
  try{
   const s=state();ok(s.version===version,'O histórico mudou. Atualize a tela e confira as edições.');
   const current=s.defaults[u]||'',dt=new Date().toISOString();let id=body.id||'';
   let r=s.editions.find(e=>e.id===id&&e.u===u);
   const log={u,action,actor,dt};
   if(action==='import'||action==='review'){
    const editing=action==='review';
    let fixes={};
    if(editing){
     ok(r?.status==='draft'&&r.originSha,'Somente rascunhos podem ser corrigidos.');
     const prev=data(id,true);
     ok(body.fixes&&Object.getPrototypeOf(body.fixes)===Object.prototype,'Revisão inválida.');
     fixes=body.fixes;
     log.previous=r.asset||id;
     log.changes=[...new Set([...Object.keys(prev.fixes||{}),...Object.keys(fixes)])].filter(k=>prev.fixes?.[k]!==fixes[k]).map(k=>[k,prev.fixes?.[k],fixes[k]]);
     ok(log.changes.length>0,'Nenhuma mudança para salvar.');
     body={...r,content:read(dir+'/'+id+'.source').toString('base64')};
    }
    const {month,revision,content,against}=body;
    ok(/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)&&Number.isInteger(revision)&&revision>0&&revision<=999,'Confira a competência e a revisão.');
    ok(typeof content==='string'&&content.length<13e6,'Arquivo normalizado muito grande.');
    const buf=Buffer.from(content,'base64');
    if(editing)ok(hash(buf)===r.originSha,'Arquivo de origem divergente.');ok(buf.length>0,'Arquivo vazio.');
    const base=s.editions.find(e=>e.id===against&&e.u===u&&e.status==='published');
    ok(editing||against===''||base,'Edição de comparação inválida.');
    if(base)data(base.id);
    const compared=base||s.editions.find(e=>e.id===against&&e.u===u);
    ok(editing||!s.editions.some(e=>e.u===u&&e.month===month&&e.revision===revision),'Já existe esta edição. Informe uma nova revisão.');
    const asset=crypto.randomBytes(10).toString('hex');if(!editing)id=asset;log.asset=asset;
    const label=month.split('-').reverse().join('/')+' · rev. '+revision;
    const payload={u,dir,source,assets,meta:tables[u],fixes,previous:compared?dir+'/'+(compared.asset||compared.id)+'.bin':null,label,data:buf,month};
    const result=await new Promise((resolve,reject)=>{
     const w=new Worker(dir+'/prepare.cjs',{workerData:payload,resourceLimits:{maxOldGenerationSizeMb:390}});
     const timeout=setTimeout(()=>{w.terminate();reject(Error('A conferência excedeu o tempo. Divida ou revise os arquivos.'))},80000);
     w.once('message',v=>v.error?reject(Error(v.error)):resolve(v));
     w.once('error',()=>reject(Error('Falha no processamento da referência.')));
     w.once('exit',code=>{clearTimeout(timeout);if(code)reject(Error('A conferência foi interrompida.'))});
    });
    r={id,asset,u,month,revision,ref:label,status:'draft',dt:r?.dt||dt,updated:dt,against,reportSha:hash(result.report),originSha:hash(buf),...result.summary};
    if(!editing)exclusive(dir+'/'+id+'.source',buf);
    exclusive(dir+'/'+asset+'.bin',result.blob);exclusive(dir+'/'+asset+'.report',result.report);
    if(editing)s.editions=s.editions.filter(e=>e.id!==id);
    s.editions.unshift(r);
   }else if(action==='default'&&!id){delete s.defaults[u]}
   else{
    ok(r,'Edição não localizada.');
    if(action==='validate'){
     ok(r.status==='draft'&&!r.errors&&r.tested>0&&body.reviewed===true,'Confira as pendências antes de validar.');
     const review=data(id,true);ok(!review.candidates?.some(a=>a.op==='added'&&!a.locked&&!Object.hasOwn(review.fixes,a.id)&&!body.approveDefaults),'Confirme as sugestões restantes para os novos registros.');ok(hash(read(dir+'/'+(r.asset||id)+'.bin'))===r.sha,'Arquivo incompleto.');r.status='validated';
    }else if(action==='publish'){ok(r.status==='validated','Valide o rascunho antes de publicar.');ok(hash(read(dir+'/'+(r.asset||id)+'.bin'))===r.sha,'Arquivo incompleto.');r.status='published'}
    else if(action==='default'){data(id);s.defaults[u]=id}
    else if(action==='archive'){ok(current!==id&&r.status!=='archived','Escolha outra referência padrão antes de arquivar.');r.status='archived'}
    else if(action==='restore'){ok(r.status==='archived','Edição não arquivada.');r.status='draft'}
    else throw Error('Ação inválida.');
   }
   s.events.push({...log,id});s.version++;
   const tmp=file+'.'+crypto.randomUUID();
   exclusive(tmp,JSON.stringify(s));
   if(fs.existsSync(file))fs.copyFileSync(file,dir+'/history-'+(s.version-1)+'.json',fs.constants.COPYFILE_EXCL);
   fs.renameSync(tmp,file);
   return list(true);
  }finally{fs.rmdirSync(lock)}
 }
 return {data,list,change};
}
function install(C,n,g,user,paths){
 if (!paths?.dir || !paths?.source || !path.isAbsolute(paths.dir) || !path.isAbsolute(paths.source)) throw Error('Defina os diretórios de referências regionais.');
 const app=service({dir:paths.dir,source:paths.source,assets:path.join(__dirname,'legacy/assets')});
 function add(name,url,admin,method,fn){
  const p=C.prototype;
  Object.defineProperty(p,name,{value:async function(actor,arg,res){
    try{return await fn(actor,arg,res)}catch(e){
     const msg=e.code||!admin?'Não foi possível abrir a referência.':String(e.message).slice(0,300);
     throw new n.BadRequestException(msg);
    }
  },configurable:true,writable:true});
  const descriptor=Object.getOwnPropertyDescriptor(p,name);
  user.CurrentUser()(p,name,0);
  if(method==='Post')n.Body()(p,name,1);
  if(url.includes(':id'))n.Param('id')(p,name,1);
  if(name==='regionalData')n.Res()(p,name,2);
  if(admin)g.OrcaproAdmin()(p,name,descriptor);
  n.Header('Cache-Control','private, no-store')(p,name,descriptor);
  n[method](url)(p,name,descriptor);
 }
 add('regionalIndex','regional',false,'Get',()=>app.list());
 add('regionalData','regional/data/:id',false,'Get',(_,id,res)=>res.set('Cache-Control','private, no-store').type('application/octet-stream').send(app.data(id)));
 add('regionalManage','admin/regional',true,'Get',()=>app.list(true));
 add('regionalReport','admin/regional/:id',true,'Get',(_,id)=>app.data(id,true));
 add('regionalChange','admin/regional',true,'Post',(actor,body)=>app.change(actor.userId,body));
}
module.exports={service,install};
