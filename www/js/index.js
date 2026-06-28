const PROVS={
  free:{label:'🌐 Google Translate',color:'#3dd68c',model:'free'},
  anthropic:{label:'🤖 Claude',color:'#b06bff',model:'claude-sonnet-4-6'},
  openrouter:{label:'🔀 OpenRouter',color:'#7c5cfc',model:'openrouter/auto'},
  gemini:{label:'✨ Gemini',color:'#4285f4',model:'gemini-2.5-flash'},
  groq:{label:'⚡ Groq',color:'#f0a030',model:'llama-3.3-70b-versatile'}
};
let currentMode='file',uploadedFiles=[],resultContent='',resultFilename='translated.rpy';let translatedFiles=[],currentProvider='';

// INIT
window.addEventListener('DOMContentLoaded',()=>{
  ['anthropic','openrouter','gemini','groq'].forEach(p=>{
    try{const k=localStorage.getItem('vnt_key_'+p);if(k){document.getElementById('key-'+p).value=k;updateDots(p,true);}}catch(e){}
  });
  // free provider selalu tersedia
  updateDots('free',true);
  try{const lp=localStorage.getItem('vnt_provider');if(lp&&PROVS[lp])useProvider(lp,true);}catch(e){}
});

// SIDEBAR
function toggleSB(){document.getElementById('sidebar').classList.toggle('open');document.getElementById('overlay').classList.toggle('show');}
document.getElementById('overlay').onclick=()=>{document.getElementById('sidebar').classList.remove('open');document.getElementById('overlay').classList.remove('show');};

// PAGES
function showPage(id,btn){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.remove('active'));
  document.getElementById('page-'+id).classList.add('active');
  if(btn)btn.classList.add('active');
  const t={translator:['Translator','Upload atau paste skrip game'],api:['API Manager','Kelola API key provider']};
  document.getElementById('pg-title').textContent=t[id][0];
  document.getElementById('pg-sub').textContent=t[id][1];
  if(window.innerWidth<=768){document.getElementById('sidebar').classList.remove('open');document.getElementById('overlay').classList.remove('show');}
}

// PROVIDER
function getKey(p){try{return localStorage.getItem('vnt_key_'+p)||'';}catch(e){return '';}}

function saveKey(p){
  const v=document.getElementById('key-'+p).value.trim();
  if(!v){toast('Masukkan API key dulu!','err');return;}
  try{localStorage.setItem('vnt_key_'+p,v);}catch(e){}
  updateDots(p,true);
  toast('Key '+PROVS[p].label+' tersimpan ✓','ok');
}

function clearKey(p){
  document.getElementById('key-'+p).value='';
  try{localStorage.removeItem('vnt_key_'+p);}catch(e){}
  updateDots(p,false);
  if(currentProvider===p){currentProvider='';updatePill();}
  toast('Key dihapus','ok');
}

function useProvider(p,silent=false){
  const key=getKey(p);
  if(!key&&!silent&&p!=='free'){toast('Simpan API key '+PROVS[p].label+' dulu!','err');return;}
  currentProvider=p;
  try{localStorage.setItem('vnt_provider',p);}catch(e){}
  Object.keys(PROVS).forEach(k=>{
    const apc=document.getElementById('apc-'+k);
    const ubtn=document.getElementById('use-'+k);
    const prow=document.getElementById('prow-'+k);
    if(k===p){apc.classList.add('is-active');if(ubtn)ubtn.textContent='✓ Provider Aktif';if(prow)prow.classList.add('cur');}
    else{apc.classList.remove('is-active');if(ubtn)ubtn.textContent='Gunakan Provider Ini';if(prow)prow.classList.remove('cur');}
  });
  updatePill();
  if(!silent)toast('Aktif: '+PROVS[p].label,'ok');
}

function updateDots(p,hasKey){
  document.getElementById('dot-'+p).className='pdot'+(hasKey?' ok':'');
  document.getElementById('apdot-'+p).className='apc-dot2'+(hasKey?' ok':'');
  const apc=document.getElementById('apc-'+p);
  if(hasKey)apc.classList.add('has-key');else apc.classList.remove('has-key');
}

