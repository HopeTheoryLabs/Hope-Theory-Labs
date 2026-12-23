export function splitRevealWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}
