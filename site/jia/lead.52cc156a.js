// 洽詢表單(首頁與洽詢頁共用):送到 POST /v1/leads。網址帶 ?ref= 會一起送(推薦來源)。欄位規則以 backend/src/leads.ts 為準。
(function () {
  var form = document.getElementById("lead-form");
  if (!form) return;
  var btn = form.querySelector('button[type="submit"]');
  var out = document.getElementById("lead-result");
  var label = btn.textContent;
  var WAIT_MS = 15000;
  var UNSURE = "等不到回應，不確定有沒有送到。你填的內容還在，請再按一次送出，內容沒改就不會重複。";
  // 防重複編號:同一次開啟都用同一個,斷線後原樣再送,後端只存一筆(I-373)
  var key = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (n) { return n.toString(16).padStart(2, "0"); }).join("");
  var ref = new URLSearchParams(location.search).get("ref") || "";
  if (/^[A-Za-z0-9_.:-]{1,64}$/.test(ref)) form.elements.ref.value = ref;

  // 場地說明旁的「洽詢」連結:先幫忙選好場地類型
  document.querySelectorAll("a[data-kind]").forEach(function (a) {
    a.addEventListener("click", function () { form.elements.kind.value = a.dataset.kind; mark("kind", ""); });
  });

  function v(name) { return form.elements[name].value.trim(); }
  function doors() { return v("doors").normalize("NFKC"); } // 中文輸入法常打出全形數字
  function mark(name, msg) {
    var e = document.getElementById("err-" + name);
    e.textContent = msg;
    e.hidden = !msg;
    if (msg) form.elements[name].setAttribute("aria-invalid", "true"); else form.elements[name].removeAttribute("aria-invalid");
  }
  var RULES = {
    kind: function () { return v("kind") ? "" : "請選一種場地"; },
    doors: function () { var d = doors(); return !d ? "請填幾扇門" : /^\d+$/.test(d) && +d >= 1 && +d <= 9999 ? "" : "請填 1 到 9999 的整數"; },
    name: function () { return v("name") ? "" : "請填怎麼稱呼你"; },
    contact: function () { return v("contact") ? "" : "請留一個找得到你的方式"; },
  };
  Object.keys(RULES).forEach(function (n) {
    var clear = function () { if (form.elements[n].hasAttribute("aria-invalid")) mark(n, RULES[n]()); };
    form.elements[n].addEventListener("input", clear);
    form.elements[n].addEventListener("change", clear);
  });
  function focusBad(names) {
    var more = form.querySelector(".more");
    var el = form.elements[names[0]];
    if (more.contains(el)) more.open = true;
    el.focus();
  }
  function fail(msg) {
    out.className = "result is-err";
    out.textContent = msg;
    out.hidden = false;
    out.focus();
  }
  function success(contact) {
    form.hidden = true;
    out.className = "result is-ok";
    out.textContent = "";
    var h = document.createElement("h3"); h.textContent = "已收到你的洽詢";
    var p = document.createElement("p"); p.textContent = "我們會用你留的「" + contact + "」跟你聯絡，說明做法與報價。";
    var q = document.createElement("p"); q.textContent = "聯絡方式寫錯了？重新整理這一頁，再送一次就好。";
    out.append(h, p, q);
    out.hidden = false;
    out.focus();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    out.hidden = true;
    var bad = Object.keys(RULES).filter(function (n) { var m = RULES[n](); mark(n, m); return m; });
    if (bad.length) return focusBad(bad);
    // 設計預覽:填完只告訴你沒有送出,不連任何系統
    out.className = "result is-ok"; out.textContent = "這是設計預覽，表單沒有送出，也沒有留下你填的內容。"; out.hidden = false; out.focus(); return;
    var body = {
      name: v("name"), kind: v("kind"), doors: +doors(), contact: v("contact"), city: v("city"),
      hw: form.elements.hw.checked, memo: v("memo"), ref: v("ref"), page: location.pathname, website: v("website"), key: key,
    };
    btn.disabled = true;
    btn.textContent = "送出中…";
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, WAIT_MS);
    fetch("/v1/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "omit", signal: ctl.signal })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, details: (j.error && j.error.details) || {} }; }); })
      .then(function (x) {
        if (x.status === 201) return success(body.contact);
        if (x.status === 429) return fail("短時間內送出太多次。請" + (x.details.retryAfterSec ? "過 " + Math.max(1, Math.ceil(x.details.retryAfterSec / 60)) + " 分鐘" : "晚一點") + "再按一次送出，你填的內容還在。");
        if (x.status === 413) return fail("內容太長，沒有送出。請把補充說明縮短再送一次。");
        if (x.status === 422) {
          var names = (x.details.issues || []).map(function (i) { return i.path; }).filter(function (n) { return document.getElementById("err-" + n); });
          names.forEach(function (n) { mark(n, "這一格沒通過檢查，請改短或重填"); });
          if (names.length) return focusBad(names);
          return fail("有欄位沒通過檢查，沒有送出。請檢查後再送一次。");
        }
        if (x.status === 502 || x.status === 504) return fail(UNSURE); // 後端可能已經寫入,只是回應斷在半路
        fail("我們的系統出了問題，沒有收到。你填的內容還在，請過幾分鐘再按一次送出。");
      })
      .catch(function () {
        fail(navigator.onLine === false
          ? "你的裝置沒有連上網路，沒有送出。連上後再按一次送出，你填的內容還在。"
          : UNSURE);
      })
      .finally(function () { clearTimeout(timer); btn.disabled = false; btn.textContent = label; });
  });

  // 按鈕在 html 裡預設停用:這支程式沒載到時按不了,不會跳去一頁程式錯誤
  document.getElementById("lead-wait").hidden = true;
  btn.disabled = false;
})();
