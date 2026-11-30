/**
 * What /social-media-kit shows. Each banner and the avatar is an Images project (public/image-projects/<id>/; the
 * banners share _social-kit/), so the page shows and downloads them through the render API and edits them in /images.
 * Sizes are the ones each platform asks for, and must match the project's meta.json.
 */

/**
 * Where the profile photo (or a company Page's logo) sits over a banner on desktop, for the previews: `left`, `size`
 * and `ring` (the border in the page's colour around it) as fractions of the banner's width, `top` of its height.
 */
export interface PhotoSpot {
  shape: "circle" | "square";
  left: number;
  top: number;
  size: number;
  ring: number;
}

export type Platform = "linkedin" | "x";

export interface KitBanner {
  id: string;
  /** Whose logo the section's title shows. */
  platform: Platform;
  /** The page section and its ?item= link. */
  section: string;
  name: string;
  width: number;
  height: number;
  /** The downloaded file's name. */
  file: string;
  photo: PhotoSpot;
  /** A person's profile: the preview shows PERSON_PHOTO as the example, linked to /team-photo, not the Massive avatar. */
  person?: boolean;
  /** The name under the banner in the preview. */
  profileName: string;
}

export const BANNERS: KitBanner[] = [
  {
    id: "banner-linkedin-profile",
    platform: "linkedin",
    section: "linkedin-profile",
    name: "LinkedIn profile banner",
    width: 1584,
    height: 396,
    file: "massive-linkedin-profile-banner.jpg",
    // ManyPixels measured the photo on desktop (October 2026) at x 56 to 360 and y 212 to the bottom of a 1584 × 396
    // banner. The phone app lays it out differently.
    photo: { shape: "circle", left: 56 / 1584, top: 212 / 396, size: 304 / 1584, ring: 0.005 },
    person: true,
    profileName: "Jason Grad",
  },
  {
    id: "banner-linkedin-company",
    platform: "linkedin",
    section: "linkedin-company",
    name: "LinkedIn company cover",
    width: 1512,
    height: 256,
    file: "massive-linkedin-company-cover.jpg",
    // ManyPixels measured the logo on desktop (October 2026) at x 45 to 286 and y 134 to the bottom of a 1512 × 256
    // cover, the size in LinkedIn's Page image specs. The phone app lays it out differently.
    photo: { shape: "square", left: 45 / 1512, top: 134 / 256, size: 241 / 1512, ring: 0.004 },
    profileName: "Massive",
  },
  {
    id: "banner-x",
    platform: "x",
    section: "x",
    name: "X header",
    width: 1500,
    height: 500,
    file: "massive-x-header.jpg",
    // X's desktop profile: a 600 × 200 header, a 134 px photo with a 4 px ring, 20 px from the left, centred on the
    // header's bottom edge. X publishes no numbers, so this is approximate. On phones the app also crops the sides, to
    // about the centre 1200 × 400.
    photo: { shape: "circle", left: 20 / 600, top: 1 - (134 / 600) * 1.5, size: 134 / 600, ring: 4 / 600 },
    person: true,
    profileName: "Jason Grad",
  },
];

/**
 * The example photo on a person's profile previews (LinkedIn profile and X): Jason Grad's cut-out from the Team Photo
 * tool, on that tool's first ground (Peach), as his team photo has it.
 */
export const PERSON_PHOTO = { src: "/team-photo/profile-jason-grad.webp", ground: "#FFD6C2" };

export const AVATAR_ID = "avatar-massive";
export const AVATAR_SIZE = 400;

export interface KitAvatar {
  /** The avatar project's `ground` value. */
  ground: "dark" | "light";
  name: string;
  file: string;
}

export const AVATARS: KitAvatar[] = [
  { ground: "dark", name: "Dark", file: "massive-avatar-dark.jpg" },
  { ground: "light", name: "Light", file: "massive-avatar-light.jpg" },
];

/** The avatar's render link. Dark is the project's default, so its canonical link has no `ground`. */
export const avatarQuery = (avatar: KitAvatar) => (avatar.ground === "dark" ? "" : `ground=${avatar.ground}`);
