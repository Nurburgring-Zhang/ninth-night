// Match the final WebGL buffer types during construction. Staging arrays
// never become part of the finished geometry, so small props do not pin
// large scratch allocations. All numeric attributes keep their original type.
import {BufferAttribute} from 'three'
export class Stream {
 constructor(type=Float32Array,capacity=1024){
  this.type=type;this.data=new type(capacity);this.length=0
 }
 grow(required){
  const b=new this.type(Math.max(required,this.data.length*2))
  b.set(this.data);this.data=b
 }
 push(a,b,c,d,e,f){
  const n=arguments.length,at=this.length
  if(at+n>this.data.length)this.grow(at+n)
  const out=this.data
  out[at]=a
  if(n>=2)out[at+1]=b
  if(n>=3)out[at+2]=c
  if(n>=4)out[at+3]=d
  if(n>=5)out[at+4]=e
  if(n>=6)out[at+5]=f
  for(let i=6;i<n;i++)out[at+i]=arguments[i]
  this.length=at+n
 }
 attribute(width){
  return new BufferAttribute(this.data.slice(0,this.length),width)
 }
 indices(){
  const v=this.data.subarray(0,this.length)
  for(let i=v.length-1;i>=0;i--)if(v[i]>=65535)return new BufferAttribute(v.slice(),1)
  return new BufferAttribute(new Uint16Array(v),1)
 }
}
