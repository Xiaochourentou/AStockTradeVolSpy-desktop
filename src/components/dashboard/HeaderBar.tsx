import { useEffect, useRef, useState } from "react";
import { Bell, ChevronLeft, ChevronRight, Download, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MessageInbox } from "@/components/dashboard/MessageInbox";
import { formatYmd, shanghaiStamp, statusLabel } from "@/lib/market/shanghai";
import type { Tape } from "@/lib/market/types";

export function HeaderBar({
  tape,
  onRefresh,
  refreshing,
  onOpenPush,
  onExport,
  exporting,
  historyDates,
  viewDate,
  onViewDate,
  onOpenBoard,
}: {
  tape: Tape | null;
  onRefresh: () => void;
  refreshing: boolean;
  onOpenPush: () => void;
  onExport: () => void;
  exporting: boolean;
  historyDates: string[];
  viewDate: string | null;
  onViewDate: (date: string | null) => void;
  onOpenBoard?: () => void;
}) {
  const live =
    !tape?.replay &&
    (tape?.marketStatus === "morning" || tape?.marketStatus === "afternoon" || tape?.marketStatus === "auction");
  const today = shanghaiStamp().ymd;
  const liveDay = !tape?.replay && tape?.tradeDate ? tape.tradeDate : today;
  const past = historyDates.filter((day) => day !== liveDay && day !== today);
  const index = viewDate ? past.indexOf(viewDate) : -1;
  const canPrev = past.length > 0 && (viewDate === null || index > 0);
  const canNext = viewDate !== null;

  function step(dir: -1 | 1) {
    if (dir < 0) {
      if (!viewDate) onViewDate(past[past.length - 1] ?? null);
      else if (index > 0) onViewDate(past[index - 1]);
      return;
    }
    if (index >= 0 && index < past.length - 1) onViewDate(past[index + 1]);
    else onViewDate(null);
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-surface shadow-[var(--shadow-border)]">
          <svg viewBox="0 0 32 32" className="size-6" aria-hidden>
            <rect x="4" y="8" width="2" height="12" rx="0.5" fill="var(--color-up)" />
            <rect x="8" y="5" width="2" height="15" rx="0.5" fill="var(--color-up)" />
            <rect x="12" y="14" width="2" height="10" rx="0.5" fill="var(--color-down)" />
            <path d="M4 22 C10 20 16 18 28 19" fill="none" stroke="var(--color-white-line)" strokeWidth="1.6" />
            <path d="M4 19 C12 16 18 17 28 14" fill="none" stroke="var(--color-yellow-line)" strokeWidth="1.6" />
          </svg>
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-ink">量能黄白线</h1>
          <p className="text-xs text-muted">A股分市场日内量能与黄白线盯盘</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {tape ? (
          <Badge tone={tape.replay ? "neutral" : live ? "live" : "muted"}>
            {live ? <span className="size-1.5 rounded-full bg-up" /> : null}
            {tape.replay ? "历史回看" : statusLabel(tape.marketStatus)}
          </Badge>
        ) : null}
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => step(-1)} disabled={!canPrev} aria-label="前一交易日">
            <ChevronLeft />
          </Button>
          <TradeCalendar days={historyDates} value={viewDate} today={liveDay} onChange={onViewDate} />
          <Button variant="outline" size="sm" onClick={() => step(1)} disabled={!canNext} aria-label="后一交易日">
            <ChevronRight />
          </Button>
        </div>
        {tape ? <span className="font-mono text-xs text-muted">截至 {tape.asOfLabel}</span> : null}
        <Button variant="outline" size="sm" onClick={onRefresh} disabled={refreshing}>
          <RefreshCw className={refreshing ? "animate-spin" : ""} />
          刷新
        </Button>
        <Button variant="outline" size="sm" onClick={onExport} disabled={!tape || exporting}>
          <Download />
          {exporting ? "导出中…" : "导出 HTML"}
        </Button>
        <MessageInbox />
        {onOpenBoard ? (
          <Button variant="outline" size="sm" onClick={onOpenBoard}>
            指数看板
          </Button>
        ) : null}
        <Button size="sm" onClick={onOpenPush}>
          <Bell />
          推送设置
        </Button>
      </div>
    </header>
  );
}

function ymdParts(ymd: string) {
  return { y: Number(ymd.slice(0, 4)), m: Number(ymd.slice(4, 6)), d: Number(ymd.slice(6, 8)) };
}

function monthCells(year: number, month: number) {
  const first = new Date(year, month - 1, 1);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(year, month, 0).getDate();
  const cells: Array<string | null> = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= count; day++) {
    cells.push(`${year}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}`);
  }
  return cells;
}

function TradeCalendar({
  days,
  value,
  today,
  onChange,
}: {
  days: string[];
  value: string | null;
  today: string;
  onChange: (date: string | null) => void;
}) {
  const tradable = new Set(days);
  const anchor = value ?? (tradable.has(today) ? today : days[days.length - 1] ?? today);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => ymdParts(anchor));
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setCursor(ymdParts(anchor));
    const close = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open, anchor]);

  const cells = monthCells(cursor.y, cursor.m);
  const label = value ? formatYmd(value) : `最新 ${formatYmd(today)}`;

  function shiftMonth(dir: -1 | 1) {
    const date = new Date(cursor.y, cursor.m - 1 + dir, 1);
    setCursor({ y: date.getFullYear(), m: date.getMonth() + 1, d: 1 });
  }

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        className="h-8 rounded-sm bg-surface px-2 font-mono text-xs text-ink shadow-[var(--shadow-border)]"
        aria-label="选择交易日"
        onClick={() => setOpen((prev) => !prev)}
      >
        {label}
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-1 w-64 rounded-md bg-surface p-3 shadow-[var(--shadow-border)]">
          <div className="mb-2 flex items-center justify-between text-xs">
            <button type="button" className="px-1 text-muted" onClick={() => shiftMonth(-1)} aria-label="上一月">
              <ChevronLeft className="size-4" />
            </button>
            <span className="font-medium">
              {cursor.y}年{cursor.m}月
            </span>
            <button type="button" className="px-1 text-muted" onClick={() => shiftMonth(1)} aria-label="下一月">
              <ChevronRight className="size-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-2xs text-muted">
            {["一", "二", "三", "四", "五", "六", "日"].map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((day, index) => {
              if (!day) return <span key={`e-${index}`} />;
              const on = tradable.has(day);
              const selected = day === (value ?? today);
              return (
                <button
                  key={day}
                  type="button"
                  disabled={!on}
                  className={
                    selected
                      ? "rounded-sm bg-ink py-1 font-mono text-2xs text-paper"
                      : on
                        ? "rounded-sm py-1 font-mono text-2xs text-ink hover:bg-paper"
                        : "rounded-sm py-1 font-mono text-2xs text-muted/40"
                  }
                  onClick={() => {
                    if (!on) return;
                    onChange(day === today ? null : day);
                    setOpen(false);
                  }}
                >
                  {Number(day.slice(6))}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-2xs text-muted">
            <span>只能选 A 股交易日</span>
            <button
              type="button"
              className="text-ink"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              回到最新
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}