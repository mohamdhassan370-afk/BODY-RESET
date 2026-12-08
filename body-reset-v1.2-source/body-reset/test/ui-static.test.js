const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const script=(html.match(/<script>([\s\S]*?)<\/script>/)||[])[1];
assert(script,'واجهة JavaScript موجودة');
new vm.Script(script,{filename:'app/index.html'});
console.log('PASS JavaScript syntax');
const defs=new Set([...script.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(m=>m[1]));
for(const m of script.matchAll(/on(?:click|change|input|submit)="([\s\S]*?)"/g)){
 const expr=m[1];
 const fn=expr.match(/^\s*([A-Za-z_$][\w$]*)\s*\(/);
 if(fn && !['if','alert','confirm'].includes(fn[1])) assert(defs.has(fn[1]),`handler ${fn[1]} has a function`);
}
for(const name of ['render','onboard','nextQ','pick','mk','home','lib','week','food','body','ach','hist','prof','set','startS','beginS','drawS','doneSet','skipEx','swapEx','pain','finish','rate','commit','bk','rs','rsAuto','saveProf','addF','addMeal','water','addM','gifBox','gifToggle','gifRestart','gifSpeed']) assert(defs.has(name),`required action ${name}`);
console.log('PASS required navigation and action functions');
const keys=['warm','sq','lg','pu','pk','tr','sp','yr','gb','cr','pl','db','mc','hk','jj','mt','bi','st1','st2','st3'];
for(const k of keys){for(const f of [`${k}.png`,`${k}-slow.gif`,`${k}-normal.gif`,`${k}-fast.gif`])assert(fs.existsSync(path.join(__dirname,'../app/assets/gif',f)),`asset ${f}`)}
console.log(`PASS ${keys.length} exercise animation sets (GIF slow/normal/fast + poster)`);
const pkg=require('../package.json');assert(pkg.version==='1.2.0');assert(pkg.build.files.includes('app/**/*'));
console.log('PASS package version and packaged app assets');
