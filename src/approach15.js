// Directions are geometric. Atlas indices skip the open garden and do not
// encode north/east strides. All movement and hearing share these portals.
import {cell,opening,isWide} from './grid15.js'
export function portal(g,i,j){
 const a=cell(i),b=cell(j),nx=Math.sign(b.x-a.x),nz=Math.sign(b.z-a.z)
 const joined=isWide(g,i,j)
 const {x,z}=opening(g,i,j)
 return {x,z,nx,nz,joined,heading:nx+2*nz,
   approach:{x:x-.89*nx,z:z-.89*nz},through:{x:x+.56*nx,z:z+.56*nz}}
}
