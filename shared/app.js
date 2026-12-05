const main = document.querySelector('main');
const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const money = value => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value);
const hero = (name,title,description) => `<section class="hero"><div class="kicker">${name}</div><h1>${title}</h1><p>${description}</p></section>`;
const panel = (title,content) => `<section class="panel"><h2>${title}</h2>${content}</section>`;
const status = '<p id="status" class="status" role="status"></p>';
const stats = pairs => '<div class="stats">'+pairs.map(([name,value])=>`<div class="stat"><small>${name}</small><strong>${value}</strong></div>`).join('')+'</div>';
const table = (headers,rows) => `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const cells = values => values.map(v=>`<td>${v}</td>`).join('');
async function api(path, input) {
  const result = await fetch(path,input===undefined?{}:{ method:'POST', body:input instanceof Blob?input:JSON.stringify(input), headers:{'Content-Type':input instanceof Blob?'application/octet-stream':'application/json'} });
  const data = await result.json();
  if (!result.ok) throw new Error(data.error);
  return data;
}
async function action(button, message, fn) {
  button.disabled=true;
  $('status').classList.remove('error');
  $('status').textContent=message;
  try { $('status').textContent=await fn(); }
  catch(error) { $('status').textContent=error.message; $('status').classList.add('error'); }
  finally { button.disabled=false; }
}
function download(name,data,type) {
  const url=URL.createObjectURL(new Blob([data],{type}));
  const link=document.createElement('a'); link.href=url; link.download=name; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function workflowPage() {
  main.innerHTML=hero('Engineering automation','Engineering workflow orchestration','Evaluate simulation alternatives, validate design limits and prepare a traceable quotation.')+
    '<div class="grid">'+panel('Simulation input',`<p class="sub">Edit the design limits and baseline simulation outputs. Rates and surrogate assumptions are documented in the project.</p>
    <label class="control">Simulation payload (JSON)<textarea class="json" id="payload" spellcheck="false"></textarea></label>
    <div class="row"><button id="run" class="primary">Run design workflow</button><button id="sample" class="secondary">Load sample</button></div>${status}`)+
    panel('Quotation & decision trail','<div id="result"><p class="sub">Run the workflow to compare designs and inspect agent decisions.</p></div>')+'</div>';
  const sample=(await api('/api/samples')).workflow;
  $('sample').onclick=()=>{$('payload').value=JSON.stringify(sample,null,2);};
  $('sample').click();
  $('run').onclick=()=>action($('run'),'Evaluating design alternatives…',async()=>{
    const result=await api('/api/workflow',JSON.parse($('payload').value));
    const {ranked,evaluations,events}=result;
    const best=ranked[0];
    $('result').innerHTML=stats([['Best quote',best?money(best.cost):'—'],['Feasible',ranked.length+' / '+evaluations.length],['Audit events',events.length]])+
      (best?`<h3>${escape(best.name)} · ${best.thickness}× thickness</h3>`:'<h3>No feasible quote</h3>')+
      table(['Candidate','Scale','Stress','Deflection','Quote','Validation'],[...ranked,...evaluations.filter(row=>row.failures.length)].map((row,i)=>`<tr class="${best&&i===0?'chosen':''}">${cells([escape(row.name),row.thickness+'×',row.stress+' MPa',row.deflection+' mm',money(row.cost),row.failures.join(', ')||'Passed'])}</tr>`))+
      '<details><summary>View audit trail</summary><pre id="log"></pre></details><div class="row"><button id="export" class="secondary">Download audit JSONL</button></div>';
    $('log').textContent=events.map(e=>`#${e.sequence} ${e.agent} · ${e.action} · ${JSON.stringify(e.details)}`).join('\n');
    $('export').onclick=()=>download('workflow-'+result.runId+'.jsonl',events.map(e=>JSON.stringify(e)).join('\n')+'\n','application/x-ndjson');
    return 'Run '+result.runId;
  });
}
await workflowPage();
