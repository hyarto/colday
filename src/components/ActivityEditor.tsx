import { useMemo, useRef, useState } from "react";
import type { IconSpec, Schedule } from "@/types";
import { useStore } from "@/lib/store";
import { DOODLE_KEYS, EMOJI_GROUPS } from "@/lib/consts";
import { DEFAULT_COLOR, PALETTE, addCustomColor, normHex, pickUnusedColor, usedColors } from "@/lib/palette";
import { DOODLE_GROUPS } from "@/lib/doodles";
import { DOODLE_ALIASES, EMOJI_GROUP_KEYWORDS } from "@/lib/iconAliases";
import { WEEK_CN } from "@/lib/date";
import { GROUP_MAX, GROUP_SUGGESTIONS, groupOf, listGroups } from "@/lib/groups";
import { PET_PRESETS, type Preset } from "@/lib/petPresets";
import { LEISURE_PRESETS } from "@/lib/leisurePresets";
import { CLEAN_PRESETS, CARE_PRESETS } from "@/lib/carePresets";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "./ActivityIcon";
import { ColorPicker } from "./ColorPicker";
import { Icon } from "./Icon";
import { Btn, RoundBtn, Seg, Sheet } from "./ui";
import { Doo } from "@/components/art/Doo";

type IconTab = "doodle" | "emoji" | "img";
type PresetTab = "leisure" | "pet" | "clean" | "care";
const PRESETS: Record<PresetTab, Preset[]> = { leisure: LEISURE_PRESETS, pet: PET_PRESETS, clean: CLEAN_PRESETS, care: CARE_PRESETS };

/** 按「用户感知的字符」(字形簇)切分,组合表情(👨‍👩‍👧、🏳️‍🌈)不会被截成半个 */
function graphemes(v: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  return Seg ? Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(v), (x) => x.segment) : [...v];
}

function Stepper({ value, onChange, min = 1, max = 60 }: { value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <div className="flex items-center gap-2">
      <RoundBtn icon="minus" size={36} onClick={() => onChange(Math.max(min, value - 1))} />
      <span className="w-10 text-center text-2xl font-black tabular-nums">{value}</span>
      <RoundBtn icon="plus" size={36} onClick={() => onChange(Math.min(max, value + 1))} />
    </div>
  );
}

function GroupChips({ items, value, onChange }: { items: { id: string; label: string }[]; value: number; onChange: (i: number) => void }) {
  return (
    <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto pb-1">
      {items.map((g, i) => (
        <button
          key={g.id}
          type="button"
          onClick={() => onChange(i)}
          aria-label={`分类 ${g.label}`}
          aria-pressed={i === value}
          className={cn(
            "press h-9 min-w-11 shrink-0 rounded-full border-2 px-2 text-lg transition-all duration-150",
            i === value ? "border-ink bg-sun shadow-hard-sm" : "border-ink/20 bg-white"
          )}
        >
          <Doo e={g.label} size={24} />
        </button>
      ))}
    </div>
  );
}

