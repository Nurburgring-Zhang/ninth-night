# release/ · 发行物说明

此目录存放**本地**发行说明与下载来的单文件 HTML；HTML 文件体积约 471 MB，已被 `.gitignore` 排除，不进 Git 历史，正式下载地址是 GitHub Releases：

- 当前版本：<https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v19.0.0-r19>
  - 资产：`NinthNight-R19.html`
  - 大小：471,393,188 字节
  - SHA-256：`c9850d8f4a9204ffec71e1162725f8a0d3037bc6adf7c4b10fcf263f97e73c3f`
- 上一版：<https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v17.0.0-r17>
  - 资产：`NinthNight-R17.html`（471,134,023 字节，SHA-256 `235a03d640d32d0e4232bf3d96493c491e4b9f339d52de5941fe68f13037222b`）

GitHub Pages 工作流每次部署时从当前 Release 下载 `NinthNight-R19.html` 并核对字节数与 SHA-256，然后作为 `/play/` 放在落地页旁。不要手工把 HTML 提交进 Git。

下载到本目录可执行：

```powershell
gh release download v19.0.0-r19 --pattern NinthNight-R19.html --dir release
python -X utf8 tools/restore19.py release/NinthNight-R19.html
```

详见仓库根目录 [README](../README.md)。
