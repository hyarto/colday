import { BASE_COLORS, PALETTE } from "./palette";

/** @deprecated 旧的 10 色;新代码用 palette.ts 的 PALETTE */
export const COLORS = BASE_COLORS;
export { PALETTE };

export const CATS = [
  { id: "food", emoji: "🍜", color: "#ff9f43", name: "餐饮" },
  { id: "drink", emoji: "🧋", color: "#ff8fc7", name: "饮品" },
  { id: "move", emoji: "🚌", color: "#55b8ff", name: "出行" },
  { id: "shop", emoji: "🛍️", color: "#a78bfa", name: "购物" },
  { id: "fun", emoji: "🎮", color: "#4ed8a8", name: "娱乐" },
  { id: "home", emoji: "🏠", color: "#ffd23f", name: "居家" },
  { id: "health", emoji: "💊", color: "#ff7a70", name: "健康" },
  { id: "other", emoji: "✨", color: "#b48a6a", name: "其他" },
];
export const catOf = (id: string) => CATS.find((c) => c.id === id) ?? CATS[CATS.length - 1];

export const MOODS = ["😆", "🙂", "😐", "😕", "😭"];

import { DOODLE_GROUPS } from "./doodles";

export const EMOJI_GROUPS: { id: string; label: string; list: string[] }[] = [
  { id: "sport", label: "🏃", list: ["🏃", "🚴", "🏊", "🧘", "🏋️", "⚽", "🏀", "🎾", "🏐", "🏓", "🏸", "⛳", "🥊", "🛹", "⛸️", "🎿", "🏂", "🧗", "🚶", "🤸", "🏄", "🚣", "🤾", "🥋"] },
  { id: "mind", label: "📚", list: ["📚", "✍️", "💻", "🎨", "🧠", "🎯", "📝", "📖", "🔬", "🔭", "🧮", "🗣️", "🎓", "💡", "📅", "⏰", "📈", "🗂️", "🖊️", "📌", "🧩", "♟️", "🌐", "🔧"] },
  { id: "food", label: "🍜", list: ["🍳", "🥗", "🍎", "☕", "🧋", "💧", "🍜", "🍣", "🍕", "🍔", "🍰", "🍦", "🍫", "🥤", "🍵", "🥛", "🍺", "🍷", "🥑", "🥕", "🍓", "🍉", "🥐", "🍙"] },
  { id: "health", label: "💊", list: ["💊", "🦷", "🧴", "🛌", "😴", "🚿", "🛁", "🧼", "🪥", "🩺", "💉", "🩹", "⚖️", "🧖", "💆", "💇", "💅", "🧘‍♀️", "🌞", "🌙", "😊", "🫶", "🫁", "👀"] },
  { id: "home", label: "🏠", list: ["🏠", "🧹", "🧺", "🛒", "🪴", "🧽", "🗑️", "🛏️", "🪟", "🔑", "🔌", "💡", "🧯", "🪣", "🚪", "📦", "🧸", "🖼️", "🕯️", "🪑", "🛋️", "🧊", "🍽️", "🔨"] },
  { id: "pet", label: "🐾", list: ["🪥", "🛁", "🧶", "🦴", "🥎", "🐕", "🐈", "🐾", "✂️", "🍖", "🥣", "💩", "🩺", "💊", "🐟", "🦜", "🐇", "🐹", "🐢", "🐴", "🐕‍🦺", "🐈‍⬛", "🧼", "🎾"] },
  { id: "pets", label: "🐶", list: ["🐶", "🐱", "🐰", "🐹", "🐦", "🐠", "🐢", "🐴", "🌱", "🌻", "🌷", "🌳", "🍀", "🌵", "🐝", "🦋", "🐞", "🌈", "☔", "❄️", "🔥", "🌊", "⭐", "🌍"] },
  { id: "fun", label: "🎮", list: ["🎮", "🎸", "🎹", "🎧", "🎬", "📷", "🎤", "🎻", "🥁", "🎲", "🧸", "🎁", "🎉", "🎈", "🎪", "🎡", "📺", "📱", "🕹️", "🪁", "🎭", "🎟️", "📞", "💬"] },
  { id: "go", label: "✈️", list: ["✈️", "🚗", "🚌", "🚆", "🚲", "🛵", "⛵", "🏕️", "🗺️", "🧳", "🏖️", "🏔️", "🌅", "🎒", "💰", "💳", "🪙", "🧾", "🏦", "💼", "📬", "⛽", "🅿️", "🛍️"] },
  { id: "travel", label: "🧳", list: ["🧳", "🗺️", "🧭", "🛂", "🏨", "🎫", "🚄", "🚢", "🏝️", "⛺", "🗼", "🗽", "🏯", "🏰", "🌋", "🛫", "🚠", "🛶", "🌄", "📸", "🚐", "🏞️", "🛕", "🎑"] },
  { id: "shop", label: "🛍️", list: ["🛍️", "👗", "👠", "👜", "💄", "🕶️", "👟", "👕", "🧥", "💍", "⌚", "👒", "🏬", "🏪", "🏷️", "🧾", "💳", "🎁", "🛒", "🧴", "💎", "🪞", "👛", "🧦"] },
  { id: "leisure", label: "🎡", list: ["🎡", "🎢", "🎠", "🍿", "🎳", "🎱", "🕹️", "🎭", "🪁", "♨️", "🍖", "🍲", "🧺", "🎣", "🎤", "🎬", "🎰", "🎪", "🛝", "🎨", "🎻", "🧖", "🍻", "🏖️"] },
];
export const EMOJIS = EMOJI_GROUPS.flatMap((g) => g.list);

export const DOODLE_KEYS = [...new Set(DOODLE_GROUPS.flatMap((g) => g.keys))];
