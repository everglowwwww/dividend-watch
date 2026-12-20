const {chromium}=require('playwright-core'),fs=require('fs'),d=require('../keyframes/sample.json')
const font='Helvetica Neue'
const glyphs=[
  ['label','红利低波 · 股息率',46,500,1],['yield5','5.02',324,500,-15.6],['pc','%',175,400,-9,'#ff812c'],['question','算便宜吗？',102,600,-4],
  ['ft','红利低波   H30269     │     历史数据演示   2026.12.18',26,400,1,'#bababe'],
  ['f2','手机视口模拟',25,400,1,'#bababe'],
  ['yieldlabel','股息率',42,500,1],['bondlabel','十年期国债收益率',42,500,1],['diff','股息率差',42,500,1,'#ff933d'],
  ['minus','−',114,300,0,'#99999c'],['equal','=',114,300,0,'#99999c'],
  ['bond','1.5054%',132,500,-6],['spread','3.51',216,500,-11],['unit','个百分点',47,500,-1],
  ['math','股息率 5.02%   −   十年期国债 1.5054%',34,400,0,'#cdcdd1'],
  ['high','股息率比国债收益率高',59,600,-2],['position','近十年估值分位',35,500,0,'#c3c3c7'],['ratio','14.29%',53,500,-1.5],['low','低估',37,500,0,'#50dfae'],
  ['mark','3.51',55,500,-1.5,'#ffa053'],['legend','近十年股息率差分布  ·  2,429 个交易日',25,400,0,'#ceced0'],['band','低估区间 ≥ 3.1311 个百分点',25,400,0,'#d7d7d9'],
  ['s1','看懂红利估值，',111,600,-5],['s2','再决定',111,600,-5],['dot','。',111,600,-5,'#ff812c'],
  ['why1','股息率 5.02% 仍在合理区间。',40,400,0,'#dedee1'],['why2','国债利率偏低，拉大了股息率差。',40,400,0,'#c6c6ca'],['why3','若利率回升，这一优势可能减弱。',40,400,0,'#c6c6ca'],
  ['small1','1.5054%',36,500,0,'#dddde0'],['small2','5.02%',36,500,0,'#ff964b'],
  ...Array.from({length:9},(_,i)=>['tick'+i,''+(i-2),25,400,0,'#a8a8ad','Menlo'])
]
;(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage({viewport:{width:2048,height:2048},deviceScaleFactor:2})
const logo='data:image/svg+xml;base64,'+fs.readFileSync('../../web/mark.svg').toString('base64')
await page.setContent('<style>*{margin:0;box-sizing:border-box}body{color:#f8f7f4;font-family:"Helvetica Neue","PingFang SC";-webkit-font-smoothing:antialiased}div{position:absolute;line-height:1.12;white-space:pre;display:flex;align-items:center;gap:15px;padding:4px}</style>')
let data=await page.evaluate(async({glyphs,logo})=>{
 const result={};let x=0,y=0,h=0
 const item=(key,v)=>{
   const a=document.createElement('div');a.innerHTML=v;document.body.append(a);return a
 }
 const place=(k,a)=>{
   const w=Math.ceil(a.getBoundingClientRect().width),t=Math.ceil(a.getBoundingClientRect().height)
   if(x+w>2048){y+=h+6;x=0;h=0}
   a.style.left=x+'px';a.style.top=y+'px';result[k]=[x,y,w,t];x+=w+6;h=Math.max(h,t);if(y+t>2048)throw Error('atlas overflow')
 }
 const brand=item('brand','<img width=54 height=54 src="'+logo+'">红利观察<span style="font-size:37px;font-weight:500">Dividend Watch</span>')
 brand.style.cssText='font-size:43px;letter-spacing:-1.6px;font-weight:600';place('brand',brand)
 place('cursor',item('cursor','<svg width="60" height="70" viewBox="0 0 60 70" style="filter:drop-shadow(0px 2px 2px black)"><path d="M9 8L13 52L24 42L34 61L44 56L34 37L49 36Z" fill="#f6f5f2" stroke="#101010" stroke-width="3" stroke-linejoin="round"/></svg>'))
 for(const [k,text,size,weight,tracking,color,face] of glyphs){
 const a=item(k,text);Object.assign(a.style,{fontSize:size+'px',fontWeight:weight,letterSpacing:tracking+'px',color:color||'#f8f7f4'});if(face)a.style.fontFamily=face;place(k,a)
 }
 await document.fonts.ready;return result
},{glyphs,logo})
console.log(data)
await page.screenshot({path:'build/type.png',omitBackground:true})
fs.writeFileSync('build/maps.h',Object.entries(data).map(([k,v])=>'constant float4 g_'+k+'=float4('+v+');').join('\n')+'\nconstant float4 ticks[]={'+Array.from({length:9},(_,i)=>'float4('+data['tick'+i]+')').join(',')+'};\nconstant float heights[]={'+d.counts.map(n=>(n/Math.max(...d.counts)).toFixed(6)).join(',')+'};\n')
}finally{await browser.close()}
})()
