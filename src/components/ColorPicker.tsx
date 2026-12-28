import { useEffect, useRef, useState } from "react";
import { PALETTE, hexToHsl, hslToHex, isDarkColor, normHex, pickUnusedColor } from "@/lib/palette";
import { followExpand } from "@/lib/scroll";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";
import { Doo } from "@/components/art/Doo";

/**
 * 活动颜色选择器(M17)。
 * - 默认折叠:只显示「当前颜色圆点 + 色值」和一个 🎲「换一个没用过的」按钮;
 * - 点圆点 → 展开调色板(预设色 / 收藏的自定义色 / 色相-饱和度-明度滑条 / 十六进制 / 系统取色器);
 * - 🎲 → 随机挑一个没被其它活动用过的颜色,连续点不会重复刚试过的。
 */
export function ColorPicker({
  value,
  onChange,
  used,
  custom,
  onClearCustom,
}: {
  value: string;
  onChange: (c: string) => void;
  /** 被其它活动占用的颜色(规范化 #rrggbb) */
  used: Set<string>;
  /** 收藏的自定义色 */
  custom: string[];
  onClearCustom?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const tried = useRef<Set<string>>(new Set([value]));

  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    return followExpand(wrapRef.current, {
      pad: 16,
      duration: open ? 230 : 180,
      expand: open,
    });
  }, [open]);
  // 滑条/输入框的草稿:外部改了 value(点色格、🎲、模板)时在渲染期同步,避免 effect 里 setState
  const [draft, setDraft] = useState(() => ({ seen: value, hsl: hexToHsl(value), text: value }));
  if (draft.seen !== value) setDraft({ seen: value, hsl: hexToHsl(value), text: value });
  const [h, s, l] = draft.hsl;

  const pick = (c: string) => {
    tried.current.add(c);
    onChange(c);
  };
  const reroll = () => pick(pickUnusedColor(used, tried.current));
  const setHsl = (nh: number, ns: number, nl: number) => {
    const hex = hslToHex(nh, ns, nl);
    setDraft({ seen: hex, hsl: [nh, ns, nl], text: hex });
    pick(hex);
  };
  const onText = (t: string) => {
    setDraft((d) => ({ ...d, text: t }));
    if (/^#?[0-9a-fA-F]{6}$/.test(t.trim())) {
      const c = normHex(t);
      if (c) pick(c);
    }
  };
  const commitText = () => {
    const c = normHex(draft.text);
    if (c) pick(c);
    else setDraft((d) => ({ ...d, text: value }));
  };

  const swatch = (c: string) => (
    <button
      key={c}
      type="button"
      aria-label={c + (used.has(c) ? "(已被使用)" : "")}
      onClick={() => pick(c)}
      className={cn(
        "relative h-9 w-9 rounded-full border-2 border-ink transition-transform",
        value === c ? "scale-115 shadow-hard-sm" : ""
      )}
      style={{ background: c }}
    >
      {value === c && <Icon n="check" size={18} sw={3.4} className={cn("mx-auto", isDarkColor(c) ? "text-white" : "text-ink")} />}
      {used.has(c) && value !== c && (
        <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-ink bg-white" />
      )}
    </button>
  );

  const trackS = `linear-gradient(90deg, ${hslToHex(h, 0, l)}, ${hslToHex(h, 100, l)})`;
  const trackL = `linear-gradient(90deg, #000, ${hslToHex(h, s, 50)}, #fff)`;
  const trackH = "linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)";

  const motion = open
    ? "duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
    : "duration-[170ms] ease-[cubic-bezier(0.4,0,0.2,1)]";

  return (
    <div ref={wrapRef} className="mb-4">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? "收起调色板" : "展开调色板"}
          onClick={() => setOpen((o) => !o)}
          className="press flex items-center gap-2 rounded-full border-2 border-ink bg-white py-1 pr-3 pl-1 shadow-hard-sm"
        >
          <span className="h-9 w-9 rounded-full border-2 border-ink transition-colors duration-150" style={{ background: value }} />
          <span className="text-sm font-black tracking-wide tabular-nums">{value}</span>
          <Icon n="down" size={16} sw={3} className={cn("transition-transform duration-150", open && "rotate-180")} />
        </button>
        <button
          type="button"
          aria-label="换一个没用过的颜色"
          onClick={reroll}
          className="doodle-sm press flex h-11 items-center gap-1 px-3 text-sm font-black"
        >
          <Doo e="🎲" size={22} />
          <span>换一个</span>
        </button>
      </div>

      <div
        className={cn("fold grid transition-[grid-template-rows,opacity]", motion, open ? "fold-open" : "pointer-events-none")}
        style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
        aria-hidden={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <div className={cn("pt-2.5 pb-1 transition-transform", motion, open ? "translate-y-0" : "-translate-y-1.5")}>
            <div className="doodle space-y-3 p-3">
              <div className="flex flex-wrap gap-2.5">{PALETTE.map(swatch)}</div>

              {custom.length > 0 && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-black text-ink-soft">
                    <span>⭐ 我的颜色</span>
                    {onClearCustom && (
                      <button type="button" className="underline" onClick={onClearCustom}>
                        清空
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2.5">{custom.map(swatch)}</div>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="text-xs font-black text-ink-soft"><Doo e="🎨" size={15} /> 自定义</div>
                <label className="flex items-center gap-2 text-xs font-black">
                  <span className="w-5 shrink-0 text-center">色</span>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={h}
                    aria-label="色相"
                    className="tone-range"
                    style={{ background: trackH }}
                    onChange={(e) => setHsl(+e.target.value, s, l)}
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-black">
                  <span className="w-5 shrink-0 text-center">浓</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={s}
                    aria-label="饱和度"
                    className="tone-range"
                    style={{ background: trackS }}
                    onChange={(e) => setHsl(h, +e.target.value, l)}
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-black">
                  <span className="w-5 shrink-0 text-center">亮</span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={l}
                    aria-label="明度"
                    className="tone-range"
                    style={{ background: trackL }}
                    onChange={(e) => setHsl(h, s, +e.target.value)}
                  />
                </label>
                <div className="flex items-center gap-2">
                  <input
                    className="field !w-32 !py-1.5 font-mono !text-sm uppercase"
                    value={draft.text}
                    maxLength={7}
                    spellCheck={false}
                    autoCapitalize="off"
                    aria-label="十六进制颜色"
                    onChange={(e) => onText(e.target.value)}
                    onBlur={commitText}
                    onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur(), e.preventDefault())}
                  />
                  <label
                    className="doodle-sm press relative flex h-9 cursor-pointer items-center gap-1 px-2.5 text-xs font-black"
                    title="系统取色器"
                  >
                    <span><Doo e="💧" size={14} /> 取色器</span>
                    <input
                      type="color"
                      value={value}
                      aria-label="系统取色器"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      onChange={(e) => pick(normHex(e.target.value) ?? value)}
                    />
                  </label>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink-soft">
                <span className="inline-block h-3 w-3 rounded-full border-2 border-ink bg-white" />
                已被其它活动使用
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
