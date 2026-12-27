// 新手引导：第一次进入课程页和首页时，逐个指给用户看。用原生 dialog，背景自动不可点。
(function () {
  var KEY = 'pattern-playground-tour';
  var TOURS = {
    lesson: [
      ['main .steps', '一课分五步', '按顺序走就好，也可以点任意一步直接跳过去。'],
      ['main .actions .primary', '看完就点这里', '它带你去下一步。电脑上也可以用左右方向键。'],
      ['#modes', '听不懂，或嫌太浅？', '启蒙是大白话和小玩具，正常是代码和取舍。同一课随时能换。'],
      ['main .back', '首页记着你学到哪了', '中途离开也不怕。忘了怎么用，点“?”再看一遍。']
    ],
    home: [
      ['main .hero button', '从这里接着学', '不用自己挑，首页已经排好了下一课。'],
      ['#nav', '想自己找内容', {
        easy: '“课程”按关键词找，“门诊”按遇到的麻烦找，“闯关”里有测验和代码评审。',
        pro: '“课程”按关键词找，“问题”按现象反查，“测验”里有代码评审。'
      }],
      ['#help', '忘了怎么用', '随时点这里再看一遍。']
    ]
  };
  var seen = {}, box = null, name = '', list = [], at = 0;
  try { seen = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* 记不住就再引导一次 */ }

  function target(selector) {
    var el = document.querySelector(selector);
    return el && el.getClientRects().length ? el : null;
  }
  function close() {
    if (!box) return;
    box.close();
    box.remove();
    box = null;
  }
  function finish(all) {
    (all ? Object.keys(TOURS) : [name]).forEach(function (k) { seen[k] = 1; });
    try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* 只在这次访问里记住 */ }
    close();
  }
  function place() {
    var el = box && target(list[at][0]);
    if (!el) return;
    var r = el.getBoundingClientRect(), spot = box.querySelector('.spot'), card = box.querySelector('.tourcard');
    // 高亮框不超出屏幕
    var x = Math.max(2, r.left - 6), y = Math.max(2, r.top - 6);
    spot.style.left = x + 'px';
    spot.style.top = y + 'px';
    spot.style.width = Math.min(innerWidth - 2, r.right + 6) - x + 'px';
    spot.style.height = Math.min(innerHeight - 2, r.bottom + 6) - y + 'px';
    var w = card.offsetWidth, h = card.offsetHeight, gap = 16;
    var below = r.bottom + gap + h <= innerHeight - 8;
    var top = below ? r.bottom + gap : r.top - gap - h;
    var left = r.left + r.width / 2 - w / 2;
    if (top < 8) { // 上下都放不下：放到右边
      top = r.top;
      left = r.right + gap;
    }
    card.style.top = Math.max(8, Math.min(top, innerHeight - h - 8)) + 'px';
    card.style.left = Math.max(12, Math.min(left, innerWidth - w - 12)) + 'px';
  }
  function draw() {
    var step = list[at], last = at === list.length - 1;
    var text = typeof step[2] === 'string' ? step[2] : step[2][document.documentElement.dataset.mode] || step[2].easy;
    var card = box.querySelector('.tourcard');
    card.querySelector('small').textContent = '第 ' + (at + 1) + ' / ' + list.length + ' 步';
    card.querySelector('h2').textContent = step[1];
    card.querySelector('p').textContent = text;
    card.querySelector('.tour-next').textContent = last ? '知道了' : '下一个';
    card.querySelector('.tour-skip').style.visibility = last ? 'hidden' : ''; // 占位保留，按钮不挪动
    target(step[0]).scrollIntoView({ block: 'nearest' });
    place();
    card.querySelector('.tour-next').focus({ preventScroll: true });
  }
  function show(next, force) {
    if (box && name === next) return place();
    close();
    if (!force && seen[next]) return;
    list = TOURS[next].filter(function (s) { return target(s[0]); });
    if (!list.length) return;
    name = next;
    at = 0;
    box = document.createElement('dialog');
    box.className = 'tour';
    box.setAttribute('aria-label', '使用引导');
    box.innerHTML = '<div class="spot"></div><div class="tourcard"><small></small><h2></h2><p></p><div class="row between">' +
      '<button type="button" class="tour-skip quiet">跳过引导</button><button type="button" class="tour-next primary">下一个</button></div></div>';
    box.querySelector('.tour-next').addEventListener('click', function () {
      if (at + 1 < list.length) { at++; draw(); } else finish(false);
    });
    box.querySelector('.tour-skip').addEventListener('click', function () { finish(true); });
    box.addEventListener('cancel', function (e) { e.preventDefault(); finish(false); });
    document.body.appendChild(box);
    box.showModal();
    draw();
  }
  addEventListener('resize', place);
  addEventListener('scroll', place, { passive: true });
  PP.tour = { show: show, close: close };
})();
