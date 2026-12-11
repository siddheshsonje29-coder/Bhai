import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Strips potentially unsafe script/prompt-injection directives from retrieved text
 * before displaying or injecting into system contexts.
 */
export function sanitizeAcademicContent(input: string): string {
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/ignore\s+(all\s+)?previous\s+instructions/gi, "[filtered-instruction]")
    .replace(/system\s*:\s*override/gi, "[filtered-directive]")
    .trim();
}
