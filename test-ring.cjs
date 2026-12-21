const fs=require('node:fs'),vm=require('node:vm')
const src=['engine.js','plan.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')
vm.runInNewContext(src+'\n('+test.toString()+')()', {assert:require('node:assert/strict'),display:n=>n,arrows:a=>a.m.toString(2).replaceAll('0','')})
function test(){

 const card=(name,m=15)=>({name,m}),b={E3:card(arch)},st={board:b,greens:[],cards:[card(road),card(storeRoom),card(road,10)]}
 for(let c of ['E9','E8','E7','F7'])b[c]=card(road)
 b.D8=card('绯红大厅');b.D9=card('密封密库')
 const run=()=>firstRing(st,reach(b),st.cards)
 st.selected=2;st.greens=['F6'];assert.equal(run().steps.length,0)
 st.greens=['E6'];assert.equal(run().steps[0].i,2)
 st.greens=[]
 for(let c of 'E6 D6 C6 B6 B5 B4 B3 B2'.split(' ')){
  let s=run().steps[0];assert.equal(s.c,c);b[c]=st.cards[s.i];st.cards=[card(road)]
 }
 for(let [i,c] of outer.entries()){
  st.cards=[card(pattern[i])]
  if(c=='D1'){b.G8=card(spy);assert.equal(run().steps.length,0);delete b.G8}
  assert.equal(run().steps[0].c,c);b[c]=card(pattern[i])
  if(c=='D1')b.C1=card('军团营房')
  if(c=='E1')b.E1=card('军团营房')
 }
 assert.equal(run().progress,19);assert.equal(run().steps.length,0)
 assert.match(conflict({F2:card(guard),G2:card(storeRoom),H2:card(guard),H3:card(cmd)},'E2',card(spy),'F2'),/H3/)
}


