import {openCitadel} from '../src/citadel.js'
window.openViewer=()=>openCitadel(()=>{window.closedViewer=true},{tier:2,res:1})
