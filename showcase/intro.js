'use strict'
const $ = s => document.querySelector(s)
const all = s => Array.from(document.querySelectorAll(s))
const pressed = (button, active) => button.setAttribute('aria-pressed', active)
const menu = $('#menu')
function showMenu(open) {
  menu.setAttribute('aria-expanded', open)
  menu.setAttribute('aria-label', open ? '收起导航' : '展开导航')
  $('#nav').classList.toggle('open', open)
}
menu.onclick = () => {
  const opening = !$('#nav').classList.contains('open')
  showMenu(opening)
  if (opening) $('#nav a').focus({preventScroll:true})
}
document.addEventListener('focusin', e => {
  if (!menu.contains(e.target) && !$('#nav').contains(e.target)) showMenu(false)
})
document.addEventListener('click', e => { if (!menu.contains(e.target)) showMenu(false) })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
    showMenu(false)
    menu.focus()
  }
})
matchMedia('(max-width:780px)').onchange = () => showMenu(false)
const links = all('nav a')
function currentSection() {
  const cut = Math.min(innerHeight * .42, 360)
  const current = links.find(a => {
    const rect = $(a.hash).getBoundingClientRect()
    return rect.top <= cut && rect.bottom > cut
  })
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
addEventListener('scroll', currentSection, { passive:true })
addEventListener('resize', currentSection)
currentSection()

// Draw both scales as vectors so the graduations stay crisp on small screens.
function scale(target, count, draw) {
  for (let i=0; i<count; i++) {
    const line = document.createElementNS('http://www.w3.org/2000/svg','line')
    for (const [k,v] of Object.entries(draw(i))) line.setAttribute(k,v)
    $(target).append(line)
  }
}
scale('#etch',240,i=>({x1:500,x2:500,y1:54,y2:i%10===0?84:i%5===0?73:64,transform:'rotate('+i*1.5+' 500 500)','stroke-width':i%10===0?2:1}))
// The SVG viewBox runs from -250 to 250. Its dial center is (0,0).
// Use the same SVG rotation for ticks and pointer, including during transitions.
const rotation = p => 'rotate('+(p-50)*2.44+' 0 0)'
scale('#ticks',101,i=>({y1:-221,y2:i%10===0?-195:i%5===0?-202:-210,transform:rotation(i),'stroke-width':i%5===0?3:1.7,class:i%10===0?'major':''}))
const reduce = matchMedia('(prefers-reduced-motion:reduce)')
let still = reduce.matches
const needle = $('#needle'), ticks = all('#ticks line')
let shownRank, targetRank, frameId
function drawPointer(p) {
  needle.setAttribute('transform', rotation(p))
  if (Math.floor(p)!==Math.floor(shownRank))
    ticks.forEach((tick,i)=>tick.classList.toggle('warm', i<=p))
  shownRank = p
}
function movePointer(rank) {
  cancelAnimationFrame(frameId)
  targetRank = rank
  if (still || shownRank===undefined || shownRank===rank) return drawPointer(rank)
  const from = shownRank, start = performance.now()
  function advance(now) {
    const t = Math.max(0,(now-start)/420)
    if (t>=1) return drawPointer(rank)
    drawPointer(rank+(from-rank)*(1-t)**3)
    frameId = requestAnimationFrame(advance)
  }
  frameId = requestAnimationFrame(advance)
}
const selection = {code:'H30269', years:'10', metric:'dy'}
function readGauge() {
  const {code,years,metric} = selection
  const sample = examples[code], period = sample.windows[years]
  const {rank, grade, threshold} = period[metric]
  const spread = metric === 'gap'
  const unit = spread ? ' 个百分点' : '%'
  const format = v => v.toFixed(spread ? 4 : 2) + unit
  $('#yield-title').hidden = $('#yield-copy').hidden = spread
  $('#gap-title').hidden = $('#gap-copy').hidden = !spread
  $('#delta').textContent = sample.gap.toFixed(4)
  $('#window').textContent = '近 '+years+' 年估值分位'
  $('#rank').textContent = rank.toFixed(2)
  $('#grade').textContent = grade
  $('#grade').style.color = grade.includes('低估')?'#7cd8b0':grade.includes('高估')?'#ff9a70':''
  movePointer(rank)
  $('#metric-desc').textContent = sample.name+' · '+(spread?'股息率差 ':'股息率 2  ')+format(sample[metric])
  $('#explanation').textContent = period.n.toLocaleString('zh-CN')+' 个交易日 · 低估门槛 '+format(threshold)
  $('#formula').textContent = spread ? '利差越大，估值分位越低。低于 30% 为低估。' : '按指数权重计算。分位越低，股息率相对越高。'
}
all('.choice').forEach(group => {
  group.querySelectorAll('button').forEach(button => button.onclick = () => {
    selection[group.dataset.field] = button.dataset.value
    for (const b of group.querySelectorAll('button')) pressed(b,b===button)
    readGauge()
  })
})
readGauge()

const steps = all('.steps button'), dialog = $('#lightbox')
let pos = 0, cycling = true, timer, tourVisible = false, manualCycle = false, progress
function schedule() {
  clearTimeout(timer)
  if (progress) progress.cancel()
  const enabled = cycling && (!still || manualCycle)
  $('#gallery-auto').textContent = enabled ? '暂停轮播' : '播放轮播'
  const running = enabled && tourVisible && !document.hidden && !dialog.open
  $('#gallery-state').textContent = !enabled
    ? (still && !manualCycle ? '动效已暂停，点播放轮播开始' : '已暂停，可手动切换')
    : running ? '每 4.5 秒自动切换' : dialog.open ? '查看大图中，关闭后继续轮播' : '进入图集后自动轮播'
  if (running) {
    progress = $('.gallery-progress i').animate(
      [{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
      {duration:4500,easing:'linear',fill:'forwards'})
    timer = setTimeout(()=>slide(pos+1,false),4500)
  }
}
function slide(index, manual=true) {
  pos=(index+steps.length)%steps.length
  steps.forEach((b,i)=>pressed(b,i===pos))
  for (const img of [$('#frame'),$('#large')]) {
    if (img.id==='large' && !dialog.open) continue
    img.src = 'media/'+(pos+1)+'.webp?v=2'
    img.alt = steps[pos].querySelector('span').textContent
  }
  all('.count').forEach(el=>el.textContent=String(pos+1).padStart(2,'0')+' / 06')
  schedule()
}
steps.forEach((b,i)=>{
  const title=b.childNodes[1].textContent
  b.querySelector('span').dataset.title=title
  b.setAttribute('aria-label',(i+1)+' '+title)
  b.onclick=()=>slide(i)
})
all('.previous').forEach(b=>b.onclick=()=>slide(pos-1))
all('.next').forEach(b=>b.onclick=()=>slide(pos+1))
$('#gallery-auto').onclick=()=>{
  cycling=!(cycling && (!still || manualCycle))
  manualCycle=cycling && still
  schedule()
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{ if(e.target===dialog) dialog.close() }
$('.picture').onclick=()=>{dialog.showModal();slide(pos);pauseVideo()}
dialog.onclose=()=>{schedule();syncVideo()}
document.addEventListener('keydown',e=>{
  if (!dialog.open && !$('.gallery').contains(document.activeElement)) return
  if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowRight','ArrowLeft'].includes(e.key)) return
  e.preventDefault()
  slide(pos+(e.key==='ArrowRight'?1:-1))
  if (!dialog.open && $('.steps').contains(document.activeElement)) steps[pos].focus({preventScroll:true})
})
for (const image of [$('.picture'),$('#large')]) {
  let origin
  image.addEventListener('touchstart',e=>{ origin=e.touches.length===1?e.touches[0]:null },{passive:true})
  image.addEventListener('touchend',e=>{
    const end=e.changedTouches[0]
    if(!origin || !end) return
    const dx=end.clientX-origin.clientX
    if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(end.clientY-origin.clientY)*1.3) {
      if(e.cancelable) e.preventDefault()
      slide(pos-Math.sign(dx))
    }
  })
}
new IntersectionObserver(([entry])=>{
  tourVisible=entry.intersectionRatio>=.45
  schedule()
},{threshold:[0,.45]}).observe($('.picture'))

const sound=$('#sound'), cc=$('#cc'), line=$('#line')
let movie=$('#movie'), movieVisible=false, selected='film', track=null, userPaused=false, autoPaused=false
function updateCue() {
  const enabled = track && cc.getAttribute('aria-pressed')==='true'
  const full = document.fullscreenElement===movie || movie.webkitDisplayingFullscreen
  if (track) track.mode = enabled && full ? 'showing' : 'hidden'
  line.hidden = !enabled || full
  line.textContent = enabled ? track.activeCues?.[0]?.text || '' : ''
}
cc.onclick=()=>{pressed(cc,cc.getAttribute('aria-pressed')!=='true');updateCue()}
function pauseVideo() {
  if (!movie.paused) { autoPaused=true; movie.pause() }
}
function playVideo() {
  movie.play().catch(()=>{}) // Browsers can require manual playback via native controls.
}
function syncVideo() {
  if (document.hidden || !movieVisible || dialog.open) pauseVideo()
  else if (!still && !userPaused && movie.muted && movie.paused && !movie.ended) playVideo()
}
const alternate=$('#alternate'), statusBox=$('#media-status')
const webm = !!movie.canPlayType('video/webm; codecs="vp9, opus"')
const primary = webm ? 'film.webm' : 'film.mp4'
let filmSource = primary, triedBackup = false, cancelMonitor = ()=>{}

// A playing audio track or advancing currentTime does not establish that video is visible.
// Check actual frame callbacks and sample a small thumbnail only during active playback.
function monitorFilm(v) {
  let lastFrame=0, callback, timer, darkSamples=0
  const thumb=document.createElement('canvas')
  thumb.width=48
  thumb.height=30
  let ctx=location.protocol==='file:' ? null : thumb.getContext('2d',{willReadFrequently:true})
  function frame() {
    lastFrame=performance.now()
    callback=v.requestVideoFrameCallback(frame)
  }
  function check() {
    if(v!==movie || v.paused || document.hidden || !movieVisible || v.seeking || v.readyState<2) {
      lastFrame=performance.now()
      darkSamples=0
      return
    }
    if(v.requestVideoFrameCallback && performance.now()-lastFrame>2300) return recoverFilm()
    if (!ctx) return
    try {
      ctx.drawImage(v,0,0,48,30)
      const pixels=ctx.getImageData(0,0,48,30).data
      const lit=pixels.some((value,i)=>i%4!==3 && value>45)
      darkSamples=lit ? 0 : darkSamples+1
      if (darkSamples>=3) recoverFilm()
    } catch { ctx=null } // Cross-origin media still gets the frame callback check.
  }
  function stop() {
    clearInterval(timer)
    if(callback!=null) v.cancelVideoFrameCallback(callback)
    callback=null
    darkSamples=0
  }
  v.onplaying=()=>{
    stop()
    lastFrame=performance.now()
    if(v.requestVideoFrameCallback) callback=v.requestVideoFrameCallback(frame)
    timer=setInterval(check,700)
  }
  v.onpause=()=>{stop();handlePause()}
  return ()=>{stop();v.onplaying=null}
}
function handlePause() {
  if(!autoPaused) userPaused=true
  autoPaused=false
}
function bindVideo() {
  const v=movie
  v.onplay=()=>{userPaused=false;autoPaused=false}
  v.onpause=handlePause
  v.onvolumechange=()=>{sound.textContent=v.muted?'开启声音':'静音'}
  v.addEventListener('webkitbeginfullscreen',updateCue)
  v.addEventListener('webkitendfullscreen',updateCue)
  v.loop=!still && selected==='film'
  v.muted=true
  sound.textContent='开启声音'
  alternate.hidden=selected!=='film'||!webm
  statusBox.hidden=true
  statusBox.querySelector('a').href='media/'+selected+'.mp4'+(selected==='film'?'':'?v=2')
  if(selected==='film') cancelMonitor=monitorFilm(v)
  v.onerror=()=>{ if(v===movie) recoverFilm() }
  v.src='media/'+(selected==='film'?filmSource:'walkthrough.mp4?v=2')
  videoObserver.observe(v)
}
const videoObserver=new IntersectionObserver(entries=>{
  const entry=entries.filter(e=>e.target===movie).pop()
  if(!entry) return
  movieVisible=entry.intersectionRatio>=.35
  syncVideo()
},{threshold:[0,.35]})
document.addEventListener('fullscreenchange',updateCue)
function replaceMovie(type) {
  videoObserver.unobserve(movie)
  cancelMonitor()
  cancelMonitor=()=>{}
  movie.onpause=movie.onplay=movie.onvolumechange=movie.onerror=null
  movie.pause()
  if(track) track.oncuechange=null
  selected=type
  const demo=type==='walkthrough'
  const next=movie.cloneNode(false)
  next.removeAttribute('src')
  next.poster='media/'+(demo?'walkthrough.jpg?v=2':'poster.jpg')
  next.setAttribute('aria-label',demo?'红利指数观察操作实录':'红利指数观察宣传片')
  movie.replaceWith(next)
  movie=next
  track=null
  userPaused=autoPaused=false
  if (demo) {
    track=movie.addTextTrack('captions','简体中文','zh-CN')
    track.mode='hidden'
    for (const cue of captions) track.addCue(new VTTCue(...cue))
    track.oncuechange=updateCue
  }
  updateCue()
  sound.hidden=demo
  cc.hidden=!demo
  $('#about').textContent=demo?'真实网页操作 · 含手机视口模拟 · 无声':'历史数据演示 · 含创意动画与模拟机壳'
  all('[data-film]').forEach(b=>pressed(b,b.dataset.film===type))
  bindVideo()
}
function switchSource(manual) {
  const position=movie.currentTime, muted=movie.muted, volume=movie.volume
  const play=manual || (!document.hidden && movieVisible && (!movie.paused || (!still && !userPaused)))
  filmSource=filmSource==='film.webm'?'film.mp4':'film.webm'
  triedBackup=!manual
  replaceMovie('film')
  movie.muted=muted
  movie.volume=volume
  if(position>0) movie.currentTime=position
  if(play) playVideo()
}
function recoverFilm() {
  if(selected==='film' && webm && !triedBackup) return switchSource(false)
  pauseVideo()
  userPaused=true
  statusBox.hidden=false
}
alternate.onclick=()=>switchSource(true)
$('#retry').onclick=()=>{triedBackup=false;replaceMovie(selected);playVideo()}
function selectMovie(type,manual) {
  if(type!==selected) {
    triedBackup=false
    replaceMovie(type)
  }
  if(manual) playVideo()
}
all('[data-film]').forEach(b=>b.onclick=()=>selectMovie(b.dataset.film,true))
$('#watch').onclick=e=>{
  e.preventDefault()
  selectMovie('film',false)
  userPaused=false
  movie.currentTime=0
  movie.muted=true
  if(location.hash!=='#film') history.pushState(null,'','#film')
  $('.player').scrollIntoView({block:'center'})
  movie.focus({preventScroll:true})
  if(still) playVideo()
}
sound.onclick=()=>{movie.muted=!movie.muted; if(!movie.muted) playVideo()}
function setMotion(value) {
  if (still!==value) manualCycle=false
  still=value
  document.documentElement.classList.toggle('still',still)
  const b=$('#motion')
  b.classList.toggle('quiet',still)
  b.title=still?'恢复动效':'暂停动效'
  b.setAttribute('aria-label',b.title)
  movie.loop=!still && selected==='film'
  if(still) { movePointer(targetRank); pauseVideo() }
  else syncVideo()
  schedule()
}
reduce.onchange=e=>setMotion(e.matches)
$('#motion').onclick=()=>setMotion(!still)
document.addEventListener('visibilitychange',()=>{
  document.documentElement.classList.toggle('hidden',document.hidden)
  schedule()
  syncVideo()
})
bindVideo()
setMotion(still)
