// 冒烟测试：走一遍每节课、每个玩具按钮、每段可运行代码，以及管理功能。
// 运行：node test/smoke.js   （需要 playwright）
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route(/^https:/, (r) => r.abort()); // 不依赖外网字体
  const url = 'file://' + path.join(__dirname, '..', 'index.html');
  await page.goto(url);

  // 第一次打开：选讲法，直接进第一课
  assert.strictEqual(await page.locator('.choice').count(), 2);
  await page.click('.choice[data-v="easy"]');
  await page.waitForSelector('.steps');
  assert.ok(page.url().endsWith('#lesson-factory'));
  // 第一次上课有引导，走完四步
  for (let i = 0; i < 3; i++) await page.click('.tour-next');
  assert.ok((await page.textContent('.tourcard')).includes('首页记着'));
  await page.keyboard.press('ArrowRight'); // 引导开着时方向键不翻步骤
  assert.strictEqual(await page.getAttribute('.steps [data-v="0"]', 'aria-pressed'), 'true');
  await page.click('.tour-next');
  assert.strictEqual(await page.locator('dialog.tour').count(), 0);
  // 走到一半回首页，能接着学
  await page.click('.actions [data-v="1"]');
  await page.click('a[href="#home"] >> nth=0');
  // 第一次到首页也有引导，可以跳过
  await page.waitForSelector('dialog.tour');
  await page.click('.tour-skip');
  assert.strictEqual(await page.locator('dialog.tour').count(), 0);
  assert.ok((await page.textContent('.hero')).includes('接着学'));
  assert.strictEqual(await page.locator('main > .panel .tile.now').count(), 1, '首页应显示当前关卡');
  await page.click('.hero button');
  assert.strictEqual(await page.getAttribute('.steps [data-v="1"]', 'aria-pressed'), 'true');

  const lessons = await page.evaluate(() => PP.lessons.map((l) => ({
    id: l.id, name: l.name, cat: l.cat, case: l.case, acts: l.toy.acts.length, runnable: typeof l.code === 'function',
    missing: ['pic', 'name', 'en', 'one', 'story', 'play', 'toy', 'map', 'code', 'use', 'ai', 'avoid', 'say', 'case'].filter((k) => !l[k])
  })));
  assert.strictEqual(new Set(lessons.map((l) => l.id)).size, lessons.length, '课程 id 重复');
  const route = await page.evaluate(() => PP.chapters.flatMap((c) => c[1]));
  assert.deepStrictEqual([...route].sort(), lessons.map((l) => l.id).sort(), '关卡要正好覆盖每一课一次');
  const unknown = await page.evaluate(() => PP.symptoms.flatMap((s) => s.to).filter((id) => !PP.lessons.some((l) => l.id === id)));
  assert.deepStrictEqual(unknown, [], '门诊指向了不存在的课');

  // 启蒙模式：内容齐全，比喻层不许出现术语；评审题指向正确
  const plainProblems = await page.evaluate(() => {
    const jargon = /LLM|鉴权|限流|缓存|Hook|props|import|API|Agent|实例|接口|组件|渲染|中间件|函数|对象|内存|服务器|模型/;
    return PP.lessons.flatMap((l) => {
      const e = PP.easy[l.id];
      if (!e || e.length !== 6 || e.some((x) => !x)) return [l.id + ' 启蒙内容不全'];
      const [why, limit, , daily, ai, stop] = e;
      const kid = PP.easyCases[l.id];
      if (!kid) return [l.id + ' 缺生活情景题'];
      return [why, limit, daily, ai, stop, kid, l.one, ...l.story].filter((t) => jargon.test(t)).map((t) => l.id + ' 有术语: ' + t);
    });
  });
  assert.deepStrictEqual(plainProblems, []);
  const noSteps = await page.evaluate(() => PP.lessons.filter((l) => !PP.steps[l.id] || PP.steps[l.id].length !== 3 || PP.steps[l.id].some((x) => !x)).map((l) => l.id));
  assert.deepStrictEqual(noSteps, [], '缺上手步骤');
  const badReview = await page.evaluate(() => PP.reviews.filter((r) => !r.options.includes(r.answer) || !r.options.includes('none') ||
    r.options.some((id) => id !== 'none' && !PP.lessons.some((l) => l.id === id))).length);
  assert.strictEqual(badReview, 0, '评审题选项有误');

  const outputs = {};
  for (const l of lessons) {
    assert.deepStrictEqual(l.missing, [], l.id + ' 缺字段');
    await page.goto(url + '#lesson-' + l.id);
    assert.ok((await page.textContent('h1')).includes(l.name), l.id);
    await page.click('.steps [data-v="1"]');
    for (let i = 0; i < l.acts; i++) await page.click(`[data-act="toy"][data-v="${i}"]`);
    await page.click('.steps [data-v="2"]');
    if (l.runnable) {
      await page.click('[data-ed="run"]');
      await page.waitForSelector('.ed-result:not([hidden])');
      assert.ok(await page.locator('.ed-why').isHidden(), l.id + ' 示例代码报错');
      outputs[l.id] = await page.textContent('pre.out');
      assert.ok(outputs[l.id] && !/出错了|undefined/.test(outputs[l.id]), l.id + ' 运行结果异常: ' + outputs[l.id]);
    }
    await page.click('.steps [data-v="3"]');
    await page.click('.steps [data-v="4"]');
    assert.strictEqual(await page.locator('.options button').count(), 3, l.id);
    await page.click(`[data-act="pick"][data-v="${l.id}"]`);
    assert.strictEqual(await page.locator('button.right').count(), 1, l.id);
    await page.click('.steps [data-v="2"]');
    assert.strictEqual(await page.locator('.tryit li').count(), 3, l.id + ' 启蒙模式缺上手步骤');
    await page.click('.steps [data-v="4"]');
    await page.click(`[data-act="pick"][data-v="${l.id}"]`);
    assert.strictEqual(await page.locator('#celebrate').count(), 1, l.id + ' 答对后应有庆祝');
  }
  // 正常模式：每课内容齐全、五步可走、自测能记进度
  const deepProblems = await page.evaluate(() => PP.lessons.flatMap((l) => {
    const d = PP.deep[l.id] || {};
    const out = ['intent', 'pain', 'bad', 'roles', 'pros', 'cons', 'vs', 'ask', 'answer'].filter((k) => !d[k]).map((k) => l.id + ' 缺 ' + k);
    for (const [id] of d.vs || []) if (id === l.id || !PP.lessons.some((x) => x.id === id)) out.push(l.id + ' 对比指向错误: ' + id);
    return out;
  }));
  assert.deepStrictEqual(deepProblems, []);
  await page.goto(url + '#home');
  await page.click('#modes [data-mode="pro"]');
  assert.ok((await page.textContent('h1')).includes('今天学什么'));
  assert.ok((await page.textContent('main')).includes(`0 / ${lessons.length} 课`), '两种模式的进度应分开');
  for (const l of lessons) {
    await page.goto(url + '#lesson-' + l.id);
    for (let i = 0; i < 5; i++) {
      await page.click(`.steps [data-v="${i}"]`);
      assert.ok(!/undefined|还没有正常模式/.test(await page.textContent('main')), l.id + ' 第 ' + i + ' 步');
      if (i === 2) assert.strictEqual(await page.locator('.tryit li').count(), 3, l.id + ' 正常模式缺上手步骤');
      assert.strictEqual(await page.evaluate(() => scrollY), 0, l.id + ' 换步后应回到顶部');
    }
    await page.click('[data-act="reveal"]');
    await page.click('[data-act="grade"][data-v="yes"]');
  }
  await page.goto(url + '#home');
  assert.ok((await page.textContent('main')).includes(`${lessons.length} / ${lessons.length} 课`));
  assert.ok((await page.textContent('main')).includes(`双模式掌握 ${lessons.length} 课`));
  await page.goto(url + '#quiz');
  await page.click('[data-act="arena"][data-v="all"]');
  for (let i = 0; i < 8; i++) {
    await page.locator('.options button').first().click();
    await page.click('[data-act="arena-next"]');
  }
  assert.ok((await page.textContent('h1')).includes('测验结束'));
  // 模式在刷新后保持
  await page.reload();
  assert.strictEqual(await page.getAttribute('html', 'data-mode'), 'pro');
  await page.click('#modes [data-mode="easy"]');

  console.log(Object.entries(outputs).map(([k, v]) => `${k}: ${v.replace(/\n/g, ' | ')}`).join('\n'));

  // 答对后记进度
  await page.goto(url + '#home');
  assert.ok((await page.textContent('main')).includes(`${lessons.length} / ${lessons.length} 块`));

  // 学员：添加（含特殊字符）、删除要点两次
  await page.goto(url + '#students');
  await page.fill('#name', '<b>小红</b>');
  await page.click('form[data-form="student"] button');
  assert.strictEqual(await page.locator('td b').count(), 0, '名字没有转义');
  assert.strictEqual(await page.locator('tbody tr').count(), 2);

  // 闯关 8 题
  await page.goto(url + '#quiz');
  await page.click('[data-act="arena"][data-v="all"]');
  for (let i = 0; i < 8; i++) {
    await page.locator('.options button').first().click();
    await page.click('[data-act="arena-next"]');
  }
  assert.ok((await page.textContent('h1')).includes('闯关结束'));

  await page.goto(url + '#students');
  const del = page.locator('[data-act="del-student"]').last();
  await del.click();
  assert.strictEqual(await page.locator('tbody tr').count(), 2);
  await page.locator('[data-act="del-student"]').last().click();
  assert.strictEqual(await page.locator('tbody tr').count(), 1);

  // 备课室：修改、新增、刷新后仍在；坏备份被拒绝
  await page.goto(url + '#studio');
  await page.fill('#e-one', '改过的比喻');
  await page.click('form[data-form="edit"] button.primary');
  await page.fill('#n-name', '我的新课');
  await page.fill('#n-one', '一句话');
  await page.click('form[data-form="new"] button');
  await page.fill('#restore', '{"v":1,"t":1,"students":[],"edits":{},"custom":[{"id":"\\"><img>","name":"x","cat":"act","story":[]}]}');
  await page.click('form[data-form="restore"] button');
  assert.ok((await page.textContent('main')).includes('不是有效的备份'));
  await page.reload();
  await page.goto(url + '#library');
  const text = await page.textContent('main');
  assert.ok(text.includes('改过的比喻') && text.includes('我的新课'));
  await page.fill('#search', '遥控器');
  assert.strictEqual(await page.locator('#grid .brick').count(), 1);

  // 手机宽度不能横向滚动
  await page.setViewportSize({ width: 390, height: 800 });
  for (const hash of ['home', 'library', 'clinic', 'quiz', 'students', 'studio', 'lesson-isr', 'lesson-hoc']) {
    await page.goto(url + '#' + hash);
    if (hash.startsWith('lesson')) await page.click('.steps [data-v="2"]');
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(over <= 0, hash + ' 横向溢出 ' + over);
  }

  await page.click('#modes [data-mode="pro"]');
  for (const hash of ['home', 'library', 'students', 'studio', 'lesson-proxy']) {
    await page.goto(url + '#' + hash);
    for (const step of hash.startsWith('lesson') ? [0, 1, 3] : [null]) {
      if (step !== null) await page.click(`.steps [data-v="${step}"]`);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(over <= 0, '正常模式 ' + hash + ' 横向溢出 ' + over);
    }
  }

  // 底色逐级拉开，四级墨色在各自能用的底色上都看得清（WCAG AA 4.5）
  for (const theme of ['light', 'dark']) for (const mode of ['easy', 'pro']) {
    const bad = await page.evaluate(([theme, mode]) => {
      const root = document.documentElement, was = root.dataset.mode;
      root.dataset.theme = theme; root.dataset.mode = mode;
      const css = getComputedStyle(root), out = [];
      const lum = (name) => {
        const hex = css.getPropertyValue('--' + name).trim().replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3');
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const bases = ['canvas', 's1', 's2', 's3', 's4'];
      bases.slice(1).forEach((s, i) => { if (theme === 'light' ? lum(s) >= lum(bases[i]) : lum(s) <= lum(bases[i])) out.push(s + ' 没有拉开'); });
      const uses = { 'ink-1': 5, 'ink-2': 5, 'ink-3': 5, 'ink-4': 2, accent: 4, good: 4, bad: 4 };
      for (const ink in uses) for (const s of bases.slice(0, uses[ink])) if (ratio(ink, s) < 4.5) out.push(ink + ' 在 ' + s + ' 上看不清');
      if (ratio('solid', 'on-solid') < 7) out.push('主按钮对比不够');
      delete root.dataset.theme; root.dataset.mode = was;
      return out;
    }, [theme, mode]);
    assert.deepStrictEqual(bad, [], theme + ' ' + mode);
  }

  // 字体服务器没有响应时，页面也要能显示
  const slow = await browser.newPage();
  await slow.route(/^https:/, () => {}); // 一直不回应
  await slow.goto(url, { waitUntil: 'commit' });
  await slow.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0, null, { timeout: 5000 });

  // 样式和脚本还没到时显示骨架屏，加载完后移除
  const waiting = await browser.newPage();
  const held = [];
  await waiting.route(/^https:/, (r) => r.abort());
  await waiting.route(/(style\.css|app\.js)$/, (r) => { held.push(r); });
  await waiting.goto(url, { waitUntil: 'commit' });
  await waiting.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0 || performance.getEntriesByName('first-paint').length > 0, null, { timeout: 5000 });
  assert.ok(await waiting.locator('#boot').isVisible(), '加载时没有骨架屏');
  await waiting.unroute(/(style\.css|app\.js)$/);
  await Promise.all(held.map((r) => r.continue()));
  await waiting.waitForSelector('main h1');
  assert.strictEqual(await waiting.locator('#boot').count(), 0, '骨架屏没有移除');
  await waiting.close();

  // 代码评审：全部答完能记成绩
  await page.click('#modes [data-mode="easy"]');
  await page.goto(url + '#quiz');
  await page.click('[data-act="critic"]');
  const answers = await page.evaluate(() => PP.reviews.map((r) => r.answer));
  for (const a of answers) {
    await page.click(`[data-act="critic-pick"][data-v="${a}"]`);
    assert.ok((await page.textContent('main')).includes('判断对了'));
    await page.click('[data-act="critic-next"]');
  }
  assert.ok((await page.textContent('main')).includes(`${answers.length} / ${answers.length}`));

  // 代码编辑器：改了自动运行、报错指到行、死循环停得下来、能还原和找回、刷新后还在
  await page.goto(url + '#lesson-factory');
  await page.click('.steps [data-v="2"]');
  const area = page.locator('.ed textarea');
  const type = async (text) => { await area.focus(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.insertText(text); };
  const see = (sel, text) => page.waitForFunction(([s, t]) => { const el = document.querySelector(s); return el && !el.hidden && el.textContent.includes(t); }, [sel, text], { timeout: 5000 });
  const example = await area.inputValue();
  await type('console.log({ a: [1, "x"] })');
  await see('.out', "{a: [1, 'x']}");
  await type('console.log(1);\nfoo()');
  await see('.ed-why', '第 2 行：找不到 foo');
  await type('console.log（1）');
  await see('.ed-why', '中文标点 （');
  await type('foo(1');
  await see('.ed-why', '第 1 行：代码没写完');
  await type('while (true) {}');
  await see('.ed-why', '已经停下');
  await type('');
  await page.keyboard.type('if (true) {\nconsole.log("缩进");\n}');
  assert.strictEqual(await area.inputValue(), 'if (true) {\n  console.log("缩进");\n}');
  await see('.out', '缩进');
  await page.reload();
  await page.click('.steps [data-v="2"]');
  assert.ok((await area.inputValue()).includes('缩进'), '刷新后改动丢了');
  await page.click('[data-ed="swap"]');
  assert.strictEqual(await area.inputValue(), example);
  await see('.out', '草莓');
  await page.click('[data-ed="swap"]');
  assert.ok((await area.inputValue()).includes('缩进'), '没有找回修改');
  // 投屏会重画页面，编辑器要原样留下；没动手改时 Tab 能离开编辑框
  await see('.out', '缩进');
  await page.click('[data-act="present"]');
  assert.ok(await page.locator('.ed-result').isVisible());
  await page.click('[data-act="present"]');
  await page.click('[data-ed="swap"]');
  await area.focus();
  await page.keyboard.press('Tab');
  assert.strictEqual(await page.evaluate(() => document.activeElement.dataset.ed), 'run');
  // 长行时光标不能跑出可见区域
  await type('// ' + '长'.repeat(80));
  await page.keyboard.type('x');
  assert.ok(await page.evaluate(() => document.querySelector('.ed').scrollLeft > 0), '长行没有跟着光标滚动');
  await page.click('[data-ed="swap"]');
  // 不许开 Worker 的页面里，原始示例仍能运行
  const strict = await browser.newPage();
  await strict.route(/^https:/, (r) => r.abort());
  await strict.addInitScript(() => { window.Worker = function () { throw new Error('blocked'); }; });
  await strict.goto(url + '#lesson-factory');
  await strict.click('.tour-skip'); // 新页面会先弹新手引导
  await strict.click('.steps [data-v="2"]');
  await strict.click('[data-ed="run"]');
  assert.ok((await strict.textContent('.out')).includes('草莓'));
  await strict.close();

  // 间隔复习：学会 8 天后提醒，答对后不再提醒
  await page.evaluate(() => {
    localStorage.setItem('pattern-playground-v1', JSON.stringify({ v: 1, t: Date.now(), current: 'me', edits: {}, custom: [],
      students: [{ id: 'me', name: '我', done: { factory: Date.now() - 8 * 86400000, proxy: Date.now() - 2 * 86400000 }, pro: {}, best: null }] }));
  });
  await page.goto(url + '#home');
  await page.reload();
  assert.ok((await page.textContent('.due')).includes('1 课'));
  await page.click('[data-act="review"]');
  await page.click('[data-act="arena-pick"][data-v="factory"]');
  await page.click('[data-act="arena-next"]');
  assert.ok((await page.textContent('h1')).includes('复习完成'));
  await page.click('main a[href="#home"]');
  assert.strictEqual(await page.locator('.due').count(), 0);

  // “怎么用”可以重看；手机上每一步的说明都要在屏幕内
  for (const [from, steps] of [['lesson-factory', 4], ['home', 3], ['library', 3]]) {
    await page.goto(url + '#' + from);
    await page.reload();
    assert.strictEqual(await page.locator('dialog.tour').count(), 0, '看过的引导不应自动再出现');
    await page.click('#help');
    await page.waitForSelector('dialog.tour');
    for (let i = 1; i <= steps; i++) {
      assert.ok((await page.textContent('.tourcard small')).includes(`${i} / ${steps}`), from);
      const c = await page.locator('.tourcard').boundingBox();
      const s = await page.locator('.spot').boundingBox();
      assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.width <= 390 && c.y + c.height <= 800, from + ' 说明超出屏幕');
      assert.ok(c.y >= s.y + s.height || c.y + c.height <= s.y, from + ' 说明挡住了目标 ' + i);
      assert.strictEqual(await page.locator('.tour-skip').isVisible(), i < steps, '最后一步不显示跳过');
      await page.click('.tour-next');
    }
    assert.strictEqual(await page.locator('dialog.tour').count(), 0);
  }

  // 手机上课时“下一步”固定在屏幕底部
  await page.goto(url + '#lesson-factory');
  await page.click('.steps [data-v="0"]');
  const box = await page.locator('.actions .primary').boundingBox();
  assert.ok(box && box.y + box.height <= 800 && box.y > 650, '下一步不在屏幕底部: ' + JSON.stringify(box));

  assert.deepStrictEqual(errors, []);
  console.log('通过：' + lessons.length + ' 课');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
