const assert=require('node:assert/strict');
const stats=require('../web/stats.js');
const fs=require('node:fs');
const archive=JSON.parse(fs.readFileSync('data/daily.json','utf8'));
let checks=0;
function verify(rows,k){
 const d=stats.distribution(rows,k),bins=stats.bands(rows,k);
 const values=[...new Set(rows.map(r=>r[k]))].sort((a,b)=>a-b);
 const probes=[...values,values[0]-1,values.at(-1)+1];
 for(let i=1;i<values.length;i++)probes.push((values[i]+values[i-1])/2);
 for(const s of bins){
  if(s.min!==null)probes.push(s.min-1e-7,s.min,s.min+1e-7);
  if(s.max!==null)probes.push(s.max-1e-7,s.max,s.max+1e-7);
 }
 for(const v of probes){
  const found=bins.filter(s=>(s.min===null||v>=s.min)&&(s.max===null||v<s.max));
  assert.equal(found.length,1);
  assert.equal(found[0].level,stats.level(d.rank(v)),`metric ${k}, value ${v}`);
  checks++;
 }
}
for(const [code,values]of Object.entries(archive)){
 const rows=stats.windowOf(Object.entries(values).sort().map(([d,r])=>[d,...r]),10);
 for(const k of [2,3,4,5])verify(rows,k);
 for(const k of [2,3,4,5]){
  const entry=stats.lowEntry(rows,k,rows.at(-1)[k]);
  assert.equal(entry.active,stats.level(stats.distribution(rows,k).current)<2);
  for(const delta of [-0.00001,0,0.00001]){
   const value=entry.threshold+delta;
   const result=stats.lowEntry(rows,k,value);
   assert.equal(result.active,stats.distribution(rows,k).rank(value)<30);
   assert.equal(result.active,k===2?value<entry.threshold:value>=entry.threshold);
  }
 }
 console.log(code,rows.length,[2,3,4,5].map(k=>({metric:k,bands:stats.bands(rows,k)})));
}
for(const k of [2,3,4,5]){
 verify(Array.from({length:100},(_,i)=>Array(9).fill(i+1)),k);
 verify(Array.from({length:500},(_,i)=>Array(9).fill(Math.floor(i/100))),k);
 verify(Array.from({length:50},()=>Array(9).fill(5)),k);
}
console.log('Exact interval and tie checks passed',checks);
