const base = import.meta.env.BASE_URL;
export const asset = (path) => `${base}${path}`;

export const paints = [
  { id: 'phantom-black', name: 'Phantom Black', color: '#292c32' },
  { id: 'arctic-white', name: 'Arctic White', color: '#e5e7e9' },
  { id: 'electric-blue', name: 'Electric Blue', color: '#176bff' },
  { id: 'titanium-silver', name: 'Titanium Silver', color: '#aeb4bc' },
  { id: 'racing-red', name: 'Racing Red', color: '#e32636' },
];

export const artworks = [
  { id: 'wolf-fury', name: 'Wolf Fury', description: 'The supplied wolf and red claw exterior.' },
  { id: 'horror-claw', name: 'Horror Claw', description: 'A scratch-led artwork concept.' },
  { id: 'carbon-x', name: 'Carbon X', description: 'A geometric carbon-fibre artwork concept.' },
];

// Add a matching sequence here when a genuine configuration is supplied.
export const configurations = {
  'phantom-black/wolf-fury': {
    exteriorStart: 1, exteriorEnd: 170, poster: 166, width: 848,
    galleryFrames: [1, 43, 87, 125, 166],
  },
};

export const configurationKey = (paint, artwork) => `${paint}/${artwork}`;
export const hasConfiguration = (paint, artwork) => Boolean(configurations[configurationKey(paint, artwork)]);
export const getConfiguration = (paint, artwork) => configurations[configurationKey(paint, artwork)];
export const exteriorFrame = (number, paint = 'phantom-black', artwork = 'wolf-fury') =>
  asset(`vehicles/${paint}/${artwork}/exterior/${String(number).padStart(3, '0')}.webp`);
export const interiorFrame = (number) => asset(`vehicles/interior/${String(number).padStart(3, '0')}.webp`);
export const smallFrame = (url) => url.replace(/\.webp$/, '.small.webp');
const frameVariant = (url, variant) => url.replace(/\.webp$/, `.${variant}.webp`);

export function responsiveSet(url, width = 848) {
  const variants = [];
  if (width > 480) variants.push(`${smallFrame(url)} 480w`);
  if (width > 1280) variants.push(`${frameVariant(url, 'medium')} 1280w`);
  if (width > 1920) variants.push(`${frameVariant(url, 'large')} 1920w`);
  variants.push(`${url} ${width}w`);
  return variants.join(', ');
}

// Choose a source-sized variant for the viewport and its pixel density.
export function effectiveFrameWidth(width = 848) {
  const demand = window.innerWidth * (window.devicePixelRatio || 1);
  if (width > 480 && demand <= 480) return 480;
  if (width > 1280 && demand <= 1280) return 1280;
  if (width > 1920 && demand <= 1920) return 1920;
  return width;
}

export function frameForDevice(url, width = 848) {
  const selected = effectiveFrameWidth(width);
  if (selected === width) return url;
  if (selected === 480) return smallFrame(url);
  return frameVariant(url, selected === 1280 ? 'medium' : 'large');
}

export const exteriorFrames = Array.from({ length: 170 }, (_, i) => exteriorFrame(i + 1));
export const interiorFrames = Array.from({ length: 60 }, (_, i) => interiorFrame(i + 171));
export const heroPoster = exteriorFrame(166);

export function getExteriorFrames(paint, artwork) {
  const config = configurations[configurationKey(paint, artwork)];
  return Array.from({ length: config.exteriorEnd - config.exteriorStart + 1 },
    (_, i) => exteriorFrame(config.exteriorStart + i, paint, artwork));
}

export function getHeroPoster(paint, artwork) {
  return exteriorFrame(configurations[configurationKey(paint, artwork)].poster, paint, artwork);
}

export const galleryItems = [
  { title: 'Front reveal', category: 'Exterior', src: exteriorFrame(1), alt: 'Front of the black M4 concept with red headlights' },
  { title: 'Side profile', category: 'Exterior', src: exteriorFrame(43), alt: 'Wolf Fury artwork along the side of the M4 concept' },
  { title: 'Rear signature', category: 'Exterior', src: exteriorFrame(87), alt: 'Rear lights and quad exhaust of the M4 concept' },
  { title: 'Wolf Fury artwork', category: 'Artwork', src: exteriorFrame(125), alt: 'Close view of the wolf artwork and red claw graphics' },
  { title: 'Complete vehicle', category: 'Exterior', src: exteriorFrame(166), alt: 'Full black M4 concept in a red and blue studio' },
  { title: 'Driver cockpit', category: 'Interior', src: interiorFrame(216), alt: 'M4 concept cockpit with steering wheel and red ambient lighting' },
];

export function getGalleryItems(paint, artwork) {
  const config = configurations[configurationKey(paint, artwork)];
  return galleryItems.map((item, index) => index < 5
    ? { ...item, src: exteriorFrame(config.galleryFrames[index], paint, artwork), width: config.width || 848 }
    : { ...item, width: 848 });
}
