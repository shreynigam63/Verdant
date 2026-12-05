// Starting values for the editable Site Settings and gallery categories.
// These are only used the very first time the database is set up; after that,
// everything is edited in the owner dashboard (Admin → Site settings).

export const DEFAULT_SETTINGS = {
  villaName: "Verdant Villa",
  tagline: "A private hillside retreat with an infinity pool and 360° mountain views",
  intro:
    "Tucked into the green hills of Kashele, near Karjat, Verdant Villa is a private three-bedroom retreat for up to 12 guests. Swim in the infinity pool as the mountains roll out around you, watch the stars from the glass room open to the sky, and slow down in a garden made for long, unhurried days.",
  address: "Villa no. 13, Celeste Villa, Matewadi, Kothimbe Main Road, Kashele Gaon, Maharashtra 410201",
  mapsUrl: "https://share.google/9Lvn0nM3zH55KF2lL",
  mapsQuery: "Celeste Villa, Matewadi, Kothimbe Main Road, Kashele, Maharashtra 410201",
  whatsappNumber: "919967984948",
  phoneDisplay: "+91 99679 84948",
  email: "aksharakhare.career@gmail.com",
  instagramUrl: "https://www.instagram.com/verdant_villa_13/",
  googleReviewsUrl: "https://share.google/9Lvn0nM3zH55KF2lL",
  maxGuests: 12,
  bedrooms: 3,
  amenities: [
    "Infinity pool with 360° mountain views",
    "Glass room open to the sky",
    "Landscaped garden",
    "Free private parking",
    "High-speed Wi-Fi",
    "Air-conditioned bedrooms",
    "Living room with TV and Bluetooth speaker",
    "Kitchen with microwave, kettle and induction cooktop",
    "Board games and badminton",
    "3 bedrooms, sleeps up to 12 guests",
  ],
  checkInTime: "",
  checkOutTime: "",
  houseRules: "",
  seoDescription:
    "Verdant Villa: a private 3-bedroom holiday villa near Karjat with an infinity pool, 360° mountain views and a glass room open to the sky. Sleeps 12. Book direct on WhatsApp.",
};

export const DEFAULT_CATEGORIES = [
  { name: "Pool", slug: "pool" },
  { name: "Glass Room", slug: "glass-room" },
  { name: "Rooms", slug: "rooms" },
  { name: "Living & Dining", slug: "living-dining" },
  { name: "Kitchen", slug: "kitchen" },
  { name: "Garden", slug: "garden" },
  { name: "Bathrooms", slug: "bathrooms" },
  { name: "Exterior", slug: "exterior" },
  { name: "Views", slug: "views" },
  { name: "Amenities", slug: "amenities" },
];
