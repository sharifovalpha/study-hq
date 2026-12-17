const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:600,height:720},deviceScaleFactor:2});
for (const f of process.argv.slice(2)){ await p.setContent(`<html><body style="margin:0;background:transparent">${fs.readFileSync(f,'utf8')}</body></html>`);
 await p.screenshot({path:f.replace('.svg','.png'),omitBackground:true,clip:{x:0,y:0,width:600,height:720}}); }
await b.close(); })();
