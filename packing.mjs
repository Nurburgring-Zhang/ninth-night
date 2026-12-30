import fs from 'node:fs'
import {surfaceSets} from './src/finish.js'
import {catalog} from './src/catalog.js'
const json=path=>JSON.parse(fs.readFileSync(path,'utf8'))
export const page=3*256*1024
export function planPack(){
 const entries=[],manifest=json('collection/manifest.json'),textures=json('textures/sources.json')
 const ids=new Set()
 for(let f=1;f<=9;f++){
  if(f===1)ids.add('church_museum')
  ids.add(catalog[f-1][0][0])
  for(const id of [...Object.values(surfaceSets(f)),'dirty_concrete'])ids.add(id)
  if(f===1)ids.add('castle_brick_01')
  for(const [id] of catalog[f-1])ids.add(id)
 }
 for(const id of [...Object.keys(manifest),...Object.keys(textures)])ids.add(id)
 function add(id,key,path){
  const size=fs.statSync(path).size
  entries.push({id,key,path,size,chunks:Math.ceil(size/page)})
 }
 for(const id of ids){
  if(manifest[id])add(id,'model','collection/'+id+'.glb')
  else if(textures[id])for(const [key,{file}] of Object.entries(textures[id]))add(id,key,'textures/'+file)
  else throw Error('Missing '+id)
 }
 return entries
}
