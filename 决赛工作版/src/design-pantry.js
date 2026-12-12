(() => {
 'use strict';
 const groups={
  all:'全部',meat:'猪牛羊肉',poultry:'鸡鸭禽肉',sea:'鱼虾水产',leaf:'叶菜',
  fruit:'瓜果蔬菜',root:'根茎',mushroom:'菌菇',protein:'蛋与豆制品'
 };
 const existing={beef:'meat',pork:'meat',chicken:'poultry',shrimp:'sea',bokchoy:'leaf',tomato:'fruit',eggplant:'fruit',beans:'fruit',potato:'root',egg:'protein',tofu:'protein'};
 // Each entry describes edible weight and how to handle that specific ingredient.
 const items={
  lamb:['羊肉','meat',200,'选适合炒制的去骨羊腿肉。','slices strips','stir sear poach','marinate','最厚处已熟透'],
  lambribs:['羊排','meat',360,'按带骨重量购买，可让摊主剁成小段。','segments','simmer roast','blanch marinate','贴骨处熟透，炖到肉能轻松离骨'],
  belly:['五花肉','meat',230,'挑肥瘦相间、层次分明的一段。','slices cubes','sear stir simmer','blanch','最厚处熟透，肥肉变得透亮'],
  ribs:['猪排骨','meat',360,'按带骨重量买，请摊主切成相近小段。','segments','simmer steam roast','blanch marinate','贴骨处熟透，炖时能用筷子轻松扎入'],
  wings:['鸡翅','poultry',300,'选大小相近的鸡翅中，按带骨重量购买。','whole segments','simmer roast sear whitecut','marinate','贴骨附近最厚处达到 74℃'],
  duck:['鸭腿','poultry',360,'按带骨重量买，焖煮可请摊主斩成相近小块。','segments whole','simmer roast','blanch marinate','贴骨附近最厚处达到 74℃，小火焖到肉软'],
  seabass:['鲈鱼','sea',420,'可请摊主去鳞、去鳃和内脏，按处理后的净重选购。','whole slices','steam poach sear','marinate','最厚处达到 63℃，鱼肉不再透明'],
  salmon:['三文鱼','sea',220,'选厚薄较匀的鱼块，去掉能摸到的细刺。','slabs cubes','sear steam roast','marinate','鱼肉最厚处达到 63℃'],
  prawn:['鲜虾','sea',300,'按带壳重量购买，烹调前冷藏保存。','whole','poach steam stir','none','虾肉中心变成不透明的白色，最厚处熟透'],
  broccoli:['西兰花','fruit',230,'选花球紧实、没有明显黄花的。','florets slices','blanch stir steam','blanch','花球断生、粗茎能扎透'],
  napa:['大白菜','leaf',250,'挑叶片紧实、水灵的白菜。','separate strips','stir simmer cold','none','厚梗边缘透亮，菜叶软了'],
  cabbage:['包菜','leaf',230,'挑叶球紧实，掂起来有分量的。','torn strips','stir simmer','none','菜叶断生，厚梗还能带脆'],
  spinach:['菠菜','leaf',170,'买叶片挺、根部新鲜的。','segments whole','blanch stir','blanch','茎叶都已断生'],
  lettuce:['生菜','leaf',160,'选叶片清脆、边缘没有褐斑的。','torn whole','cold stir blanch','none','叶片刚软，粗茎已断生'],
  cucumber:['黄瓜','fruit',200,'选表皮紧、瓜身硬挺的，凉拌用干净案板。','crushed slices strips','cold stir','none','瓜片边缘稍软，中心还带脆'],
  pepper:['青椒','fruit',150,'选表面光亮、果蒂新鲜的，按喜好挑辣度。','strips pieces','stir sear','none','边缘起少量皱纹，响脆感仍在'],
  carrot:['胡萝卜','root',160,'选硬挺表面光滑的，切厚片和细丝的熟成速度不同。','slices strips cubes','stir steam simmer','none','中心能咬断，没有生硬的芯'],
  onion:['洋葱','root',160,'选表皮干燥紧实的。','strips pieces','stir sear simmer','none','边缘变透明，辛辣味转甜'],
  pumpkin:['南瓜','fruit',250,'买切口整齐的南瓜块，硬皮先削掉再称量。','cubes slices','steam simmer roast','none','筷子能轻松穿过最厚处'],
  lotus:['莲藕','root',220,'快炒选脆藕，想炖软糯可以问摊主选粉藕。','slices segments','stir simmer blanch','rinse','藕片断生，厚段煮到中心也软'],
  shiitake:['香菇','mushroom',160,'默认用鲜香菇，选菌盖干爽的。','slices pieces','stir simmer steam','none','香菇出香，切口中心熟透'],
  oyster:['杏鲍菇','mushroom',200,'挑菌柄硬挺、没有发黏的。','slices strips','sear stir simmer','none','切面微黄，中心变软熟透'],
  enoki:['金针菇','mushroom',160,'挑菌柄干爽不发黏的，切掉连在一起的根。','torn segments','steam simmer stir','none','菇束全部变软，中心充分受热、熟透'],
  zucchini:['西葫芦','fruit',220,'选细嫩硬挺的，粗老瓜可去籽。','slices strips','stir sear simmer','none','边缘变透，中间仍带一点脆'],
  brisket:['牛腩','meat',280,'选带一点筋膜的牛腩，按去骨重量购买。','cubes','simmer','blanch','中心熟透，筷子能轻松穿过']
 };
 const cuts={
  slices:['薄片','片','切成厚薄一致的片'],strips:['细丝','丝','先切薄片，再改刀成粗细一致的丝'],
  cubes:['小块','块','改刀成大小接近的小块'],slabs:['厚片','厚片','切成均匀的厚片'],
  segments:['切段','段','分成大小接近的小段'],whole:['保留整形','','保留整形，表面沥干'],
  florets:['掰小朵','小朵','顺着花茎掰成小朵，粗茎切薄'],torn:['手撕','撕片','用手分成大小接近的小片或小束'],
  pieces:['切片块','块','切成大小接近的片块'],separate:['梗叶分开','梗叶','把厚梗和叶片分开放，厚梗先切段'],
  crushed:['拍小块','拍块','洗净沥干，用干净刀背轻拍开后切小段']
 };
 const labels={duck:{simmer:'小火焖'},brisket:{simmer:'慢炖'},seabass:{steam:'清蒸'},prawn:{poach:'白灼'},broccoli:{blanch:'焯熟'}};
 const aisle=id=>items[id]?.[1]||existing[id];
 function extend(ingredients,ingredient,cut){
  for(const [id,[name,group,base,shop,shapes,methods,prep,done]] of Object.entries(items)){
   const animal=['meat','poultry','sea'].includes(group);
   const options=shapes.split(' ').map(key=>{
    const [label,suffix,how]=cuts[key];
    const clean=animal?'另用处理生食的刀和砧板。':'摘洗干净并沥水。';
    const trim=id==='enoki'?'去掉根座，拆成细束。':id==='pumpkin'?'去瓤，硬皮削掉。':id==='prawn'?'去虾线。':id==='seabass'?'确认鱼鳞、鱼鳃和内脏已去净。':'';
    return cut(key,label,name+suffix,clean+trim+how);
   });
   ingredients[id]={...ingredient(name,animal?'meat':'vegetable',base,shop,options,methods.split(' '),prep==='none'?[]:prep.split(' '),labels[id]),done,aisle:group};
  }
 }
 const image=id=>'assets/diy-'+(id==='brisket'?'beef':id)+'.webp';
 window.KitchenPantry={groups,items,aisle,image,extend};
})();
