const $=k=>document.getElementById(k),bind=(id,f)=>$(id).onclick=f, say=s=>$('notice').textContent=s, arrows=a=>a.name==road?dirs.filter((_,i)=>a.m>>i&1).join(''):''
let st,img,mode='board',past=[],lib=[],key,plan,dir,watcher,last='',busy=false,ver=0
try{lib=JSON.parse(localStorage.templeLib||'[]')}catch{}
function remember(){past.push(structuredClone({board:st.board,cards:st.cards,lock:st.lock,seals:st.seals}));if(past.length>30)past.shift()}
function load(s,pic,msg){st=s;st.seals??=[];if(st.lock&&!st.seals.includes('锁'))st.seals.unshift('锁');$('keep').value='';$('tier').value='';$('eligible').checked=false;img=pic;past=[];mode='board';say(msg);render()}
function manual(demo){let b={E9:{name:road,m:15}},cards=[]
if(demo){for(let [c,n,m=15] of [['E8',road],['D8',road,7],['C8','卫兵'],['E7',road],['F7',road,7],['F9',road,5],['G9','卫兵'],['G7','卫兵'],['G3',arch]])b[c]={name:n,m}
cards=['绯红大厅','指挥官','密封密库','义肢研究室',road,'卫兵'].map(name=>({name,m:name==road?9:15}))}
load({board:b,cards,lock:0,greens:[],raw:{}},null,demo?'演示盘面 · 拖入游戏截图或按 Ctrl + V 替换':'手动模式 · 点格子及手牌录入')}
function short(n){return ({'手术病房':'手术房','铸造师':'青铜坊','皇家通道室':'钥匙房','密封密库':'密库','义肢研究室':'义肢','绯红大厅':'绯红','献祭祭坛':'献祭','待确认':'？'})[n]||n.slice(0,3)}
function where(c,base=st.base){let [a,b]=xy(c),[x,y,s]=base;return [x+(a-b)*52*s,y+(a+b)*44.3*s]}
function nextAction(b,bad){
 const s=plan.steps[0],c=plan.target,btn=$('actionBtn'),a=s&&plan.cards[s.i]
 let title='先暂停放置',tip=plan.msg
 btn.hidden=true;btn.onclick=null
 const button=(label,fn)=>{btn.hidden=false;btn.textContent=label;btn.onclick=fn}
 $('action').classList.toggle('pause',!s)
 if(bad.length){
  title='先核对 '+bad[0]+'，暂不放牌'
  tip='点击橙色格，对照截图选实际房名。未知格还剩 '+bad.length+' 个。'
  button('核对 '+bad[0],()=>edit(bad[0]))
 }else if(plan.blockedLane){
  title='先核对 '+c+'，不要放牌'
  tip=c+' 标为'+display(b[c].name)+'，固定便道需要路径。识别错了就点格子改名，确实是房间就换路。'
  button('确认是房间，换路',()=>$('reroute').click())
 }else if(s){
  let lit=st.selected===s.i&&st.greens.includes(s.c)
  title=(a.seal?'先核对圣徽 · ':lit?'悬停核对 · ':'选第 '+(s.i+1)+' 张 · ')+display(a.name)+'　'+(s.from?s.from+' '+dirs[near(s.from).indexOf(s.c)]+' ':'')+s.c
  tip=(s.from?'从蓝框 '+s.from+' 看向绿框 '+s.c+'。':'')+'助手绿框只标候选。'+(lit?'核对游戏金线，多接就停。':'游戏里没亮绿框就停。')+'放一张后重截。'
  if(img)button('在原图看位置',()=>zoom(0))
 }else if(c&&plan.msg.includes('改选第')){
  title=plan.msg.match(/改选第 [0-9]+ 张/)?.[0]+'，先看 '+c+' 是否亮绿框'
  tip='当前高亮的牌不能沿计划续接。换牌后重新截图。'
 }else if(c&&plan.msg.includes('保留 '+c))title='留空 '+c+'，等路径卡'
 else if(c&&plan.msg.startsWith('等 '))title='下一格 '+c+'，等对应卡'
 else if(c&&plan.msg.includes('没亮'))title=c+' 没亮，先不放'
 else if(c&&plan.start.has(c)&&!plan.progress&&$('mode').value!='ring')title='推算已通 '+c+'，核对游戏金线'
 else if(plan.progress===19)title='外圈主链已到 G8，先留空 H8'
 $('actionTitle').textContent=title;$('actionTip').textContent=tip
}
function chart(){
 let b=st.board,loc=c=>where(c,[470,49,.94]),t='<svg viewBox="0 0 940 770" xmlns="http://www.w3.org/2000/svg">'
 for(let c of cells){
 let [x,y]=loc(c),a=b[c],i=plan.steps.findIndex(p=>p.c==c),n=i>=0?plan.cards[plan.steps[i].i].name:a?.name,special=n==arch||n==keyroom,h=zone(c)&&$('protect').checked,u=n==unknown,goal=plan.target==c
 let fill=i>=0?'#18574f':u?'#5b3636':special?'#55442c':a?'#243e55':h?'#28263e':'#142330'
 let stroke=i>=0?'#62ebbf':special||goal?'#eac17c':u?'#ff947d':h?'#816da0':st.greens.includes(c)?'#9cbf69':'#324457'
 t+='<g data-c="'+c+'" transform="translate('+x+' '+y+')"><title>'+c+' '+(a?.name||'空')+'</title><polygon points="0,-39 46,0 0,39 -46,0" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+(goal||i>=0?2.8:1.3)+'"/><text y="'+(n?-11:0)+'" style="fill:'+(n?'#b8cddb':h?'#b5a4dc':'#8098ac')+';font-size:14px">'+c+'</text>'
 if(n)t+='<text y="7" style="font-size:15px;font-weight:bold;fill:'+(i>=0?'#86ffdb':special?'#ffd992':'#ecf5ff')+'">'+short(n)+'</text>'
 if(n==road){let m=(a||plan.cards[plan.steps[i].i]).m;for(let d=0;d<4;d++)if(m>>d&1){let dx=[-1,1,1,-1][d],dy=d<2?-1:1;t+='<path d="M'+(dx*20)+' '+(dy*17)+'l'+(dx*7)+' '+(dy*6)+'" stroke="#e9c588" stroke-width="4" />'}}
 if(i>=0)t+='<circle cx="0" cy="-30" r="12" fill="#83f3cd"/><text y="-29" style="fill:#073126;font-size:16px;font-weight:bold">'+(i+1)+'</text>'
 t+='</g>'}
 let first=plan.steps[0],anchor=first?.from
 if(anchor){
  let [x,y]=loc(anchor),[tx,ty]=loc(first.c),dx=tx-x,dy=ty-y
  t+='<g pointer-events="none"><path d="M'+x+' '+(y-39)+'l46 39 -46 39 -46 -39Z" fill="none" stroke="#75c0ff" stroke-width="4"/><g transform="translate('+(x+dx*.5)+' '+(y+dy*.5)+') rotate('+(Math.atan2(dy,dx)*180/Math.PI)+')"><path d="M-15 -4 H1 V-11 L16 0 1 11 V4 H-15Z" fill="#85fbd0" stroke="#0a1926" stroke-width="2"/></g></g>'
 }
 if(!first&&plan.target){
  let [x,y]=loc(plan.target)
  t+='<path pointer-events="none" d="M'+x+' '+(y-39)+'l46 39 -46 39 -46 -39Z" fill="none" stroke="#ffb758" stroke-width="5" stroke-dasharray="7 3"/>'
 }
 t+='<text x="225" y="602" style="fill:#efc786;font-size:18px">入口 ↗</text><text x="717" y="173" style="fill:#efc786;font-size:18px">女王</text></svg>';$('view').innerHTML=t
 document.querySelectorAll('[data-c]').forEach(g=>g.onclick=()=>edit(g.dataset.c))}
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function annotated(focus=-1){let c=canvas(img.width,img.height),g=c.getContext('2d');g.drawImage(img,0,0)
 let s=st.base[2]
 for(let k of cells){let i=plan.steps.findIndex(p=>p.c==k),[x,y]=where(k)
 if(i<0&&!(zone(k)&&$('protect').checked)&&k!=plan.target)continue
 g.beginPath();for(let [a,b] of [[0,-42],[49,0],[0,42],[-49,0]])g.lineTo(x+a*s,y+b*s);g.closePath();g.strokeStyle=i>=0?'#67ffd1':k==plan.target?'#ffcb73':'#b382ff88';g.lineWidth=(i>=0&&i==focus?9:3)*s;g.stroke()
 if(i>=0){g.fillStyle='#043e36dc';g.fill();g.fillStyle='white';g.font='bold '+Math.round(19*s)+'px sans-serif';g.textAlign='center';g.fillText((i+1)+' · '+k,x,y+6*s)}}
 return c}
