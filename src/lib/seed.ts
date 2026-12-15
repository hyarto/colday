import type { DB } from "@/types";

export const emptyDB = (): DB => ({ v: 1, activities: {}, logs: {}, expenses: {}, days: {}, checkins: {} });
