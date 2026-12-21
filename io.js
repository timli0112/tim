let rawImage
function analyze(base){let c=rawImage
 try{let v=scan(c.getContext('2d').getImageData(0,0,c.width,c.height).data,c.width,c.height,4,base,iconLibrary())
 if($('mode').value!='ring'&&v.cards.some(o=>o.name==keyroom))$('mode').value='queen'
 load(v,c,'已分析 '+c.width+' × '+c.height+'　·　请核对手牌与路径开口')}
 catch(e){load({board:{},cards:[],greens:[],raw:{},base:[c.width/2,c.height*.154,c.height/1080]},c,e.message);mode='image';render()}}
async function read(f){if(!f)return;let id=++ver;busy=true;say('正在识别截图…')
 try{let im=await createImageBitmap(f);if(id!=ver)return
 let c=canvas(im.width,im.height);c.getContext('2d').drawImage(im,0,0);im.close();rawImage=c;analyze(null)}
 catch(e){say('图片读取失败，请使用 PNG 或 JPG')}finally{busy=false}}
bind('openFile',()=>$('file').click());$('file').onchange=e=>{read(e.target.files[0]);e.target.value=''}
document.onpaste=e=>{let f=e.clipboardData.files[0];if(f)read(f)}
document.ondragover=e=>e.preventDefault();document.ondrop=e=>{e.preventDefault();read(e.dataTransfer.files[0])}
document.onkeydown=e=>{if(e.ctrlKey&&e.key.toLowerCase()=='z'&&!document.querySelector('dialog[open]'))$('undo').click()}
bind('paste',async()=>{try{for(let a of await navigator.clipboard.read()){let t=a.types.find(x=>x.startsWith('image/'));if(t)return read(await a.getType(t))}}catch{}say('请在页面按 Ctrl + V 粘贴截图')})
bind('cal',()=>{let c=canvas(img.width,img.height);c.getContext('2d').drawImage(img,0,0);let p;c.style.cursor='crosshair'
 $('bigTitle').innerText='第 1 步 · 点最顶端 A1 菱形中心';$('big').replaceChildren(c);$('large').showModal()
 c.onclick=e=>{let r=c.getBoundingClientRect(),x=(e.clientX-r.left)*c.width/r.width,y=(e.clientY-r.top)*c.height/r.height
 if(!p){p=[x,y];$('bigTitle').innerText='第 2 步 · 点最底端 I9 菱形中心';return}
 if(y-p[1]<200||Math.abs(x-p[0])>25){$('bigTitle').innerText='请重试 · 两格应在同一竖线，先点 A1 中心';p=null;return}
 $('large').close();rawImage=img;analyze([(p[0]+x)/2,p[1],(y-p[1])/(16*44.3)])}})
async function latest(force=false){if(!dir||busy||document.querySelector('dialog[open]'))return
 try{let f;for await(let v of dir.values())if(v.kind=='file'&&/\.(jpe?g|png|webp)$/i.test(v.name)){let a=await v.getFile();if(!f||f.lastModified<a.lastModified)f=a}
 if(!f){say('目录内暂无截图');return}let t=f.name+f.lastModified+f.size
 if(force||t!=last){last=t;await read(f);$('watchInfo').textContent='监听中 · '+f.name.slice(-32)}}catch{stop();say('请重新选择有读取权限的截图目录')}}
function stop(){clearInterval(watcher);dir=null;$('watch').textContent='监听目录';$('watchInfo').textContent='已暂停';$('refresh').hidden=true}
bind('refresh',()=>latest(true))
bind('watch',async()=>{if(dir)return stop()
 if(!window.showDirectoryPicker)return say('此浏览器不支持监听，请用 Chrome 或 Edge 打开')
 try{dir=await showDirectoryPicker({mode:'read'});$('watch').textContent='暂停监听';$('refresh').hidden=false;$('watchInfo').textContent='监听中';watcher=setInterval(()=>latest(),3000);latest(true)}catch(e){if(e.name!='AbortError')say('未获得目录读取权限，可改用粘贴截图')}})
manual(true)

