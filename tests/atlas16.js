import * as T from 'three'
import {probeBank} from '../src/irradiance.js'
import {stormWindow} from '../src/casement.js'
import {exhibition} from '../src/artwork14.js'
const renderer=new T.WebGLRenderer(),gl=renderer.getContext()
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.05,50)
camera.position.z=3
renderer.setSize(64,64)
let tiles=0,misses=0
const bank=probeBank(1,(tile,tex,loc)=>{
 renderer.copyTextureToTexture(tile,tex,null,loc)
 tiles++
})
for(let i=0;i<140;i++){
 const data=new Uint8Array(51200).fill(i+1)
 bank.write(i,data)
 if(!i)renderer.initTexture(bank.texture)
}
const fb=gl.createFramebuffer()
gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,renderer.properties.get(bank.texture).__webglTexture,0)
if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('invalid atlas')
const pixels=new Uint8Array(480*3840*4)
gl.readPixels(0,0,480,3840,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
for(let i=0;i<pixels.length;i++)if(pixels[i]!==bank.texture.image.data[i])misses++
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb)
const o={seed:643,width:3,height:3,angle:0,x:0,y:0,z:0},clock={value:0},flash={value:1}
const m=stormWindow(o,1,clock,flash,[]),q=new T.Mesh(new T.PlaneGeometry(3,3),m)
scene.add(q)
let frames=[]
for(let i=0;i<5;i++){
 clock.value=(i+1)*.36
 if(i===3)o.shatter(.5,.5)
 if(i===4)o.shatter(.5,.5,true)
 renderer.render(scene,camera)
 let a=new Uint8Array(64*64*4)
 gl.readPixels(0,0,64,64,gl.RGBA,gl.UNSIGNED_BYTE,a)
 frames.push(a.reduce((acc,v,j)=>acc+v*(j%127),0))
}
window.test={tiles,misses,frames,gl:gl.getError()}
