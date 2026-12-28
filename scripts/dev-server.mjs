import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {onRequestPost as realtimeToken} from '../functions/api/realtime-token.js';
import {onRequestPost as turn} from '../functions/api/turn.js';
import {onRequestPost as dailyReport} from '../functions/api/daily-report.js';
import {onRequestPost as toeicReport} from '../functions/api/toeic-report.js';

const routes=new Map([
 ['/api/realtime-token',realtimeToken],
 ['/api/turn',turn],
 ['/api/daily-report',dailyReport],
 ['/api/toeic-report',toeicReport],
]);
const mime=new Map([
 ['.css','text/css; charset=utf-8'],['.html','text/html; charset=utf-8'],['.ico','image/x-icon'],
 ['.js','text/javascript; charset=utf-8'],['.json','application/json; charset=utf-8'],['.png','image/png'],
 ['.svg','image/svg+xml'],['.webp','image/webp'],['.woff2','font/woff2'],
]);

export function parseDevVars(source){
 const values={};
 for(const line of source.split(/\r?\n/)){
  const trimmed=line.trim();if(!trimmed||trimmed.startsWith('#'))continue;
  const separator=trimmed.indexOf('=');if(separator<1)continue;
  const key=trimmed.slice(0,separator).trim();if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key))continue;
  values[key]=trimmed.slice(separator+1).trim();
 }
 return values;
}

async function serveApi(incoming,outgoing,url,env,handler){
 if(incoming.method!=='POST'){
  outgoing.writeHead(405,{Allow:'POST','Cache-Control':'no-store'});outgoing.end();return;
 }
 const chunks=[];let size=0;
 for await(const chunk of incoming){size+=chunk.length;if(size>65536){outgoing.writeHead(413,{'Content-Type':'application/json','Cache-Control':'no-store'});outgoing.end(JSON.stringify({error:'요청이 너무 큽니다.'}));return;}chunks.push(chunk);}
 const headers=new Headers();for(const [key,value] of Object.entries(incoming.headers)){if(typeof value==='string')headers.set(key,value);else if(Array.isArray(value))headers.set(key,value.join(', '));}
 const request=new Request(url,{method:'POST',headers,body:Buffer.concat(chunks)});
 const response=await handler({request,env});
 const responseHeaders=Object.fromEntries(response.headers.entries());
 outgoing.writeHead(response.status,responseHeaders);outgoing.end(Buffer.from(await response.arrayBuffer()));
}

async function serveStatic(incoming,outgoing,url,distDir){
 if(!['GET','HEAD'].includes(incoming.method)){
  outgoing.writeHead(405,{Allow:'GET, HEAD','Cache-Control':'no-store'});outgoing.end();return;
 }
 let pathname;try{pathname=decodeURIComponent(url.pathname);}catch{outgoing.writeHead(400);outgoing.end();return;}
 const root=resolve(distDir);const relative=pathname==='/'?'index.html':pathname.replace(/^\/+/, '');const file=resolve(root,relative);
 if(file!==root&&!file.startsWith(root+sep)){outgoing.writeHead(403);outgoing.end();return;}
 try{
  const data=await readFile(file);outgoing.writeHead(200,{'Content-Type':mime.get(extname(file))||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});outgoing.end(incoming.method==='HEAD'?undefined:data);
 }catch{outgoing.writeHead(404,{'Cache-Control':'no-store'});outgoing.end('Not found');}
}

export function createDevServer({env={},distDir=resolve('dist')}={}){
 return createServer(async(incoming,outgoing)=>{
  try{
   const url=new URL(incoming.url||'/',`http://${incoming.headers.host||'127.0.0.1'}`);
   const handler=routes.get(url.pathname);
   if(url.pathname.startsWith('/api/')){
    if(!handler){outgoing.writeHead(404,{'Cache-Control':'no-store'});outgoing.end();return;}
    await serveApi(incoming,outgoing,url,env,handler);return;
   }
   await serveStatic(incoming,outgoing,url,distDir);
  }catch(error){
   console.error(`[dev-server] ${error?.name||'Error'}: ${String(error?.message||'request failed').slice(0,180)}`);
   if(!outgoing.headersSent)outgoing.writeHead(500,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});
   outgoing.end('Local development server error');
  }
 });
}

export async function loadDevEnv(file=new URL('../.dev.vars',import.meta.url)){
 let local={};try{local=parseDevVars(await readFile(file,'utf8'));}catch(error){if(error?.code!=='ENOENT')throw error;}
 return {...local,...process.env};
}