export function ActivityEditor({ id, onClose, open = true }: { id: string | "new"; onClose: () => void; open?: boolean }) {
  const { db, idx, today, prefs, setPrefs, saveActivity, deleteActivity, setArchived, toast } = useStore();
  const editing = id !== "new" ? db.activities[id] : undefined;
  const n = idx.all.length;

  const [pt, setPt] = useState<PresetTab>("leisure");
  const [name, setName] = useState(editing?.name ?? "");
  // M17:被其它活动占用的颜色;新建时自动分配一个「没用过」的随机色(编辑已有活动保持原色)
  const used = useMemo(() => usedColors(db.activities, editing?.id), [db.activities, editing?.id]);
  const [color, setColor] = useState(() => (editing ? normHex(editing.color) ?? DEFAULT_COLOR : pickUnusedColor(used)));
  // 用户手动选过/重新随机过颜色后,选模板不再覆盖颜色
  const colorTouched = useRef(!!editing);
  const chooseColor = (c: string) => {
    colorTouched.current = true;
    setColor(c);
  };
  const [icon, setIcon] = useState<IconSpec>(editing?.icon ?? { t: "doodle", v: DOODLE_KEYS[(n * 3) % DOODLE_KEYS.length] });
  const [tab, setTab] = useState<IconTab>(editing?.icon.t === "emoji" ? "emoji" : editing?.icon.t === "img" ? "img" : "doodle");
  const es = editing?.schedule;
  const [kind, setKind] = useState<Schedule["kind"]>(es?.kind ?? "free");
  const [days, setDays] = useState<number[]>(es?.kind === "weekly" ? es.days : [0, 2, 4]);
  const [dates, setDates] = useState<number[]>(es?.kind === "monthly" ? es.dates : [1]);
  const [every, setEvery] = useState(es?.kind === "interval" ? es.every : 3);
  const [dg, setDg] = useState(() => {
    const i = icon.t === "doodle" ? DOODLE_GROUPS.findIndex((g) => g.keys.includes(icon.v)) : 0;
    return Math.max(0, i);
  });
  const [eg, setEg] = useState(() => {
    const i = icon.t === "emoji" ? EMOJI_GROUPS.findIndex((g) => g.list.includes(icon.v)) : 0;
    return Math.max(0, i);
  });
  // BUG-08:自定义表情输入框受控;初始值 = 当前图标是分组里没有的自定义表情
  const [custom, setCustom] = useState(() =>
    editing?.icon.t === "emoji" && !EMOJI_GROUPS.some((g) => g.list.includes(editing.icon.v)) ? editing.icon.v : ""
  );
  const [confirmDel, setConfirmDel] = useState(false);
  const [group, setGroup] = useState(() => (editing ? groupOf(editing) : ""));
  const groupChips = useMemo(() => [...new Set([...listGroups(idx.all), ...GROUP_SUGGESTIONS])], [idx.all]);
  const [iconQ, setIconQ] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const iq = iconQ.trim().toLowerCase();
  const matchedDoodles = useMemo(() => {
    if (!iq) return null;
    return DOODLE_KEYS.filter((k) => k.toLowerCase().includes(iq) || (DOODLE_ALIASES[k] ?? "").toLowerCase().includes(iq));
  }, [iq]);
  const matchedEmojis = useMemo(() => {
    if (!iq) return null;
    const out: string[] = [];
    const seen = new Set<string>();
    for (const g of EMOJI_GROUPS) {
      const groupHit = g.id.includes(iq) || (EMOJI_GROUP_KEYWORDS[g.id] ?? "").includes(iq);
      for (const e of g.list) {
        if ((groupHit || e.includes(iq)) && !seen.has(e)) {
          seen.add(e);
          out.push(e);
        }
      }
    }
    return out;
  }, [iq]);

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const max = 128;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * k));
      const h = Math.max(1, Math.round(img.height * k));
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext("2d")!;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      setIcon({ t: "img", v: cv.toDataURL("image/png") }); // PNG 保留半透明
      URL.revokeObjectURL(url);
    };
    img.onerror = () => toast("图片无法读取", "🙈");
    img.src = url;
  };

  const buildSchedule = (): Schedule => {
    switch (kind) {
      case "weekly":
        return { kind, days: days.length ? [...days].sort() : [0] };
      case "monthly":
        return { kind, dates: dates.length ? [...dates].sort((a, b) => a - b) : [1] };
      case "interval":
        return { kind, every, anchor: es?.kind === "interval" ? es.anchor : today };
      case "daily":
        return { kind };
      default:
        return { kind: "free" };
    }
  };

  const applyPreset = (p: Preset) => {
    setName(p.name);
    // M17:没手动选过色、且模板色没被占用时,才采用模板自带的颜色;否则保留当前(自动分配的)颜色
    if (!colorTouched.current && !used.has(p.color)) setColor(p.color);
    setIcon(p.icon);
    setTab("doodle");
    if (p.icon.t === "doodle") {
      const v = p.icon.v;
      setDg(Math.max(0, DOODLE_GROUPS.findIndex((g) => g.keys.includes(v))));
    }
    // BUG-09:模板的 schedule 要完整搬运,缺省的字段沿用当前值
    const sc = p.schedule;
    setKind(sc?.kind ?? "free");
    if (sc?.kind === "weekly") setDays(sc.days.length ? [...sc.days] : [0]);
    if (sc?.kind === "monthly") setDates(sc.dates.length ? [...sc.dates] : [1]);
    if (sc?.kind === "interval") setEvery(sc.every);
  };

  const save = () => {
    saveActivity({ id: editing?.id, name: name.trim() || "新活动", color, icon, schedule: buildSchedule(), group: groupOf({ group }) || undefined });
    // 自定义色自动收藏到「我的颜色」(预设色不收藏)
    if (!PALETTE.includes(color)) {
      const next = addCustomColor(prefs.customColors ?? [], color);
      if (next !== prefs.customColors) setPrefs({ customColors: next });
    }
    toast("已保存", "🎉");
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      z={60}
      tall
      header={
        <div className="flex items-center gap-3">
          <div
            className="doodle flex h-[60px] w-[60px] shrink-0 items-center justify-center"
            style={{ background: color }}
          >
            <div className="flex h-[46px] w-[46px] items-center justify-center rounded-2xl border-2 border-ink bg-white/85">
              <ActivityIcon icon={icon} color={color} size={36} />
            </div>
          </div>
          <input
            className="field !text-lg"
            placeholder="名称"
            value={name}
            maxLength={12}
            autoFocus={!editing}
            onChange={(e) => setName(e.target.value)}
          />
          <RoundBtn icon="x" color="#ffd9d4" onClick={onClose} label="关闭" />
        </div>
      }
    >

      {/* 快捷模板(仅新建):休闲 / 宠物 / 清洁 / 护理 */}
      {!editing && (
        <div className="mb-3">
          <Seg<PresetTab>
            className="mb-2"
            value={pt}
            onChange={setPt}
            options={[
              { v: "leisure", label: <><Doo e="🎡" size={16} /> 休闲</> },
              { v: "pet", label: <><Doo e="🐾" size={16} /> 宠物</> },
              { v: "clean", label: <><Doo e="🧹" size={16} /> 清洁</> },
              { v: "care", label: <><Doo e="🧴" size={16} /> 护理</> },
            ]}
          />
          <div key={pt} className="no-scrollbar animate-swap -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {PRESETS[pt].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="doodle-sm press flex shrink-0 items-center gap-1.5 bg-white py-1 pr-2.5 pl-1.5"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: p.color + "30" }}>
                  <ActivityIcon icon={p.icon} color={p.color} size={26} />
                </span>
                <span className="text-[13px] font-extrabold whitespace-nowrap">{p.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 图标 */}
      <Seg<IconTab>
        className="mb-3 w-full"
        value={tab}
        onChange={setTab}
        options={[
          { v: "doodle", title: "涂鸦图标", label: <Doo e="🎨" size={22} /> },
          { v: "emoji", title: "表情图标", label: <Doo e="😀" size={22} /> },
          { v: "img", title: "图片图标", label: <Doo e="🖼️" size={22} /> },
        ]}
      />
      {(tab === "doodle" || tab === "emoji") && (
        <div className="relative mb-2.5">
          <Icon n="search" size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft" />
          <input
            className="field !py-1.5 !pr-8 !pl-8 !text-sm"
            placeholder={tab === "doodle" ? "搜图标，如 跑步、猫、刷牙、咖啡…" : "搜分类，如 宠物、旅行、清洁…"}
            value={iconQ}
            onChange={(e) => setIconQ(e.target.value)}
          />
          {iconQ && (
            <button
              type="button"
              aria-label="清除搜索"
              onClick={() => setIconQ("")}
              className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink/50 active:bg-cream"
            >
              <Icon n="x" size={15} />
            </button>
          )}
        </div>
      )}
      <div key={tab} className="animate-swap">
      {tab === "doodle" && (
        <div className="mb-4">
          {!matchedDoodles && <GroupChips items={DOODLE_GROUPS} value={dg} onChange={setDg} />}
          {matchedDoodles && matchedDoodles.length === 0 ? (
            <div className="py-4 text-center text-xs font-bold text-ink-soft">没有找到匹配的涂鸦图标</div>
          ) : (
            <div key={matchedDoodles ? "q" : dg} className="animate-swap grid grid-cols-6 gap-2">
              {(matchedDoodles ?? DOODLE_GROUPS[dg].keys).map((k) => {
                const on = icon.t === "doodle" && icon.v === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setIcon({ t: "doodle", v: k })}
                    aria-label={DOODLE_ALIASES[k]?.split(" ")[0] ?? k}
                    aria-pressed={on}
                    className={cn(
                      "flex aspect-square items-center justify-center rounded-xl border-2 bg-white transition-all duration-150",
                      on ? "scale-105 border-ink bg-sun/60 shadow-hard-sm" : "border-ink/15 hover:border-ink/40"
                    )}
                  >
                    <ActivityIcon icon={{ t: "doodle", v: k }} color={color} size={34} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      {tab === "emoji" && (
        <div className="mb-4">
          {!matchedEmojis && <GroupChips items={EMOJI_GROUPS} value={eg} onChange={setEg} />}
          {matchedEmojis && matchedEmojis.length === 0 ? (
            <div className="py-4 text-center text-xs font-bold text-ink-soft">没有找到匹配的表情，可在下方直接输入</div>
          ) : (
            <div key={matchedEmojis ? "q" : eg} className="animate-swap grid grid-cols-8 gap-1.5">
              {(matchedEmojis ?? EMOJI_GROUPS[eg].list).map((e) => {
                const on = icon.t === "emoji" && icon.v === e;
                return (
                  <button
                    key={e}
                    type="button"
                    aria-label={e}
                    aria-pressed={on}
                    onClick={() => {
                      setIcon({ t: "emoji", v: e });
                      setCustom("");
                    }}
                    className={cn(
                      "flex aspect-square items-center justify-center rounded-xl border-2 bg-white text-2xl transition-all duration-150",
                      on ? "scale-105 border-ink bg-sun/60 shadow-hard-sm" : "border-ink/15 hover:border-ink/40"
                    )}
                  >
                    {e}
                  </button>
                );
              })}
            </div>
          )}
          <input
            className={cn("field mt-2 !py-1.5 text-center", custom && icon.t === "emoji" && icon.v === custom && "!border-ink !bg-sun/40")}
            placeholder="😎 ＋ 任意表情"
            value={custom}
            onChange={(e) => {
              // 只保留最后输入的一个字形簇:新表情直接替换旧的
              const gs = graphemes(e.target.value.trim());
              const v = gs.length ? gs[gs.length - 1] : "";
              setCustom(v);
              if (v) setIcon({ t: "emoji", v });
            }}
          />
        </div>
      )}
      {tab === "img" && (
        <div className="mb-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="上传图片图标"
            className="doodle-flat checker press flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden border-dashed"
          >
            {icon.t === "img" ? (
              <ActivityIcon icon={icon} color={color} size={80} />
            ) : (
              <Icon n="image" size={34} />
            )}
          </button>
          <div className="flex flex-col gap-2">
            <Btn color="#55b8ff" onClick={() => fileRef.current?.click()}>
              <Icon n="upload" size={18} /> PNG
            </Btn>
            <span className="text-xs font-bold text-ink-soft">半透明 PNG ✓</span>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/*"
            className="hidden"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      )}
      </div>

      {/* 分组(可选,F-10) */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="text-sm font-black">分组</span>
        {["", ...groupChips].map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={groupOf({ group }) === g}
            onClick={() => setGroup(g)}
            className={cn("press rounded-full border-2 px-2.5 py-1 text-xs font-black", groupOf({ group }) === g ? "border-ink bg-sun shadow-hard-sm" : "border-ink/20 bg-white")}
          >
            {g || "无"}
          </button>
        ))}
        <input
          className="field !w-28 !py-1 !text-sm"
          aria-label="自定义分组"
          placeholder="自定义…"
          maxLength={GROUP_MAX}
          value={groupChips.includes(group) ? "" : group}
          onChange={(e) => setGroup(e.target.value)}
        />
      </div>

      {/* 颜色:默认折叠,点圆点展开调色板;🎲 重新随机一个没用过的颜色 */}
      <ColorPicker
        value={color}
        onChange={chooseColor}
        used={used}
        custom={prefs.customColors ?? []}
        onClearCustom={() => setPrefs({ customColors: [] })}
      />

      {/* 频率 */}
      <div className="doodle mb-4 space-y-3 p-3">
        <Seg<Schedule["kind"]>
          className="w-full"
          value={kind}
          onChange={setKind}
          options={[
            { v: "free", label: "随心" },
            { v: "daily", label: "每天" },
            { v: "weekly", label: "每周" },
            { v: "monthly", label: "每月" },
            { v: "interval", label: "间隔" },
          ]}
        />
        <div key={kind} className="animate-swap">
        {kind === "free" && <div className="flex justify-center py-1"><Doo e="🫧" size={40} /></div>}
        {kind === "daily" && <div className="flex justify-center py-1"><Doo e="📅" size={40} /></div>}
        {kind === "weekly" && (
          <div className="flex justify-between gap-1">
            {WEEK_CN.map((w, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setDays(toggle(days, i))}
                className={cn(
                  "h-10 flex-1 rounded-full border-2 text-sm font-black transition-all duration-150",
                  days.includes(i) ? "border-ink bg-sun shadow-hard-sm" : "border-ink/20 bg-white text-ink-soft"
                )}
              >
                {w}
              </button>
            ))}
          </div>
        )}
        {kind === "monthly" && (
          <div className="grid grid-cols-8 gap-1.5">
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDates(toggle(dates, d))}
                className={cn(
                  "aspect-square rounded-lg border-2 text-xs font-black transition-all duration-150",
                  dates.includes(d) ? "border-ink bg-sun shadow-hard-sm" : "border-ink/15 bg-white text-ink-soft"
                )}
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDates(toggle(dates, 0))}
              className={cn(
                "aspect-square rounded-lg border-2 text-xs font-black transition-all duration-150",
                dates.includes(0) ? "border-ink bg-sun shadow-hard-sm" : "border-ink/15 bg-white text-ink-soft"
              )}
            >
              末
            </button>
          </div>
        )}
        {kind === "interval" && (
          <div className="flex items-center justify-center gap-3">
            <span className="text-sm font-black">每</span>
            <Stepper value={every} onChange={setEvery} min={2} max={90} />
            <span className="text-sm font-black">天</span>
          </div>
        )}
        </div>
      </div>

      {/* 操作 */}
      <div className="flex items-center gap-2">
        {editing && (
          <>
            <RoundBtn
              icon="eyeOff"
              size={46}
              color={editing.archived ? "#d8efff" : "#fff"}
              label="隐藏"
              onClick={() => {
                setArchived(editing.id, !editing.archived);
                toast(editing.archived ? "已显示" : "已隐藏", "👀");
                onClose();
              }}
            />
            <RoundBtn
              icon="trash"
              size={46}
              color={confirmDel ? "#ff7a70" : "#ffd9d4"}
              label="删除"
              onClick={() => {
                if (!confirmDel) return setConfirmDel(true);
                deleteActivity(editing.id);
                toast("已删除", "🗑️");
                onClose();
              }}
            />
          </>
        )}
        <button
          type="button"
          onClick={save}
          className="doodle press flex flex-1 items-center justify-center bg-mint py-2.5"
          aria-label="保存"
        >
          <Icon n="check" size={28} sw={3.4} />
        </button>
      </div>
    </Sheet>
  );
}
