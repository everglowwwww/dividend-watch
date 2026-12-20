const assert=require('node:assert/strict'),stats=require('../web/stats.js'),model=require('../web/decision.js'),data=require('../data/daily.json');
const snap={series:Object.fromEntries(Object.entries(data).map(([c,values])=>[c,Object.entries(values).sort().filter(([d])=>d<='20261218').map(([d,r])=>[d,...r])])),errors:[],gaps:{},dates:{},checked:'2026-12-20T15:39:49+08:00'};
for(const c of Object.keys(snap.series)){snap.gaps[c]=0;snap.dates[c]=Array(3).fill(snap.series[c].at(-1)[0])}
const now=Date.parse('2026-12-20T16:00:00+08:00');
let cases=0;
for(const c of Object.keys(snap.series))for(const years of [1,3,5,10,0]){
 const view=model.assess(snap,c,false,now,{years}),rows=stats.windowOf(snap.series[c],years);
 assert.deepEqual(view.rows,rows);assert.notEqual(view.type,'hold');
 for(const k of [1,2,3,4,5,8])assert.equal(view.p[k],stats.distribution(rows,k).current);
 assert.equal(view.type,model.choose(view.p,view.r[5],view.r[4])[0]);cases++;
}
const range={years:-1,start:'20190101',end:'20201231'};
for(const c of Object.keys(snap.series)){
 const a=model.assess(snap,c,false,now,range);
 assert(a.historical);assert(a.rows.every(r=>r[0]>=range.start&&r[0]<=range.end));
 const changed=JSON.parse(JSON.stringify(snap));
 changed.series[c]=changed.series[c].map(r=>r[0]>range.end?[r[0],...r.slice(1).map(x=>x*3)]:r);
 assert.deepEqual(model.assess(changed,c,false,now,range).p,a.p);
 const single={years:-1,start:a.r[0],end:a.r[0]};assert.equal(model.assess(snap,c,false,now,single).type,'hold');cases+=3;
}
for(const range of [{years:1},{years:0},{years:-1,start:'20190101',end:'20201231'},{years:10}])assert.deepEqual(stats.parseRange(stats.rangeQuery(range)),{start:'',end:'',...range});
assert.deepEqual(stats.parseRange('range=-1&start=20250101&end=20190101'),{years:10,start:'',end:''});
for(const patch of [{errors:['bond']},{gaps:{H30269:1}},{checked:'2026-12-01T10:00:00+08:00'}])assert.equal(model.assess({...snap,...patch},'H30269',false,now,{years:1}).type,'hold');
console.log('Range calculations, historical cutoff, sample and data-quality checks passed',cases);
