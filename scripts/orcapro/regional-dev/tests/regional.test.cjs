'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path'), fs = require('node:fs'), z = require('node:zlib');
const root = path.resolve(__dirname,'..','out');
const api = path.join(root,'apps/api/dist/modules/orcapro');
const assets = path.join(api,'legacy/assets');
const source = path.join(root,'apps/web/public/orcapro-legacy');
const vault = path.join(root,'private');
const {service,install} = require('../api/regional.cjs');
const sha = b => require('node:crypto').createHash('sha256').update(b).digest('hex');
const read = f => fs.readFileSync(f);
const json = f => JSON.parse(read(f));
const registry = json(path.join(vault,'registry.json'));
const full = fs.existsSync(path.join(vault,'SE.gz'));

test('editor, manual e seis fontes',()=>{
 const doc = read(path.join(source,'editor.html'));
 const meta = json(path.join(source,'manifest.json'));
 assert.equal(sha(doc),meta.editorSha256);
 assert.equal(meta.manualVersion,'1.2.0');
 const manual = require('../editor/manual-content.json');
 assert.equal(manual.chapters.length,37);
 assert(doc.toString().includes(JSON.stringify(manual)));
 for (const part of doc.toString().matchAll(/<script[^>]*>(.*?)<\/script>/gs)) new (require('node:vm').Script)(part[1]);
 const O=require(path.join(assets,'runtime.cjs')).loadLegacyRuntime().OP;
 assert.deepEqual(Object.keys(registry).sort(),['CE','ES','GO','MG','RJ','SE']);
 for (const [u,r] of Object.entries(registry)){
  const m=u==='CE'?O.ce028.make():O.banks.make(u);
  if(!full)continue;
  const b=read(path.join(source,r.file));
  assert.equal(sha(b),r.sha);
  const d=m.carregar(JSON.parse(z.gunzipSync(b)));
  assert.equal(d.comp.size,r.comps);
  assert.equal(d.ins.size,r.inputs);
 }
});
test('somente as três rotas administrativas recebem a permissão de administrador',()=>{
 class Controller {}
 const noop=()=>()=>{};
 const routes=[],protectedRoutes=[];
 const route=p=>(_,k)=>routes.push([p,k]);
 install(Controller,{Get:route,Post:route,Param:noop,Res:noop,Body:noop,Header:noop},
   {OrcaproAdmin:()=> (_,k)=>protectedRoutes.push(k)},{CurrentUser:noop},{dir:vault,source});
 assert.equal(routes.length,5);
 assert.deepEqual(protectedRoutes.sort(),['regionalChange','regionalManage','regionalReport']);
 assert.deepEqual(routes.filter(([r])=>r.startsWith('admin/')).map(([,k])=>k).sort(),protectedRoutes);
});
test('validações sem escrita no catálogo de entrada',async t=>{
 const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'orcapro-dev-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 for(const f of fs.readdirSync(vault))fs.copyFileSync(path.join(vault,f),path.join(dir,f));
 const app=service({dir,source,assets});
 assert.throws(()=>app.data('../registry'));
 const act=(action,extra={})=>app.change('teste',{u:'SE',action,version:app.list().version,...extra});
 await assert.rejects(act('default',{version:-1}));
 await assert.rejects(act('default',{u:'XX'}));
 assert.equal(app.list().version,0);
 if(!full)return;
 const raw=JSON.parse(z.gunzipSync(read(path.join(dir,'SE.gz'))));
 raw.c.find(a=>a[0]==='94')[3]+=1;
 raw.i.find(a=>a[0]==='1715')[3]+=1;
 const content=z.gzipSync(JSON.stringify(raw)).toString('base64');
 const entry=(await act('import',{month:raw.hint,revision:1,against:'',content})).editions[0];
 const id=entry.id;
 assert.equal(entry.errors,0);
 assert.throws(()=>app.data(id));
 await assert.rejects(act('publish',{id}));
 await assert.rejects(act('review',{id,fixes:{'c:94':999999}}));
 await act('review',{id,fixes:{'i:1715':'servico','c:94':3}});
 await act('validate',{id,reviewed:true});
 await act('publish',{id});
 const d=JSON.parse(z.gunzipSync(app.data(id)));
 assert.equal(d._profiles['1715'],'servico');
 assert.match(d.comp,/^94\t3\t/m);
 await act('default',{id});
 await assert.rejects(act('archive',{id}));
 await act('default',{id:''});
 await act('archive',{id});
 assert.throws(()=>app.data(id));
 await act('restore',{id});
 assert.equal(app.list(true).editions[0].status,'draft');
});
