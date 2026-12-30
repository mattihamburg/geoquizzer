// Geo Quiz – App-Logik (Daten stehen in daten/*.js)
var LANG = document.documentElement.lang === "en" ? "en" : "de";
var EN = GEO_EN;
function _n(x){var v = _t(x); return LANG === "en" ? v.toLowerCase() : v}
function _t(x){return LANG === "en" && Object.prototype.hasOwnProperty.call(EN, x) ? EN[x] : x}
var FLAGS = GEO_FLAGS;
FLAGS.forEach(function(f){f.svg = ""});
function mergeFlagSvg(){
  if (typeof GEO_SVG === "undefined") return false;
  FLAGS.forEach(function(f){f.svg = GEO_SVG[f.code] || ""});
  return true;
}
mergeFlagSvg();
document.addEventListener("flagsvg", mergeFlagSvg);
if (LANG === "en") FLAGS.forEach(function(f){f.name = f.ne; if (f.cap) f.cap = f.ce});
(function(){
  var DB_URL = "https://flaggenquiz-62e39-default-rtdb.europe-west1.firebasedatabase.app/"; /* Firebase-Realtime-Database-URL, leer = nur lokale Liste */
  var MAXROWS = 10, KEY = "flaggen-bestenliste", KEYW = "flaggen-falsch", KEYK = "flaggen-richtig";
  var LVL = {"0":_t("Gemischt"),"1":_t("Leicht"),"2":_t("Mittel"),"3":_t("Schwer")};
  var CONT = {all:_t("Alle"), eu:_t("Europa"), as:_t("Asien"), af:_t("Afrika"), na:_t("Nordamerika"), sa:_t("Südamerika"), oc:_t("Ozeanien")};
  var CONT_ORDER = ["all","eu","as","af","na","sa","oc"];
  var $ = function(id){return document.getElementById(id)};
  var ROUNDS = 10, boardData = [], state = null, tick = null, entry = null, viewLvl = "0", viewC = "all", viewN = 10;

  function src(f){return "data:image/svg+xml;utf8," + encodeURIComponent(f.svg)}
  function shuffle(a){
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function fmt(ms, tenths){
    var s = ms / 1000, m = Math.floor(s / 60), r = s - m * 60;
    var whole = Math.floor(r);
    var t = (whole < 10 ? "0" : "") + whole;
    if (tenths) t += "." + Math.floor((r - whole) * 10);
    return m + ":" + t;
  }
  function loadArr(k){
    try{var a = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(a) ? a : []}catch(e){return []}
  }
  function saveArr(k, a){try{localStorage.setItem(k, JSON.stringify(a))}catch(e){}}
  function load(){return loadArr(KEY)}
  /* Besucherzähler (GoatCounter): zählt Start und Ende eines Quiz, ohne Namen oder Punkte */
  var ZQ = {flags: ["flaggen", "Flaggen-Quiz"], cap: ["hauptstaedte", "Hauptstadt-Quiz"], pop: ["einwohner", "Einwohner-Quiz"], duel: ["vergleich", "Vergleichs-Quiz"],
    mq: ["karte", "Karten-Quiz"], tq: ["laender", "Länder-Quiz"], kq: ["kette", "Länder-Kette"], rg: ["ranking", "Länder-Ranking"],
    mys: ["mystery", "Mystery-Land"], mysUeb: ["mystery-ueben", "Mystery-Land (Üben)"], sofort: ["sofort", "Sofort spielen"]};
  var zWarte = [];
  function zaehle(quiz, ende){
    var q = ZQ[quiz], e = {path: "quiz/" + q[0] + (ende ? "/ende" : "/start"), title: q[1] + (ende ? " beendet" : " gestartet"), event: true, referrer: ""};
    try{
      if (window.goatcounter && window.goatcounter.count) window.goatcounter.count(e);
      else if (zWarte.length < 20) zWarte.push(e);
    }catch(x){}
  }
  (function(){
    var s = document.querySelector("script[data-goatcounter]");
    if (s) s.addEventListener("load", function(){
      try{zWarte.splice(0).forEach(function(e){window.goatcounter.count(e)})}catch(x){}
    });
  })();

  var MODE = "flags"; /* "flags" = Flaggen-Quiz, "cap" = Hauptstadt-Quiz, "pop" = Einwohner-Quiz */
  function eligOf(m){return m === "duel" ? FLAGS : m === "cap" ? FLAGS.filter(function(f){return f.cap}) : m === "pop" ? FLAGS.filter(function(f){return f.pop}) : FLAGS}
  function elig(){return eligOf(MODE)}
  /* Vergleichs-Quiz */
  var DUELD = GEO_DUELD, DCAT = "h";
  var DCATS = [["h", _t("Höchster Punkt"), "hp", _t("Höchster Punkt"), _t("Welches Land hat den höchsten Gipfel?")], ["f", _t("Fläche"), "area", _t("Fläche"), _t("Welches Land ist größer?")], ["e", _t("Einwohner"), "pop", _t("Einwohner"), _t("Welches Land hat mehr?")], ["w", _t("Wohlstand"), "gdp", _t("Wohlstand (BIP pro Kopf)"), _t("Welches Land ist reicher?")], ["n", _t("Nördlichster Punkt"), "lat", _t("Nördlichster Punkt"), _t("Welches Land reicht weiter nach Norden?")]];
  function dcat(c){return DCATS.filter(function(x){return x[0] === (c || DCAT)})[0]}
  function dval(f, c){var d = DUELD[f.code]; return d ? d[dcat(c)[2]] : null}
  function grp(v){return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, LANG === "en" ? "," : ".")}
  var IMP = false;
  try{ IMP = localStorage.getItem("flaggen-units") === "imp" }catch(e){}
  function fmtDuel(v, c){
    c = c || DCAT;
    if (c === "h") return grp(IMP ? v * 3.28084 : v) + (IMP ? " ft" : " m");
    if (c === "f"){var a = IMP ? v * 0.386102 : v; return (a < 10 ? String(Math.round(a * 100) / 100).replace(".", LANG === "en" ? "." : ",") : grp(a)) + (IMP ? " mi²" : " km²")}
    if (c === "e") return fmtPop(v) + _t(" Einw.");
    if (c === "w") return grp(v) + " $";
    return String(Math.abs(Math.round(v * 10) / 10)).replace(".", LANG === "en" ? "." : ",") + "° " + (v >= 0 ? "N" : "S");
  }
  /* Abstand zweier Länder: Verhältnis (oder Grad bei _t("Nördlicher")), daraus Stufe 1 leicht, 2 mittel, 3 schwer; null = zu knapp */
  function duelBand(a, b, c){
    var x = dval(a, c), y = dval(b, c);
    if (x == null || y == null) return null;
    if (c === "n"){var d = Math.abs(x - y); return d < 0.2 ? null : d >= 25 ? "1" : d >= 8 ? "2" : "3"}
    var hi = Math.max(x, y), lo = Math.min(x, y), min = c === "w" ? 1.05 : c === "e" ? 1.15 : 1.12;
    if (lo <= 0 || hi / lo < min) return null;
    if (c === "h" && hi - lo < 30) return null;
    var q = hi / lo; return q >= 3 ? "1" : q >= 1.6 ? "2" : "3";
  }
  /* Wie viele Duelle ohne Wiederholung gibt es pro Stufe? Danach entscheidet sich, welche Stufen sinnvoll sind. */
  var DCAP = {};
  function duelCaps(c, cont){
    var key = c + "|" + cont; if (DCAP[key]) return DCAP[key];
    var pool = contFlags(cont).filter(function(f){return dval(f, c) != null}), P = {"1": [], "2": [], "3": []};
    for (var i = 0; i < pool.length; i++) for (var j = i + 1; j < pool.length; j++){
      var bd = duelBand(pool[i], pool[j], c); if (bd) P[bd].push([pool[i].code, pool[j].code]);
    }
    var res = {};
    ["1", "2", "3"].forEach(function(bd){
      var best = 0;
      for (var t = 0; t < 8; t++){
        var arr = shuffle(P[bd].slice()), u = {}, n = 0;
        arr.forEach(function(p){if (!u[p[0]] && !u[p[1]]){u[p[0]] = u[p[1]] = 1; n++}});
        if (n > best) best = n;
      }
      res[bd] = best;
    });
    return DCAP[key] = res;
  }
  function makeDuels(c, cont, lvl, n){
    var pool = contFlags(cont).filter(function(f){return dval(f, c) != null}), pairs = [], seen = {}, used = {};
    function find(want, cap){
      var A = shuffle(pool.slice());
      for (var i = 0; i < A.length; i++){
        var a = A[i]; if ((used[a.code] || 0) > cap) continue;
        var B = shuffle(pool.slice());
        for (var j = 0; j < B.length; j++){
          var b = B[j]; if (b === a || (used[b.code] || 0) > cap) continue;
          var key = [a.code, b.code].sort().join("-"); if (seen[key]) continue;
          var bd = duelBand(a, b, c); if (!bd || (want !== "0" && bd !== want)) continue;
          return [a, b, key];
        }
      }
      return null;
    }
    for (var k = 0; k < n; k++){
      /* erst frische Länder in der gewünschten Stufe, dann frische Länder in anderer Stufe, erst danach Wiederholungen */
      var p = null;
      for (var cap = 0; cap < 8 && !p; cap++) p = find(lvl, cap) || (lvl !== "0" ? find("0", cap) : null);
      if (!p) break;
      seen[p[2]] = 1; used[p[0].code] = (used[p[0].code] || 0) + 1; used[p[1].code] = (used[p[1].code] || 0) + 1;
      var win = dval(p[0], c) > dval(p[1], c) ? p[0] : p[1];
      pairs.push({code: win.code, a: p[0], b: p[1], cat: c, opts: shuffle([p[0], p[1]])});
    }
    return pairs;
  }
  function pre(){return MODE === "cap" ? "H" : MODE === "pop" ? "P" : MODE === "duel" ? "D" + DCAT : ""}
  function unit(){return MODE === "flags" ? _n("Flaggen") : MODE === "duel" ? _n("Duelle") : _n("Fragen")}
  function nounN(n){return MODE === "duel" ? (n === 1 ? _n("Duell") : _n("Duelle")) : MODE === "cap" ? (n === 1 ? _n("Hauptstadt") : _n("Hauptstädte")) : MODE === "pop" ? (n === 1 ? _n("Land") : _n("Länder")) : (n === 1 ? _n("Flagge") : _n("Flaggen"))}
  function keyOf(m, kind){return "flaggen-" + kind + (m === "cap" ? "-hs" : m === "pop" ? "-pop" : "")}
  /* Einwohnerzahlen: auf 2 gültige Stellen runden und deutsch schreiben */
  function sig2(v){var e = Math.floor(Math.log(v) / Math.LN10), st = Math.pow(10, Math.max(e - 1, 0)); return Math.round(v / st) * st}
  function dec(x){var t = (Math.round(x * 10) / 10).toString().replace(".", LANG === "en" ? "." : ","); return t}
  function fmtPop(v){
    v = sig2(v);
    if (v >= 1e9) return dec(v / 1e9) + _t(" Mrd.");
    if (v >= 1e6) return (v >= 1e7 ? String(Math.round(v / 1e6)) : dec(v / 1e6)) + _t(" Mio.");
    if (v >= 1e3) return (v >= 1e4 ? String(Math.round(v / 1e3)) : dec(v / 1e3)) + _t(" Tsd.");
    return String(Math.round(v));
  }
  /* 3 falsche Zahlen, deutlich voneinander verschieden und zum Land passend */
  function popOptions(f){
    var T = sig2(f.pop);
    function build(low){
      var used = [T], out = [{code: f.code, val: T}];
      function far(v){return used.every(function(u){return Math.max(u, v) / Math.min(u, v) >= 1.45})}
      function take(ratios, n){
        for (var i = 0; i < ratios.length && n > 0; i++){
          var v = sig2(f.pop * ratios[i]);
          if (v < 100 || v > 1.6e9 || !far(v)) continue;
          used.push(v); out.push({code: "w" + out.length, val: v}); n--;
        }
        return n === 0;
      }
      var lo = shuffle([.1,.15,.2,.25,.3,.4,.5,.6,.08,.05]), hi = shuffle([1.7,2,2.5,3,4,5,7,10]);
      return take(lo, low) && take(hi, 3 - low) ? out : null;
    }
    var out = null, ranks = shuffle([0, 1, 2, 3]);
    for (var k = 0; k < ranks.length && !out; k++) out = build(ranks[k]);
    out.forEach(function(o){o.label = fmtPop(o.val)});
    return out.sort(function(a, b){return a.val - b.val});
  }
  function contFlags(c){var a = elig(); return c === "all" ? a : a.filter(function(f){return f.c === c})}
  function fillItem(li, f){
    if (MODE === "duel"){
      var good = li.classList.contains("ok"), st = document.createElement("div");
      st.className = "st " + (good ? "ok" : "bad"); st.textContent = good ? _t("Richtig") : _t("Falsch"); li.appendChild(st);
      f.opts.slice().sort(function(x, y){return dval(y, f.cat) - dval(x, f.cat)}).forEach(function(o){
        var ln = document.createElement("div"); ln.className = "ln" + (o.code === f.code ? " w" : "");
        var n1 = document.createElement("span"); n1.textContent = o.name;
        var n2 = document.createElement("span"); n2.textContent = fmtDuel(dval(o, f.cat), f.cat);
        ln.appendChild(n1); ln.appendChild(n2); li.appendChild(ln);
      });
    } else if (MODE === "pop"){
      var tp = document.createElement("span"); tp.textContent = f.name + " → " + fmtPop(f.pop); li.appendChild(tp);
    } else if (MODE === "cap"){
      var t = document.createElement("span"); t.textContent = f.cap + " → " + f.name; li.appendChild(t);
    } else {
      var im = document.createElement("img"); im.alt = ""; im.src = src(f);
      var sp = document.createElement("span"); sp.textContent = f.name;
      li.appendChild(im); li.appendChild(sp);
    }
  }
  function byCode(c){return FLAGS.filter(function(x){return x.code === c})[0]}
  function sortBoard(a){
    return a.filter(function(e){return e.score > 0}).sort(function(x, y){return (y.score - x.score) || (x.ms - y.ms) || (x.ts - y.ts)});
  }
  function show(id){
    ["home","start","setup","quiz","end","wrongs","boardScreen","pend","achScreen","mapScreen","mqScreen","tqScreen","statScreen","settingsScreen","kqScreen","rgScreen","mysScreen"].forEach(function(s){$(s).classList.toggle("hidden", s !== id)});
    window.scrollTo(0, 0); histLater();
  }

  /* Online-Liste */
  function dbBase(){return DB_URL.replace(/\/+$/, "")}
  function fetchBoard(cb){
    if (!DB_URL){cb(load(), false); return}
    fetch(dbBase() + "/scores.json?orderBy=%22%24key%22&limitToLast=1000")
      .then(function(r){if (!r.ok) throw new Error("http"); return r.json()})
      .then(function(o){
        var a = [];
        for (var k in (o || {})){var v = o[k]; if (v && typeof v.score === "number" && typeof v.ms === "number") a.push(v)}
        cb(a, true);
      })
      .catch(function(){cb(load(), false)});
  }
  var postFail = "";
  function postScore(e){
    if (!DB_URL) return Promise.resolve();
    postFail = "";
    return fetch(dbBase() + "/scores.json", {method: "POST", body: JSON.stringify(e)}).then(function(r){
      if (!r.ok) return r.text().then(function(t){postFail = r.status + " " + String(t).slice(0, 80)});
    }).catch(function(){postFail = "Netzwerk"});
  }

  /* Gelernt / falsch */
  function mark(code, ok){
    var w = loadArr(KEYW), k = loadArr(KEYK), iw = w.indexOf(code), ik = k.indexOf(code);
    if (ok){
      if (iw >= 0) w.splice(iw, 1);
      if (ik < 0) k.push(code);
    } else {
      if (iw < 0) w.push(code);
      if (ik >= 0) k.splice(ik, 1);
    }
    saveArr(KEYW, w); saveArr(KEYK, k);
  }
  function syncStats(){
    $("review").classList.toggle("hidden", MODE === "duel");
    document.querySelector("#start .duo").classList.toggle("one", MODE === "duel");
    if (MODE === "duel") return;
    var w = loadArr(KEYW).length;
    $("review").textContent = (MODE === "cap" ? _t("Falsche Hauptstädte") : MODE === "pop" ? _t("Falsche Länder") : _t("Falsche Flaggen")) + (w ? " (" + w + ")" : "");
    $("review").disabled = w === 0;
  }
  /* Tages-Serie: zählt für jedes Quiz, sobald am Tag eine Frage beantwortet wurde */
  var KEYSTREAK = "flaggen-serie";
  function dayStr(d){return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2)}
  function dayNum(str){var p = str.split("-"); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5)}
  function streakInfo(){
    var o = objGet(KEYSTREAK), n = o.n || 0, t = dayStr(new Date());
    if (!o.last) return {n: 0, today: false, best: o.best || 0};
    var gap = dayNum(t) - dayNum(o.last);
    if (gap <= 0) return {n: n, today: true, best: o.best || n};
    if (gap === 1) return {n: n, today: false, best: o.best || n};
    return {n: 0, today: false, best: o.best || n};
  }
  function touchStreak(){
    var o = objGet(KEYSTREAK), t = dayStr(new Date()), info = streakInfo();
    if (info.today) return;
    o.n = info.n + 1; o.last = t; o.best = Math.max(o.best || 0, o.n);
    objSet(KEYSTREAK, o); syncHome();
  }
  function syncHome(){
    var i = streakInfo();
    $("flameN").textContent = i.n;
    $("flame").classList.toggle("on", i.today);
    $("flame").title = i.today ? _t("Heute schon gespielt – ") + i.n + _t(" Tage in Folge") : (i.n ? _t("Spiel heute, um die Serie von ") + i.n + _t(" Tagen zu halten") : _t("Spiel heute, um eine Serie zu starten"));
  }
  function setMode(m){
    MODE = m;
    KEYW = keyOf(m, "falsch"); KEYK = keyOf(m, "richtig");
    $("catBox").classList.toggle("hidden", m !== "duel");
    $("modeTitle").textContent = m === "duel" ? _t("Vergleichs-Quiz") : m === "cap" ? _t("Hauptstadt-Quiz") : m === "pop" ? _t("Einwohner-Quiz") : _t("Flaggen-Quiz");
    $("wrongTitle").textContent = m === "cap" ? _t("Falsche Hauptstädte") : m === "pop" ? _t("Falsche Länder") : _t("Falsche Flaggen");
    $("practiceGo").textContent = m === "cap" ? _t("Diese Hauptstädte üben") : m === "pop" ? _t("Diese Länder üben") : _t("Diese Flaggen üben");
    $("nLab").textContent = m === "flags" ? _t("Anzahl Flaggen") : m === "duel" ? _t("Anzahl Duelle") : _t("Anzahl Fragen");
    renderN(); syncStats(); syncNext();
    show("start");
  }
  $("modeFlags").addEventListener("click", function(){setMode("flags")});
  $("modeCap").addEventListener("click", function(){setMode("cap")});
  $("modePop").addEventListener("click", function(){setMode("pop")});
  $("modeDuel").addEventListener("click", function(){setMode("duel")});
  DCATS.forEach(function(c, i){
    var inp = pill($("catPills"), "cat", c[0], c[1], i === 0);
    inp.addEventListener("change", function(){DCAT = c[0]; syncLvl()});
  });
  $("startBack").addEventListener("click", function(){syncHome(); refreshAch(); show("home")});
  function renderWrongs(){
    var codes = loadArr(KEYW), ul = $("wrongList"); ul.innerHTML = "";
    $("wrongSub").textContent = codes.length ? codes.length + " " + nounN(codes.length) + _t(" noch nicht sicher") : _t("Keine Fehler gespeichert.");
    codes.forEach(function(c){
      var f = byCode(c);
      if (!f) return;
      var li = document.createElement("li"), sp = document.createElement("span");
      sp.textContent = f.name; li.appendChild(sp); ul.appendChild(li);
    });
    $("wrongClear").classList.toggle("hidden", codes.length === 0);
  }
  $("review").addEventListener("click", function(){renderWrongs(); show("wrongs")});
  $("wrongBack").addEventListener("click", function(){show("start")});
  $("wrongClear").addEventListener("click", function(){saveArr(KEYW, []); syncStats(); renderWrongs()});

  /* Üben: nur die falschen Flaggen, ohne Zeit und ohne Bestenliste */
  function startPractice(){
    var flags = loadArr(KEYW).map(byCode).filter(Boolean);
    if (!flags.length) return;
    var q = shuffle(flags).slice(0, 20);
    ROUNDS = q.length;
    state = {
      practice: true, name: "", lvl: "0", cont: "all", key: pre() + "0", pool: elig(), q: q,
      i: 0, score: 0, missed: [], results: [], locked: true, acc: 0, qStart: Date.now(), advance: null, ms: 0
    };
    clearInterval(tick);
    $("timer").classList.add("hidden");
    show("quiz");
    ask();
  }
  function finishPractice(){
    bumpPractice();
    var open = loadArr(KEYW).filter(byCode);
    $("pScore").textContent = state.score + "/" + ROUNDS;
    $("pOpen").textContent = open.length === 0 ? _t("Keine Fehler mehr offen") : open.length + " " + nounN(open.length) + _t(" noch offen");
    $("pKnown").textContent = _t("Gelernt ") + loadArr(KEYK).filter(byCode).length + "/" + elig().length;
    var ul = $("pMissList"); ul.innerHTML = "";
    open.forEach(function(c){
      var f = byCode(c);
      var li = document.createElement("li");
      fillItem(li, f); ul.appendChild(li);
    });
    $("pMiss").classList.toggle("hidden", open.length === 0);
    $("pAgain").classList.toggle("hidden", open.length === 0);
    syncStats();
    show("pend");
  }
  $("practiceGo").addEventListener("click", startPractice);
  $("pAgain").addEventListener("click", startPractice);
  $("pBack").addEventListener("click", function(){syncStats(); show("start")});

  /* Schritt 1: Name */
  function cleanName(){return $("name").value.replace(/\s+/g, " ").trim()}
  function syncNext(){$("toSetup").disabled = cleanName().length === 0}
  /* Name bleibt auf diesem Gerät gespeichert, auch beim nächsten Besuch */
  var sessName = "";
  try{ sessName = localStorage.getItem("flaggen-name") || "" }catch(e){}
  function toSetup(){
    var n = cleanName();
    if (!n) return;
    sessName = n; try{ localStorage.setItem("flaggen-name", n) }catch(e){}
    $("hello").textContent = _t("Hallo, ") + n;
    show("setup");
  }
  $("name").addEventListener("input", syncNext);
  $("name").addEventListener("keydown", function(e){if (e.key === "Enter" && !$("toSetup").disabled) toSetup()});
  $("toSetup").addEventListener("click", toSetup);
  $("setupBack").addEventListener("click", function(){show("start")});

  /* Schritt 2: Einstellungen */
  function chosen(name, dflt){
    var r = document.querySelector('input[name="' + name + '"]:checked');
    return r ? r.value : dflt;
  }
  function pill(group, name, value, label, checked){
    var l = document.createElement("label"); l.className = "po";
    var i = document.createElement("input"); i.type = "radio"; i.name = name; i.value = value; i.checked = !!checked;
    var s = document.createElement("span"); s.textContent = label;
    l.appendChild(i); l.appendChild(s); group.appendChild(l);
    return i;
  }
  function nOptions(c){
    if (MODE === "duel") return [5, 10, 20];
    var size = contFlags(c).length, o = [];
    if (size >= 10) o.push(10);
    if (o.indexOf(size) < 0) o.push(size);
    return o;
  }
  /* Schwierigkeit: weltweit nach Stufe, in einem Kontinent als Drittel der Länder (leicht = bekannteste) */
  function tierPool(c, lvl){
    var all = contFlags(c);
    if (lvl === "0") return all;
    if (c === "all") return all.filter(function(f){return String(f.lvl) === lvl});
    var sorted = all.slice().sort(function(a, b){return a.lvl - b.lvl});
    var k = Math.ceil(sorted.length / 3), t = parseInt(lvl, 10);
    return sorted.slice((t - 1) * k, t === 3 ? sorted.length : t * k);
  }
  function syncLvl(){
    var c = chosen("cont", "all"), n = parseInt(chosen("n", "0"), 10);
    if (MODE === "duel"){
      var caps = duelCaps(chosen("cat", "h"), c), g1 = caps["1"] >= 8, g2 = caps["2"] >= 8, g3 = caps["3"] >= 8;
      /* alles ok: Leicht, Mittel, Schwer. Nur Mittel zu knapp: Leicht und Schwer. Sonst gar keine Auswahl. */
      var show = g1 && g3 ? (g2 ? ["1", "2", "3"] : ["1", "3"]) : [];
      ["1", "2", "3"].forEach(function(bd){
        var inp = document.querySelector('input[name="lvl"][value="' + bd + '"]'), on = show.indexOf(bd) >= 0;
        inp.parentNode.classList.toggle("hidden", !on);
      });
      $("lvlBox").classList.toggle("hidden", show.length === 0);
      var cur = document.querySelector('input[name="lvl"]:checked');
      if (show.length === 0 || (cur && cur.value !== "0" && show.indexOf(cur.value) < 0)) document.querySelector('input[name="lvl"][value="0"]').checked = true;
      return;
    }
    document.querySelectorAll('input[name="lvl"]').forEach(function(i){i.parentNode.classList.remove("hidden")});
    var all = MODE === "duel" || (contFlags(c).length >= 40 && n !== contFlags(c).length);
    $("lvlBox").classList.toggle("hidden", !all);
    if (!all) document.querySelector('input[name="lvl"][value="0"]').checked = true;
  }
  function renderN(){
    var prev = parseInt(chosen("n", "0"), 10), opts = nOptions(chosen("cont", "all")), box = $("nBox");
    box.innerHTML = "";
    var pick = opts.indexOf(prev) >= 0 ? prev : (MODE === "duel" ? 10 : opts[0]);
    opts.forEach(function(n){
      var size = contFlags(chosen("cont", "all")).length;
      var pi = pill(box, "n", String(n), (MODE !== "duel" && n === size) ? _t("Alle (") + n + ")" : n + " " + unit(), n === pick);
      pi.addEventListener("change", syncLvl);
    });
    syncLvl();
  }
  CONT_ORDER.forEach(function(c){
    var i = pill($("contBox"), "cont", c, CONT[c], c === "all");
    i.addEventListener("change", renderN);
  });
  renderN();
  syncLvl();

  /* Spiel */
  /* quick = "Sofort spielen": 10 leichte Flaggen, der Name wird erst am Ende (freiwillig) eingetragen */
  function begin(quick){
    quick = quick === true;
    var name = quick ? "" : cleanName();
    if (!name && !quick) return;
    var lvl = quick ? "1" : chosen("lvl", "0"), cont = quick ? "all" : chosen("cont", "all"), n = quick ? 10 : parseInt(chosen("n", "10"), 10);
    if (MODE === "duel"){
      DCAT = chosen("cat", "h");
      var dq = makeDuels(DCAT, cont, lvl, n);
      if (dq.length === 0) return;
      ROUNDS = dq.length;
      state = {
        name: name, lvl: lvl, cont: cont, key: pre() + lvl + (cont === "all" ? "" : ":" + cont),
        pool: [], q: dq, i: 0, score: 0, missed: [], results: [], locked: true, acc: 0, qStart: Date.now(), advance: null, ms: 0
      };
      $("timer").classList.remove("hidden"); $("timer").textContent = "0:00";
      clearInterval(tick);
      tick = setInterval(function(){
        if (!state.locked) $("timer").textContent = fmt(state.acc + Date.now() - state.qStart, false);
      }, 250);
      show("quiz"); ask(); zaehle(MODE); return;
    }
    var all = contFlags(cont);
    var pref = tierPool(cont, lvl);
    var rest = all.filter(function(f){return pref.indexOf(f) < 0});
    var q = shuffle(shuffle(pref).concat(shuffle(rest)).slice(0, Math.min(n, all.length)));
    ROUNDS = q.length;
    state = {
      name: name, lvl: lvl, cont: cont, key: pre() + lvl + (cont === "all" ? "" : ":" + cont),
      pool: pref.length >= 8 ? pref : all, q: q, quick: quick,
      i: 0, score: 0, missed: [], results: [], locked: true, acc: 0, qStart: Date.now(), advance: null, ms: 0
    };
    $("timer").classList.remove("hidden");
    $("timer").textContent = "0:00";
    clearInterval(tick);
    tick = setInterval(function(){
      if (!state.locked) $("timer").textContent = fmt(state.acc + Date.now() - state.qStart, false);
    }, 250);
    show("quiz");
    ask(); zaehle(quick ? "sofort" : MODE);
  }
  function quickPlay(){setMode("flags"); begin(true)}
  $("go").addEventListener("click", begin);
  $("quickGo").addEventListener("click", quickPlay);

  /* Flaggen, die man leicht verwechselt (für „Schwer“) */
  var LOOK = ["ro td md ad", "id pl sg", "mc pl", "ie ci it", "it mx hu", "nl lu hr py", "ru sk si rs", "bg hu ir tj", "ne in ie ci", "ml gn sn cm", "bo gh et lt", "de be", "co ec ve", "no is dk se fi",
    "au nz fj tv", "ar uy gt hn ni sv", "cu cz ph", "jo ps sd ae kw", "iq sy eg ye", "qa bh lv", "tr tn", "pk dz mr", "pk tm mv", "at lv pe", "ch to ge dk", "jp bd pw", "gr uy", "tz na cg kn", "ke mw ss", "mz zw st gy", "za vu gy", "gm ke",
    "gw bj cm gh st bf tg", "so fm", "vn cn ma", "us lr my", "ba xk", "mk kg", "kz pw", "uz az", "th cr kp la", "sc mu", "rs sk si hr", "al me", "om ae by", "sl uz ga", "lc bs", "bb vc ua", "nr mh ki", "sb pg tl", "li ht", "do pa", "cy xk",
    "sm si", "va es", "pt es", "br gp", "sv ni", "hn sv", "ls sz bw", "lk bt", "gd ag dm", "sr tg", "jm tz", "er dj", "ao pg", "km mz", "cv nr", "gq gm", "bi gd", "am co", "bn bt", "sa pk", "kr jp", "il fi", "mn md", "af ke", "mm lt gh", "kh th", "np bt"];
  function near(f, list){
    function mid(c){var b = landBox(c); return [b.x + b.w / 2, b.y + b.h / 2]}
    var m = mid(f.code);
    function d(x){var p = mid(x.code), dx = Math.abs(p[0] - m[0]); return Math.pow(Math.min(dx, MAPD.W - dx), 2) + Math.pow(p[1] - m[1], 2)}
    return list.map(function(x){return [d(x), x]}).sort(function(a, b){return a[0] - b[0]}).map(function(x){return x[1]});
  }
  /* 3 falsche Antworten: Leicht zufällig, Mittel meist vom selben Kontinent, Schwer ähnliche Flaggen und Länder in der Nähe. Gemischt richtet sich nach dem Land. */
  function distractors(f){
    var lv = state.lvl === "0" ? String(f.lvl) : state.lvl, out = [];
    var all = (state.cont === "all" ? elig() : contFlags(state.cont)).filter(function(x){return x.code !== f.code});
    function add(list, n){
      for (var i = 0; i < list.length && n > 0 && out.length < 3; i++) if (list[i].code !== f.code && out.indexOf(list[i]) < 0){out.push(list[i]); n--}
    }
    if (lv === "2"){
      var same = shuffle(all.filter(function(x){return x.c === f.c}));
      add(same.filter(function(x){return x.lvl > 1}), Math.random() < .5 ? 3 : 2);
      add(shuffle(state.pool), 3); add(shuffle(all), 3);
    } else if (lv === "3"){
      if (MODE === "flags"){
        var look = {}; LOOK.forEach(function(g){g = g.split(" "); if (g.indexOf(f.code) >= 0) g.forEach(function(c){look[c] = 1})});
        add(shuffle(all.filter(function(x){return look[x.code]})), 2);
      }
      add(shuffle(near(f, all).slice(0, 7)), 3);
    }
    add(shuffle(state.pool), 3); add(shuffle(all), 3);
    return out;
  }
  function ask(){
    var f = state.q[state.i];
    state.locked = false;
    $("count").textContent = _t("Frage ") + (state.i + 1) + "/" + ROUNDS;
    $("score").textContent = state.score + _t(" richtig");
    $("fill").style.width = (state.i / ROUNDS * 100) + "%";
    $("bar").setAttribute("aria-valuenow", state.i);
    $("bar").setAttribute("aria-valuemax", ROUNDS);
    $("grid").classList.toggle("duel", MODE === "duel");
    $("country").textContent = MODE === "duel" ? dcat(f.cat)[4] : (MODE === "cap" ? f.cap : f.name) + "?";
    $("askLab").textContent = MODE === "duel" ? dcat(f.cat)[3] : MODE === "cap" ? _t("Zu welchem Land gehört die Hauptstadt") : MODE === "pop" ? _t("Wie viele Einwohner hat") : _t("Welche Flagge gehört zu");
    $("msg").textContent = ""; $("msg").className = "msg";
    state.qStart = Date.now();
    var opts;
    if (MODE === "duel") opts = f.opts;
    else if (MODE === "pop") opts = popOptions(f);
    else opts = shuffle(distractors(f).concat([f]));
    var grid = $("grid"); grid.innerHTML = "";
    opts.forEach(function(o, k){
      var b = document.createElement("button");
      b.className = "opt" + (MODE === "duel" ? " dl" : MODE !== "flags" ? " txt" : ""); b.type = "button";
      b.dataset.code = o.code;
      if (MODE === "duel"){
        var di = document.createElement("img"); di.alt = ""; di.src = src(o); di.draggable = false; b.appendChild(di);
        var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = o.name; b.appendChild(nm);
        var vl = document.createElement("span"); vl.className = "vl"; vl.textContent = fmtDuel(dval(o, f.cat), f.cat); b.appendChild(vl);
      } else if (MODE === "pop"){
        b.textContent = o.label;
      } else if (MODE === "cap"){
        b.textContent = o.name;
      } else {
        b.setAttribute("aria-label", "Flagge " + "ABCD".charAt(k));
        var im = document.createElement("img"); im.alt = ""; im.src = src(o); im.draggable = false;
        b.appendChild(im);
      }
      b.addEventListener("click", function(){pick(b, o)});
      grid.appendChild(b);
    });
  }
  function pick(btn, o){
    if (state.locked) return;
    state.locked = true;
    state.acc += Date.now() - state.qStart;
    $("timer").textContent = fmt(state.acc, false);
    var f = state.q[state.i], ok = o.code === f.code;
    var btns = $("grid").querySelectorAll(".opt");
    for (var k = 0; k < btns.length; k++){
      var b = btns[k]; b.disabled = true;
      if (b.dataset.code === f.code) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
      else b.classList.add("dim");
    }
    var m = $("msg");
    if (MODE !== "duel"){
      var wBefore = loadArr(KEYW).length;
      mark(f.code, ok);
      onAnswer(f, ok, wBefore);
    } else duelAnswer(ok);
    state.results.push({f: f, ok: ok});
    if (ok){
      state.score++;
      m.textContent = _t("Richtig"); m.className = "msg ok";
    } else {
      state.missed.push(f);
      m.textContent = MODE === "duel"
        ? _t("Leider falsch: ") + byCode(f.code).name + _t(" liegt vorn.")
        : MODE === "pop"
        ? _t("Leider falsch: ") + f.name + _t(" hat etwa ") + fmtPop(f.pop) + _t(" Einwohner.")
        : MODE === "cap"
        ? _t("Leider falsch: ") + f.cap + _t(" ist die Hauptstadt von ") + f.name + "."
        : _t("Leider falsch: das war ") + o.name + _t(". Richtig: ") + f.name + ".";
      m.className = "msg bad";
    }
    $("score").textContent = state.score + _t(" richtig");
    $("fill").style.width = ((state.i + 1) / ROUNDS * 100) + "%";
    state.advance = setTimeout(function(){
      state.i++;
      if (state.i >= ROUNDS) { if (state.practice) finishPractice(); else finish(); } else ask();
    }, ok ? 900 : 2000);
  }
  function resetToStart(){
    $("name").value = sessName;
    syncNext(); syncStats();
    show("start");
  }
  /* laufende Runde still beenden: nichts zählt, nichts läuft weiter */
  function stopAll(){
    if (state) clearTimeout(state.advance);
    clearInterval(tick); clearInterval(tq.tick); clearTimeout(mq.adv); tq.over = true; mq.done = true; mys.done = true;
  }
  /* ===== Zurück-Taste (Handy, Browser): geht einen Schritt in der Seite zurück ===== */
  var hStack = ["home"], hId = String(Date.now()) + Math.random(), hOn = false, hSkip = false, hTm = 0;
  function histView(){
    var sec = document.querySelector(".app > section.screen:not(.hidden)"), id = sec ? sec.id : "home";
    if (id === "mysScreen"){["mysStart", "mysPlay", "mysBoardV", "mysEnd"].forEach(function(x){if (!$(x).classList.contains("hidden")) id = x})}
    else if (/^(mq|tq|kq|rg)Screen$/.test(id)) id = sec.dataset.v;
    return id;
  }
  function histLevel(v){
    if (v === "home") return 0;
    if (/^(setup|wrongs|boardScreen)$|^..(Setup|BoardV|WrongV)$|^mysBoardV$/.test(v)) return 2;
    if (/^(quiz|end|pend)$|(Play|End)$/.test(v)) return 3;
    return 1;
  }
  function histLater(){if (hOn){clearTimeout(hTm); hTm = setTimeout(histSync, 0)}}
  function histSync(){
    if (!hOn || hSkip) return;
    var v = histView(), L = histLevel(v), top = hStack.length - 1, k = top;
    if (hStack[top] === v) return;
    while (k > 0 && histLevel(hStack[k]) > L) k--;
    if (k < top){hStack.length = k + 1; hSkip = true; history.go(k - top); return}
    if (histLevel(hStack[top]) === L){hStack[top] = v; return}
    hStack.push(v);
    try{history.pushState({s: hId, i: hStack.length - 1}, "")}catch(e){hOn = false}
  }
  function histShow(v){
    var P = v.slice(0, 2);
    stopAll();
    if (v === "home") goHome();
    else if (v === "start") resetToStart();
    else if (v === "wrongs"){if (loadArr(KEYW).length){renderWrongs(); show(v)} else resetToStart()}
    else if (v === "mysStart"){mysSync(); mysHistRender(); mysView(v)}
    else if (/^..WrongV$/.test(v)) $(P + "OpenWrong").click();
    else if (/^(mq|tq|kq|rg)(Start|Setup)$/.test(v)){
      ({mq: mqShowBest, tq: tqShowBest, kq: kqShowBest, rg: rgShowBest})[P]();
      ({mq: FLOW_MQ, tq: FLOW_TQ, kq: FLOW_KQ, rg: FLOW_RG})[P].view(v);
    }
    else show(v);
  }
  function histInit(){
    if (!window.history || !history.pushState) return;
    try{history.replaceState({s: hId, i: 0}, "")}catch(e){return}
    hOn = true;
    window.addEventListener("popstate", function(e){
      if (hSkip){hSkip = false; histSync(); return}
      var st = e.state, i = st && st.s === hId ? st.i : -1;
      if (i < 0){hStack = ["home"]; try{history.replaceState({s: hId, i: 0}, "")}catch(x){} histShow("home"); return}
      if (i >= hStack.length){hSkip = true; history.go(hStack.length - 1 - i); return}
      if (i === hStack.length - 1) return;
      hStack.length = i + 1; histShow(hStack[i]);
    });
    histLater();
  }
  function goHome(){
    stopAll(); syncHome(); syncAchBtn(); show("home");
  }
  $("homeBtn").addEventListener("click", goHome);
  $("endHome").addEventListener("click", goHome);
  $("cancel").addEventListener("click", function(){
    clearTimeout(state.advance);
    clearInterval(tick);
    if (state.practice){syncStats(); show("start")}
    else if (state.results.length === 0){if (state.quick) goHome(); else resetToStart()}
    else finish(true);
  });

  /* Ende + Bestenliste */
  function finish(early){
    clearInterval(tick);
    /* Abbruch: Rest zählt als nicht gelöst, pro offene Frage 10 s Zeitstrafe */
    if (early) state.acc += (ROUNDS - state.results.length) * 10000;
    state.ms = state.acc;
    if (!early) zaehle(state.quick ? "sofort" : MODE, true);
    entry = {name: state.name, lvl: state.key, n: ROUNDS, score: state.score, ms: state.ms, ts: Date.now()};
    var all = load();
    if (!state.quick && entry.score > 0){all.push(entry); saveArr(KEY, all)}
    if (MODE !== "duel") checkRound(); else duelRound(early);
    $("quickBox").classList.toggle("hidden", !state.quick || !!early || state.score === 0);
    $("endHome").classList.remove("hidden"); $("endHome").textContent = state.quick ? _t("Andere Quizze") : _t("Zum Menü");
    $("boardBox").classList.toggle("hidden", !!state.quick);
    $("endWho").textContent = (state.quick ? _t("Flaggen-Quiz") : state.name) + (early ? _t(" (abgebrochen)") : "");
    $("endScore").textContent = state.score + "/" + ROUNDS;
    $("endTime").textContent = _t("Zeit ") + fmt(state.ms, true);
    $("endLvl").textContent = LVL[state.lvl] + ", " + CONT[state.cont] + ", " + ROUNDS + " " + unit();
    viewLvl = state.lvl; viewC = state.cont; viewN = ROUNDS;
    boardData = all;
    $("boardHint").textContent = DB_URL ? _t("Bestenliste wird geladen …") : _t("Gleich viele richtig? Dann gewinnt die schnellere Zeit. Die Liste liegt auf diesem Gerät.");
    if (state.quick) $("endRank").classList.add("hidden"); else updateRank();
    var list = $("resList"); list.innerHTML = "";
    list.classList.toggle("one", MODE === "duel");
    var nWrong = state.results.filter(function(r){return !r.ok}).length;
    list.classList.add("only");
    function syncRes(){
      var only = list.classList.contains("only");
      $("resTitle").textContent = only ? (nWrong ? _t("Das üben wir noch") : _t("Alles richtig!")) : _t("Deine Antworten");
      $("resTog").textContent = only ? (state.results.length === 1 ? _t("Die Antwort anzeigen") : _t("Alle ") + state.results.length + _t(" Antworten anzeigen")) : _t("Nur falsche anzeigen");
      $("resTog").setAttribute("aria-expanded", only ? "false" : "true");
      list.classList.toggle("hidden", only && nWrong === 0);
    }
    $("resTog").onclick = function(){list.classList.toggle("only"); syncRes()};
    syncRes();
    state.results.forEach(function(r){
      var li = document.createElement("li");
      li.className = r.ok ? "ok" : "bad";
      fillItem(li, r.f);
      if (r.ok){
        var bd = document.createElement("i"); bd.className = "bd"; bd.setAttribute("aria-label", "richtig");
        bd.textContent = "✓"; li.appendChild(bd);
      }
      list.appendChild(li);
    });
    renderFilters(); renderRows();
    $("endSlot").appendChild($("boardBox"));
    show("end");
    if (state.quick){
      $("quickName").value = sessName; syncQuick();
      if (!early && state.score > 0) quickRank(entry);
      return;
    }
    postEntry();
  }
  /* "Sofort spielen": möglicher Platz, danach freiwilliger Eintrag */
  function quickRank(mine){
    $("endRank").classList.add("hidden");
    fetchBoard(function(list){
      if (entry !== mine || mine.name) return;
      var better = list.filter(function(e){return e.lvl === mine.lvl && (e.n || 20) === mine.n && (e.score > mine.score || (e.score === mine.score && e.ms <= mine.ms))}).length;
      $("endRank").textContent = _t("Das wäre Platz ") + (better + 1);
      $("endRank").classList.remove("hidden");
    });
  }
  function quickNameVal(){return $("quickName").value.replace(/\s+/g, " ").trim()}
  function syncQuick(){$("quickSave").disabled = !quickNameVal()}
  function quickSave(){
    var n = quickNameVal();
    if (!n || !entry || entry.name || !state.quick) return;
    entry.name = n; state.name = n;
    sessName = n; try{ localStorage.setItem("flaggen-name", n) }catch(e){}
    $("name").value = n; syncNext();
    var all = load(); all.push(entry); saveArr(KEY, all); boardData = all;
    try{ $("quickName").blur() }catch(e){}
    $("quickBox").classList.add("hidden"); $("boardBox").classList.remove("hidden");
    $("endWho").textContent = n;
    updateRank(); renderFilters(); renderRows(); postEntry();
  }
  $("quickName").addEventListener("input", syncQuick);
  $("quickName").addEventListener("keydown", function(e){if (e.key === "Enter") quickSave()});
  $("quickSave").addEventListener("click", quickSave);
  function postEntry(){
    if (DB_URL){
      (entry.score > 0 ? postScore(entry) : Promise.resolve()).then(function(){
        fetchBoard(function(list, online){
          if (online && entry.score > 0 && !list.some(function(e){return e.ts === entry.ts && e.name === entry.name})) list.push(entry);
          boardData = list; updateRank(); renderFilters(); renderRows();
          $("boardHint").textContent = online
            ? _t("Gemeinsame Bestenliste. Gleich viele richtig? Dann gewinnt die schnellere Zeit.")
            : _t("Keine Verbindung: Es wird nur die Liste auf diesem Gerät gezeigt.");
        });
      });
    }
  }
  function curKey(){return pre() + viewLvl + (viewC === "all" ? "" : ":" + viewC)}
  function updateRank(){
    var r = sortBoard(boardData.filter(function(e){return e.lvl === state.key && (e.n || 20) === ROUNDS}))
      .findIndex(function(e){return e.ts === entry.ts && e.name === entry.name}) + 1;
    $("endRank").textContent = r > 0 ? _t("Platz ") + r : "";
    $("endRank").classList.toggle("hidden", r < 1);
  }
  function fill(sel, opts, cur){
    sel.innerHTML = "";
    opts.forEach(function(o){
      var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1];
      if (String(o[0]) === String(cur)) op.selected = true;
      sel.appendChild(op);
    });
  }
  function renderFilters(){
    var isD = MODE === "duel";
    $("fCat").classList.toggle("hidden", !isD);
    document.querySelector("#boardBox .filters").classList.toggle("four", isD);
    if (isD) fill($("fCat"), DCATS.map(function(c){return [c[0], c[1]]}), DCAT);
    fill($("fLvl"), ["1","2","3","0"].map(function(l){return [l, LVL[l]]}), viewLvl);
    fill($("fC"), CONT_ORDER.map(function(c){return [c, CONT[c]]}), viewC);
    var ns = MODE === "duel" ? [5, 10, 20] : [10, 20], key = curKey();
    boardData.forEach(function(e){if (e.lvl === key){var n = e.n || 20; if (ns.indexOf(n) < 0) ns.push(n)}});
    if (ns.indexOf(viewN) < 0) ns.push(viewN);
    ns.sort(function(a, b){return a - b});
    fill($("fN"), ns.map(function(n){return [n, n + " " + unit()]}), viewN);
  }
  $("fCat").addEventListener("change", function(){DCAT = this.value; renderFilters(); renderRows()});
  $("fLvl").addEventListener("change", function(){viewLvl = this.value; renderFilters(); renderRows()});
  $("fC").addEventListener("change", function(){viewC = this.value; renderFilters(); renderRows()});
  $("fN").addEventListener("change", function(){viewN = parseInt(this.value, 10); renderRows()});
  function rowEl(rank, e, me){
    var li = document.createElement("li");
    li.className = "row" + (me ? " me" : "");
    var r = document.createElement("span"); r.className = "r"; r.textContent = rank + ".";
    var n = document.createElement("span"); n.className = "nm"; n.textContent = e.name;
    var s = document.createElement("span"); s.className = "sc"; s.textContent = e.score + "/" + (e.n || 20);
    var t = document.createElement("span"); t.className = "tm"; t.textContent = fmt(e.ms, true);
    li.appendChild(r); li.appendChild(n); li.appendChild(s); li.appendChild(t);
    return li;
  }
  function renderRows(){
    var ol = $("rows"); ol.innerHTML = "";
    var key = curKey();
    var list = sortBoard(boardData.filter(function(e){return e.lvl === key && (e.n || 20) === viewN}));
    if (!list.length){
      var d = document.createElement("li"); d.className = "empty";
      d.textContent = _t("Hier ist noch niemand eingetragen."); ol.appendChild(d); return;
    }
    var meIdx = -1;
    list.forEach(function(e, i){if (entry && e.ts === entry.ts && e.name === entry.name) meIdx = i});
    list.slice(0, MAXROWS).forEach(function(e, i){ol.appendChild(rowEl(i + 1, e, i === meIdx))});
    if (meIdx >= MAXROWS){
      var g = document.createElement("li"); g.className = "gap"; g.textContent = "…"; ol.appendChild(g);
      ol.appendChild(rowEl(meIdx + 1, list[meIdx], true));
    }
  }
  $("openBoard").addEventListener("click", function(){
    entry = null;
    if (MODE === "duel") DCAT = chosen("cat", "h");
    viewLvl = chosen("lvl", "0"); viewC = chosen("cont", "all"); viewN = parseInt(chosen("n", "10"), 10);
    boardData = load();
    $("boardSlot").appendChild($("boardBox")); $("boardBox").classList.remove("hidden");
    $("boardHint").textContent = DB_URL ? _t("Bestenliste wird geladen …") : _t("Die Liste liegt auf diesem Gerät.");
    renderFilters(); renderRows();
    show("boardScreen");
    if (DB_URL){
      fetchBoard(function(list, online){
        boardData = list; renderFilters(); renderRows();
        $("boardHint").textContent = online
          ? _t("Gemeinsame Bestenliste. Gleich viele richtig? Dann gewinnt die schnellere Zeit.")
          : _t("Keine Verbindung: Es wird nur die Liste auf diesem Gerät gezeigt.");
      });
    }
  });
  $("boardBack").addEventListener("click", function(){show("start")});
  $("again").addEventListener("click", function(){
    if (state && state.quick){quickPlay(); return}
    $("name").value = sessName; syncNext(); syncStats();
    if (sessName) begin(); else show("start");
  });

  /* ===== Erfolge ===== */
  var KEYA = "flaggen-erfolge", KEYS = "flaggen-stats", achM = "flags", toastQ = [], toastBusy = false;
  var REGIONS = [
    ["nord", _t("Nordeuropa-Kenner"), _t("Nordeuropa und dem Baltikum"), "no se dk fi is ee lv lt"],
    ["balk", _t("Balkan-Kenner"), _t("dem Balkan"), "al ba bg hr xk me mk rs si gr ro"],
    ["bene", _t("Benelux-Kenner"), _t("den Benelux-Staaten"), "be nl lu"],
    ["kari", _t("Karibik-Kenner"), _t("der Karibik"), "cu jm ht do bs bb tt ag dm lc vc gd kn"],
    ["sued", _t("Südsee-Kenner"), _t("der Südsee"), "fj ki mh fm nr pw pg ws sb to tv vu"],
    ["arab", _t("Arabien-Kenner"), _t("der Arabischen Halbinsel"), "sa ye om ae qa bh kw"]
  ];
  var STAR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.300 6.100 20.500l1.200-6.500L2.500 9.400l6.600-.9z"/></svg>';
  var STAR_O = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.300 6.100 20.500l1.200-6.500L2.500 9.400l6.600-.9z"/></svg>';
  function objGet(k){
    try{var o = JSON.parse(localStorage.getItem(k) || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}}catch(e){return {}}
  }
  function objSet(k, o){try{localStorage.setItem(k, JSON.stringify(o))}catch(e){}}
  function eligFor(m){return eligOf(m)}
  function known(m){return loadArr(keyOf(m, "richtig"))}
  function newStat(){return {cur: 0, best: 0, pr: 0, wc: {}}}
  function statOf(m){var s = objGet(KEYS)[m]; return s && typeof s === "object" ? s : newStat()}

  function duelDefs(){
    var out = [], G1 = _t("Serien"), G2 = _t("Menge"), G3 = _t("Perfekte Runden"), G4 = _t("Kategorien"), G5 = _t("Tempo");
    function add(o){o.id = "duel:" + o.id; out.push(o)}
    [[10, "bronze"], [20, "silver"], [35, "gold"], [50, "gold"]].forEach(function(t){
      add({id: "s-" + t[0], g: G1, title: t[0] + _t(" in Folge"), desc: t[0] + _t(" Duelle hintereinander richtig"), type: "streak", need: t[0], tier: t[1]});
    });
    [[100, "bronze"], [250, "silver"], [500, "gold"]].forEach(function(t){
      add({id: "ok-" + t[0], g: G2, title: t[0] + _t(" Duelle"), desc: t[0] + _t(" Duelle insgesamt richtig"), type: "dstat", key: "ok", need: t[0], tier: t[1]});
    });
    [[15, "bronze"], [40, "gold"]].forEach(function(t){
      add({id: "rd-" + t[0], g: G2, title: _t("Vielspieler ") + t[0], desc: t[0] + _t(" Runden zu Ende gespielt"), type: "dstat", key: "rounds", need: t[0], tier: t[1]});
    });
    add({id: "p10", g: G3, title: _t("Fehlerfrei"), desc: _t("Eine Runde mit mindestens 10 Duellen ohne Fehler"), type: "event"});
    add({id: "p20", g: G3, title: _t("Fehlerfrei XL"), desc: _t("Eine Runde mit 20 Duellen ohne Fehler"), type: "event"});
    add({id: "phard", g: G3, title: _t("Schwer-Held"), desc: _t("Mindestens 10 Duelle auf Schwer ohne Fehler"), type: "event"});
    add({id: "pall", g: G3, title: _t("Weltreise"), desc: _t("Mindestens 20 Duelle mit allen Kontinenten ohne Fehler"), type: "event"});
    DCATS.forEach(function(c){
      add({id: "pc-" + c[0], g: G4, title: c[1] + _t("-Profi"), desc: _t("10 Duelle zu \"") + c[1] + _t("\" ohne Fehler (nicht auf Leicht)"), type: "event"});
    });
    add({id: "allcat", g: G4, title: _t("Alleskönner"), desc: _t("In allen 5 Kategorien eine fehlerfreie Runde"), type: "dstat", key: "pcn", need: 5, tier: "gold"});
    add({id: "blitz", g: G5, title: _t("Blitzduell"), desc: _t("10 Duelle fehlerfrei in unter 30 Sekunden"), type: "event"});
    add({id: "fast", g: G5, title: _t("Schnelldenker"), desc: _t("Mindestens 10 Duelle, im Schnitt unter 3 Sekunden und mindestens 90 % richtig"), type: "event"});
    return out;
  }
  function defs(m){
    if (m === "duel") return duelDefs();
    var noun = m === "cap" ? _n("Hauptstädte") : m === "pop" ? _n("Einwohnerzahlen") : _n("Flaggen"), el = eligFor(m), okc = {}, out = [];
    el.forEach(function(f){okc[f.code] = f});
    var G1 = _t("Kontinente und Regionen"), G2 = _t("Lernstand"), G3 = _t("Perfekte Runden"), G4 = _t("Serien"), G5 = _t("Tempo"), G6 = _t("Üben");
    function add(o){o.id = m + ":" + o.id; out.push(o)}
    CONT_ORDER.slice(1).forEach(function(c){
      var codes = el.filter(function(f){return f.c === c}).map(function(f){return f.code});
      add({id: "c-" + c, g: G1, title: CONT[c] + _t("-Experte"), desc: _t("Alle ") + noun + _t(" aus ") + CONT[c] + _t(" gelernt"), type: "set", codes: codes});
    });
    add({id: "world", g: G1, title: _t("Weltmeister"), desc: _t("Alle ") + noun + _t(" gelernt"), type: "set", codes: el.map(function(f){return f.code})});
    REGIONS.forEach(function(r){
      var codes = r[3].split(" ").filter(function(c){return okc[c]});
      if (codes.length < 2) return;
      var names = codes.length <= 6 ? " (" + codes.map(function(c){return okc[c].name}).join(", ") + ")" : "";
      add({id: "r-" + r[0], g: G1, title: r[1], desc: _t("Alle ") + noun + _t(" aus ") + r[2] + _t(" gelernt") + names, type: "set", codes: codes});
    });
    [[10, "bronze"], [25, "bronze"], [50, "silver"], [100, "gold"], [150, "gold"]].forEach(function(t){
      add({id: "k-" + t[0], g: G2, title: t[0] + _t(" gelernt"), desc: t[0] + " " + noun + _t(" richtig gelernt"), type: "count", need: t[0], tier: t[1]});
    });
    add({id: "p10", g: G3, title: _t("Fehlerfrei"), desc: _t("Eine Runde mit mindestens 10 Fragen ohne Fehler"), type: "event"});
    add({id: "p20", g: G3, title: _t("Fehlerfrei XL"), desc: _t("Eine Runde mit mindestens 20 Fragen ohne Fehler"), type: "event"});
    add({id: "phard", g: G3, title: _t("Schwer-Held"), desc: _t("Eine fehlerfreie Runde mit mindestens 10 Fragen auf Schwer"), type: "event"});
    add({id: "pall", g: G3, title: _t("Alles auf einmal"), desc: _t("Alle ") + noun + _t(" eines Kontinents in einer Runde fehlerfrei"), type: "event"});
    [[5, "bronze"], [10, "bronze"], [25, "silver"], [50, "gold"]].forEach(function(t){
      add({id: "s-" + t[0], g: G4, title: t[0] + _t(" in Folge"), desc: t[0] + _t(" richtige Antworten hintereinander"), type: "streak", need: t[0], tier: t[1]});
    });
    add({id: "blitz", g: G5, title: _t("Blitzrunde"), desc: _t("10 Fragen fehlerfrei in unter 20 Sekunden"), type: "event"});
    add({id: "fast", g: G5, title: _t("Schnelldenker"), desc: _t("Mindestens 10 Fragen, im Schnitt unter 2 Sekunden pro Antwort und mindestens 80 % richtig"), type: "event"});
    add({id: "clean", g: G6, title: _t("Reiner Tisch"), desc: _t("Die Liste der falschen ") + noun + _t(" komplett leeren (ab 3 Fehlern)"), type: "event"});
    add({id: "comeback", g: G6, title: _t("Comeback"), desc: _t("Einen Eintrag, den du dreimal falsch hattest, endlich richtig"), type: "event"});
    add({id: "fleiss", g: G6, title: _t("Fleißig"), desc: _t("10 Übungsrunden abgeschlossen"), type: "pr", need: 10});
    return out;
  }
  function progress(d, m){
    if (d.type === "set"){
      var k = known(m);
      return [d.codes.filter(function(x){return k.indexOf(x) >= 0}).length, d.codes.length];
    }
    if (d.type === "count") return [Math.min(known(m).filter(byCode).length, d.need), d.need];
    if (d.type === "streak") return [Math.min(statOf(m).best || 0, d.need), d.need];
    if (d.type === "pr") return [Math.min(statOf(m).pr || 0, d.need), d.need];
    if (d.type === "dstat"){var sv = statOf(m)[d.key]; sv = typeof sv === "object" ? Object.keys(sv).length : (sv || 0); return [Math.min(sv, d.need), d.need]}
    return null;
  }
  function unlock(id, silent){
    var a = objGet(KEYA);
    if (a[id]) return;
    a[id] = Date.now(); objSet(KEYA, a);
    if (silent) return;
    var m = id.split(":")[0], d = defs(m).filter(function(x){return x.id === id})[0];
    if (d) toast(d.title, m === "duel" ? _t("Vergleichs-Quiz") : m === "cap" ? _t("Hauptstadt-Quiz") : m === "pop" ? _t("Einwohner-Quiz") : _t("Flaggen-Quiz"));
  }
  function checkProgress(m, silent){
    defs(m).forEach(function(d){
      var p = progress(d, m);
      if (p && p[0] >= p[1]) unlock(d.id, silent);
    });
  }
  function onAnswer(f, ok, wBefore){
    touchStreak();
    var S = objGet(KEYS), s = S[MODE];
    if (!s || typeof s !== "object") s = S[MODE] = newStat();
    if (!s.wc) s.wc = {};
    var comeback = false;
    if (ok){
      s.cur = (s.cur || 0) + 1;
      if (s.cur > (s.best || 0)) s.best = s.cur;
      if ((s.wc[f.code] || 0) >= 3){comeback = true; s.wc[f.code] = 0}
    } else {
      s.cur = 0;
      s.wc[f.code] = (s.wc[f.code] || 0) + 1;
    }
    var len = loadArr(KEYW).length;
    s.wmax = Math.max(s.wmax || 0, wBefore, len);
    var cleaned = ok && len === 0 && s.wmax >= 3;
    if (len === 0) s.wmax = 0;
    objSet(KEYS, S);
    if (comeback) unlock(MODE + ":comeback");
    if (cleaned) unlock(MODE + ":clean");
    checkProgress(MODE, false);
  }
  function duelAnswer(ok){
    touchStreak();
    var S = objGet(KEYS), s = S.duel;
    if (!s || typeof s !== "object") s = S.duel = newStat();
    if (ok){s.cur = (s.cur || 0) + 1; if (s.cur > (s.best || 0)) s.best = s.cur; s.ok = (s.ok || 0) + 1}
    else s.cur = 0;
    objSet(KEYS, S); checkProgress("duel", false);
  }
  function duelRound(early){
    var S = objGet(KEYS), s = S.duel;
    if (!s || typeof s !== "object") s = S.duel = newStat();
    var perfect = !early && state.score === ROUNDS;
    if (!early) s.rounds = (s.rounds || 0) + 1;
    if (!s.pc || typeof s.pc !== "object") s.pc = {};
    if (perfect && ROUNDS >= 10 && state.lvl !== "1") s.pc[DCAT] = 1;
    s.pcn = Object.keys(s.pc).length;
    objSet(KEYS, S);
    if (perfect && ROUNDS >= 10) unlock("duel:p10");
    if (perfect && ROUNDS >= 20) unlock("duel:p20");
    if (perfect && ROUNDS >= 10 && state.lvl === "3") unlock("duel:phard");
    if (perfect && ROUNDS >= 20 && state.cont === "all") unlock("duel:pall");
    if (perfect && ROUNDS >= 10 && state.lvl !== "1") unlock("duel:pc-" + DCAT);
    if (perfect && ROUNDS === 10 && state.ms < 30000) unlock("duel:blitz");
    if (!early && ROUNDS >= 10 && state.ms / ROUNDS < 3000 && state.score >= ROUNDS * 0.9) unlock("duel:fast");
    checkProgress("duel", false);
  }
  function checkRound(){
    var m = MODE, perfect = state.score === ROUNDS;
    if (perfect && ROUNDS >= 10) unlock(m + ":p10");
    if (perfect && ROUNDS >= 20) unlock(m + ":p20");
    if (perfect && ROUNDS >= 10 && state.lvl === "3") unlock(m + ":phard");
    if (perfect && state.cont !== "all" && ROUNDS === contFlags(state.cont).length) unlock(m + ":pall");
    if (perfect && ROUNDS === 10 && state.ms < 20000) unlock(m + ":blitz");
    if (ROUNDS >= 10 && state.ms / ROUNDS < 2000 && state.score >= ROUNDS * 0.8) unlock(m + ":fast");
  }
  function bumpPractice(){
    var S = objGet(KEYS), s = S[MODE];
    if (!s || typeof s !== "object") s = S[MODE] = newStat();
    s.pr = (s.pr || 0) + 1;
    objSet(KEYS, S);
    checkProgress(MODE, false);
  }
  function toast(title, sub){
    toastQ.push([title, sub]);
    if (!toastBusy) nextToast();
  }
  function nextToast(){
    var t = toastQ.shift(), el = $("toast");
    if (!t){toastBusy = false; return}
    toastBusy = true;
    el.innerHTML = "";
    var b = document.createElement("div"); b.textContent = _t("Erfolg: ") + t[0];
    var s = document.createElement("small"); s.textContent = t[1];
    el.appendChild(b); el.appendChild(s);
    el.classList.add("show");
    setTimeout(function(){el.classList.remove("show"); setTimeout(nextToast, 450)}, 2800);
  }
  function renderAch(){
    var a = objGet(KEYA), list = defs(achM), box = $("achList"); box.innerHTML = "";
    var done = list.filter(function(d){return a[d.id]}).length;
    $("achNum").textContent = done + "/" + list.length;
    $("achFill").style.width = (done / list.length * 100) + "%";
    $("learnBox").classList.toggle("hidden", achM === "duel");
    var T = eligFor(achM).length, kn = loadArr(keyOf(achM, "richtig")).filter(byCode).length;
    $("learnNum").textContent = kn + "/" + T;
    $("learnFill").style.width = (kn / T * 100) + "%";
    var grp = null, wrap = null;
    list.forEach(function(d){
      if (d.g !== grp){
        grp = d.g;
        var h = document.createElement("div"); h.className = "agrp"; h.textContent = grp; box.appendChild(h);
        wrap = document.createElement("div"); wrap.className = "alist"; box.appendChild(wrap);
      }
      var isDone = !!a[d.id], p = progress(d, achM);
      var row = document.createElement("div");
      row.className = "ach" + (isDone ? " done" : "") + (d.tier ? " " + d.tier : "");
      var ic = document.createElement("span"); ic.className = "ai"; ic.innerHTML = isDone ? STAR : STAR_O;
      var tx = document.createElement("div"); tx.className = "at";
      var b = document.createElement("b"); b.textContent = d.title;
      var s = document.createElement("small"); s.textContent = d.desc;
      tx.appendChild(b); tx.appendChild(s);
      var pr = document.createElement("span"); pr.className = "ap";
      pr.textContent = isDone ? _t("Geschafft") : (p ? p[0] + "/" + p[1] : _t("Offen"));
      row.appendChild(ic); row.appendChild(tx); row.appendChild(pr); wrap.appendChild(row);
    });
  }
  function syncAchBtn(){
    $("openAch").textContent = LANG === "en" ? "Awards" : "Erfolge";
  }
  function refreshAch(){syncAchBtn()}
  function setAchMode(m){
    achM = m;
    $("achFlags").setAttribute("aria-pressed", String(m === "flags"));
    $("achCap").setAttribute("aria-pressed", String(m === "cap"));
    $("achPop").setAttribute("aria-pressed", String(m === "pop"));
    $("achDuel").setAttribute("aria-pressed", String(m === "duel"));
    renderAch();
  }
  $("openAch").addEventListener("click", function(){renderAch(); show("achScreen")});
  $("achBack").addEventListener("click", function(){syncAchBtn(); show("home")});

  /* Dunkelmodus */
  function applyTheme(dark){
    if (dark) document.documentElement.setAttribute("data-theme", "dark"); else document.documentElement.removeAttribute("data-theme");
    $("themeSw").setAttribute("aria-checked", String(dark)); $("themeSw2").setAttribute("aria-checked", String(dark));
    try{document.querySelector("meta[name=theme-color]").setAttribute("content", dark ? "#15101F" : "#FBF6EE")}catch(e){}
  }
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark");
  function flipTheme(){
    var dark = $("themeSw").getAttribute("aria-checked") !== "true";
    applyTheme(dark);
    try{localStorage.setItem("flaggen-theme", dark ? "dark" : "light")}catch(e){}
  }
  $("themeSw").addEventListener("click", flipTheme); $("themeSw2").addEventListener("click", flipTheme);

  /* Weltkarte */
  var MAPD = GEO_MAPD, mapBuilt = false, mapVB, mapAnim = 0, mapSel = null;
  var MAPREG = [[_t("Welt"),-180,180,84,-57],[_t("Europa"),-14,46,72,36],[_t("Asien"),26,150,56,-10],[_t("Afrika"),-20,53,38,-36],[_t("Nordamerika"),-170,-50,75,7],[_t("Südamerika"),-85,-33,14,-57],[_t("Ozeanien"),110,180,6,-48]];
  function dotR(svg, vb){var cw = svg.getBoundingClientRect().width || 340, k = vb.w / cw, z = MAPD.W / vb.w, rp = Math.min(2 * Math.pow(z, .75), 10); return [Math.max(1.1, rp * .38) * k, rp * k]}
  function setDots(svg, vb){
    var d = dotR(svg, vb);
    svg.querySelectorAll("circle").forEach(function(c){c.setAttribute("r", Math.max(c.classList.contains("ring") ? d[1] : d[0], .3))});
  }
  function addRings(g){
    Object.keys(MAPD.dots).forEach(function(c){ if (!byCode(c)) return;
      var d = MAPD.dots[c], e = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      e.setAttribute("cx", d[0]); e.setAttribute("cy", d[1]); e.setAttribute("class", "ring"); e.dataset.c = c; g.appendChild(e);
    });
  }
  function mp(lon, lat){return [(lon + 180) / 360 * MAPD.W, (84 - lat) / 141 * MAPD.H]}
  function regBox(r){
    var a = mp(r[1], r[3]), b = mp(r[2], r[4]), asp = MAPD.W / MAPD.H;
    var w = b[0] - a[0], h = b[1] - a[1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
    if (w / h < asp) w = h * asp; else h = w / asp;
    w *= 1.08; h *= 1.08;
    return clampVB({x: cx - w / 2, y: cy - h / 2, w: w, h: h});
  }
  function clampVB(v){
    v.w = Math.min(MAPD.W, Math.max(MAPD.W / 24, v.w)); v.h = v.w * MAPD.H / MAPD.W;
    v.x = Math.max(0, Math.min(MAPD.W - v.w, v.x)); v.y = Math.max(0, Math.min(MAPD.H - v.h, v.y));
    return v;
  }
  function applyVB(){
    var svg = $("mapSvg"); svg.setAttribute("viewBox", mapVB.x + " " + mapVB.y + " " + mapVB.w + " " + mapVB.h);
    setDots(svg, mapVB);
  }
  function goVB(t){
    cancelAnimationFrame(mapAnim);
    var from = {x: mapVB.x, y: mapVB.y, w: mapVB.w, h: mapVB.h}, t0 = Date.now();
    (function step(){
      var k = Math.min(1, (Date.now() - t0) / 350); k = 1 - Math.pow(1 - k, 3);
      mapVB = {x: from.x + (t.x - from.x) * k, y: from.y + (t.y - from.y) * k, w: from.w + (t.w - from.w) * k, h: from.h + (t.h - from.h) * k};
      applyVB(); if (k < 1) mapAnim = requestAnimationFrame(step);
    })();
  }
  function zoomAt(f, px, py){
    var v = mapVB, nw = v.w / f;
    var nx = v.x + (v.w - nw) * px, ny = v.y + (v.h - nw * MAPD.H / MAPD.W) * py;
    mapVB = clampVB({x: nx, y: ny, w: nw, h: 0}); applyVB();
  }
  function mapState(f, learnedF, learnedC){
    var fl = learnedF.indexOf(f.code) >= 0, cp = f.cap ? learnedC.indexOf(f.code) >= 0 : fl;
    return fl && cp ? 3 : fl ? 1 : cp ? 2 : 0;
  }
  function mapStatusText(f){
    var lf = loadArr("flaggen-richtig"), lc = loadArr("flaggen-richtig-hs");
    var fl = lf.indexOf(f.code) >= 0, cp = lc.indexOf(f.code) >= 0;
    return f.name + _t(": Flagge ") + (fl ? "✓" : "–") + (f.cap ? _t(", Hauptstadt ") + (cp ? "✓" : "–") : "");
  }
  function buildMap(){
    var NS = "http://www.w3.org/2000/svg", svg = $("mapSvg");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet"); svg.style.aspectRatio = MAPD.W + " / " + MAPD.H;
    var g = document.createElementNS(NS, "g"); svg.appendChild(g);
    Object.keys(MAPD.paths).forEach(function(c){
      var p = document.createElementNS(NS, "path"); p.setAttribute("d", MAPD.paths[c]); p.dataset.c = c;
      if (!byCode(c)) p.setAttribute("class", "x");
      g.appendChild(p);
    });
    Object.keys(MAPD.dots).forEach(function(c){ if (!byCode(c)) return;
      var d = MAPD.dots[c], e = document.createElementNS(NS, "circle");
      e.setAttribute("cx", d[0]); e.setAttribute("cy", d[1]); e.dataset.c = c; g.appendChild(e);
    });
    addRings(g);
    var rg = $("mapRegs");
    MAPREG.forEach(function(r, i){
      var b = document.createElement("button"); b.type = "button"; b.textContent = r[0]; b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      b.addEventListener("click", function(){
        rg.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed", x === b ? "true" : "false")});
        goVB(i === 0 ? {x: 0, y: 0, w: MAPD.W, h: MAPD.H} : regBox(r));
      });
      rg.appendChild(b);
    });
    $("zIn").addEventListener("click", function(){zoomAt(1.6, .5, .5)});
    $("zOut").addEventListener("click", function(){zoomAt(1 / 1.6, .5, .5)});
    svg.addEventListener("wheel", function(e){
      e.preventDefault(); var b = svg.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.25 : .8, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    }, {passive: false});
    var ptr = {}, moved = 0, lastD = 0;
    svg.addEventListener("pointerdown", function(e){
      cancelAnimationFrame(mapAnim); ptr[e.pointerId] = {x: e.clientX, y: e.clientY}; moved = 0; lastD = 0;
    });
    svg.addEventListener("pointermove", function(e){
      var p = ptr[e.pointerId]; if (!p) return; if (e.pointerType === "mouse" && e.buttons === 0){delete ptr[e.pointerId]; lastD = 0; return}
      var ids = Object.keys(ptr), b = svg.getBoundingClientRect();
      if (ids.length >= 2){
        ptr[e.pointerId] = {x: e.clientX, y: e.clientY};
        var a = ptr[ids[0]], c = ptr[ids[1]], d = Math.hypot(a.x - c.x, a.y - c.y);
        if (lastD) zoomAt(d / lastD, ((a.x + c.x) / 2 - b.left) / b.width, ((a.y + c.y) / 2 - b.top) / b.height);
        lastD = d; moved = 99; return;
      }
      var dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 6) return;
      var k = mapVB.w / b.width; ptr[e.pointerId] = {x: e.clientX, y: e.clientY};
      mapVB = clampVB({x: mapVB.x - dx * k, y: mapVB.y - dy * k, w: mapVB.w, h: 0}); applyVB();
    });
    function up(e){
      var was = ptr[e.pointerId]; delete ptr[e.pointerId]; lastD = 0;
      if (was && moved < 6 && e.type === "pointerup") pickCountry(e);
    }
    svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
    function relAll(e){delete ptr[e.pointerId]; lastD = 0}
    window.addEventListener("pointerup", relAll); window.addEventListener("pointercancel", relAll); window.addEventListener("blur", function(){ptr = {}; lastD = 0});
    mapBuilt = true;
  }
  function pickCountry(e){
    var els = document.elementsFromPoint(e.clientX, e.clientY), el = null, best = 1e9;
    for (var i = 0; i < els.length; i++){
      var x = els[i]; if (x.dataset && x.dataset.c && x.closest("#mapSvg")){ el = x; if (x.tagName === "circle") break; }
    }
    var cs = $("mapSvg").querySelector(".sel"); if (cs) cs.classList.remove("sel");
    if (!el){$("mapInfo").textContent = _t("Tippe ein Land an"); return}
    var f = byCode(el.dataset.c);
    el.classList.add("sel");
    $("mapInfo").textContent = f ? mapStatusText(f) : _t("Nicht im Quiz");
  }
  function renderMap(){
    if (!mapBuilt){buildMap(); mapVB = {x: 0, y: 0, w: MAPD.W, h: MAPD.H}; applyVB()}
    var lf = loadArr("flaggen-richtig"), lc = loadArr("flaggen-richtig-hs"), cnt = [0, 0, 0, 0], st = {};
    FLAGS.forEach(function(f){var k = mapState(f, lf, lc); st[f.code] = k; cnt[k]++});
    $("mapSvg").querySelectorAll("[data-c]:not(.ring)").forEach(function(el){
      var k = st[el.dataset.c] || 0, c = el.getAttribute("class") || "";
      c = c.replace(/\bm[123]\b/g, "").trim();
      el.setAttribute("class", (c + (k ? " m" + k : "")).trim());
    });
    var L = [["#E9A23B", _t("Flagge"), cnt[1]], ["#4F86E8", _t("Hauptstadt"), cnt[2]], ["#2E9E5E", _t("Beides"), cnt[3]], ["var(--land)", _t("Noch offen"), cnt[0]]];
    $("mapLegend").innerHTML = L.map(function(l){return '<div><i style="background:' + l[0] + '"></i>' + l[1] + '<b>' + l[2] + '</b></div>'}).join("");
  }
  $("openMap").addEventListener("click", function(){renderMap(); show("mapScreen")});
  $("mapBack").addEventListener("click", function(){show("home")});


  /* Üben im Karten- und Länder-Quiz: ohne Statistik und Bestenliste, Ende zeigt nur, wie viele Länder noch offen sind */
  function pracList(key){return loadArr(key).map(byCode).filter(function(f){return f && (MAPD.paths[f.code] || MAPD.dots[f.code])})}
  function pracEnd(P, key, prac){
    var open = prac ? pracList(key).length : 0, sec = $(P + "End");
    $(P + "ResP").classList.toggle("hidden", !prac);
    $(P + "ResP").textContent = open === 0 ? _t("Keine Fehler mehr offen") : open + " " + (open === 1 ? _n("Land") : _n("Länder")) + _t(" noch offen");
    sec.querySelector(".stats").classList.toggle("hidden", prac); $(P + "Board").classList.toggle("hidden", prac);
    $(P + "Again").textContent = prac ? _t("Nochmal üben") : _t("Neue Runde");
    $(P + "Again").classList.toggle("hidden", prac && open === 0);
  }

  /* ===== Karten-Quiz ===== */
  var KEYMQ = "flaggen-mapq", mq = {reg: 0, q: [], i: 0, ok: 0, wrong: [], done: false, vb: null, built: false};
  function mqStats(){var o = objGet(KEYMQ); if (!o.best) o.best = {}; return o}
  function mqPool(ri){
    return FLAGS.filter(function(f){
      if (!(MAPD.paths[f.code] || MAPD.dots[f.code])) return false;
      return ri === 0 || f.c === ["", "eu", "as", "af", "na", "sa", "oc"][ri];
    });
  }
  /* Hauptgebiet eines Landes auf der Karte (größte Fläche, ohne ferne Inseln) */
  var landBB = {};
  function landBox(code){
    if (landBB[code]) return landBB[code];
    var d = MAPD.paths[code], dot = MAPD.dots[code], b;
    if (d){
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d.slice(0, d.search(/z/i) + 1));
      var sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.setAttribute("style", "position:absolute;width:0;height:0;visibility:hidden");
      sv.appendChild(p); document.body.appendChild(sv); var g = p.getBBox(); document.body.removeChild(sv);
      b = {x: g.x, y: g.y, w: g.width, h: g.height};
    } else b = {x: dot[0] - 2, y: dot[1] - 2, w: 4, h: 4};
    return (landBB[code] = b);
  }
  /* Kartenausschnitt, der alle Länder zeigt (auch über die Datumsgrenze hinweg) */
  function landView(codes, asp, pad, minW){
    var W = MAPD.W, b0 = landBox(codes[0]), mid = b0.x + b0.w / 2, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    codes.forEach(function(c){
      var b = landBox(c), sh = Math.round((mid - b.x - b.w / 2) / W) * W;
      x0 = Math.min(x0, b.x + sh); x1 = Math.max(x1, b.x + sh + b.w); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y + b.h);
    });
    var w = Math.min(W, MAPD.H * asp, Math.max(minW, (x1 - x0) * pad, (y1 - y0) * pad * asp)), h = w / asp;
    return {x: (x0 + x1) / 2 - w / 2, y: Math.max(0, Math.min(MAPD.H - h, (y0 + y1) / 2 - h / 2)), w: w, h: h};
  }
  function landSeen(m, code, edge){
    var v = m.vb, W = MAPD.W, b = landBox(code), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    cx = v.x + (((cx - v.x) % W) + W) % W;
    return cx > v.x + v.w * edge && cx < v.x + v.w * (1 - edge) && cy > v.y + v.h * edge && cy < v.y + v.h * (1 - edge);
  }
  /* Laptop: Karte links, Frage rechts. Maße passen zu "Laptop" in style.css */
  var WIDE = window.matchMedia ? matchMedia("(min-width:900px) and (hover:hover) and (pointer:fine)") : {matches: false};
  function wideAsp(){return (Math.min(1240, document.documentElement.clientWidth) - 408) / Math.max(420, window.innerHeight - 98)}
  function mapFitAsp(m, svgId, narrow, apply){
    var asp = WIDE.matches ? wideAsp() : narrow();
    if (!m.vb || $(svgId).parentNode.offsetParent === null || Math.abs(asp - m.asp) < .002) return;
    flyStop(m);
    function re(v){
      var w = v.w, h = w / asp; if (h > MAPD.H){h = MAPD.H; w = h * asp} if (w > MAPD.W){w = MAPD.W; h = w / asp}
      return {x: (((v.x + v.w / 2 - w / 2) % MAPD.W) + MAPD.W) % MAPD.W, y: Math.max(0, Math.min(MAPD.H - h, v.y + v.h / 2 - h / 2)), w: w, h: h};
    }
    var full = m.vb.h > MAPD.H - 1; m.vb = re(full ? {x: m.vb.x + m.vb.w / 2 - 1e3, y: 0, w: 2e3, h: MAPD.H} : m.vb);
    if (m.vb0) m.vb0 = re(m.vb0.h > MAPD.H - 1 ? {x: m.vb0.x + m.vb0.w / 2 - 1e3, y: 0, w: 2e3, h: MAPD.H} : m.vb0);
    m.asp = asp; $(svgId).style.aspectRatio = String(asp); apply();
  }
  window.addEventListener("resize", function(){
    mapFitAsp(mq, "mqSvg", mqNarrow, mqApplyVB);
    mapFitAsp(tq, "tqSvg", function(){return qAsp(tq.reg === 0, 560)}, tqApplyVB);
    mapFitAsp(kq, "kqSvg", function(){return qAsp(kq.reg === 0, 600)}, kqApplyVB);
  });
  function mqNarrow(){
    var bw = Math.min(window.innerWidth, 430) - 40, asp = Math.max(.7, Math.min(1.7, bw / Math.max(220, window.innerHeight - 380)));
    return mq.reg === 0 ? Math.max(asp, 1.0) : asp;
  }
  function flyStop(m){m.fly = (m.fly || 0) + 1}
  function flyTo(m, to, apply){
    flyStop(m);
    var id = m.fly, W = MAPD.W, a = m.vb, t0 = 0, ms = 600;
    var ac = a.x + a.w / 2, tc = to.x + to.w / 2; tc += Math.round((ac - tc) / W) * W; /* kürzester Weg um die Welt */
    function at(k){
      var w = a.w * Math.pow(to.w / a.w, k), h = w / m.asp, c = ac + (tc - ac) * k, cy = a.y + a.h / 2 + (to.y + to.h / 2 - a.y - a.h / 2) * k;
      m.vb = {x: (((c - w / 2) % W) + W) % W, y: Math.max(0, Math.min(MAPD.H - h, cy - h / 2)), w: w, h: h}; apply();
    }
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches){at(1); return}
    requestAnimationFrame(function step(t){
      if (m.fly !== id) return;
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / ms); at(k * k * (3 - 2 * k));
      if (k < 1) requestAnimationFrame(step);
    });
  }
  function mqApplyVB(){
    var svg = $("mqSvg"), v = mq.vb; svg.setAttribute("viewBox", v.x + " " + v.y + " " + v.w + " " + v.h);
    setDots(svg, v);
  }
  function mqBuild(){
    if (mq.built) return;
    var NS = "http://www.w3.org/2000/svg", svg = $("mqSvg");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet"); svg.style.aspectRatio = MAPD.W + " / " + MAPD.H;
    [0, MAPD.W].forEach(function(off){
      var g = document.createElementNS(NS, "g"); g.setAttribute("transform", "translate(" + off + ",0)"); svg.appendChild(g);
      Object.keys(MAPD.paths).forEach(function(c){
        var p = document.createElementNS(NS, "path"); p.setAttribute("d", MAPD.paths[c]); p.dataset.c = c;
        if (!byCode(c)) p.setAttribute("class", "x");
        g.appendChild(p);
      });
      Object.keys(MAPD.dots).forEach(function(c){ if (!byCode(c)) return;
        var d = MAPD.dots[c], e = document.createElementNS(NS, "circle");
        e.setAttribute("cx", d[0]); e.setAttribute("cy", d[1]); e.dataset.c = c; g.appendChild(e);
      });
      addRings(g);
    });
    function clampQ(v){
      var asp = mq.asp; v.w = Math.min(MAPD.W, Math.max(MAPD.W / 24, v.w)); v.h = v.w / asp;
      if (v.h > MAPD.H){v.h = MAPD.H; v.w = v.h * asp}
      v.x = ((v.x % MAPD.W) + MAPD.W) % MAPD.W; v.y = Math.max(0, Math.min(MAPD.H - v.h, v.y)); return v;
    }
    function zoomQ(f, px, py){
      flyStop(mq); var v = mq.vb, nw = v.w / f, nh = nw / mq.asp;
      mq.vb = clampQ({x: v.x + (v.w - nw) * px, y: v.y + (v.h - nh) * py, w: nw, h: 0}); mqApplyVB();
    }
    $("mqIn").addEventListener("click", function(){zoomQ(1.6, .5, .5)});
    $("mqOut").addEventListener("click", function(){zoomQ(1 / 1.6, .5, .5)});
    svg.addEventListener("wheel", function(e){
      e.preventDefault(); var b = svg.getBoundingClientRect();
      zoomQ(e.deltaY < 0 ? 1.25 : .8, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    }, {passive: false});
    var ptr = {}, moved = 0, lastD = 0;
    svg.addEventListener("pointerdown", function(e){ptr[e.pointerId] = {x: e.clientX, y: e.clientY}; moved = 0; lastD = 0});
    svg.addEventListener("pointermove", function(e){
      var p = ptr[e.pointerId]; if (!p) return; if (e.pointerType === "mouse" && e.buttons === 0){delete ptr[e.pointerId]; lastD = 0; return}
      var ids = Object.keys(ptr), b = svg.getBoundingClientRect();
      if (ids.length >= 2){
        ptr[e.pointerId] = {x: e.clientX, y: e.clientY};
        var a = ptr[ids[0]], c = ptr[ids[1]], d = Math.hypot(a.x - c.x, a.y - c.y);
        if (lastD) zoomQ(d / lastD, ((a.x + c.x) / 2 - b.left) / b.width, ((a.y + c.y) / 2 - b.top) / b.height);
        lastD = d; moved = 99; return;
      }
      var dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 6) return;
      var k = mq.vb.w / b.width; ptr[e.pointerId] = {x: e.clientX, y: e.clientY};
      flyStop(mq); mq.vb = clampQ({x: mq.vb.x - dx * k, y: mq.vb.y - dy * k, w: mq.vb.w, h: 0}); mqApplyVB();
    });
    function upQ(e){
      var was = ptr[e.pointerId]; delete ptr[e.pointerId]; lastD = 0;
      if (was && moved < 6 && e.type === "pointerup") mqTap(e);
    }
    svg.addEventListener("pointerup", upQ); svg.addEventListener("pointercancel", upQ);
    function relAll(e){delete ptr[e.pointerId]; lastD = 0}
    window.addEventListener("pointerup", relAll); window.addEventListener("pointercancel", relAll); window.addEventListener("blur", function(){ptr = {}; lastD = 0});
    var rg = $("mqRegs");
    MAPREG.forEach(function(r, i){
      var b = document.createElement("button"); b.type = "button"; b.textContent = r[0]; b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      b.addEventListener("click", function(){
        mq.reg = i;
        rg.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed", x === b ? "true" : "false")});
        mqShowBest();
      });
      rg.appendChild(b);
    });
    mq.built = true;
  }
  function mqShowBest(){
    var b = mqStats().best[mq.reg];
    $("mqBest").textContent = b == null ? _t("Noch keine Runde in dieser Region") : _t("Beste Runde hier: ") + b + "/10";
  }
  function mqOpen(){
    mqBuild(); mq.reg = 0;
    $("mqRegs").querySelectorAll("button").forEach(function(x, i){x.setAttribute("aria-pressed", String(i === 0))});
    mqShowBest(); FLOW_MQ.open(); show("mqScreen");
  }
  function mqView(id){FLOW_MQ.view(id)}
  function shuf(a){a = a.slice(); for (var i = a.length - 1; i > 0; i--){var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t} return a}
  function mqStart(){
    var nm = $("mqName").value.replace(/\s+/g, " ").trim(); if (!nm) return;
    sessName = nm; try{ localStorage.setItem("flaggen-name", nm) }catch(e){}
    mq.q = shuf(mq.prac ? pracList("flaggen-falsch-mq") : mqPool(mq.reg)).slice(0, 10);
    if (!mq.q.length){mqView("mqStart"); return}
    mq.t0 = Date.now(); if (!mq.prac) zaehle("mq");
    mq.i = 0; mq.ok = 0; mq.wrong = [];
    var asp = WIDE.matches ? wideAsp() : mqNarrow();
    mq.asp = asp; $("mqSvg").style.aspectRatio = String(asp);
    if (mq.reg === 0){var ww = MAPD.H * asp; mq.vb = {x: ((mp(10, 0)[0] - ww / 2) % MAPD.W + MAPD.W) % MAPD.W, y: 0, w: ww, h: MAPD.H}}
    else {
      var R = MAPREG[mq.reg], a = mp(R[1], R[3]), b = mp(R[2], R[4]);
      var w = b[0] - a[0], h = b[1] - a[1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
      if (w / h < asp) w = h * asp; else h = w / asp;
      w *= 1.06; h *= 1.06; if (w > MAPD.W){w = MAPD.W; h = w / asp}
      if (h > MAPD.H){h = MAPD.H; w = h * asp}
      mq.vb = {x: Math.max(0, Math.min(MAPD.W - w, cx - w / 2)), y: Math.max(0, Math.min(MAPD.H - h, cy - h / 2)), w: w, h: h};
    }
    mq.vb0 = {x: mq.vb.x, y: mq.vb.y, w: mq.vb.w, h: mq.vb.h};
    mqView("mqPlay"); mqQ();
  }
  function mqQ(){
    var f = mq.q[mq.i]; mq.done = false; flyStop(mq);
    if (mq.vb0) mq.vb = {x: mq.vb0.x, y: mq.vb0.y, w: mq.vb0.w, h: mq.vb0.h}; /* Karte pro Frage wieder auf die Startansicht */
    $("mqSvg").querySelectorAll(".mqok,.mqbad").forEach(function(e){e.classList.remove("mqok"); e.classList.remove("mqbad")});
    mqApplyVB();
    $("mqQn").textContent = _t("Frage ") + (mq.i + 1) + "/" + mq.q.length;
    $("mqSc").textContent = mq.ok + _t(" richtig");
    $("mqAsk").textContent = f.name;
    $("mqFb").textContent = ""; $("mqFb").className = "mqfb";
  }
  function mqTap(e){
    if (mq.done) return;
    touchStreak();
    var els = document.elementsFromPoint(e.clientX, e.clientY), el = null;
    for (var i = 0; i < els.length; i++){
      var x = els[i]; if (x.dataset && x.dataset.c && x.closest("#mqSvg")){ el = x; if (x.tagName === "circle") break; }
    }
    if (!el) return;
    var f = mq.q[mq.i], c = el.dataset.c, fb = $("mqFb");
    if (!byCode(c)){fb.textContent = _t("Das ist kein Land aus dem Quiz – tippe woanders."); fb.className = "mqfb"; return}
    mq.done = true;
    var target = $("mqSvg").querySelectorAll('[data-c="' + f.code + '"]');
    target.forEach(function(t){t.classList.add("mqok")});
    if (c === f.code){
      mq.ok++; var wl = loadArr("flaggen-falsch-mq"), wi = wl.indexOf(f.code); if (wi >= 0){wl.splice(wi, 1); saveArr("flaggen-falsch-mq", wl)} fb.textContent = _t("Richtig!"); fb.className = "mqfb ok";
    } else {
      $("mqSvg").querySelectorAll('[data-c="' + c + '"]').forEach(function(t){t.classList.add("mqbad")}); mq.wrong.push(f.name); var wl2 = loadArr("flaggen-falsch-mq"); if (wl2.indexOf(f.code) < 0){wl2.push(f.code); saveArr("flaggen-falsch-mq", wl2)}
      fb.textContent = _t("Leider falsch – das war ") + byCode(c).name + "."; fb.className = "mqfb bad";
    }
    $("mqSc").textContent = mq.ok + _t(" richtig");
    var wait = 900;
    if (c !== f.code){
      wait = 1800;
      var bx = landBox(f.code), sv = $("mqSvg").getBoundingClientRect(), px = Math.max(bx.w, bx.h) / mq.vb.w * sv.width;
      if (!landSeen(mq, f.code, .08) || px < 12){flyTo(mq, landView([f.code], mq.asp, 1.6, Math.min(mq.vb.w, MAPD.W / 7)), mqApplyVB); wait = 2600}
    }
    clearTimeout(mq.adv); mq.adv = setTimeout(function(){if (mq.done && !$("mqPlay").classList.contains("hidden")) mqNext()}, wait);
  }
  function mqEnd(){
    if (!mq.prac) zaehle("mq", true);
    var S = mqStats(), n = mq.q.length;
    if (!mq.prac){
      S.games = (S.games || 0) + 1; S.ok = (S.ok || 0) + mq.ok; S.total = (S.total || 0) + n;
      var prev = S.best[mq.reg]; if (prev == null || mq.ok > prev) S.best[mq.reg] = mq.ok;
      objSet(KEYMQ, S);
    }
    pracEnd("mq", "flaggen-falsch-mq", !!mq.prac);
    $("mqRes").textContent = mq.ok + "/" + n;
    $("mqResReg").textContent = MAPREG[mq.reg][0];
    $("mqResBest").textContent = S.best[mq.reg] + "/10";
    $("mqWrongBox").classList.toggle("hidden", mq.wrong.length === 0);
    $("mqWrong").innerHTML = "";
    mq.wrong.forEach(function(w){var d = document.createElement("div"); d.textContent = w; $("mqWrong").appendChild(d)});
    $("mqBoardT").textContent = _t("Bestenliste – ") + MAPREG[mq.reg][0];
    var me = null;
    if (mq.ok > 0 && !mq.prac){
      me = {name: sessName, lvl: "M" + mq.reg, n: n, score: mq.ok, ms: Date.now() - mq.t0, ts: Date.now()};
      var loc = load(); loc.push(me); saveArr(KEY, loc.slice(-300));
    }
    if (mq.prac){mqView("mqEnd"); return}
    mqRows(load(), me);
    $("mqHint").textContent = DB_URL ? _t("Bestenliste wird geladen …") : _t("Die Liste liegt auf diesem Gerät.");
    mqView("mqEnd");
    if (DB_URL){
      (me ? postScore(me) : Promise.resolve()).then(function(){
        fetchBoard(function(list, online){
          if (me && online && !list.some(function(e){return e.ts === me.ts && e.name === me.name})) list.push(me);
          mqRows(list, me);
          $("mqHint").textContent = online ? _t("Gemeinsame Bestenliste. Gleich viele Treffer? Dann gewinnt die schnellere Zeit.") : _t("Keine Verbindung: Es wird nur die Liste auf diesem Gerät gezeigt.");
        });
      });
    }
  }
  function mqRows(list, me){
    var ol = $("mqRows"); ol.innerHTML = "";
    var key = "M" + mq.reg, l = sortBoard(list.filter(function(e){return e.lvl === key}));
    if (!l.length){var d = document.createElement("li"); d.className = "empty"; d.textContent = _t("Hier ist noch niemand eingetragen."); ol.appendChild(d); return}
    var meIdx = -1;
    l.forEach(function(e, i){if (me && e.ts === me.ts && e.name === me.name) meIdx = i});
    l.slice(0, MAXROWS).forEach(function(e, i){ol.appendChild(rowEl(i + 1, e, i === meIdx))});
    if (meIdx >= MAXROWS){var g = document.createElement("li"); g.className = "gap"; g.textContent = "…"; ol.appendChild(g); ol.appendChild(rowEl(meIdx + 1, l[meIdx], true))}
  }
  $("modeMap").addEventListener("click", mqOpen);
    $("mqGo").addEventListener("click", function(){mq.prac = false; mqStart()});
  function mqNext(){
    clearTimeout(mq.adv);
    if (mq.i >= mq.q.length - 1) mqEnd(); else {mq.i++; mqQ()}
  }
  $("mqCancel").addEventListener("click", function(){clearTimeout(mq.adv); mqView(mq.prac ? "mqStart" : "mqSetup"); mqShowBest()});
  $("mqAgain").addEventListener("click", mqStart);
  $("mqMenu").addEventListener("click", function(){show("home")});


  /* ===== Länder-Quiz: Namen aufschreiben ===== */
  var KEYTQ = "flaggen-tq", tq = {reg: 0, t: [], found: {}, vb: null, asp: 2.5, built: false, t0: 0, tick: 0, over: false};
  function tqStats(){var o = objGet(KEYTQ); if (!o.best) o.best = {}; return o}
  function tqNorm(x){
    return x.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, LANG === "en" ? " and " : " und ").replace(/sankt|saint/g, "st").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function lev(a, b){
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++){d[i] = [i]}
    for (j = 1; j <= n; j++){d[0][j] = j}
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function tqAliasList(f){
    var out = [tqNorm(f.name)];
    ((LANG === "en" ? {gb: ["uk", "great britain", "britain", "england"], us: ["usa", "us", "america", "united states of america"], ae: ["uae"], cd: ["congo", "democratic republic of the congo", "drc"], cg: ["congo", "republic of congo"], cz: ["czech republic"], ci: ["cote d ivoire", "cote divoire"], ba: ["bosnia"], mk: ["macedonia"], va: ["vatican"], cv: ["cabo verde"], sz: ["swaziland"], mm: ["burma"], st: ["sao tome and principe", "sao tome"], ag: ["antigua"], tt: ["trinidad"], kn: ["st kitts and nevis", "st kitts"], vc: ["st vincent"], tl: ["timor leste", "east timor"], nl: ["holland"], sb: ["solomons"], bs: ["the bahamas"], gm: ["the gambia"], ps: ["state of palestine"], pg: ["png"]} : {gb: ["grossbritannien", "england", "uk"], us: ["usa", "vereinigte staaten", "amerika"], ae: ["vae", "emirate"], cd: ["kongo", "demokratische republik kongo", "dr kongo"], cg: ["kongo", "republik kongo"], cz: ["tschechische republik"], ci: ["cote d ivoire", "elfenbeinkueste"], ba: ["bosnien", "bosnien herzegowina"], mk: ["mazedonien"], va: ["vatikan"], cv: ["kapverden", "kap verde"], sz: ["swasiland"], mm: ["birma"], st: ["sao tome und principe", "sao tome"], ag: ["antigua"], tt: ["trinidad"], pg: ["papua neuguinea"], do: ["dominikanische rep"], kn: ["st kitts und nevis", "st kitts"], vc: ["st vincent"], mh: ["marshall inseln"], sb: ["salomon inseln", "salomoninseln"], tl: ["osttimor", "timor leste"], nl: ["holland"]})[f.code] || []).forEach(function(x){out.push(tqNorm(x))});
    return out;
  }
  var tqAllNames = null;
  function tqIsPrefix(inp){
    if (!tqAllNames){tqAllNames = []; FLAGS.forEach(function(f){tqAliasList(f).forEach(function(n){tqAllNames.push(n)})})}
    return tqAllNames.some(function(n){return n.length > inp.length && n.indexOf(inp) === 0});
  }
  function tqKnown(inp){tqIsPrefix(inp); return tqAllNames.indexOf(inp) >= 0}
  function tqLand(inp){
    var h = null;
    FLAGS.forEach(function(f){if (!h && tqMatch(f, inp, true)) h = f});
    if (!h) FLAGS.forEach(function(f){if (!h && tqMatch(f, inp)) h = f});
    return h;
  }
  function tqMatch(f, inp, exact){
    return tqAliasList(f).some(function(n){
      if (n === inp) return true;
      if (exact || tqKnown(inp)) return false; /* „Irland“ ist kein Tippfehler für „Island“ */
      var tol = n.length >= 10 ? 2 : n.length >= 6 ? 1 : 0;
      return tol > 0 && Math.abs(n.length - inp.length) <= tol && lev(n, inp) <= tol;
    });
  }
  function qAsp(world, ovh){
    var bw = Math.min(window.innerWidth, 430) - 40, h = Math.max(170, Math.min(world ? bw / 1.7 : bw / 1.05, window.innerHeight - ovh));
    return bw / h;
  }
  function tqApplyVB(){var svg = $("tqSvg"), v = tq.vb; svg.setAttribute("viewBox", v.x + " " + v.y + " " + v.w + " " + v.h); setDots(svg, v)}
  function tqBuild(){
    if (tq.built) return;
    var NS = "http://www.w3.org/2000/svg", svg = $("tqSvg");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet"); svg.style.aspectRatio = MAPD.W + " / " + MAPD.H;
    [0, MAPD.W].forEach(function(off){
      var g = document.createElementNS(NS, "g"); g.setAttribute("transform", "translate(" + off + ",0)"); svg.appendChild(g);
      Object.keys(MAPD.paths).forEach(function(c){
        var p = document.createElementNS(NS, "path"); p.setAttribute("d", MAPD.paths[c]); p.dataset.c = c;
        if (!byCode(c)) p.setAttribute("class", "x");
        g.appendChild(p);
      });
      Object.keys(MAPD.dots).forEach(function(c){ if (!byCode(c)) return;
        var d = MAPD.dots[c], e = document.createElementNS(NS, "circle");
        e.setAttribute("cx", d[0]); e.setAttribute("cy", d[1]); e.dataset.c = c; g.appendChild(e);
      });
      addRings(g);
    });
    function clampQ(v){
      var asp = tq.asp; v.w = Math.min(MAPD.W, Math.max(MAPD.W / 24, v.w)); v.h = v.w / asp;
      if (v.h > MAPD.H){v.h = MAPD.H; v.w = v.h * asp}
      v.x = ((v.x % MAPD.W) + MAPD.W) % MAPD.W; v.y = Math.max(0, Math.min(MAPD.H - v.h, v.y)); return v;
    }
    function zoomQ(f, px, py){
      var v = tq.vb, nw = v.w / f, nh = nw / tq.asp;
      tq.vb = clampQ({x: v.x + (v.w - nw) * px, y: v.y + (v.h - nh) * py, w: nw, h: 0}); tqApplyVB();
    }
    $("tqIn2").addEventListener("click", function(){zoomQ(1.6, .5, .5)});
    $("tqOut").addEventListener("click", function(){zoomQ(1 / 1.6, .5, .5)});
    svg.addEventListener("wheel", function(e){
      e.preventDefault(); var b = svg.getBoundingClientRect();
      zoomQ(e.deltaY < 0 ? 1.25 : .8, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    }, {passive: false});
    var ptr = {}, moved = 0, lastD = 0;
    svg.addEventListener("pointerdown", function(e){ptr[e.pointerId] = {x: e.clientX, y: e.clientY}; moved = 0; lastD = 0});
    svg.addEventListener("pointermove", function(e){
      var p = ptr[e.pointerId]; if (!p) return; if (e.pointerType === "mouse" && e.buttons === 0){delete ptr[e.pointerId]; lastD = 0; return}
      var ids = Object.keys(ptr), b = svg.getBoundingClientRect();
      if (ids.length >= 2){
        ptr[e.pointerId] = {x: e.clientX, y: e.clientY};
        var a = ptr[ids[0]], c = ptr[ids[1]], d = Math.hypot(a.x - c.x, a.y - c.y);
        if (lastD) zoomQ(d / lastD, ((a.x + c.x) / 2 - b.left) / b.width, ((a.y + c.y) / 2 - b.top) / b.height);
        lastD = d; moved = 99; return;
      }
      var dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 6) return;
      var k = tq.vb.w / b.width; ptr[e.pointerId] = {x: e.clientX, y: e.clientY};
      tq.vb = clampQ({x: tq.vb.x - dx * k, y: tq.vb.y - dy * k, w: tq.vb.w, h: 0}); tqApplyVB();
    });
    function upQ(e){
      var was = ptr[e.pointerId]; delete ptr[e.pointerId]; lastD = 0;
    }
    svg.addEventListener("pointerup", upQ); svg.addEventListener("pointercancel", upQ);
    function relAll(e){delete ptr[e.pointerId]; lastD = 0}
    window.addEventListener("pointerup", relAll); window.addEventListener("pointercancel", relAll); window.addEventListener("blur", function(){ptr = {}; lastD = 0});
    var rg = $("tqRegs");
    MAPREG.forEach(function(r, i){
      var b = document.createElement("button"); b.type = "button"; b.textContent = r[0]; b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      b.addEventListener("click", function(){
        tq.reg = i;
        rg.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed", x === b ? "true" : "false")});
        tqShowBest();
      });
      rg.appendChild(b);
    });
    tq.built = true;
  }
  /* tq.all = Einstellung „Alle Länder“, tq.run = gilt für die laufende Runde (Üben ist immer ohne) */
  function tqPool(reg, all){
    return FLAGS.filter(function(f){
      if (!MAPD.paths[f.code] && !((all || reg > 0) && MAPD.dots[f.code])) return false;
      return reg === 0 || f.c === ["", "eu", "as", "af", "na", "sa", "oc"][reg];
    });
  }
  function tqKey(all){return tq.reg + (all ? "a" : "")}
  function tqShowBest(){
    var b = tqStats().best[tqKey(tq.all)], n = tqPool(tq.reg, true).length;
    $("tqBest").textContent = b == null ? _t("Noch keine Runde in dieser Region") : _t("Beste Runde hier: ") + b + "/" + (tq.all ? n : 10);
    $("tqAmount").innerHTML = "";
    [[false, _t("10 Länder")], [true, _t("Alle ") + n + " " + _n("Länder")]].forEach(function(o){
      var b = document.createElement("button"); b.type = "button"; b.textContent = o[1]; b.setAttribute("aria-pressed", String(o[0] === tq.all));
      b.addEventListener("click", function(){tq.all = o[0]; tqShowBest()}); $("tqAmount").appendChild(b);
    });
    $("tqInfo").textContent = tq.all ? _t("Schreib alle Länder der Region auf, die dir einfallen. Jedes richtige Land wird auf der Karte grün.") : _t("10 Länder sind auf der Karte markiert. Schreib ihre Namen aus.");
  }
  function tqView(id){FLOW_TQ.view(id)}
  function tqOpen(){
    tqBuild(); tq.reg = 0; tq.all = false;
    $("tqRegs").querySelectorAll("button").forEach(function(x, i){x.setAttribute("aria-pressed", String(i === 0))});
    tqShowBest(); FLOW_TQ.open(); show("tqScreen");
  }
  function tqFmt(ms){var t = Math.ceil(ms / 1000); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2)}
  function tqStart(){
    var nm = $("tqName").value.replace(/\s+/g, " ").trim(); if (!nm) return;
    sessName = nm; try{ localStorage.setItem("flaggen-name", nm) }catch(e){}
    tq.run = !!tq.all && !tq.prac;
    tq.t = tq.run ? tqPool(tq.reg, true) : shuf(tq.prac ? pracList("flaggen-falsch-tq") : tqPool(tq.reg, false)).slice(0, 10); tq.found = {}; tq.over = false;
    if (!tq.t.length){tqView("tqStart"); return}
    var asp = WIDE.matches ? wideAsp() : qAsp(tq.reg === 0, 560);
    tq.asp = asp; $("tqSvg").style.aspectRatio = String(asp);
    if (tq.reg === 0){var ww = MAPD.H * asp; tq.vb = {x: ((mp(10, 0)[0] - ww / 2) % MAPD.W + MAPD.W) % MAPD.W, y: 0, w: ww, h: MAPD.H}}
    else {
      var R = MAPREG[tq.reg], a = mp(R[1], R[3]), b = mp(R[2], R[4]);
      var w = b[0] - a[0], h = b[1] - a[1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
      if (w / h < asp) w = h * asp; else h = w / asp;
      w *= 1.06; h *= 1.06; if (w > MAPD.W){w = MAPD.W; h = w / asp}
      if (h > MAPD.H){h = MAPD.H; w = h * asp}
      tq.vb = {x: Math.max(0, Math.min(MAPD.W - w, cx - w / 2)), y: Math.max(0, Math.min(MAPD.H - h, cy - h / 2)), w: w, h: h};
    }
    $("tqSvg").querySelectorAll("[data-c]").forEach(function(e){e.classList.remove("tqt"); e.classList.remove("tqf"); e.classList.remove("tqm"); e.classList.remove("tqo")});
    /* tqt = markiert (10 Länder), tqo = noch offen (Alle Länder, farbig nur mit dem Knopf „Fehlende zeigen“) */
    tq.t.forEach(function(f){$("tqSvg").querySelectorAll('[data-c="' + f.code + '"]').forEach(function(e){e.classList.add(tq.run ? "tqo" : "tqt")})});
    $("tqLueck").classList.toggle("hidden", !tq.run); $("tqSvg").classList.remove("open");
    $("tqFound").innerHTML = ""; $("tqIn").value = ""; $("tqFb").textContent = ""; $("tqFb").className = "mqfb";
    tqApplyVB(); tqCount();
    tq.t0 = Date.now(); clearInterval(tq.tick); if (!tq.prac) zaehle("tq");
    tq.tick = setInterval(function(){
      $("tqTime").textContent = tqFmt(Date.now() - tq.t0);
    }, 250); $("tqTime").textContent = "0:00"; $("tqTime").classList.remove("low");
    tqView("tqPlay");
  }
  function tqCount(){
    var n = Object.keys(tq.found).length, on = $("tqSvg").classList.contains("open");
    $("tqCnt").textContent = n + "/" + tq.t.length + _t(" gefunden");
    $("tqLueck").setAttribute("aria-pressed", String(on));
    $("tqLueck").querySelector("span").textContent = (on ? _t("Fehlende ausblenden") : _t("Fehlende zeigen")) + " (" + (tq.t.length - n) + ")";
  }
  $("tqLueck").addEventListener("click", function(){$("tqSvg").classList.toggle("open"); tqCount()});
  $("tqLueck").addEventListener("mousedown", function(e){e.preventDefault()}); /* Tastatur bleibt offen */
  function tqCheck(force){
    if (tq.over) return;
    var raw = $("tqIn").value, inp = tqNorm(raw);
    if (!inp) return;
    var hit = null;
    if (!force && tqIsPrefix(inp)) return;
    tq.t.forEach(function(f){if (!hit && !tq.found[f.code] && tqMatch(f, inp, !force)) hit = f});
    if (hit){
      touchStreak();
      tq.found[hit.code] = 1;
      $("tqSvg").querySelectorAll('[data-c="' + hit.code + '"]').forEach(function(e){e.classList.remove("tqt"); e.classList.remove("tqo"); e.classList.add("tqf")});
      var c = document.createElement("span"); c.textContent = hit.name; if (tq.run) $("tqFound").insertBefore(c, $("tqFound").firstChild); else $("tqFound").appendChild(c);
      $("tqIn").value = ""; $("tqFb").textContent = _t("Richtig: ") + hit.name; $("tqFb").className = "mqfb ok";
      tqCount();
      if (Object.keys(tq.found).length === tq.t.length) tqFinish();
    } else if (force){
      var dup = tq.t.some(function(f){return tq.found[f.code] && tqMatch(f, inp)}), other = dup ? null : tqLand(inp);
      if (other) $("tqIn").value = "";
      $("tqFb").textContent = dup ? _t("Das hast du schon.") : other ? other.name + (tq.run ? _t(" liegt außerhalb der Region.") : _t(" ist hier nicht markiert.")) : _t("Dieses Land kenne ich nicht. Ist es richtig geschrieben?");
      $("tqFb").className = "mqfb bad";
      var i = $("tqIn"); i.classList.remove("shake"); void i.offsetWidth; i.classList.add("shake");
    }
  }
  function tqRows(list, me){
    var ol = $("tqRows"); ol.innerHTML = "";
    var key = "T" + tqKey(tq.run), l = sortBoard(list.filter(function(e){return e.lvl === key}));
    if (!l.length){var d = document.createElement("li"); d.className = "empty"; d.textContent = _t("Hier ist noch niemand eingetragen."); ol.appendChild(d); return}
    var meIdx = -1;
    l.forEach(function(e, i){if (me && e.ts === me.ts && e.name === me.name) meIdx = i});
    l.slice(0, MAXROWS).forEach(function(e, i){ol.appendChild(rowEl(i + 1, e, i === meIdx))});
    if (meIdx >= MAXROWS){
      var g = document.createElement("li"); g.className = "gap"; g.textContent = "…"; ol.appendChild(g);
      ol.appendChild(rowEl(meIdx + 1, l[meIdx], true));
    }
  }
  function tqAllShow(open){
    var n = $("tqMiss").children.length; $("tqMiss").classList.toggle("hidden", !open);
    $("tqAllTog").setAttribute("aria-expanded", String(open));
    $("tqAllTog").querySelector("span").textContent = open ? _t("Fehlende Länder ausblenden") : n === 1 ? _t("1 fehlendes Land anzeigen") : n + _t(" fehlende Länder anzeigen");
  }
  $("tqAllTog").addEventListener("click", function(){tqAllShow($("tqAllTog").getAttribute("aria-expanded") !== "true")});
  function tqFinish(){
    if (tq.over) return;
    tq.over = true; clearInterval(tq.tick);
    if (!tq.prac) zaehle("tq", true);
    var n = Object.keys(tq.found).length, S = tqStats(), el = Date.now() - tq.t0, all = n === tq.t.length;
    if (!tq.prac){
      S.games = (S.games || 0) + 1; S.ok = (S.ok || 0) + n; S.total = (S.total || 0) + tq.t.length;
      var bk = tqKey(tq.run), prev = S.best[bk]; if (prev == null || n > prev) S.best[bk] = n;
      objSet(KEYTQ, S);
    }
    var miss = tq.t.filter(function(f){return !tq.found[f.code]});
    var tw = loadArr("flaggen-falsch-tq"); tq.t.forEach(function(f){var i = tw.indexOf(f.code); if (tq.found[f.code]){if (i >= 0) tw.splice(i, 1)} else if (i < 0 && !tq.run) tw.push(f.code)}); saveArr("flaggen-falsch-tq", tw);
    miss.forEach(function(f){$("tqSvg").querySelectorAll('[data-c="' + f.code + '"]').forEach(function(e){e.classList.remove("tqt"); e.classList.remove("tqo"); e.classList.add("tqm")})});
    $("tqRes").textContent = n + "/" + tq.t.length;
    $("tqResReg").textContent = MAPREG[tq.reg][0]; $("tqResTime").textContent = tqFmt(el); $("tqResBest").textContent = S.best[tqKey(tq.run)] + "/" + (tq.run ? tq.t.length : 10);
    /* fehlende Länder; bei „Alle Länder“ von A bis Z und zum Aufklappen */
    $("tqMissBox").classList.toggle("hidden", miss.length === 0);
    $("tqMissT").classList.toggle("hidden", tq.run); $("tqAllTog").classList.toggle("hidden", !tq.run);
    if (tq.run) miss.sort(function(a, b){return a.name.localeCompare(b.name, LANG)});
    $("tqMiss").innerHTML = "";
    miss.forEach(function(f){var c = document.createElement("span"); c.className = "miss"; c.textContent = f.name; $("tqMiss").appendChild(c)});
    tqAllShow(!tq.run);
    $("tqBoardT").textContent = _t("Bestenliste – ") + MAPREG[tq.reg][0] + (tq.run ? ", " + _t("alle Länder") : "");
    var entry2 = null;
    if (n > 0 && !tq.prac){
      entry2 = {name: sessName, lvl: "T" + tqKey(tq.run), n: tq.t.length, score: n, ms: el, ts: Date.now()};
      var loc = load(); loc.push(entry2); saveArr(KEY, loc.slice(-300));
    }
    pracEnd("tq", "flaggen-falsch-tq", !!tq.prac);
    if (tq.prac){tqView("tqEnd"); return}
    tqRows(load(), entry2);
    $("tqHint").textContent = DB_URL ? _t("Bestenliste wird geladen …") : _t("Die Liste liegt auf diesem Gerät.");
    tqView("tqEnd");
    if (DB_URL){
      (entry2 ? postScore(entry2) : Promise.resolve()).then(function(){
        fetchBoard(function(list, online){
          if (entry2 && online && !list.some(function(e){return e.ts === entry2.ts && e.name === entry2.name})) list.push(entry2);
          tqRows(list, entry2);
          $("tqHint").textContent = online ? _t("Gemeinsame Bestenliste. Gleich viele Länder? Dann gewinnt die schnellere Zeit.") : _t("Keine Verbindung: Es wird nur die Liste auf diesem Gerät gezeigt.");
        });
      });
    }
  }
  $("modeTq").addEventListener("click", tqOpen);
    $("tqGo").addEventListener("click", function(){tq.prac = false; tqStart()});
  $("tqGive").addEventListener("click", tqFinish);
  $("tqAgain").addEventListener("click", tqStart);
  $("tqMenu").addEventListener("click", function(){show("home")});
  $("tqIn").addEventListener("input", function(){tqCheck(false)});
  $("tqOk").addEventListener("click", function(){tqCheck(true); $("tqIn").focus()});
  $("tqIn").addEventListener("keydown", function(e){if (e.key === "Enter"){e.preventDefault(); tqCheck(true)}});

  function kqApplyVB(){var svg = $("kqSvg"), v = kq.vb; svg.setAttribute("viewBox", v.x + " " + v.y + " " + v.w + " " + v.h); setDots(svg, v)}
  function kqBuild(){
    if (kq.built) return;
    var NS = "http://www.w3.org/2000/svg", svg = $("kqSvg");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet"); svg.style.aspectRatio = MAPD.W + " / " + MAPD.H;
    [0, MAPD.W].forEach(function(off){
      var g = document.createElementNS(NS, "g"); g.setAttribute("transform", "translate(" + off + ",0)"); svg.appendChild(g);
      Object.keys(MAPD.paths).forEach(function(c){
        var p = document.createElementNS(NS, "path"); p.setAttribute("d", MAPD.paths[c]); p.dataset.c = c;
        if (!byCode(c)) p.setAttribute("class", "x");
        g.appendChild(p);
      });
      Object.keys(MAPD.dots).forEach(function(c){ if (!byCode(c)) return;
        var d = MAPD.dots[c], e = document.createElementNS(NS, "circle");
        e.setAttribute("cx", d[0]); e.setAttribute("cy", d[1]); e.dataset.c = c; g.appendChild(e);
      });
      addRings(g);
    });
    function clampQ(v){
      var asp = kq.asp; v.w = Math.min(MAPD.W, Math.max(MAPD.W / 24, v.w)); v.h = v.w / asp;
      if (v.h > MAPD.H){v.h = MAPD.H; v.w = v.h * asp}
      v.x = ((v.x % MAPD.W) + MAPD.W) % MAPD.W; v.y = Math.max(0, Math.min(MAPD.H - v.h, v.y)); return v;
    }
    function zoomQ(f, px, py){
      flyStop(kq); var v = kq.vb, nw = v.w / f, nh = nw / kq.asp;
      kq.vb = clampQ({x: v.x + (v.w - nw) * px, y: v.y + (v.h - nh) * py, w: nw, h: 0}); kqApplyVB();
    }
    $("kqIn2").addEventListener("click", function(){zoomQ(1.6, .5, .5)});
    $("kqOut").addEventListener("click", function(){zoomQ(1 / 1.6, .5, .5)});
    svg.addEventListener("wheel", function(e){
      e.preventDefault(); var b = svg.getBoundingClientRect();
      zoomQ(e.deltaY < 0 ? 1.25 : .8, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    }, {passive: false});
    var ptr = {}, moved = 0, lastD = 0;
    svg.addEventListener("pointerdown", function(e){ptr[e.pointerId] = {x: e.clientX, y: e.clientY}; moved = 0; lastD = 0});
    svg.addEventListener("pointermove", function(e){
      var p = ptr[e.pointerId]; if (!p) return; if (e.pointerType === "mouse" && e.buttons === 0){delete ptr[e.pointerId]; lastD = 0; return}
      var ids = Object.keys(ptr), b = svg.getBoundingClientRect();
      if (ids.length >= 2){
        ptr[e.pointerId] = {x: e.clientX, y: e.clientY};
        var a = ptr[ids[0]], c = ptr[ids[1]], d = Math.hypot(a.x - c.x, a.y - c.y);
        if (lastD) zoomQ(d / lastD, ((a.x + c.x) / 2 - b.left) / b.width, ((a.y + c.y) / 2 - b.top) / b.height);
        lastD = d; moved = 99; return;
      }
      var dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 6) return;
      var k = kq.vb.w / b.width; ptr[e.pointerId] = {x: e.clientX, y: e.clientY};
      flyStop(kq); kq.vb = clampQ({x: kq.vb.x - dx * k, y: kq.vb.y - dy * k, w: kq.vb.w, h: 0}); kqApplyVB();
    });
    function upQ(e){
      var was = ptr[e.pointerId]; delete ptr[e.pointerId]; lastD = 0;
    }
    svg.addEventListener("pointerup", upQ); svg.addEventListener("pointercancel", upQ);
    function relAll(e){delete ptr[e.pointerId]; lastD = 0}
    window.addEventListener("pointerup", relAll); window.addEventListener("pointercancel", relAll); window.addEventListener("blur", function(){ptr = {}; lastD = 0});
    kq.built = true;
  }

  var BORD = GEO_BORD, KEYKQ = "flaggen-kq", KQN = 5;
  var kq = {reg: 0, diff: 1, built: false, vb: null, asp: 2.5, chains: [], i: 0, path: [], steps: 0, errs: 0, hints: 0, set: {}, results: [], done: false, shown: null};
  function kqStats(){var o = objGet(KEYKQ); if (!o.best) o.best = {}; return o}
  function kqKey(){return kq.reg + "_" + kq.diff + (kq.nob ? "_n" : "")}
  try{kq.nob = localStorage.getItem("flaggen-kqnob") === "1"}catch(e){}
  function kqAllowed(){
    var cont = ["", "eu", "as", "af", "na", "sa"][kq.reg], set = {}, list = [];
    FLAGS.forEach(function(f){if (BORD[f.code] && BORD[f.code].length && (kq.reg === 0 || f.c === cont)){set[f.code] = 1; list.push(f.code)}});
    kq.set = set; return list;
  }
  function kqBfs(src){
    var d = {}, q = [src], h = 0; d[src] = 0;
    while (h < q.length){
      var u = q[h++]; (BORD[u] || []).forEach(function(v){if (kq.set[v] && d[v] === undefined){d[v] = d[u] + 1; q.push(v)}});
    }
    return d;
  }
  function kqShortest(from, to){
    var prev = {}, q = [from], h = 0, seen = {}; seen[from] = 1;
    while (h < q.length){
      var u = q[h++]; if (u === to) break;
      (BORD[u] || []).forEach(function(v){if (kq.set[v] && !seen[v]){seen[v] = 1; prev[v] = u; q.push(v)}});
    }
    var p = [to], c = to; while (c !== from && prev[c]){c = prev[c]; p.unshift(c)}
    return p;
  }
  /* Weg vom letzten Land zum Ziel, ohne ein schon benutztes Land zu wiederholen; null = Sackgasse */
  function kqAhead(path, to){
    var cur = path[path.length - 1], prev = {}, seen = {}, q = [cur], h = 0;
    path.forEach(function(c){seen[c] = 1});
    while (h < q.length){
      var u = q[h++]; if (u === to) break;
      (BORD[u] || []).forEach(function(v){if (kq.set[v] && !seen[v]){seen[v] = 1; prev[v] = u; q.push(v)}});
    }
    if (cur !== to && !prev[to]) return null;
    var p = [to], c = to; while (c !== cur){c = prev[c]; p.unshift(c)}
    return p;
  }
  function kqPick(list, used){
    var band = kq.diff === 1 ? [2, 3] : kq.diff === 2 ? [4, 5] : [6, 9];
    for (var t = 0; t < 200; t++){
      var s0 = list[Math.floor(Math.random() * list.length)]; if (used[s0]) continue;
      var d = kqBfs(s0), c1 = [], mx = 0, k;
      for (k in d){if (d[k] > mx) mx = d[k]; if (!used[k] && d[k] >= band[0] && d[k] <= band[1]) c1.push(k)}
      if (!c1.length && t >= 100 && mx >= 2) for (k in d){if (d[k] === mx && !used[k]) c1.push(k)}
      if (c1.length){var t0 = c1[Math.floor(Math.random() * c1.length)]; return {s: s0, t: t0, d: d[t0]}}
    }
    return null;
  }
  function kqShowBest(){
    var b = kqStats().best[kqKey()];
    $("kqBest").textContent = b == null ? _t("Noch keine Runde in dieser Region") : _t("Beste Runde hier: ") + b + "/500";
  }
  function kqView(id){FLOW_KQ.view(id)}
  function kqSetupUI(){
    var rg = $("kqRegs"), dg = $("kqDiffs");
    if (rg.children.length) return;
    MAPREG.slice(0, 6).forEach(function(r, i){
      var b = document.createElement("button"); b.type = "button"; b.textContent = r[0]; b.setAttribute("aria-pressed", String(i === kq.reg));
      b.addEventListener("click", function(){kq.reg = i; Array.prototype.forEach.call(rg.children, function(x){x.setAttribute("aria-pressed", String(x === b))}); kqShowBest()});
      rg.appendChild(b);
    });
    var bg = $("kqBord");
    [[0, "Sichtbar"], [1, "Ausgeblendet"]].forEach(function(d){
      var b = document.createElement("button"); b.type = "button"; b.textContent = _t(d[1]); b.setAttribute("aria-pressed", String(!!d[0] === !!kq.nob));
      b.addEventListener("click", function(){kq.nob = !!d[0]; try{localStorage.setItem("flaggen-kqnob", d[0] ? "1" : "0")}catch(e){} Array.prototype.forEach.call(bg.children, function(x){x.setAttribute("aria-pressed", String(x === b))}); kqShowBest()});
      bg.appendChild(b);
    });
    [[1, "Leicht"], [2, "Mittel"], [3, "Schwer"]].forEach(function(d){
      var b = document.createElement("button"); b.type = "button"; b.textContent = _t(d[1]); b.setAttribute("aria-pressed", String(d[0] === kq.diff));
      b.addEventListener("click", function(){kq.diff = d[0]; Array.prototype.forEach.call(dg.children, function(x){x.setAttribute("aria-pressed", String(x === b))}); kqShowBest()});
      dg.appendChild(b);
    });
  }
  function kqOpen(){kqBuild(); kqSetupUI(); kqShowBest(); FLOW_KQ.open(); show("kqScreen")}
  function kqBoardKey(){return "K" + kq.reg + kq.diff + (kq.nob ? "n" : "")}
  function kqRows(list, me){
    var ol = $("kqRows"); ol.innerHTML = "";
    var key = kqBoardKey(), l = sortBoard(list.filter(function(e){return e.lvl === key}));
    if (!l.length){var d = document.createElement("li"); d.className = "empty"; d.textContent = _t("Hier ist noch niemand eingetragen."); ol.appendChild(d); return}
    var meIdx = -1;
    l.forEach(function(e, i){if (me && e.ts === me.ts && e.name === me.name) meIdx = i});
    function row(i){var li = rowEl(i + 1, l[i], i === meIdx); li.querySelector(".sc").textContent = l[i].score + " " + _t("P"); return li}
    l.slice(0, MAXROWS).forEach(function(e, i){ol.appendChild(row(i))});
    if (meIdx >= MAXROWS){var g = document.createElement("li"); g.className = "gap"; g.textContent = "…"; ol.appendChild(g); ol.appendChild(row(meIdx))}
  }
  function kqStart(){
    var nm = $("kqName").value.replace(/\s+/g, " ").trim(); if (!nm) return;
    sessName = nm; try{ localStorage.setItem("flaggen-name", nm) }catch(e){}
    kq.t0 = Date.now();
    var list = kqAllowed(), used = {}, ch = [];
    for (var n = 0; n < KQN; n++){var c = kqPick(list, used); if (!c) break; used[c.s] = 1; used[c.t] = 1; ch.push(c)}
    if (!ch.length) return;
    kq.chains = ch; kq.i = 0; kq.results = [];
    zaehle("kq");
    var asp = WIDE.matches ? wideAsp() : qAsp(kq.reg === 0, 600);
    kq.asp = asp; $("kqSvg").style.aspectRatio = String(asp);
    if (kq.reg === 0){var ww = MAPD.H * asp; kq.vb = {x: ((mp(10, 0)[0] - ww / 2) % MAPD.W + MAPD.W) % MAPD.W, y: 0, w: ww, h: MAPD.H}}
    else {
      var R = MAPREG[kq.reg], a = mp(R[1], R[3]), b = mp(R[2], R[4]);
      var w = b[0] - a[0], h = b[1] - a[1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
      if (w / h < asp) w = h * asp; else h = w / asp;
      w *= 1.06; h *= 1.06; if (w > MAPD.W){w = MAPD.W; h = w / asp}
      if (h > MAPD.H){h = MAPD.H; w = h * asp}
      kq.vb = {x: Math.max(0, Math.min(MAPD.W - w, cx - w / 2)), y: Math.max(0, Math.min(MAPD.H - h, cy - h / 2)), w: w, h: h};
    }
    $("kqSvg").classList.toggle("nob", !!kq.nob);
    kqView("kqPlay"); kqChainStart();
  }
  function kqName(c){return byCode(c).name}
  function kqPaint(){
    var svg = $("kqSvg"), ch = kq.chains[kq.i], last = kq.path[kq.path.length - 1];
    svg.querySelectorAll("[data-c]").forEach(function(e){e.classList.remove("kqs", "kqt", "kqc", "kqo", "kqcur")});
    function mark(code, cls){svg.querySelectorAll('[data-c="' + code + '"]').forEach(function(e){e.classList.add(cls)})}
    if (kq.shown) kq.shown.forEach(function(c){mark(c, "kqo")});
    kq.path.slice(1).forEach(function(c){mark(c, "kqc")});
    mark(ch.t, "kqt"); mark(ch.s, "kqs");
    if (!kq.done) mark(last, "kqcur");
    kqApplyVB();
  }
  function kqChips(){
    var ch = kq.chains[kq.i], box = $("kqChain"); box.innerHTML = "";
    kq.path.forEach(function(c){var sp = document.createElement("span"); sp.textContent = kqName(c); box.appendChild(sp)});
    if (!kq.done){var q = document.createElement("span"); q.textContent = "? → " + kqName(ch.t); q.style.opacity = ".6"; box.appendChild(q)}
  }
  function kqChainStart(){
    var ch = kq.chains[kq.i];
    kq.path = [ch.s]; kq.steps = 0; kq.errs = 0; kq.hints = 0; kq.done = false; kq.shown = null;
    $("kqCnt").textContent = _t("Kette ") + (kq.i + 1) + "/" + kq.chains.length;
    $("kqRoute").textContent = kqName(ch.s) + " → " + kqName(ch.t);
    $("kqIn").value = ""; $("kqFb").textContent = ""; $("kqFb").className = "mqfb";
    $("kqInRow").classList.remove("hidden"); $("kqTools").classList.remove("done"); $("kqNext").classList.add("hidden"); $("kqIdeal").classList.add("hidden");
    kqUpdate();
    kqFly(kqShortest(ch.s, ch.t) || [ch.s, ch.t]);
  }
  /* sehr breite Länder (Russland, Kanada …) zwischen Start und Ziel nicht mit einrechnen, sonst wird alles winzig */
  function kqFly(codes){
    var ch = kq.chains[kq.i];
    flyTo(kq, landView(codes.filter(function(c){return c === ch.s || c === ch.t || landBox(c).w < 150}), kq.asp, 1.35, MAPD.W / 9), kqApplyVB);
  }
  function kqUpdate(){
    $("kqSteps").textContent = kq.steps + (kq.steps === 1 ? _t(" Schritt") : _t(" Schritte"));
    kqChips(); kqPaint();
    $("kqUndo").disabled = kq.path.length < 2 || kq.done;
  }
  function kqFinishChain(gaveUp){
    var ch = kq.chains[kq.i], extra = Math.max(0, kq.steps - ch.d);
    /* Fehlversuche kosten nur, wenn man mehr Schritte als nötig gebraucht hat: kürzester Weg ohne Tipp = immer 100 */
    var pts = gaveUp ? 0 : Math.max(0, 100 - 15 * extra - (extra ? 5 * kq.errs : 0) - 20 * kq.hints);
    kq.results.push({s: ch.s, t: ch.t, steps: kq.steps, d: ch.d, pts: pts, gave: gaveUp});
    kq.done = true;
    $("kqInRow").classList.add("hidden"); $("kqTools").classList.add("done");
    var fb = $("kqFb");
    if (gaveUp){
      kq.shown = kqShortest(ch.s, ch.t);
      fb.textContent = _t("Aufgegeben – kürzester Weg: ") + kq.shown.map(kqName).join(" → "); fb.className = "mqfb bad";
    } else {
      fb.textContent = _t("Geschafft! ") + kq.steps + (kq.steps === 1 ? _t(" Schritt") : _t(" Schritte")) + " (" + _t("kürzester Weg: ") + ch.d + ") · " + pts + " " + _t("Punkte"); fb.className = "mqfb ok";
    }
    $("kqNext").textContent = kq.i >= kq.chains.length - 1 ? _t("Ergebnis") : _t("Weiter");
    $("kqNext").classList.remove("hidden"); $("kqIdeal").classList.toggle("hidden", gaveUp);
    kqUpdate();
  }
  function kqCheck(force){
    if (kq.done) return;
    var inp = tqNorm($("kqIn").value); if (!inp) return;
    if (!force && tqIsPrefix(inp)) return;
    var ch = kq.chains[kq.i], cur = kq.path[kq.path.length - 1], nb = BORD[cur] || [], hit = null, any = null, fb = $("kqFb");
    nb.forEach(function(c){if (!hit && kq.set[c] && kq.path.indexOf(c) < 0 && tqMatch(byCode(c), inp, !force)) hit = byCode(c)});
    if (hit){
      touchStreak(); kq.path.push(hit.code); kq.steps++; $("kqIn").value = ""; fb.textContent = ""; fb.className = "mqfb";
      if (hit.code === ch.t) kqFinishChain(false); else kqUpdate();
      if (landBox(hit.code).w < 150 && !landSeen(kq, hit.code, .04)) kqFly(kq.path.concat([ch.t]));
      return;
    }
    FLAGS.forEach(function(f){if (!any && tqMatch(f, inp, !force)) any = f});
    if (any){
      $("kqIn").value = "";
      if (kq.path.indexOf(any.code) >= 0) fb.textContent = _t("Das hast du schon.");
      else if (!kq.set[any.code]) fb.textContent = any.name + _t(" liegt außerhalb der Region.");
      else {kq.errs++; fb.textContent = any.name + _t(" grenzt nicht an ") + kqName(cur) + "."}
      fb.className = "mqfb bad";
    } else if (force){
      fb.textContent = _t("Dieses Land kenne ich nicht. Ist es richtig geschrieben?"); fb.className = "mqfb bad";
    }
  }
  function kqEnd(){
    zaehle("kq", true);
    var tot = kq.results.reduce(function(a, r){return a + r.pts}, 0), S = kqStats(), k = kqKey();
    S.games = (S.games || 0) + 1; S.chains = (S.chains || 0) + kq.results.length; S.pts = (S.pts || 0) + tot;
    var prev = S.best[k]; if (prev == null || tot > prev) S.best[k] = tot;
    objSet(KEYKQ, S);
    $("kqRes").textContent = tot + "/" + kq.chains.length * 100;
    $("kqResReg").textContent = MAPREG[kq.reg][0] + ", " + _t(["", "Leicht", "Mittel", "Schwer"][kq.diff]) + (kq.nob ? ", " + _t("ohne Grenzen") : "");
    $("kqResBest").textContent = S.best[k] + "/500";
    var L = $("kqList"); L.innerHTML = "";
    kq.results.forEach(function(r){
      var d = document.createElement("div");
      var a = document.createElement("span"); a.textContent = kqName(r.s) + " → " + kqName(r.t) + " · " + (r.gave ? _t("aufgegeben") : r.steps + "/" + r.d);
      var b = document.createElement("b"); b.textContent = r.pts;
      d.appendChild(a); d.appendChild(b); L.appendChild(d);
    });
    $("kqBoardT").textContent = _t("Bestenliste – ") + MAPREG[kq.reg][0] + ", " + _t(["", "Leicht", "Mittel", "Schwer"][kq.diff]) + (kq.nob ? ", " + _t("ohne Grenzen") : "");
    var me = null;
    if (tot > 0){
      me = {name: sessName, lvl: kqBoardKey(), n: kq.chains.length * 100, score: tot, ms: Date.now() - kq.t0, ts: Date.now()};
      var loc = load(); loc.push(me); saveArr(KEY, loc.slice(-300));
    }
    kqRows(load(), me);
    $("kqHint2").textContent = DB_URL ? _t("Bestenliste wird geladen …") : _t("Die Liste liegt auf diesem Gerät.");
    kqView("kqEnd");
    if (DB_URL){
      (me ? postScore(me) : Promise.resolve()).then(function(){
        fetchBoard(function(list, online){
          if (me && online && !list.some(function(e){return e.ts === me.ts && e.name === me.name})) list.push(me);
          kqRows(list, me);
          $("kqHint2").textContent = online ? _t("Gemeinsame Bestenliste. Gleich viele Punkte? Dann gewinnt die schnellere Zeit.") : _t("Keine Verbindung: Es wird nur die Liste auf diesem Gerät gezeigt.");
          if (me && postFail) $("kqHint2").textContent = "Speichern fehlgeschlagen: " + postFail;
        });
      });
    }
  }
  $("modeKq").addEventListener("click", kqOpen);
    $("kqGo").addEventListener("click", kqStart);
  $("kqAgain").addEventListener("click", kqStart);
  $("kqMenu").addEventListener("click", function(){show("home")});
  $("kqIn").addEventListener("input", function(){kqCheck(false)});
  $("kqIn").addEventListener("keydown", function(e){if (e.key === "Enter"){e.preventDefault(); kqCheck(true)}});
  $("kqOk").addEventListener("click", function(){kqCheck(true); $("kqIn").focus()});
  $("kqUndo").addEventListener("click", function(){if (kq.path.length > 1 && !kq.done){kq.path.pop(); $("kqFb").textContent = ""; kqUpdate()}});
  $("kqGive").addEventListener("click", function(){if (!kq.done) kqFinishChain(true)});
  $("kqHint").addEventListener("click", function(){
    if (kq.done) return;
    var ch = kq.chains[kq.i], p = kqAhead(kq.path, ch.t), len = p ? p.length : 1e9, back = -1;
    /* Rückgängig kostet nichts: Ist man von einem früheren Land aus näher am Ziel, dorthin zurückschicken */
    for (var k = kq.path.length - 2; k >= 0; k--){
      var pb = kqAhead(kq.path.slice(0, k + 1), ch.t);
      if (pb && pb.length < len){len = pb.length; back = k}
    }
    if (back < 0 && !p) return;
    kq.hints++;
    if (back >= 0){$("kqFb").textContent = _t("Tipp: Geh mit „Rückgängig“ zurück zu ") + kqName(kq.path[back]) + "."; $("kqFb").className = "mqfb"; return}
    var n = kqName(p[1]);
    $("kqFb").textContent = _t("Tipp: Ein guter nächster Schritt beginnt mit „") + n.charAt(0) + _t("“ und hat ") + n.length + _t(" Buchstaben."); $("kqFb").className = "mqfb";
  });
  $("kqIdeal").addEventListener("click", function(){
    var ch = kq.chains[kq.i]; kq.shown = kqShortest(ch.s, ch.t);
    $("kqFb").textContent = _t("Idealer Weg: ") + kq.shown.map(kqName).join(" → "); $("kqFb").className = "mqfb ok";
    $("kqIdeal").classList.add("hidden"); kqPaint();
  });
  $("kqCancel").addEventListener("click", function(){kqView("kqSetup"); kqShowBest()});
  $("kqNext").addEventListener("click", function(){
    if (kq.i >= kq.chains.length - 1) kqEnd(); else {kq.i++; kqChainStart()}
  });

  /* ===== Start / Bestenliste / Falsche Länder für Karten-Quiz, Länder-Quiz, Länder-Kette ===== */
  var G_BACK = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2L4 7l5 5"/></svg>';
  function gSetLabel(P, txt){var b = $(P + "Back"); if (b && b.childNodes.length > 1) b.childNodes[1].nodeValue = txt}
  function gFlow(P, o){
    var sec = $(P + "Screen"), wrongKey = o.wrongKey;
    var html = '<div id="' + P + 'Start" class="screen" style="padding:0">' +
      '<div class="hero"><h1>' + o.title + '</h1></div>' +
      '<div class="field"><label class="lab" for="' + P + 'Name">Dein Name</label><input id="' + P + 'Name" type="text" maxlength="20" autocomplete="off" autocapitalize="words" enterkeyhint="next" placeholder="Name eingeben"></div>' +
      '<div class="duo' + (wrongKey ? '' : ' one') + '"><button class="btn ghost" id="' + P + 'OpenBoard" type="button">Bestenliste</button>' +
      (wrongKey ? '<button class="btn ghost" id="' + P + 'OpenWrong" type="button">Falsche Länder</button>' : '') + '</div>' +
      '<div style="flex:1"></div><button class="btn" id="' + P + 'ToSetup" type="button" disabled>Weiter</button></div>' +
      '<div id="' + P + 'BoardV" class="screen hidden" style="padding:0"><div class="hero"><h1 style="font-size:clamp(24px,7vw,30px)">Bestenliste</h1></div>' +
      '<div class="board"><div class="filters" id="' + P + 'Filters" style="grid-template-columns:repeat(' + o.filters.length + ',minmax(0,1fr))"></div><ol class="rows" id="' + P + 'BRows"></ol><div class="hint" id="' + P + 'BHint" aria-live="polite"></div></div>' +
      '<div style="flex:1"></div><button class="btn" id="' + P + 'BoardBack" type="button">Zurück</button></div>' +
      (wrongKey ? '<div id="' + P + 'WrongV" class="screen hidden" style="padding:0"><div class="hero"><h1 style="font-size:clamp(24px,7vw,30px)">Falsche Länder</h1><p id="' + P + 'WrongSub"></p></div>' +
      '<ul class="wl names" id="' + P + 'WrongList"></ul><div style="flex:1"></div>' +
      '<button class="btn" id="' + P + 'Practice" type="button">Diese Länder üben</button><button class="btn ghost" id="' + P + 'WrongClear" type="button">Liste leeren</button><button class="btn ghost" id="' + P + 'WrongBack" type="button">Zurück</button></div>' : '');
    $(P + "Setup").insertAdjacentHTML("beforebegin", html);
    var views = [P + "Start", P + "BoardV", P + "Setup", P + "Play", P + "End"].concat(wrongKey ? [P + "WrongV"] : []);
    var nameEl = $(P + "Name"), next = $(P + "ToSetup");
    function view(id){
      sec.classList.toggle("playing", id === P + "Play" || id === P + "BoardV" || id === P + "WrongV");
      sec.dataset.v = id;
      views.forEach(function(x){$(x).classList.toggle("hidden", x !== id)});
      if (id === P + "Start") gSetLabel(P, _t("Geo Quiz")); else if (id === P + "Setup") gSetLabel(P, _t("Zurück"));
      window.scrollTo(0, 0); histLater();
    }
    o.view = view;
    function sync(){next.disabled = nameEl.value.trim().length === 0}
    nameEl.addEventListener("input", sync);
    function toSetup(){
      var nm = nameEl.value.replace(/\s+/g, " ").trim(); if (!nm) return;
      sessName = nm; try{ localStorage.setItem("flaggen-name", nm) }catch(e){}
      $(P + "Hello").textContent = _t("Hallo, ") + nm; view(P + "Setup");
    }
    nameEl.addEventListener("keydown", function(e){if (e.key === "Enter" && !next.disabled) toSetup()});
    next.addEventListener("click", toSetup);
    o.open = function(){nameEl.value = sessName; sync(); view(P + "Start")};
    $(P + "Back").addEventListener("click", function(){
      if (sec.dataset.v === P + "Setup") view(P + "Start"); else show("home");
    });
    // Bestenliste
    var fEls = o.filters.map(function(f, i){var s = document.createElement("select"); s.setAttribute("aria-label", f.label); $(P + "Filters").appendChild(s); s.addEventListener("change", function(){rows()}); return s});
    var bdata = [];
    function rows(){
      var key = o.key(fEls.map(function(s){return s.value})), ol = $(P + "BRows"); ol.innerHTML = "";
      var l = sortBoard(bdata.filter(function(e){return e.lvl === key}));
      if (!l.length){var d = document.createElement("li"); d.className = "empty"; d.textContent = _t("Hier ist noch niemand eingetragen."); ol.appendChild(d); return}
      l.slice(0, MAXROWS).forEach(function(e, i){var li = rowEl(i + 1, e, false); if (o.pts) li.querySelector(".sc").textContent = e.score + " " + _t("P"); ol.appendChild(li)});
    }
    $(P + "OpenBoard").addEventListener("click", function(){
      o.filters.forEach(function(f, i){fill(fEls[i], f.opts(), f.cur())});
      bdata = load(); rows(); view(P + "BoardV");
      $(P + "BHint").textContent = DB_URL ? _t("Bestenliste wird geladen …") : _t("Die Liste liegt auf diesem Gerät.");
      if (DB_URL) fetchBoard(function(list, online){
        bdata = list; rows();
        $(P + "BHint").textContent = online ? _t("Gemeinsame Bestenliste. Gleich viele Treffer? Dann gewinnt die schnellere Zeit.") : _t("Keine Verbindung: Es wird nur die Liste auf diesem Gerät gezeigt.");
      });
    });
    $(P + "BoardBack").addEventListener("click", function(){view(P + "Start")});
    // Falsche Länder
    if (wrongKey){
      function renderW(){
        var codes = loadArr(wrongKey), ul = $(P + "WrongList"); ul.innerHTML = "";
        $(P + "WrongSub").textContent = codes.length ? codes.length + " " + (codes.length === 1 ? _n("Land") : _n("Länder")) + _t(" noch nicht sicher") : _t("Keine Fehler gespeichert.");
        codes.forEach(function(c){var f = byCode(c); if (!f) return; var li = document.createElement("li"), sp = document.createElement("span"); sp.textContent = f.name; li.appendChild(sp); ul.appendChild(li)});
        $(P + "WrongClear").classList.toggle("hidden", !codes.length); $(P + "Practice").classList.toggle("hidden", !codes.length);
      }
      $(P + "OpenWrong").addEventListener("click", function(){renderW(); view(P + "WrongV")});
      $(P + "WrongClear").addEventListener("click", function(){saveArr(wrongKey, []); renderW()});
      $(P + "WrongBack").addEventListener("click", function(){view(P + "Start")});
      $(P + "Practice").addEventListener("click", function(){o.practice()});
    }
    return o;
  }
  function regOpts(){return MAPREG.slice(0, 7).map(function(r, i){return [i, r[0]]})}
  var FLOW_MQ = gFlow("mq", {title: "Karten-Quiz", wrongKey: "flaggen-falsch-mq", filters: [{label: "Region", opts: regOpts, cur: function(){return 0}}], key: function(v){return "M" + v[0]}, practice: function(){mq.prac = true; mq.reg = 0; mqStart()}});
  var FLOW_TQ = gFlow("tq", {title: "Länder-Quiz", wrongKey: "flaggen-falsch-tq", filters: [{label: "Region", opts: regOpts, cur: function(){return 0}}, {label: "Anzahl", opts: function(){return [["", _t("10 Länder")], ["a", _t("Alle Länder")]]}, cur: function(){return ""}}], key: function(v){return "T" + v[0] + v[1]}, practice: function(){tq.prac = true; tq.reg = 0; tqStart()}});
  var FLOW_KQ = gFlow("kq", {title: "Länder-Kette", pts: true, filters: [
    {label: "Region", opts: function(){return MAPREG.slice(0, 6).map(function(r, i){return [i, r[0]]})}, cur: function(){return kq.reg}},
    {label: "Schwierigkeit", opts: function(){return [[1, _t("Leicht")], [2, _t("Mittel")], [3, _t("Schwer")]]}, cur: function(){return kq.diff}},
    {label: "Ländergrenzen", opts: function(){return [[0, _t("Sichtbar")], [1, _t("Ausgeblendet")]]}, cur: function(){return kq.nob ? 1 : 0}}
  ], key: function(v){return "K" + v[0] + v[1] + (v[2] === "1" ? "n" : "")}});

  var FLOW_RG = gFlow("rg", {title: "Länder-Ranking", pts: true, filters: [
    {label: "Schwierigkeit", opts: function(){return [[1, _t("Leicht")], [2, _t("Mittel")], [3, _t("Schwer")]]}, cur: function(){return rg.diff}}
  ], key: function(v){return "R" + v[0]}});

  /* ===== Länder-Ranking: fünf Länder sortieren ===== */
  var KEYRG = "flaggen-rg", RGN = 5, RGMAX = 30;
  var rg = {diff: 1, cats: [], i: 0, cur: null, slots: [], checked: false, score: 0, res: [], t0: 0, built: false, started: false};
  try{var rgd = +localStorage.getItem("flaggen-rgdiff"); if (rgd >= 1 && rgd <= 3) rg.diff = rgd}catch(e){}
  function rgStats(){var o = objGet(KEYRG); if (!o.best) o.best = {}; return o}
  function rgDiffName(d){return _t(["", "Leicht", "Mittel", "Schwer"][d])}
  function rgDir(c){
    return {h: [_t("niedrig"), _t("hoch")], f: [_t("klein"), _t("groß")], e: [_t("wenig"), _t("viel")], w: [_t("arm"), _t("reich")], n: [_t("weiter südlich"), _t("weiter nördlich")]}[c];
  }
  function rgFmt(v, c){return c === "e" ? fmtPop(v) : fmtDuel(v, c)}
  function rgGapOk(a, b, c, d){
    if (c === "n") return b - a >= [0, 15, 6, 1.5][d];
    var r = c === "h" && d === 1 ? 2 : [0, 3, 1.6, 1.15][d];
    if (c === "h" && b - a < [0, 150, 60, 30][d]) return false;
    return a > 0 ? b / a >= r : b > 0;
  }
  function rgPick(c, d){
    var pool = FLAGS.filter(function(f){return dval(f, c) != null}).sort(function(x, y){return dval(x, c) - dval(y, c)});
    for (var t = 0; t < 800; t++){
      var pick = [pool[Math.floor(Math.random() * pool.length * .55)]], ok = true;
      for (var k = 1; k < RGN && ok; k++){
        var prev = dval(pick[k - 1], c), cand = pool.filter(function(f){return rgGapOk(prev, dval(f, c), c, d)});
        if (!cand.length){ok = false; break}
        pick.push(cand[Math.floor(Math.random() * Math.max(3, Math.ceil(cand.length * .4)))] || cand[0]);
      }
      if (ok && pick.every(function(f){return f})) return pick;
    }
    return shuf(pool).slice(0, RGN).sort(function(x, y){return dval(x, c) - dval(y, c)});
  }
  function rgFlagImg(f){
    var i = document.createElement("img"); i.className = "rgf"; i.alt = ""; if (f.svg) i.src = src(f); return i;
  }
  function rgNameOf(f){return f.name}
  function rgPaint(){
    var cur = rg.cur, sl = $("rgSlots"), pl = $("rgPool"); sl.innerHTML = ""; pl.innerHTML = "";
    var d = rgDir(cur.c);
    for (var k = 0; k < RGN; k++){
      (function(k){
        var f = rg.slots[k], b = document.createElement("button"); b.type = "button"; b.className = "rgs" + (f ? " full" : "");
        var n = document.createElement("span"); n.className = "nr"; n.textContent = k + 1; b.appendChild(n);
        if (f){
          b.appendChild(rgFlagImg(f));
          var nm = document.createElement("span"); nm.className = "nm"; var t = document.createElement("span"); t.textContent = rgNameOf(f); nm.appendChild(t);
          if (rg.checked){
            var right = cur.list[k] === f; b.classList.add(right ? "ok" : "no");
            if (!right){var sm = document.createElement("small"); sm.textContent = _t("gehört auf Platz ") + (cur.list.indexOf(f) + 1); nm.appendChild(sm)}
            b.appendChild(nm);
            var v = document.createElement("span"); v.className = "vl"; v.textContent = rgFmt(dval(f, cur.c), cur.c); b.appendChild(v);
          } else b.appendChild(nm);
          b.setAttribute("aria-label", rgNameOf(f) + ", " + _t("Platz ") + (k + 1));
        } else {
          var ph = document.createElement("span"); ph.className = "nm"; ph.textContent = k === 0 ? d[1] : k === RGN - 1 ? d[0] : "";
          if (k === 0 || k === RGN - 1) ph.style.fontWeight = "700"; b.appendChild(ph);
        }
        b.addEventListener("click", function(){
          if (rg.checked || !rg.slots[k]) return;
          rg.slots[k] = null; $("rgFb").textContent = ""; rgPaint();
        });
        sl.appendChild(b);
      })(k);
    }
    if (!rg.checked) cur.pool.forEach(function(f){
      if (rg.slots.indexOf(f) >= 0) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "rgc";
      b.appendChild(rgFlagImg(f)); var t = document.createElement("span"); t.textContent = rgNameOf(f); b.appendChild(t);
      b.addEventListener("click", function(){
        var e = rg.slots.indexOf(null); if (e < 0 || rg.checked) return;
        rg.slots[e] = f; $("rgFb").textContent = ""; rgPaint();
      });
      pl.appendChild(b);
    });
  }
  function rgRound(){
    var c = rg.cats[rg.i], list = rgPick(c, rg.diff).reverse(), pool = shuf(list);
    for (var t = 0; t < 10 && pool.every(function(f, k){return f === list[k]}); t++) pool = shuf(list);
    rg.cur = {c: c, list: list, pool: pool}; rg.slots = [null, null, null, null, null]; rg.checked = false;
    $("rgCnt").textContent = _t("Runde ") + (rg.i + 1) + "/" + RGN; $("rgPts").textContent = rg.score + " " + _t("Punkte");
    var d = rgDir(c); $("rgDir").textContent = _t("Von ") + d[1] + _t(" nach ") + d[0]; $("rgCat").textContent = dcat(c)[3];
    $("rgFb").textContent = ""; $("rgFb").className = "mqfb";
    $("rgCheck").classList.remove("hidden"); $("rgNext").classList.add("hidden");
    rgPaint();
  }
  function rgCheck(){
    if (rg.checked) return;
    if (rg.slots.indexOf(null) >= 0){$("rgFb").textContent = _t("Setze erst alle 5 Länder."); $("rgFb").className = "mqfb bad"; return}
    touchStreak();
    var cur = rg.cur, ok = 0;
    for (var k = 0; k < RGN; k++) if (rg.slots[k] === cur.list[k]) ok++;
    var pts = ok + (ok === RGN ? 1 : 0); rg.score += pts; rg.res.push({c: cur.c, ok: ok, pts: pts}); rg.checked = true;
    $("rgPts").textContent = rg.score + " " + _t("Punkte");
    $("rgFb").textContent = ok === RGN ? _t("Perfekt! +1 Bonus") : ok + "/" + RGN + _t(" richtig"); $("rgFb").className = "mqfb " + (ok >= 3 ? "ok" : "bad");
    $("rgCheck").classList.add("hidden"); $("rgNext").classList.remove("hidden");
    $("rgNext").textContent = rg.i >= RGN - 1 ? _t("Ergebnis") : _t("Weiter");
    rgPaint();
  }
  function rgRows(list, me){
    var ol = $("rgRows"); ol.innerHTML = "";
    var key = "R" + rg.diff, l = sortBoard(list.filter(function(e){return e.lvl === key}));
    if (!l.length){var d = document.createElement("li"); d.className = "empty"; d.textContent = _t("Hier ist noch niemand eingetragen."); ol.appendChild(d); return}
    var meIdx = -1;
    l.forEach(function(e, i){if (me && e.ts === me.ts && e.name === me.name) meIdx = i});
    function row(i){var li = rowEl(i + 1, l[i], i === meIdx); li.querySelector(".sc").textContent = l[i].score + " " + _t("P"); return li}
    l.slice(0, MAXROWS).forEach(function(e, i){ol.appendChild(row(i))});
    if (meIdx >= MAXROWS){var g = document.createElement("li"); g.className = "gap"; g.textContent = "…"; ol.appendChild(g); ol.appendChild(row(meIdx))}
  }
  function rgEnd(){
    zaehle("rg", true);
    var S = rgStats(), key = String(rg.diff), tot = rg.score, ms = Date.now() - rg.t0;
    S.games = (S.games || 0) + 1; S.pts = (S.pts || 0) + tot;
    var prev = S.best[key]; if (prev == null || tot > prev) S.best[key] = tot;
    objSet(KEYRG, S);
    $("rgRes").textContent = tot + "/" + RGMAX; $("rgResDiff").textContent = rgDiffName(rg.diff);
    $("rgResTime").textContent = fmt(ms, true); $("rgResBest").textContent = S.best[key] + "/" + RGMAX;
    var L = $("rgList"); L.innerHTML = "";
    rg.res.forEach(function(r){
      var d = document.createElement("div"), a = document.createElement("span"), b = document.createElement("b");
      a.textContent = dcat(r.c)[1] + " · " + r.ok + "/" + RGN; b.textContent = r.pts;
      d.appendChild(a); d.appendChild(b); L.appendChild(d);
    });
    $("rgBoardT").textContent = _t("Bestenliste – ") + rgDiffName(rg.diff);
    var me = null;
    if (tot > 0){
      me = {name: sessName, lvl: "R" + rg.diff, n: RGMAX, score: tot, ms: ms, ts: Date.now()};
      var loc = load(); loc.push(me); saveArr(KEY, loc.slice(-300));
    }
    rgRows(load(), me);
    $("rgHint").textContent = DB_URL ? _t("Bestenliste wird geladen …") : _t("Die Liste liegt auf diesem Gerät.");
    rgView("rgEnd");
    if (DB_URL){
      (me ? postScore(me) : Promise.resolve()).then(function(){
        fetchBoard(function(list, online){
          if (me && online && !list.some(function(e){return e.ts === me.ts && e.name === me.name})) list.push(me);
          rgRows(list, me);
          $("rgHint").textContent = online ? _t("Gemeinsame Bestenliste. Gleich viele Punkte? Dann gewinnt die schnellere Zeit.") : _t("Keine Verbindung: Es wird nur die Liste auf diesem Gerät gezeigt.");
        });
      });
    }
  }
  function rgShowBest(){
    var b = rgStats().best[rg.diff];
    $("rgBest").textContent = b == null ? _t("Noch keine Runde auf dieser Stufe") : _t("Beste Runde hier: ") + b + "/" + RGMAX;
  }
  function rgView(id){FLOW_RG.view(id)}
  function rgSetupUI(){
    var dg = $("rgDiffs"); if (dg.children.length) return;
    [[1, "Leicht"], [2, "Mittel"], [3, "Schwer"]].forEach(function(d){
      var b = document.createElement("button"); b.type = "button"; b.textContent = _t(d[1]); b.setAttribute("aria-pressed", String(d[0] === rg.diff));
      b.addEventListener("click", function(){
        rg.diff = d[0]; try{localStorage.setItem("flaggen-rgdiff", String(d[0]))}catch(e){}
        Array.prototype.forEach.call(dg.children, function(x){x.setAttribute("aria-pressed", String(x === b))}); rgShowBest();
      });
      dg.appendChild(b);
    });
  }
  function rgOpen(){rgSetupUI(); rgShowBest(); FLOW_RG.open(); show("rgScreen")}
  function rgStart(){
    var nm = $("rgName").value.replace(/\s+/g, " ").trim(); if (!nm) return;
    sessName = nm; try{ localStorage.setItem("flaggen-name", nm) }catch(e){}
    rg.cats = shuf(DCATS.map(function(x){return x[0]})).slice(0, RGN); rg.i = 0; rg.score = 0; rg.res = []; rg.t0 = Date.now();
    rgView("rgPlay"); rgRound(); zaehle("rg");
  }
  document.addEventListener("flagsvg", function(){if (rg.cur && $("rgScreen").dataset.v === "rgPlay") rgPaint()});
  $("modeRg").addEventListener("click", rgOpen);
  $("rgGo").addEventListener("click", rgStart);
  $("rgAgain").addEventListener("click", rgStart);
  $("rgMenu").addEventListener("click", function(){show("home")});
  $("rgCheck").addEventListener("click", rgCheck);
  $("rgNext").addEventListener("click", function(){if (rg.i >= RGN - 1) rgEnd(); else {rg.i++; rgRound()}});
  $("rgCancel").addEventListener("click", function(){rgView("rgSetup"); rgShowBest()});

  /* ===== Mystery-Land ===== */
  var MYS_CAND = ["ae","af","am","ao","ar","at","au","az","ba","bd","be","bf","bg","bj","bo","br","bs","bw","by","ca","cd","cf","cg","ch","ci","cl","cm","cn","co","cr","cu","cz","de","dk","do","dz","ec","ee","eg","er","es","et","fi","ga","gb","ge","gh","gn","gq","gr","gt","gy","hn","hr","hu","id","ie","in","iq","ir","is","it","jo","jp","ke","kg","kh","kp","kr","kz","la","lk","lr","lt","lv","ly","ma","md","mg","ml","mm","mn","mr","mw","mx","my","mz","na","ne","ng","ni","nl","no","np","om","pa","pe","pg","ph","pk","pl","pt","py","ro","rs","sa","sb","sd","se","sk","sl","sn","so","sr","ss","sy","td","tg","th","tj","tm","tn","tr","tz","ua","ug","uy","uz","ve","vn","ye","za","zm","zw"], KEYMYS = "flaggen-mys";
  var mys = {t: null, stage: 1, wrong: [], tried: {}, done: false, daily: false, t0: 0, bb: {}, last: ""};
  function mysStats(){return objGet(KEYMYS)}
  /* Land des Tages: wechselt für alle gleichzeitig um 0 Uhr deutscher Zeit, egal wo jemand spielt */
  var berlinFmt = null;
  try{berlinFmt = new Intl.DateTimeFormat("en-US", {timeZone: "Europe/Berlin", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric"})}catch(e){}
  function berlinWall(t){
    var o = {}, d = new Date(t);
    if (!berlinFmt || !berlinFmt.formatToParts) return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds());
    berlinFmt.formatToParts(d).forEach(function(p){o[p.type] = +p.value});
    return Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute, o.second);
  }
  function mysDayNo(){return Math.floor(berlinWall(Date.now()) / 864e5)}
  function mysHash(n){n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return n >>> 0}
  // Seit 30.12.2026 dabei; fürs Land des Tages erst ab diesem Tag, damit alte Tage gleich bleiben
  var MYS_NEU = ["ad","al","bi","bn","bt","bz","cv","cy","dj","fj","fr","gm","gw","ht","il","jm","km","kw","lb","lc","ls","lu","mc","me","mk","mu","nz","ps","qa","ru","rw","si","sm","st","sv","sz","tl","tt","us","va","vu","ws","xk"], MYS_NEU_AB = 20817;
  function mysList(alt){return (alt ? MYS_CAND : MYS_CAND.concat(MYS_NEU)).filter(function(c){return byCode(c) && MAPD.paths[c]})}
  function mysDaily(){var l = mysList(mysDayNo() < MYS_NEU_AB); return byCode(l[mysHash(mysDayNo() * 7919 + 13) % l.length])}
  function mysBBox(code){
    if (mys.bb[code]) return mys.bb[code];
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 1600 627"); svg.style.cssText = "position:absolute;width:0;height:0;visibility:hidden";
    p.setAttribute("d", MAPD.paths[code]); svg.appendChild(p); document.body.appendChild(svg);
    var b = p.getBBox(); document.body.removeChild(svg);
    return (mys.bb[code] = {x: b.x, y: b.y, w: b.width, h: b.height});
  }
  var mysDrawn = [];
  document.addEventListener("umrisse", function(){mysDrawn.splice(0).forEach(function(x){mysOutline(x[0], x[1], x[2])})});
  function mysOutline(svg, path, code){
    mysDrawn = mysDrawn.filter(function(x){return x[0] !== svg});
    var u = window.GEO_UMR && GEO_UMR[code];
    if (u){svg.setAttribute("viewBox", "0 0 1000 1000"); path.setAttribute("d", u); return}
    mysDrawn.push([svg, path, code]);
    var b = mysBBox(code), m = Math.max(b.w, b.h) * 1.08, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    svg.setAttribute("viewBox", (cx - m / 2) + " " + (cy - m / 2) + " " + m + " " + m); path.setAttribute("d", MAPD.paths[code]);
  }
  function mysDateTxt(){return new Date(mysDayNo() * 864e5).toLocaleDateString(LANG === "en" ? "en-GB" : "de-DE", {day: "numeric", month: "long", timeZone: "UTC"})}
  function mysView(id){
    var sec = $("mysScreen"), all = ["mysStart", "mysPlay", "mysBoardV", "mysEnd"];
    sec.classList.toggle("playing", id !== "mysStart");
    all.forEach(function(x){$(x).classList.toggle("hidden", x !== id)}); window.scrollTo(0, 0); histLater();
  }
  function mysPlayedToday(){var S = mysStats(); return S.lastDay === mysDayNo() ? S.lastRes : null}
  function mysSync(){
    var v = $("mysName").value.replace(/\s+/g, " ").trim(), played = mysPlayedToday();
    $("mysDaily").textContent = played ? _t("Heutiges Ergebnis ansehen") : _t("Land des Tages spielen");
    $("mysDaily").disabled = !played && !v;
  }
  function mysHistRender(){
    var S = mysStats(), h = (S.hist || []).slice();
    if (!h.length && S.lastRes && S.lastDay) h = [{d: S.lastDay, code: S.lastRes.code, won: S.lastRes.won, pts: S.lastRes.pts, st: S.lastRes.st}];
    var box = $("mysHist"), ul = $("mysHistRows"); ul.innerHTML = "";
    box.classList.toggle("hidden", !h.length); $("mysStart").classList.toggle("hashist", h.length > 0);
    h.reverse().forEach(function(x){
      var f = byCode(x.code), li = document.createElement("li");
      var dt = new Date(x.d * 864e5).toLocaleDateString(LANG === "en" ? "en-GB" : "de-DE", {day: "numeric", month: "short", timeZone: "UTC"});
      li.innerHTML = '<span class="hd"></span><span class="hn"></span><span class="hp"></span>';
      li.children[0].textContent = dt; li.children[1].textContent = f ? f.name : x.code;
      li.children[2].textContent = x.won ? x.pts + " P" : "–"; li.children[2].className = "hp " + (x.won ? "ok" : "bad");
      ul.appendChild(li);
    });
  }
  function mysOpen(){$("mysName").value = sessName; $("mysDate").textContent = _t("Heute · ") + mysDateTxt(); mysSync(); mysHistRender(); mysView("mysStart"); show("mysScreen")}
  (function(){var e = $("mysBanDate"); if (e) e.textContent = _t("Heute · ") + mysDateTxt()})();
  function mysSetName(){
    var nm = $("mysName").value.replace(/\s+/g, " ").trim(); if (!nm) return false;
    sessName = nm; try{localStorage.setItem("flaggen-name", nm)}catch(e){} return true;
  }
  function mysStart(daily){
    if (daily){
      var pl = mysPlayedToday();
      if (pl){mys.t = mysDaily(); mys.daily = true; mys.res = pl; mysShowEnd(true); return}
      if (!mysSetName()) return;
      mys.t = mysDaily();
    } else {
      var l = mysList(), p; do{p = byCode(l[Math.floor(Math.random() * l.length)])} while (mys.t && p.code === mys.t.code && l.length > 1);
      mys.t = p;
    }
    mys.daily = daily; mys.stage = 1; mys.wrong = []; mys.tried = {}; mys.done = false; mys.t0 = Date.now(); mys.day = mysDayNo(); mys.res = null;
    mysOutline($("mysOl"), $("mysOlP"), mys.t.code);
    $("mysIn").value = ""; $("mysFb").textContent = ""; $("mysSug").innerHTML = "";
    mysRender(); mysView("mysPlay"); zaehle(daily ? "mys" : "mysUeb");
  }
  var MYS_LOCK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function mysRender(){
    var t = mys.t, s = mys.stage;
    $("mysStage").textContent = _t("Hinweis ") + s + "/5";
    $("mysDots").innerHTML = [1, 2, 3, 4, 5].map(function(i){return '<i class="' + (i <= s ? "on" : "") + '"></i>'}).join("");
    function box(lbl, val, on){return on ? '<div class="h"><small>' + lbl + '</small>' + val + '</div>' : '<div class="h lock">' + MYS_LOCK + lbl + '</div>'}
    $("mysHints").innerHTML = box(_t("Kontinent"), "<b>" + CONT[t.c] + "</b>", s >= 2) + box(_t("Einwohner"), "<b>" + _t("ca. ") + fmtPop(t.pop) + "</b>", s >= 3) +
      box(_t("Hauptstadt"), "<b>" + t.cap + "</b>", s >= 4) + box(_t("Flagge"), '<div class="fl">' + t.svg + "</div>", s >= 5);
    $("mysGuesses").innerHTML = ""; mys.wrong.forEach(function(n){var c = document.createElement("span"); c.className = "g"; c.textContent = n; $("mysGuesses").appendChild(c)});
    $("mysNext").disabled = s >= 5; $("mysNext").textContent = s >= 5 ? _t("Kein Hinweis mehr") : _t("Hinweis holen");
  }
  function mysPoints(){return Math.max(0, 500 - 100 * (mys.stage - 1) - 20 * mys.wrong.length)}
  function mysFinish(won){
    if (mys.done) return; mys.done = true;
    zaehle(mys.daily ? "mys" : "mysUeb", true);
    var pts = won ? mysPoints() : 0, res = {pts: pts, st: mys.stage, wr: mys.wrong.length, won: won, ms: Date.now() - mys.t0, code: mys.t.code};
    mys.res = res;
    if (mys.daily){
      var S = mysStats(), day = mys.day; /* Tag, an dem die Runde begonnen hat */
      S.games = (S.games || 0) + 1; S.solved = (S.solved || 0) + (won ? 1 : 0); S.pts = (S.pts || 0) + pts; S.lastDay = day; S.lastRes = res;
      S.hist = (S.hist || []).filter(function(h){return h.d !== day}).concat([{d: day, code: res.code, won: won, pts: pts, st: res.st}]).slice(-7);
      objSet(KEYMYS, S);
      var e = {name: sessName, lvl: "Y" + day, n: res.st, score: pts, ms: res.ms, ts: Date.now()};
      if (pts > 0){res.entry = e; S.lastRes = res; objSet(KEYMYS, S)}
      if (pts > 0){var loc = load(); loc.push(e); saveArr(KEY, loc.slice(-300)); if (DB_URL) postScore(e)}
    }
    mysShowEnd(false);
  }
  function mysCountdown(){
    var now = Date.now(), mid = (mysDayNo() + 1) * 864e5, nx = mid - (berlinWall(now) - now);
    nx = mid - (berlinWall(nx) - nx); /* Zeitumstellung */
    var ms = Math.max(0, nx - now);
    return _t("in ") + Math.floor(ms / 36e5) + _t(" Std. ") + Math.floor(ms % 36e5 / 6e4) + _t(" Min.");
  }
  function mysRows(list, me){
    var ol = $("mysRows"), key = "Y" + mysDayNo(); ol.innerHTML = "";
    var l = sortBoard(list.filter(function(e){return e.lvl === key})), meIdx = -1;
    if (!l.length){var d = document.createElement("li"); d.className = "empty"; d.textContent = _t("Hier ist noch niemand eingetragen."); ol.appendChild(d); return l}
    l.forEach(function(e, i){if (me && e.ts === me.ts && e.name === me.name) meIdx = i});
    function row(i){var li = rowEl(i + 1, l[i], i === meIdx); li.querySelector(".sc").textContent = l[i].score + " " + _t("P"); return li}
    l.slice(0, MAXROWS).forEach(function(e, i){ol.appendChild(row(i))});
    if (meIdx >= MAXROWS){var g = document.createElement("li"); g.className = "gap"; g.textContent = "…"; ol.appendChild(g); ol.appendChild(row(meIdx))}
    return l;
  }
  function mysPercentile(list, me){
    var key = "Y" + mysDayNo(), all = list.filter(function(e){return e.lvl === key}), box = $("mysPc");
    var others = all.filter(function(e){return !(me && e.ts === me.ts && e.name === me.name)});
    if (!me || !mys.res || !mys.res.won){box.classList.add("hidden"); return}
    box.classList.remove("hidden");
    if (others.length < 3){
      $("mysPcT").textContent = _t("Noch zu wenige Spieler heute für ein Percentil."); $("mysPcBar").innerHTML = ""; $("mysPcS").textContent = ""; return;
    }
    var less = others.filter(function(e){return e.score < me.score}).length;
    $("mysPcT").textContent = _t("Besser als ") + Math.round(100 * less / others.length) + _t(" % der Spieler heute");
    var cnt = [0, 0, 0, 0, 0]; all.forEach(function(e){if (e.n >= 1 && e.n <= 5) cnt[e.n - 1]++});
    $("mysPcBar").innerHTML = cnt.map(function(x, k){return '<i class="' + (k === me.n - 1 ? "me" : "") + '" style="flex:' + Math.max(x, .3) + '"></i>'}).join("");
    $("mysPcS").innerHTML = _t("Hinweise bis zur Lösung: ") + "1 · 2 · 3 · 4 · 5 (" + _t("du") + ": <b>" + me.n + "</b>)";
  }
  /* Ergebnis teilen: verrät nur, beim wievielten Hinweis das Land erkannt wurde, nie das Land selbst */
  function mysShareText(){
    var r = mys.res, d = new Date(mysDayNo() * 864e5), dd = d.getUTCDate(), mm = d.getUTCMonth() + 1, q = "", i;
    var dt = LANG === "en" ? d.toLocaleDateString("en-GB", {day: "numeric", month: "short", timeZone: "UTC"}) : (dd < 10 ? "0" : "") + dd + "." + (mm < 10 ? "0" : "") + mm + ".";
    for (i = 1; i <= 5; i++) q += !r.won ? "\uD83D\uDFE5" : i < r.st ? "\uD83D\uDFE8" : i === r.st ? "\uD83D\uDFE9" : "\u2B1C";
    return _t("Mystery-Land vom ") + dt + " \uD83C\uDF0D\n" + q + " " + r.pts + _t(" Punkte") + "\n" + (r.won ? _t(r.pts >= 500 ? "Schaffst du das auch?" : "Schaffst du mehr?") : _t("Schaffst du es?")) + "\nhttps://geoquizzer.de/?ref=teilen#mystery";
  }
  var mysShareTm = 0;
  function mysShareReset(){clearTimeout(mysShareTm); $("mysShareT").textContent = _t("Ergebnis teilen")}
  function mysCopy(txt){
    function done(ok){
      $("mysShareT").textContent = ok ? _t("Kopiert! Jetzt einfügen") : _t("Kopieren hat nicht geklappt");
      clearTimeout(mysShareTm); mysShareTm = setTimeout(mysShareReset, 2500);
    }
    function alt(){
      var ta = document.createElement("textarea"), ok = false; ta.value = txt; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length);
      try{ok = document.execCommand("copy")}catch(e){} document.body.removeChild(ta); done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function(){done(true)}, alt); else alt();
  }
  function mysShare(){
    if (!mys.daily || !mys.res) return;
    var txt = mysShareText(), touch = window.matchMedia && matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) navigator.share({text: txt}).catch(function(e){if (!e || e.name !== "AbortError") mysCopy(txt)});
    else mysCopy(txt);
  }
  function mysShowEnd(again){
    var t = mys.t, r = mys.res, won = !!r.won;
    mysOutline($("mysOlEnd"), $("mysOlEndP"), t.code);
    $("mysEndT").textContent = won ? _t("Geschafft!") : _t("Nicht erraten");
    $("mysEndS").textContent = mys.daily ? _t("Mystery-Land vom ") + mysDateTxt() : (won ? _t("Übungsland") : _t("Das gesuchte Land war:"));
    $("mysEndName").textContent = t.name; $("mysEndSub").textContent = t.cap + " · " + CONT[t.c] + " · " + _t("ca. ") + fmtPop(t.pop);
    $("mysEndPts").textContent = r.pts; $("mysEndPts").className = "n" + (won ? "" : " bad");
    $("mysEndL").textContent = _t("von 500 Punkten") + (won ? " · " + r.st + (r.st === 1 ? _t(" Hinweis") : _t(" Hinweise")) + " · " + r.wr + (r.wr === 1 ? _t(" Fehltipp") : _t(" Fehltipps")) : "");
    $("mysCd").textContent = mysCountdown();
    $("mysBoardBox").classList.toggle("hidden", !mys.daily); $("mysCdBox").classList.toggle("hidden", !mys.daily);
    $("mysPc").classList.add("hidden");
    $("mysAgain").classList.toggle("hidden", mys.daily);
    $("mysShare").classList.toggle("hidden", !mys.daily); mysShareReset();
    var me = mys.daily ? (r.entry || null) : null;
    if (mys.daily){
      mysRows(load(), me);
      $("mysHint").textContent = DB_URL ? _t("Bestenliste wird geladen …") : _t("Die Liste liegt auf diesem Gerät.");
      if (DB_URL) fetchBoard(function(list, online){
        if (me && online && !list.some(function(e){return e.ts === me.ts && e.name === me.name})) list.push(me);
        mysRows(list, me); mysPercentile(list, me);
        $("mysHint").textContent = online ? _t("Gemeinsame Bestenliste. Gleich viele Punkte? Dann gewinnt die schnellere Zeit.") : _t("Keine Verbindung: Es wird nur die Liste auf diesem Gerät gezeigt.");
      });
    }
    mysView("mysEnd");
  }
  function mysGuess(force){
    if (!mys.t || mys.done) return;
    var inp = tqNorm($("mysIn").value); if (!inp) return;
    if (!force && tqIsPrefix(inp)) return;
    var hit = null; FLAGS.forEach(function(f){if (!hit && tqMatch(f, inp, !force)) hit = f});
    var fb = $("mysFb");
    if (!hit){if (force){fb.textContent = _t("Dieses Land kenne ich nicht. Ist es richtig geschrieben?"); fb.className = "mqfb bad"} return}
    if (hit.code === mys.t.code){touchStreak(); $("mysIn").value = ""; mysFinish(true); return}
    $("mysIn").value = ""; $("mysSug").innerHTML = "";
    if (mys.tried[hit.code]){fb.textContent = hit.name + _t(" hast du schon probiert."); return}
    mys.tried[hit.code] = 1; mys.wrong.push(hit.name); fb.textContent = ""; mysRender();
  }
  function mysSuggest(){
    var inp = tqNorm($("mysIn").value), box = $("mysSug"); box.innerHTML = "";
    if (inp.length < 2) return;
    var n = 0;
    FLAGS.forEach(function(f){
      if (n >= 6) return;
      if (tqAliasList(f).some(function(a){return a.indexOf(inp) === 0})){
        n++; var b = document.createElement("button"); b.type = "button"; b.textContent = f.name;
        b.addEventListener("click", function(){$("mysIn").value = f.name; mysGuess(true)}); box.appendChild(b);
      }
    });
  }
  $("modeMys").addEventListener("click", mysOpen);
  $("mysBack").addEventListener("click", function(){show("home")});
  $("mysName").addEventListener("input", mysSync);
  $("mysName").addEventListener("keydown", function(e){if (e.key === "Enter" && !$("mysDaily").disabled) mysStart(true)});
  $("mysDaily").addEventListener("click", function(){mysStart(true)});
  $("mysPractice").addEventListener("click", function(){mys.daily = false; mysStart(false)});
  $("mysOpenBoard").addEventListener("click", function(){
    $("mysBoardDate").textContent = _t("Heute · ") + mysDateTxt();
    var ol = $("mysBRows"); ol.innerHTML = "";
    function fillB(list){
      ol.innerHTML = ""; var key = "Y" + mysDayNo(), l = sortBoard(list.filter(function(e){return e.lvl === key}));
      if (!l.length){var d = document.createElement("li"); d.className = "empty"; d.textContent = _t("Hier ist noch niemand eingetragen."); ol.appendChild(d); return}
      l.slice(0, MAXROWS).forEach(function(e, i){var li = rowEl(i + 1, e, false); li.querySelector(".sc").textContent = e.score + " " + _t("P"); ol.appendChild(li)});
    }
    fillB(load()); mysView("mysBoardV");
    $("mysBHint").textContent = DB_URL ? _t("Bestenliste wird geladen …") : _t("Die Liste liegt auf diesem Gerät.");
    if (DB_URL) fetchBoard(function(list, online){fillB(list); $("mysBHint").textContent = online ? _t("Gemeinsame Bestenliste. Gleich viele Punkte? Dann gewinnt die schnellere Zeit.") : _t("Keine Verbindung: Es wird nur die Liste auf diesem Gerät gezeigt.")});
  });
  $("mysBoardBack").addEventListener("click", function(){mysView("mysStart")});
  $("mysIn").addEventListener("input", function(){mysSuggest(); mysGuess(false)});
  $("mysIn").addEventListener("keydown", function(e){if (e.key === "Enter"){e.preventDefault(); mysGuess(true)}});
  $("mysOk").addEventListener("click", function(){mysGuess(true); $("mysIn").focus()});
  $("mysNext").addEventListener("click", function(){if (mys.t && !mys.done && mys.stage < 5){mys.stage++; mysRender()}});
  $("mysGive").addEventListener("click", function(){if (mys.t && !mys.done) mysFinish(false)});
  $("mysCancel").addEventListener("click", function(){mys.done = true; mysSync(); mysView("mysStart")});
  $("mysAgain").addEventListener("click", function(){mysStart(false)});
  $("mysShare").addEventListener("click", mysShare);
  $("mysMenu").addEventListener("click", function(){show("home")});

  /* ===== Statistik ===== */
  function statCard(title, rows, bar){
    var d = document.createElement("div"); d.className = "stats";
    var h = '<div class="stk">' + title + '</div>';
    if (bar != null) h += '<div class="bar green" aria-hidden="true"><div style="width:' + bar + '%"></div></div>';
    h += '<div class="stl">' + rows.map(function(r){return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'}).join("") + '</div>';
    d.innerHTML = h; return d;
  }
  function renderStat(){
    var box = $("statList"); box.innerHTML = "";
    var A = objGet(KEYA), names = {flags: _t("Flaggen-Quiz"), cap: _t("Hauptstadt-Quiz"), pop: _t("Einwohner-Quiz")};
    ["flags", "cap", "pop"].forEach(function(m){
      var el = eligFor(m), codes = {}; el.forEach(function(f){codes[f.code] = 1});
      var k = known(m).filter(function(c){return codes[c]}).length, st = statOf(m);
      var ds = defs(m), ad = ds.filter(function(d){return A[d.id]}).length;
      var wc = st.wc || {}, top = Object.keys(wc).filter(function(c){return wc[c] > 0 && byCode(c)}).sort(function(a, b){return wc[b] - wc[a]}).slice(0, 3)
        .map(function(c){return byCode(c).name + " (" + wc[c] + "×)"}).join(", ");
      var rows = [[_t("Richtig gelernt"), k + "/" + el.length], [_t("Beste Serie"), (st.best || 0) + _t(" in Folge")], [_t("Übungsrunden"), st.pr || 0], [_t("Erfolge"), ad + "/" + ds.length]];
      if (top) rows.push([_t("Oft falsch"), top]);
      box.appendChild(statCard(names[m], rows, el.length ? Math.round(k / el.length * 100) : 0));
    });
    var dd = statOf("duel"), dds = defs("duel"), dad = dds.filter(function(d){return A[d.id]}).length;
    box.appendChild(statCard(_t("Vergleichs-Quiz"), [[_t("Duelle richtig"), dd.ok || 0], [_t("Runden gespielt"), dd.rounds || 0], [_t("Beste Serie"), (dd.best || 0) + _t(" in Folge")], [_t("Erfolge"), dad + "/" + dds.length]]));
    var M = mqStats(), bests = MAPREG.map(function(r, i){return M.best[i] != null ? r[0] + " " + M.best[i] + "/10" : null}).filter(Boolean).join(", ");
    var sk = streakInfo();
    box.insertBefore(statCard(_t("Tages-Serie"), [[_t("Aktuell"), sk.n + (sk.n === 1 ? _t(" Tag") : _t(" Tage"))], [_t("Längste Serie"), sk.best + (sk.best === 1 ? _t(" Tag") : _t(" Tage"))], [_t("Heute gespielt"), sk.today ? _t("Ja") : _t("Noch nicht")]]), box.firstChild);
    var T = tqStats(), tb = MAPREG.map(function(r, i){return T.best[i] != null ? r[0] + " " + T.best[i] + "/10" : null}).filter(Boolean).join(", ");
    box.appendChild(statCard(_t("Länder-Quiz"), [[_t("Runden gespielt"), T.games || 0], [_t("Gefunden"), T.total ? Math.round(T.ok / T.total * 100) + " %" : "–"], [_t("Beste Runden"), tb || "–"]]));
    var K = kqStats(), kbs = Object.keys(K.best).map(function(x){return K.best[x]}), kb = kbs.length ? Math.max.apply(null, kbs) + "/500" : "–";
    var MY = mysStats();
    box.appendChild(statCard(_t("Mystery-Land"), [[_t("Tage gespielt"), MY.games || 0], [_t("Gelöst"), MY.solved || 0], [_t("Schnitt pro Tag"), MY.games ? Math.round(MY.pts / MY.games) + "/500" : "–"]]));
    var RG = rgStats(), rgb = Object.keys(RG.best).map(function(x){return RG.best[x]});
    box.appendChild(statCard(_t("Länder-Ranking"), [[_t("Spiele gespielt"), RG.games || 0], [_t("Schnitt pro Spiel"), RG.games ? Math.round(RG.pts / RG.games) + "/" + RGMAX : "–"], [_t("Beste Runde"), rgb.length ? Math.max.apply(null, rgb) + "/" + RGMAX : "–"]]));
    box.appendChild(statCard(_t("Länder-Kette"), [[_t("Runden gespielt"), K.games || 0], [_t("Schnitt pro Kette"), K.chains ? Math.round(K.pts / K.chains) + "/100" : "–"], [_t("Beste Runde"), kb]]));
    box.appendChild(statCard(_t("Karten-Quiz"), [[_t("Runden gespielt"), M.games || 0], [_t("Trefferquote"), M.total ? Math.round(M.ok / M.total * 100) + " %" : "–"], [_t("Beste Runden"), bests || "–"]]));
  }
  $("openStat").addEventListener("click", function(){renderStat(); show("statScreen")});
  $("statBack").addEventListener("click", function(){show("home")});

  $("achFlags").addEventListener("click", function(){setAchMode("flags")});
  $("achCap").addEventListener("click", function(){setAchMode("cap")});
  $("achPop").addEventListener("click", function(){setAchMode("pop")});
  $("achDuel").addEventListener("click", function(){setAchMode("duel")});
  checkProgress("flags", true); checkProgress("cap", true); checkProgress("pop", true); checkProgress("duel", true);
  syncAchBtn();

  (function(){
    var svg = $("tqIcon"), NS = "http://www.w3.org/2000/svg", mark = {fr: 1, de: 1, it: 1};
    FLAGS.forEach(function(f){
      if ((f.c !== "eu" && f.code !== "tr") || !MAPD.paths[f.code]) return;
      var p = document.createElementNS(NS, "path"); p.setAttribute("d", MAPD.paths[f.code]);
      p.setAttribute("fill", "#14213D"); p.setAttribute("fill-opacity", mark[f.code] ? "1" : ".16");
      p.setAttribute("style", "stroke:var(--blue-soft);stroke-width:.8px"); svg.appendChild(p);
    });
  })();
  /* Einstellungen & Sprache */
  function setLang(l){
    try{localStorage.setItem("flaggen-lang", l)}catch(e){}
    location.reload();
  }
  $("langDe").setAttribute("aria-pressed", String(LANG === "de")); $("langEn").setAttribute("aria-pressed", String(LANG === "en"));
  $("langDe").addEventListener("click", function(){if (LANG !== "de") setLang("de")});
  $("langEn").addEventListener("click", function(){if (LANG !== "en") setLang("en")});
  function setUnits(imp){
    IMP = imp; try{localStorage.setItem("flaggen-units", imp ? "imp" : "met")}catch(e){}
    $("unMet").setAttribute("aria-pressed", String(!imp)); $("unImp").setAttribute("aria-pressed", String(imp));
  }
  setUnits(IMP);
  $("unMet").addEventListener("click", function(){setUnits(false)});
  $("unImp").addEventListener("click", function(){setUnits(true)});
  $("openSettings").addEventListener("click", function(){show("settingsScreen")});
  $("setBack").addEventListener("click", function(){show("home")});
  if (LANG === "en"){
    (function(){
      var w = document.createTreeWalker(document.querySelector(".app"), NodeFilter.SHOW_TEXT, null), n, list = [];
      while ((n = w.nextNode())) list.push(n);
      list.forEach(function(n){
        var t = n.nodeValue, k = t.trim();
        if (k && Object.prototype.hasOwnProperty.call(EN, k)) n.nodeValue = t.replace(k, EN[k]);
      });
      document.querySelectorAll("[aria-label],[placeholder],[title]").forEach(function(e){
        ["aria-label", "placeholder", "title"].forEach(function(a){
          var v = e.getAttribute(a); if (v && Object.prototype.hasOwnProperty.call(EN, v)) e.setAttribute(a, EN[v]);
        });
      });
      document.title = "Geo Quiz – Learn flags, capitals & countries";
      var md = document.querySelector('meta[name=description]'); if (md) md.setAttribute("content", "Free geography quiz in your browser: flags, capitals, countries on the map, country duel and the daily Mystery Country. No sign-up, works on mobile.");
    })();
  }
  /* Flaggen-Grafiken kommen als eigene Datei nach: Kacheln, die sie brauchen, warten kurz, falls sie noch fehlen. */
  ["quickGo", "modeFlags", "modeCap", "modePop", "modeDuel", "modeMys"].forEach(function(id){
    var el = $(id);
    el.addEventListener("click", function(e){
      if (typeof GEO_SVG !== "undefined") return;
      e.stopImmediatePropagation(); e.preventDefault();
      el.style.opacity = ".6";
      document.addEventListener("flagsvg", function(){el.style.opacity = ""; el.click()}, {once: true});
    }, true);
  });
  $("name").value = sessName; syncNext(); syncStats(); syncHome();
  /* Direktlinks von den Lernseiten: index.html#flaggen usw. */
  (function(){
    var m = {sofort: "quickGo", flaggen: "modeFlags", hauptstaedte: "modeCap", einwohner: "modePop", duell: "modeDuel", karte: "modeMap", laender: "modeTq", kette: "modeKq", rangliste: "modeRg", mystery: "modeMys"};
    var h = (location.hash || "").slice(1), el = m[h] && $(m[h]);
    if (el){try{history.replaceState(null, "", location.pathname + location.search)}catch(e){} el.click()}
  })();
  histInit();
})();
