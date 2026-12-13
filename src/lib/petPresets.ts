import type { IconSpec, Schedule } from "@/types";

/** 新建活动时的「宠物」快捷模板:点一下自动填入名称 / 图标 / 颜色(/ 频率)。 */
export interface Preset {
  id: string;
  name: string;
  icon: IconSpec;
  color: string;
  schedule?: Schedule;
}

const d = (v: string): IconSpec => ({ t: "doodle", v });

export const PET_PRESETS: Preset[] = [
  { id: "cat-brush", name: "猫刷牙", icon: d("catbrush"), color: "#55b8ff", schedule: { kind: "daily" } },
  { id: "dog-brush", name: "狗刷牙", icon: d("dogbrush"), color: "#4ed8a8", schedule: { kind: "daily" } },
  { id: "bath", name: "洗澡", icon: d("petbath"), color: "#a78bfa" },
  { id: "play-cat", name: "逗猫", icon: d("yarn"), color: "#ff9f43" },
  { id: "play-dog", name: "玩耍", icon: d("bone"), color: "#ff8fc7" },
  { id: "frisbee", name: "飞盘", icon: d("frisbee"), color: "#ff7a70" },
  { id: "walk", name: "遛狗", icon: d("leash"), color: "#8bd450", schedule: { kind: "daily" } },
  { id: "feed", name: "喂食", icon: d("bowl"), color: "#2fc7c7", schedule: { kind: "daily" } },
  { id: "litter", name: "铲屎", icon: d("litter"), color: "#b48a6a", schedule: { kind: "daily" } },
  { id: "comb", name: "梳毛", icon: d("comb"), color: "#ffd23f" },
  { id: "nails", name: "剪指甲", icon: d("clipper"), color: "#ff8fc7" },
  { id: "vet", name: "看医生", icon: d("vet"), color: "#ff7a70" },
];
