let rawImage
function analyze(base){let c=rawImage
 try{let v=scan(c.getContext('2d').getImageData(0,0,c.width,c.height).data,c.width,c.height,4,base,lib)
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
