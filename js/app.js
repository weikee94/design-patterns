(function () {
  var store = PP.store;
  var MODES = {
    easy: { name: '启蒙', steps: ['听故事', '玩一玩', '看代码', '用在哪', '考一考'], nav: ['总览', '课程库', '模式门诊', '闯关测验', '学员', '备课室'] },
    pro: { name: '正常', steps: ['问题', '结构', '实现', '取舍', '自测'], nav: ['总览', '课程库', '问题索引', '测验', '学员', '备课室'] }
  };
  var ROUTES = ['home', 'library', 'clinic', 'quiz', 'students', 'studio'];
  var MODE_KEY = 'pattern-playground-mode';
  var ui = { route: 'home', step: 0, cat: 'all', search: '', toy: null, pick: null, output: null, symptom: null, arena: null, confirm: null, studio: 'factory', present: false, note: '', mode: 'easy', reveal: false };
  try { if (localStorage.getItem(MODE_KEY) === 'pro') ui.mode = 'pro'; } catch (e) { /* 记不住就用默认 */ }
  var main = document.getElementById('main');

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function color(l) { return 'style="--c:' + PP.cats[l.cat].color + '"'; }
  function isPro() { return ui.mode === 'pro'; }
  function catName(k) { return isPro() ? PP.cats[k].pro : PP.cats[k].name; }
  function setMode(mode) {
    if (!MODES[mode] || mode === ui.mode) return;
    ui.mode = mode; ui.step = 0; ui.pick = null; ui.output = null; ui.toy = null; ui.reveal = false; ui.arena = null; ui.present = false;
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) { /* 同上 */ }
  }

  // ---------- 数据 ----------
  function lessons(includeHidden) {
    var s = store.get();
    var all = PP.lessons.map(function (l) {
      var copy = Object.assign({}, l, PP.deep[l.id]), e = s.edits[l.id] || {};
      ['one', 'play', 'note'].forEach(function (k) { if (typeof e[k] === 'string') copy[k] = e[k]; });
      copy.hidden = e.hidden === true;
      return copy;
    }).concat(s.custom);
    return includeHidden ? all : all.filter(function (l) { return !l.hidden; });
  }
  function find(id) { return lessons(true).filter(function (l) { return l.id === id; })[0]; }
  function path() { return lessons().slice().sort(function (a, b) { return (a.level || 1) - (b.level || 1); }); }
  function student() {
    var s = store.get();
    return s.students.filter(function (x) { return x.id === s.current; })[0] || s.students[0];
  }
  function learned(st, id, mode) {
    var bucket = st && ((mode || ui.mode) === 'pro' ? st.pro : st.done);
    return !!(bucket && bucket[id]);
  }
  function both(st, id) { return learned(st, id, 'easy') && learned(st, id, 'pro'); }
  function setDone(id, on) {
    var st = student(), key = isPro() ? 'pro' : 'done';
    if (!st) return;
    store.update(function () {
      if (!st[key]) st[key] = {};
      if (on) st[key][id] = Date.now(); else delete st[key][id];
    });
  }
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
  function tower(st) {
    var done = lessons().filter(function (l) { return learned(st, l.id); });
    return '<div class="tower" role="img" aria-label="积木塔，共 ' + done.length + ' 块">' +
      done.map(function (l) { return '<i ' + color(l) + ' title="' + esc(l.name) + '"></i>'; }).join('') + '</div>';
  }
  function who() {
    var s = store.get();
    if (!s.students.length) return '<a class="btn" href="#students">先添加一位学员</a>';
    return '<label class="row">' + (isPro() ? '学员' : '正在教') + ' <select id="who">' + s.students.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === student().id ? ' selected' : '') + '>' + esc(x.name) + '</option>';
    }).join('') + '</select></label>';
  }

  // ---------- 页面 ----------
  var views = {
    home: function () {
      if (isPro()) return proHome();
      var st = student(), all = lessons(), list = path();
      var next = list.filter(function (l) { return !learned(st, l.id); })[0];
      var count = all.filter(function (l) { return learned(st, l.id); }).length;
      return '<div class="row between"><h1>今天教什么？</h1>' + who() + '</div>' + method() +
        '<div class="two">' +
        (next ? '<div class="panel"><p class="sub">下一课</p><div class="row"><span class="pic">' + esc(next.pic) + '</span><h2>' + esc(next.name) + '</h2></div><p>' + esc(next.one) + '</p><div><a class="btn primary" href="#lesson-' + esc(next.id) + '">开始上课</a></div></div>'
          : '<div class="panel"><h2>全部学会了</h2><p>可以让学员反过来教你一遍。</p></div>') +
        '<div class="panel"><p class="sub">' + (st ? esc(st.name) + ' 的积木塔' : '积木塔') + '</p><h2>' + count + ' / ' + all.length + ' 块</h2>' + tower(st) +
        '<p class="sub">' + (st && st.best ? '最近闯关：' + st.best.score + ' / ' + st.best.total : '还没有闯过关') + '</p></div></div>' +
        '<div class="panel"><h2>积木地图</h2><p class="sub">点任意一块开始。彩色表示当前学员已经学会。</p><div class="map">' +
        Object.keys(PP.cats).map(function (key) {
          return '<div class="map-row"><span>' + PP.cats[key].name + '</span><div class="blocks">' + all.filter(function (l) { return l.cat === key; }).map(function (l) {
            return '<a class="block' + (learned(st, l.id) ? ' on' : '') + '" ' + color(l) + ' href="#lesson-' + esc(l.id) + '" title="' + esc(l.name) + '" aria-label="' + esc(l.name) + '">' + esc(l.pic) + '</a>';
          }).join('') + '</div></div>';
        }).join('') + '</div></div>' +
        '<div class="panel"><h2>AI 会搬积木，你要会看图纸</h2><p class="sub">给 5 岁小孩的说法：机器人搭积木很快，可是搭城堡还是搭桥，要你告诉它。</p><div class="comic">' +
        '<div class="frame"><b>1</b>叫得出名字。说“用策略模式”，比描述半天清楚。</div>' +
        '<div class="frame"><b>2</b>看得出毛病。AI 写的代码能跑，不代表以后好改。</div>' +
        '<div class="frame"><b>3</b>敢说不需要。模式用多了，和不会用一样麻烦。</div></div></div>';
    },

    library: function () {
      var chips = [['all', '全部']].concat(Object.keys(PP.cats).map(function (k) { return [k, catName(k)]; }));
      return '<h1>课程库</h1><div class="row">' + chips.map(function (c) {
        return '<button data-act="cat" data-v="' + c[0] + '" aria-pressed="' + (ui.cat === c[0]) + '">' + c[1] + '</button>';
      }).join('') + '</div><label class="field">找一课<input id="search" type="search" placeholder="' + (isPro() ? '试试：缓存、解耦、首屏' : '试试：遥控器、缓存、if else') + '" value="' + esc(ui.search) + '"></label><div class="grid" id="grid">' + grid() + '</div>';
    },

    lesson: function (l) {
      var st = student(), list = path();
      var at = list.findIndex(function (x) { return x.id === l.id; });
      var next = list[at + 1];
      return '<div class="row between"><a href="#library">返回课程库</a><div class="row">' + who() +
        '<button data-act="present" aria-pressed="' + ui.present + '">投屏模式</button></div></div>' +
        '<div class="row">' + (isPro() ? '' : '<span class="pic">' + esc(l.pic) + '</span>') + '<div><h1>' + esc(l.name) + '</h1><p class="sub">' + esc(l.en || '') + ' · ' + PP.cats[l.cat].tip + '</p></div></div>' +
        '<p class="say">' + esc((isPro() && l.intent) || l.one) + '</p>' +
        '<div class="steps">' + MODES[ui.mode].steps.map(function (name, i) {
          return '<button data-act="step" data-v="' + i + '" aria-pressed="' + (ui.step === i) + '">' + (i + 1) + ' ' + name + '</button>';
        }).join('') + '</div>' + (isPro() ? proStep : stepView)[ui.step](l) +
        '<div>' + switcher() + '</div>' +
        '<div class="row between"><button data-act="step" data-v="' + (ui.step - 1) + '"' + (ui.step === 0 ? ' disabled' : '') + '>上一步</button>' +
        (st ? '<button data-act="done" data-v="' + esc(l.id) + '" aria-pressed="' + learned(st, l.id) + '">' + (learned(st, l.id) ? '✓ 学会了' : '标记为学会') + '</button>' : '') +
        (ui.step < 4 ? '<button class="primary" data-act="step" data-v="' + (ui.step + 1) + '">下一步</button>'
          : next ? '<a class="btn primary" href="#lesson-' + esc(next.id) + '">下一课：' + esc(next.name) + '</a>' : '<a class="btn primary" href="#home">回总览</a>') + '</div>';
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
      var a = ui.arena, st = student();
      if (!a) {
        return (isPro() ? '<h1>测验</h1><p class="sub">8 道工程问题：读一个现象，选最合适的模式。成绩记在当前学员的正常模式下。</p>'
          : '<h1>闯关测验</h1><p class="sub">8 道情景题：听一个麻烦，选一块积木。成绩记在当前学员名下。</p>') + who() +
          '<div class="row"><button class="primary" data-act="arena" data-v="core">考设计模式</button><button data-act="arena" data-v="all">全部混合考</button></div>';
      }
      if (a.i >= a.ids.length) {
        return '<h1>' + (isPro() ? '测验结束' : '闯关结束') + '</h1><div class="panel"><h2>' + a.score + ' / ' + a.ids.length + '</h2>' + (isPro() ? '' : '<p class="pic" aria-hidden="true">' + '⭐'.repeat(Math.max(1, Math.round(a.score / a.ids.length * 3))) + '</p>') +
          (a.wrong.length ? '<p>再看一看这几课：</p><div class="grid">' + a.wrong.map(find).filter(Boolean).map(card).join('') + '</div>' : '<p>全部答对。</p>') +
          '<div><button class="primary" data-act="arena-end">再来一次</button></div></div>';
      }
      var l = find(a.ids[a.i]);
      if (!l) { ui.arena = null; return views.quiz(); }
      return '<div class="row between"><h1>第 ' + (a.i + 1) + ' / ' + a.ids.length + ' 题</h1><button data-act="arena-end">退出</button></div>' +
        question(l, a.pick, 'arena-pick', 4) +
        (a.pick ? '<div><button class="primary" data-act="arena-next">' + (a.i + 1 === a.ids.length ? '看成绩' : '下一题') + '</button></div>' : '');
    },

    students: function () {
      var s = store.get(), all = lessons(), st = student(), keys = Object.keys(PP.cats);
      return '<h1>学员</h1><p class="sub">下面显示的是' + MODES[ui.mode].name + '模式的进度，切换模式可看另一套。“双模式”指两种都学会。</p><form class="row" data-form="student"><label class="field">新学员名字<input id="name" maxlength="30" required></label><button class="primary">添加</button></form>' +
        (s.students.length ? '<div class="panel table"><table><thead><tr><th>学员</th>' + keys.map(function (k) { return '<th>' + catName(k) + '</th>'; }).join('') + '<th>双模式</th><th>测验</th><th></th></tr></thead><tbody>' +
          s.students.map(function (x) {
            return '<tr><td><button data-act="pick-student" data-v="' + esc(x.id) + '" aria-pressed="' + (x.id === st.id) + '">' + esc(x.name) + '</button></td>' +
              keys.map(function (k) {
                var group = all.filter(function (l) { return l.cat === k; });
                return '<td>' + group.filter(function (l) { return learned(x, l.id); }).length + '/' + group.length + '</td>';
              }).join('') +
              '<td>' + all.filter(function (l) { return both(x, l.id); }).length + '/' + all.length + '</td>' +
              '<td>' + (best(x) ? best(x).score + '/' + best(x).total : '—') + '</td><td><button data-act="del-student" data-v="' + esc(x.id) + '">' + (ui.confirm === x.id ? '确认删除' : '删除') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="panel"><h2>' + esc(st.name) + ' 学会了哪些</h2>' + tower(st) + '<div class="checks">' + all.map(function (l) {
            return '<label><input type="checkbox" id="c-' + esc(l.id) + '" data-done="' + esc(l.id) + '"' + (learned(st, l.id) ? ' checked' : '') + '> ' + esc(l.name) + '</label>';
          }).join('') + '</div></div>'
          : '<p class="sub">还没有学员。添加一位，就能记录他的积木塔。</p>');
    },

    studio: function () {
      var all = lessons(true);
      var l = find(ui.studio) || all[0];
      var custom = store.get().custom.some(function (x) { return x.id === l.id; });
      return '<h1>备课室</h1><p class="sub">这里改的是启蒙模式的讲法，只影响你看到的版本。隐藏课程对两种模式都生效。</p>' +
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

  // ---------- 两种模式共用的零件 ----------
  function method() {
    return '<p class="sub">双模式学习：先用正常模式弄懂，再切到启蒙模式讲给别人听。讲得清楚才算真会。</p>';
  }
  function switcher() {
    var other = isPro() ? 'easy' : 'pro';
    return '<button data-act="mode" data-v="' + other + '">换成' + MODES[other].name + '模式看这一课</button>';
  }

  function proHome() {
    var st = student(), all = lessons();
    var next = path().filter(function (l) { return !learned(st, l.id); })[0];
    var count = all.filter(function (l) { return learned(st, l.id); }).length;
    var mastered = all.filter(function (l) { return both(st, l.id); }).length;
    return '<div class="row between"><h1>今天学什么？</h1>' + who() + '</div>' + method() +
      '<div class="two">' +
      (next ? '<div class="panel"><p class="sub">下一课</p><h2>' + esc(next.name) + '</h2><p>' + esc(next.intent || next.one) + '</p><div><a class="btn primary" href="#lesson-' + esc(next.id) + '">开始学习</a></div></div>'
        : '<div class="panel"><h2>正常模式全部完成</h2><p>切到启蒙模式，试着把它们讲出来。</p></div>') +
      '<div class="panel"><p class="sub">' + (st ? esc(st.name) + ' 的进度' : '进度') + '</p><h2>' + count + ' / ' + all.length + ' 课</h2>' +
      '<p>双模式掌握 ' + mastered + ' 课</p><p class="sub">' + (best(st) ? '最近测验：' + best(st).score + ' / ' + best(st).total : '还没有测验记录') + '</p></div></div>' +
      '<div class="panel"><h2>学习路径</h2>' + Object.keys(PP.cats).map(function (key) {
        var group = all.filter(function (l) { return l.cat === key; });
        if (!group.length) return '';
        var n = group.filter(function (l) { return learned(st, l.id); }).length;
        return '<div class="track"><div class="row between"><strong>' + catName(key) + '</strong><span class="sub">' + n + ' / ' + group.length + '</span></div>' +
          '<progress max="' + group.length + '" value="' + n + '" style="--c:' + PP.cats[key].color + '" aria-label="' + catName(key) + '进度"></progress>' +
          '<div class="blocks">' + group.map(function (l) {
            return '<a class="pill' + (learned(st, l.id) ? ' on' : '') + '" href="#lesson-' + esc(l.id) + '">' + (learned(st, l.id) ? '✓ ' : '') + esc(l.name) + '</a>';
          }).join('') + '</div></div>';
      }).join('') + '</div>';
  }

  function missing() {
    return '<div class="panel"><p>这一课还没有正常模式的内容。</p><div>' + switcher() + '</div></div>';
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
    function (l) { return '<h3>改之后</h3>' + stepView[2](l); },
    function (l) {
      if (!l.pros) return missing();
      var related = (l.vs || []).map(function (v) {
        var other = find(v[0]);
        return other && !other.hidden ? '<tr><td><a href="#lesson-' + esc(other.id) + '">' + esc(other.name) + '</a></td><td>' + esc(v[1]) + '</td></tr>' : '';
      }).join('');
      var box = function (title, text) { return '<div class="panel"><h3>' + title + '</h3><p>' + esc(text) + '</p></div>'; };
      return '<div class="two">' + box('收益', l.pros) + box('代价', l.cons) + box('实际场景', l.use) + box('什么时候别用', l.avoid) + box('AI 应用里', l.ai) +
        '<div class="panel"><h3>对 AI 这样说</h3><textarea id="prompt" rows="3" readonly aria-label="给 AI 的提示语">' + esc(l.say) + '</textarea><div><button data-act="copy" data-from="prompt">复制</button></div></div></div>' +
        (related ? '<div class="panel table"><h3>和相近模式的区别</h3><table><tbody>' + related + '</tbody></table></div>' : '');
    },
    function (l) {
      if (!l.ask) return missing();
      return '<div class="panel"><h2>' + esc(l.ask) + '</h2><p class="sub">先自己回答，再看参考答案。</p>' +
        (ui.reveal ? '<p role="status">' + esc(l.answer) + '</p><div class="row">' +
          (student() ? '<button class="primary" data-act="grade" data-v="yes">我答对了</button><button data-act="grade" data-v="no">还没掌握</button>' : '') + '</div>'
          : '<div><button class="primary" data-act="reveal">看参考答案</button></div>') + '</div>';
    }
  ];

  function question(l, picked, act, count) {
    var text = isPro() ? l.pain : l.case || l.one;
    return '<div class="panel"><h2>' + esc(text) + '</h2><p class="sub">' + (isPro() ? '哪个模式最合适？' : '哪块积木能帮忙？') + '</p><div class="options">' +
      options(l, count).map(function (o) {
        var cls = !picked ? '' : o.id === l.id ? 'right' : o.id === picked ? 'wrong' : '';
        return '<button class="' + cls + '" data-act="' + act + '" data-v="' + esc(o.id) + '"' + (picked ? ' disabled' : '') + '>' + (isPro() ? '' : esc(o.pic) + ' ') + esc(o.name) + (cls === 'right' ? '（正确）' : cls === 'wrong' ? '（你选的）' : '') + '</button>';
      }).join('') + '</div>' +
      (picked ? '<p class="say" role="status">' + (picked === l.id ? '答对了！' : '差一点。') + ' ' + esc((isPro() && l.intent) || l.one) + '</p>' : '') + '</div>';
  }

  var stepView = [
    function (l) {
      return '<div class="comic">' + (l.story || []).map(function (t, i) { return '<div class="frame"><b>' + (i + 1) + '</b>' + esc(t) + '</div>'; }).join('') + '</div>' +
        (l.note ? '<div class="panel"><h3>老师备注</h3><p>' + esc(l.note) + '</p></div>' : '');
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
          return '<button class="primary" data-act="toy" data-v="' + i + '">' + esc(a[0]) + '</button>';
        }).join('') + '</div></div>';
      }
      return body + '<div class="two"><div class="panel"><h3>没有电脑也能玩</h3><p>' + esc(l.play || '让学员用自己的话，把故事讲给别人听。') + '</p></div>' +
        (l.map ? '<div class="panel table"><h3>对号入座</h3><table><thead><tr><th>故事里</th><th>代码里</th></tr></thead><tbody>' +
          l.map.map(function (m) { return '<tr><td>' + esc(m[0]) + '</td><td>' + esc(m[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + '</div>';
    },
    function (l) {
      if (!l.code) return '<p class="sub">这一课还没有示例代码。</p>';
      return '<pre><code>' + esc(source(l.code)) + '</code></pre>' +
        (typeof l.code === 'function' ? '<div><button class="primary" data-act="run" data-v="' + esc(l.id) + '">运行看看</button></div>' +
          (ui.output != null ? '<pre class="out" role="status">' + esc(ui.output) + '</pre>' : '') : '') +
        (l.fix ? '<p class="sub">笔记订正：' + esc(l.fix) + '</p>' : '') +
        (l.issue ? '<p class="sub">原始笔记：<a href="https://github.com/weikee94/design-patterns/issues/' + Number(l.issue) + '" target="_blank" rel="noopener">Issue ' + Number(l.issue) + '</a></p>' : '');
    },
    function (l) {
      if (!l.use) return '<p class="sub">这一课还没有补充应用场景。</p>';
      return '<div class="two"><div class="panel"><h3>平时写代码</h3><p>' + esc(l.use) + '</p></div><div class="panel"><h3>AI 时代</h3><p>' + esc(l.ai) + '</p></div>' +
        '<div class="panel"><h3>什么时候别用</h3><p>' + esc(l.avoid) + '</p></div>' +
        '<div class="panel"><h3>对 AI 这样说</h3><textarea id="prompt" rows="3" readonly aria-label="给 AI 的提示语">' + esc(l.say) + '</textarea><div><button data-act="copy" data-from="prompt">复制</button></div></div></div>';
    },
    function (l) {
      if (!l.case) return '<p class="sub">这一课还没有情景题。</p>';
      return question(l, ui.pick, 'pick', 3) + (ui.pick && ui.pick !== l.id ? '<div><button data-act="retry">再试一次</button></div>' : '');
    }
  ];

  function grid() {
    var q = ui.search.trim().toLowerCase();
    var list = lessons().filter(function (l) {
      if (ui.cat !== 'all' && l.cat !== ui.cat) return false;
      return !q || [l.name, l.en, l.one, l.case, l.use, l.ai, l.intent, l.pain, (l.story || []).join('')].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    return list.length ? list.map(card).join('') : '<p class="sub">没有找到。换个词试试。</p>';
  }

  // ---------- 渲染与路由 ----------
  function render() {
    var lesson = ui.route.indexOf('lesson-') === 0 ? find(ui.route.slice(7)) : null;
    var name = lesson ? 'lesson' : (views[ui.route] && ui.route !== 'lesson' ? ui.route : 'home');
    var focus = document.activeElement, key = focus && main.contains(focus) ? (focus.id ? '#' + focus.id : focus.dataset.act ? '[data-act="' + focus.dataset.act + '"][data-v="' + focus.dataset.v + '"]' : '') : '';
    main.innerHTML = views[name](lesson);
    if (key) { var again = main.querySelector(key); if (again && !again.disabled) again.focus({ preventScroll: true }); }
    document.body.classList.toggle('present', ui.present && name === 'lesson');
    document.documentElement.dataset.mode = ui.mode;
    document.getElementById('nav').innerHTML = ROUTES.map(function (route, i) {
      var on = route === name || (name === 'lesson' && route === 'library');
      return '<a href="#' + route + '"' + (on ? ' aria-current="page"' : '') + '>' + MODES[ui.mode].nav[i] + '</a>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#modes button'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === ui.mode));
    });
    document.getElementById('where').textContent = store.where();
  }

  function go() {
    var route = location.hash.slice(1) || 'home';
    if (route !== ui.route) {
      ui.route = route; ui.step = 0; ui.reveal = false; ui.pick = null; ui.output = null; ui.toy = null; ui.confirm = null; ui.note = '';
      window.scrollTo(0, 0);
    }
    render();
  }

  // ---------- 动作：每个按钮对应一条命令 ----------
  var actions = {
    cat: function (v) { ui.cat = v; },
    mode: setMode,
    reveal: function () { ui.reveal = true; },
    grade: function (v) { setDone(ui.route.slice(7), v === 'yes'); },
    step: function (v) { ui.step = Math.max(0, Math.min(4, Number(v))); ui.output = null; ui.pick = null; ui.reveal = false; },
    present: function () { ui.present = !ui.present; },
    done: function (v) { setDone(v, !learned(student(), v)); },
    toy: function (v) { var l = find(ui.toy.id); ui.toy.msg = l.toy.acts[v][1](ui.toy.s); },
    run: function (v) { ui.output = run(find(v).code); },
    pick: function (v) { ui.pick = v; var id = ui.route.slice(7); if (v === id) setDone(id, true); },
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
    },
    'arena-next': function () {
      var a = ui.arena, st = student();
      a.i++; a.pick = null;
      if (a.i >= a.ids.length && st) store.update(function () { st[isPro() ? 'bestPro' : 'best'] = { score: a.score, total: a.ids.length }; });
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
    if (ui.route.indexOf('lesson-') !== 0 || e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { actions.step(ui.step + 1); render(); }
    else if (e.key === 'ArrowLeft') { actions.step(ui.step - 1); render(); }
    else if (e.key === 'Escape' && ui.present) { ui.present = false; render(); }
  });
  document.getElementById('modes').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) { setMode(b.dataset.mode); render(); }
  });
  window.addEventListener('hashchange', go);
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
