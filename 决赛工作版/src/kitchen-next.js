(() => {
'use strict';
// These cards stay with the completed task, so going back or undoing it restores the same screen.
const destinations = {
  ready: ['备菜台收好了。咱们去看看还缺什么，再排一下下锅顺序。','看本餐计划','plan'],
  pastry: ['饭后甜点备好了，去本餐计划把这一桌排齐吧。','看本餐计划','plan'],
  served: ['吃饱啦！换我出一道怪单子，你来接招？','去看山挑战','diy'],
  cooked: ['这桌已经做好了。去餐桌看看，我们把菜都摆齐了。','去看这桌菜','table'],
  challenge: ['这盘尝完啦，陪我去院子里看看今天的菜吧。','去菜园走走','garden'],
  diary: ['这顿饭我记下了。下顿想吃什么？去看看院子里长了什么吧。','去看菜园','garden']
};
function card(message, action) {
  return '<aside class="next-stop" aria-label="看山的下一站建议"><img src="assets/chef-face.webp" alt="看山" width="36" height="36"><p>'+message+'</p>'+action+'</aside>';
}
function to(key) {
  const [message, label, room] = destinations[key];
  return card(message, '<button type="button" class="next-action" data-do="nav" data-val="'+room+'">'+label+' <span aria-hidden="true">→</span></button>');
}
window.KitchenNext = {card, to};
})();
