// 学员进度与课程修改。存储用“适配器”：本机 localStorage，或 claude.ai 页面自带的数据库。
PP.store = (function () {
  var KEY = 'pattern-playground-v1';
  var listeners = [];

  function fresh() {
    return {
      v: 1, t: 0, current: 'me',
      students: [{ id: 'me', name: '我', done: {}, pro: {}, best: null }],
      edits: {}, custom: []
    };
  }

  // 备份和云端数据都当作外来数据，结构不对就整份拒绝
  function valid(s) {
    var id = function (v) { return typeof v === 'string' && /^[a-z0-9-]+$/i.test(v); };
    var text = function (v) { return v === undefined || typeof v === 'string'; };
    var obj = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };
    var score = function (b) { return !b || (typeof b.score === 'number' && typeof b.total === 'number'); };
    return obj(s) && s.v === 1 && typeof s.t === 'number' && obj(s.edits) && Array.isArray(s.students) && Array.isArray(s.custom) &&
      s.students.every(function (x) {
        // done 是启蒙模式进度，pro 是正常模式进度（旧备份里没有）
        return obj(x) && id(x.id) && typeof x.name === 'string' && obj(x.done) && (x.pro === undefined || obj(x.pro)) &&
          (x.review === undefined || obj(x.review)) && score(x.best) && score(x.bestPro) && score(x.bestCode);
      }) &&
      s.custom.every(function (x) {
        return obj(x) && id(x.id) && typeof x.name === 'string' && !!PP.cats[x.cat] && Array.isArray(x.story) &&
          [x.pic, x.one, x.case, x.code, x.play, x.note].every(text) && !x.toy && !x.map && !x.use;
      });
  }

  var local = {
    load: function () {
      try { var s = JSON.parse(localStorage.getItem(KEY)); return valid(s) ? s : null; } catch (e) { return null; }
    },
    save: function (s) {
      try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
    }
  };

  var state = local.load() || fresh();
  var loadedT = state.t;
  var cloudDoc = null, writing = false, dirty = false;
  var where = '进度保存在这台设备的浏览器里';

  // dataChanged 为 false 时只有保存状态变了，页面不用重画
  function emit(dataChanged) { listeners.forEach(function (fn) { fn(dataChanged); }); }

  function pushCloud() {
    if (!cloudDoc) return;
    if (writing) { dirty = true; return; }
    writing = true;
    cloudDoc.set(JSON.parse(JSON.stringify(state))).then(function () {
      where = '进度已同步到你的账号';
    }, function () {
      where = '云端保存失败，目前只存在本机';
    }).then(function () {
      writing = false;
      if (dirty) { dirty = false; pushCloud(); }
      emit(false);
    });
  }

  async function connect() {
    if (!(window.claude && window.claude.use)) return;
    try {
      var db = await window.claude.use('db');
      var user = await window.claude.use('user');
      if (!db || !user) return;
      var doc = db.collection('data/users/' + (await user.id())).doc('state');
      var snap = await doc.get();
      var remote = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : null;
      if (!remote && snap.metadata && snap.metadata.fromCache) return; // 读不准就不写
      cloudDoc = doc;
      where = '进度已同步到你的账号';
      var adopt = valid(remote) && remote.t > loadedT;
      if (adopt) { state = remote; local.save(state); }
      else if (state.t > 0) pushCloud();
      emit(adopt);
    } catch (e) { /* 没有云端就用本机 */ }
  }

  return {
    get: function () { return state; },
    where: function () { return where; },
    subscribe: function (fn) { listeners.push(fn); },
    update: function (change) {
      change(state);
      state.t = Date.now();
      if (!local.save(state) && !cloudDoc) where = '浏览器不允许保存，关掉页面会丢失';
      pushCloud();
      emit(true);
    },
    restore: function (text) {
      var next;
      try { next = JSON.parse(text); } catch (e) { return false; }
      if (!valid(next)) return false;
      this.update(function () { state = next; });
      return true;
    },
    connect: connect
  };
})();
