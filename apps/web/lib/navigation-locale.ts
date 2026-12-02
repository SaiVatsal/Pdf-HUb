const labels = {
  en: {
    tools: "Tools",
    appearance: "Theme",
    install: "Install",
    navigation: "Main navigation",
    theme: "Toggle color theme",
  },
  hi: {
    tools: "टूल",
    appearance: "थीम",
    install: "इंस्टॉल",
    navigation: "मुख्य नेविगेशन",
    theme: "रंग थीम बदलें",
  },
  te: {
    tools: "సాధనాలు",
    appearance: "థీమ్",
    install: "ఇన్‌స్టాల్",
    navigation: "ప్రధాన మెనూ",
    theme: "రంగుల థీమ్ మార్చండి",
  },
} as const;
export function navigationLocale(
  languages: readonly string[],
): keyof typeof labels {
  for (const language of languages) {
    const primary = language.toLowerCase().split("-")[0];
    if (primary === "en" || primary === "hi" || primary === "te")
      return primary;
  }
  return "en";
}
export function navigationLabels(locale: keyof typeof labels) {
  return labels[locale];
}
