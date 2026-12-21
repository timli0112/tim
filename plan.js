const road='路径',arch='建筑师',keyroom='皇家通道室',unknown='待确认'
const types=['空',road,arch,keyroom,'卫兵','指挥官','军械库','情报师','义肢研究室','手术病房','绯红大厅','献祭祭坛','密封密库','炼金室','奇术师','腐化室','铸造师','魔像工坊','发电机','军团营房','超凡营房','远古圣物密库','敬畏宝库','吉卡尼的密库','其他房间',unknown]
const pairs=['手术病房 义肢研究室','卫兵 指挥官','卫兵 军械库','卫兵 情报师','卫兵 义肢研究室','军械库 炼金室','军械库 铸造师','军械库 军团营房','军团营房 情报师','铸造师 魔像工坊','炼金室 奇术师','奇术师 腐化室','奇术师 献祭祭坛','腐化室 献祭祭坛','指挥官 超凡营房']

const terminal=n=>n==arch||n==keyroom
const spy='情报师',cmd='指挥官',guard='卫兵',lab='义肢研究室'
function link(a,b,d){
 if(!a||!b||[a.name,b.name].includes(unknown))return false
 if(a.name==road)return b.name!='发电机'||!!(a.m>>d&1)
 if(b.name==road)return link(b,a,d^2)
 if(terminal(a.name)||terminal(b.name))return true
 return pairs.includes(a.name+' '+b.name)||pairs.includes(b.name+' '+a.name)
}
function walk(b,root,rooms=false){
 let seen=new Set(),q=b[root]?[root]:[]
 for(let c of q){
  if(seen.has(c)||rooms&&(terminal(b[c].name)||b[c].name==road))continue
  seen.add(c)
  if(terminal(b[c].name))continue
  near(c).forEach((z,i)=>{if(z&&!seen.has(z)&&link(b[c],b[z],i))q.push(z)})
 }
 return seen
}
const reach=b=>walk(b,'E9'),locate=(b,n)=>cells.find(c=>b[c]?.name==n)
function conflict(b,c,o,from){
 let n=o.name,prev=b[from].name,adj=near(c).filter(k=>b[k]),has=t=>adj.some(k=>b[k].name==t)
 if(n==spy||n==guard&&has(spy)){
  for(let k of adj){
   if(!link(o,b[k],near(c).indexOf(k)))continue
   let boss=[...walk(b,k,true)].find(v=>b[v].name==cmd)
   if(boss)return c+' 涉及情报师，同一房间链已有 '+boss+' 指挥官。'
  }
  if(n==spy&&locate(b,spy))return '已有情报师，先核对刺杀影响。'
 }
 if((n==lab&&[guard,'军团营房'].some(has))||([guard,'军团营房'].includes(n)&&has(lab)))return '义肢可能改变营房及连接，暂不自动铺设。'
 if(n=='献祭祭坛'&&locate(b,n))return '已有献祭祭坛。'
 if(prev!=road&&n!=road&&near(from).some(k=>b[k]?.name==n)){
  const upgrades={'卫兵':['军械库'],'军械库':['炼金室','铸造师'],'铸造师':['魔像工坊'],'炼金室':['奇术师'],'腐化室':['奇术师','献祭祭坛'],'军团营房':['军械库']}
  if(upgrades[prev]?.includes(n)&&!(prev=='炼金室'&&n=='奇术师'&&near(from).filter(k=>b[k]?.name==n).length==1))return '重复相邻房间可能不连通。'
 }
 return ''
}
function suggest(state,mode,protect,custom){
 const b=state.board,A=locate(b,arch),R=locate(b,keyroom),start=reach(b),block=c=>protect&&zone(c)
 let cards=state.cards.slice(),reasons=new Set()
 const res=(msg,steps=[],target='')=>({msg,steps,target,start,cards})
 if(b.E9?.name!=road)return res('请核对入口 E9 的路径。')
 if(cells.some(k=>[unknown,'其他房间'].includes(b[k]?.name)))return res('有未确认的房间，先点橙色格或其他房间校正。')
 for(let n of [arch,keyroom,'献祭祭坛'])if(cells.filter(c=>b[c]?.name==n).length>1)return res(n+' 重复，请校正。')
 if(mode=='ring')return firstRing(state,start,cards)
 if(mode=='queen'&&!R&&cards.some(a=>a.name==keyroom)){
  if(cards[state.selected]?.name!=keyroom)return res('请选中皇家通道室并确认高亮卡。')
  let opts=(state.greens||[]).filter(c=>!block(c)&&!b[c])
  return res(opts.length?'先确认选中皇家通道室。候选绿格 '+opts.join('、')+'，未验证两条路线，暂缓放置。':'请选中皇家通道室后截图，需看到游戏绿格。')
 }
 let target=mode=='custom'?custom:mode=='snake'?(!start.has('B2')?'B2':'B1'):mode=='queen'&&R?(start.has(R)?'E1':R):A
 if(!target)return res('请先标出建筑师的位置。')
 if(target==A&&A=='F4')return res('建筑师已在 F4，停止击杀。')
 if(start.has(target))return res(target==A?'推算已通建筑师，进游戏确认连线。击杀后按新位置重算。':'目标已通，核对游戏实际路线。',[],target)
 if(block(target)&&target!=A)return res('目标位于预留区。')
 if(b[target]&&!terminal(b[target].name))return res('目标格已占用且未接通，先核对。')
 const preview=!!state.greens?.length
 if(preview&&(!cards[state.selected]||cards[state.selected].name==unknown))return res('先核对截图中高亮的是第几张牌。')
 if(preview&&state.greens.some(c=>b[c]))return res('绿格与已有房间重叠，请取消悬停重截。')
 if(preview&&cards[state.selected].name=='军械库'){
  let misses=near(target).filter(c=>c&&!b[c]&&!state.greens.includes(c)&&near(c).some(k=>b[k]?.name==guard))
  if(misses.length)reasons.add('仓库在 '+misses.join('、')+' 没有绿框，不从这里接。')
 }
 let steps=[],best=Infinity,count=0,limit=30000
 const allowed=new Set([road,...pairs.flatMap(x=>x.split(' '))])
 function search(){
  let options=cards.map((a,i)=>({...a,i})).filter(o=>allowed.has(o.name)&&!['军团营房','超凡营房'].includes(o.name))
  let depth=Math.min(options.length,6),end=+!!b[target]
  function go(map,from,path,used){
   if(++count>limit||path.length>=depth||path.length>=steps.length&&steps.length||dist(from,target)>depth-path.length+end)return
   let tried=new Set()
   for(let o of options){
    if(preview&&!path.length&&o.i!=state.selected)continue
    let id=o.name+o.m
    if(used.has(o.i)||tried.has(id))continue
    tried.add(id)
    for(let [d,z] of near(from).entries()){
     if(preview&&!path.length&&!state.greens.includes(z))continue
     if(!z||map[z]||block(z)||dist(z,target)>depth-path.length-1+end)continue
     if(o.name==road&&(map[from].name!=road||!(o.m>>(d^2)&1)))continue
     if(!link(map[from],o,d))continue
     if(mode=='snake'&&(z=='A1'||z=='B1'&&o.name!='军械库'))continue
     let reason=conflict(map,z,o,from)
     if(reason){reasons.add(reason);continue}
     if(near(z).some((k,j)=>k&&k!=from&&k!=target&&link(o,map[k],j)))continue
     let next={...map,[z]:o}
     for(let k of [z,from])if(next[k].name==guard&&near(k).some(t=>next[t]?.name==spy))next[k]={name:'军团营房',m:15}
     let list=path.concat({c:z,i:o.i,from})
     let done=z==target||end&&dist(z,target)==1
     if(done){
      let reached=reach(next)
      if(!reached.has(target)||[...start].some(k=>!reached.has(k)))continue
      let score=list.filter(p=>["魔像工坊","铸造师"].includes(cards[p.i].name)).length*2+list.length*100+list.filter(p=>cards[p.i].seal).length*10+list.filter(p=>cards[p.i].name!=road).length
      if(score<best){best=score;steps=list}
     }else go(next,z,list,new Set([...used,o.i]))
    }
   }
  }
  for(let c of [...start].sort((x,y)=>dist(x,target)-dist(y,target)))if(!terminal(b[c].name))go(b,c,[],new Set())
 }
 search()
 if(!steps.length&&!preview&&state.seals?.some(n=>[spy,lab].includes(n))&&count<=limit){
  for(let n of state.seals)if([spy,lab].includes(n))cards.push({name:n,m:15,seal:true})
  search()
 }
 if(!steps.length){
  let why=[...reasons].find(r=>r.includes('绿框'))||[...reasons].find(r=>r.includes('指挥官'))||[...reasons][0]||''
  return res(why+(count>limit?'达到搜索上限。':'')+'本轮未验证出完整路线，不先铺半截。',[],target)
 }
 return res('预计可达 '+target+'。先看游戏绿格，每放一张重新截图。'+(steps.some(s=>cards[s.i].name==spy)?' 注意卫兵转军团及刺杀影响。':''),steps,target)
}


