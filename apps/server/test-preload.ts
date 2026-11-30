// 测试预加载：把 YINIAN 全局存储重定向到临时目录，避免污染真实 ~/.yinian。
// 仅在 `bun test` 时由 bunfig.toml [test] preload 加载，不影响 `bun run dev`。
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

const tempHome = path.join(os.tmpdir(), `yinian-test-${process.pid}`);
process.env.YINIAN_HOME_DIR = tempHome;
fs.mkdirSync(tempHome, { recursive: true });
fs.mkdirSync(path.join(tempHome, "chats", "incubating"), {
  recursive: true,
});

process.on("exit", () => {
  try {
    fs.rmSync(tempHome, { recursive: true, force: true });
  } catch {
    // 忽略清理失败
  }
});
