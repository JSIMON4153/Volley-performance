/* Volley-étude, version web.
   Remplace les services de Claude par Supabase : connexion par lien courriel, base de données
   en temps réel avec les mêmes règles d'accès. L'app (index.html) ne change presque pas. */
window.VE_WEB = true;
(function () {
  const C = window.VE_CONFIG || {};
  const READY = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase);
  const sb = READY ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
  }) : null;
  window.VE_SB = sb;

  const RANK = { pending: -1, interact: 1, admin: 2, owner: 3 };
  let me = null; // {id, email, level}
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Écrans d'entrée ---------- */
  const CSS = `.vew{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#12355b;padding:20px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.vew .box{background:#fff;color:#10202f;border-radius:18px;padding:28px;max-width:420px;width:100%;box-shadow:0 20px 50px #0005}
.vew h1{margin:0 0 6px;font-size:26px;color:#12355b}.vew p{margin:8px 0;line-height:1.45;color:#3b4a5a}
.vew input{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:12px 14px;border:1.5px solid #c6d1dc;border-radius:10px;margin:10px 0}
.vew button{width:100%;font:inherit;font-weight:700;font-size:17px;padding:13px;border:0;border-radius:10px;background:#f5c400;color:#10202f;cursor:pointer}
.vew button.l{background:none;color:#12355b;text-decoration:underline;font-weight:500;padding:8px}
.vew .ok{background:#e7f5ec;color:#14532d;padding:12px;border-radius:10px}.vew .er{background:#fde8e6;color:#8a1c12;padding:12px;border-radius:10px}
.vew .ball{width:54px;height:54px;margin-bottom:8px}
.vec{position:fixed;inset:0;z-index:9998;background:#0008;display:grid;place-items:center;padding:16px}
.vec .box{background:#fff;color:#10202f;border-radius:16px;padding:20px;max-width:640px;width:100%;max-height:85vh;overflow:auto;font-family:inherit}
.vec table{width:100%;border-collapse:collapse}.vec td{padding:8px 4px;border-bottom:1px solid #e3e8ee;vertical-align:middle}
.vec select{font:inherit;padding:6px}.vec .t{display:flex;justify-content:space-between;align-items:center;gap:10px}
.vec button{font:inherit;padding:8px 12px;border-radius:8px;border:1px solid #c6d1dc;background:#fff;cursor:pointer}
.vec .y{background:#f5c400;border-color:#f5c400;font-weight:700}`;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  const BALL = `<svg class="ball" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="#f5c400" stroke="#12355b" stroke-width="4"/><path d="M32 3c-6 12-6 26 0 29s20 6 28 0M8 16c10 2 20 9 24 16M10 50c8-8 16-14 22-18" fill="none" stroke="#12355b" stroke-width="3.5"/></svg>`;

  function screen(html) {
    let el = document.getElementById("vew");
    if (!el) { el = document.createElement("div"); el.id = "vew"; el.className = "vew"; document.body.appendChild(el); }
    el.innerHTML = `<div class="box">${BALL}${html}</div>`;
    return el;
  }

  function loginScreen(msg) {
    const el = screen(`<h1>Volley-étude</h1><p>Entre ton adresse courriel. Tu recevras un lien pour entrer, sans mot de passe.</p>
      <form id="vewF"><input type="email" id="vewE" required autocomplete="email" placeholder="ton.courriel@exemple.com" aria-label="Adresse courriel">
      <button>Recevoir mon lien</button></form>${msg ? `<p class="er">${esc(msg)}</p>` : ""}
      <p style="font-size:14px">Sur ton cellulaire, ouvre le lien reçu sur le même appareil.</p>`);
    el.querySelector("#vewF").onsubmit = async ev => {
      ev.preventDefault();
      const email = el.querySelector("#vewE").value.trim(); const b = el.querySelector("button"); b.disabled = true; b.textContent = "Envoi…";
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) { loginScreen(/rate|limit|seconds/i.test(error.message) ? "Trop de demandes. Attends une minute et réessaie." : "Envoi impossible : " + error.message); return; }
      screen(`<h1>Vérifie tes courriels</h1><p class="ok">Un lien a été envoyé à <b>${esc(email)}</b>. Ouvre-le pour entrer.</p>
        <p style="font-size:14px">Rien reçu après 2 minutes? Regarde dans les courriels indésirables.</p><button class="l" id="vewB">Changer d'adresse</button>`)
        .querySelector("#vewB").onclick = () => loginScreen();
    };
  }

  function pendingScreen() {
    const el = screen(`<h1>Presque prêt!</h1><p class="ok">Ton compte <b>${esc(me.email)}</b> est créé.</p>
      <p>Ton entraîneur doit maintenant l'approuver. Reviens dans quelques minutes.</p>
      <button id="vewR">Vérifier de nouveau</button><button class="l" id="vewO">Me déconnecter</button>`);
    el.querySelector("#vewR").onclick = () => location.reload();
    el.querySelector("#vewO").onclick = async () => { await sb.auth.signOut(); location.reload(); };
  }

  function notConfigured() {
    screen(`<h1>Volley-étude</h1><p class="er">Le site n'est pas encore relié à sa base de données.</p><p>Il faut remplir <b>config.js</b> (voir LISEZMOI.md).</p>`);
  }

  /* ---------- Session ---------- */
  const ready = (async () => {
    await new Promise(r => document.readyState !== "loading" ? r() : document.addEventListener("DOMContentLoaded", r));
    if (!READY) { notConfigured(); return new Promise(() => {}); }
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { loginScreen(); return new Promise(() => {}); }
    const uid = session.user.id;
    let m = null;
    for (let i = 0; i < 5 && !m; i++) { const r = await sb.from("members").select("user_id,email,level").eq("user_id", uid).maybeSingle(); m = r.data; if (!m) await new Promise(r => setTimeout(r, 600)); }
    me = { id: uid, email: session.user.email || "", level: m?.level || "pending" };
    if (RANK[me.level] < 1) { pendingScreen(); return new Promise(() => {}); }
    sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") location.reload(); });
    return me;
  })();

  /* ---------- Base de données (même forme que celle de Claude) ---------- */
  const split = p => { const i = p.indexOf("/"); return [p.slice(0, i), p.slice(i + 1)]; };
  async function listColl(c) {
    const out = []; const N = 1000;
    for (let from = 0; ; from += N) {
      const { data, error } = await sb.from("docs").select("doc_id,data").eq("coll", c).range(from, from + N - 1);
      if (error) throw error; out.push(...data); if (data.length < N) break;
    }
    return out;
  }
  const chans = {};
  function watch(key, filter, onChange) {
    let t = 0; const fire = () => { clearTimeout(t); t = setTimeout(onChange, 120); };
    const ch = sb.channel("ve-" + key + "-" + Math.random().toString(36).slice(2, 7))
      .on("postgres_changes", { event: "*", schema: "public", table: "docs", filter }, fire)
      .subscribe(s => { if (s === "SUBSCRIBED") fire(); });
    const iv = setInterval(() => { if (!document.hidden) fire(); }, 60000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) fire(); });
    chans[key] = ch;
    return () => { clearInterval(iv); sb.removeChannel(ch); };
  }
  const snapDoc = row => ({ exists: !!row, data: () => row ? row.data : undefined });

  const db = {
    collection(c) {
      return {
        onSnapshot(cb, err) {
          let first = true;
          const load = async () => {
            try { const rows = await listColl(c); cb({ docs: rows.map(r => ({ id: r.doc_id, data: () => r.data })) }); }
            catch (e) { if (first && err) err(e); } finally { first = false; }
          };
          load();
          return watch("c-" + c, "coll=eq." + c, load);
        }
      };
    },
    doc(p) {
      const [c, id] = split(p);
      return {
        async get() { const { data, error } = await sb.from("docs").select("data").eq("path", p).maybeSingle(); if (error) throw error; return snapDoc(data); },
        async set(o) {
          const { error } = await sb.from("docs").upsert({ path: p, coll: c, doc_id: id, data: JSON.parse(JSON.stringify(o ?? {})), updated_at: new Date().toISOString() });
          if (error) throw new Error(/row-level|policy/i.test(error.message) ? "accès refusé" : error.message);
        },
        async delete() { const { error } = await sb.from("docs").delete().eq("path", p); if (error) throw error; },
        onSnapshot(cb) {
          const load = async () => { try { cb(await this.get()); } catch (e) {} };
          load(); return watch("d-" + p, "path=eq." + p, load);
        }
      };
    }
  };

  const user = {
    canEdit: async () => RANK[me.level] >= 2,
    isOwner: async () => me.level === "owner",
    id: async () => me.id,
    profiles: async () => ({})
  };

  /* Installer comme une app (Chrome, Edge, Android) */
  let bip = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); bip = e; });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  const desk = { install: {
    state: async () => matchMedia("(display-mode: standalone)").matches ? "installed" : bip ? "available" : "unavailable",
    request: async () => { if (!bip) return; bip.prompt(); await bip.userChoice; bip = null; }
  } };

  window.claude = {
    use: async n => {
      await ready;
      if (n === "db") return db;
      if (n === "user") return user;
      if (n === "desktop") return desk;
      return null; // assistant IA et photos : pas offerts dans la version web
    }
  };

  /* ---------- Comptes (personnel) ---------- */
  async function loadMembers() { const { data } = await sb.from("members").select("user_id,email,level,created_at").order("created_at"); return data || []; }
  const LBL = { pending: "En attente", interact: "Élève", admin: "Personnel", owner: "Propriétaire" };
  async function openAccounts() {
    let box = document.getElementById("vec"); if (!box) { box = document.createElement("div"); box.id = "vec"; box.className = "vec"; document.body.appendChild(box); }
    const l = await loadMembers(); const isO = me.level === "owner";
    const pend = l.filter(x => x.level === "pending");
    box.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-labelledby="vecT"><div class="t"><h3 id="vecT" style="margin:0">Comptes</h3><button id="vecX">Fermer</button></div>
      <p>Chaque personne entre avec son courriel. Les nouveaux comptes attendent ton approbation. <b>Élève</b> : voit ses choses. <b>Personnel</b> : peut tout gérer.</p>
      ${pend.length ? `<p><button class="y" id="vecAll">${pend.length > 1 ? `Approuver les ${pend.length} comptes en attente` : "Approuver le compte en attente"}</button></p>` : ""}
      <table>${l.map(x => `<tr><td>${esc(x.email)}${x.user_id === me.id ? " (toi)" : ""}</td><td>${x.user_id === me.id || (x.level === "owner" && !isO) ? esc(LBL[x.level]) :
        `<select data-u="${x.user_id}" aria-label="Accès de ${esc(x.email)}">${["pending", "interact", "admin", ...(isO ? ["owner"] : [])].map(v => `<option value="${v}" ${v === x.level ? "selected" : ""}>${LBL[v]}</option>`).join("")}<option value="remove">Retirer le compte</option></select>`}</td></tr>`).join("")}</table>
      <p id="vecM" role="status"></p><p style="margin-bottom:0"><button id="vecO">Me déconnecter</button></p></div>`;
    const msg = t => box.querySelector("#vecM").textContent = t;
    box.querySelector("#vecX").onclick = () => box.remove();
    box.onclick = e => { if (e.target === box) box.remove(); };
    box.querySelector("#vecO").onclick = async () => { await sb.auth.signOut(); location.reload(); };
    box.querySelector("#vecAll")?.addEventListener("click", async () => { for (const x of pend) await sb.rpc("set_level", { uid: x.user_id, lvl: "interact" }); openAccounts(); });
    box.querySelectorAll("select[data-u]").forEach(s => s.onchange = async () => {
      if (s.value === "remove" && !confirm("Retirer ce compte? La personne ne pourra plus entrer.")) { openAccounts(); return; }
      const { error } = await sb.rpc("set_level", { uid: s.dataset.u, lvl: s.value });
      if (error) msg("Refusé : " + error.message); else openAccounts();
    });
    updBadge();
  }
  let pendN = 0;
  async function updBadge() { if (RANK[me?.level] < 2) return; const { count } = await sb.from("members").select("user_id", { count: "exact", head: true }).eq("level", "pending"); pendN = count || 0; placeBtn(); }
  function placeBtn() {
    const who = document.getElementById("who"); if (!who || !me) return;
    let b = document.getElementById("veAcc");
    if (!b) {
      b = document.createElement("button"); b.id = "veAcc"; b.className = "btn g s"; b.style.cssText = "color:#fff;border-color:#ffffff55";
      b.onclick = () => RANK[me.level] >= 2 ? openAccounts() : (confirm("Te déconnecter?") && sb.auth.signOut().then(() => location.reload()));
    }
    const t = RANK[me.level] >= 2 ? `Comptes${pendN ? ` (${pendN})` : ""}` : "Déconnexion";
    if (b.textContent !== t) b.textContent = t;
    if (b.parentNode !== who) who.prepend(b);
  }
  ready.then(() => {
    new MutationObserver(() => placeBtn()).observe(document.body, { childList: true, subtree: true });
    placeBtn(); updBadge(); setInterval(updBadge, 120000);
  });
})();
