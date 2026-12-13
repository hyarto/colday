import type { IconSpec } from "@/types";
import type { Preset } from "@/lib/petPresets";

/** 新建活动时的「休闲」快捷模板(旅行 / 逛街 / 娱乐):点一下自动填入名称 / 图标 / 颜色(/ 频率)。 */
const d = (v: string): IconSpec => ({ t: "doodle", v });

export const LEISURE_PRESETS: Preset[] = [
  { id: "trip", name: "旅行", icon: d("suitcase"), color: "#55b8ff" },
  { id: "shopping", name: "逛街", icon: d("shopping"), color: "#ff8fc7" },
  { id: "movie", name: "看电影", icon: d("popcorn"), color: "#ff9f43" },
  { id: "ktv", name: "唱K", icon: d("mic"), color: "#a78bfa" },
  { id: "park", name: "游乐园", icon: d("ferris"), color: "#ff7a70" },
  { id: "beach", name: "海边", icon: d("beach"), color: "#2fc7c7" },
  { id: "camp", name: "露营", icon: d("campfire"), color: "#ff9f43" },
  { id: "picnic", name: "野餐", icon: d("picnic"), color: "#8bd450" },
  { id: "bbq", name: "烧烤", icon: d("bbq"), color: "#ff7a70" },
  { id: "hotpot", name: "火锅", icon: d("hotpot"), color: "#ff5c5c" },
  { id: "fishing", name: "钓鱼", icon: d("fishing"), color: "#4ed8a8" },
  { id: "spa", name: "泡温泉", icon: d("spa"), color: "#a78bfa" },
  { id: "bowling", name: "保龄球", icon: d("bowling"), color: "#55b8ff" },
  { id: "billiards", name: "台球", icon: d("billiards"), color: "#4ed8a8" },
  { id: "arcade", name: "街机", icon: d("arcade"), color: "#ffd23f" },
  { id: "show", name: "看演出", icon: d("theater"), color: "#ff8fc7" },
  { id: "museum", name: "逛博物馆", icon: d("museum"), color: "#b48a6a" },
  { id: "zoo", name: "动物园", icon: d("panda"), color: "#8bd450" },
  { id: "kite", name: "放风筝", icon: d("kite"), color: "#ffd23f" },
  { id: "photo", name: "拍照打卡", icon: d("camera"), color: "#55b8ff" },
];
