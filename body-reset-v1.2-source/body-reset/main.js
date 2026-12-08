const {app,BrowserWindow,ipcMain,Menu,dialog,shell}=require('electron');
const path=require('path'),fs=require('fs');const {Store,validate}=require('./store');
if(!app.requestSingleInstanceLock())app.quit();
let store,win;
const ok=e=>e.senderFrame&&e.senderFrame.url.startsWith('file://');
const on=(ch,fn)=>ipcMain.on(ch,(e,...a)=>{if(!ok(e)){e.returnValue=null;return}try{e.returnValue=fn(...a)}catch(x){e.returnValue={ok:false,err:String(x.message||x)}}});
on('db:load',()=>store.load());
on('db:save',j=>store.save(j));
on('db:reset',()=>store.reset());
on('db:list',()=>store.list());
on('db:restore',n=>typeof n==='string'?store.restore(n):{ok:false,err:'طلب غير صالح'});
on('db:export',j=>{const e=typeof j==='string'&&(()=>{try{return validate(JSON.parse(j))}catch(x){return'ملف غير صالح'}})();if(e)return{ok:false,err:e};
 const p=dialog.showSaveDialogSync(win,{defaultPath:`bodyreset-backup-${new Date().toISOString().slice(0,10)}.json`,filters:[{name:'JSON',extensions:['json']}]});
 if(!p)return{ok:false,cancel:true};fs.writeFileSync(p,j);return{ok:true,path:p}});
on('db:import',()=>{const p=dialog.showOpenDialogSync(win,{filters:[{name:'JSON',extensions:['json']}],properties:['openFile']});if(!p||!p[0])return{ok:false,cancel:true};
 const st=fs.statSync(p[0]);if(st.size>20e6)return{ok:false,err:'الملف كبير جداً'};const t=fs.readFileSync(p[0],'utf8');let e;try{e=validate(JSON.parse(t))}catch(x){e='الملف ليس JSON صالحاً'}
 return e?{ok:false,err:e}:{ok:true,data:t}});
function create(){win=new BrowserWindow({width:1280,height:800,minWidth:900,minHeight:600,backgroundColor:'#090909',title:'BODY RESET',icon:path.join(__dirname,'build/icon.png'),
 webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true,devTools:false}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
 win.loadFile('app/index.html')}
Menu.setApplicationMenu(null);
app.whenReady().then(()=>{store=new Store(app.getPath('userData'));create()});
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.on('window-all-closed',()=>app.quit());
