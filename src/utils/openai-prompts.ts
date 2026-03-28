export function buildIllustrationPrompt(headline: string): string {
  return [
    'Create a polished editorial-style illustration inspired by this news headline.',
    'Do not include logos, watermarks, or text overlays inside the image.',
    'Use a modern, clean news-feature visual style with cinematic lighting and clear subject focus.',
    `Headline inspiration: "${headline}"`
  ].join(' ');
}
