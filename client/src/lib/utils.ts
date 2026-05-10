import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 将分转换为元，保留2位小数 */
export function fenToYuan(fen: number): string {
  return (fen / 100).toFixed(2);
}

/** 将分转换为元显示（带¥符号） */
export function formatMoney(fen: number): string {
  return `¥${fenToYuan(fen)}`;
}

/** 将元转换为分（整数） */
export function yuanToFen(yuan: number | string): number {
  return Math.round(Number(yuan) * 100);
}

/** 格式化日期 */
export function formatDate(date: Date | string | number): string {
  return new Date(date).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

/** 格式化日期时间 */
export function formatDateTime(date: Date | string | number): string {
  return new Date(date).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** 状态标签映射 */
export const statusLabels: Record<string, string> = {
  completed: "已完成",
  pending: "待处理",
  cancelled: "已取消",
};

export const changeTypeLabels: Record<string, string> = {
  purchase: "进货",
  sale: "销售",
  adjust: "调整",
};
