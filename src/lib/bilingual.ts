export const bilingualLayoutClass = (english?: string, korean?: string): string => {
  const normalize = (value: string) => value.trim().normalize("NFKC");
  if (!english?.trim() || !korean?.trim()) return "bilingual-stacked";

  const maxLength = Math.max(
    [...normalize(english)].length,
    [...normalize(korean)].length
  );
  return maxLength <= 20 ? "bilingual-inline" : "bilingual-stacked";
};
