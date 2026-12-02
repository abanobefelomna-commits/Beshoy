export type Project = {
  id?: string;
  title: string;
  category: string;
  duration: string;
  image: string;
  icon: "camera" | "cart" | "heart" | "music" | "plane" | "star" | "bolt";
  videoUrl?: string;
  youtubeId?: string;
  client?: string;
  description?: string;
  featured?: boolean;
  published?: boolean;
  displayOrder?: number;
};

const photo = (id: string, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export const projects: Project[] = [
  { title: "Epic Journey", category: "Cinematic", duration: "03:24", image: photo("photo-1756641816325-05548188757c"), icon: "camera" },
  { title: "Modern Life", category: "Commercial", duration: "02:18", image: photo("photo-1758956928707-053c043a7b07"), icon: "cart" },
  { title: "Elegance", category: "Fashion", duration: "01:52", image: photo("photo-1778774503911-aac6c3ccf11b"), icon: "heart" },
  { title: "Feel the Music", category: "Music", duration: "04:12", image: photo("photo-1778778985021-b5d69ac092ca"), icon: "music" },
  { title: "Nature Beauty", category: "Travel", duration: "03:10", image: photo("photo-1776698704755-e84d48ce05a5"), icon: "plane" },
  { title: "Tech Review", category: "Product", duration: "02:45", image: photo("photo-1599855129460-58c62b60e3df"), icon: "cart" },
  { title: "Dream Big", category: "Storytelling", duration: "03:20", image: photo("photo-1718536469858-654c9e745bf1"), icon: "star" },
  { title: "Neon Vibes", category: "Creative", duration: "02:37", image: photo("photo-1770847555396-b7ad918ba43d"), icon: "bolt" },
];

export const images = {
  hero: photo("photo-1730130054404-c2bd8e7038c2", 1800),
  film: photo("photo-1777639629538-b96a43f6690d", 900),
  camera: photo("photo-1760437626278-20388a75b769", 1000),
  city: photo("photo-1754948977336-2a166758a4aa", 1600),
};

export const demoVideo = {
  id: "aqz-KE-bpKQ",
  title: "Big Buck Bunny — Blender Foundation short film",
  source: "Verified public demo video by Blender Foundation",
};

export const socialLinks = {
  youtube: "#contact",
  facebook: "#contact",
  instagram: "#contact",
  tiktok: "#contact",
  x: "#contact",
};

export const whatsappNumber = "201016396460";
