import { useStore } from "@/lib/store";
import { makeCustom, THEMES } from "@/lib/themes";
import { cn } from "@/utils/cn";
import { Doo } from "@/components/art/Doo";

const SWATCHES = ["#ff6f61", "#ffb020", "#ffd23f", "#7bd88f", "#2ec4b6", "#55b8ff", "#6c8cff", "#b07cff", "#ff7eb6", "#c8956d"];

/** F-15:自定义主题 = 应援色 + 借用一套现成主题的底纹/插画 */
export function CustomTheme() {
  const { prefs, setPrefs } = useStore();
  const on = prefs.theme === "custom";
  const color = prefs.custom?.color ?? "#2ec4b6";
  const base = prefs.custom?.base ?? "candy";
  const apply = (c: string, b: string) => setPrefs({ theme: "custom", custom: makeCustom(c, b) });
  return (
    <div className={cn("mt-2 rounded-2xl border-2 p-2", on ? "border-ink shadow-hard-sm" : "border-ink/20")}>
      <div className="mb-1.5 flex items-center gap-1 text-sm font-black">
        <Doo e="🎨" size={20} /> 我的主题
        <span className="text-[11px] font-bold text-ink-soft">挑一个应援色和底纹</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {SWATCHES.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`应援色 ${c}`}
            aria-pressed={on && color === c}
            onClick={() => apply(c, base)}
            className={cn("press h-7 w-7 rounded-full border-2 border-ink", on && color === c && "scale-110 ring-2 ring-ink ring-offset-2")}
            style={{ background: c }}
          />
        ))}
        <input type="color" aria-label="自选颜色" value={color} onChange={(e) => apply(e.target.value, base)} className="h-7 w-9 cursor-pointer rounded-lg border-2 border-ink bg-white p-0" />
      </div>
      <div className="mt-2 grid grid-cols-6 gap-1">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={on && base === t.id}
            onClick={() => apply(color, t.id)}
            className={cn("rounded-lg border-2 py-1 text-[11px] font-black", on && base === t.id ? "border-ink bg-sun" : "border-ink/15 bg-white")}
          >
            {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}