function updatePill(){
  const dot=document.getElementById('pill-dot');
  const lbl=document.getElementById('pill-lbl');
  if(currentProvider&&PROVS[currentProvider]){
    dot.style.background=PROVS[currentProvider].color;
    dot.style.boxShadow='0 0 6px '+PROVS[currentProvider].color;
    lbl.textContent=PROVS[currentProvider].label;
  }else{
    dot.style.background='var(--muted)';dot.style.boxShadow='none';lbl.textContent='Pilih Provider';
  }
}

// MODE
function setMode(m,btn){
  currentMode=m;
  document.querySelectorAll('.mode-tab').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('mode-file').style.display=m==='file'?'block':'none';
  document.getElementById('mode-text').style.display=m==='text'?'block':'none';
}

// FILE UPLOAD
const dropZone=document.getElementById('drop-zone');
const fileInput=document.getElementById('file-input');
dropZone.addEventListener('dragover',e=>{e.preventDefault();dropZone.classList.add('drag');});
dropZone.addEventListener('dragleave',()=>dropZone.classList.remove('drag'));
dropZone.addEventListener('drop',e=>{e.preventDefault();dropZone.classList.remove('drag');handleFiles(Array.from(e.dataTransfer.files));});
fileInput.addEventListener('change',e=>handleFiles(Array.from(e.target.files)));

async function handleFiles(files){
  uploadedFiles=files;
  const wrap=document.getElementById('file-info-wrap');
  wrap.innerHTML=files.map((f,i)=>`
    <div class="file-card">
      <span class="fc-icon">${f.name.endsWith('.rpy')||f.name.endsWith('.rpyc')?'🎭':'📄'}</span>
      <div><div class="fc-name">${f.name}</div><div class="fc-size">${fmtSize(f.size)}</div></div>
      <button class="fc-rm" onclick="removeFile(${i})">✕</button>
    </div>`).join('');
  if(files.length){
    try{const t=await files[0].text();document.getElementById('previewBox').style.display='block';document.getElementById('previewContent').textContent=t.slice(0,50000);}catch(e){}
  }else{document.getElementById('previewBox').style.display='none';}
}

function removeFile(i){uploadedFiles.splice(i,1);handleFiles(uploadedFiles);}

document.getElementById('src-text').addEventListener('input',function(){document.getElementById('src-count').textContent=this.value.split('\n').length+' baris';});


function extractRPGMakerText(source){
  try{
    const data=JSON.parse(source);
    const jobs=[];
    if(Array.isArray(data.events)||data.events){
      const events=(data.events||[]).filter(Boolean);
      for(const ev of events){
        for(const page of (ev.pages||[])){
          for(const cmd of (page.list||[])){
            if(cmd.code===401 && Array.isArray(cmd.parameters)){
              jobs.push({ref:cmd.parameters,index:0,text:String(cmd.parameters[0]||"")});
            }else if(cmd.code===102 && Array.isArray(cmd.parameters) && Array.isArray(cmd.parameters[0])){
              cmd.parameters[0].forEach((t,i)=>jobs.push({ref:cmd.parameters[0],index:i,text:String(t)}));
            }
          }
        }
      }
    }
    return {isRPG:true,data,jobs};
  }catch(e){return {isRPG:false};}
}

