async function extractPDF(file,progress){
 const lib=await import('./pdf.min.js');
 lib.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.min.js',location.href).href;
 const doc=await lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useWorkerFetch:false,stopAtErrors:true,disableFontFace:true}).promise;
 let raw='';
 try{
 if(doc.numPages>9000)throw Error('PDF muito extenso.');
 for(let j=1;j<=doc.numPages;j++){
  if(j%20===1)progress(file.name+' · página '+j+' de '+doc.numPages);
  const p=await doc.getPage(j),a=(await p.getTextContent()).items.filter(x=>x.str.trim()).sort((x,y)=>y.transform[5]-x.transform[5]);
  let lines=[];
  for(const t of a){
   let k=lines.at(-1);
   if(!k||Math.abs(k[0].transform[5]-t.transform[5])>2)lines.push(k=[]);
   k.push(t);
  }
  for(const l of lines)raw+=l.sort((a,b)=>a.transform[4]-b.transform[4]).map(x=>x.str.trim()).join('\t')+'\n';
  p.cleanup();
 }
 }finally{await doc.destroy()}
 return {name:file.name,raw};
}
