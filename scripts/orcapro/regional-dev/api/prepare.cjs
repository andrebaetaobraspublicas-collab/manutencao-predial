'use strict';
const fs=require('node:fs'),z=require('node:zlib'),crypto=require('node:crypto'),{workerData,parentPort}=require('node:worker_threads');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=f=>fs.readFileSync(f),decode=b=>JSON.parse(z.gunzipSync(b,{maxOutputLength:45e6}));
const ok=(x,t)=>{if(!x)throw Error(t)},cod=x=>typeof x==='string'&&/^[A-Z0-9.-]{1,24}$/.test(x),safe=x=>typeof x==='string'&&x.length<=1500&&!/[\x00-\x1f<>]/.test(x),val=x=>typeof x==='number'&&x>=0&&x<1e12;
const map=s=>new Map(s.split('\n').filter(Boolean).map(x=>[x.split('\t')[0],x.split('\t')])),join=m=>[...m.values()].map(x=>x.join('\t')).join('\n');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function prepare({u,source,dir,assets,meta,data,previous,label,month,fixes={}}){
 const bin=read(source+'/'+meta.file);ok(sha(bin)===meta.sha,'A base instalada mudou. Recarregue o gerenciador.');
 const raw=decode(Buffer.from(data)),d=decode(bin),old=previous?decode(read(previous)):d,orig=u==='GO'?null:decode(read(dir+'/'+u+'.gz'));
 ok(!month||!raw.hint||raw.hint===month,'A competência detectada nos arquivos é '+raw.hint+'.');
 ok(raw.u===u&&Array.isArray(raw.i)&&Array.isArray(raw.c),'Arquivo de outra fonte.');
 const isSE=u==='SE',isRJ=u==='RJ',isMG=u==='MG',isES=u==='ES',isCE=u==='CE',isGO=u==='GO';
 const before={i:map(old.ins),c:map(old.comp),a:map(old.items)},now={i:map(d.ins),c:map(d.comp),a:map(d.items)},eq=isSE?map(d.eq):null;
 const review=[],issues=[],diff=[],stats={i:{added:0,changed:0,removed:0},c:{added:0,changed:0,removed:0}},remarks=[];
 const changedGroups=new Set(),clean=x=>String(x||'').trim().replace(/[<>]/g,a=>a==='<'?'‹':'›');
 const tab=(list,x)=>{let n=list.indexOf(x);if(n<0)n=list.push(x)-1;return n};
 const checkText=x=>typeof x==='string'&&x.length<=1500&&!/[\x00-\x1f]/.test(x);
 const incoming=new Map(raw.i.map(x=>[x[0],x]));
 if(isSE){
  ok(val(raw.extra.enc)&&raw.extra.enc<500&&val(raw.extra.mes)&&raw.extra.mes<500,'Confira os encargos da ORSE.');
  d.tab.SD.enc=raw.extra.enc; d.tab.SD.mes=raw.extra.mes;
  remarks.push('As dependências SINAPI são as da edição integrada. Os arquivos ORSE não trazem uma nova tabela analítica do SINAPI.');
  for(const a of raw.extra.equip){
   ok(a.length===17&&cod(a[0])&&a.slice(1,16).every((x,k)=>k===5?cod(x):val(x))&&a[16].every(x=>cod(x[0])&&val(x[1])),'Equipamento ORSE inválido.');
   const row=eq.get(a[0]);if(!row){issues.push('Equipamento sem enquadramento definido '+a[0]);continue}
   const ref=orig.extra.equip.find(v=>v[0]===a[0]);if(!same(a,ref))eq.set(a[0],[...a.slice(0,16),a[16].map(x=>x[0]+':'+x[1]).join(' '),...row.slice(17)]);
  }
  d.eq=join(eq);
 }
 if(isMG)remarks.push('O relatório de composições atualiza os insumos que aparecem nos analíticos. Os demais conservam a referência integrada.');
 if(isCE)remarks.push('As fórmulas de transporte sem preço fixo continuam na base integrada.');
 if(isES)remarks.push('Incidências e vínculos especiais usam as regras do DER/ES já cadastradas.');
 if(isRJ)remarks.push('Os códigos desonerados foram associados aos respectivos insumos e serviços.');
 if(raw.warnings?.some(x=>String(x).startsWith('Preços repetidos')))issues.push('Há preços divergentes para o mesmo código.');
 for(const type of ['i','c']){
  const isI=type==='i',out=now[type],seen=new Set(),std=new Map((orig?.[type]||[]).map(x=>[x[0],x])),price=isI?7:4,idx=isI?6:3;
  ok(raw[type].length<=65000&&raw[type].length>0,'Quantidade de registros inválida.');
  if(raw[type].length<(orig?.[type].length||out.size)*.75)issues.push('Arquivo incompleto. Faltam mais de 25% dos registros de '+(isI?'insumos.':'serviços.'));
  const aliases=isRJ&&isI?new Set([...out.values()].map(v=>v[9]).filter(Boolean)):null;
  for(const a of raw[type]){
   const [k,desc,unit,p,cd,items]=a;
   ok(cod(k)&&!seen.has(k)&&checkText(desc)&&checkText(unit)&&desc&&unit&&unit.length<30&&val(p)&&(cd==null||val(cd)),'Código, descrição, unidade ou preço inválido em '+String(k).slice(0,26));seen.add(k);
   if(aliases?.has(k))continue;
   const prior=std.get(k),was=out.get(k),fresh=!was;
   const row=was||Array(isI?(isRJ?11:9):isRJ?10:isCE?6:7).fill('');row[0]=k;
   if(fresh||desc!==prior?.[1])row[idx]=clean(desc);
   if(fresh||unit!==prior?.[2])row[2]=tab(d.un,clean(unit));
   if(fresh||prior?.[3]!==p)row[price]=p;
   if(fresh||prior?.[4]!==cd)row[price+1]=cd==null||cd===p&&!isCE&&!isRJ?'':cd;
   if(isI){
    ok([0,1,2,3,4,5,6,7].includes(items),'Classe inválida em '+k);
    if(fresh){
     row[1]=items;row[3]=tab(d.sec,'Novos insumos');row[4]=tab(d.fam,items===1?'maoobra':'geral');row[5]=0;
     review.push('Insumo '+k+' · '+row[6]+' · conferir classe e crédito de IVA');
     if(isRJ&&a[6]){ok(cod(a[6]),'Código desonerado inválido.');row[9]=a[6]}
    }
    if(isRJ&&row[9]){
     const alias=incoming.get(row[9]);if(!alias)issues.push('Ausente a versão desonerada '+row[9]+' de '+k);else row[8]=alias[3];
    }
    if(isSE&&(d.sal[k]||items===1)){
     const factor=d.sal[k]?.[1]===1.6972||/^m[eê]s$/i.test(unit)?1+raw.extra.mes/100:1+raw.extra.enc/100;
     if(fresh||p!==prior?.[3]||raw.extra.enc!==orig.extra.enc||raw.extra.mes!==orig.extra.mes){row[7]=+(p*factor).toFixed(8);d.sal[k]=[p,factor]}
    }
    if(isES&&(fresh||p!==prior?.[3]||a[6]!==prior?.[6])&&(+row[1]===1)){
     if(!val(a[6]))issues.push('Informe o salário com encargos de '+k);else row[7]=a[6];
    }
   }else{
    ok(Array.isArray(items)&&items.length<4000,'Analítico inválido '+k);
    if(fresh){
     row[1]=Math.max(0,d.grp.findIndex(g=>g[0]===k.slice(0,2)));
     if(!d.grp.some(g=>g[0]===k.slice(0,2)))row[1]=tabGroup(d);
     review.push('Composição '+k+' · '+row[3]+' · conferir grupo de serviços');
    }
    if(fresh||desc!==prior?.[1])changedGroups.add(k);
    if(isRJ)for(let t=0;t<2;t++){
     const pair=a[6+t];if(!same(pair,prior?.[6+t])&&pair!=null){
      ok(cod(pair[0])&&val(pair[1]),'Confira o preço elementar '+k);row[6+t]=pair[0];row[8+t]=pair[1];
     }
    }
    if(fresh||!same(items,prior?.[5])){
     let sec='',list=[];
     if(!items.length)issues.push('Analítico vazio em '+k);
     for(let j=0;j<items.length;j++){
      let [b,q,s,part]=items[j];
      ok(cod(b)&&val(q)&&typeof s==='string'&&/^[a-z]$/.test(s),'Analítico inválido em '+k);
      if(isRJ){
       ok(val(part)&&part<=100,'Percentual inválido em '+k);
       const item=now.i.get(b);
       if(item)s=+item[1]===1?'m':+item[1]===2?'e':'t';
       const tokens=now.a.get(k)?.[1]?.split(' ').filter(x=>x.includes(':')),oldToken=tokens?.[j];
       if(oldToken?.split(':')[0]===b&&same(prior?.[5][j],items[j])){if(sec!==s)list.push(sec=s);list.push(oldToken);continue}
      }
      if(sec!==s)list.push(sec=s);
      list.push(b+':'+q+(isRJ&&part?'%'+part+'F':''));
     }
     now.a.set(k,[k,list.join(' ')]);
    }
   }
   out.set(k,row);
  }
  for(const [k,row] of out){
   if(seen.has(k)||isSE&&k.startsWith('S')||isES&&isI&&['IF','IM'].includes(k)||isCE&&!isI&&!row[4]||isMG&&isI&&!std.has(k))continue;
   out.delete(k);if(!isI){now.a.delete(k);changedGroups.add(k)}
  }
  for(const [k,row] of out){
   const p=before[type].get(k),t=!p?'added':row.join('\t')!==p.join('\t')||(!isI&&now.a.get(k)?.[1]!==before.a.get(k)?.[1])?'changed':null;
   if(t){stats[type][t]++;diff.push([type,t,k,row[idx],p?.[price],row[price],p?.[price+1],row[price+1]])}
  }
  for(const [k,p] of before[type])if(!out.has(k)){stats[type].removed++;diff.push([type,'removed',k,p[idx],p[price],null,p[price+1],null])}
 }
 const profiles={material:'Material',servico:'Serviço',locacao:'Locação',equipamento:'Equipamento',maoObra:'Mão de obra',semCredito:'Sem crédito'};
 const groups=d.grp.map(g=>g[0]+' · '+g[1]),candidates=[],allowed=new Set();
 d._profiles={};
 for(const [type,op,k,desc] of diff){
  if(op==='removed')continue;
  const id=type+':'+k, row=now[type].get(k);
  const a={type,k,desc,op,id};candidates.push(a);
  if(type==='c')a.original=String(row[1]);
  else a.cls=d.cls[row[1]];
  if(!Object.hasOwn(fixes,id))continue;
  allowed.add(id);
  const val=fixes[id];
  if(type==='c'){
   ok(Number.isInteger(val)&&groups[val]!==undefined&&val>=0,'Grupo inexistente em '+k);
   row[1]=String(val);changedGroups.add(k);
  }else{
   ok(typeof val==='string'&&Object.hasOwn(profiles,val),'Perfil de IVA inválido.');
   d._profiles[k]=val;
  }
 }
 ok(Object.keys(fixes).length===allowed.size,'A seleção mudou. Reabra a revisão.');
 if(d._tree&&changedGroups.size){
  for(const [group,fams] of Object.entries(d._tree)){
   if(!Array.isArray(fams))continue;
   d._tree[group]=fams.map(([name,keys])=>[name,keys.filter(k=>!changedGroups.has(k))]).filter(a=>a[1].length);
  }
  for(const k of changedGroups){
   const r=now.c.get(k);if(!r)continue;
   for(const g of String(r[1]).split(',').filter(Boolean)){const key=d.grp[+g]?.[0];if(key)(d._tree[key]??=[]).push([r[3],[k]])}
  }
 }
 if(isGO||isMG||isES){
  let n=0;
  for(const key of isGO?['mo','misto']:['mo']){
   const lines=map(d[key]);
   for(const [k,r] of lines){
    const v=now.i.get(k);if(!v){lines.delete(k);continue}
    const mix=key==='misto',j=mix?1:3,p=+v[7],q=v[8]===''?p:+v[8],res=mix?+r[6]:0;
    if(Math.abs(+r[j]+ +r[j+2]+res-p)<1e-6&&Math.abs(+r[j+1]+ +r[j+2]+res-q)<1e-6)continue;
    const ratio=Math.min(p,q)/Math.max(.000001,Math.min(+r[j],+r[j+1])+ +r[j+2]+res);
    if(mix)r[6]=res*ratio;
    r[j+2]=+r[j+2]*ratio;r[j]=Math.max(0,p-r[j+2]-res*ratio);r[j+1]=Math.max(0,q-r[j+2]-res*ratio);n++;
   }
   d[key]=join(lines);
  }
  if(n)remarks.push(n+' aberturas de mão de obra ou itens mistos usam a proporção de encargos complementares da edição integrada. Confira antes de publicar.');
 }
 d.ins=join(now.i);d.comp=join(now.c);d.items=join(now.a);
 d.ref=meta.name+' '+label;d.emissao=label;d.dataBase=label;
 for(const tab of Object.values(d.tab)){tab.emissao=label;if(isCE)tab.nome=label}
 const detail={diff,review,remarks,issues,groups,profiles,candidates,fixes};
 let tested=0;
 try{
  const O=require(assets+'/runtime.cjs').loadLegacyRuntime({assetsDirectory:assets}).OP;
  const M=isCE?O.ce028.make():O.banks.make(u),db=M.carregar(d);
  ok(db.comp.size===now.c.size&&db.ins.size===now.i.size,'Quantidade divergente na abertura.');
  for(const a of candidates)if(a.type==='i'){
   const x=db.ins.get(a.k);
   a.original=M.perfilBase(x);
   a.locked=!!(db.abertura?.has(a.k)||x.k===4||M.combustivelTipo?.(a.k)||x.pf||x.k===1||M.REGIME_PADRAO?.[a.k]);
   if(a.locked&&Object.hasOwn(fixes,a.id))issues.push('Regra especial protegida em '+a.k);
  }
  const active=new Set(),done=new Set();
  function visit(k){
   if(done.has(k))return;ok(!active.has(k)&&active.size<100,'Dependência circular ou muito profunda em '+k);active.add(k);
   for(const v of db.comp.get(k).it||[])if(v.t==='C')visit(v.c);
   active.delete(k);done.add(k);
  }
  for(const [k,x] of db.comp){
   visit(k);
   if(!x.formula)for(const rg of Object.keys(d.tab)){
    const cost=M.custoItem(k,'C',rg,0);if(!val(cost)&&Number(now.c.get(k)[4])>0)issues.push('Custo ausente em '+k+' · '+rg);else if(val(cost))tested++;
   }
  }
 }catch(e){issues.push('Conferência do motor de cálculo · '+String(e.message).slice(0,280))}
 const blob=z.gzipSync(JSON.stringify(d)),report=z.gzipSync(JSON.stringify(detail));
 return {blob,report,summary:{sha:sha(blob),inputs:now.i.size,comps:now.c.size,stats,tested,review:review.length,errors:issues.length,remarks}};
}
function tabGroup(d){let n=d.grp.findIndex(g=>g[0]==='99.999');return n<0?d.grp.push(['99.999','Novos serviços'])-1:n}
if(parentPort){try{parentPort.postMessage(prepare(workerData))}catch(e){parentPort.postMessage({error:String(e.message).slice(0,280)})}}
module.exports=prepare;
