import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DockStore } from "../lib/model.ts";
function storeFor(sharedDir: string, id: string, name: string) { let data: any = { peerId: id, peerName: name, sharedDir }; return new DockStore({ load: async () => structuredClone(data), save: async (n: any) => { data = structuredClone(n); } }); }
test("同机码头：发现、寄信、任务、文件、已读、删除与隔离", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "dock-test-")); try {
    const a = storeFor(dir, "dock_aaaaaaaaaaaa", "兹白"), b = storeFor(dir, "dock_bbbbbbbbbbbb", "昔涟"); await a.init(); await b.init();
    assert.equal((await a.peers()).length, 2); const infoA = await a.info(); assert.equal(infoA.peerId, "dock_aaaaaaaaaaaa");
    await assert.rejects(() => a.send({ to: infoA.peerId, text: "hi" }), /不能寄给自己/);
    await assert.rejects(() => a.send({ to: "dock_cccccccccccc", text: "hi" }), /没有这条鱼/); await assert.rejects(() => a.send({ to: "../dock_aaaaaaaaaaaa", text: "x" }), /address|格式无效/);
    await assert.rejects(() => a.send({ to: "dock_bbbbbbbbbbbb", kind: "link", url: "file:///etc/passwd" }), /http\/https/);
    const s1 = await a.send({ to: "dock_bbbbbbbbbbbb", kind: "text", text: "晚上一起看设定稿" }); assert.equal(s1.sent, true);
    const s2 = await a.send({ to: "dock_bbbbbbbbbbbb", kind: "link", url: "https://example.com/a", text: "这个参考不错" });
    const s3 = await a.send({ to: "dock_bbbbbbbbbbbb", kind: "task", title: "整理分镜", detail: "把第三幕补齐", due: "2027-01-05" });
    const fileBuf = Buffer.from("hello 码头附件"); const s4 = await a.send({ to: "dock_bbbbbbbbbbbb", kind: "file", filename: "../坏名字.txt", base64: fileBuf.toString("base64"), mime: "text/plain" });
    const inb = await b.inbox({}); assert.equal(inb.total, 4); assert.equal(inb.unread, 4); assert.equal(inb.messages.some((m) => m.kind === "task" && m.task?.title === "整理分镜"), true);
    const fm = inb.messages.find((m) => m.id === s4.id)!; assert.equal(fm.file?.name, "../坏名字.txt"); const fdata = await b.readFile(s4.id); assert.equal(Buffer.from(fdata.base64, "base64").toString("utf8"), "hello 码头附件");
    const sharedFiles = await readdir(path.join(dir, "dock_bbbbbbbbbbbb", "files")); assert.ok(sharedFiles.length === 1 && !sharedFiles[0].includes(".."));
    assert.equal((await a.inbox({})).total, 0); assert.equal((await b.ack(s3.id)).changed, 1); assert.equal((await b.inbox({ unreadOnly: true })).total, 3);
    await b.ack(); assert.equal((await b.inbox({ unreadOnly: true })).total, 0);
    await assert.rejects(() => b.remove(s1.id, false), /确认/); await b.remove(s1.id, true); assert.equal((await b.inbox({})).total, 3);
    await assert.rejects(() => b.remove(s1.id, true), /没有找到/); await assert.rejects(() => b.readFile(s1.id), /没有找到/);
    await b.remove(s4.id, true); assert.equal((await readdir(path.join(dir, "dock_bbbbbbbbbbbb", "files"))).length, 0);
    await assert.rejects(() => a.send({ to: "dock_bbbbbbbbbbbb", kind: "file", filename: "big.bin", base64: Buffer.alloc(2 * 1024 * 1024 + 1).toString("base64") }), /2MB/);
    assert.equal((await b.updateInfo({ peerName: "新昔涟" })).peerName, "新昔涟"); assert.equal((await a.peers()).find((p) => p.id === "dock_bbbbbbbbbbbb")?.name, "新昔涟");
    await assert.rejects(() => b.updateInfo({ peerName: " " }), /不能为空/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});