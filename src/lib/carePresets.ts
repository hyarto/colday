import type { IconSpec } from "@/types";
import type { Preset } from "@/lib/petPresets";

/**
 * 新建活动时的「清洁 / 护理」快捷模板(M18):点一下自动填入名称 / 图标 / 颜色 / 频率。
 * weekly 的 days: 0=周一 … 6=周日。
 */
const d = (v: string): IconSpec => ({ t: "doodle", v });

/** 🧹 日常清洁(家务) */
export const CLEAN_PRESETS: Preset[] = [
  { id: "mop", name: "拖地", icon: d("mop"), color: "#55b8ff", schedule: { kind: "weekly", days: [5] } },
  { id: "vacuum", name: "吸尘", icon: d("vacuum"), color: "#a78bfa", schedule: { kind: "weekly", days: [2, 5] } },
  { id: "laundry", name: "洗衣服", icon: d("laundry"), color: "#2fc7c7", schedule: { kind: "weekly", days: [1, 5] } },
  { id: "iron", name: "熨衣服", icon: d("iron"), color: "#ff9f43", schedule: { kind: "weekly", days: [6] } },
  { id: "dish", name: "洗碗", icon: d("dish"), color: "#4ed8a8", schedule: { kind: "daily" } },
  { id: "trash", name: "倒垃圾", icon: d("trash"), color: "#b48a6a", schedule: { kind: "daily" } },
  { id: "toilet", name: "刷马桶", icon: d("toilet"), color: "#8bd450", schedule: { kind: "weekly", days: [6] } },
  { id: "wipe", name: "擦桌子", icon: d("sponge"), color: "#ffd23f", schedule: { kind: "daily" } },
  { id: "dust", name: "除尘", icon: d("duster"), color: "#ff8fc7", schedule: { kind: "weekly", days: [5] } },
  { id: "disinfect", name: "消毒", icon: d("spray"), color: "#ff7a70", schedule: { kind: "weekly", days: [0] } },
  { id: "bucket", name: "大扫除", icon: d("bucket"), color: "#55b8ff", schedule: { kind: "monthly", dates: [1] } },
  { id: "gloves", name: "洗厨房", icon: d("gloves"), color: "#ff9f43", schedule: { kind: "weekly", days: [6] } },
];

/** 🧴 盥洗 + 个人护理 */
export const CARE_PRESETS: Preset[] = [
  { id: "brush", name: "刷牙", icon: d("toothbrush"), color: "#55b8ff", schedule: { kind: "daily" } },
  { id: "floss", name: "牙线", icon: d("floss"), color: "#ff8fc7", schedule: { kind: "daily" } },
  { id: "face", name: "洗脸", icon: d("faucet"), color: "#2fc7c7", schedule: { kind: "daily" } },
  { id: "handwash", name: "洗手", icon: d("handwash"), color: "#4ed8a8" },
  { id: "bath", name: "洗澡", icon: d("bathtub"), color: "#a78bfa", schedule: { kind: "daily" } },
  { id: "hair", name: "洗头", icon: d("shampoo"), color: "#8bd450", schedule: { kind: "weekly", days: [1, 3, 5] } },
  { id: "shave", name: "剃须", icon: d("razor"), color: "#ff9f43", schedule: { kind: "weekly", days: [0, 2, 4] } },
  { id: "skin", name: "护肤", icon: d("cream"), color: "#ff8fc7", schedule: { kind: "daily" } },
  { id: "lotion", name: "涂身体乳", icon: d("lotion"), color: "#ffd23f" },
  { id: "mask", name: "敷面膜", icon: d("facemask"), color: "#a78bfa", schedule: { kind: "weekly", days: [6] } },
  { id: "sunscreen", name: "防晒", icon: d("sunscreen"), color: "#ff9f43", schedule: { kind: "daily" } },
  { id: "lip", name: "润唇", icon: d("lipbalm"), color: "#ff7a70" },
  { id: "nails", name: "美甲", icon: d("nailpolish"), color: "#ff8fc7", schedule: { kind: "weekly", days: [6] } },
  { id: "dry", name: "吹头发", icon: d("hairdryer"), color: "#55b8ff" },
  { id: "comb", name: "梳头", icon: d("hairbrush"), color: "#b48a6a" },
  { id: "eyes", name: "滴眼药水", icon: d("eyedrops"), color: "#2fc7c7" },
  { id: "ears", name: "清理耳朵", icon: d("cottonswab"), color: "#ffd23f", schedule: { kind: "weekly", days: [6] } },
  { id: "makeup", name: "化妆", icon: d("makeupbrush"), color: "#ff7a70" },
  { id: "perfume", name: "喷香水", icon: d("perfume"), color: "#a78bfa" },
  { id: "mirror", name: "照镜子", icon: d("handmirror"), color: "#55b8ff" },
];
