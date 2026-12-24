function text(value) { return String(value ?? '').trim(); }
function ascii(value) { return text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function number(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  let raw = text(value).replace(/R\$/gi, '').replace(/\s/g, '');
  if (raw.includes(',')) raw = raw.replace(/\./g, '').replace(',', '.');
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}
function code(value) { return text(value).replace(/\.0+$/, '').toUpperCase(); }
function seInfraType(group) {
  const normalized = ascii(group).toUpperCase();
  if (normalized.includes('MAO DE OBRA')) return 'Mão de Obra';
  if (normalized.includes('EQUIP') || normalized.includes('CUSTO HORARIO')) return 'Equipamento';
  if (normalized.includes('SERVI') && normalized.includes('EMPREIT')) return 'Serviço Auxiliar';
  return 'Material';
}

function parseSeinfraInsumos(buffer, desonerado) {
  const sheets = parseXlsxSheets(buffer);
  const sheet = sheets.find(item => ascii(item.name).toLowerCase() === 'insumos') || sheets[0];
  let group = '';
  const out = [];
  for (const row of sheet?.rows || []) {
    const c0 = code(row[0]);
    const c1 = text(row[1]);
    if (c0 && !c1 && !/^[A-Z]\d+/i.test(c0) && ascii(c0).toLowerCase() !== 'insumo') { group = c0; continue; }
    const preco = number(row[3]);
    if (!/^[A-Z]\d+/i.test(c0) || preco == null) continue;
    out.push({ codigo: c0, descricao: c1, unidade: code(row[2]) || 'UN', tipo: seInfraType(group), observacoes: group,
      [desonerado ? 'precoDesonerado' : 'precoNaoDesonerado']: preco });
  }
  return out;
}

function parseSeinfraComposicoes(buffer, regime) {
  const out = [];
  let current = null;
  let section = '';
  const finish = () => { if (current?.codigo) { if (!current.custo) current.custo = current.itens.reduce((sum, item) => sum + (item.custoParcial || 0), 0); out.push(current); } current = null; };
  for (const sheet of parseXlsxSheets(buffer)) {
    for (const row of sheet.rows) {
      const first = text(row[0]).replace(/[\r\n]+/g,' ');
      const header = first.match(/^(C\d+)\s*-\s*(.+?)\s*-\s*([^-]{1,15})\s*$/i);
      if (header) { finish(); current = { codigo: `SEINFRA.${header[1].toUpperCase()}.${regime === 'Desonerado' ? 'DES' : 'ON'}`, descricao: header[2], unidade: code(header[3]), regime, itens: [], custo: 0 }; section = ''; continue; }
      if (!current) continue;
      const c0 = code(row[0]);
      const label = ascii(text(row[3])).toUpperCase();
      if (label.startsWith('TOTAL SIMPLES') || label.startsWith('VALOR GERAL')) { current.custo = number(row[5]) || current.custo; continue; }
      if (c0 && !/^[A-Z]\d+/i.test(c0) && !['TOTAL', 'TOTAL:'].includes(c0)) { section = text(row[0]); continue; }
      const coeficiente = number(row[3]);
      if (!/^[A-Z]\d+/i.test(c0) || coeficiente == null) continue;
      current.itens.push({ tipo: c0.startsWith('C') ? 'COMPOSICAO' : 'INSUMO', codigo: c0, descricao: text(row[1]), unidade: code(row[2]), coeficiente, situacao: section, preco: number(row[4]), custoParcial: number(row[5]) });
    }
    finish();
  }
  return out;
}
function sicorMgType(codigo) {
  if (codigo.startsWith('MO')) return 'Mão de Obra';
  if (codigo.startsWith('EQ')) return 'Equipamento';
  return 'Material';
}

function parseSicorMgInputRows(rows, desonerado, layout = 'material') {
  const priceKey = desonerado ? 'precoDesonerado' : 'precoNaoDesonerado';
  const out = [];
  for (const row of rows || []) {
    const codigo = code(row[0]);
    if (!/^(?:MAT|MO|EQ)[A-Z]*-\d+$/i.test(codigo)) continue;
    let descricao; let unidade; let preco;
    if (layout === 'labor') {
      descricao = text(row[1]); unidade = code(row[2]) || 'H'; preco = number(row[33]);
    } else if (layout === 'equipment') {
      descricao = text(row[3]); unidade = 'H'; preco = number(row[16]);
    } else {
      descricao = text(row[5]) || text(row[1]); unidade = code(row[8] ?? row[2]) || 'UN'; preco = number(row[14] ?? row[3]);
    }
    if (!descricao || preco == null) continue;
    out.push({ codigo, descricao, unidade, tipo: sicorMgType(codigo), [priceKey]: preco, observacoes: 'Sicor/MG - Regiao Central' });
  }
  return out;
}
function splitSicorMgItem(value) {
  const match = text(value).match(/^([A-Z]{2,6}-\d+)\s+(.+)$/i);
  return match ? { codigo: code(match[1]), descricao: text(match[2]) } : null;
}

function createSicorMgCompositionParser(regime) {
  const compositions = [];
  let current = null;
  let section = '';
  const suffix = regime === 'Desonerado' ? 'DES' : 'ON';
  const finish = () => {
    if (current?.codigo) {
      if (current.custo == null) current.custo = current.itens.reduce((sum, item) => sum + (item.custoParcial || 0), 0);
      compositions.push(current);
    }
    current = null;
    section = '';
  };
  const push = row => {
    const first = text(row[0]);
    const header = first.match(/^Servi[cç]o:\s*([A-Z]{2}-\d+)\s*-\s*(.+)$/i);
    if (header) {
      finish();
      const unitCell = row.find(value => /^Unidade:/i.test(text(value)));
      current = {
        codigo: `SICOR.${code(header[1])}.${suffix}`,
        descricao: text(header[2]),
        unidade: code(text(unitCell).replace(/^Unidade:\s*/i, '')) || 'UN',
        regime,
        custo: null,
        observacoes: 'Sicor/MG - Regiao Central',
        itens: [],
      };
      return;
    }
    if (!current) return;
    const normalized = ascii(first).toUpperCase();
    const sections = {
      EQUIPAMENTO: 'Equipamento',
      'MAO-DE-OBRA': 'Mão de Obra',
      MATERIAIS: 'Materiais',
      SERVICOS: 'Servicos',
      'ITENS DE TRANSPORTE': 'Itens de Transporte',
      'MOMENTO DE TRANSPORTE': 'Momento de Transporte',
    };
    if (sections[normalized]) { section = sections[normalized]; return; }
    if (row.some(value => ascii(value).toUpperCase().includes('CUSTO UNITARIO DO SERVICO'))) {
      const labelIndex = row.findIndex(value => ascii(value).toUpperCase().includes('CUSTO UNITARIO DO SERVICO'));
      const value = row.slice(labelIndex + 1).map(number).find(item => item != null);
      if (value != null) current.custo = value;
      return;
    }
    const itemHead = splitSicorMgItem(first);
    if (!itemHead || !section) return;
    let unidade = 'UN'; let coeficiente = null; let preco = null; let custoParcial = null;
    if (section === 'Equipamento') {
      unidade = 'H'; coeficiente = number(row[31]);
      const productive = number(row[17]) || 0; const unproductive = number(row[25]) || 0;
      preco = (number(row[7]) || 0) * productive + (number(row[12]) || 0) * unproductive;
      custoParcial = number(row[37]);
    } else if (section === 'Mão de Obra') {
      unidade = 'H'; coeficiente = number(row[30]); preco = number(row[19]); custoParcial = number(row[38]);
    } else if (section === 'Materiais') {
      unidade = code(row[24]) || 'UN'; coeficiente = number(row[13]); preco = number(row[29]); custoParcial = number(row[39]);
    } else if (section === 'Servicos') {
      unidade = code(row[19]) || 'UN'; coeficiente = number(row[10]); preco = number(row[27]); custoParcial = number(row[37]);
    } else if (section === 'Itens de Transporte') {
      unidade = code(row[7]) || 'UN'; coeficiente = number(row[4]); preco = number(row[34]); custoParcial = number(row[40]);
    } else if (section === 'Momento de Transporte') {
      unidade = code(row[8]) || 'UN'; coeficiente = number(row[5]); preco = number(row[35]); custoParcial = number(row[41]);
    }
    if (coeficiente == null) return;
    if (preco == null && coeficiente && custoParcial != null) preco = custoParcial / coeficiente;
    const isComposition = /^(CO|ED|RO)-/i.test(itemHead.codigo);
    current.itens.push({
      tipo: isComposition ? 'COMPOSICAO' : 'INSUMO',
      ...itemHead,
      codigo: isComposition ? `SICOR.${itemHead.codigo}.${suffix}` : itemHead.codigo,
      unidade,
      coeficiente,
      preco,
      custoParcial,
      situacao: section, horas:section==="Equipamento"?[row[17],row[25],row[7],row[12]]:null,
    });
  };
  return { push, finish, compositions };
}
function pdfLines(raw) {
  return String(raw || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}
function parseGoinfraLaborRows(raw) {
  const out = [];
  for (const line of pdfLines(raw)) {
    const parts = line.split('\t').map(text).filter(Boolean);
    if (!/^\d{4}$/.test(parts[0] || '') || parts.length < 5) continue;
    const preco = number(parts[parts.length - 1]);
    if (preco == null) continue;
    out.push({ codigo: parts[0], descricao: parts[1], unidade: code(parts[2]) || 'H', tipo: 'Mao de Obra', preco });
  }
  return out;
}

function parseGoinfraMaterialRows(raw) {
  const out = [];
  for (const line of pdfLines(raw)) {
    const parts = line.split('\t').map(text).filter(Boolean);
    const codigo = code(parts[0]);
    if (/^[A-Z]?\d{3,4}$/.test(codigo) && parts.length >= 4) {
      const preco = number(parts[parts.length - 1]);
      if (preco == null) continue;
      out.push({
        codigo,
        descricao: parts.slice(1, -2).join(' ').trim(),
        unidade: code(parts[parts.length - 2]) || 'UN',
        tipo: 'Material',
        preco,
      });
    } else if (out.length && parts.length === 1 && !/^(GOINFRA|PAGINA|TABELA|DATA BASE|SCO -)/i.test(ascii(parts[0]))) {
      out[out.length - 1].descricao = `${out[out.length - 1].descricao} ${parts[0]}`.trim();
    }
  }
  return out.filter(item => item.descricao);
}

function parseGoinfraCompositionRows(raw) {
  const sections = { A: 'Equipamentos', B: 'Mao de Obra', C: 'Materiais', D: 'Servicos Auxiliares', E: 'Transportes' };
  const out = [];
  let current = null;
  let currentSection = '';
  let collectingDescription = false;
  const finish = () => {
    if (current?.codigo) {
      if (!current.custo) current.custo = current.itens.reduce((sum, item) => sum + (item.custoParcial || 0), 0);
      out.push(current);
    }
    current = null;
    currentSection = '';
    collectingDescription = false;
  };

  for (const line of pdfLines(raw)) {
    const parts = line.split('\t').map(text).filter(Boolean);
    const flat = parts.join('\t');
    const normalized = ascii(flat).toUpperCase();
    const header = flat.match(/^Servi\S*o:\s*(\d{6})\s*-\s*(.*)$/i);
    if (header) {
      finish();
      const rest = header[2].trim();
      const withUnit = rest.match(/^(.*?)\s+Unidade:\s*(\S+)/i);
      current = {
        codigo: header[1],
        descricao: (withUnit ? withUnit[1] : rest).trim(),
        unidade: code(withUnit?.[2] || ''),
        itens: [],
        custo: 0,
      };
      collectingDescription = true;
      continue;
    }
    if (!current) continue;
    if (normalized.startsWith('CODIGO AUXILIAR')) {
      const section = normalized.match(/\(([A-E])\)/)?.[1];
      currentSection = section || currentSection;
      collectingDescription = false;
      continue;
    }
    const unitOnly = flat.match(/^Unidade:\s*(\S+)/i);
    if (unitOnly) { current.unidade = code(unitOnly[1]); continue; }
    if (collectingDescription
        && !/^(GOINFRA|RELATORIO|PAGINA|TABELA DE PRECOS|DATA BASE|DESONERACAO|SCO -)/i.test(normalized)) {
      current.descricao = `${current.descricao} ${flat}`.trim();
      continue;
    }
    const directCost = normalized.startsWith('CUSTO DIRETO TOTAL');
    if (directCost) {
      current.custo = number(parts[parts.length - 1]) || current.custo;
      continue;
    }
    const itemCode = code(parts[0]);
    if (!/^[A-Z]?\d{3,6}$/.test(itemCode) || parts.length < 4) continue;
    const numericCells = parts.slice(2).map(value => ({ value, number: number(value) }))
      .filter(cell => cell.number != null && /^-?[\d.]+,\d+$/.test(cell.value.replace(/\s/g, '')));
    if (numericCells.length < 2) continue;
    const coeficiente = numericCells[numericCells.length - 2].number || 0;
    const custoParcial = numericCells[numericCells.length - 1].number || 0;
    const precoInformado = currentSection === 'B' && numericCells.length >= 4
      ? numericCells[numericCells.length - 4].number
      : numericCells.length >= 3
        ? numericCells[numericCells.length - 3].number
        : null;
    const itemUnit = parts[2] && number(parts[2]) == null ? code(parts[2]) : '';
    current.itens.push({
      tipo: itemCode.length === 6 ? 'COMPOSICAO' : 'INSUMO',
      codigo: itemCode,
      descricao: parts[1],
      unidade: itemUnit,
      coeficiente,
      situacao: currentSection ? `${currentSection} - ${sections[currentSection] || currentSection}` : null,
      preco: precoInformado ?? (coeficiente ? custoParcial / coeficiente : null),
      custoParcial,
    });
  }
  finish();
  return out;
}

const norm=x=>ascii(x).toUpperCase().replace(/\s+/g,' '),str=x=>text(x).replace(/[\x00-\x1f]+/g,' '),num=x=>number(text(x)),say=s=>postMessage({status:s});
function check(x,msg){if(!x)throw Error(msg)}
function cells(b){
 const wb=XLSX.read(b,{type:'array',dense:true,cellFormula:false,cellHTML:false,cellNF:false,cellText:false,bookVBA:false});
 return wb.SheetNames.map(name=>({name,rows:XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:true,blankrows:false})}));
}
const parseXlsxSheets=cells, rows=b=>cells(b)[0].rows;
const fields=s=>s.trim().split(/\s+/);
async function parse(u,files){
 const parts=new Map(),src=[],i=new Map(),c=new Map(),extra={},warnings=[],bad=[];
 const put=(m,k,d,un,p,cd=false,cls=0)=>{
  if(!k||p==null)return;
  let a=m.get(k);
  if(!a){a=[k,str(d),str(un),null,null,m===i?cls:[]];m.set(k,a)}
  if(a[cd?4:3]!==null&&a[cd?4:3]!==p)bad.push(k);
  a[cd?4:3]=p;
  return a;
 };
 let hint='';
 function find(re){const matches=[...parts.keys()].filter(k=>re.test(k));check(matches.length===1,'Confira o conjunto de arquivos. Era esperado um arquivo por tipo e regime. Filtro '+re);return parts.get(matches[0])}
 const txt=k=>new TextDecoder('windows-1252').decode(find(new RegExp('^TB_'+k+'\\.TXT$'))).split(/\r?\n/).filter(Boolean);
 for(const f of files){
  const name=norm(f.name).replace(/\s+\./g,'.');check(!parts.has(name),'Arquivo duplicado '+name);
  if(u==='SE'&&!/^TB_(IN(SUMO|SUMO_PRECO.*)|SERVICO(_PRECO)?|COMPOSICAO|PERIODO)\.TXT$/.test(name))continue;
  if(u==='GO'&&f.raw){parts.set(name,f.raw);continue}
  const b=await f.arrayBuffer();
  if(/\.RAR$/.test(name)&&u==='RJ'){
   say('Descompactando as planilhas da EMOP…');
   importScripts('rar.js');
   const un=await Unrar.createExtractorFromData({data:b,wasmBinary:await (await fetch('unrar.wasm')).arrayBuffer()});
   const lst=[...un.getFileList().fileHeaders],chosen=lst.filter(x=>/(^|[\\/])(COMP|DIPR|REUT|MAT|ELEM|EMOP)\d{4}\.XLSX?$/i.test(x.name));
   check(chosen.length===6&&chosen.reduce((s,x)=>s+x.unpSize,0)<140e6,'RAR inválido. Selecione as seis planilhas extraídas.');
   for(const x of un.extract({files:chosen.map(x=>x.name)}).files)parts.set(norm(x.fileHeader.name.split(/[\\/]/).pop()),x.extraction);
  }else parts.set(name,b);
 }
 if(u==='SE'){
  const period=fields(txt('PERIODO')[0]),sz=txt('SERVICO'),iz=txt('INSUMO');
  hint=period[0]+'-'+period[1].padStart(2,'0');extra.enc=num(period[8]);extra.mes=num(period[11]);
  const index=(lines,un)=>new Map(lines.filter(l=>l.startsWith('ORSE ')).map(l=>[l.slice(7,19).trim(),[str(l.slice(20,270)),str(l.slice(un,un+6))]]));
  const sm=index(sz,271),im=index(iz,522),div=new Map();
  say('Lendo insumos e serviços da ORSE…');
  for(const m of [i,c])for(const l of txt(m===i?'INSUMO_PRECO':'SERVICO_PRECO')){
   const v=fields(l);if(v[0]!=='ORSE')continue;
   check(v[2]===period[0]&&+v[3]===+period[1],'Competências ORSE divergentes.');
   const a=(m===i?im:sm).get(v[1]);if(!a)throw Error('Cadastro ausente para '+v[1]);
   put(m,v[1],...a,num(v[m===i?10:5]));if(m===c&&v[11]==='D'&&num(v[12])>0)div.set(v[1],num(v[12]));
  }
  const eq=new Map();
  for(const l of txt('INSUMO_PRECO_EQUIPAMENTO_MAODEOBRA')){
   const a=fields(l);if(a[0]!=='ORSE')continue;
   if(!eq.has(a[1]))eq.set(a[1],[]);eq.get(a[1]).push([a[6],num(a[7])]);
  }
  extra.equip=[];
  for(const l of txt('INSUMO_PRECO_EQUIPAMENTO')){
   const a=fields(l);if(a[0]!=='ORSE')continue;
   const k=a[1];extra.equip.push([k,...a.slice(5,10).map(num),a[11],...a.slice(12,21).map(num),eq.get(k)||[]]);
  }
  for(const l of txt('COMPOSICAO')){
   if(!l.startsWith('ORSE'))continue;
   const a=l.slice(7,19).trim(),p=c.get(a);if(!p)continue;
   const k=(l.slice(40,46)==='SINAPI'?'S':'')+l.slice(47,59).trim(),sec=l[38]==='S'?'s':({P:'m',E:'e',M:'t'})[l[117]]||'x';
   let n=num(l.slice(59,78));if(div.has(a)&&['m','e'].includes(sec))n/=div.get(a);
   const hp=num(l.slice(78,97)),hi=num(l.slice(97,116));
   if(sec==='e'&&(hp||hi)){if(hp)p[5].push([k+'-CHP',n*hp,sec]);if(hi)p[5].push([k+'-CHI',n*hi,sec]);}
   else p[5].push([k,n,sec]);
   if(sec==='m'&&i.has(k))i.get(k)[5]=1;
  }
  warnings.push('A ORSE mantém os auxiliares SINAPI da base integrada. Estes TXT atualizam a parcela ORSE. Não alteram o catálogo SINAPI.');
 }
 if(u==='RJ'){
  const get=n=>{say('Lendo '+n+'…');const a=find(new RegExp('^'+n+'\\d{4}\\.XLSX?$'));return rows(a).slice(1)};
  const periods=new Set([...parts.keys()].map(x=>x.match(/(\d{4})\.XLSX?$/)?.[1]).filter(Boolean));
  check(periods.size===1,'As planilhas EMOP devem ter a mesma competência.');const [m]=periods;hint='20'+m.slice(2)+'-'+m.slice(0,2);
  const el=new Map(get('ELEM').map(a=>[text(a[0]),num(a[1])])),pr=new Map(get('EMOP').map(a=>[text(a[0]),num(a[1])]));
  for(const a of get('MAT')){const k=text(a[0]);put(i,k,a.slice(1,5).join(''),a[5],num(a[6])??el.get(k))}
  const alias=new Map(),canonical=k=>k.replace(/[A-E]$/,x=>String(x.charCodeAt(0)-65));
  for(const a of get('DIPR')){
   const k=text(a[0]);if(!/^\d\d\.\d{3}\.\d{4}-[0-4A-E]$/.test(k)||k.includes('.9999-'))continue;
   put(c,canonical(k),a.slice(1,7).join(''),a[7],num(a[8])??pr.get(k),/[A-E]$/.test(k));
  }
  for(const a of get('REUT')){
   const k=text(a[0]),j=text(a[1]).replace(/^(\d\d)(\d{3})(\d{4})(.)$/,'$1.$2.$3-$4'),r=c.get(canonical(j));
   if(r){alias.set(k,canonical(j));r[/[A-E]$/.test(j)?7:6]=[k,el.get(k)]}
  }
  const pairs=new Map();
  for(const a of get('COMP')){
   const k=text(a[0]),r=c.get(canonical(k));if(!r)continue;
   const key=canonical(k)+'/'+text(a[1]),b=text(a[2]);
   if(/[A-E]$/.test(k)){const old=pairs.get(key);if(old&&/^20\d{3}$/.test(b)&&/^019/.test(old)&&i.has(old)&&i.has(b)&&i.get(b)[1].startsWith(i.get(old)[1].split(', INCLUSIVE ENCARGOS')[0])){i.get(old)[6]=b;i.get(old)[4]=i.get(b)[3]}continue}
   pairs.set(key,b);
   r[5].push([alias.get(b)||b,num(a[3]),alias.has(b)?'x':'t',num(a[4])||0]);
  }
 }
 if(u==='GO'){
    const dates=new Set([...parts.values()].map(v=>v.match(/Data base:\s*\d\d\/(\d\d)\/(20\d\d)/i)).filter(Boolean).map(x=>x[2]+'-'+x[1]));
    check(dates.size===1,'Confira as datas-base dos relatórios GOINFRA.');hint=[...dates][0];
 }
 if(u==='CE'||u==='MG'||u==='GO'){
  for(const cd of [false,true]){
   const regime=cd?'Desonerado':'Onerado';
   const select=re=>{
    const ks=[...parts.keys()].filter(k=>re.test(k));
    const matches=ks.filter(k=>(u==='CE'?/\d+\.1(-| |\.XLS)|\bCD\b/.test(k):u==='MG'?/COM_DESONERACAO|\bCD\b/.test(k):/(\bCD\b|COM DESONERACAO)/.test(k))===cd);
    check(matches.length===1,'Falta um arquivo de '+regime+' ou há duplicidade em '+re);return parts.get(matches[0]);
   };
   say('Conferindo '+regime+'…');
   let cs;
   if(u==='CE'){
    for(const a of parseSeinfraInsumos(select(/INSUM/),cd))put(i,a.codigo,a.descricao,a.unidade,a.precoNaoDesonerado??a.precoDesonerado,cd,a.tipo==='Mão de Obra'?1:a.tipo==='Equipamento'?4:0);
    cs=parseSeinfraComposicoes(select(/COMPOS/),regime);
   }else if(u==='GO'){
    if(!cd)for(const a of parseGoinfraMaterialRows(find(/MATERIAL/)))put(i,a.codigo,a.descricao,a.unidade,a.preco);
    for(const a of parseGoinfraLaborRows(select(/MAO.*OBRA/)))put(i,a.codigo,a.descricao,a.unidade,a.preco,cd,1);
    cs=parseGoinfraCompositionRows(select(/COMPOS/));
   }else{
    const f=select(/COMPOS/);
    const dates=new Set([...parts.keys()].map(x=>x.match(/^(20\d\d)(\d\d)_CENTRAL/i)).filter(Boolean).map(x=>x[1]+'-'+x[2]));
    check(dates.size===1,'Use a mesma referência da Região Central do SICOR/MG.');hint=[...dates][0];
    const p=createSicorMgCompositionParser(regime);
    readMG(f,p.push);p.finish();cs=p.compositions;
   }
   for(const a of cs){
    if(u==='MG'&&norm(a.descricao)==='LIVRE'&&!a.custo)continue;
    const k=a.codigo.split('.')[1]||a.codigo,r=put(c,k,a.descricao,a.unidade,a.custo,cd);
    if(!r)continue;
    for(const b of a.itens){
     const j=b.codigo.split('.')[1]||b.codigo,cl=norm(b.situacao),s=b.tipo==='COMPOSICAO'?'s':cl.includes('MAO')?'m':cl.includes('EQUIP')?'e':'t';
     const item=(key,qty,price)=>{
      if(u==='MG'&&/^(MAT|MO|EQ)/.test(key)&&s!=='s'&&(!i.get(key)?.[cd?4:3]))put(i,key,b.descricao,b.unidade,price,cd,s==='m'?1:s==='e'?4:0);
      if(!cd)r[5].push([key,qty,s]);
     };
     if(b.horas){for(const t of [0,1])item(j+(t?'-CHI':'-CHP'),b.coeficiente*Number(b.horas[t+2]||0),number(b.horas[t]))}
     else item(j,b.coeficiente,b.preco);
    }
   }
  }
 }
 if(u==='ES'){
  const dates=new Set([...parts.keys()].map(x=>x.match(/_(20\d\d)_(\d\d)_/)).filter(Boolean).map(x=>x[1]+'-'+x[2]));
  check(dates.size<=1,'Confira a competência DER/ES.');hint=[...dates][0]||'';
  const key=k=>text(k).replace(/^'/,'');
  for(const a of rows(find(/INSUM/)))if(/^\d{6}$/.test(key(a[0])))put(i,key(a[0]),a[1],a[2],num(a[3]));
  for(const a of rows(find(/SERVIC/)))if(/^\d{6}$/.test(key(a[0])))put(c,key(a[0]),a[2],a[3],num(a[5]));
  let r,sec;
  for(const a of rows(find(/COMPOS/))){
   const h=norm(a[0]);if(h==='SERVICO:'){r=c.get(text(a[1]).slice(0,6));sec='';continue}if(!r)continue;
   if(['EQUIPAMENTO','MAO-DE-OBRA','MATERIAL','SERVICOS','ITENS DE TRANSPORTE','ITENS DE INCIDENCIA'].includes(h))sec=({'EQUIPAMENTO':'e','MAO-DE-OBRA':'m',MATERIAL:'t',SERVICOS:'s','ITENS DE TRANSPORTE':'s'})[h]||'';
   const j=key(a[sec==='t'||h==='SERVICOS'||(sec==='s'&&text(a[5]).startsWith("'"))?5:3]);
   if(sec&&/^\d{6}$/.test(j)){
    const q=num(a[sec==='e'?5:sec==='s'?text(a[5]).startsWith("'")?7:10:8]);
    if(q!=null)r[5].push([j,q,sec]);
    if(sec==='m'&&i.has(j)){i.get(j)[5]=1;i.get(j)[6]=num(a[7])}
   }
  }
 }
 check(c.size&&i.size,'Não encontrei os cadastros de composições e insumos. Confira os arquivos e a fonte.');
 if(bad.length)warnings.push('Preços repetidos e divergentes em '+new Set(bad).size+' códigos. Conferir '+bad.slice(0,4).join(', ')+'.');
 return {u,hint,i:[...i.values()],c:[...c.values()],extra,warnings};
}
function readMG(b,consume){
 let size=0;
 const z=fflate.unzipSync(new Uint8Array(b),{filter(e){if(!/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(e.name))return false;size+=e.originalSize;check(size<470e6,'Planilha demasiado grande.');return true}});
 const enc=new TextDecoder(),dec=x=>x.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
 const strings=Array.from(enc.decode(z['xl/sharedStrings.xml']).matchAll(/<si>([\s\S]*?)<\/si>/g),m=>dec(m[1].replace(/<[^>]+>/g,'')));
 const sheet=Object.entries(z).filter(([k])=>k.includes('worksheets/')).sort((a,b)=>b[1].length-a[1].length)[0][1];
 let left='';
 for(let j=0;j<sheet.length;j+=524288){
  const lines=(left+enc.decode(sheet.subarray(j,j+524288),{stream:true})).split('</row>');left=lines.pop();
  for(const line of lines){
   let row=[];
   for(const m of line.matchAll(/<c\b([^>]*?)\br="([A-Z]+)\d+"([^>]*)>(?:<v>([^<]*)<\/v>|<is><t[^>]*>([\s\S]*?)<\/t><\/is>)/g)){
    const n=[...m[2]].reduce((s,k)=>s*26+k.charCodeAt(0)-64,0)-1;
    row[n]=/t="s"/.test(m[1]+m[3])?strings[+m[4]]:dec(m[4]||m[5]||'');
   }
   consume(row);
  }
 }
}
if(typeof importScripts==='function'){
 importScripts('xlsx.js','zip.js');
 onmessage=async e=>{try{const raw=await parse(e.data.u,e.data.files);say('Compactando dados para conferência…');
 const data=await new Response(new Blob([JSON.stringify(raw)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
 postMessage({data,hint:raw.hint,counts:[raw.i.length,raw.c.length]},[data]);}catch(x){postMessage({error:x.message})}};
}
if(typeof module==='object')module.exports=parse;
