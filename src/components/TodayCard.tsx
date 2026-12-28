import { Crown } from "./art/Illus";
import { WxIcon } from "@/components/art/WeatherArt";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { countOn, isDue } from "@/lib/stats";
import { dom, weekdayLabel } from "@/lib/date";
import { cn } from "@/utils/cn";
import { QuickTiles } from "./QuickTiles";
import { Icon } from "./Icon";
import { isDarkColor } from "@/lib/palette";
import { Doo } from "@/components/art/Doo";

export function TodayCard() {
  const { idx, today, currency, db } = useStore();
  const ui = useUI();
  const spend = idx.spendByDate.get(today) ?? 0;
  const todo = idx.acts.filter((a) => isDue(idx, a, today));
  const allDone = todo.length > 0 && todo.every((a) => countOn(idx, a.id, today) > 0);
  const checkins = db.checkins ?? {};
  const ck = checkins[today] && !checkins[today].deleted ? checkins[today] : undefined;
  const hasAny = Object.values(checkins).some((c) => !c.deleted);

  return (
    <section className="doodle overflow-hidden !p-0">
      <div className="flex flex-wrap items-center gap-1.5 border-b-[2.5px] border-ink bg-sun p-2.5 sm:gap-2 sm:p-3">
        {/* BUG-11:打开日详情是独立的真 <button>,与「记账」是兄弟节点而非父子 */}
        <button
          type="button"
          onClick={() => ui.openDay(today)}
          aria-label="打开今天详情"
          className="flex min-w-0 flex-[1_1_8rem] cursor-pointer items-center gap-2.5 text-left sm:gap-3"
        >
          <div className="doodle-sm w-[56px] shrink-0 overflow-hidden bg-white text-center !p-0 sm:w-[62px]">
            <div className="bg-coral py-0.5 text-[11px] font-black text-white">{Number(today.slice(5, 7))}月</div>
            <div className="text-[30px] leading-[1.05] font-black sm:text-[32px]">{dom(today)}</div>
            <div className="pb-0.5 text-[11px] font-bold text-ink-soft">{weekdayLabel(today)}</div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-base font-black sm:text-lg">
              <span className="whitespace-nowrap">今天</span>
              {allDone && (
                <span className="animate-pop inline-flex items-center text-base leading-none" title="今日预定活动已全清">
                  <Crown size={22} />
                </span>
              )}
            </div>
            {todo.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {todo.map((a) => {
                  const done = countOn(idx, a.id, today) > 0;
                  return (
                    <span
                      key={a.id}
                      title={`${a.name}${done ? " 已完成" : " 待完成"}`}
                      className={cn(
                        "flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 transition-colors duration-150",
                        done ? "animate-pop border-ink" : "border-ink/45 bg-white"
                      )}
                      style={done ? { background: a.color } : undefined}
                    >
                      {done ? (
                        <Icon n="check" size={11} sw={4.5} className={isDarkColor(a.color) ? "text-white" : "text-ink"} />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />
                      )}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </button>

        {/* M32:窄栏放不下时,操作按钮整组换到第二行,而不是把标题挤扁 */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* 天气打卡 + OOTD:一个按钮,点了直接进前置摄像头拍照 */}
        <button
          type="button"
          aria-label={ck ? "重拍今天的天气打卡与穿搭" : "天气打卡与穿搭拍照"}
          onClick={() => ui.openCheckin()}
          className="doodle-sm press relative flex h-11 w-11 shrink-0 items-center justify-center bg-white"
        >
          <Icon n="camera" size={24} />
          <span className="absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-ink bg-sky px-0.5 text-xs leading-none">
            {ck ? ck.weather ? <WxIcon code={ck.weather.code} size={20} /> : <Doo e="✅" size={20} /> : <WxIcon code={2} size={20} />}
          </span>
        </button>
        {hasAny && (
          <button type="button" aria-label="回看天气与穿搭" onClick={() => ui.openGallery(ck ? today : undefined)} className="doodle-sm press flex h-11 w-9 shrink-0 items-center justify-center bg-white">
            <Icon n="image" size={22} />
          </button>
        )}

        <button
          type="button"
          aria-label="记账"
          onClick={() => ui.openExpense(today)}
          className="doodle-sm press flex shrink-0 items-center gap-1 bg-white py-1.5 pr-1.5 pl-2 sm:gap-1.5 sm:pl-2.5"
        >
          <Icon n="coin" size={20} className="shrink-0" />
          <span
            key={spend}
            className={cn(
              "max-w-[4.8rem] truncate text-sm font-black tabular-nums sm:max-w-none sm:text-base",
              spend > 0 && "animate-num-pop"
            )}
          >
            {currency}
            {Math.round(spend * 100) / 100}
          </span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-mint">
            <Icon n="plus" size={15} sw={3.2} />
          </span>
        </button>
        </div>
      </div>

      <QuickTiles date={today} />
    </section>
  );
}
