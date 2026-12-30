# 发行文件 · NinthNight-R17.html

`NinthNight-R17.html` 是《第九夜》R17「九夜回响」的完整离线单文件发行版。

- **大小**：471,134,023 字节（约 471 MB）
- **SHA-256**：`235a03d640d32d0e4232bf3d96493c491e4b9f339d52de5941fe68f13037222b`
- **下载**：[GitHub Releases · v17.0.0-r17](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v17.0.0-r17)
- **在线游玩**：[GitHub Pages 体验页](https://nurburgring-zhang.github.io/ninth-night/) · [直接进入游戏](https://nurburgring-zhang.github.io/ninth-night/play/)

为什么不在 Git 仓库里直接提交这个文件：它超过 GitHub 普通 Git 单文件 100 MiB 的限制。因此仓库只保存源码、清单、测试、站点与取证材料；发行文件作为 Release 资产托管，并由 GitHub Actions 在部署 Pages 时下载到 `site/play/index.html`。

拿到发行文件后，可在本仓库根目录执行 `tools/restore17.py` 恢复全部 731 项开发资源，再按根目录 [README](../README.md) 的步骤重新构建并校验哈希。
