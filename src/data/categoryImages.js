// Photos for the "Browse by Category" circles on Home — bundled with the app.
// Drop <category-slug>.jpg (square, 512x512) into src/assets/categories/
// (e.g. ghost-stories.jpg) and it is picked up automatically — no list to edit.
// A category without a file shows its emoji on a colour gradient instead.
const files = import.meta.glob('../assets/categories/*.jpg', { eager: true, import: 'default' });

const bySlug = {};
Object.entries(files).forEach(([path, url]) => {
  bySlug[path.split("/").pop().replace(/\.jpg$/, "")] = url;
});

export const getCategoryImage = (slug) => bySlug[slug] || null;