// TRANSLATE
async function startTranslate(){
  if(!currentProvider){toast('Pilih provider di API Manager dulu!','err');showPage('api',document.querySelectorAll('.nav-item')[1]);return;}
  const apiKey=currentProvider==='free'?'':getKey(currentProvider);
  if(!apiKey&&currentProvider!=='free'){toast('API key belum disimpan!','err');showPage('api',document.querySelectorAll('.nav-item')[1]);return;}

  let sourceText='';
  if(currentMode==='file'){
    if(!uploadedFiles.length){toast('Upload file dulu!','err');return;}
    translatedFiles=[];
    document.getElementById('btn-go').disabled=true;
    document.getElementById('progress-wrap').classList.add('show');
    document.getElementById('progress-log').innerHTML='';
    for(let fi=0;fi<uploadedFiles.length;fi++){
      const file=uploadedFiles[fi];
      setProgress(Math.round(fi/uploadedFiles.length*100),'Memproses '+file.name);
      logLine('📄 '+file.name);
      try{
        sourceText=await file.text();
        let rpgFile=extractRPGMakerText(sourceText);
        let out;
        if(rpgFile.isRPG && rpgFile.jobs.length){
          const opts={
            srcLang:document.getElementById('src-lang').value,
            dstLang:document.getElementById('dst-lang').value,
            preserve:document.getElementById('opt-preserve').checked,
            natural:document.getElementById('opt-natural').checked,
            adult:document.getElementById('opt-adult').checked,
            names:document.getElementById('opt-names').checked
          };
          const translated=await translateChunk(rpgFile.jobs.map(x=>x.text).join("\n"),opts,apiKey);
          translated.split("\n").forEach((t,i)=>{if(i<rpgFile.jobs.length)rpgFile.jobs[i].ref[rpgFile.jobs[i].index]=t;});
          out=JSON.stringify(rpgFile.data,null,2);
        }else{
          out=await translateChunk(sourceText,{
          srcLang:document.getElementById('src-lang').value,
          dstLang:document.getElementById('dst-lang').value,
          preserve:document.getElementById('opt-preserve').checked,
          natural:document.getElementById('opt-natural').checked,
          adult:document.getElementById('opt-adult').checked,
          names:document.getElementById('opt-names').checked
        },apiKey);
        }
        translatedFiles.push({name:file.name,content:out});
        resultContent=out;
      }catch(err){
        translatedFiles.push({name:file.name,content:await file.text()});
        logLine('✗ '+file.name+' gagal','err');
      }
    }
    setProgress(100,'Selesai');
    document.getElementById('btn-go').disabled=false;
    document.getElementById('result-text').value='Selesai '+translatedFiles.length+' file. Klik Download.';
    document.getElementById('result-panel').style.display='block';
    toast('Semua file selesai','ok');
    return;
  }else{
    sourceText=document.getElementById('src-text').value.trim();
    if(!sourceText){toast('Teks tidak boleh kosong!','err');return;}
    resultFilename='translated.rpy';let translatedFiles=[];
  }

  let rpg=extractRPGMakerText(sourceText);

  const opts={
    srcLang:document.getElementById('src-lang').value,
    dstLang:document.getElementById('dst-lang').value,
    preserve:document.getElementById('opt-preserve').checked,
    natural:document.getElementById('opt-natural').checked,
    adult:document.getElementById('opt-adult').checked,
    names:document.getElementById('opt-names').checked,
  };

  let lines,chunks=[];
  if(rpg.isRPG && rpg.jobs.length){
    lines=rpg.jobs.map(x=>x.text);
    const CHUNK=40;
    for(let i=0;i<lines.length;i+=CHUNK)chunks.push(lines.slice(i,i+CHUNK).join("\n"));
    logLine("🎮 RPG Maker Smart Parser aktif ("+rpg.jobs.length+" dialog)");
  }else{
    lines=sourceText.split("\n");
    const CHUNK=60;
    for(let i=0;i<lines.length;i+=CHUNK)chunks.push(lines.slice(i,i+CHUNK).join("\n"));
  }

  document.getElementById('btn-go').disabled=true;
  document.getElementById('result-panel').style.display='none';
  document.getElementById('stats-row').style.display='none';
  document.getElementById('progress-wrap').classList.add('show');
  document.getElementById('progress-log').innerHTML='';
  setProgress(0,`Memproses 0/${chunks.length} chunk...`);
  logLine(`📄 ${lines.length} baris | ${chunks.length} chunk | ${PROVS[currentProvider].label}`);

  const results=[];let dialogs=0;
  for(let i=0;i<chunks.length;i++){
    setProgress(Math.round((i/chunks.length)*100),`Chunk ${i+1} / ${chunks.length}...`);
    try{
      const r=await translateChunk(chunks[i],opts,apiKey);
      results.push(r);
      const m=r.match(/"[^"]+"/g);if(m)dialogs+=m.length;
      logLine(`✓ Chunk ${i+1} selesai`,'ok');
    }catch(e){logLine(`✗ Chunk ${i+1}: ${e.message}`,'err');results.push(chunks[i]);}
    if(i<chunks.length-1)await sleep(300);
  }

  setProgress(100,'Selesai!');
  if(rpg.isRPG && rpg.jobs.length){
    let idx=0;
    results.join("\n").split("\n").forEach(t=>{
      if(idx<rpg.jobs.length){rpg.jobs[idx].ref[rpg.jobs[idx].index]=t;idx++;}
    });
    resultContent=JSON.stringify(rpg.data,null,2);
  }else{
    resultContent=results.join("\n");
  }
  document.getElementById('stat-lines').textContent=lines.length;
  document.getElementById('stat-dialogs').textContent=dialogs;
  document.getElementById('stat-chunks').textContent=chunks.length;
  document.getElementById('stats-row').style.display='grid';
  document.getElementById('result-text').value=resultContent;
  document.getElementById('result-panel').style.display='block';
  if(currentMode==='text'){document.getElementById('preview-text').value=resultContent;document.getElementById('dst-count').textContent=resultContent.split('\n').length+' baris';}
  // keep scroll position; don't jump to result
  document.getElementById('btn-go').disabled=false;
  toast('Terjemahan selesai! 🎉','ok');
}