let shared=[],syncOK=false,syncBusy=false,syncText=''
const validIcon=v=>Array.isArray(v)&&v.length===2&&types.includes(v[0])&&!['空',unknown,'其他房间'].includes(v[0])&&Array.isArray(v[1])&&[675,1083].includes(v[1].length)&&v[1].every(x=>Number.isInteger(x)&&x>=0&&x<=255)&&Math.max(...v[1])-Math.min(...v[1])>30
function distinctIcons(rows){
 let seen=new Set()
 return rows.filter(([,a])=>{let k=a.join();if(seen.has(k))return false;seen.add(k);return true})
}
lib=Array.isArray(lib)?lib.filter(validIcon):[]
function iconLibrary(){return distinctIcons([...lib.filter(validIcon),...shared])}
const builtIcons=[...M.cards,...M.board.filter(([n])=>n!='空'),...M.seals,...M.lock]
function showIcons(){
 let known=new Set([...shared,...builtIcons].map(v=>JSON.stringify(v)))
 let local=distinctIcons(lib.filter(validIcon)).filter(v=>!known.has(JSON.stringify(v)))
 $('syncState').textContent=syncText+' · 内置 '+builtIcons.length+' 个样本 · 共享扩展 '+shared.length+' 个 · 仅本机 '+local.length+' 个'
 $('syncIcons').disabled=syncBusy
 $('publishIcons').disabled=!syncOK||!local.length||syncBusy
 $('pubTip').textContent='校正手牌或棋盘时勾选「记住」，再在这里勾选要公开的小图。圣徽随网页更新。'
 let box=$('samples');box.replaceChildren()
 let selected=new Set()
 for(let [title,rows] of [['仅本机 · 勾选要公开的样本',local],['小组共享',shared],['内置手牌',M.cards],['内置棋盘',M.board.filter(([n])=>n!='空')],['内置圣徽',[...M.seals,...M.lock]]]){
  if(!rows.length)continue
  let h=document.createElement('h3'),grid=document.createElement('div')
  h.textContent=title;grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:6px'
  box.append(h,grid)
  for(let row of rows){
   let [name,a]=row,s=Math.sqrt(a.length/3),c=document.createElement('canvas'),item=document.createElement('label')
   c.width=c.height=s;c.style.cssText='width:36px;height:36px;flex:none'
   let ctx=c.getContext('2d'),im=ctx.createImageData(s,s)
   for(let i=0;i<s*s;i++)im.data.set([a[i*3],a[i*3+1],a[i*3+2],255],4*i)
   ctx.putImageData(im,0,0);item.className='row'
   if(rows===local){
    let check=document.createElement('input');check.type='checkbox'
    check.onchange=()=>check.checked?selected.add(row):selected.delete(row)
    item.append(check)
   }
   item.append(c,((rows===local||rows===shared)?(s===19?'手牌 · ':'棋盘 · '):'')+display(name));grid.append(item)
  }
 }
 $('publishIcons').onclick=async()=>{
  if(!selected.size)return $('pubTip').textContent='请先勾选已核对的小图。'
  try{
   let latest=await fetchIcons(),merged=distinctIcons([...selected,...latest])
   if(merged.length!==latest.length+selected.size||merged.length>200)throw Error('样本冲突或已满，请刷新核对')
   await navigator.clipboard.writeText(JSON.stringify(merged))
   $('pubTip').textContent='已复制。打开下方链接，全选替换文件内容并提交。公开内容只有图标采样和名称。'
  }catch(e){$('pubTip').textContent='未复制，请检查网络和剪贴板权限。'+e.message}
 }
}
async function fetchIcons(){
 let r=await fetch('team-icons.json',{cache:'no-store',signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error('读取失败')
 let v=await r.json()
 if(!Array.isArray(v)||v.length>200||!v.every(validIcon)||distinctIcons(v).length!==v.length)throw Error('共享库格式异常')
 return v
}
async function syncIcons(){
 if(syncBusy)return
 syncBusy=true;syncText='正在同步';showIcons()
 try{
  if(location.protocol==='file:')throw Error()
  shared=await fetchIcons();syncOK=true;syncText='已同步 · 下次截图生效'
 }catch{syncOK=false;syncText=location.protocol==='file:'?'离线文件 · 请用网页版同步':'同步失败 · 继续使用已加载样本'}
 syncBusy=false;showIcons()
}
bind('icons',()=>{showIcons();$('team').showModal()})
bind('syncIcons',syncIcons)
syncIcons()
