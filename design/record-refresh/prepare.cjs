// Generate caption artwork from editable VTT with the same font stack as the original.
process.chdir(__dirname)
const {chromium}=require('playwright-core'),fs=require('fs'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{const b=await chromium.launch({channel:'chrome'});try{
fs.mkdirSync('build',{recursive:true})
const p=await b.newPage({viewport:{width:1600,height:100}})
await p.goto(pathToFileURL(path.resolve('phone.html')).href)
const lines=fs.readFileSync('captions.zh.vtt','utf8').trim().split(/\n\n/).slice(1)
for(let i=-1;i<lines.length;i++){
await p.setContent('<link rel="stylesheet" href="../keyframes/layout.css"><link rel="stylesheet" href="show.css"><div class="subtitle"></div>')
await p.locator('.subtitle').evaluate((el,t)=>el.textContent=t,i<0?'':lines[i].split('\n').slice(1).join('\n'))
await p.evaluate(()=>document.fonts.ready)
await p.screenshot({path:'build/cap'+i+'.png'})
}
}finally{await b.close()}})()
