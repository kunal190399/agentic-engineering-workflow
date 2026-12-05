import { randomUUID } from 'node:crypto';
export const sample = {
  limits: { stress: 180, deflection: 1.8, budget: 420 },
  alternatives: [
    {name:'A · Ribbed aluminum',stress:142,deflection:1.55,material:182,machineHours:2.4},
    {name:'B · Thin-wall aluminum',stress:194,deflection:2.12,material:125,machineHours:1.6},
    {name:'C · Reinforced steel',stress:103,deflection:.88,material:215,machineHours:4},
    {name:'D · Cast aluminum',stress:168,deflection:1.72,material:154,machineHours:2.2}
  ]
};
export function runWorkflow(input) {
  const runId = randomUUID(), events = [];
  const log = (agent, action, details) => events.push({runId, sequence:events.length+1, at:new Date().toISOString(),agent,action,details});
  const {limits, alternatives} = input;
  if (!limits || !['stress','deflection','budget'].every(k=>Number.isFinite(limits[k]) && limits[k]>0) ||
    !Array.isArray(alternatives) || alternatives.length < 1 || alternatives.length > 100 ||
    !alternatives.every(row=>typeof row?.name==='string' && row.name.trim() && ['stress','deflection','material','machineHours'].every(k=>Number.isFinite(row[k]) && row[k]>=0))) throw new Error('Provide valid limits and 1–100 simulation alternatives.');
  log('Intake','Accepted input',{limits, alternatives: alternatives.length});
  const evaluations = alternatives.flatMap(row => [.9,1,1.1].map(thickness => {
    const stress = +(row.stress/thickness**2).toFixed(2), deflection = +(row.deflection/thickness**3).toFixed(3);
    const cost = +(row.material*thickness + row.machineHours*58 + 24).toFixed(2);
    const failures = [['Stress',stress,limits.stress],['Deflection',deflection,limits.deflection],['Budget',cost,limits.budget]]
      .filter(([,actual,limit])=>actual>limit).map(([name])=>name);
    const result = {name:row.name,thickness,stress,deflection,cost,failures};
    log('Simulation','Evaluated thickness surrogate',{name:row.name,thickness,stress,deflection});
    log('Validation', failures.length?'Rejected candidate':'Accepted candidate',result);
    return result;
  }));
  const ranked = evaluations.filter(item=>!item.failures.length).sort((a,b)=>a.cost-b.cost || a.deflection-b.deflection);
  log('Quotation',ranked.length?'Selected lowest-cost feasible candidate':'No feasible quote',{selected:ranked[0]??null, feasible:ranked.length});
  return {runId, ranked, evaluations, events};
}
