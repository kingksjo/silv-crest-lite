const fs=require('node:fs');
const read=name=>fs.readFileSync(__dirname+'/src/'+name,'utf8');
fs.writeFileSync(__dirname+'/silver-crest.html',read('template.html')
.replace('/*STYLE*/',()=>read('style.css'))
.replace('/*APP*/',()=>['model.js','drawing.js','app.js'].map(read).join('\n')));