async function translateChunk(text,opts,apiKey){
  const srcNote=opts.srcLang==='auto'?'Auto-detect source language':`Source: ${opts.srcLang}`;
  const sys=`You are a professional Visual Novel / Ren'Py game script translator.
RULES:
1. Translate ONLY dialogue (text in quotes) and narrative descriptions
2. ${opts.preserve?'PRESERVE all code: labels, variables, indentation, keywords, character identifiers':'Adjust structure as needed'}
3. ${opts.natural?'Use natural fluent '+opts.dstLang+' — not robotic/literal':'Translate literally'}
4. ${opts.adult?'This is 18+ adult game — translate ALL content including explicit scenes accurately without censoring':'Keep content appropriate'}
5. ${opts.names?'Translate character names if meaningful':'Keep character names as-is — do NOT translate identifiers'}
6. Output ONLY the translated script. No comments or explanations.
7. ${srcNote} → Target: ${opts.dstLang}`;
  const userMsg=`Translate this game script:\n\n${text}`;
  const p=currentProvider;

  if(p==='anthropic'){
    const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json','x-api-key':apiKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:PROVS.anthropic.model,max_tokens:1000,system:sys,messages:[{role:'user',content:userMsg}]})});
    if(!r.ok){const e=await r.json();throw new Error(e.error?.message||'Anthropic '+r.status);}
    const d=await r.json();return d.content.map(b=>b.text||'').join('');
  }
  if(p==='openrouter'){
    const models=[
'openrouter/auto',
'qwen/qwen3-32b:free',
'google/gemma-3-27b-it:free',
'meta-llama/llama-3.3-70b-instruct:free',
'deepseek/deepseek-r1-0528:free'
];
    let lastErr='';
    for(const mdl of models){
      const r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+apiKey,'HTTP-Referer':location.origin,'X-Title':'VN Translator','Accept':'application/json'},body:JSON.stringify({model:mdl,temperature:0.2,max_tokens:8192,messages:[{role:'system',content:sys},{role:'user',content:userMsg}]})});
      if(r.ok){const d=await r.json();return d.choices?.[0]?.message?.content||'';}
      const e=await r.json().catch(()=>({}));lastErr=e.error?.message||'error';
      const retryWords=['provider returned error','provider error','unavailable','no provider','429','502','503','504','rate','overloaded','timeout'];
