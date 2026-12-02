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

export const images = {
  hero: photo("photo-1730130054404-c2bd8e7038c2", 1800),
  film: photo("photo-1777639629538-b96a43f6690d", 900),
  camera: photo("photo-1760437626278-20388a75b769", 1000),
  city: photo("photo-1754948977336-2a166758a4aa", 1600),
};

export const socialLinks = {
  youtube: "#contact",
  facebook: "#contact",
  instagram: "#contact",
  tiktok: "#contact",
  x: "#contact",
};

export const whatsappNumber = "201016396460";
