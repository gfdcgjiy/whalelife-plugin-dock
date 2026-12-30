# 鱼塘码头 dock

同机多条 WhaleLife 实例之间显式寄送文字、链接、任务和文件的共享信箱：每个实例有 dock_ 开头的 address，消息落在本机共享目录（默认 C:\dafeiyu\tide\dock，或插件数据里配置的绝对路径）的按实例分目录 inbox/files 中。只支持同机，不联网、不自动同步记忆、不影响各实例数据隔离；文件最大 2MB，信箱最多 300 封。工具：dock_who / dock_send / dock_inbox / dock_ack / dock_remove；页面 /plugins/dock/。

## 安装与使用

把发行包 .wlpkg.gz 通过 WhaleLife 控制台的插件管理安装并启用，打开左侧导航里的「鱼塘码头」页面即可。本插件只使用 WhaleLife 公开契约（ctx.tools / ctx.web / ctx.config），不直接读写主干或其他插件数据。

## 测试

单元测试位于 tests/，使用：

```powershell
& 'C:\dafeiyu\tools\node24\node.exe' --test tests\model.test.ts
```

