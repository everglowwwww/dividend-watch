<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>红利指数观察 · Dividend Watch</title>
<style>
*{box-sizing:border-box}body{background:#101011;color:#f4f4f4;max-width:min(1280px,94vw,max(860px,calc(160vh - 365px)));margin:auto;font:15px/1.45 -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}header,nav,h1,.row,.links,#dots,footer{display:flex;align-items:center}header,.row,footer{justify-content:space-between}header{height:79px}h1{font-size:21px;letter-spacing:-.6px;gap:9px;white-space:nowrap}h1 svg{width:30px}h1 small{font-weight:500;font-size:16px;letter-spacing:-.5px;color:#999}button,a{background:none;cursor:pointer;color:inherit;text-decoration:none;border:0;font:inherit;padding:0}a:hover,button:hover{color:#ff933e}nav{gap:26px;color:#a8a8af}nav button{padding:9px 0;border-bottom:2px solid transparent}nav [aria-current=true]{color:#fff;border-color:#ff8625}header a{color:#ff9742;font-size:14px}
#stage{position:relative;overflow:hidden;aspect-ratio:1.6;background:#080809;border-radius:13px;box-shadow:0 0 0 1px #ffffff14}
video,#stage img{display:block;width:100%;height:100%;object-fit:contain}
#stage img{touch-action:pan-y}#stage.portrait{background:#090909}
.row{margin:22px auto 15px;gap:16px}h2{font-size:21px;margin:0;font-weight:550;letter-spacing:-.6px}
#desc{font-size:14px;color:#a6a6af;margin:5px auto 0}#time{color:#ff9440;font:14px Menlo,monospace;margin-right:13px;white-space:nowrap}
.links{gap:8px;flex-shrink:0}.links>*{background:#252527;border-radius:9px;padding:10px 14px;font-size:14px}.links [aria-pressed=true]{color:#ffa057;background:#372515}
#dots{display:grid;grid-template-columns:repeat(6,1fr);gap:13px}#dots:empty{display:none}#dots button{opacity:.6;aspect-ratio:1.6;border-radius:6px;background-color:#080808;overflow:hidden}#dots img{width:100%;height:100%;object-fit:contain;display:block}#dots button[aria-current=true]{opacity:1;outline:2px solid #ff8427;outline-offset:2px}
footer{border-top:1px solid #ffffff16;color:#95959b;font-size:13px;gap:14px;margin:22px 0;padding:17px 0}footer a{white-space:nowrap}
@media(max-width:820px){header{height:auto;flex-wrap:wrap;margin:5px 0 12px}nav{order:3;justify-content:space-between;width:100%;gap:3px}h1{font-size:18px}h1 small{font-size:14px}header a{font-size:13px}.row{align-items:flex-start;flex-direction:column;margin:16px auto;gap:12px}h2{font-size:18px}#desc{font-size:13px}#time{font-size:12px}#dots{grid-template-columns:repeat(3,1fr);gap:8px}.links>*{padding:10px 14px}#stage{border-radius:8px}#stage.portrait{aspect-ratio:.76;max-height:66vh;margin:auto}footer{align-items:flex-start;flex-direction:column;gap:8px}}
#subtitle{font-size:clamp(15px,1.6vw,22px);font-weight:500;line-height:1.45;text-align:center;margin-top:12px;min-height:1.45em;color:#fff1dd;text-wrap:balance}#subtitle:empty::before{content:"　"}@media(max-width:700px){#subtitle{min-height:3em}}
</style>
<header><h1>__LOGO__红利指数观察 <small>Dividend Watch</small></h1><nav aria-label="展示内容"><button data-id="film">宣传片</button><button data-id="gallery">作品图集</button><button data-id="demo">操作实录</button><button data-id="screens">界面截图</button></nav><a href="https://rapid-kernel-5n7v.here.now/" target="_blank" rel="noopener">打开产品 ↗</a></header>
<section id="stage"></section><div id="subtitle" hidden></div>
<div class="row"><div aria-live="polite"><h2><span id="time"></span><span id="title"></span></h2><p id="desc"></p></div><div class="links"></div></div>
<div id="dots"></div>
<footer><span>2026.12.18　·　历史数据演示，仅供理解估值规则。</span><a href="01-作品图集/图集总览.jpg" target="_blank">六张总览 ↗</a></footer>
<script>
const $=id=>document.getElementById(id),stage=$('stage'),dots=$('dots'),links=document.querySelector('.links')
const art=__ART__,screens=__SCREENS__,caption=__CAPTIONS__
const note=["一张看板，跟踪中证红利和红利低波。", "选中红利低波。看板会给出当日的估值参考，并说明影响判断的主要因素。", "这一天，股息率处在合理区间，两项利差却都显示低估。点开各项指标，就能分别核对。", "点开股息率，沿着曲线回看过去的变化。图中的虚线标出了这段时间的中位数。", "同一天的股息率，在近一年里对应低估，放到近十年里则属于合理。换个区间，参照也会变。", "云端每天核对数据，等同一交易日的数据齐全后再归档。点开看板右上角的时钟，可以查看更新记录。"]
let tab='',idx=0,press,vid
function button(name,fn,container=links){const b=document.createElement('button');b.textContent=name;b.onclick=fn;container.append(b);return b}
function anchor(txt,url){const a=document.createElement('a');a.textContent=txt;a.href=url;a.target='_blank';a.rel='noopener';links.append(a)}
function step(d){if(['gallery','screens'].includes(tab))render(tab,(idx+d+6)%6)}
function render(which,i=0){
 if(vid)vid.pause()
 tab=which;idx=i;vid=null
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-current',String(b.dataset.id===tab))
 stage.replaceChildren();links.replaceChildren();dots.replaceChildren();stage.className=''
 const still=tab==='screens',demo=tab==='demo'
 $('subtitle').hidden=true;$('subtitle').textContent='';document.onfullscreenchange=null
 if(still||tab==='gallery'){
 const arr=still?screens:art
 const [file,title]=arr[i]
 const im=document.createElement('img');im.src=file;im.alt=title;im.draggable=false;stage.append(im)
 if(still&&i===5)stage.className='portrait'
 $('time').textContent='0'+(i+1)+' / 06';$('title').textContent=title;$('desc').textContent=still?(i===5?'Chrome 模拟手机视口 · 390 × 844，2 倍像素密度。':'Chrome 桌面浏览器 · 1440 × 900，线上网页截图。'):note[i]
 button('上一张',()=>step(-1));button('下一张',()=>step(1));anchor('原图 ↗',still?file:file.replace('WebP/','PNG/').replace('.webp','.png'))
 arr.forEach(([src,label],j)=>{const b=button('',()=>render(tab,j),dots);b.setAttribute('aria-current',String(j===i));const x=document.createElement('img');x.src=src;x.alt=label;b.append(x)})
 }else{
 const f=demo?'03-操作实录/操作实录-46秒.mp4':'02-宣传片/红利观察-20秒-网页.mp4'
 vid=document.createElement('video');vid.controls=true;vid.playsInline=true;vid.preload='metadata';vid.poster=demo?'03-操作实录/实录封面.jpg':'02-宣传片/宣传片封面.jpg';vid.src=f;stage.append(vid)
 $('title').textContent=demo?'红利指数观察 · 操作实录':'看懂红利估值，再决定。'
 $('time').textContent=demo?'00:46':'00:20'
 $('desc').textContent=demo?'线上网页分段录制 · 桌面与模拟手机视口 · 无声，含可开关中文字幕。':'原创配乐与拟音 · 立体声。点击播放，看看股息率如何变成一条有依据的判断。'
 if(demo){
 const current=vid,tr=vid.addTextTrack('captions','简体中文','zh-CN')
 for(const row of caption)tr.addCue(new VTTCue(...row))
 let enabled=true
 const cc=button('中文字幕',()=>{enabled=!enabled;setMode()})
 function visible(){return !!(document.fullscreenElement||current.webkitDisplayingFullscreen)}
 function update(){
  if(current!==vid)return
  $('subtitle').hidden=!enabled||tr.mode!=='hidden'
  $('subtitle').textContent=tr.activeCues?.[0]?.text||''
  cc.setAttribute('aria-pressed',String(enabled))
 }
 function setMode(){tr.mode=enabled?(visible()?'showing':'hidden'):'disabled';update()}
 document.onfullscreenchange=setMode
 current.addEventListener('webkitbeginfullscreen',()=>{if(enabled)tr.mode='showing';update()})
 current.addEventListener('webkitendfullscreen',setMode)
 current.textTracks.addEventListener('change',()=>{enabled=tr.mode!=='disabled';update()})
 tr.oncuechange=update;setMode()
 anchor('带字幕版 ↗','03-操作实录/操作实录-46秒-内嵌字幕.mp4')
 }else{
 const loop=button('循环',()=>{vid.loop=!vid.loop;loop.setAttribute('aria-pressed',String(vid.loop))});loop.setAttribute('aria-pressed','false')
 anchor('打开影片 ↗',f)
 }
 }
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{history.replaceState(null,'','#'+b.dataset.id);render(b.dataset.id)}
stage.addEventListener('touchstart',e=>{press=e.touches[0].clientX},{passive:true})
stage.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-press;if(Math.abs(dx)>50)step(dx<0?1:-1)},{passive:true})
document.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)})
document.addEventListener('visibilitychange',()=>{if(document.hidden)vid?.pause()})
const key=location.hash.substring(1);render(['gallery','screens','demo'].includes(key)?key:'film')
</script></html>