const shouldRetry=retryWords.some(w=>lastErr.toLowerCase().includes(w));
if(!shouldRetry) throw new Error(lastErr);
    }
    throw new Error(lastErr||'Semua model OpenRouter gagal');
  }
  if(p==='gemini'){
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${PROVS.gemini.model}:generateContent?key=${apiKey}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({system_instruction:{parts:[{text:sys}]},contents:[{role:'user',parts:[{text:userMsg}]}],generationConfig:{temperature:0.2,maxOutputTokens:8192}})});
    if(!r.ok){const e=await r.json();throw new Error(e.error?.message||'Gemini '+r.status);}
    const d=await r.json();return d.candidates?.[0]?.content?.parts?.map(x=>x.text||'').join('')||'';
  }
  if(p==='groq'){
    const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+apiKey},body:JSON.stringify({model:PROVS.groq.model,messages:[{role:'system',content:sys},{role:'user',content:userMsg}]})});
    if(!r.ok){const e=await r.json();throw new Error(e.error?.message||'Groq '+r.status);}
    const d=await r.json();return d.choices?.[0]?.message?.content||'';
  }
  if(p==='free'){
    // Google Translate via unofficial endpoint — no API key needed
    const srcLang=opts.srcLang==='auto'?'auto':opts.srcLang.toLowerCase().slice(0,2);
    const dstLang=opts.dstLang.toLowerCase().slice(0,2);
    const langMap={indonesian:'id',english:'en',japanese:'ja',chinese:'zh',korean:'ko',french:'fr',german:'de',spanish:'es',portuguese:'pt',russian:'ru'};
    const sl=langMap[opts.srcLang.toLowerCase()]||srcLang;
    const dl=langMap[opts.dstLang.toLowerCase()]||dstLang;
    const lines=text.split('\n');
    const translated=[];
    const smart=!lines.some(l=>l.includes('"'));
    for(const line of lines){
      if(smart){
        if(!line.trim()){translated.push(line);continue;}
        try{
          const url=`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${dl}&dt=t&q=${encodeURIComponent(line)}`;
          const r=await fetch(url);
          const d=await r.json();
          translated.push(d[0].map(x=>x[0]).join(''));
        }catch(e){translated.push(line);}
        await sleep(100);
        continue;
      }
      const quoteMatch=line.match(/^(\s*\w*\s*)"(.*)"(.*)$/);
      if(quoteMatch&&quoteMatch[2].trim()){
        const prefix=quoteMatch[1],content=quoteMatch[2],suffix=quoteMatch[3]||'';
        try{
          const url=`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${dl}&dt=t&q=${encodeURIComponent(content)}`;
          const r=await fetch(url);
          const d=await r.json();
          translated.push(`${prefix}"${d[0].map(x=>x[0]).join('')}"${suffix}`);
        }catch(e){translated.push(line);}
      }else translated.push(line);
    }
    return translated.join('\n');
  }
  throw new Error('Provider tidak dikenal');
}

// UTILS
function setProgress(pct,text){document.getElementById('progress-bar').style.width=pct+'%';document.getElementById('progress-pct').textContent=pct+'%';document.getElementById('progress-text').textContent=text;}
function logLine(msg,type=''){const log=document.getElementById('progress-log');const d=document.createElement('div');d.className='log-line '+(type||'');d.textContent=msg;log.appendChild(d);log.scrollTop=log.scrollHeight;}
function toast(msg,type='ok'){const t=document.getElementById('toast');document.getElementById('ti').textContent=type==='ok'?'✓':'✕';document.getElementById('ti').className='ti '+type;document.getElementById('tmsg').textContent=msg;t.className='toast show';setTimeout(()=>t.classList.remove('show'),3000);}
function copyResult(){navigator.clipboard.writeText(resultContent).then(()=>toast('Disalin!','ok'));}
function downloadResult(){
if(translatedFiles.length>1 && window.JSZip){
 const zip=new JSZip();
 translatedFiles.forEach(f=>zip.file(f.name,f.content));
 zip.generateAsync({type:'blob'}).then(blob=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='translated_files.zip';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('ZIP berhasil didownload','ok');
 });
 return;
}
 const originalName=uploadedFiles.length?uploadedFiles[0].name:resultFilename;
 const blob=new Blob([resultContent],{type:'application/octet-stream'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download=originalName;
 a.click();
 URL.revokeObjectURL(a.href);
 toast('Downloaded: '+originalName,'ok');
}
function sleep(ms){return new Promise(r=>setTimeout(r,ms));}
function fmtSize(b){if(b<1024)return b+' B';if(b<1048576)return(b/1024).toFixed(1)+' KB';return(b/1048576).toFixed(1)+' MB';}