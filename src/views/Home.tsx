import { useStore } from "@/lib/store";
import { Reminders, TrackCard } from "@/components/Reminders";
import { TodayCard } from "@/components/TodayCard";
import { CalendarView } from "@/components/CalendarView";

export default function Home() {
  const { layout } = useStore();

  if (layout === "wide") {
    // 横版：左栏 今日卡片 + 追踪；右栏 提醒 + 日历
    return (
      <div className="grid h-full grid-cols-[minmax(290px,36%)_minmax(0,1fr)] gap-4 p-4 xl:gap-5 xl:p-5">
        <div className="min-h-0 space-y-4 overflow-x-hidden overflow-y-auto px-1 pt-1 pb-4">
          <TodayCard />
          <TrackCard />
        </div>
        <div className="min-h-0 space-y-4 overflow-x-hidden overflow-y-auto px-1 pt-1 pb-4">
          <Reminders grid />
          <CalendarView />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <Reminders />
      <TodayCard />
      <TrackCard />
      <CalendarView />
    </div>
  );
}
