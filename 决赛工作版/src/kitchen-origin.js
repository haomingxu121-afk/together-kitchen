// v31：知乎原文做法。服务端（/api/zhihu/import）和前端（导入弹窗、菜谱）共用同一份规则。
// 原则：步骤以原文为准，逐字摘出来；看山只做「补充」，并且标明是补充。
// 1. extract(text)        按原文的「1、」「2.」「第3步」编号切出步骤，逐字保留，不改写。
// 2. verify(steps, text)  模型整理的步骤必须带一句原文依据（quote），依据要真的出现在原文里，步骤里的数字也要在原文出现过。
// 3. techniques(text)     认出原文用到的关键技法（炒糖色、豆瓣酱炒红油……），给出口味归类和看山的补充提醒。
// 4. clean(raw)           存档前清洗，只留白名单字段。
(() => {
'use strict';
const norm = s => String(s || '').replace(/\[图片\]|\[视频\]/g, '').replace(/[\s，。、；：！？,.!?;:“”"'‘’（）()【】\[\]·…—-]/g, '');
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const MARK = /(^|[\s。！？；：!?;·|])(?:第\s*)?(\d{1,2}|[一二三四五六七八九十]{1,3})\s*(?:[、:：)）]|[.．](?!\d)|步\s*[：:，,]?)\s*/g;
function stepNumber(value) {
  if (/^\d+$/.test(value)) return Number(value);
  const digits='零一二三四五六七八九', tens=value.indexOf('十');
  if (tens<0) return digits.indexOf(value);
  const [first,last]=value.split('十');
  return (first?digits.indexOf(first):1)*10+(last?digits.indexOf(last):0);
}

const webLink = /https?:\/\/[^\s"'<>【】，。；！？（）()[\]]+/gi;
const creditLine = /^[ \t]*(?:作者[：:][^\n]*|链接[：:][^\n]*https?:\/\/[^\n]*|来源[：:][ \t]*知乎[ \t]*|著作权归作者所有[^\n]*|商业转载请联系作者获得授权[^\n]*|非商业转载请注明出处[^\n]*)$/gm;
function sourceLayout(input) {
  // Read copied markup as text only. Image URLs and attributes are never recipe evidence.
  const markup=String(input||'').slice(0,96000).replace(/\r\n?/g,'\n')
    .replace(/<!--[\s\S]*?-->|<!doctype\s+html[^>]*>/gi,'')
    .replace(/\\?&lt;(\/?[a-z][\w:-]*\b(?:(?!&gt;)[^<>])*)\\?&gt;/gi,(_,tag)=>'<'+tag.replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'")+'>')
    .replace(/\\?<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
    .replace(/\\?<(\/?)([a-z][\w:-]*)\b((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi,(_,closing,tag,attrs)=>{
      if (!closing && tag.toLowerCase()==='a') {
        const href=attrs.match(/(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const url=href && zhihuLink((href[1]||href[2]||href[3]||'').replace(/\\([:./?#=&_-])/g,'$1').replace(/&amp;/g,'&'));
        if (url) return ' '+url+' ';
      }
      return /^(?:img|br|hr|p|div|li|figure|figcaption|h[1-6]|blockquote|section)$/i.test(tag)?'\n':'';
    })
    .replace(/\[图片\]/g,'\n').replace(/&nbsp;|&#160;/gi,' ');
  return methodLayout(markup).slice(0,12000)
    .replace(/https?\\?:\/\/[^\s<>【】，。；！？（）()[\]]+/gi, link=>link.replace(/\\([:./?#=&_-])/g,'$1'))
    .replace(/\\[ \t]*(?=\n|$)/g,'')
    .replace(/\\[ \t]+(?=(?:作者|链接|来源)[：:]|著作权归作者所有)/g,'\n')
    .replace(/(?:^|[ \t]+)(作者[：:][ \t]*[^\n：:]{1,40}?)[ \t]+(?=链接[：:][ \t]*\[?https?:\/\/)/gm,'\n$1\n')
    .replace(/(来源[：:][ \t]*知乎)[ \t]+(?=著作权归作者所有)/g,'$1\n')
    .replace(/((?:著作权归作者所有|商业转载请联系作者获得授权|非商业转载请注明出处)[。！.!])[ \t]*(?=\S)/g,'$1\n')
    .replace(/(?:^|[ \t]+)(-{3,}|\*{3,}|_{3,})[ \t]+(#{1,6}[ \t]+[\u3400-\u9fff]{2,24})(?=[ \t\n]|$)[ \t]*/gm,'\n$1\n$2\n');
}
function zhihuLink(value) {
  for (const token of value.match(webLink) || []) {
    try {
      const url = new URL(token.replace(/[.,]+$/, ''));
      if (!/(^|\.)zhihu\.com$/i.test(url.hostname) || url.username || url.password || url.port) continue;
      url.protocol = 'https:';
      return url.href;
    } catch { /* 忽略不完整的分享链接。 */ }
  }
  return '';
}

// 只信任与知乎分享尾签连在一起的标题。保留用户明确粘贴的编号步骤。
function shareText(input) {
  const pasted=sourceLayout(input);
  const attribution=pasted.match(/^[ \t]*作者[：:][ \t]*([^\n]+)/m)?.[1].trim();
  const cited=pasted.match(/^[ \t]*链接[：:]([^\n]*)/m)?.[1] || '';
  const url=zhihuLink(cited) || zhihuLink(pasted);
  const raw=pasted.replace(creditLine,'');
  const stripURL=s=>s.replace(/\[([^\]\n]*)\]\(https?:\/\/[^)\n]+\)/gi,'$1')
    .replace(/(https?:\/\/[^\s<>]+)[ \t]+(?:原回答|原文链接|查看原文|知乎原文|原文)(?=\s*$)/gi,'$1')
    .replace(webLink,' ').trim();
  const signature=/\s+[-—–]\s*([^-—–\n]{1,36}?)的(?:文章|回答|想法|视频)\s*[-—–]\s*知乎/;
  const hit=signature.exec(raw);
  const author=clip(attribution||hit?.[1],40);
  if(!hit)return {title:'',body:stripURL(raw),author,url};
  const prefix=stripURL(raw.slice(0,hit.index));
  const line=prefix.split(/[\n：:。；！]/).filter(x=>x.trim()).at(-1)||'';
  const title=line.replace(/^[\s「“《"【]+|[\s」”》"】]+$/g,'').trim();
  const before=prefix.slice(0,prefix.lastIndexOf(line)).trim();
  const hasSteps=extract(before).steps.length>0;
  const after=stripURL(raw.slice(hit.index+hit[0].length));
  const bodyBefore = splitDishes(before).length ? before : hasSteps ? before.slice(before.search(/(?:第\s*)?(?:\d{1,2}|[一二三四五六七八九十]{1,3})\s*(?:步|[、.．:：)）])/)) : '';
  return {title:title.slice(0,100),body:[bodyBefore,after].filter(Boolean).join('\n'),author,url};
}

// 只把能指回原文的标题当作菜名。编号也可能是步骤，食材罗列本身不是菜单。
const dishPrefix = /^(?:第\s*[一二三四五六七八九十百零两\d]+\s*(?:道(?:菜(?:品)?)?|款|种)|(?:菜谱|菜品|菜名|食谱)\s*[一二三四五六七八九十\d]*)\s*[：:、.．|｜-]?\s*/;
const ordinal = /^(?:[（(][一二三四五六七八九十\d]+[）)]|[一二三四五六七八九十\d]{1,3}\s*[、.．)）]|[①②③④⑤⑥⑦⑧⑨⑩])\s*/;
const generic = /^(?:将|把|取|先|接着|然后|最后|准备|第.步|做法|步骤|原料|食材|材料|用料|配料|调料|锅中|锅里|起锅|热锅|倒入|放入|加入|下入|大火|小火|中火|搅拌|翻炒|做一道)|(?:切成|洗净|去皮|切块|切片|切丝|切段|打散|焯水|备用|盛出|入锅|出锅|炒至|炒熟|炒匀|煮熟|收汁|装盘|怎么|如何|教程|做法|分钟|即可|调味|适量|合集|推荐|分享|喜欢|是一道|很好吃)/;
const instruction = /^(?:加|放|倒|撒|铺|淋|挤|拌匀|炒出|留底油|翻面|倒油|爆香|捞出|烧开|煮开)|(?:炒|煎|烤|炖|蒸|煮|焖|炸|拌)(?:软|好|熟|匀|香|散|透|开|黄|酥|脆)(?:后|$)|(?:至|搅匀|加热|腌制|腌好|下锅|沥干|去籽|去核|去壳|泡发|改刀|打碎|切(?:滚刀|薄|厚|小|大|细|丁)|炒糖色|炒出糖色|[两\d]面金黄)/;
const foodWord = /炒|蒸|炖|煎|烤|煲|焖|烧|拌|烩|焗|酿|卤|炸|糖醋|蒜蓉|鱼香|麻婆|宫保|干锅|干煸|地三鲜|蚂蚁上树|佛跳墙|狮子头|可乐鸡|锅包肉|回锅肉|白灼|白切|酸辣|椒盐|葱油|沙拉|布丁|蛋糕|曲奇|冰淇淋|[汤羹粥饭面饼挞茶饮汁]$/;
const dishSeasoning=/^(?:孜然|黑胡椒|黑椒|椒盐|五香|咖喱|葱香|蒜香|酱香|香辣|麻辣|酸辣|糖醋|葱油|蒜蓉)(.+)$/;
const commonFoods = /西红柿|番茄|洋芋|土豆|牛腩|牛肉|排骨|猪肉|肉沫|肉末|肉丝|肉片|鸡蛋|皮蛋|鸡翅|鸡丁|鸡胸肉|鸡肉|豆腐|青椒|甜椒|虾仁|虾皮|豆角|四季豆|洋葱|胡萝卜|西兰花|包菜|白菜|青菜|茄子|蘑菇|香菇|西葫芦|木耳|菠菜|黄瓜|丝瓜|冬瓜/g;
const methodTitle=/^[^\p{L}\p{N}]*(?:做法|制作方法|制作步骤|烹饪步骤|操作步骤)[^\p{L}\p{N}]*$/u;
const cookingAction=/切|打散|拌匀|搅匀|搅拌|热锅|洗净|焯水|捞出|盛出|装盘|收汁|倒入|倒出|倒回|下入|放入|加入|撒上|淋上|翻面|爆香|翻炒|翻拌|[蒸煮煎炒炖焖炸烤](?:至|到|熟|软|香|匀|透|[\s\d一二三四五六七八九十半])|[大中小]火(?:慢)?[蒸煮煎炒炖焖炸烤]/;
function methodLayout(text) {
  return text.replace(/([^\p{L}\p{N}\p{P}\s]*)(?:做法|制作方法|制作步骤|烹饪步骤|操作步骤)[ \t]*([↓：:]+)[ \t]*/gu,(marker,icon,end,at,body)=>{
    if (!icon && !end.includes('↓') && at && !/\s/.test(body[at-1])) return marker;
    return (at && body[at-1]!=='\n'?'\n':'')+marker.trimEnd()+(body[at+marker.length]==='\n'?'':'\n');
  });
}
function sectionText(value) {
  return value.trim().replace(/(?:^|\n)[ \t]*(?:-{3,}|\*{3,}|_{3,})$/, '').trimEnd();
}
// 首道菜可能从操作段开始。没有食材表时，须有下一道的明确边界和连续操作作为依据。
function untitledDish(prefix, ingredients, explicitNext) {
  const text=sectionText(prefix);
  const layout=methodLayout(text);
  const list=/^[ \t]*(?:主要食材|主料|食材|用料|原料|材料)[ \t]*[：:][ \t]*([^\n]+)/m.exec(layout);
  const paragraphs=!list ? methodParagraphs(layout,explicitNext) : [];
  if (!list && !paragraphs.length) return null;
  const operations=paragraphs.map(step=>step.text).join('\n');
  const mentioned=[...new Set([...(operations.match(commonFoods)||[]),...ingredients.filter(name=>operations.includes(name))])];
  const foods=mentioned.filter(name=>!mentioned.some(other=>other!==name && other.includes(name)));
  const first=list ? list[1].split(/[、,，；;。]/)[0] : operations;
  const food=list ? ingredients.filter(x=>first.includes(x)).sort((a,b)=>b.length-a.length)[0] || first.match(commonFoods)?.[0]
                  : foods.sort((a,b)=>operations.indexOf(a)-operations.indexOf(b))[0];
  if (!food) return null;
  const body=list ? layout.slice(list.index+list[0].length) : layout;
  if (paragraphs.some(step=>step.text.includes('炒'))) {
    const protein=foods.find(name=>/蛋$|肉$|肉丝$|肉片$|鸡丁$|虾仁$/.test(name));
    if (foods.length===2 && protein) {
      return {name:foods.find(name=>name!==protein)+'炒'+protein,text,inferredName:true};
    }
  }
  // 没有配料表时，只用操作中明确加进唯一主料的调味来暂拟菜名。
  if (foods.length===1) {
    const seasoning=operations.match(/(?:撒上?|加入|拌入|放入|裹上)(?:少许|适量)?(?:的)?(孜然|椒盐|黑胡椒|咖喱)/)?.[1];
    if (seasoning) return {name:seasoning+food,text,inferredName:true};
  }
  // 配料表和操作都提到了同一主味时，可以为无标题的首道菜起一个可核对的暂名。
  if (list && body.includes(food) && methodParagraphs(layout).length) {
    const flavor=(list[1].match(/孜然|黑胡椒|椒盐/g)||[]).find(word=>body.includes(word));
    if (flavor) return {name:flavor+food,text,inferredName:true};
  }
  for (const clause of body.split(/[。！？；，,\n]/)) {
    const at=clause.indexOf(food);
    if (at<0) continue;
    const after=clause.slice(at+food.length).match(/^(?:块|片|丁|丝|段)?(?:用|以)?(?:大火|中小火|中火|小火)?([煎炒蒸烤炖焖煮炸拌])/);
    const before=clause.slice(0,at).match(/([煎炒蒸烤炖焖煮炸拌])(?:熟|透|香)?(?:嫩|老)?$/);
    const method=after?.[1]||before?.[1];
    if (method) return {name:method+food,text,inferredName:true};
  }
  const lines=body.trim().split('\n');
  if (methodTitle.test(lines[0]) && lines.slice(1).some(s=>s.includes(food) && cookingAction.test(s))) {
    return {name:food,text,inferredName:true};
  }
  return null;
}
function splitDishes(input, {catalog=[], excerpt=false} = {}) {
  let text = sourceLayout(input).replace(creditLine,'');
  if (!text.trim()) return [];
  const ingredients = Array.isArray(catalog) ? catalog.map(x=>x?.name).filter(Boolean) : [];
  const foodEnding=name=>(name.match(commonFoods)||[]).concat(ingredients).some(food=>name.endsWith(food));
  const plausible = (name, labelled, explicit=false) => {
    if (!/^[\u3400-\u9fffA-Za-z0-9· ]{2,24}$/.test(name) || generic.test(name) || instruction.test(name)) return false;
    if (!explicit && /^(?:口感|肉质)|(?:开胃|解馋|下饭|浓郁|适口|清爽|微辣|微咸|可口|滑嫩|爽脆|老少皆宜)$/.test(name)) return false;
    const foods=name.match(commonFoods)||[];
    if (!explicit && (foods.includes(name) || ingredients.includes(name))) return false;
    const prepared=name.match(/^(?:手撕|手拍|拍)(.+)$/)?.[1];
    if (prepared && (foods.includes(prepared) || ingredients.includes(prepared))) return true;
    const seasoned=dishSeasoning.exec(name)?.[1];
    if (seasoned) {
      if (/(?:调料|香料|调味料|料粉|酱汁|料汁|撒上|翻拌|拌匀|均匀|备用|少许|适量)/.test(seasoned)) return false;
      if (foods.includes(seasoned) || ingredients.includes(seasoned)) return true;
    }
    if (explicit || foodWord.test(name)) return true;
    const mentioned=[...new Set([...foods,...ingredients.filter(x=>name.includes(x))])];
    const distinct=mentioned.filter(food=>!mentioned.some(other=>other!==food && other.includes(food)));
    return distinct.length>1 || labelled && (distinct.length>0 || /肉|虾|蛋|鱼|鸡|鸭|腐|菇|瓜|茄|豆|笋|藕|菜|排骨/.test(name));
  };
  // A phone may flatten the copied paragraphs into spaces and leave a bare
  // next title at the very end. Only split off a plausible food-bearing title.
  text=text.replace(/([。！？])[ \t]*([\u3400-\u9fff]{2,16})[ \t]*$/, (match,end,name)=>
    plausible(name,false) && (name.match(commonFoods)||ingredients.some(food=>name.includes(food)))
      ? end+'\n'+name : match);
  // A copied title can precede a tasting note without a second ingredient list.
  // Require an independently recognizable dish and a separate descriptive phrase.
  text=text.replace(/(^|[。！？；\n])[ \t]*([\u3400-\u9fff]{2,16})[ \t]+(?=干香|焦香|鲜香|鲜咸|咸鲜|咸香|酸甜|酸辣|香嫩|香酥|酥脆|软糯|爽脆|微辣|清爽|口感|肉质|外酥)/g,
    (match,boundary,name)=>plausible(name,false) && (name.match(commonFoods)||ingredients.some(food=>name.includes(food)))
      ? boundary+'\n'+name+'\n' : match);
  // A recipe can start with a title glued to arbitrary prose. Look ahead to its
  // own ingredient list and method heading, then locate a food-backed title prefix.
  const recipeIntro=/(^|[。！？；\n])[ \t]*([^。！？；\n]{2,128}?)([。！？]?\s*)(?=(?:主要食材|食材|主料|用料|原料|材料)[：:]([^\n]{1,180})\n\s*([^\n]{1,32}))/g;
  text=text.replace(/([。！？；])[ \t]*(?=#{1,6}[ \t]+\S)/g,'$1\n');
  const repeatedRecipes=[...text.matchAll(recipeIntro)].filter(match=>methodTitle.test(match[5].trim())).length>1;
  const provisional=new Set();
  text=text.replace(recipeIntro,(match,boundary,intro,gap,list,method,at,body)=>{
    if (!methodTitle.test(method.trim())) return match;
    const rawFoods=list.split(/[、,，；;]/).map(word=>word.trim().replace(/\s*(?:\d+(?:\.\d+)?|[一二两三四五六七八九十半]+)\s*(?:克|千克|斤|个|根|块|颗|g|kg)$/i,'')).filter(Boolean);
    const endings=[...rawFoods,...(list.match(commonFoods)||[]),...ingredients.filter(word=>list.includes(word)),
      ...rawFoods.map(word=>word.match(/[肉鱼虾蛋]$/)?.[0]).filter(Boolean)];
    const lead=intro.match(/^[\u3400-\u9fff]{2,24}/)?.[0]||'';
    for(let i=2;i<=lead.length;i++){
      const name=lead.slice(0,i);
      if (!endings.some(food=>name.endsWith(food)) || !plausible(name,false)) continue;
      // Keep common cut suffixes and a second ingredient joined by a cooking verb.
      const tail=lead.slice(i);
      if (/^[片丝块丁段]/.test(tail)) i++;
      else if (/^[炒炖煮蒸烧拌配]/.test(tail) && endings.some(food=>tail.startsWith(tail[0]+food))) continue;
      return boundary+'\n'+lead.slice(0,i)+'\n'+intro.slice(i)+gap;
    }
    // Without a recoverable name, separate repeated recipes by their stated
    // main ingredient. Never invent a title from a mixing or cooking instruction.
    const main=rawFoods[0];
    if (repeatedRecipes && /^[\u3400-\u9fff]{2,8}$/.test(main||'') &&
        !cookingAction.test(intro) && !generic.test(intro) && !instruction.test(intro) &&
        !/(?:酱汁|料汁|腌料|馅料|面皮)/.test(intro)){
      const previous=body.slice(0,at).trimEnd().split('\n').at(-1)||'';
      const previousName=previous.trim().replace(/^#{1,6}\s*|^【|】$/g,'').replace(dishPrefix,'').replace(ordinal,'');
      if (boundary==='\n' && plausible(previousName,true)) return match;
      provisional.add(main);
      return boundary+'\n菜名：'+main+'\n'+intro+gap;
    }
    return match;
  });
  // Both pasted answers and API excerpts can join a heading to its tasting note.
  // Recover a boundary only immediately before a description with its own ingredient list.
  text=text.replace(/(^|[。！？；\n])[ \t]*([\u3400-\u9fff]{2,16}?)(鲜咸|咸鲜|咸香|酸甜|酸辣|麻辣|清爽|鲜香|香嫩|外酥|软糯|鲜嫩|香辣|干香|酥脆|脆爽|爽脆|焦香|口感|肉质)(?=[^。！？\n]{0,75}[。！？]?\s*(?:主要食材|食材|主料|用料|原料|材料)[：:])/g,
    (match,boundary,name,taste)=>plausible(name,false) && (foodEnding(name) || /[肉蛋鱼虾菇瓜茄豆笋藕饼羹汤饭面]$/.test(name))
      ? boundary+'\n'+name+'\n'+taste : match);
  // 平台有时折叠换行；只在明确的菜标题处恢复段落，保留步骤编号。
  const boundary=/\n|[^\n](?=第[一二三四五六七八九十\d]+道(?:菜)?[：:、.．\s]|【[^【】\n]{2,24}】|[①②③④⑤⑥⑦⑧⑨⑩])|[。；;！？\s](?=(?:[一二三四五六七八九十]{1,3}|\d{1,2})[、.．](?!\d))/g;
  const offsets=[0,...Array.from(text.matchAll(boundary),m=>m.index+1),text.length];
  const sections = [], menu = [];
  const numberedRuns=new Map();
  let active;
  function finish(at) {
    if (active) {
      const section={name:active.name,text:sectionText(text.slice(active.start,at))};
      if(active.provisional)section.inferredName=true;
      sections.push(section);
      active=null;
    }
  }
  for (let i=0;i<offsets.length-1;i++) {
    const start=offsets[i],end=offsets[i+1],line=text.slice(start,end);
    const trimmed = line.trim();
    const inlineMenu = trimmed.match(/^(?:(?:今天|今日|今晚|本周|推荐|家常|分享)(?:的)?)?(?:菜单|菜名|菜谱|菜品|这几道菜|有以下几道菜|这篇(?:提到|介绍)的菜)[：:]\s*(.+)$/);
    const list = inlineMenu?.[1] || trimmed;
    if (inlineMenu ? /[、，,；;和与]|以及/.test(list) : list.includes('、')) {
      const names = list.replace(/[。！!]+$/, '').split(inlineMenu ? /\s*(?:[、，,；;]|以及|和|与)\s*/ : /\s*[、，,；;]\s*/);
      if (names.length > 1 && names.every(x=>plausible(x,!!inlineMenu))) { menu.push(...names); finish(start); continue; }
    }
    const stripped = trimmed.replace(/^#{1,6}\s*|^[-*•]\s+/,'').replace(/^\*\*|\*\*$/g,'');
    const head = stripped.replace(dishPrefix,'').replace(ordinal,'').trim();
    const bracket = head.match(/^[【《「](.{2,24}?)[】》」]\s*[：:—-]?\s*(.*)$/);
    const colon = head.match(/^([^：:\n]{2,26})[：:]\s*(.*)$/);
    const name = (bracket?.[1] || colon?.[1] || head).replace(/\*\*/g,'').replace(/[。！!]+$/,'').trim();
    // 数字同时用于步骤，不能只因某个编号短句含有目录食材就判为菜名。
    const labelled = stripped !== trimmed || !!bracket || !!colon;
    let heading=plausible(name,labelled,dishPrefix.test(stripped));
    if (!labelled && /[。！？!]$/.test(stripped) && !foodEnding(name) && !name.match(commonFoods) &&
        !ingredients.some(food=>name.includes(food))) heading=false;
    // “手撕包菜” can also be an instruction inside a stir-fry that already lists cabbage.
    const handPrep=heading && !labelled && stripped===name && /^(?:手撕|手拍|拍)(.+)$/.exec(name);
    if (handPrep) {
      const prior=methodLayout(text.slice(active?.start||0,start));
      const listed=prior.match(/(?:^|\n)\s*(?:主要食材|主料|食材|用料|原料|材料)\s*[：:]([^\n。；]+)/);
      const startsRecipe=/^\s*(?:[^\n。！？]{1,128}[。！？]?\s*\n\s*)?(?:主要食材|主料|食材|用料|原料|材料)\s*[：:]/.test(text.slice(end));
      if (listed?.[1].includes(handPrep[1]) && !startsRecipe) heading=false;
    }
    const ordinalToken=stripped.match(ordinal)?.[0].trim();
    if (ordinalToken && !labelled) {
      const digits=ordinalToken.match(/\d+|[一二三四五六七八九十]+|[①②③④⑤⑥⑦⑧⑨⑩]/)[0];
      const circled='①②③④⑤⑥⑦⑧⑨⑩'.indexOf(digits);
      const family=circled>=0?'circled':/^\d/.test(digits)?'arabic':'chinese';
      const n=circled>=0?circled+1:stepNumber(digits);
      const previous=numberedRuns.get(family);
      // 单菜的动作序列中，后面的一句即使恰好含有两个食材，也不新开一道菜。
      // 外层已出现菜名时，仍能在其内层步骤结束后接回下一个菜名。
      const continuing=previous?.steps && n>previous.n && n!==(previous.outer||0)+1;
      if (continuing) heading=false;
      numberedRuns.set(family,{n,outer:heading?n:previous?.outer,steps:!!continuing || !heading && (instruction.test(name)||generic.test(name))});
    } else if (heading) numberedRuns.clear();
    if (heading) {
      if (!active && !sections.length && !menu.length) {
        const prefix=text.slice(0,start);
        const namedDish=(foodEnding(name) || foodEnding(name.replace(/[丝片块丁段]$/,''))) &&
          (dishSeasoning.test(name) || foodWord.test(name) || handPrep && !prefix.includes(handPrep[1]));
        const explicitNext=namedDish || /^#{1,6}\s/.test(trimmed) || !!bracket || dishPrefix.test(stripped) || /(?:^|\n)\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(prefix);
        const inferred=untitledDish(prefix,ingredients,explicitNext);
        if (inferred) sections.push(inferred);
      }
      finish(start);
      const rest = bracket?.[2] || colon?.[2];
      active = {name,start:rest ? start+line.lastIndexOf(rest) : end,provisional:provisional.has(name)&&trimmed==='菜名：'+name};
    }
  }
  finish(text.length);
  const rows = new Map(menu.map(name=>[name,{name,text:''}]));
  for (const section of sections) {
    const previous=rows.get(section.name);
    if (!previous || (!previous.text && section.text) || (previous.text && section.text &&
      (fromText(section.text,{allowUntitledSteps:section.inferredName})?.steps.length||0)>
      (fromText(previous.text,{allowUntitledSteps:previous.inferredName})?.steps.length||0))) rows.set(section.name,section);
  }
  return rows.size > 1 || excerpt ? [...rows.values()].slice(0,32) : [];
}
// 一段话最多留 120 字，尽量断在句号上
function trimBody(body) {
  const t = clip(String(body).replace(/\[图片\]|\[视频\]/g, ''), 400);
  if (t.length <= 120) return t;
  const cut = Math.max(...['。', '！', '；'].map(p => t.lastIndexOf(p, 120)));
  return cut > 30 ? t.slice(0, cut + 1) : t.slice(0, 120) + '…';
}
function extract(text) {
  const t = String(text || '').replace(/\r/g, '').replace(/\n+/g, ' ');
  const marks = []; let m;
  MARK.lastIndex = 0;
  while ((m = MARK.exec(t))) marks.push({ n: stepNumber(m[2]), start: m.index + m[1].length, at: m.index + m[0].length });
  // 稀疏摘要可能只显示第 2、4 步。保留其原编号，避免把缺失的步骤拼到前一步。
  let best = [], cur = [];
  for (const k of marks) {
    if (k.n < 1) continue;
    if (!cur.length || k.n <= cur.at(-1).n) cur = [];
    cur.push(k);
    if (cur.length > best.length) best = [...cur];
  }
  if (best.length < 2) return { steps: [], seen: [], partial: false };
  const steps = best.map((k, i) => {
    const end = best[i+1] || marks.find(next => next.start > k.start);
    const raw = t.slice(k.at, end ? end.start : t.length).replace(/[\s·|]+$/, '').trim();
    const body = trimBody(raw);
    const first = body.split(/[，,。]/)[0];
    const title = first.length >= 2 && first.length <= 8 && first.length < body.replace(/[。！]$/, '').length && !/\d/.test(first) ? first : '';
    const rest = title ? body.slice(first.length).replace(/^[，,。\s]+/, '') : body;
    return { n: k.n, title: title || '第 ' + k.n + ' 步', text: rest || body, quote: clip(raw, 200) };
  }).filter(s => norm(s.text).length >= 2);
  const tail = t.slice(best.at(-1).at).trim();
  const partial = best.length !== steps.length || best[0].n !== 1 || best.some((step,i)=>i && step.n !== best[i-1].n + 1) || steps.some(step=>step.quote.length > 120) || !/[。！!？?]\s*$/.test(tail) || /…\s*$/.test(t.trim());
  return { steps, seen: best.map(k => k.n), partial };
}
// 模型整理的步骤：依据句必须逐字出现在原文里；数字必须在原文出现过
function verify(steps, text) {
  const body = clip(text, 12000);
  const quantity = /(?:\d+(?:[.．]\d+)?|[零〇一二两三四五六七八九十百千半]+)\s*(?:摄氏度|分钟|小时|秒钟|毫升|公斤|千克|毫克|克|升|度|秒|勺|匙|片|个|块|次|成|份|撮|%|℃|°[CF]|[gGmMlL]+)?/g;
  const amounts = value => (value.match(quantity) || []).map(m=>m.replace(/\s/g,''));
  const out = [];
  for (const s of Array.isArray(steps) ? steps : []) {
    const quote = clip(s?.quote, 200), said = clip(s?.text, 120);
    if (norm(quote).length < 4 || !body.includes(quote) || !said) continue;
    const confirmed = new Set(amounts(quote));
    if (amounts(said).some(value=>!confirmed.has(value))) continue;
    const label = clip(s?.title, 8);
    const technique = techniques(quote).some(t => t.name === label);
    const title = label && (quote.includes(label) || technique) ? label : '第 ' + (out.length + 1) + ' 步';
    // 呈现可定位到原文的依据句。模型只负责选句和分步。
    out.push({ n: out.length + 1, title, text: trimBody(quote), quote });
    if (out.length >= 12) break;
  }
  return out;
}
// 技法表：原文出现这些说法时，口味怎么归类、看山补充一句什么。补充的话是看山的经验，界面上会标出来。
const TECH = [
  { name: '炒糖色', re: /炒糖色|炒出糖色|糖色/, flavor: '红烧', tip: '糖色炒到琥珀色、冒细密小泡就下肉；颜色发黑会发苦。' },
  { name: '冰糖上色', re: /冰糖/, flavor: '红烧', tip: '' },
  { name: '老抽上色', re: /老抽/, flavor: '红烧', tip: '老抽主要上色，咸味靠生抽和盐，别一次放多。' },
  { name: '豆瓣酱炒红油', re: /豆瓣酱|郫县/, flavor: '香辣', tip: '豆瓣酱小火炒出红油再下主料，火大了会糊。' },
  { name: '焯水', re: /焯水|焯一下|冷水下锅|撇去浮沫|撇掉浮沫/, flavor: '', tip: '肉冷水下锅焯，水开后撇净浮沫再捞出。' },
  { name: '过油', re: /过油|炸至|炸一下/, flavor: '', tip: '油温六成热左右再下锅，分批放，油温不会一下掉太多。' },
  { name: '勾芡', re: /勾芡|水淀粉/, flavor: '', tip: '水淀粉沿锅边淋入，边淋边推，稠了就停。' },
  { name: '收汁', re: /收汁/, flavor: '', tip: '大火收汁时不停翻动，防止粘锅。' },
  { name: '清蒸', re: /清蒸/, flavor: '清蒸', tip: '' },
  { name: '糖醋', re: /糖醋/, flavor: '酸甜', tip: '' },
  { name: '蒜蓉', re: /蒜蓉/, flavor: '蒜香', tip: '' }
];
const FLAVORS = ['红烧', '酱香', '清炖', '清蒸', '香辣', '酸辣', '酸甜', '蒜香', '家常'];
const KINDS = ['炖菜', '汤', '炒菜', '凉菜', '蒸菜', '烧菜', '煎炸', '其他'];
function techniques(text) {
  const t = String(text || ''), found = [];
  for (const k of TECH) {
    const m = t.match(k.re);
    if (m && !found.some(x => x.name === k.name)) found.push({ name: k.name, tip: k.tip, flavor: k.flavor, said: m[0] });
  }
  return found;
}
function flavorOf(text, techs = techniques(text)) {
  const f = techs.map(x => x.flavor).find(Boolean);
  if (f) return f;
  if (/麻辣|香辣|干辣椒|辣椒油/.test(text)) return '香辣';
  if (/酸辣/.test(text)) return '酸辣';
  if (/清炖/.test(text)) return '清炖';
  if (/酱香|黄豆酱|甜面酱/.test(text)) return '酱香';
  return '';
}
// 存档前清洗
function clean(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const steps = (Array.isArray(raw.steps) ? raw.steps : []).slice(0, 12).map((s, i) => ({
    n: Number.isInteger(s?.n) && s.n > 0 && s.n < 100 ? s.n : i + 1,
    title: clip(s?.title, 8) || '第 ' + (i + 1) + ' 步', text: clip(s?.text, 160), quote: clip(s?.quote, 200)
  })).filter(s => s.text);
  if (!steps.length) return null;
  const techs = (Array.isArray(raw.techniques) ? raw.techniques : []).slice(0, 6).map(x => ({ name: clip(x?.name, 10), tip: clip(x?.tip, 60) })).filter(x => x.name);
  return {
    v: 1, path: ['model', 'excerpt', 'pasted'].includes(raw.path) ? raw.path : 'excerpt',
    numbered: !!raw.numbered, partial: !!raw.partial || raw.steps.length > 12 || raw.steps.some(s=>String(s?.text || '').length > 160),
    seen: (Array.isArray(raw.seen) ? raw.seen : []).filter(n => Number.isInteger(n) && n > 0 && n < 100).slice(0, 30),
    flavor: FLAVORS.includes(raw.flavor) ? raw.flavor : '', kind: KINDS.includes(raw.kind) ? raw.kind : '',
    author: clip(raw.author, 40), ids: (Array.isArray(raw.ids) ? raw.ids : []).map(x => clip(x, 32)).slice(0, 6),
    techniques: techs, steps
  };
}
// 无标题模式只用于已隔开的首道菜。说明性文字不能单独构成一组做法。
function methodParagraphs(text, allowUntitledSteps=false) {
  const lines=methodLayout(String(text||'').replace(/\r\n?/g,'\n')).split('\n');
  const title=lines.findIndex(line=>methodTitle.test(line));
  if (title<0 && !allowUntitledSteps) return [];
  const steps=[];
  for (const line of lines.slice(title+1).flatMap(s=>s.split(/(?<=[。！？])[ \t]*/))) {
    const quote=line.trim();
    if (!quote) continue;
    if (/^(?:#{1,6}\s|(?:小贴士|提示|作者|链接|来源|食材|材料|用料)\s*[：:])/.test(quote) || !cookingAction.test(quote)) break;
    steps.push({n:steps.length+1,text:quote,quote});
  }
  return title>=0 || steps.length>=2 ? steps : [];
}

// 从一段原文直接得到 origin（不经过模型）
function fromText(text, extra = {}) {
  const ex = extract(text);
  const numbered=ex.steps.length>0;
  const steps=numbered ? ex.steps : methodParagraphs(text,extra.allowUntitledSteps);
  if (!steps.length) return null;
  const techs = techniques(text);
  const partial=numbered ? ex.partial : steps.length===1 || /(?:…|\.{3})$/.test(steps.at(-1).quote);
  return clean({ ...extra, numbered, partial, seen: ex.seen, steps, techniques: techs, flavor: extra.flavor || flavorOf(text, techs) });
}
function coverage(origin,scope='excerpt'){
 const rows=origin?.steps||[],seen=rows.map(s=>s.n),missing=[];
 if(origin?.numbered&&seen.length){for(let n=1;n<=Math.max(...seen);n++)if(!seen.includes(n))missing.push(n);}
 return {scope,numbered:!!origin?.numbered,seen,missing,count:rows.length,from:seen[0]||null,to:seen.at(-1)||null,partial:!!origin?.partial,fullText:false};
}
globalThis.KitchenOrigin = { sourceLayout,shareText,splitDishes,coverage,extract, verify, techniques, flavorOf, clean, fromText, norm, FLAVORS, KINDS };
})();
