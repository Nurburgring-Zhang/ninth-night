import fs from 'node:fs'
// Keep the release notes in the single-file build and outside the game's
// frame loop. The document remains readable without initializing WebGL.
export function notes19(page){
 const data=JSON.parse(fs.readFileSync('audit19.json','utf8'))
 const rows=fs.readFileSync('docs/SPEC-R19.md','utf8').split('\n').filter(l=>/^\|\d\d\|/.test(l)).map(x=>x.split('|').slice(1,4))
 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 if(rows.length!==24||data.results?.length!==24)throw Error('incomplete review')
 const sheet=rows.map(([n,name,plan],i)=>{
  const [phase,...title]=name.split(' ')
  return '<li><div><small>'+n+'　'+phase+'</small><strong>'+escape(title.join(' '))+'</strong></div><div><p>'+escape(plan)+'</p><p>'+escape(data.results[i])+'</p></div></li>'
 }).join('')
 const css=`
 .reviewLaunch{display:flex;align-items:center;gap:12px}
 #reportLaunch{font:inherit;color:#ffdb9a;letter-spacing:.08em;padding:6px 8px;border:1px solid #eda96655;border-radius:3px;background:#07141c87}
 #reportLaunch:hover{border-color:#ffe3b2}
 #review19{margin:auto;width:min(900px,94vw);height:min(850px,90dvh);color:#ecf1ef;background:#0b1a22;border:1px solid #d0ae754d;padding:0;overflow:hidden;text-align:left;user-select:text}
 #review19::backdrop{background:#030a11cf;backdrop-filter:blur(5px)}
 #review19[open]{display:flex;flex-direction:column}
 #review19,#review19 *{touch-action:pan-y}
 #review19 form{display:flex;align-items:center;justify-content:space-between;padding:16px 5%;border-bottom:1px solid #e5c99f38}
 #review19 form button{padding:9px 16px;font-size:14px;border:1px solid #cbdddf44}
 #review19 h2{font-size:clamp(18px,3vw,25px);margin:0;letter-spacing:.08em}
 #review19 section{padding:4px 5% 26px;overflow:auto;overscroll-behavior:contain}
 #review19 ol{list-style:none;padding:0;margin:0}
 #review19 li{border-top:1px solid #ced9d52e;display:grid;grid-template-columns:24% 1fr;gap:1rem;padding:17px 0}
 #review19 p{font-size:14px;margin:0;line-height:1.75;letter-spacing:.02em}
 #review19 section>p{margin:18px 0;color:#f0d3a3}
 #review19 p+p{margin-top:5px;color:#a9d9db}
 #review19 small{display:block;color:#e8b973;font-size:12px;margin-bottom:5px}
 #review19 strong{font-size:16px}
 @media(max-width:610px){#review19 li{grid-template-columns:1fr;gap:6px}#review19 small{display:inline;margin-right:14px}#review19 form{padding:8px 5%}#home footer .reviewLaunch{display:flex}#home footer .reviewLaunch #stream,#home footer div{display:none}#home footer{justify-content:flex-end}}
 @media(max-height:390px){#review19 form{padding:6px 5%}#review19 form button{padding:5px 12px}#home footer .reviewLaunch{display:flex}#home footer div{display:none}#home footer{justify-content:flex-end}}
 `
 const html='<dialog id="review19" aria-labelledby="reviewTitle"><form method="dialog"><h2 id="reviewTitle">R19　开发与验收</h2><button autofocus>返回</button></form><section tabindex="0"><p>'+escape(data.summary)+'</p><ol>'+sheet+'</ol><p>'+escape(data.next)+'</p></section></dialog>'
 const open='<button type="button" id="reportLaunch" onclick="document.getElementById(\'review19\').showModal()" aria-haspopup="dialog">R19　开发审计</button>'
 return page.replace('</style>',()=>css+'</style>').replace('<small><span id="stream"','<small class="reviewLaunch"><span id="stream"').replace('BUILD　19.00',()=>open).replace('</footer>',()=>'</footer>'+html)
}
