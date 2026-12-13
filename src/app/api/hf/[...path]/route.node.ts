import { proxyHF } from "@/lib/hfProxy";

// Node 部署专用（静态导出构建里 pageExtensions 不包含 node.ts，所以此文件不会参与导出）
export const dynamic = "force-dynamic";

const handler = (req: Request) => proxyHF(req);

export const GET = handler;
export const HEAD = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
