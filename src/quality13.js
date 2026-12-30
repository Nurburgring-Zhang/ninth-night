// A profile controls material sampling and lighting. Output size is independent.
export const presets=[
 {label:'低档',scale:.65,shadow:768,budget:.5,texture:768,trace:800},
 {label:'中档',scale:1,shadow:1280,budget:.8,texture:1536,trace:1440},
 {label:'最高',scale:2,shadow:2048,budget:1,texture:Infinity,trace:2560}
]
export function profile(s){return presets[s.tier]??presets[2]}
export function dimensions(w,h,res,limit=8192){
 w=Math.max(1,w);h=Math.max(1,h)
 const portrait=w<h
 const a=portrait?4320:7680,b=portrait?7680:4320
 const ratio=Math.min(res===8?Infinity:res,Math.min(a,limit)/w,Math.min(b,limit)/h)
 return [Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio))]
}
export function limitFor(gl){
 const wh=gl.getParameter(gl.MAX_VIEWPORT_DIMS)
 return Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)||4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)||4096,wh?.[0]||4096,wh?.[1]||4096)
}
export function stillSize(w,h,mode){
 if(mode===8)return w>=h?[7680,4320]:[4320,7680]
 if(mode===4)return w>=h?[3840,2160]:[2160,3840]
 if(mode===true||mode===2)return dimensions(w,h,2)
 return [w,h]
}
export function tileGrid(w,h,edge=1920,gutter=64){
 const cols=Math.ceil(w/edge),rows=Math.ceil(h/Math.min(edge,1080))
 const dx=Math.ceil(w/cols),dy=Math.ceil(h/rows),tasks=[]
 for(let y=0;y<h;y+=dy)for(let x=0;x<w;x+=dx)tasks.push({
  x,y,dx:Math.min(dx,w-x),dy:Math.min(dy,h-y),gutter,
  width:dx+gutter*2,height:dy+gutter*2,left:x-gutter,top:y-gutter
 })
 return tasks
}
