import { createServer } from 'node:http';
import { readFile, mkdir, appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve, sep } from 'node:path';
import { runWorkflow, sample } from './workflow/engine.mjs';

const data = process.env.ENGINEERING_DATA_DIR ? pathToFileURL(resolve(process.env.ENGINEERING_DATA_DIR)+sep) : new URL('./.data/',import.meta.url);
await mkdir(data,{recursive:true});
async function body(request, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw new Error('Input exceeds the allowed size.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
const jsonBody = async request => JSON.parse(await body(request,256_000));
const files = new Map([
  ['/', ['shared/index.html','text/html']],
  ['/style.css',['shared/style.css','text/css']], ['/app.js',['shared/app.js','text/javascript']],
]);
const json = (response, data, status=200) => {
  response.writeHead(status,{'content-type':'application/json; charset=utf-8'});
  response.end(JSON.stringify(data));
};
createServer(async (request,response) => {
  const url = new URL(request.url,'http://localhost');
  try {
    const asset = files.get(url.pathname);
    if (request.method==='GET' && asset) {
      const contents = await readFile(new URL(asset[0],import.meta.url));
      response.writeHead(200,{'content-type':asset[1]});
      return response.end(contents);
    }
    const route = request.method+' '+url.pathname;
    if (route==='GET /api/samples') return json(response,{workflow:sample});
    if (route==='POST /api/workflow') {
      const result = runWorkflow(await jsonBody(request));
      await appendFile(new URL('workflow.jsonl',data),result.events.map(event=>JSON.stringify(event)).join('\n')+'\n');
      return json(response,result);
    }
    return json(response,{error:'Route not found.'},404);
  } catch (error) { return json(response,{error:error.message},400); }
}).listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Local server ready'));
