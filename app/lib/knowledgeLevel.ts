export function getKnowledgeLevel(
  percent: number,
  lang: "ky" | "ru" = "ky"
): {
  label: string;
  gradeMark: "5" | "4" | "3" | "2";
  tier: "high" | "mid" | "low" | "poor";
} {
  if (lang === "ru") {
    if (percent >= 85) {
      return { label: "Высокий («5»)", gradeMark: "5", tier: "high" };
    }
    if (percent >= 65) {
      return { label: "Средний («4»)", gradeMark: "4", tier: "mid" };
    }
    if (percent >= 45) {
      return { label: "Удовлетв. («3»)", gradeMark: "3", tier: "low" };
    }
    return { label: "Низкий («2»)", gradeMark: "2", tier: "poor" };
  }

  if (percent >= 85) {
    return { label: "Жогорку («5»)", gradeMark: "5", tier: "high" };
  }
  if (percent >= 65) {
    return { label: "Орто («4»)", gradeMark: "4", tier: "mid" };
  }
  if (percent >= 45) {
    return { label: "Жетиштүү («3»)", gradeMark: "3", tier: "low" };
  }
  return { label: "Төмөн («2»)", gradeMark: "2", tier: "poor" };
}
