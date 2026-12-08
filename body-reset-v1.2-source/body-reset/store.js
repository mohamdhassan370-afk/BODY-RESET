// طبقة التخزين: ملف JSON ذري + نسخ احتياطية تلقائية + تحقق + استعادة
const fs=require('fs'),path=require('path');
const KEEP=15,GAP=20*60*1000,MAX=20e6;
function validate(x){
 if(!x||typeof x!=='object'||Array.isArray(x))return'ملف غير صالح';
 if(!Array.isArray(x.hist)||!Array.isArray(x.meas))return'بنية البيانات ناقصة';
 if(typeof x.xp!=='number'||x.xp<0||!isFinite(x.xp))return'قيمة النقاط غير صالحة';
 for(const k of['adj','good','food','water'])if(x[k]!=null&&(typeof x[k]!=='object'||Array.isArray(x[k])))return'حقل '+k+' غير صالح';
 if(x.u!=null){const u=x.u;if(typeof u!=='object'||!(u.age>=5&&u.age<=120))return'بيانات المستخدم غير صالحة'}
 return null}
function Store(dir){
 const f=path.join(dir,'bodyreset-data.json'),bd=path.join(dir,'backups');
 const ts=()=>new Date().toISOString().replace(/[:.]/g,'-');
 function snap(tag){try{if(!fs.existsSync(f))return;fs.mkdirSync(bd,{recursive:true});fs.copyFileSync(f,path.join(bd,`${tag}-${ts()}.json`));
  fs.readdirSync(bd).filter(n=>n.endsWith('.json')).sort().slice(0,-KEEP).forEach(n=>fs.rmSync(path.join(bd,n),{force:true}))}catch(e){}}
 const lastSnap=()=>{try{return Math.max(0,...fs.readdirSync(bd).map(n=>fs.statSync(path.join(bd,n)).mtimeMs))}catch(e){return 0}};
 return{
  load(){for(const p of[f,f+'.bak']){try{if(!fs.existsSync(p))continue;const t=fs.readFileSync(p,'utf8');const e=validate(JSON.parse(t));if(!e)return t}catch(x){}}return null},
  save(j){try{if(typeof j!=='string'||j.length>MAX)return{ok:false,err:'حجم غير صالح'};const e=validate(JSON.parse(j));if(e)return{ok:false,err:e};
   fs.mkdirSync(dir,{recursive:true});
   if(fs.existsSync(f)){if(Date.now()-lastSnap()>GAP)snap('auto');fs.copyFileSync(f,f+'.bak')}
   fs.writeFileSync(f+'.tmp',j);fs.renameSync(f+'.tmp',f);return{ok:true}}catch(x){return{ok:false,err:String(x.message||x)}}},
  reset(){snap('before-reset');try{fs.rmSync(f,{force:true});fs.rmSync(f+'.bak',{force:true})}catch(x){}return true},
  list(){try{return fs.readdirSync(bd).filter(n=>n.endsWith('.json')).sort().reverse().map(n=>({name:n,size:fs.statSync(path.join(bd,n)).size,t:fs.statSync(path.join(bd,n)).mtimeMs}))}catch(e){return[]}},
  restore(name){try{if(!/^[\w\-]+\.json$/.test(name))return{ok:false,err:'اسم غير صالح'};const p=path.join(bd,name);if(!fs.existsSync(p))return{ok:false,err:'النسخة غير موجودة'};
   const t=fs.readFileSync(p,'utf8');const e=validate(JSON.parse(t));if(e)return{ok:false,err:'نسخة تالفة: '+e};snap('pre-restore');
   fs.writeFileSync(f+'.tmp',t);fs.renameSync(f+'.tmp',f);return{ok:true,data:t}}catch(x){return{ok:false,err:String(x.message||x)}}},
  validate};
}
module.exports={Store,validate};
