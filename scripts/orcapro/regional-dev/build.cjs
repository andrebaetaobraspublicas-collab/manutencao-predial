'use strict';
// Local, opt-in staging only. Never write to an application source tree.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const sha = b => require('node:crypto').createHash('sha256').update(b).digest('hex');
const root = path.resolve(__dirname, '../../..');
const read = p => fs.readFileSync(p, 'utf8').replaceAll('\r\n', '\n');
// Restore whitespace from the verified editor and runtime without relying on checkout settings.
const spacing = require('./spacing.json');
function src(p) {
  const text = read(path.join(__dirname, p));
  if (!spacing[p]) return text;
  const lines = text.split('\n');
  for(const [idx,suffix] of Object.entries(spacing[p])) lines[Number(idx)] += suffix;
  return lines.join('\n');
}
const out = path.join(__dirname, 'out');
if (fs.existsSync(out)) throw Error('A pasta out já existe. Guarde a montagem anterior antes de prosseguir.');
const files = new Map();
const put = (name, data) => {
  assert(!files.has(name) && !name.includes('..') && !path.isAbsolute(name));
  files.set(name, data);
};
function apply(name) {
  const base = read(path.join(root, name));
  const patch = path.join(__dirname,'patches',name+'.diff');
  if (!fs.existsSync(patch)) return base;
  const lines = base.split('\n'), result = [];
  let pos = 0;
  for (const line of src('patches/'+name+'.diff').split('\n').slice(2)) {
    const header = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)/);
    if (header) {
      const to = Number(header[1])-1;
      assert(to >= pos);
      result.push(...lines.slice(pos,to));
      assert.equal(result.length, Number(header[2])-1);
      pos = to;
    } else if (line) {
      assert([' ','-','+'].includes(line[0]));
      if (line[0] !== '+') assert.equal(lines[pos++], line.slice(1), name+' mudou na linha '+pos);
      if (line[0] !== '-') result.push(line.slice(1));
    }
  }
  return result.concat(lines.slice(pos)).join('\n');
}
const legacy = 'apps/web/public/orcapro-legacy/';
const api = 'apps/api/dist/modules/orcapro/';
const assets = 'legacy/assets/';
const manifest = JSON.parse(src('editor/published-manifest.json'));
const manual = JSON.parse(src('editor/manual-content.json'));
const parts = {manual:'window.ORCAPRO_MANUAL='+JSON.stringify(manual)+';'};
for (const key of ['regional','manual-ui','sinapi-navigation']) parts[key]=src('editor/'+key+'.js');
for (const key of ['regional','own']) parts[key+'-css']=src('editor/'+key+'.css');
const html = apply(legacy+'editor.html').replace(/@@([a-z-]+)@@/g, (_,k) => {
  assert(Object.hasOwn(parts,k));return parts[k];
});
assert.equal(sha(html),manifest.editorSha256,'O editor divergiu da edição homologada.');
assert.equal(manifest.apiBase,'https://api.gestaodepredios.com.br/api/v1');
put(legacy+'editor.html',html);
put(legacy+'manifest.json',JSON.stringify({...manifest,manualVersion:manual.version,
  manualReviewedAt:manual.reviewedAt,manualContentSha256:sha(JSON.stringify(manual)),manualUiSha256:sha(parts['manual-ui'])},null,2));
const runtime = JSON.parse(src('api/assets/manifest.json'));
put(api+assets+'manifest.json',JSON.stringify(runtime,null,2)+'\n');
for(const f of [...runtime.modules.map(x=>'modules/'+x.file),'runtime.cjs','fiscal-self-tests.js','reference-review.js',
    'project-input-prices.js','transferegov-bm.js','transferegov-compatibility.js']){
  const dev = 'api/assets/'+f;
  const content = fs.existsSync(path.join(__dirname,dev)) ? src(dev) : apply('apps/api/src/modules/orcapro/'+assets+f);
  if(f.startsWith('modules/'))assert.equal(sha(content),runtime.modules.find(x=>'modules/'+x.file===f).sha256,f);
  put(api+assets+f,content);
}
put(api+'regional.cjs',src('api/regional.cjs'));
for (const file of ['prepare.cjs','registry.json']) put('private/'+file,src('api/'+file));
const registry = JSON.parse(src('api/registry.json'));
const input = process.env.ORCAPRO_REGIONAL_INPUT;
if(input){
  const verified=(file,digest,dest)=>{
    const data=fs.readFileSync(path.resolve(input,file));
    assert.equal(sha(data),digest,file);
    put(dest+file,data);
  };
  for(const {file,sha} of Object.values(registry)) verified(file,sha,legacy);
  for(const [file,hash] of Object.entries(JSON.parse(src('private-inputs.json'))))verified(file,hash,'private/');
} else console.log('Montagem de código sem os catálogos externos. Consulte o README.');
const web=legacy+'regionais/';
for(const f of ['index.html','style.css','leitura.js','pdf.js','admin.js'])put(web+f,src('manager/'+f));
const modules = path.join(__dirname,'node_modules');
for (const [k,v] of Object.entries({'xlsx.js':'@e965/xlsx/dist/xlsx.full.min.js','zip.js':'fflate/umd/index.js',
  'pdf.min.js':'pdfjs-dist/build/pdf.min.mjs','pdf.worker.min.js':'pdfjs-dist/build/pdf.worker.min.mjs',
  'unrar.wasm':'node-unrar-js/esm/js/unrar.wasm'}))put(web+k,fs.readFileSync(path.join(modules,v)));
for(const dep of ['@e965/xlsx','fflate','pdfjs-dist','node-unrar-js']){
  const folder=path.join(modules,dep), license=fs.readdirSync(folder).find(k=>/^license/i.test(k));
  put(web+path.basename(dep)+'.LICENSE.txt',fs.readFileSync(path.join(folder,license)));
}
put(web+'rar.js',require('esbuild').buildSync({absWorkingDir:__dirname,entryPoints:['node_modules/node-unrar-js/esm/index.esm.js'],
  bundle:true,platform:'browser',external:['fs','path','crypto'],format:'iife',globalName:'Unrar',write:false}).outputFiles[0].contents);
// Produce source copies for the host build, kept outside apps/ until reviewed.
const panel='apps/web/src/app/orcapro/sinapi-import-panel.tsx';
const marker='<h2>Assistente de importação SINAPI</h2>';
const view=apply(panel);assert.equal(view.split(marker).length,2);
put(panel,view.replace(marker,'<nav aria-label="Referências de custos"><strong>SINAPI</strong> · <a href="/orcapro-legacy/regionais/index.html">Gerenciador de Referências Regionais →</a></nav>\n    '+marker));
const controller='apps/api/src/modules/orcapro/orcapro.controller.ts';
const original=apply(controller);assert(original.includes('export class OrcaproController'));
put(controller,original+'\n'+src('api/register.ts.inc'));
fs.mkdirSync(out);
for(const [name,content] of files){
  const target=path.join(out,name);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,content,{flag:'wx'});
}
console.log('Editor',sha(html),'Manual',manual.version,'Arquivos',files.size);