// D1REST construction order, distinct from the finished traversal order.
const storeRoom='军械库',outer='B1 C1 D1 E1 F1 G1 H1 I1 I2 I3 I4 I5 I6 I7 I8 I9 H9 G9 G8'.split(' ')
const pattern=[storeRoom,guard,spy,guard,storeRoom,...Array.from({length:13},(_,i)=>i%2?cmd:guard),storeRoom]
function firstRing(state,start,cards){
 const b=state.board,lit=state.greens||[],selected=state.selected
 let count=0,tail='',future=[]
 const result=(msg,target='',steps=[])=>({start,cards,target,steps,msg,tail,future,progress:count})
 for(let [j,c] of outer.entries()){
  if(!b[c])break
  let n=b[c].name
  if(n!=pattern[j]&&!(n=='军团营房'&&['C1','E1'].includes(c)))return result(c+' 已有'+display(n)+'，这里规划为'+display(pattern[j])+'。保留现状，先核对。',c)
  if(!start.has(c)||j&&!link(b[tail],b[c],near(tail).indexOf(c)))return result(c+' 未连上主线，先核对断点。',c)
  if(j&&near(c).some((k,i)=>k!=tail&&k!=outer[j+1]&&link(b[c],b[k],i)))return result(c+' 已向内侧连出支线，先核对，不把旧房当进度。',c)
  count++;tail=c
 }
 if(count==outer.length)return result('主链已到 G8。留空 H8，核对支线与左侧收尾，再切换建筑师移位。')
 const preview=lit.length>0
 if(preview&&(!cards[selected]||cards[selected].name==unknown||lit.some(c=>b[c])))return result('请核对高亮卡与绿格，取消悬停后重截。')
 let goal=outer[count],from=tail||'B2',need=pattern[count]
 if(!count&&!start.has('B2')){
  const lane='E9 D9 C9 C8 B8 B7 B6 B5 B4 B3 B2'.split(' ')
  if(state.lane=='outer'||(state.lane!='autoRoad'&&b.D9?.name==road)){
   let idx=1
   while(idx<lane.length&&b[lane[idx]]?.name==road&&start.has(lane[idx]))idx++
   from=lane[idx-1];goal=lane[idx];future=lane.slice(idx+1);need=road
   if(b[goal])return {...result('这条便道从 '+from+' 需要续接路径。'+goal+' 当前标为'+display(b[goal].name)+'，不能覆盖。先核对格子，确认是房间就改用已有道路找路。',goal),blockedLane:true}
   let extra=near(goal).filter(k=>k!=from&&b[k])
   if(extra.length&&!cards.some(a=>a.name==road))return result('没有路径卡，保留 '+goal+'。后续注意 '+extra.join('、')+' 回接。',goal)
   if(extra.length)return result('先悬停 '+goal+' 的路径，检查 '+from+' 以外的 '+extra.join('、')+' 是否也接出金线。可能回接或成环，先不落子。',goal)
  }else{
  // Interior roads only. Each new square must have a continuation to B3 → B2.
  if(['B2','B3'].some(c=>b[c]&&b[c].name!=road))return result('B2 或 B3 被其他房间占用。等便道腾空，不动外圈。')
  let q=[...start].filter(c=>b[c].name==road).map(c=>[c]),seen=new Set(q.map(r=>r[0])),route
  for(let path of q){
   let k=path.at(-1)
   if(k=='B2'){route=path;break}
   for(let z of near(k).filter(Boolean).sort((a,b)=>dist(a,'B3')-dist(b,'B3'))){
    if(!/^[B-E][2-8]$/.test(z)||zone(z)||seen.has(z)||b[z]||z=='B2'&&k!='B3'||z=='C2')continue
    if(near(z).some(t=>t!=k&&b[t]))continue
    seen.add(z);q.push([...path,z])
   }
  }
  if(!route)return result('没有找到避开已有房间的 B3 → B2 便道。先等挡路的支线腾空。')
  ;[from,goal,...future]=route;need=road
  }
 }else if(!count&&b.B2?.name!=road)return result('请核对 B2 便道，暂不下仓库。','B2')
 const desc=goal+' '+display(need),direct=near(from).indexOf(goal)
 if(need!=road&&near(goal).some((k,i)=>k!=from&&link({name:need},b[k],i)))return result(desc+' 会与其他房间接通，先等支线腾空。',goal)
 let why=conflict(b,goal,{name:need},from)
 if(why)return result(why+' 暂缓 '+desc+'。',goal)
 if(need!=road&&!link(b[from],{name:need},direct))return result('请核对 '+from+' 的转化状态。',goal)
 const fits=a=>a.name==need&&(need!=road||!!(a.m>>(direct^2)&1))
 let i=cards.findIndex(fits)
 const out=near(goal).indexOf(future[0]||'B1')
 const priority=a=>arrows(a).length+(out>=0&&!(a.m>>out&1)?10:0)
 if(need==road&&i>=0)for(let j=0;j<cards.length;j++)if(fits(cards[j])&&priority(cards[j])<priority(cards[i]))i=j
 if(need==road&&i<0)return result('保留 '+goal+'，不要用房间占便道。等有 '+dirs[direct^2]+' 开口接 '+from+' 的路径。'+(preview?'先取消当前预览。':''),goal)
 if(preview){
  if(!fits(cards[selected]))return result('当前选牌不适合。'+(i>=0?'改选第 '+(i+1)+' 张，核对 '+desc+' 是否亮绿框。':'等 '+desc+' 对应的牌。'),goal)
  if(!lit.includes(goal))return result(goal+' 没亮绿框，这张先不放。',goal)
  i=selected
 }
 if(need==road&&future.length&&out>=0&&!(cards[i].m>>out&1)){
  if(cards.some(a=>fits(a)&&(a.m>>out&1)))return result('先换能从 '+dirs[direct^2]+' 接入、向 '+dirs[out]+' 续接的路径。',goal)
  return result('当前路径能朝 '+from+'，但缺少通向 '+(future[0]||'B1')+' 的 '+dirs[out]+' 开口。保守起见先等牌。',goal)
 }
 if(i<0&&need==spy&&state.seals?.includes(spy))return result('仅在能取卡时用情报师圣徽，拿到后选中核对 D1 绿格。',goal)
 if(i<0)return result('等 '+desc+'。'+(need==road?'需要朝 '+dirs[direct^2]+' 开口的路径。':''),goal)
 return result((preview?'有绿框，仅确认当前牌。':'先选牌，未亮绿框就停。')+'悬停 '+goal+' 看 '+dirs[direct^2]+' 是否接回 '+from+'。'+(future.length?'再看 '+dirs[out]+' 能否续向 '+future[0]+'。':'')+'如多接、意外转房或升阶就停。落子后移开鼠标重截。',goal,[{c:goal,from,i}])
}




