// Local-only static preview. Keep the data archive and the working tree outside the server.
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const root = path.resolve(__dirname, '../../showcase')
const mime = {html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',webp:'image/webp',jpg:'image/jpeg',vtt:'text/vtt',webm:'video/webm',mp4:'video/mp4'}
const port = Number(process.env.PORT || 8796)
http.createServer((req,res)=>{
  const url=req.url.split('?')[0]
  const key=url==='/'?'index.html':url.slice(1)
  const file=path.join(root,key)
  if (!/^(media\/)?[a-z0-9.-]+$/.test(key) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404).end()
    return
  }
  const size=fs.statSync(file).size
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
  const start=range?Number(range[1]):0
  const end=range?.[2]?Math.min(Number(range[2]),size-1):size-1
  if(start>end) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
  res.setHeader('Content-Type',mime[key.split('.').pop()] || 'application/octet-stream')
  res.setHeader('Accept-Ranges','bytes')
  res.setHeader('Content-Length',end-start+1)
  if(range) res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
  res.writeHead(range?206:200)
  if(req.method==='HEAD') res.end()
  else fs.createReadStream(file,{start,end}).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
