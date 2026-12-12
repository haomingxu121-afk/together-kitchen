(() => {
  'use strict';

  const serif = '"STKaiti","KaiTi","Songti SC","Noto Serif CJK SC","Microsoft YaHei",serif';
  const sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';

  function wrappedLines(ctx, text, width, limit) {
    const lines = [];
    let line = '';
    const chars = Array.from(String(text || '').trim().replace(/\s+/g, ' '));
    for (const char of chars) {
      if (line && ctx.measureText(line + char).width > width) {
        if (lines.length === limit - 1) {
          while (line && ctx.measureText(line + '…').width > width) {
            line = Array.from(line).slice(0, -1).join('');
          }
          lines.push(line + '…');
          return lines;
        }
        lines.push(line);
        line = '';
      }
      line += char;
    }
    if (line) lines.push(line);
    return lines;
  }

  function textLines(ctx, text, x, y, width, limit, lineHeight) {
    const lines = wrappedLines(ctx, text, width, limit);
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
    return lines.length;
  }

  async function dishImage(dish) {
    const svg = await window.dishArtSVG(dish, {compact: true});
    if (!svg) throw new Error('这盘菜的插画还没有准备好');
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return window.kitchenLoadArtImage(url);
  }

  async function downloadKitchenPoster({name, people, dishes}) {
    if (!Array.isArray(dishes) || !dishes.length) throw new Error('先端一盘菜上桌吧');
    if (dishes.length > 8) throw new Error('一张海报最多能摆八道菜');
    const title = String(name || '今天的菜单');
    const guests = Math.min(6, Math.max(1, Number(people) || 1));
    const cards = await Promise.all(dishes.map(async dish => {
      const plan = window.KitchenDesign.makePlan(dish, guests);
      const flavors = plan.flavorName || '';
      const ingredients = dish.items.map(item => window.KitchenDesign.ingredients[item.id]?.name).filter(Boolean);
      return {title: dish.name || plan.name, caption: [flavors, ingredients.join('、')].filter(Boolean).join(' · '), image: await dishImage(dish)};
    }));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('这个浏览器暂时无法绘制海报');

    const columns = cards.length === 1 ? 1 : 2;
    const width = columns === 1 ? 830 : 1080;
    const gap = 22;
    const pad = 48;
    const cellWidth = (width - 2 * pad - (columns - 1) * gap) / columns;
    const imageHeight = columns === 1 ? 490 : 306;
    const cellHeight = imageHeight + 156;
    const titleFont = 'bold 56px ' + serif;
    ctx.font = titleFont;
    const titleLines = wrappedLines(ctx, title, width - pad * 2, 2);
    const headerHeight = 103 + titleLines.length * 66;
    const rowCount = Math.ceil(cards.length / columns);
    canvas.width = width;
    canvas.height = headerHeight + 36 + rowCount * cellHeight + (rowCount - 1) * gap + 108;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#f7f0dc';
    ctx.fillRect(0, 0, width, canvas.height);
    ctx.fillStyle = '#244e3c';
    ctx.fillRect(0, 0, width, headerHeight);
    ctx.fillStyle = '#fff8e4';
    ctx.font = '600 23px ' + sans;
    ctx.fillText('我的餐桌', pad, 31);
    ctx.textAlign = 'right';
    ctx.fillText(guests + ' 人 · ' + cards.length + ' 道菜', width - pad, 31);
    ctx.textAlign = 'left';
    ctx.font = titleFont;
    titleLines.forEach((line, i) => ctx.fillText(line, pad, 76 + i * 66));

    cards.forEach((card, i) => {
      const column = i % columns;
      const row = Math.floor(i / columns);
      // Center the last plate on a table with an odd number of dishes.
      const lonePlate = columns === 2 && i === cards.length - 1 && column === 0;
      const x = lonePlate ? (width - cellWidth) / 2 : pad + column * (cellWidth + gap);
      const y = headerHeight + 36 + row * (cellHeight + gap);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, cellWidth, cellHeight, 20);
      ctx.fillStyle = '#fffaf0';
      ctx.fill();
      ctx.strokeStyle = '#dccdae';
      ctx.lineWidth = 2;
      ctx.stroke();

      const scale = Math.min((cellWidth - 38) / card.image.naturalWidth, imageHeight / card.image.naturalHeight);
      const w = card.image.naturalWidth * scale;
      const h = card.image.naturalHeight * scale;
      ctx.drawImage(card.image, x + (cellWidth - w) / 2, y + 10 + (imageHeight - h) / 2, w, h);
      const top = y + imageHeight + 23;
      ctx.font = 'bold 36px ' + serif;
      ctx.fillStyle = '#263f32';
      const nameLines = textLines(ctx, card.title, x + 24, top, cellWidth - 48, 2, 42);
      ctx.font = '23px ' + sans;
      ctx.fillStyle = '#625b46';
      textLines(ctx, card.caption, x + 25, top + nameLines * 42 + 9, cellWidth - 50, 1, 28);
      ctx.restore();
    });
    const bottom = canvas.height - 64;
    ctx.strokeStyle = '#b7ae90';
    ctx.beginPath();
    ctx.moveTo(pad, bottom - 14);
    ctx.lineTo(width - pad, bottom - 14);
    ctx.stroke();
    ctx.fillStyle = '#405643';
    ctx.font = 'bold 26px ' + serif;
    ctx.fillText('一起厨房', pad, bottom);

    const png = await new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('海报导出失败，请重试')), 'image/png');
    });
    const url = URL.createObjectURL(png);
    const link = document.createElement('a');
    const fileTitle = Array.from(title.replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '').trim()).slice(0, 56).join('');
    link.href = url;
    link.download = '一起厨房-' + (fileTitle || '我的餐桌') + '.png';
    document.body.append(link);
    try { link.click(); }
    finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  }

  window.kitchenPosterDishImage = dishImage;
  window.downloadKitchenPoster = downloadKitchenPoster;
})();
