(() => {
  const API = "/plugins/dock/api/"; const $ = (id) => document.getElementById(id);
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = String(x); return n; };
  const msg = (n, s) => { n.textContent = s; n.hidden = !s; };
  const state = { self: null, peers: [], file: null };
  async function api(p, b) { const r = await fetch(API + p, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b || {}) }); const d = await r.json().catch(() => null); if (!r.ok || !d?.ok) throw new Error(d?.message || "操作失败"); return d; }
  function renderExtra() {
    const kind = $("kind").value, box = $("kindExtra"); box.replaceChildren();
    const field = (label, id, type = "text", ph = "") => { const w = el("div", "wl-field"); const l = el("label", "wl-label", label); l.htmlFor = id; const i = el("input", "wl-input"); i.id = id; i.type = type; i.placeholder = ph; w.append(l, i); return { w, i }; };
    if (kind === "link") { const f = field("链接地址", "linkUrl", "url", "https://…"); box.append(f.w); }
    else if (kind === "task") { const a = field("任务标题", "taskTitle", "text", "请对方帮忙看看…"); const b = field("截止日期（可选）", "taskDue", "date"); box.append(a.w, b.w); }
    else if (kind === "file") { const f = field("文件", "dockFile", "file"); f.i.accept = "*/*"; f.i.addEventListener("change", () => { const file = f.i.files?.[0] || null; state.file = file; const tip = document.getElementById("fileTip"); if (tip) tip.textContent = file ? file.name + " · " + Math.round(file.size / 1024) + " KB" : "未选择文件（最大 2MB）"; }); const w = f.w; const tip = el("p", "wl-hint", "未选择文件（最大 2MB）"); tip.id = "fileTip"; w.append(tip); box.append(w); }
  }
  function renderInbox(messages) {
    const box = $("inbox"); box.replaceChildren(); if (!messages.length) { box.append(el("p", "dock-empty", "信箱里还没有信。")); return; }
    for (const m of messages) {
      const row = el("article", "dock-item" + (m.read ? "" : " unread")); const top = el("div", "dock-top");
      const title = m.kind === "task" ? "任务：" + (m.task?.title || m.text) : m.kind === "file" ? "文件：" + (m.file?.name || m.text) : m.kind === "link" ? "链接" : "文字消息";
      top.append(el("div", "dock-title", title)); const acts = el("div", "dock-msg-actions");
      if (m.kind === "link" && typeof m.url === "string" && /^https?:\/\//i.test(m.url)) { const a = el("a", "wl-btn wl-btn-ghost", "打开链接"); a.href = m.url; a.target = "_blank"; a.rel = "noopener noreferrer"; acts.append(a); }
      if (m.kind === "file") { const fb = el("button", "wl-btn wl-btn-ghost", "下载文件"); fb.type = "button"; fb.addEventListener("click", async () => { try { msg($("error"), ""); const d = await api("read_file", { id: m.id }); const bin = atob(d.base64); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); const blob = new Blob([arr], { type: d.file.mime || "application/octet-stream" }); const u = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = u; a.download = d.file.name || "dock-file"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); } catch (e) { msg($("error"), e.message); } }); acts.append(fb); }
      if (!m.read) { const rb = el("button", "wl-btn wl-btn-ghost", "标为已读"); rb.type = "button"; rb.addEventListener("click", async () => { try { await api("ack", { id: m.id }); await load(); } catch (e) { msg($("error"), e.message); } }); acts.append(rb); }
      const db = el("button", "wl-btn wl-btn-ghost", "删除"); db.type = "button"; db.addEventListener("click", async () => { if (!window.confirm("删除这封信" + (m.file ? "及附件" : "") + "？")) return; try { await api("remove", { id: m.id, confirm: true }); await load(); msg($("notice"), "已删除。"); } catch (e) { msg($("error"), e.message); } }); acts.append(db);
      top.append(acts); row.append(top); if (m.text && m.text !== m.url) row.append(el("div", "dock-text", m.text));
      if (m.task) { const d = m.task.detail ? "\n" + m.task.detail : ""; row.append(el("div", "dock-text", "任务说明：" + (m.task.detail || "（无）") + (m.task.due ? "\n截止：" + m.task.due : ""))); (void d); }
      row.append(el("div", "dock-meta", "来自 " + (m.fromName || "一条鱼") + " · " + m.from + " · " + new Date(m.createdAt).toLocaleString("zh-CN") + (m.file ? " · " + m.file.size + " 字节" : ""))); box.append(row);
    }
  }
  async function load() {
    try { msg($("error"), ""); const d = await api("state", {}); state.self = d.self; state.peers = d.peers; $("badge").textContent = d.unread + " 封未读"; $("selfName").textContent = d.self.peerName; $("selfId").textContent = d.self.peerId; $("selfDir").textContent = "共享信箱：" + d.self.sharedDir; if (document.activeElement !== $("nameInput")) $("nameInput").value = d.self.peerName;
      const sel = $("to"); const prev = sel.value; sel.replaceChildren(); const others = d.peers.filter((p) => !p.self); sel.append(new Option(others.length ? "选择一条鱼…" : "码头上暂时只有你一条鱼", "")); for (const p of others) sel.append(new Option(p.name + "（" + p.id + "）", p.id)); if (others.some((p) => p.id === prev)) sel.value = prev;
      renderInbox(d.inbox.messages || []);
    } catch (e) { msg($("error"), e.message || "加载失败。"); }
  }
  function fileBase64(file) { return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result || "").replace(/^data:[^,]*,/, "")); r.onerror = () => reject(new Error("读取文件失败。")); r.readAsDataURL(file); }); }
  $("kind").addEventListener("change", renderExtra); renderExtra();
  $("nameBtn").addEventListener("click", async () => { try { msg($("error"), ""); await api("name", { peerName: $("nameInput").value.trim() }); await load(); msg($("notice"), "码头名字已更新。"); } catch (e) { msg($("error"), e.message); } });
  $("sendBtn").addEventListener("click", async () => {
    try { msg($("error"), ""); msg($("notice"), ""); const to = $("to").value; if (!to) throw new Error("请先选择收件鱼。"); const kind = $("kind").value; const payload = { to, kind, text: $("text").value.trim() };
    if (kind === "link") { payload.url = $("linkUrl")?.value.trim() || ""; }
    if (kind === "task") { payload.title = $("taskTitle")?.value.trim() || ""; payload.detail = payload.text; payload.due = $("taskDue")?.value || ""; }
    if (kind === "file") { if (!state.file) throw new Error("请选择要寄的文件。"); if (state.file.size > 2 * 1024 * 1024) throw new Error("单个文件最大 2MB。"); payload.filename = state.file.name; payload.mime = state.file.type || "application/octet-stream"; payload.base64 = await fileBase64(state.file); }
    const d = await api("send", payload); $("text").value = ""; state.file = null; renderExtra(); await load(); msg($("notice"), "已寄给 " + d.toName + "。"); } catch (e) { msg($("error"), e.message || "寄送失败。"); }
  });
  $("readAllBtn").addEventListener("click", async () => { try { await api("ack", {}); await load(); msg($("notice"), "全部标为已读。"); } catch (e) { msg($("error"), e.message); } });
  $("unreadOnly").addEventListener("change", load);
  load();
})();