function zoom(i=-1){if(!img)return; $('bigTitle').textContent=i>=0?instructions()[i]:'原图定位';$('big').replaceChildren(annotated(i));$('large').showModal()}
function instructions(){return plan.steps.map((s,j)=>{let a=plan.cards[s.i];return (j+1)+'. '+source(s)+' '+display(a.name)+arrows(a)+' → '+s.c+(s.from?'（从 '+s.from+' '+dirs[near(s.from).indexOf(s.c)]+'）':'')})}
function display(n){return ({'手术病房':'手术病房（血肉外科医师）','炼金室':'炼金实验室','魔像工坊':'工坊','军械库':'仓库','铸造师':'青铜工坊'})[n]||n}
function render(){
 if($('mode').value=='ring')$('protect').checked=true
 let b=st.board,A=locate(b,arch),R=locate(b,keyroom),protectedArea=$('protect').checked
 $('custom').hidden=$('mode').value!='custom'
 $('verify').hidden=!st.greens.length
 $('selected').innerHTML='<option value="-1">请确认</option>'+st.cards.map((o,i)=>'<option value="'+i+'">'+(i+1)+' · '+display(o.name)+'</option>').join('')
 $('selected').value=st.selected??-1
 $('lit').textContent='绿框仅用于核对本张牌，换牌重截。'+st.greens.join('、')
 $('laneBox').hidden=$('mode').value!='ring'
 st.lane=$('lane').value
 plan=suggest(st,$('mode').value,protectedArea,$('custom').value)
 if(img&&A&&$('mode').value=='arch'&&st.cards.some(a=>a.name==keyroom))plan=suggest(st,'queen',protectedArea,'')
 let ring=$('mode').value=='ring'
 $('protect').disabled=ring
 $('ringInfo').textContent=ring?'第一圈主链　'+(plan.progress??'待核对')+' / 19　·　'+(plan.tail?'链尾 '+plan.tail:'便道 → B2 → B1 仓库')+'　｜　暂不移建筑师，左翼后补':''
 let bad=cells.filter(c=>b[c]?.name==unknown),blocked=cells.filter(c=>zone(c)&&b[c]&&c!=A)
 nextAction(b,bad)
 $('stats').innerHTML='建筑师 <b class="gold">'+(A||'未识别')+'</b>　皇家通道 <b>'+(R||'未识别')+'</b>　已占 <b>'+Object.keys(b).length+'/81</b>'
 $('lock').checked=!!st.lock;$('lockInfo').textContent=st.lock?'按单房保护评估':'未标记锁，可手动勾选'
 $('seals').innerText='圣徽记录 '+st.seals.filter(Boolean).length+'/6　'+(st.seals.filter(Boolean).map(sealLabel).join(' · ')||'未识别，请展开下方核对'); $('undo').disabled=!past.length;$('cal').disabled=$('imageTab').disabled=!img
 $('boardTab').classList.toggle('active',mode=='board');$('imageTab').classList.toggle('active',mode!='board')
 if(mode=='board'||!img)chart();else{let c=annotated();c.onclick=()=>zoom();$('view').replaceChildren(c)}
 $('cards').innerHTML=Array.from({length:6},(_,i)=>{let a=st.cards[i];return '<button class="'+(plan.steps.some(p=>p.i==i)?'yes':a?.name==unknown?'warn':'')+'"><em>0'+(i+1)+'</em>'+(display(a?.name)||'＋ 添加')+' <span class="right">'+(a?arrows(a):'')+'</span></button>'}).join('')
 ;[...$('cards').children].forEach((v,i)=>v.onclick=()=>edit('#'+i))
 sealPanel()
 $('reroute').hidden=!plan.blockedLane
 $('msg').innerHTML='<b>'+(plan.steps.length?(ring?'先核对 ':'先放 ')+plan.steps[0].c+'　·　'+display(plan.cards[plan.steps[0].i].name) :plan.blockedLane?'便道受阻 · '+plan.target:!ring&&plan.target&&plan.start.has(plan.target)?'推算已通 '+plan.target:'暂不放置')+'</b>'+plan.msg
 $('steps').innerHTML=plan.steps.map((s,i)=>'<button class="step"><span>0'+(i+1)+'</span>'+source(s)+'　'+display(plan.cards[s.i].name)+' '+arrows(plan.cards[s.i])+'<b class="right">'+(s.from?s.from+' '+dirs[near(s.from).indexOf(s.c)]:'')+' '+s.c+'</b></button>').join('')
 ;[...$('steps').children].forEach((v,i)=>v.onclick=()=>img?zoom(i):edit(plan.steps[i].c))
 $('alerts').innerText=[!protectedArea?'已关闭 F4 保护。':'',!ring&&protectedArea&&blocked.length?'移位区已有 '+blocked.join('、')+'，不要锁这些格。':'',bad.length?'核对格子 '+bad.join('、'):'',st.cards.some(a=>a.name==unknown)?'橙色手牌待确认，暂不参与推算。':'',st.cards.length==0?'未读到手牌，请补录或使用完整截图。':'',st.greens.length?'先核对高亮卡和绿框。后续步骤仅为推演。':'',plan.steps.length?'按序检查游戏亮格，不亮即停。':''].filter(Boolean).join('\n')
}
function edit(k){key=k;let hand=k.startsWith('#'),j=+k.slice(1),o=hand?st.cards[j]:st.board[k]
 $('editTitle').textContent=hand?'手牌 '+(j+1):'房间 '+k;$('kind').value=o?.name||'空';$('crop').replaceChildren()
 if(img&&st.raw[k]){let c=canvas(128,128),[x,y,s]=st.base;if(hand){x-=677*s;y+=(87+(st.handOffset||0)+108*j)*s}else [x,y]=where(k)
 c.getContext('2d').drawImage(img,x-46*s,y-46*s,92*s,92*s,0,0,128,128);$('crop').append(c)}
 $('learnLabel').hidden=!st.raw[k];$('learn').checked=false
 $('dirs').innerHTML=dirs.map((d,i)=>'<label><input type="checkbox" '+((o?.m??15)>>i&1?'checked':'')+'>'+d+'</label>').join('')
 $('kind').onchange();$('edit').showModal()}
