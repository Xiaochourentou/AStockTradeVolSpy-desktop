# AStockTradeVolSpy-desktop

A股量能盯盘的 Windows / macOS 免安装桌面端。解压即用，不写注册表，历史快照放在系统用户目录。

网页端：[AStockTradeVolSpy-web](https://github.com/Xiaochourentou/AStockTradeVolSpy-web)

## 下载

- [Windows 免安装包（zip）](https://github.com/Xiaochourentou/AStockTradeVolSpy-desktop/releases/latest)
- [macOS 免安装包（zip）](https://github.com/Xiaochourentou/AStockTradeVolSpy-desktop/releases/latest)

Windows 解压后运行 `AStockTradeVolSpy.exe`。macOS 解压后打开 `AStockTradeVolSpy.app`。若系统拦截未签名应用，在系统设置里允许一次即可。

## 本地历史和系统通知

每次刷新会把沪深成交和指数快照追加到用户数据目录的 `history/YYYYMMDD.jsonl`。Windows 一般在 `%APPDATA%/astocktradevolspy-desktop/history`，macOS 在 `~/Library/Application Support/astocktradevolspy-desktop/history`。

上证涨跌幅越过约 1.5% 时调用系统通知，同一方向同一天不重复打扰。

同花顺 Key 只写在本机 `config.json`，不会进仓库。

## 从源码运行

```bash
npm install
npm start
```

打包：

```bash
npm run dist:win
npm run dist:mac
```
