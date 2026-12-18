import type { Language } from "@/types/prescription";
import { en } from "./en";
import { hi } from "./hi";

export const dictionaries = { en, hi } as const;

export function getDictionary(lang: Language) {
  return dictionaries[lang] ?? dictionaries.en;
}
