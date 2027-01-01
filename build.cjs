const fs=require('node:fs');
const read=name=>fs.readFileSync(__dirname+'/src/'+name,'utf8');
const font=fs.readFileSync(__dirname+'/src/fonts/geist.woff2').toString('base64');
fs.writeFileSync(__dirname+'/silver-crest.html',read('template.html')
.replace('/*STYLE*/',()=> '/* '+read('fonts/OFL.txt')+' */\n'+read('style.css').replace('GEIST_WOFF2',font))
.replace('/*APP*/',()=>['model.js','drawing.js','scope.js','app.js'].map(read).join('\n')));