$('kind').innerHTML=types.map(n=>'<option value="'+n+'">'+display(n)+(n==display(n)?'':'（'+n+'）')+'</option>').join('')
$('kind').onchange=()=>$('dirs').style.display=$('kind').value==road?'flex':'none'
bind('cancel',()=>$('edit').close())
bind('apply',()=>{let name=$('kind').value,m=name==road?[...$('dirs').querySelectorAll('input')].reduce((v,a,i)=>v+(a.checked?1<<i:0),0):15
 remember();if(key.startsWith('#')){let j=+key.slice(1);while(st.cards.length<j)st.cards.push({name:'空',m:0});st.cards[j]={name,m}}else if(name=='空')delete st.board[key];else st.board[key]={name,m}
 if($('learn').checked&&st.raw[key]&&!['空',unknown].includes(name)){lib.unshift([name,st.raw[key]]);lib=lib.slice(0,60);try{localStorage.templeLib=JSON.stringify(lib)}catch{say('浏览器未允许持久保存图标')}}
 $('edit').close();render()})
$('custom').innerHTML=cells.map(c=>'<option>'+c+'</option>').join('');$('custom').value='B2'
for(let k of ['custom','mode','protect','lane'])$(k).onchange=render
bind('reroute',()=>{$('lane').value='autoRoad';render()})
$('lock').onchange=()=>{
 let i=Array.from({length:6},(_,j)=>j).find(j=>!st.seals[j])
 if($('lock').checked&&i===undefined){$('lock').checked=false;say('六格已满，请在圣徽栏核对哪一格是锁。');return}
 remember()
 if($('lock').checked)st.seals[i]='锁'
 else st.seals=st.seals.map(n=>n=='锁'?'':n)
 st.lock=st.seals.filter(n=>n=='锁').length;render()
}
bind('undo',()=>{if(past.length){Object.assign(st,past.pop());render()}})
bind('boardTab',()=>{mode='board';render()});bind('imageTab',()=>{mode='image';render()})
bind('demo',()=>manual(true));bind('blank',()=>manual(false))
bind('save',()=>{try{localStorage.templeSave=JSON.stringify({...st,raw:{}});say('已保存盘面与手牌，不保存截图')}catch{say('本地保存不可用')}})
bind('restore',()=>{try{let v=JSON.parse(localStorage.templeSave);if(v)load(v,null,'已恢复上次保存的盘面')}catch{say('没有可恢复的存档')}})
bind('copy',async()=>{let t=[$('actionTitle').innerText,$('msg').innerText,...instructions(),$('advice').innerText,$('alerts').innerText].join('\n');try{await navigator.clipboard.writeText(t);say('已复制本轮建议')}catch{prompt('复制以下内容',t)}})



