import { createQqBindTask, pollQqBindTask, sendQqC2c } from "./qq-bind";

type Channel = "pushplus" | "serverchan" | "qmsg" | "webhook" | "wechat_spt" | "qqbot";

type PushArgs = {
  data: {
    channel: Channel;
    token: string;
    title: string;
    content: string;
    secret?: string;
    openid?: string;
  };
};

function isPrivateUrl(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host === "127.0.0.1" || host === "::1") return true;
  const ipv4 = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (ipv4.test(host)) {
    const [a, b] = host.split(".").map(Number);
    if (a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31)) return true;
    if (a === 169 && b === 254) return true;
  }
  return host === "metadata.google.internal";
}

async function postForm(url: string, body: URLSearchParams, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: ctrl.signal,
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text };
  } finally {
    clearTimeout(t);
  }
}

async function postJson(url: string, body: unknown, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text };
  } finally {
    clearTimeout(t);
  }
}

export async function sendPush(args: PushArgs) {
  const { channel, token, title, content, secret, openid } = args.data;
  try {
    if (channel === "wechat_spt") {
      const r = await postJson("https://wxpusher.zjiecode.com/api/send/message/simple-push", {
        content,
        summary: title,
        contentType: 1,
        spt: token,
      });
      let ok = r.ok;
      try {
        const parsed = JSON.parse(r.text) as { success?: boolean; msg?: string };
        if (parsed.success === false) return { ok: false, message: parsed.msg || "微信官方推送失败" };
        if (parsed.success === true) ok = true;
      } catch {
        /* use http status */
      }
      return { ok, message: ok ? "已发送到微信官方公众号" : `微信官方推送失败：${r.text.slice(0, 180)}` };
    }
    if (channel === "qqbot") {
      if (!secret) return { ok: false, message: "缺少 QQ 机器人密钥" };
      return sendQqC2c({ appId: token, appSecret: secret, openid: openid || "", title, content });
    }
    if (channel === "pushplus") {
      const r = await postJson("https://www.pushplus.plus/send", { token, title, content, template: "txt", channel: "wechat" });
      return { ok: r.ok, message: r.ok ? "已发送到微信（PushPlus）" : `PushPlus 失败：${r.text.slice(0, 180)}` };
    }
    if (channel === "serverchan") {
      const key = token.replace(/[^A-Za-z0-9_-]/g, "");
      const r = await postForm(`https://sctapi.ftqq.com/${key}.send`, new URLSearchParams({ title, desp: content }));
      return { ok: r.ok, message: r.ok ? "已发送到微信（Server酱）" : `Server酱 失败：${r.text.slice(0, 180)}` };
    }
    if (channel === "qmsg") {
      const key = token.replace(/[^A-Za-z0-9_-]/g, "");
      const r = await postForm(`https://qmsg.zendee.cn/send/${key}`, new URLSearchParams({ msg: `${title}\n${content}` }));
      return { ok: r.ok, message: r.ok ? "已发送到 QQ（Qmsg酱）" : `Qmsg 失败：${r.text.slice(0, 180)}` };
    }
    const url = new URL(token);
    if (url.protocol !== "https:") return { ok: false, message: "Webhook 仅支持 HTTPS" };
    if (isPrivateUrl(url)) return { ok: false, message: "Webhook 地址不合法" };
    const r = await postJson(url.toString(), { title, content, text: `${title}\n${content}` });
    return { ok: r.ok, message: r.ok ? "已发送到 Webhook" : `Webhook 失败：${r.status}` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "发送失败" };
  }
}

export async function startQqBind() {
  try {
    return { ok: true as const, ...(await createQqBindTask()) };
  } catch (err) {
    return { ok: false as const, message: err instanceof Error ? err.message : "创建二维码失败" };
  }
}

export async function pollQqBind(args: { data: { taskId: string } }) {
  try {
    return { ok: true as const, ...(await pollQqBindTask(args.data.taskId)) };
  } catch (err) {
    return { ok: false as const, message: err instanceof Error ? err.message : "查询绑定失败" };
  }
}
