// datamine-g1.mjs — Phase 9 bis : datamining forensique Monster High G1 (2010-2015)
// Source 1 : Wayback CDX (matchType=prefix, retry backoff)
// Stockage: data/datamine/ (gitignore). Checkpoint state.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const DATA_DIR = path.join(ROOT,'data','datamine');
const STATE = path.join(DATA_DIR,'state.json');
const INDEX = path.join(DATA_DIR,'index.json');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const REF='https://web.archive.org/';
const CURL='curl.exe';
const MAGIC={
  '.swf':b=>[0x46,0x57,0x53].every((v,i)=>b[i]===v)||[0x43,0x57,0x53].every((v,i)=>b[i]===v)||[0x5a,0x57,0x53].every((v,i)=>b[i]===v),
  '.png':b=>b[0]===0x89&&b[1]===0x50&&b[2]===0x4e&&b[3]===0x47,
  '.jpg':b=>b[0]===0xff&&b[1]===0xd8&&b[2]===0xff,
  '.jpeg':b=>b[0]===0xff&&b[1]===0xd8&&b[2]===0xff,
  '.gif':b=>b[0]===0x47&&b[1]===0x49&&b[2]===0x46&&b[3]===0x38,
  '.xml':b=>{const s=b.toString('utf8',0,Math.min(200,b.length)).replace(/^\uFEFF/,'').trimStart();return s.startsWith('<')&&!s.startsWith('<html')&&!s.startsWith('<!DOCTYPE html');},
  '.mp3':b=>b[0]===0x49&&b[1]===0x44&&b[2]===0x33||(b[0]===0xff&&(b[1]&0xf0)===0xf0),
  '.flv':b=>b[0]===0x46&&b[1]===0x4c&&b[2]===0x56,
  '.html':b=>{const s=b.toString('utf8',0,Math.min(2000,b.length));return!s.includes('kids.mattel.com')&&!s.includes('<title>Internet Archive: Temporarily Offline</title>');},
  '.css':()=>true,'.js':()=>true,'.ttf':b=>b[0]===0&&b[1]===1&&b[2]===0&&b[3]===0,
  '.woff':b=>b[0]===0x77&&b[1]===0x4f&&b[2]===0x46&&b[3]===0x46,
};
function ext(u){const m=u.match(/\.([a-z0-9]{1,8})(?:\?|$)/);return m?'.'+m[1].toLowerCase():'';}
function validMagic(b,e){const f=MAGIC[e];return f?f(b):true;}
function sha(b){return crypto.createHash('sha256').update(b).digest('hex');}
function now(){return new Date().toISOString();}
function mkdir(){if(!fs.existsSync(DATA_DIR))fs.mkdirSync(DATA_DIR,{recursive:true});}
function loadState(){mkdir();try{return JSON.parse(fs.readFileSync(STATE,'utf8'));}catch{return{done:[],pending:[],discovered:{}};}}
function saveState(s){fs.writeFileSync(STATE,JSON.stringify(s,null,2));}
function loadIdx(){try{return JSON.parse(fs.readFileSync(INDEX,'utf8'));}catch{return [];}}
function saveIdx(a){fs.writeFileSync(INDEX,JSON.stringify(a,null,2));}
function curl(u,extra=[],mt=60,retries=5){
  let lastErr=null;
  for(let k=0;k<retries;k++){
    try{
      const r=execFileSync(CURL,['-sS','-L','--max-time',String(mt),'-A',UA,'-e',REF,'-D','-',...extra,u],{encoding:'buffer',maxTimeout:mt*1000});
      const t=r.toString('utf8');
      if(t.includes('Temporarily Offline')||t.includes('temporarily offline')){lastErr='offline';const s=Date.now();while(Date.now()-s<3000*(k+1)){}continue;}
      return r;
    }catch(e){lastErr=e;if(k===retries-1)return null;const s=Date.now();while(Date.now()-s<2000*(k+1)){}}
  }
  return null;
}
function split(b){const i=b.indexOf(Buffer.from('\r\n\r\n'));if(i===-1)return{headers:'',body:b};return{headers:b.subarray(0,i).toString('utf8'),body:b.subarray(i+4)};}
function http(h){const m=h.match(/^HTTP\/[\d.]+ (\d{3})/m);return m?parseInt(m[1],10):0;}
function fetchStore(u,ts,era,lang,hint){
  const wb='https://web.archive.org/web/'+ts+'/'+u;
  const e=ext(u);const r=curl(wb,[],60);if(!r)return{ok:false,reason:'curl_null',http:0};
  const{headers,body}=split(r);const h=http(headers);if(h<200||h>=300)return{ok:false,reason:'http_'+h,http:h};
  if(!validMagic(body,e))return{ok:false,reason:'magic_'+e,http:h};
  const hsh=sha(body);const fn=hsh+e;fs.writeFileSync(path.join(DATA_DIR,fn),body);
  return{ok:true,http:h,file:fn,size:body.length,sha256:hsh,magicValid:true};
}
function cdx(u,from='20100101',to='20151231',lim=50000){
  const url='https://web.archive.org/cdx/search/cdx?url='+u+'&matchType=prefix&from='+from+'&to='+to+'&filter=statuscode:200&collapse=urlkey&fl=timestamp,original,mimetype,length&output=json&limit='+lim;
  const r=curl(url,[],120);if(!r)return[];const{headers:_,body}=split(r);const t=body.toString('utf8');
  if(!t.startsWith('['))return [];try{
    const a=JSON.parse(t);if(a.length<2)return[];const h=a[0],out=[];
    for(let i=1;i<a.length;i++){const o={};for(let j=0;j<h.length;j++)o[h[j]]=a[i][j];out.push(o);}
    return out;
  }catch{return[];}
}
function avail(u,ts='20130501'){const r=curl('https://archive.org/wayback/available?url='+encodeURIComponent(u)+'&timestamp='+ts,[],30);if(!r)return null;try{return JSON.parse(r.toString('utf8'));}catch{return null;}}
function extractUrls(b){
  const t=b.toString('utf8',0,Math.min(b.length,5*1024*1024));const s=new Set();
  for(const m of t.matchAll(/(?:["'])(\/[\w\-./]+(?:\?[^"']*)?)(?:["'])/g)){const u=m[1];if(u.startsWith('/')&&!u.startsWith('//'))s.add(u);}
  for(const m of t.matchAll(/https?:\/\/[^"'\s<>()]+/g))s.add(m[0]);
  return [...s];
}
function inSite(u){const r=u.replace(/^\/+/,'');return fs.existsSync(path.join(ROOT,'site',r));}
function eraOf(ts){const y=parseInt(ts.substring(0,4),10);return y<=2010?'2010':y===2011?'2011':y===2012?'2012':y===2013?'2013':y===2014?'2014':'2015';}
function langOf(u){const l=u.toLowerCase();if(l.includes('/fr-')||l.includes('/fr/')||l.includes('fr.monsterhigh'))return'fr-FR';if(l.includes('/uk/')||l.includes('uk.monsterhigh'))return'en-GB';if(l.includes('/de/')||l.includes('de.monsterhigh'))return'de-DE';if(l.includes('/es/')||l.includes('es.monsterhigh'))return'es-ES';if(l.includes('/it/')||l.includes('it.monsterhigh'))return'it-IT';if(l.includes('/br/')||l.includes('br.monsterhigh'))return'pt-BR';if(l.includes('/mx/')||l.includes('mx.monsterhigh'))return'es-MX';return'en-US';}

async function main(){
  const st=loadState();const idx=loadIdx();const done=new Set(st.done);const pend=st.pending.slice();
  let totalStored=0,totalCdx=0;
  const domains=['www.monsterhigh.com','monsterhigh.com','play.monsterhigh.com','m.monsterhigh.com','fr.monsterhigh.com'];
  for(const d of domains){
    console.log(`[CDX] ${d}`);
    const rows=cdx(d);totalCdx+=rows.length;console.log(`  -> ${rows.length} entrées`);
    for(const row of rows){
      const u=row.original;if(done.has(u))continue;if(u.includes('kids.mattel.com'))continue;
      const e=ext(u);if(!['.swf','.xml','.mp3','.flv','.mp4','.html','.css','.js','.png','.jpg','.jpeg','.gif','.ttf','.woff','.svg'].includes(e))continue;
      const er=eraOf(row.timestamp),ln=langOf(u),h=e.slice(1);const res=fetchStore(u,row.timestamp,er,ln,h);done.add(u);
      if(res.ok){totalStored++;idx.push({url:u,source:'wayback',timestamp:row.timestamp,era:er,lang:ln,type:h,size:res.size,sha256:res.sha256,file:res.file,magicValid:true,alreadyInSite:inSite(u),http:res.http,discoveredAt:now()});try{const b=fs.readFileSync(path.join(DATA_DIR,res.file));for(const f of extractUrls(b)){if(!done.has(f)&&!idx.some(x=>x.url===f)){pend.push(f);st.discovered[f]={from:u,src:'recursive'};}}}catch{}}
    }
    saveState({...st,done:[...done],pending:pend});saveIdx(idx);
  }
  console.log(`\nCDX total: ${totalCdx} entrées, ${totalStored} stockés`);
  let rp=0;while(pend.length>0&&rp<300){const u=pend.shift();if(done.has(u))continue;done.add(u);rp++;const e=ext(u);if(!['.swf','.xml','.html','.css','.js'].includes(e))continue;const a=avail(u,'20130501');if(!a||!a.archived_snapshots?.closest?.url)continue;const s=a.archived_snapshots.closest;const res=fetchStore(s.url,s.timestamp,eraOf(s.timestamp),langOf(u),e);if(res.ok){idx.push({url:s.url,source:'wayback-recursive',timestamp:s.timestamp,era:eraOf(s.timestamp),lang:langOf(u),type:e.slice(1),size:res.size,sha256:res.sha256,file:res.file,magicValid:true,alreadyInSite:inSite(s.url),http:res.http,discoveredAt:now(),discoveredFrom:u});try{const b=fs.readFileSync(path.join(DATA_DIR,res.file));for(const f of extractUrls(b)){if(!done.has(f)&&!pend.includes(f))pend.push(f);}}catch{}}saveState({...st,done:[...done],pending:pend});saveIdx(idx);}
  console.log(`Récursif: ${rp} URLs`);
  saveState({...st,done:[...done],pending:pend});saveIdx(idx);
  console.log(`\nTerminé. ${idx.length} ressources dans ${INDEX}`);
}
main().catch(e=>{console.error(e);process.exit(1);});
