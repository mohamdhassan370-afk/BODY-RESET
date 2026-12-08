const {contextBridge,ipcRenderer:r}=require('electron');
contextBridge.exposeInMainWorld('api',{load:()=>r.sendSync('db:load'),save:j=>r.sendSync('db:save',j),reset:()=>r.sendSync('db:reset'),
 list:()=>r.sendSync('db:list'),restore:n=>r.sendSync('db:restore',n),exportBackup:j=>r.sendSync('db:export',j),importBackup:()=>r.sendSync('db:import')});
