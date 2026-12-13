import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { countOn, isDue } from "@/lib/stats";
import { dom, weekdayLabel } from "@/lib/date";
import { cn } from "@/utils/cn";
import { QuickTiles } from "./QuickTiles";
import { Icon } from "./Icon";

export function TodayCard() {
  const { idx, today, currency } = useStore();
  const ui = useUI();
  const spend = idx.spendByDate.get(today) ?? 0;
  const todo = idx.acts.filter((a) => isDue(idx, a, today));

  return (
    <section className="doodle overflow-hidden !p-0">
      <div className="flex items-center gap-3 border-b-[2.5px] border-ink bg-sun p-3">
        {/* BUG-11:打开日详情是独立的真 <button>,与「记账」是兄弟节点而非父子 */}
        <button
          type="button"
          onClick={() => ui.openDay(today)}
          aria-label="打开今天详情"
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
        >
          <div className="doodle-sm w-[62px] shrink-0 overflow-hidden bg-white text-center !p-0">
            <div className="bg-coral py-0.5 text-[11px] font-black text-white">{Number(today.slice(5, 7))}月</div>
            <div className="text-[32px] leading-[1.05] font-black">{dom(today)}</div>
            <div className="pb-0.5 text-[11px] font-bold text-ink-soft">{weekdayLabel(today)}</div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-lg font-black">今天</div>
            {todo.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {todo.map((a) => {
                  const done = countOn(idx, a.id, today) > 0;
                  return (
                    <span
                      key={a.id}
                      className={cn("h-4 w-4 rounded-full border-2 border-ink", done && "animate-pop")}
                      style={{ background: done ? a.color : "#fff" }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </button>

        <button
          type="button"
          aria-label="记账"
          onClick={() => ui.openExpense(today)}
          className="doodle-sm press flex shrink-0 items-center gap-1.5 bg-white py-1.5 pr-1.5 pl-2.5"
        >
          <Icon n="coin" size={20} />
          <span className="text-base font-black tabular-nums">
            {currency}
            {Math.round(spend * 100) / 100}
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink bg-mint">
            <Icon n="plus" size={15} sw={3.2} />
          </span>
        </button>
      </div>

      <QuickTiles date={today} />
    </section>
  );
}