function source(s){return plan.cards[s.i].seal?'圣徽换卡':'第 '+(s.i+1)+' 张'}
const roomSeals=[spy,lab,'手术病房','炼金室','军械库','铸造师','魔像工坊',guard,cmd,'发电机','奇术师','腐化室','献祭祭坛','密封密库']
const sealLabel=n=>roomSeals.includes(n)?'加房 · '+(n=='手术病房'?n:display(n)):n
function sealPanel(){
 let names=['','锁','升阶','普通重骰','限制重骰','额外限制房','随机词缀',...roomSeals,'其他待核对'],keep=$('keep'),old=keep.value,b=st.board
 $('tokens').innerHTML=Array.from({length:6},(_,i)=>'<select aria-label="圣徽 '+(i+1)+'" style="width:100%;min-width:0">'+names.map(n=>'<option value="'+n+'" '+(n==st.seals[i]?'selected':'')+'>'+(i+1)+'　'+(sealLabel(n)||'未录入')+'</option>').join('')+'</select>').join('')
 ;[...$('tokens').children].forEach((el,i)=>el.onchange=()=>{
  remember();st.seals[i]=el.value;st.lock=st.seals.filter(n=>n=='锁').length;render()
 })
 let opts=cells.filter(k=>[guard,cmd,'军械库','铸造师','魔像工坊','军团营房','超凡营房','炼金室','手术病房',spy,lab].includes(b[k]?.name)&&plan.start.has(k)&&!zone(k))
 keep.innerHTML='<option value="">未指定</option>'+opts.map(k=>'<option value="'+k+'">'+k+' '+display(b[k].name)+'</option>').join('')
 if(opts.includes(old))keep.value=old
 let k=keep.value,t=$('tier').selectedIndex
 let uses=plan.steps.filter(s=>plan.cards[s.i].seal)
 let wait=st.greens?.length||cells.some(c=>[unknown,'其他房间'].includes(b[c]?.name))||plan.steps.length
 let place=uses.length?'仅在对应步骤使用 '+uses.map(s=>plan.cards[s.i].name+' → '+s.c).join('、')+'，拿卡后复核。':plan.steps.length?'普通手牌够用，留房间圣徽。':'暂不消耗房间圣徽。'
 let lock=!st.lock?'未标记有锁，先不锁。':wait?'先不锁，完成铺设并核对后再看。':!k?'先留锁。只考虑长期保留房，临时支线不锁。':near(k).filter((v,i)=>link(b[k],b[v],i)).length==1?'建议锁 '+k+'，它是你指定的链尾。仅按保护这一间估算。':'先留锁，'+k+' 不是单连接链尾。'
 let up=!st.seals.includes('升阶')?'未标记升阶，先不用。':wait||!k||!t?'先不升。请核对最终盘面、长期保留房和等级。':t>=3?'已到常规上限，留徽。':!$('eligible').checked?'等确认可升且不会自然升级再用。':'建议升 '+k+' 至 '+['','Ⅱ','Ⅲ'][t]+'。'
 if($('mode').value=='ring'){
  place=plan.msg.includes('用情报师圣徽')?'仅考虑 D1 情报师，取卡后先核对绿格。':'留房间圣徽，优先留给 D1 和后续换路。'
  if(st.seals.includes('炼金室'))place+=' 炼金实验室先留给内圈，不占便道。'
  if(st.seals.includes('军械库')&&plan.target=='B1'&&!plan.steps.length&&!b.B1&&plan.msg.startsWith('等 B1'))place='缺仓库卡，先预览仓库圣徽能否接 B2 到 B1，确认前不消耗。'
  lock=!plan.tail?'暂不锁便道或旧支线。':!st.lock?'未标记锁，先核对库存。':wait?'放完重截，再核对新链尾。':'开庙前优先核对并锁主链尾 '+plan.tail+'，确认游戏允许再用。'
  if(!st.lock)lock='未确认有锁，别按已保护计算。'
  else if(!plan.progress||wait)lock='先留锁，开庙前复核主线和锁标。'
  else lock+=' 仅保这一格下一次不稳定。'
  up='第一圈先留升阶，等自然升级和房间转化。'
 }
 $('advice').textContent=['放房　'+place,'锁房　'+lock,'升阶　'+up,...($('mode').value=='ring'?['首领　暂不打建筑师和女王。','关庙　即使只换牌也可能损失房间。重截核对消失、变路和降阶。']:[])].join('\n')
}
$('keep').onchange=()=>{$('tier').value='';$('eligible').checked=false;render()}
$('tier').onchange=()=>{$('eligible').checked=false;render()}
$('eligible').onchange=render

$('selected').onchange=()=>{st.selected=+$('selected').value;render()}
