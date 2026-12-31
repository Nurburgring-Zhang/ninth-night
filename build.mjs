import {notes19} from './report19.mjs'
import {page,planPack} from './packing.mjs'
import {build} from 'esbuild'
import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
const data=(f,t)=>'data:image/'+t+';base64,'+fs.readFileSync('assets/'+f).toString('base64')
// Supply the carver with frame ratios while the browser decodes the art.
function aspect(path){
 const j=fs.readFileSync('assets/'+path)
 for(let n=2;n+10<j.length;){
  if(j[n++]!==255)break
  while(j[n]===255)n++
  let marker=j[n++]
  if(marker===0xda||marker===0xd9)break
  if([0xc0,0xc1,0xc2,0xc3,0xc9,0xca].includes(marker))return j.readUInt16BE(n+5)/j.readUInt16BE(n+3)
  const len=j.readUInt16BE(n);if(len<2)break;n+=len
 }
 return 0
}
const images=[...JSON.parse(read('assets/art.json')),...JSON.parse(read('assets/galleryR11.json'))].map(i=>({...i,ratio:aspect(i.objectID+'.jpg'),data:data(i.objectID+'.jpg','jpeg')}))
const test=process.argv.includes('--test')
const shared={bundle:true,write:false,format:'iife',target:'es2020',minify:true,legalComments:'inline'}
const worker=(await build({...shared,entryPoints:['src/carver.js']})).outputFiles[0].text
const r=await build({...shared,entryPoints:['src/game.js'],define:{__TEST__:String(test)}})
const [start,end]=notes19(read('src/index.html').replace('</head>',()=> '<!--\n'+read('docs/THREE-LICENSE.txt')+'\n'+read('docs/MESHOPT-LICENSE.md')+'\n--></head>').replace('HERO_SRC',data('fortress.png','png')).replace('/*STYLE*/',()=>read('src/style.css')+read('src/mobile.css')+read('src/gallery.css')+read('src/photo.css'))).split('<script>/*PROGRAM*/')
const dest=test?'play-test.html':(process.env.OUT||'NinthNight-R19.html'),fd=fs.openSync(dest,'w')
function write(s){fs.writeFileSync(fd,s)}
// The source archive contains only code, manifests and tests. Heavy
// assets are reconstituted from the exact runtime byte streams.
const archive='source19.zip'
if(fs.existsSync(archive)&&!test){
 const src=fs.readFileSync(archive).toString('base64')
 write(start.replace('</head>',()=>'<script type="application/zip" id="nn-project">'+src+'</script></head>'))
}else write(start)
const loose=process.argv.includes('--loose')&&test,urls={}
const entries=planPack()
if(loose){
 for(const {id,key,path} of entries)(urls[id]??={})[key]='./'+path
 write('<script>const SURFACES='+JSON.stringify(urls)+';')
}else{
 const index=entries.map(({id,key,size,chunks})=>[id,key,size,chunks])
 write('<script>const SURFACES={};const nnRead=('+read('src/pack.js')+')('+JSON.stringify(index)+');')
}
write('const CARVER='+JSON.stringify(worker).replaceAll('</script','<\\/script')+';const PAINTINGS='+JSON.stringify(images.map(({data,...entry})=>entry)).replaceAll('<','\\u003c')+';\n')
// Keep binary source text out of the module parser. Every image remains
// independently verifiable without evaluating any of the game's code.
write('function nnArt(i){const s=document.currentScript,x=s.previousElementSibling;PAINTINGS[i].data=x.textContent.slice(1,-1);x.remove();s.remove()}</script>\n')
for(const [i,a] of images.entries())write('<script type="application/x-nn-jpeg">"'+a.data+'"</script><script>nnArt('+i+')</script>\n')
// Keep the suites outside executable JS and material streams. A level
// only decodes the soundtrack for the floor currently being played.
for(let i=1;i<=10;i++){
 const file='music/suite'+String(i).padStart(2,'0')+'.mp3'
 write('<script type="audio/mpeg" id="nn-suite-'+i+'">'+fs.readFileSync(file).toString('base64')+'</script>\n')
}
write('<script>')
write(r.outputFiles[0].text.replaceAll('</script','<\\/script'))
write('</script>\n')
if(!loose)for(const {id,key,path,chunks} of entries){
 const data=fs.readFileSync(path)
 for(let n=0;n<chunks;n++){
  write('<script type="application/octet-stream" data-set="'+id+'" data-channel="'+key+'" data-n="'+n+'">')
  write(data.subarray(n*page,(n+1)*page).toString('base64'))
  write('</script><script>nnRead()</script>\n')
 }
}
write(end.replace('</script>',''))
fs.closeSync(fd)
console.log('Built',dest,fs.statSync(dest).size)
