# AStockTradeVolSpy-desktop

A股量能盯盘的 Windows / macOS 免安装桌面端。界面和网页端同一套：分时、分市场、回看、个股监控、放量滞涨/缩量止跌、推送和系统通知。解压即用。

网页端：[AStockTradeVolSpy-web](https://github.com/Xiaochourentou/AStockTradeVolSpy-web)

## 下载

- [Windows 免安装包](https://github.com/Xiaochourentou/AStockTradeVolSpy-desktop/releases/latest)
- [macOS Apple 芯片 / Intel](https://github.com/Xiaochourentou/AStockTradeVolSpy-desktop/releases/latest)

Windows 解压后运行 `AStockTradeVolSpy.exe`。macOS 解压后打开 `AStockTradeVolSpy.app`。未签名时在系统设置里允许一次。

同花顺 Key、推送设置、自选股和历史快照写在本机数据目录，不会进仓库。默认在系统用户目录，页面底部可以改到其他文件夹。历史文件在该目录的 `history/YYYYMMDD.jsonl`。Windows 默认一般是 `%APPDATA%/astocktradevolspy-desktop`，macOS 默认是 `~/Library/Application Support/astocktradevolspy-desktop`。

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
