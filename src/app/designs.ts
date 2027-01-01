// Keep the first design in sync with the initial data-theme in index.html.
export const designs = [
  { id: 'forest', name: 'Enchanted Forest', portrait: 'zach-forest.png' },
  { id: 'aurora', name: 'Aurora', portrait: 'zach-aurora.png' },
  { id: 'sunset', name: 'Sunset', portrait: 'zach-sunset.png' },
  { id: 'ocean', name: 'Ocean', portrait: 'zach-ocean.png' },
] as const;

export type Scene = (typeof designs)[number]['id'];
