(function (root) {
  'use strict';
  const jars = {
    garlic: ['蒜末','克',[]], vinegar: ['米醋','毫升',[]], soy: ['生抽','毫升',[]],
    water: ['饮用水','毫升',[]], sugar: ['细砂糖','克',[]], chili: ['复合红油','毫升',['?']],
    sesame: ['纯芝麻酱','克',['芝麻']], peanut: ['纯花生酱','克',['花生']],
    shiitakeSauce: ['香菇酱','克',['?']],
    blend: ['芝麻花生混合酱','克',['芝麻','花生']]
  };
  const dishes = {
    cucumber: ['拍黄瓜','crushed','cold'], broccoli: ['焯西兰花','florets','blanch'],
    eggplant: ['蒸茄条','strips','steam']
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  function start(item='cucumber') {
    const [name,cut,method] = dishes[item];
    return {item,cut,method,name,vessel:'bowl',bowls:[{name:'待调的小碗',amounts:{},refs:[]}],
      selected:0, fraction:1, steps:[], refs:[]};
  }
  const current = s => s.bowls[s.selected];
  const key = card => card.id+'@'+card.version;
  function visible(card,preview=false,at=new Date().toLocaleDateString('sv-SE')) {
    return card.status==='draft' ? preview : card.status==='live' && !!card.review?.next && card.review.next>=at;
  }
  function matches(card,s) {
    const m=card.match, a=current(s).amounts;
    return (!m.vessel || m.vessel===s.vessel) && (!m.has_bowl || Object.values(a).some(v=>v>0))
      && (m.items||[]).every(id=>id===s.item)
      && Object.entries(m.cuts||{}).every(([item,values])=>item===s.item&&values.includes(s.cut))
      && Object.entries(m.methods||{}).every(([item,values])=>item===s.item&&values.includes(s.method))
      && (m.seasonings||[]).every(id=>a[id]>0) && (!m.comparison || s.bowls.length===1);
  }
  const mark=(list,ref)=>{if(!list.includes(ref)) list.push(ref);};
  function hazards(amounts,profile=[]) {
    return Object.entries(amounts).filter(([,v])=>v>0).flatMap(([id])=>{
      const jar=jars[id];
      const hits=(jar?.[2]||['?']).filter(a=>profile.includes(a));
      if(hits.length) return [jar[0]+'含'+hits.join('、')];
      if(profile.length && (!jar || jar[2].includes('?'))) return [(jar?.[0]||id)+'配料待核对'];
      return [];
    });
  }
  function apply(card,state,opts={}) {
    if (!visible(card,opts.preview)||!matches(card,state)) throw Error('这条经验暂不适用于当前配方。');
    const s=clone(state), ref=key(card);
    for(const op of card.apply) {
      if(op.optional && opts[op.optional]===false) continue;
      let b=current(s);
      switch(op.type) {
        case 'load_bowl':
          s.bowls=[{name:op.name,amounts:clone(op.amounts),refs:[ref]}];s.selected=0;
          delete s.lastChoice;
          s.steps=s.steps.filter(x=>x.owner!=='base');break;
        case 'set_seasoning':
          if(op.key==='serving_fraction'){s.fraction=op.value;mark(s.refs,ref);break;}
          if(!jars[op.key]) throw Error('未知调料');
          if(op.mode==='split_add') {
            if(s.bowls.length!==1) throw Error('请先留下要沿用的一碗。');
            const other=clone(b);
            for(const id of Object.keys(b.amounts)){
              other.amounts[id]=b.amounts[id]/2; b.amounts[id]-=other.amounts[id];
            }
            s.bowls.push(other);s.selected=1;b=other;
          }
          b.amounts[op.key]=op.mode==='set'?op.value:(b.amounts[op.key]||0)+op.value;
          mark(b.refs,ref);break;
        case 'set_method':
          if(s.item!==op.item || !['cut','method'].includes(op.field)) throw Error('处理对象不匹配');
          s[op.field]=op.value;mark(s.refs,ref);break;
        case 'insert_step':
          s.steps=s.steps.filter(x=>x.key!==op.key);
          s.steps.push({...op,ref,owner:card.apply.some(x=>x.type==='load_bowl')?'base':'dish'});
          break;
        default: throw Error('未知知识卡动作');
      }
    }
    const conflicts=hazards(current(s).amounts,opts.profile);
    if(conflicts.length && card.tier!=='safety') throw Error(conflicts.join('，')+'。请改选原料。');
    return s;
  }
  function provenance(s) {return [...new Set([...s.refs,...s.steps.map(x=>x.ref),...current(s).refs])];}
  function comparison(s) {
    if(s.bowls.length!==2) return '';
    const [left,right]=s.bowls.map(b=>b.amounts);
    const differences=[];
    for(const id of new Set([...Object.keys(left),...Object.keys(right)])) {
      const delta=(right[id]||0)-(left[id]||0);
      if(delta) differences.push(jars[id][0]+(delta>0?'多':'少')+Number(Math.abs(delta).toFixed(3))+jars[id][1]);
    }
    return differences.length?'右碗比左碗的'+differences.join('，')+'。':'两碗的用量相同。';
  }
  function snapshot(s,profile=[]) {
    const b=current(s), issues=hazards(b.amounts,profile);
    if(issues.length || !Object.values(b.amounts).some(v=>v>0)) throw Error(issues.join('，')||'请先调好一碗汁。');
    const prepared={};
    for(const bowl of s.bowls) for(const [id,value] of Object.entries(bowl.amounts)) prepared[id]=(prepared[id]||0)+value;
    return {name:s.name,item:s.item,bowl:clone(b),prepared,comparison:comparison(s)||s.lastChoice?.comparison||'',choice:s.bowls.length===2?['左碗','右碗'][s.selected]:s.lastChoice?.choice||null,fraction:s.fraction,steps:clone(s.steps),
      refs:provenance(s),used:Object.fromEntries(Object.entries(b.amounts).map(([k,v])=>[k,+(v*s.fraction).toFixed(3)]))};
  }
  const api={jars,dishes,start,current,key,matches,visible,hazards,apply,provenance,snapshot,comparison,clone};
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.KitchenKB=api;
})(globalThis);
