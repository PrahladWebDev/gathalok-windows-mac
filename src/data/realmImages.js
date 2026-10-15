// Country photos for the Realms page — bundled with the app, no internet needed.
// Drop <country-name-lowercase-with-dashes>.jpg (800x600) into src/assets/realms/
// (e.g. united-kingdom.jpg) and it is picked up automatically — no list to edit.
// A country without a file shows a colour gradient instead.
const files = import.meta.glob('../assets/realms/*.jpg', { eager: true, import: 'default' });

const bySlug = {};
Object.entries(files).forEach(([path, url]) => {
  bySlug[path.split("/").pop().replace(/\.jpg$/, "")] = url;
});

export const getRealmImage = (countryName) =>
  bySlug[String(countryName).toLowerCase().replace(/\s+/g, "-")] || null;
