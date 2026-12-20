// Rebuilds assets/resume.pdf from resume.html (Carlito = Calibri metrics). Run: node _resume-source/render.js
// Folder starts with _ so GitHub Pages (Jekyll) does not publish it. No phone number on this web version.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+require('path').join(__dirname,'resume.html')+'');await p.evaluate(()=>document.fonts.ready);
const lines=await p.evaluate(()=>[...document.querySelectorAll('li')].map(l=>{const r=document.createRange();r.selectNodeContents(l);const rs=[...r.getClientRects()];const last=Math.max(...rs.map(x=>x.right))-l.getBoundingClientRect().left;const bottoms=new Set(rs.map(x=>Math.round(x.bottom)));return bottoms.size+' lines, lastline right '+Math.round(rs[rs.length-1].right-l.getBoundingClientRect().left-12)+'px | '+l.textContent.slice(0,50)}));
console.log(lines.join('\n'));console.log('bodyH(pt)',await p.evaluate(()=>document.body.scrollHeight*0.75));
await p.pdf({path:''+require('path').join(__dirname,'..','assets','resume.pdf')+'',width:'8.5in',height:'11in',printBackground:true});await b.close();})();
