// Keep the first design in sync with the initial data-theme in index.html.
export const designs = [
  { id: 'forest', name: 'Enchanted Forest', portrait: 'zach-forest.png' },
  { id: 'aurora', name: 'Aurora', portrait: 'avatar-aurora.webp' },
  { id: 'sunset', name: 'Sunset', portrait: 'avatar-sunset.webp' },
  { id: 'ocean', name: 'Ocean', portrait: 'avatar-ocean.webp' },
] as const;

export type Scene = (typeof designs)[number]['id'];
