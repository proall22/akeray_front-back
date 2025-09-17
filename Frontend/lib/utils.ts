import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cnTw(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

