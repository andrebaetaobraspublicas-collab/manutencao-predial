// Navegação do OrçaPro SINAPI. Mantém os índices e as fichas da base original.
(function (O) {
  'use strict';
  const F = O.factors, M = O.macro, A = O.app, UI = O.ui, CAT = O.catalog;
  const enabled = b => b?.raw?.ref === '11/2026';
  const moves = new Map(Object.entries({
    'Passeios de Concreto':'urb', 'Tubulões':'fund','Energia Solar para Edificações':'ele',
    'Concreto Protendido':'estr','Concreto Projetado':'estr','Sinalização Horizontal Viária':'urb',
    'Sinalização Vertical Viária':'urb','Galerias com Aduelas de Concreto':'urb','Brises':'esq',
    'Parquinhos e Equipamentos de Ginástica ao Ar Livre':'paisag',
    'Escoramento e Preparo de Fundo de Valas':'terra','Peitoris e Chapins':'rev','Produção de Concreto':'aux',
    'Acessibilidade':'paisag','Asfalto':'urb','Dissipadores de Energia':'urb','Dragagem':'terra',
    'Esgotamento de Vala e Rebaixamento do Lençol Freático':'terra','Lastro':'fund','Monocapa':'rev',
    'Montagem de gruas e cremalheiras':'prel','Peneiramento e Ensacamento de Areia em Obra':'aux',
    'Produção de Concretos e Argamassas Utilizando Agregado Reciclado':'aux',
    'Rasgos e Fixações':'hid','Reservatórios de Concreto e Metálicos':'hid',
    'Sistemas Hospitalares - Pontos de Consumo':'esp','Solda de Topo em Elementos de Aço':'estr',
    'Supressão Vegetal':'prel','Tratamentos Superficiais':'urb','Tunnel Liner':'urb','Usinagens':'urb'
  }));
  const titles={
    prel:'Serviços preliminares e canteiro de obras',terra:'Terraplenagem, escavações e dragagem',
    fund:'Fundações, contenções e lastros',estr:'Estruturas de concreto, aço e madeira',
    esp:'Instalações especiais, incêndio, gás e climatização',urb:'Pavimentação, drenagem e infraestrutura',
    paisag:'Urbanização, acessibilidade e paisagismo',aux:'Composições auxiliares e produção de materiais'
  };
  const paths=new Map([
    ['Lastro',{fund:'fundações e radiers',rev:'pisos e lajes'}],
    ['Rasgos e Fixações',{hid:'hidrossanitárias',ele:'elétricas',esp:'dutos e incêndio'}]
  ]);
  function disciplines(name,d) {
    if(name==='Lastro') return d.includes('RADIER')?['fund','rev']:d.includes('PISOS')?['rev']:['fund'];
    if(/ELETRO|ELÉTRIC|TOMADA|QUADRO/.test(d)) return ['ele'];
    if(/DUTO|MANGUEIRA/.test(d)) return ['esp'];
    return ['hid'];
  }
  const groups = M.groups, original = F.forGroup, cache = new WeakMap(), macros = new WeakMap();
  M.groups = b => {
    if (!enabled(b)) return groups(b);
    if (macros.has(b)) return macros.get(b);
    const list = groups(b).map(m => ({...m,name:titles[m.key]||m.name,items:[]}));
    const byKey = new Map(list.map(m=>[m.key,m]));
    for (const m of groups(b)) for (const item of m.items) {
      if(paths.has(item.name)){
        const counts=new Map();
        b.raw.comp.g.forEach((gi,j)=>{
          if(gi===item.gi)for(const key of disciplines(item.name,b.raw.comp.d[j])) counts.set(key,(counts.get(key)||0)+1);
        });
        for(const [key,count] of counts) byKey.get(key).items.push({...item,count,name:item.name+' · '+paths.get(item.name)[key]});
        continue;
      }
      const dest = moves.get(item.name) || m.key;
      (byKey.get(dest)||byKey.get(m.key)).items.push(item);
      if(item.name==='Supressão Vegetal') byKey.get('paisag').items.push({...item,name:'Supressão Vegetal · manejo e poda'});
      if (item.name === 'Caixas Enterradas') list.find(x => x.key === 'urb')?.items.push({...item,name:'Caixas Enterradas · drenagem'});
    }
    list.forEach(m => m.items.sort((a,b) => a.name.localeCompare(b.name,'pt-BR')));
    const result = list.filter(m => m.items.length);
    macros.set(b,result);
    return result;
  };
  function build(base,title,members,labels,read) {
    const C = base.raw.comp;
    const rows = members.map(m => ({j:m.j,values:read(C.d[m.j],m,base.unit(m.j))}));
    const factors = labels.map((label,id) => {
      const counts = new Map();
      for (const row of rows) {
        const val = row.values[id] || 'Não especificado';
        counts.set(val,(counts.get(val)||0)+1);
      }
      const values = Array.from(counts,([key,count]) => ({key,label:key,count,empty:false}))
        .sort((x,y)=>x.label.localeCompare(y.label,'pt-BR',{numeric:true}));
      return {id,label,values};
    });
    return {title,size:rows.length,units:[...new Set(rows.map(r=>base.unit(r.j)))],factors,
      members:rows.map(r=>({j:r.j,v:factors.map(f=>f.values.findIndex(x=>x.key===(r.values[f.id]||'Não especificado')))}))};
  }
  function refine(b,g) {
    const C=b.raw.comp;
    if(paths.has(g.name)){
      // Particionar as famílias sem criar novos códigos ou alterar os índices da base.
      return g.families.flatMap(f=>{
        const buckets=new Map();
        for(const m of f.members){
          const key=disciplines(g.name,C.d[m.j]).join(',');
          if(!buckets.has(key)) buckets.set(key,[]);
          buckets.get(key).push(m);
        }
        return Array.from(buckets,([key,members])=>{
          const part=members.length===f.size?f:build(b,f.title,members,f.factors.map(x=>x.label),
            (_,m)=>f.factors.map(x=>x.values[m.v[x.id]].label));
          return {...part,paths:key.split(',')};
        });
      });
    }
    if(g.name==='Solda de Topo em Elementos de Aço')return [build(b,'Soldas em chapa, perfil ou tubo de aço',
      g.families.flatMap(f=>f.members),['Ligação','Junta','Eletrodo','Espessura','Execução'],d=>[
        d.startsWith('SOLDA DE TOPO')?'Topo':d.includes('TRANSPASSE')?'T ou transpasse':'T',
        d.includes('CHANFRADO')?'Chanfrada':d.includes('FILETE')?'Filete':'Em I',
        d.match(/ELETRODO (E\d+)/)?.[1],d.match(/ESPESSURA=([^\.]+)/)?.[1],d.includes('EM SOLO')?'Solo':'Altura'
      ])];
    if(g.name==='Usinagens'){
      const types=new Map();
      for(const m of g.families.flatMap(f=>f.members)){
        const d=C.d[m.j];
        const type=d.includes('ASFÁLTICO')?'Concreto asfáltico':d.includes('A FRIO')?'Pré-misturado a frio':
          d.includes('JAZIDA')?'Solo-cimento':d.includes('SOLO BRITA')?'Solo-brita':
          d.includes('GRADUADA')?'Brita graduada':d.includes('MICRORREVESTIMENTO')?'Microrrevestimento':'Concreto compactado a rolo';
        if(!types.has(type)) types.set(type,[]);
        types.get(type).push(m);
      }
      return Array.from(types,([type,members])=>{
        if(type==='Concreto asfáltico'||type==='Pré-misturado a frio')return build(b,type,members,['Camada','Usina'],
          d=>[d.includes('BINDER')?'Binder':'Rolamento',d.match(/(CONTÍNUA|GRAVIMÉTRICA) DE \d+ TON\/H/)?.[0]||'Não indicada']);
        if(type.startsWith('Solo'))return build(b,type,members,['Mistura','Cimento'],
          d=>[d.match(/\d+%-\d+%/)?.[0]||'Solo de jazida',d.match(/(?:CIMENTO |COM )(\d+%)/)?.[1]||'Sem adição']);
        return build(b,type,members,['Especificação'],d=>[d.replace(/^USINAGEM DE /,'').split('. AF_')[0]]);
      });
    }
    if (g.name==='Passeios de Concreto') return [build(b,'Passeios e pisos de concreto',g.families.flatMap(f=>f.members),
      ['Aplicação','Execução','Acabamento','Resistência','Preparo','Espessura','Armadura','Unidade'],(d,m,u)=>{
        const plate=d.match(/PLACAS DE (\d+ X \d+) CM/);
        return [d.includes('OU PISO')?'Calçada ou piso':'Calçada',plate?'Placas pré-fabricadas · '+plate[1]+' cm':'Moldado no local',
          plate?'Não se aplica':d.includes('ESTAMPADO')?'Estampado':'Convencional (desempenado)',d.match(/\bC\d{2}\b/)?.[0]||'Não se aplica',
          plate?'Sobre argamassa semisseca':d.includes('USINADO')?'Usinado':'Feito em obra',
          d.match(/ESPESSURA (\d+ CM)/)?.[1]||'Sem espessura indicada',d.includes('NÃO ARMADO')?'Não armado':'Armado',u];
      })];
    return g.families.map(f=>{
      const d=C.d[f.members[0].j], make=(title,labels,read)=>build(b,title,f.members,labels,read);
      if (g.name==='Estacas Raiz' && /^ESTACA RAIZ/.test(d)) return make('Estaca raiz',['Perfuração','Diâmetro'],s=>[
        s.includes('EM ROCHA')?'Em rocha':'Sem presença de rocha',s.match(/DIÂMETRO DE (\d+ CM)/)?.[1]]);
      if (g.name.startsWith('Fundações Rasas') && f.members.every(m=>+C.c[m.j]>=96520 && +C.c[m.j]<=96527))
        return make(f.title,['Escavação para colocação de fôrmas'],s=>[s.includes('INCLUINDO ESCAVAÇÃO')?'Inclusa':'Não inclusa']);
      if (g.name==='Pintura em Superfícies Metálicas' && /^(RE)?PINTURA COM TINTA/.test(d))
        return make(d.startsWith('RE')?'Repintura de superfícies metálicas':'Pintura nova de superfícies metálicas',
          ['Superfície e local','Tinta','Camada','Acabamento','Aplicação','Demãos'],s=>[
            s.includes('SOBRE PERFIL')?'Perfil metálico em fábrica':'Em obra, exceto perfil',s.match(/TINTA (\S+)/)?.[1],
            s.includes('FUNDO E ACABAMENTO')?'Fundo e acabamento':s.includes('DE FUNDO')?'Fundo':'Acabamento',
            s.match(/\((ESMALTE [^)]+)\)/)?.[1]|| (s.includes('ACABAMENTO')?'Não especificado':'Não se aplica'),
            s.includes('PULVERIZADA')?'Pulverização':'Rolo ou pincel',s.includes('POR DEMÃO')?'Por demão':'Duas demãos']);
      if (g.name==='Caixas Enterradas' && f.title==='TAMPA') return make('Tampas para caixas enterradas',
        ['Formato ou tipo','Material','Medida interna','Altura','Fornecimento'],s=>[
          s.includes('CIRCULAR')?'Circular · esgoto e drenagem':s.includes('QUADRADA')?'Quadrada':s.includes('R1')?'Retangular R1':'Retangular R2 e R3',
          s.includes('FERRO')?'Ferro fundido':'Concreto pré-moldado',s.match(/(?:DIMENSÕES INTERNAS: |DIÂMETRO INTERNO = )([\d, X]+M)/)?.[1],
          s.match(/ALTURA = ([\d,]+ M)/)?.[1]||'Não indicada',s.includes('FORNECIMENTO')?'Fornecimento e instalação':'Não especificado']);
      if (g.name==='Instalações Prediais de Água Quente em CPVC') {
        const other=f.factors.filter(x=>!['Instalação','Diâmetro (DN)'].includes(x.label));
        const value=(m,label)=>{const x=f.factors.find(x=>x.label===label);return x?.values[m.v[x.id]].label};
        return make(f.title.split(',')[0]+' em CPVC',[...other.map(x=>x.label==='Preparo'?'Tipo':x.label),'Local de instalação','DN','Transição ou rosca'],(s,m)=>{
          const parts=(value(m,'Diâmetro (DN)')||'').split(' X ');
          return [...other.map(x=>value(m,x.label)),value(m,'Instalação'),parts[0].replace(/ MM$/,'')+' mm',parts[1]||'Sem transição'];
        });
      }
      return f;
    });
  }
  let selectedPath, listing=false;
  const pickGroup=UI.act.pickGroup;
  UI.act.pickGroup=el=>{
    const gi=Number(el.dataset.gi);
    const key=el.closest?.('details')?.querySelector('summary[data-k]')?.dataset.k;
    selectedPath=enabled(A.base)&&paths.get(A.base.raw.grupos[gi])?.[key]?{gi,key}:null;
    return pickGroup(el);
  };
  F.forGroup=(b,i)=>{
    if (!enabled(b)) return original(b,i);
    if (!cache.has(b)) cache.set(b,new Map());
    const byGroup=cache.get(b);
    if (!byGroup.has(i)) {
      // O projeto carrega primeiro as composições já usadas. Ordenar só a
      // visão temporária do caderno e devolver os índices reais do orçamento.
      const C=b.raw.comp, order=[];
      C.g.forEach((gi,j)=>{if(gi===i)order.push(j)});
      order.sort((a,z)=>String(C.c[a]).localeCompare(String(C.c[z])));
      const subset={nComp:order.length,unit:j=>b.unit(order[j]),raw:{grupos:b.raw.grupos,ct:b.raw.ct,
        comp:{g:order.map(()=>i),d:order.map(j=>C.d[j])}}};
      const g=original(subset,i);
      for (const f of g.families) for (const m of f.members) m.j=order[m.j];
      const families=refine(b,g).map((f,id)=>({...f,id,gi:i}));
      byGroup.set(i,{...g,families});
    }
    const full=byGroup.get(i);
    // Filtrar só a lista. Busca e seleção por id sempre usam a árvore completa.
    if(!listing||selectedPath?.gi!==i)return full;
    const key=selectedPath.key;
    const families=full.families.filter(f=>f.paths?.includes(key));
    return {...full,name:full.name+' · '+paths.get(full.name)[key],families,count:families.reduce((n,f)=>n+f.size,0)};
  };
  // Diferenças cadastrais e analíticas da revisão 1, sem variações exclusivamente de preço.
  const changed=new Set([100128,100716,100717,100718,100719,100720,100721,100722,100723,100724,100725,100726,100727,100728,100729,100730,100731,100732,100733,100734,100735,100736,100737,100738,100739,100740,100741,100742,100743,100744,100745,100746,100747,100748,100749,100750,100751,100752,100753,100754,100755,100756,100757,100758,100759,100760,100761,100762,101182,101183,101184,101185,101186,101187,101795,101796,101797,101798,101799,101800,101801,101802,101803,101804,101805,102645,102646,102647,102648,104015,104016,104017,104018,104019,104020,104021,104022,104023,104024,104025,104026,104027,104028,104029,104030,104312,104313,104626,89633,89634,89635,89636,89637,89638,89639,89640,89641,89642,89643,89644,89645,89646,89647,89648,89649,89650,89651,89652,89653,89654,89655,89656,89657,89658,89659,89660,89661,89662,89663,89664,89666,89668,89670,89672,89674,89676,89678,89680,89682,89684,89686,89689,89691,89694,89695,89697,89700,89702,89703,89705,89706,89716,89717,89718,89719,89720,89721,89723,89725,89727,89729,89734,89736,89738,89740,89741,89747,89749,89755,89756,89757,89758,89759,89760,89761,89762,89763,89764,89765,89767,89768,89769,89770,89771,89772,89773,89775,89777,89780,89781,89787,89788,89789,89790,89791,89792,89793,89794,89815,89816,89818,89822,89824,89826,89828,89831,89832,89835,89836,89837,89838,89839,89840,89841,89842,89844,89845,89846,89847,94449,94990,94991,94992,94993,94994,94995,95000,95001,95002,95003,95004,95005,95006,95007,97881,97882,97883,97884,97885,97886,97887,97888,97889,97890,97891,97892,97893,97894,97895,97896,97897,97898,97899,97900,97901,97902,97903,97904,97905,97906,97907,97908,98102,98104,98105,98106,98107,98108,98109,98110,98111,98112,98114,98115,99250,99251,99253,99255,99257,99258,99260,99262,99264]);
  const badge=code=> +code>=107857 && +code<=107907 ? '<span class="tag">Nova · nov/26</span> ' :
    changed.has(+code)?'<span class="tag">Alterada · nov/26</span> ':'';
  const note='<p class="note"><strong>Perfuração em rocha</strong> · Confira os custos dos martelos e bits DTH (45826 a 45830) na UF e no regime escolhidos. A referência inclui insumos sem preço.</p>';
  const row=CAT.row,card=CAT.card,view=UI.views.catalog,render=view.render;
  CAT.row=(code,...args)=>{
    const html=row(code,...args);
    return enabled(A.base)?html.replace('<span class="rd">','<span class="rd">'+badge(code)):html;
  };
  CAT.card=(code,...args)=>{
    const html=card(code,...args);
    if (!enabled(A.base)||!html) return html;
    return html.replace('<p class="rc-d">',(+code>=107904&&+code<=107907?note:'')+'<p class="rc-d">'+badge(code));
  };
  view.render=function(...args){
    listing=enabled(A.base)&&A.sel.fam==null&&selectedPath?.gi===A.sel.gi&&!!selectedPath;
    let html;
    try { html=render.apply(this,args); } finally { listing=false; }
    if(!enabled(A.base)||A.sel.cq?.trim())return html;
    const groups=A.base.raw.grupos,name=groups[A.sel.gi];
    let info='';
    if(name==='Estacas Raiz') info='<p class="note">Mobilização e desmobilização excluídas. Em rocha, os códigos 102649 a 102652 de outubro não constam em novembro. Confira os novos serviços 107904 a 107907 por diâmetro antes de substituir.</p>'+note;
    if(name==='Estacas Broca, Strauss e Escavada com Fluido Estabilizante'){
      const i=groups.indexOf('Estacas Escavadas Com Fluido Estabilizante');
      if(i>=0)info='<p class="note">Os códigos 101182 a 101187 estão em <button class="lnk" data-act="pickGroup" data-gi="'+i+'">Estacas escavadas com fluido estabilizante</button>.</p>';
    }
    if(name==='Pintura em Superfícies Metálicas' && A.sel.fam==null)info='<p class="note">Retirada de pintura por hidrojateamento · <button class="lnk" data-act="treeOf" data-code="107869">107869</button></p>';
    return info?html.replace('<div class="gh">','<div class="gh">'+info):html;
  };
})(window.OP);
