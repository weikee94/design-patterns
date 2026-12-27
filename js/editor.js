// 极简代码编辑器：透明的 textarea 盖在着色的 pre 上，撤销、选中、输入法和手机键盘都用浏览器自带的。
// 代码在 Worker 里运行：碰不到页面和进度，死循环也不会卡住。
PP.editor = (function () {
  var IDLE = 400;      // 停下多久自动运行
  var LIMIT = 1000;    // 同步代码最多跑多久
  var LINES = 200;     // 最多显示多少行输出
  var TOKENS = new RegExp([
    '(\\/\\/.*|\\/\\*[\\s\\S]*?(?:\\*\\/|$))',
    '(\'(?:\\\\.|[^\'\\\\\\n])*\'?|"(?:\\\\.|[^"\\\\\\n])*"?|`(?:\\\\[\\s\\S]|[^`\\\\])*`?)',
    '\\b(async|await|break|case|catch|class|const|continue|default|delete|do|else|extends|false|finally|for|function|get|if|in|instanceof|let|new|null|of|return|set|static|super|switch|this|throw|true|try|typeof|undefined|var|void|while|yield)\\b',
    '\\b(\\d[\\w.]*)',
    '([A-Za-z_$][\\w$]*)(?=\\s*\\()',
    '([（）；，。：“”‘’【】｛｝！？＝＋])'
  ].join('|'), 'g');
  var KINDS = ['comment', 'string', 'keyword', 'number', 'call', 'bad'];
  var WIDE = '（）；，。：“”‘’【】｛｝！？＝＋', NARROW = '();,.:""\'\'[]{}!?=+';
  var mac = /Mac|iPhone|iPad/.test(navigator.platform);
  var stopCurrent = function () {};

  function esc(v) { return v.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function highlight(code) {
    var html = '', at = 0;
    code.replace(TOKENS, function (text) {
      var groups = Array.prototype.slice.call(arguments, 1, 7), start = arguments[7];
      var kind = KINDS[groups.findIndex(function (g) { return g !== undefined; })];
      html += esc(code.slice(at, start)) + '<span class="t-' + kind + '">' + esc(text) + '</span>';
      at = start + text.length;
    });
    return html + esc(code.slice(at)) + '\n';
  }

  // 用中文输入法最容易犯的错：引号外面出现中文标点
  function wideMark(code) {
    var found = null;
    code.replace(TOKENS, function () {
      if (arguments[6] && !found) found = { mark: arguments[6], line: code.slice(0, arguments[7]).split('\n').length };
    });
    return found;
  }

  function explain(message, code, line) {
    var text = String(message).replace(/^Uncaught (Error: )?/, ''), m;
    var wide = /SyntaxError/.test(text) && wideMark(code);
    if (wide) return { line: wide.line, text: '这里有中文标点 ' + wide.mark + ' ，换成英文的 ' + NARROW.charAt(WIDE.indexOf(wide.mark)) };
    // 错在最后一行之后，说明是前面的括号没关上
    if (/Unexpected end of input|missing \) after/.test(text) || (/SyntaxError/.test(text) && line > code.split('\n').length)) return { text: '代码没写完，可能少了 } 或 )' };
    if ((m = text.match(/ReferenceError: (\S+) is not defined/))) {
      return { text: /^(document|window|alert)$/.test(m[1]) ? '这里没有网页，用 console.log 看结果' : '找不到 ' + m[1] + '，看看名字有没有写错' };
    }
    if ((m = text.match(/TypeError: (.+) is not a function/))) return { text: m[1] + ' 不是函数，不能加括号调用' };
    if (/Assignment to constant/.test(text)) return { text: 'const 定义的变量不能重新赋值，要改就用 let' };
    if (/SyntaxError/.test(text)) return { text: '这里的写法不对，看看前后的括号、引号和逗号（' + text.replace('SyntaxError: ', '') + '）' };
    return { text: text };
  }

  // 这个函数会转成文字放进 Worker 里执行，不能用到外面的变量
  function prelude(max) {
    var send = self.postMessage.bind(self), count = 0;
    function show(v, depth) {
      if (typeof v === 'string') return depth ? "'" + v + "'" : v;
      if (typeof v === 'function') return '[函数 ' + (v.name || '匿名') + ']';
      if (!v || typeof v !== 'object') return typeof v === 'bigint' ? v + 'n' : String(v);
      if (v instanceof Error) return String(v);
      if (depth > 2) return Array.isArray(v) ? '[…]' : '{…}';
      var each = function (x) { return show(x, depth + 1); };
      var few = function (list) { return list.slice(0, 50).map(each).concat(list.length > 50 ? '…' : []).join(', '); };
      if (Array.isArray(v)) return '[' + few(v) + ']';
      if (v instanceof Set) return 'Set {' + few(Array.from(v)) + '}';
      if (v instanceof Map) return 'Map {' + Array.from(v).slice(0, 50).map(function (p) { return each(p[0]) + ' → ' + each(p[1]); }).join(', ') + '}';
      var type = v.constructor && v.constructor !== Object && v.constructor.name;
      return (type ? type + ' ' : '') + '{' + Object.keys(v).slice(0, 50).map(function (k) { return k + ': ' + each(v[k]); }).join(', ') + '}';
    }
    function log() {
      if (++count > max + 1) return;
      send({ log: count > max ? '…只显示前 ' + max + ' 行' : Array.prototype.map.call(arguments, function (v) { return show(v, 0); }).join(' ') });
    }
    ['log', 'info', 'warn', 'error', 'debug'].forEach(function (k) { console[k] = log; });
    self.addEventListener('unhandledrejection', function (e) { send({ fail: 'Uncaught ' + e.reason }); });
    Object.defineProperty(self, '__done', { value: function () { send({ done: true }); } });
    send({ start: true });
  }

  // 结果通过 report({ out, error, line, syntax }) 送回；返回停止函数
  function execute(code, report, blocked) {
    var out = [], started = false, done = false, over = false, timer, worker, url;
    function stop() { over = true; clearTimeout(timer); if (worker) worker.terminate(); if (url) URL.revokeObjectURL(url); }
    function fail(message, line) {
      var why = explain(message, code, line);
      line = why.line || line;
      stop();
      report({ out: out, error: why.text, line: line && Math.min(line, code.split('\n').length), syntax: !started });
    }
    function tooLong() { stop(); report({ out: out, error: '跑了太久，已经停下。看看循环会不会结束' }); }
    try {
      // 前置代码压成一行，报错的行号减 1 就是学员看到的行号
      url = URL.createObjectURL(new Blob(['(' + prelude.toString().replace(/\n\s*/g, ' ') + ')(' + LINES + ');\n' + code + '\n;__done();'], { type: 'text/javascript' }));
      worker = new Worker(url);
    } catch (e) { stop(); blocked(); return stop; }
    timer = setTimeout(tooLong, 5000); // 等 Worker 启动
    worker.onmessage = function (e) {
      var m = e.data;
      if (over || !m) return;
      if (m.start) { started = true; clearTimeout(timer); timer = setTimeout(tooLong, LIMIT); }
      else if (m.fail) fail(m.fail);
      else if (m.done) {
        done = true; clearTimeout(timer); timer = setTimeout(stop, 10000); // 留点时间给 setTimeout 之类的回调
        report({ out: out });
      } else if (typeof m.log === 'string') { out.push(m.log); if (done) report({ out: out }); }
    };
    worker.onerror = function (e) {
      if (over) return;
      e.preventDefault();
      if (!e.message && !started) { stop(); blocked(); } // 页面的安全策略不许开 Worker
      else fail(e.message, e.lineno - 1);
    };
    return stop;
  }

  // opts: code 原始示例，draft 上次改到一半的内容，save(text|null) 记住修改，fallback() 不能开 Worker 时运行原始示例
  function mount(box, opts) {
    box.innerHTML = '<div class="ed"><div class="ed-in"><i class="ed-err" hidden></i><pre aria-hidden="true"></pre>' +
      '<textarea aria-label="示例代码，可以修改" aria-describedby="ed-tip" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div></div>' +
      '<div class="row"><button type="button" class="toybtn" data-ed="run">运行看看<kbd>' + (mac ? '⌘' : 'Ctrl') + ' ↵</kbd></button>' +
      '<button type="button" data-ed="swap" hidden></button><span class="sub" id="ed-tip">点代码直接改，结果会跟着变。<span class="sr">按 Esc 再按 Tab 离开编辑框。</span></span></div>' +
      '<div class="ed-result" role="status" hidden><pre class="out"></pre><p class="ed-why" hidden></p></div>';
    var $ = function (q) { return box.querySelector(q); };
    var area = $('textarea'), paint = $('.ed pre'), mark = $('.ed-err'), swap = $('[data-ed="swap"]');
    var result = $('.ed-result'), outEl = $('.out'), whyEl = $('.ed-why');
    var timer, halt = function () {}, mine = null, tabs = false, reveal = false;

    function stop() { clearTimeout(timer); halt(); }
    function draw() {
      var changed = area.value !== opts.code;
      paint.innerHTML = highlight(area.value);
      mark.hidden = true;
      swap.hidden = !changed && mine === null;
      swap.textContent = changed ? '还原示例' : '找回我的修改';
    }
    function report(r) {
      result.hidden = false;
      // 语法错误多半是还没打完：上次的结果先留着，只是变淡
      if (!r.syntax) outEl.textContent = r.out.join('\n') || (r.error ? '' : '（没有输出，用 console.log 打印看看）');
      outEl.hidden = !outEl.textContent;
      outEl.classList.toggle('old', !!r.syntax);
      whyEl.hidden = !r.error;
      whyEl.textContent = r.error ? (r.line ? '第 ' + r.line + ' 行：' : '') + r.error : '';
      mark.hidden = !(r.error && r.line);
      if (r.line) mark.style.setProperty('--n', r.line - 1);
      // 自己点的运行才滚到结果；边改边跑时页面不动
      if (reveal) { reveal = false; result.scrollIntoView({ block: 'nearest' }); }
    }
    function run() {
      stop();
      halt = execute(area.value, report, function () {
        report(area.value === opts.code ? { out: [opts.fallback()] } : { out: [], error: '这个页面不允许运行改过的代码，请在浏览器里直接打开' });
      });
    }
    // 走浏览器的插入命令，⌘Z 才能撤销
    function insert(text, from, to) {
      area.setSelectionRange(from, to);
      var ok = false;
      try { ok = document.execCommand(text ? 'insertText' : 'delete', false, text); } catch (e) { /* 用下面的办法 */ }
      if (!ok) { area.setRangeText(text, from, to, 'end'); area.dispatchEvent(new Event('input', { bubbles: true })); }
    }
    function indent(back) {
      var v = area.value, a = area.selectionStart, b = area.selectionEnd;
      if (!back && a === b) return insert('  ', a, b);
      var head = v.lastIndexOf('\n', a - 1) + 1;
      var tail = v.indexOf('\n', b > a && v.charAt(b - 1) === '\n' ? b - 1 : b);
      if (tail < 0) tail = v.length;
      var old = v.slice(head, tail), next = old.replace(/^.*$/gm, function (x) { return back ? x.replace(/^ {1,2}/, '') : x && '  ' + x; });
      if (next === old) return;
      insert(next, head, tail);
      if (a === b) area.setSelectionRange(Math.max(head, a + next.length - old.length), Math.max(head, a + next.length - old.length));
      else area.setSelectionRange(head, head + next.length);
    }
    function newline() {
      var v = area.value, a = area.selectionStart, b = area.selectionEnd;
      var pad = v.slice(v.lastIndexOf('\n', a - 1) + 1, a).match(/^ */)[0];
      var opened = /[{([]\s*$/.test(v.slice(0, a)) && /[{([] *$/.test(v.slice(v.lastIndexOf('\n', a - 1) + 1, a));
      var closing = opened && /[})\]]/.test(v.charAt(b));
      insert('\n' + pad + (opened ? '  ' : '') + (closing ? '\n' + pad : ''), a, b);
      if (closing) area.setSelectionRange(a + pad.length + 3, a + pad.length + 3);
    }

    area.addEventListener('focus', function () { tabs = false; });
    area.addEventListener('pointerdown', function () { setTimeout(function () { tabs = true; }); });
    area.addEventListener('input', function () {
      tabs = true;
      if (area.value !== opts.code) mine = null;
      draw();
      opts.save(area.value === opts.code ? null : area.value);
      clearTimeout(timer);
      timer = setTimeout(run, IDLE);
    });
    area.addEventListener('keydown', function (e) {
      if (e.isComposing || e.keyCode === 229) return; // 输入法选字时不插手
      var a = area.selectionStart, line = area.value.slice(area.value.lastIndexOf('\n', a - 1) + 1, a);
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); reveal = true; run(); }
      else if (e.key === 'Enter' && !e.shiftKey && !e.altKey) { e.preventDefault(); newline(); }
      // 只用键盘走过来、还没动手改时，Tab 照常移到下一个控件，不把人困住
      else if (e.key === 'Tab' && tabs && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); indent(e.shiftKey); }
      else if (e.key === 'Escape') tabs = false;
      else if (/^[})\]]$/.test(e.key) && a === area.selectionEnd && /^ {2,}$/.test(line)) { e.preventDefault(); insert(e.key, a - 2, a); }
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ed]');
      if (!b) return;
      if (b === swap) {
        var back = area.value !== opts.code, keep = back ? area.value : null, text = back ? opts.code : mine;
        area.focus({ preventScroll: true });
        insert(text, 0, area.value.length);
        mine = keep;
        draw();
        swap.focus({ preventScroll: true });
      }
      reveal = true;
      run();
    });

    area.value = typeof opts.draft === 'string' ? opts.draft : opts.code;
    draw();
    stopCurrent();
    stopCurrent = stop;
  }

  return { mount: mount, stop: function () { stopCurrent(); } };
})();
