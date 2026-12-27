(function () {
  var store = PP.store;
  var MODES = {
    easy: { name: '启蒙', steps: ['听故事', '玩一玩', '看代码', '用在哪', '考一考'], nav: ['首页', '课程', '门诊', '闯关', '老师'] },
    pro: { name: '正常', steps: ['问题', '结构', '实现', '取舍', '自测'], nav: ['首页', '课程', '问题', '测验', '管理'] }
  };
  var NAV = ['home', 'library', 'clinic', 'quiz', 'students'];
  var MODE_KEY = 'pattern-playground-mode';
  var LAST_KEY = 'pattern-playground-last';
  var DRAFT_KEY = 'pattern-playground-drafts';
  var DAY = 86400000;
  var GAPS = [7, 14, 30]; // 学会后隔几天复习
  var ui = { route: 'home', step: 0, cat: 'all', search: '', toy: null, pick: null, drafts: {}, symptom: null, arena: null, confirm: null, studio: 'factory', present: false, note: '', mode: 'easy', chosen: false, reveal: false, graded: null, celebrate: null, resume: 0, last: null, critic: null, replay: false };
  try {
    var saved = localStorage.getItem(MODE_KEY);
    if (saved) { ui.chosen = true; ui.mode = saved === 'pro' ? 'pro' : 'easy'; }
    ui.last = JSON.parse(localStorage.getItem(LAST_KEY));
    ui.drafts = Object.assign({}, JSON.parse(localStorage.getItem(DRAFT_KEY)));
  } catch (e) { /* 记不住就用默认 */ }
  var main = document.getElementById('main');

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function color(l) { return 'style="--c:' + PP.cats[l.cat].color + '"'; }
  function isPro() { return ui.mode === 'pro'; }
  function other() { return isPro() ? 'easy' : 'pro'; }
  function catName(k) { return isPro() ? PP.cats[k].pro : PP.cats[k].name; }
  function remember(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* 记不住也能用 */ }
  }
  function resetLesson() {
    ui.step = 0; ui.pick = null; ui.toy = null; ui.reveal = false; ui.graded = null; ui.celebrate = null;
  }
  function setMode(mode) {
    if (!MODES[mode]) return;
    var changed = mode !== ui.mode;
    ui.mode = mode; ui.chosen = true;
    remember(MODE_KEY, mode);
    if (changed) { resetLesson(); ui.arena = null; ui.critic = null; ui.present = false; }
  }

  // ---------- 数据 ----------
  function lessons(includeHidden) {
    var s = store.get();
    var all = PP.lessons.map(function (l) {
      var copy = Object.assign({}, l, PP.deep[l.id]), e = s.edits[l.id] || {}, plain = PP.easy[l.id];
      if (plain) ['why', 'limit', 'real', 'daily', 'kidAi', 'stop'].forEach(function (k, i) { copy[k] = plain[i]; });
      copy.kidCase = PP.easyCases[l.id];
      copy.tryIt = PP.steps[l.id];
      ['one', 'play', 'note'].forEach(function (k) { if (typeof e[k] === 'string') copy[k] = e[k]; });
      copy.hidden = e.hidden === true;
      return copy;
    }).concat(s.custom);
    return includeHidden ? all : all.filter(function (l) { return !l.hidden; });
  }
  function find(id) { return lessons(true).filter(function (l) { return l.id === id; })[0]; }

  // 关卡：固定的学习顺序。不在任何关卡里的课（老师新增的）排在最后
  function chapters() {
    var byId = {}, used = {};
    lessons().forEach(function (l) { byId[l.id] = l; });
    var list = PP.chapters.map(function (c) {
      return { name: c[0], lessons: c[1].map(function (id) { used[id] = true; return byId[id]; }).filter(Boolean) };
    });
    var extra = lessons().filter(function (l) { return !used[l.id]; });
    if (extra.length) list.push({ name: '我加的课', lessons: extra });
    return list.filter(function (c) { return c.lessons.length; }).map(function (c, i) { c.no = i + 1; return c; });
  }
  function path() { return chapters().reduce(function (all, c) { return all.concat(c.lessons); }, []); }

  function student() {
    var s = store.get();
    return s.students.filter(function (x) { return x.id === s.current; })[0] || s.students[0];
  }
  function learned(st, id, mode) {
    var bucket = st && ((mode || ui.mode) === 'pro' ? st.pro : st.done);
    return !!(bucket && bucket[id]);
  }
  function both(st, id) { return learned(st, id, 'easy') && learned(st, id, 'pro'); }
  function countDone(st, list) { return list.filter(function (l) { return learned(st, l.id); }).length; }
  function setDone(id, on) {
    var st = student(), key = isPro() ? 'pro' : 'done';
    if (!st) return;
    store.update(function () {
      if (!st[key]) st[key] = {};
      if (on) st[key][id] = Date.now(); else delete st[key][id];
      if (st.review) delete st.review[ui.mode + ':' + id]; // 重新学或取消，复习从头算
    });
  }
  // 到期该复习的课：学会后第 7 天，再过 14 天、30 天，共三次
  function due(st) {
    var key = isPro() ? 'pro' : 'done';
    if (!st) return [];
    return path().filter(function (l) {
      if (!learned(st, l.id) || !(isPro() ? l.pain : l.case)) return false;
      var r = (st.review && st.review[ui.mode + ':' + l.id]) || { n: 0, t: st[key][l.id] };
      return r.n < GAPS.length && Date.now() - r.t >= GAPS[r.n] * DAY;
    });
  }
  function reviewed(id, right) {
    var st = student(), name = ui.mode + ':' + id;
    store.update(function () {
      if (!st.review) st.review = {};
      var n = st.review[name] ? st.review[name].n : 0;
      // 答错的话明天再来
      st.review[name] = right ? { n: n + 1, t: Date.now() } : { n: 0, t: Date.now() - (GAPS[0] - 1) * DAY };
    });
  }
  function finish(id) { setDone(id, true); ui.celebrate = id; }
  function best(st) { return st && (isPro() ? st.bestPro : st.best); }

  // 用课程 id 决定固定的选项顺序，重画页面时不会跳来跳去
  function seed(text) { return String(text).split('').reduce(function (n, c) { return (n * 31 + c.charCodeAt(0)) % 100003; }, 7); }
  function options(lesson, count) {
    var others = lessons().filter(function (l) { return l.id !== lesson.id; });
    others.sort(function (a, b) {
      return (b.cat === lesson.cat) - (a.cat === lesson.cat) || seed(lesson.id + a.id) - seed(lesson.id + b.id);
    });
    return [lesson].concat(others.slice(0, count - 1)).sort(function (a, b) { return seed(a.id + lesson.id + 'x') - seed(b.id + lesson.id + 'x'); });
  }

  // ---------- 代码展示与运行：看到的就是运行的 ----------
  function source(code) {
    if (typeof code !== 'function') return String(code || '');
    var text = code.toString();
    var lines = text.slice(text.indexOf('{') + 1, text.lastIndexOf('}')).replace(/^\s*\n|\s+$/g, '').split('\n');
    var indent = Math.min.apply(null, lines.filter(function (x) { return x.trim(); }).map(function (x) { return x.match(/^ */)[0].length; }));
    return lines.map(function (x) { return x.slice(indent); }).join('\n').replace(/\blog\(/g, 'console.log(');
  }
  function run(code) {
    var out = [];
    try { code(function () { out.push(Array.prototype.map.call(arguments, String).join(' ')); }); }
    catch (e) { out.push('出错了：' + e.message); }
    return out.join('\n');
  }

  // ---------- 公共零件 ----------
  function card(l) {
    var st = student();
    var badges = ['easy', 'pro'].filter(function (m) { return learned(st, l.id, m); }).map(function (m) { return '<span class="done">✓ ' + MODES[m].name + '</span>'; }).join('');
    return '<a class="brick" ' + color(l) + ' href="#lesson-' + esc(l.id) + '">' +
      '<span class="row between">' + (isPro() ? '<span class="sub">' + esc(l.en || '') + '</span>' : '<span class="pic">' + esc(l.pic) + '</span>') + '<span class="tag">' + catName(l.cat) + '</span></span>' +
      '<h3>' + esc(l.name) + '</h3><p class="sub">' + esc((isPro() && l.intent) || l.one) + '</p>' +
      (badges ? '<span class="row">' + badges + '</span>' : '') + '</a>';
  }
  function tiles(list, currentId) {
    var st = student();
    return '<div class="tiles">' + list.map(function (l) {
      var done = learned(st, l.id);
      return '<a class="tile' + (done ? ' on' : '') + (l.id === currentId ? ' now' : '') + '" ' + color(l) + ' href="#lesson-' + esc(l.id) + '">' +
        (isPro() ? '' : '<span class="pic" aria-hidden="true">' + esc(l.pic) + '</span>') +
        '<span>' + esc(l.name) + '</span>' + (done ? '<span class="done">✓ 学会了</span>' : '') + '</a>';
    }).join('') + '</div>';
  }
  function bar(done, total, label) {
    return '<progress max="' + total + '" value="' + done + '" aria-label="' + esc(label) + '进度"></progress>';
  }
  function tower(st) {
    var done = lessons().filter(function (l) { return learned(st, l.id); });
    return done.length ? '<div class="tower" role="img" aria-label="积木塔，共 ' + done.length + ' 块">' +
      done.map(function (l) { return '<i ' + color(l) + ' title="' + esc(l.name) + '"></i>'; }).join('') + '</div>' : '';
  }
  // 只有带多个人学的时候才需要选人
  function who() {
    var s = store.get();
    if (!s.students.length) return '<a class="btn" href="#students">先添加一位学员</a>';
    if (s.students.length === 1) return '';
    return '<label class="row">' + (isPro() ? '学员' : '正在教') + ' <select id="who">' + s.students.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === student().id ? ' selected' : '') + '>' + esc(x.name) + '</option>';
    }).join('') + '</select></label>';
  }
  function subtabs(current) {
    return '<div class="row">' + [['students', '学员'], ['studio', '备课室']].map(function (t) {
      return '<a class="btn' + (t[0] === current ? ' selected' : '') + '" href="#' + t[0] + '">' + t[1] + '</a>';
    }).join('') + '</div>';
  }

  // ---------- 页面 ----------
  function welcome() {
    var choice = function (mode, title, text) {
      return '<button class="choice" data-act="choose" data-v="' + mode + '"><strong>' + title + '</strong><span>' + text + '</span><em>从第一课开始</em></button>';
    };
    return '<div><h1>学设计模式，想听哪种讲法？</h1><p class="sub">AI 会写代码了，但用什么结构，还得你来定。</p></div><div class="two">' +
      choice('easy', '启蒙模式', '像听故事一样：小漫画，加上可以点的玩具。适合第一次接触，或想学会讲给别人。') +
      choice('pro', '正常模式', '问题、代码、取舍和自测。适合写过代码、想在项目里用对的人。') +
      '</div><p class="sub">每课五步，两种模式随时能切换。</p><div><button data-act="browse">先逛逛全部内容</button></div>';
  }

  var views = {
    home: function () {
      if (!ui.chosen) return welcome();
      var st = student(), all = lessons(), list = path(), groups = chapters();
      var next = list.filter(function (l) { return !learned(st, l.id); })[0];
      // 上次停在半路的课优先
      var last = ui.last && ui.last.mode === ui.mode && ui.last.step > 0 && !learned(st, ui.last.id) &&
        list.filter(function (l) { return l.id === ui.last.id; })[0];
      var hero = last || next;
      var chapter = hero && groups.filter(function (c) { return c.lessons.some(function (x) { return x.id === hero.id; }); })[0];
      var count = countDone(st, all);
      var mastered = all.filter(function (l) { return both(st, l.id); }).length;

      return '<div class="row between"><h1>' + (isPro() ? '今天学什么？' : '今天玩哪块积木？') + '</h1>' + who() + '</div>' +
        (hero ? '<div class="hero" ' + color(hero) + '>' + (isPro() ? '' : '<span class="heropic" aria-hidden="true">' + esc(hero.pic) + '</span>') +
          '<div><p class="sub">' + (last ? '接着学 · 停在“' + MODES[ui.mode].steps[ui.last.step] + '”' : count ? '下一课' : '从这里开始') + '</p><h2>' + esc(hero.name) + '</h2><p>' + esc((isPro() && hero.intent) || hero.one) + '</p>' +
          '<button class="primary big" data-act="resume" data-v="' + esc(hero.id) + '">' + (last ? '继续' : '开始') + '</button></div></div>'
          : '<div class="panel"><h2>' + MODES[ui.mode].name + '模式全部学完了</h2><p>换个模式，再走一遍会有新收获。</p><div><button class="primary" data-act="mode" data-v="' + other() + '">换' + MODES[other()].name + '模式</button></div></div>') +
        (due(st).length ? '<div class="panel due"><div class="row between"><h2>该复习了：' + due(st).length + ' 课</h2><button class="primary" data-act="review">花两分钟复习</button></div><p class="sub">隔几天再想一次，记得才牢。</p></div>' : '') +
        (chapter ? '<div class="panel"><div class="row between"><h2>第 ' + chapter.no + ' 关 · ' + esc(chapter.name) + '</h2><span class="sub">' + countDone(st, chapter.lessons) + ' / ' + chapter.lessons.length + '</span></div>' +
          bar(countDone(st, chapter.lessons), chapter.lessons.length, chapter.name) + tiles(chapter.lessons, hero.id) + '</div>' : '') +
        '<div class="panel"><h2>' + (isPro() ? count + ' / ' + all.length + ' 课' : '已搭 ' + count + ' / ' + all.length + ' 块') + '</h2>' + (isPro() ? '' : tower(st)) +
        '<p class="sub">两种模式都学会：双模式掌握 ' + mastered + ' 课。' + (best(st) ? '最近测验 ' + best(st).score + ' / ' + best(st).total + '。' : '') + '</p>' +
        groups.map(function (c) {
          return '<details><summary><span>第 ' + c.no + ' 关 · ' + esc(c.name) + '</span><span class="sub">' + countDone(st, c.lessons) + ' / ' + c.lessons.length + '</span></summary>' + tiles(c.lessons) + '</details>';
        }).join('') + '</div>';
    },

    library: function () {
      var chips = [['all', '全部']].concat(Object.keys(PP.cats).map(function (k) { return [k, catName(k)]; }));
      return '<h1>课程库</h1><label class="field">找一课<input id="search" type="search" placeholder="' + (isPro() ? '试试：缓存、解耦、首屏' : '试试：遥控器、缓存、if else') + '" value="' + esc(ui.search) + '"></label><div class="row">' + chips.map(function (c) {
        return '<button data-act="cat" data-v="' + c[0] + '" aria-pressed="' + (ui.cat === c[0]) + '">' + c[1] + '</button>';
      }).join('') + '</div><div class="grid" id="grid">' + grid() + '</div>';
    },

    lesson: function (l) {
      var list = path(), steps = MODES[ui.mode].steps, st = student();
      var at = list.findIndex(function (x) { return x.id === l.id; });
      var next = list[at + 1];
      var nextLink = next ? '<a class="btn primary grow" href="#lesson-' + esc(next.id) + '">' + (learned(st, l.id) ? '下一课：' : '先跳过，下一课：') + esc(next.name) + '</a>'
        : '<a class="btn primary grow" href="#home">回首页</a>';

      return '<div class="row between"><a class="back" href="#home">← 首页</a><div class="row">' + who() +
        '<button data-act="mode" data-v="' + other() + '">换' + MODES[other()].name + '模式</button>' +
        '<button data-act="present" aria-pressed="' + ui.present + '">投屏</button></div></div>' +
        '<div class="title">' + (isPro() ? '' : '<span class="pic" aria-hidden="true">' + esc(l.pic) + '</span>') + '<div><h1>' + esc(l.name) + '</h1><p class="sub">' + esc(l.en || '') + ' · ' + PP.cats[l.cat].tip + '</p></div></div>' +
        '<p class="say">' + esc((isPro() && l.intent) || l.one) + '</p>' +
        '<div class="steps">' + steps.map(function (name, i) {
          return '<button data-act="step" data-v="' + i + '" class="' + (i < ui.step ? 'passed' : '') + '" aria-pressed="' + (ui.step === i) + '"><b>' + (i + 1) + '</b>' + name + '</button>';
        }).join('') + '</div>' + (isPro() ? proStep : stepView)[ui.step](l) +
        (ui.step === 4 ? ending(l, st) : '') +
        '<div class="actions">' +
        (ui.step > 0 ? '<button data-act="step" data-v="' + (ui.step - 1) + '">上一步</button>' : '') +
        (ui.step < 4 ? '<button class="primary grow" data-act="step" data-v="' + (ui.step + 1) + '">下一步：' + steps[ui.step + 1] + '</button>' : nextLink) +
        '</div>';
    },

    clinic: function () {
      var group = function (ai, title) {
        return '<div class="panel"><h2>' + title + '</h2><div class="options">' + PP.symptoms.map(function (s, i) {
          if (s.ai !== ai) return '';
          return '<button data-act="symptom" data-v="' + i + '" aria-pressed="' + (ui.symptom === i) + '">' + esc(s.q) + '</button>';
        }).join('') + '</div></div>';
      };
      var picked = PP.symptoms[ui.symptom];
      return (isPro() ? '<h1>问题索引</h1><p class="sub">从现象反查模式。先确认问题真实存在，再决定要不要引入抽象。</p>'
        : '<h1>模式门诊</h1><p class="sub">哪里不舒服？点一个症状，看看哪块积木能帮忙。先确认问题真的存在，再用模式。</p>') +
        (picked ? '<div class="panel" id="rx"><h2>' + (isPro() ? '可选方案：' : '处方：') + esc(picked.q) + '</h2><div class="grid">' + picked.to.map(find).filter(Boolean).map(card).join('') + '</div></div>' : '') +
        '<div class="two">' + group(false, '日常写代码') + group(true, '做 AI 应用') + '</div>';
    },

    quiz: function () {
      if (ui.critic) return criticView();
      var a = ui.arena;
      if (!a) {
        return (isPro() ? '<h1>测验</h1><p class="sub">8 道工程问题：读一个现象，选最合适的模式。</p>'
          : '<h1>闯关测验</h1><p class="sub">8 道情景题：听一个麻烦，选一块积木。</p>') + who() +
          '<div class="row"><button class="primary big" data-act="arena" data-v="core">考设计模式</button><button class="big" data-act="arena" data-v="all">全部混合考</button></div>' +
          '<div class="panel"><h2>代码评审</h2><p class="sub">读一段代码，决定该用什么模式，或者根本不用改。共 ' + PP.reviews.length + ' 题。' +
          (student() && student().bestCode ? '上次 ' + student().bestCode.score + ' / ' + student().bestCode.total + '。' : '') + '</p><div><button class="primary" data-act="critic">开始评审</button></div></div>';
      }
      if (a.i >= a.ids.length) {
        return '<h1>' + (a.kind === 'review' ? '复习完成' : isPro() ? '测验结束' : '闯关结束') + '</h1><div class="panel"><h2>' + a.score + ' / ' + a.ids.length + '</h2>' + (isPro() ? '' : '<p class="pic" aria-hidden="true">' + '⭐'.repeat(Math.max(1, Math.round(a.score / a.ids.length * 3))) + '</p>') +
          (a.wrong.length ? '<p>再看一看这几课：</p><div class="grid">' + a.wrong.map(find).filter(Boolean).map(card).join('') + '</div>' : '<p>全部答对。</p>') +
          (a.kind === 'review' ? '<div><a class="btn primary" href="#home">回首页</a></div></div>' : '<div><button class="primary" data-act="arena-end">再来一次</button></div></div>');
      }
      var l = find(a.ids[a.i]);
      if (!l) { ui.arena = null; return views.quiz(); }
      return '<div class="row between"><h1>第 ' + (a.i + 1) + ' / ' + a.ids.length + ' 题</h1><button data-act="arena-end">退出</button></div>' +
        bar(a.i + (a.pick ? 1 : 0), a.ids.length, '答题') +
        question(l, a.pick, 'arena-pick', 4) +
        (a.pick ? '<div class="actions"><button class="primary grow" data-act="arena-next">' + (a.i + 1 === a.ids.length ? '看成绩' : '下一题') + '</button></div>' : '');
    },

    students: function () {
      var s = store.get(), all = lessons(), st = student(), keys = Object.keys(PP.cats);
      return subtabs('students') + '<h1>学员</h1><p class="sub">一个人学不用管这里。带别人学时，每人添加一个名字，进度分开记。下面是' + MODES[ui.mode].name + '模式的进度。</p><form class="row" data-form="student"><label class="field">新学员名字<input id="name" maxlength="30" required></label><button class="primary">添加</button></form>' +
        (s.students.length ? '<div class="panel table"><table><thead><tr><th>学员</th>' + keys.map(function (k) { return '<th>' + catName(k) + '</th>'; }).join('') + '<th>双模式</th><th>测验</th><th></th></tr></thead><tbody>' +
          s.students.map(function (x) {
            return '<tr><td><button data-act="pick-student" data-v="' + esc(x.id) + '" aria-pressed="' + (x.id === st.id) + '">' + esc(x.name) + '</button></td>' +
              keys.map(function (k) {
                var group = all.filter(function (l) { return l.cat === k; });
                return '<td>' + countDone(x, group) + '/' + group.length + '</td>';
              }).join('') +
              '<td>' + all.filter(function (l) { return both(x, l.id); }).length + '/' + all.length + '</td>' +
              '<td>' + (best(x) ? best(x).score + '/' + best(x).total : '—') + '</td><td><button data-act="del-student" data-v="' + esc(x.id) + '">' + (ui.confirm === x.id ? '确认删除' : '删除') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="panel"><h2>' + esc(st.name) + ' 学会了哪些</h2>' + tower(st) + '<div class="checks">' + all.map(function (l) {
            return '<label><input type="checkbox" id="c-' + esc(l.id) + '" data-done="' + esc(l.id) + '"' + (learned(st, l.id) ? ' checked' : '') + '> ' + esc(l.name) + '</label>';
          }).join('') + '</div></div>'
          : '<p class="sub">还没有学员。添加一位，就能记录进度。</p>');
    },

    studio: function () {
      var all = lessons(true);
      var l = find(ui.studio) || all[0];
      var custom = store.get().custom.some(function (x) { return x.id === l.id; });
      return subtabs('studio') + '<h1>备课室</h1><p class="sub">这里改的是启蒙模式的讲法，只影响你看到的版本。隐藏课程对两种模式都生效。</p>' +
        (ui.note ? '<p class="say" role="status">' + esc(ui.note) + '</p>' : '') +
        '<div class="two"><form class="panel" data-form="edit"><h2>改一课</h2>' +
        '<label class="field">课程<select id="studio-pick">' + all.map(function (x) {
          return '<option value="' + esc(x.id) + '"' + (x.id === l.id ? ' selected' : '') + '>' + esc(x.name) + (x.hidden ? '（已隐藏）' : '') + '</option>';
        }).join('') + '</select></label>' +
        '<label class="field">一句话比喻<input id="e-one" value="' + esc(l.one) + '"></label>' +
        '<label class="field">课堂小游戏<textarea id="e-play" rows="2">' + esc(l.play) + '</textarea></label>' +
        '<label class="field">老师备注<textarea id="e-note" rows="3">' + esc(l.note) + '</textarea></label>' +
        '<label><input type="checkbox" id="e-hidden"' + (l.hidden ? ' checked' : '') + '> 暂时不教（从课程中隐藏）</label>' +
        '<div class="row"><button class="primary">保存修改</button><button type="button" data-act="reset" data-v="' + esc(l.id) + '">' +
        (custom ? (ui.confirm === l.id ? '确认删除这课' : '删除这课') : '恢复原文') + '</button><a href="#lesson-' + esc(l.id) + '">预览</a></div></form>' +
        '<form class="panel" data-form="new"><h2>新增一课</h2>' +
        '<label class="field">名字<input id="n-name" required maxlength="40"></label>' +
        '<label class="field">分类<select id="n-cat">' + Object.keys(PP.cats).map(function (k) { return '<option value="' + k + '">' + PP.cats[k].name + '</option>'; }).join('') + '</select></label>' +
        '<label class="field">一句话比喻<input id="n-one" required></label>' +
        '<label class="field">故事（一行一格）<textarea id="n-story" rows="3"></textarea></label>' +
        '<label class="field">情景题（描述一个麻烦，别写出模式名）<input id="n-case"></label>' +
        '<label class="field">示例代码<textarea id="n-code" rows="4"></textarea></label>' +
        '<div><button class="primary">添加课程</button></div></form></div>' +
        '<div class="panel"><h2>备份和搬家</h2><p class="sub">复制下面的文字保存好。换设备时粘贴到恢复框里。</p>' +
        '<label class="field">当前备份<textarea id="backup" rows="4" readonly>' + esc(JSON.stringify(store.get())) + '</textarea></label><div><button data-act="copy" data-from="backup">复制备份</button></div>' +
        '<form class="row" data-form="restore"><label class="field" style="flex:1;min-width:200px">粘贴备份<textarea id="restore" rows="2"></textarea></label><button>用备份覆盖当前数据</button></form></div>';
    }
  };

  // ---------- 课程的五步 ----------
  // 最后一步下面：刚学会就庆祝一下，告诉用户接下来能做什么
  function ending(l, st) {
    if (!st) return '';
    if (ui.celebrate === l.id) {
      var chapter = chapters().filter(function (c) { return c.lessons.some(function (x) { return x.id === l.id; }); })[0];
      var done = chapter ? countDone(st, chapter.lessons) : 0;
      return '<div class="celebrate" id="celebrate" role="status"><h2>' + (isPro() ? '这一课掌握了' : '得到一块积木！') + '</h2>' +
        (chapter ? '<p>第 ' + chapter.no + ' 关 ' + done + ' / ' + chapter.lessons.length + (done === chapter.lessons.length ? '，过关！' : '') + '</p>' + bar(done, chapter.lessons.length, chapter.name) : '') +
        '<p>' + (learned(st, l.id, other()) ? '两种模式都学会了。' : isPro() ? '试试换启蒙模式，把它讲给别人听。' : '想在项目里用上它？换正常模式深入看看。') + '</p>' +
        (learned(st, l.id, other()) ? '' : '<div><button data-act="mode" data-v="' + other() + '">换' + MODES[other()].name + '模式看这一课</button></div>') + '</div>';
    }
    return '<div><button class="quiet" data-act="done" data-v="' + esc(l.id) + '">' + (learned(st, l.id) ? '已学会，点这里取消' : '早就会了，直接标记') + '</button></div>';
  }

  function criticView() {
    var c = ui.critic;
    if (c.i >= PP.reviews.length) {
      return '<h1>评审结束</h1><div class="panel"><h2>' + c.score + ' / ' + PP.reviews.length + '</h2><p>能说出“这里不用改”，和认得模式一样重要。</p><div><button class="primary" data-act="critic-end">返回</button></div></div>';
    }
    var r = PP.reviews[c.i];
    var label = function (id) { return id === 'none' ? '不用改，现在这样就好' : (find(id) || { name: id }).name; };
    return '<div class="row between"><h1>评审 ' + (c.i + 1) + ' / ' + PP.reviews.length + '</h1><button data-act="critic-end">退出</button></div>' +
      bar(c.i + (c.pick ? 1 : 0), PP.reviews.length, '评审') +
      '<pre><code>' + esc(r.code) + '</code></pre><div class="panel"><p class="sub">你会怎么建议？</p><div class="options">' + r.options.map(function (id) {
        var cls = !c.pick ? '' : id === r.answer ? 'right' : id === c.pick ? 'wrong' : '';
        return '<button class="' + cls + '" data-act="critic-pick" data-v="' + id + '"' + (c.pick ? ' disabled' : '') + '>' + esc(label(id)) + (cls === 'right' ? '（正确）' : cls === 'wrong' ? '（你选的）' : '') + '</button>';
      }).join('') + '</div>' +
      (c.pick ? '<p class="say" role="status">' + (c.pick === r.answer ? '判断对了。' : '再想想。') + ' ' + esc(r.why) + '</p>' +
        (r.answer !== 'none' ? '<p><a href="#lesson-' + r.answer + '">去看“' + esc(label(r.answer)) + '”这一课</a></p>' : '') : '') + '</div>' +
      (c.pick ? '<div class="actions"><button class="primary grow" data-act="critic-next">' + (c.i + 1 === PP.reviews.length ? '看结果' : '下一题') + '</button></div>' : '');
  }

  function codeBlock(l) {
    if (!l.code) return '<p class="sub">这一课还没有示例代码。</p>';
    var plain = '<pre><code>' + esc(source(l.code)) + '</code></pre>';
    return (typeof l.code === 'function' ? '<div class="editor" data-editor="' + esc(l.id) + '">' + plain + '</div>' : plain) +
      (l.fix ? '<p class="sub">笔记订正：' + esc(l.fix) + '</p>' : '') +
      (l.issue ? '<p class="sub">原始笔记：<a href="https://github.com/weikee94/design-patterns/issues/' + Number(l.issue) + '" target="_blank" rel="noopener">Issue ' + Number(l.issue) + '</a></p>' : '');
  }
  // 学完就能在自己项目里动手
  function tryIt(l) {
    if (!l.tryIt) return '';
    return '<div class="panel tryit"><h3>在你的项目里上手</h3><ol>' + ['找信号', '改一处', '验证'].map(function (name, i) {
      return '<li><strong>' + name + '</strong><span>' + esc(l.tryIt[i]) + '</span></li>';
    }).join('') + '</ol></div>';
  }
  function note(title, text) { return '<div class="panel"><h3>' + title + '</h3><p>' + esc(text) + '</p></div>'; }
  // 工程说法：启蒙模式里收起来，想看再点开
  function engineering(l) {
    return '<div class="two">' + note('平时写代码', l.use) + note('AI 时代', l.ai) + note('什么时候别用', l.avoid) +
      '<div class="panel"><h3>对 AI 这样说</h3><textarea id="prompt" rows="3" readonly aria-label="给 AI 的提示语">' + esc(l.say) + '</textarea><div><button data-act="copy" data-from="prompt">复制</button></div></div></div>';
  }

  function missing() {
    return '<div class="panel"><p>这一课还没有正常模式的内容。</p><div><button data-act="mode" data-v="easy">换启蒙模式</button></div></div>';
  }

  var proStep = [
    function (l) {
      if (!l.pain) return missing();
      return '<div class="panel"><h3>要解决的问题</h3><p>' + esc(l.pain) + '</p></div><h3>改之前</h3><pre><code>' + esc(l.bad) + '</code></pre>';
    },
    function (l) {
      if (!l.roles) return missing();
      return '<div class="panel"><h3>参与者与协作</h3><ol class="flow">' + l.roles.map(function (r) {
        return '<li><strong>' + esc(r[0]) + '</strong><span>' + esc(r[1]) + '</span></li>';
      }).join('') + '</ol></div>';
    },
    function (l) { return '<h3>改之后</h3>' + codeBlock(l) + tryIt(l); },
    function (l) {
      if (!l.pros) return missing();
      var related = (l.vs || []).map(function (v) {
        var o = find(v[0]);
        return o && !o.hidden ? '<tr><td><a href="#lesson-' + esc(o.id) + '">' + esc(o.name) + '</a></td><td>' + esc(v[1]) + '</td></tr>' : '';
      }).join('');
      var box = function (title, text) { return '<div class="panel"><h3>' + title + '</h3><p>' + esc(text) + '</p></div>'; };
      return '<div class="two">' + box('收益', l.pros) + box('代价', l.cons) + box('实际场景', l.use) + box('什么时候别用', l.avoid) + box('AI 应用里', l.ai) +
        '<div class="panel"><h3>对 AI 这样说</h3><textarea id="prompt" rows="3" readonly aria-label="给 AI 的提示语">' + esc(l.say) + '</textarea><div><button data-act="copy" data-from="prompt">复制</button></div></div></div>' +
        (related ? '<div class="panel table"><h3>和相近模式的区别</h3><table><tbody>' + related + '</tbody></table></div>' : '');
    },
    function (l) {
      if (!l.ask) return missing();
      return '<div class="panel"><h2>' + esc(l.ask) + '</h2><p class="sub">先自己回答，再看参考答案。</p>' +
        (!ui.reveal ? '<div><button class="primary" data-act="reveal">看参考答案</button></div>'
          : '<p role="status">' + esc(l.answer) + '</p>' +
          (ui.graded === 'no' ? '<p class="say" role="status">没关系，回到“问题”再走一遍。</p><div><button data-act="step" data-v="0">从头再看</button></div>'
            : ui.graded === 'yes' || !student() ? ''
              : '<div class="row"><button class="primary" data-act="grade" data-v="yes">我答对了</button><button data-act="grade" data-v="no">还没掌握</button></div>')) + '</div>';
    }
  ];

  function question(l, picked, act, count) {
    var text = isPro() ? l.pain : l.kidCase || l.case || l.one;
    return '<div class="panel"><h2 class="ask">' + esc(text) + '</h2><p class="sub">' + (isPro() ? '哪个模式最合适？' : '哪块积木能帮忙？') + '</p><div class="options">' +
      options(l, count).map(function (o) {
        var cls = !picked ? '' : o.id === l.id ? 'right' : o.id === picked ? 'wrong' : '';
        return '<button class="' + cls + '" data-act="' + act + '" data-v="' + esc(o.id) + '"' + (picked ? ' disabled' : '') + '>' + (isPro() ? '' : esc(o.pic) + ' ') + esc(o.name) + (cls === 'right' ? '（正确）' : cls === 'wrong' ? '（你选的）' : '') + '</button>';
      }).join('') + '</div>' +
      (picked ? '<p class="say" role="status">' + (picked === l.id ? '答对了！' : '差一点。') + ' ' + esc((isPro() && l.intent) || l.one) + '</p>' + (!isPro() && l.kidCase && l.case ? '<p class="sub">写代码时长这样：' + esc(l.case) + '</p>' : '') : '') + '</div>';
  }

  var stepView = [
    function (l) {
      return (l.why ? note('没有它会怎样', l.why) : '') +
        '<div class="comic">' + (l.story || []).map(function (t, i) { return '<div class="frame"><b>' + (i + 1) + '</b>' + esc(t) + '</div>'; }).join('') + '</div>' +
        (l.limit ? '<div class="panel limit"><h3>但它不像的地方</h3><p>' + esc(l.limit) + '</p></div>' : '') +
        (l.note ? note('老师备注', l.note) : '');
    },
    function (l) {
      var body = '';
      if (l.toy) {
        if (!ui.toy || ui.toy.id !== l.id) ui.toy = { id: l.id, s: l.toy.start(), msg: '点按钮试试。' };
        body = '<div class="panel">' + l.toy.view(ui.toy.s).map(function (z) {
          return '<div class="zone"><strong>' + esc(z[0]) + '</strong>' + z[1].map(function (item) {
            var mark = String(item).charAt(0), cls = mark === '*' ? ' hi' : mark === '~' ? ' dim' : '';
            return '<span class="chip' + cls + '">' + esc(cls ? String(item).slice(1) : item) + '</span>';
          }).join('') + '</div>';
        }).join('') + '<p class="say" role="status">' + esc(ui.toy.msg) + '</p><div class="row">' + l.toy.acts.map(function (a, i) {
          return '<button class="toybtn" data-act="toy" data-v="' + i + '">' + esc(a[0]) + '</button>';
        }).join('') + '</div></div>';
      }
      return body + note('没有电脑也能玩', l.play || '让学员用自己的话，把故事讲给别人听。');
    },
    function (l) {
      return (l.real ? '<div class="panel"><h3>那它实际上是</h3><p>' + esc(l.real) + '</p>' +
        (l.map ? '<div class="table"><table><thead><tr><th>故事里</th><th>代码里</th></tr></thead><tbody>' +
          l.map.map(function (m) { return '<tr><td>' + esc(m[0]) + '</td><td>' + esc(m[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + '</div>' : '') + codeBlock(l) + tryIt(l);
    },
    function (l) {
      if (!l.daily) return l.use ? engineering(l) : '<p class="sub">这一课还没有补充应用场景。</p>';
      return '<div class="comic">' + [['生活里哪里有', l.daily], ['有了 AI 以后', l.kidAi], ['什么时候别用', l.stop]].map(function (x) {
        return '<div class="frame"><h3>' + x[0] + '</h3>' + esc(x[1]) + '</div>';
      }).join('') + '</div><details class="panel"><summary><span>换成写代码的人的说法</span></summary>' + engineering(l) + '</details>';
    },
    function (l) {
      if (!l.case) return '<p class="sub">这一课还没有情景题。</p>';
      return question(l, ui.pick, 'pick', 3) + (ui.pick && ui.pick !== l.id ? '<div><button data-act="retry">再试一次</button></div>' : '');
    }
  ];

  function grid() {
    var q = ui.search.trim().toLowerCase();
    var list = path().filter(function (l) {
      if (ui.cat !== 'all' && l.cat !== ui.cat) return false;
      return !q || [l.name, l.en, l.one, l.case, l.use, l.ai, l.intent, l.pain, (l.story || []).join('')].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    return list.length ? list.map(card).join('') : '<p class="sub">没有找到。换个词试试。</p>';
  }

  // 重画时留住正在用的编辑器，光标、撤销记录和运行结果都不丢
  function placeEditor(old, focus) {
    if (!PP.editor) return; // 脚本还没到
    var slot = main.querySelector('[data-editor]');
    if (!slot) return PP.editor.stop();
    var id = slot.dataset.editor, code = find(id).code;
    if (old && old.dataset.editor === id) {
      slot.replaceWith(old);
      if (old.contains(focus)) focus.focus({ preventScroll: true });
      return;
    }
    PP.editor.mount(slot, {
      code: source(code), draft: ui.drafts[id],
      fallback: function () { return run(code); },
      save: function (text) {
        if (text === null) delete ui.drafts[id]; else ui.drafts[id] = text;
        remember(DRAFT_KEY, JSON.stringify(ui.drafts));
      }
    });
  }

  // ---------- 渲染与路由 ----------
  function render() {
    var lesson = ui.route.indexOf('lesson-') === 0 ? find(ui.route.slice(7)) : null;
    var name = lesson ? 'lesson' : (views[ui.route] && ui.route !== 'lesson' ? ui.route : 'home');
    var focus = document.activeElement, key = focus && main.contains(focus) ? (focus.id ? '#' + focus.id : focus.dataset.act ? '[data-act="' + focus.dataset.act + '"][data-v="' + focus.dataset.v + '"]' : '') : '';
    var editor = main.querySelector('[data-editor]');
    main.innerHTML = views[name](lesson);
    placeEditor(editor, focus);
    var boot = document.getElementById('boot');
    if (boot) boot.remove();
    if (key) { var again = main.querySelector(key); if (again && !again.disabled) again.focus({ preventScroll: true }); }
    if (lesson && (!ui.last || ui.last.id !== lesson.id || ui.last.step !== ui.step || ui.last.mode !== ui.mode)) {
      ui.last = { id: lesson.id, step: ui.step, mode: ui.mode };
      remember(LAST_KEY, JSON.stringify(ui.last));
    }
    document.body.classList.toggle('present', ui.present && name === 'lesson');
    document.body.classList.toggle('in-lesson', name === 'lesson');
    document.documentElement.dataset.mode = ui.mode;
    document.getElementById('nav').innerHTML = NAV.map(function (route, i) {
      var on = route === name || (name === 'studio' && route === 'students') || (name === 'lesson' && route === 'library');
      return '<a href="#' + route + '"' + (on ? ' aria-current="page"' : '') + '>' + MODES[ui.mode].nav[i] + '</a>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#modes button'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === ui.mode));
    });
    document.getElementById('where').textContent = store.where();
    document.body.classList.toggle('welcome', name === 'home' && !ui.chosen);
    guide(name);
  }
  // 新手引导只在课程页和首页出现
  function guide(name) {
    if ((location.hash.slice(1) || 'home') !== ui.route) return; // 马上要换页，等下一次
    var page = name === 'lesson' ? 'lesson' : name === 'home' && ui.chosen ? 'home' : null;
    if (!page || ui.present) return PP.tour.close();
    PP.tour.show(page, ui.replay);
    ui.replay = false;
  }

  function go() {
    var route = location.hash.slice(1) || 'home';
    if (route !== ui.route) {
      ui.route = route; resetLesson(); ui.confirm = null; ui.note = '';
      ui.step = ui.resume; ui.resume = 0;
      window.scrollTo(0, 0);
    }
    render();
  }
  function open(id) {
    if (location.hash === '#lesson-' + id) go(); else location.hash = 'lesson-' + id;
  }

  // ---------- 动作：每个按钮对应一条命令 ----------
  var actions = {
    choose: function (v) {
      setMode(v);
      var first = path()[0];
      if (first) open(first.id);
    },
    browse: function () { setMode(ui.mode); },
    resume: function (v) {
      ui.resume = ui.last && ui.last.id === v && ui.last.mode === ui.mode ? ui.last.step : 0;
      open(v);
    },
    cat: function (v) { ui.cat = v; },
    mode: setMode,
    reveal: function () { ui.reveal = true; },
    grade: function (v) {
      var id = ui.route.slice(7);
      ui.graded = v;
      if (v === 'yes') finish(id); else setDone(id, false);
    },
    step: function (v) {
      ui.step = Math.max(0, Math.min(4, Number(v))); ui.pick = null; ui.reveal = false; ui.graded = null; ui.celebrate = null;
      window.scrollTo(0, 0);
    },
    present: function () { ui.present = !ui.present; },
    done: function (v) { if (learned(student(), v)) setDone(v, false); else finish(v); },
    toy: function (v) { var l = find(ui.toy.id); ui.toy.msg = l.toy.acts[v][1](ui.toy.s); },
    pick: function (v) { ui.pick = v; var id = ui.route.slice(7); if (v === id) finish(id); },
    retry: function () { ui.pick = null; },
    symptom: function (v) { ui.symptom = Number(v); setTimeout(function () { var rx = document.getElementById('rx'); if (rx) rx.scrollIntoView({ block: 'nearest' }); }); },
    arena: function (v) {
      var pool = lessons().filter(function (l) { return (isPro() ? l.pain : l.case) && (v === 'all' || ['base', 'make', 'build', 'act'].indexOf(l.cat) >= 0); });
      for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
      if (pool.length) ui.arena = { ids: pool.slice(0, 8).map(function (l) { return l.id; }), i: 0, score: 0, pick: null, wrong: [] };
    },
    'arena-pick': function (v) {
      var a = ui.arena, id = a.ids[a.i];
      a.pick = v;
      if (v === id) a.score++; else a.wrong.push(id);
      if (a.kind === 'review') reviewed(id, v === id);
    },
    review: function () {
      var ids = due(student()).slice(0, 5).map(function (l) { return l.id; });
      if (!ids.length) return;
      ui.critic = null;
      ui.arena = { kind: 'review', ids: ids, i: 0, score: 0, pick: null, wrong: [] };
      location.hash = 'quiz';
    },
    critic: function () { ui.arena = null; ui.critic = { i: 0, score: 0, pick: null }; window.scrollTo(0, 0); },
    'critic-pick': function (v) { ui.critic.pick = v; if (v === PP.reviews[ui.critic.i].answer) ui.critic.score++; },
    'critic-next': function () {
      var c = ui.critic, st = student();
      c.i++; c.pick = null;
      if (c.i >= PP.reviews.length && st) store.update(function () { st.bestCode = { score: c.score, total: PP.reviews.length }; });
      window.scrollTo(0, 0);
    },
    'critic-end': function () { ui.critic = null; },
    'arena-next': function () {
      var a = ui.arena, st = student();
      a.i++; a.pick = null;
      if (a.i >= a.ids.length && st && a.kind !== 'review') store.update(function () { st[isPro() ? 'bestPro' : 'best'] = { score: a.score, total: a.ids.length }; });
      window.scrollTo(0, 0);
    },
    'arena-end': function () { ui.arena = null; },
    'pick-student': function (v) { store.update(function (s) { s.current = v; }); },
    'del-student': function (v) {
      if (ui.confirm !== v) { ui.confirm = v; return; }
      ui.confirm = null;
      store.update(function (s) {
        s.students = s.students.filter(function (x) { return x.id !== v; });
        if (s.current === v) s.current = s.students[0] ? s.students[0].id : null;
      });
    },
    reset: function (v) {
      var isCustom = store.get().custom.some(function (x) { return x.id === v; });
      if (isCustom && ui.confirm !== v) { ui.confirm = v; return; }
      ui.confirm = null;
      store.update(function (s) {
        delete s.edits[v];
        s.custom = s.custom.filter(function (x) { return x.id !== v; });
      });
      ui.note = isCustom ? '已删除。' : '已恢复原文。';
    },
    copy: function (v, el) {
      var box = document.getElementById(el.dataset.from);
      var fail = function () { box.select(); el.textContent = '请按 Ctrl/⌘ + C'; };
      if (!navigator.clipboard) return fail();
      navigator.clipboard.writeText(box.value).then(function () { el.textContent = '已复制'; }, fail);
    }
  };

  var forms = {
    student: function () {
      var name = document.getElementById('name').value.trim();
      if (!name) return;
      var id = 's' + Date.now().toString(36);
      document.getElementById('name').value = '';
      store.update(function (s) { s.students.push({ id: id, name: name, done: {}, pro: {}, best: null }); s.current = id; });
    },
    edit: function () {
      var id = (find(ui.studio) || lessons(true)[0]).id;
      var change = {
        one: document.getElementById('e-one').value.trim(),
        play: document.getElementById('e-play').value.trim(),
        note: document.getElementById('e-note').value.trim(),
        hidden: document.getElementById('e-hidden').checked
      };
      ui.note = '已保存。';
      store.update(function (s) {
        var own = s.custom.filter(function (x) { return x.id === id; })[0];
        if (own) Object.assign(own, change); else s.edits[id] = change;
      });
    },
    new: function () {
      var val = function (id) { return document.getElementById(id).value.trim(); };
      var l = {
        id: 'my-' + Date.now().toString(36), cat: val('n-cat'), pic: '🧩', name: val('n-name'), level: 2, one: val('n-one'),
        story: val('n-story').split('\n').filter(Boolean), case: val('n-case'), code: val('n-code')
      };
      if (!l.name || !l.one) return;
      ui.studio = l.id; ui.note = '已添加“' + l.name + '”。';
      store.update(function (s) { s.custom.push(l); });
    },
    restore: function () {
      var ok = store.restore(document.getElementById('restore').value);
      ui.note = ok ? '已恢复。' : '这段文字不是有效的备份，数据没有改动。';
      render();
    }
  };

  main.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    actions[el.dataset.act](el.dataset.v, el);
    if (el.dataset.act !== 'copy') render();
    // 刚学会时把庆祝卡片带进视野
    var party = ['pick', 'grade', 'done'].indexOf(el.dataset.act) >= 0 && document.getElementById('celebrate');
    if (party) party.scrollIntoView({ block: 'center' });
  });
  main.addEventListener('submit', function (e) { e.preventDefault(); forms[e.target.dataset.form](); });
  main.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'who') store.update(function (s) { s.current = t.value; });
    else if (t.id === 'studio-pick') { ui.studio = t.value; ui.confirm = null; ui.note = ''; render(); }
    else if (t.dataset.done) setDone(t.dataset.done, t.checked);
  });
  main.addEventListener('input', function (e) {
    if (e.target.id !== 'search') return;
    ui.search = e.target.value;
    document.getElementById('grid').innerHTML = grid();
  });
  document.addEventListener('keydown', function (e) {
    if (ui.route.indexOf('lesson-') !== 0 || document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { actions.step(ui.step + 1); render(); }
    else if (e.key === 'ArrowLeft') { actions.step(ui.step - 1); render(); }
    else if (e.key === 'Escape' && ui.present) { ui.present = false; render(); }
  });
  document.getElementById('modes').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) { setMode(b.dataset.mode); render(); }
  });
  document.getElementById('help').addEventListener('click', function () {
    ui.replay = true; ui.present = false;
    if (ui.route.indexOf('lesson-') === 0 || ui.route === 'home') return render();
    ui.chosen = true;
    location.hash = 'home';
  });
  window.addEventListener('hashchange', go);
  document.addEventListener('DOMContentLoaded', function () { placeEditor(); }); // 此时 editor.js 已到位
  store.subscribe(function (dataChanged) {
    if (dataChanged) render(); else document.getElementById('where').textContent = store.where();
  });

  function start(data) {
    Object.assign(ui, data && data.ui);
    go();
    store.connect();
  }
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return { ui: ui }; });
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
