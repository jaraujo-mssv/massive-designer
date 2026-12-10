/** One post in a writer's sheet: a row of the snapshot, by column. */
export interface SheetRow {
  /** Row number in the sheet (the header is row 1). */
  row: number;
  week: string;
  writer: string;
  author: string;
  post: string;
  tier: string;
  pillar: string;
  why: string;
  draft: string;
  source: string;
  media: string;
  asset: string;
  status: string;
  clears: string;
  reviewerNotes: string;
  authorNotes: string;
  scheduled: string;
  live: string;
  /** Short hash of the draft, to spot one that changed after its image was made. */
  draftHash: string;
}

/** A writer's sheet and its latest snapshot. */
export interface WriterSheet {
  id: string;
  name: string;
  sheetId: string;
  gid: number;
  /** When the snapshot was taken (ms), or null without one. */
  takenAt: number | null;
  rows: SheetRow[];
}

export type Method = "capture" | "build" | "generate" | "hybrid" | "reuse" | "none";

/** Our layer over a post: what its image is and how far it got. */
export interface PlanEntry {
  method?: Method;
  /** What the image shows. */
  concept?: string;
  /** Its project in /images. */
  project?: string;
  /** The finished image, relative to output/social/. */
  file?: string;
  /** Its Drive link, to paste into Asset. */
  drive?: string;
  /** What it's waiting for. */
  blocker?: string;
  /** Anything to know about it: where figures come from, what to check. */
  note?: string;
  /** The draft the image was made from. */
  draftHash?: string;
  /** The post on the author's LinkedIn, once it's live. */
  linkedin?: LinkedInPost;
}

/** A live post, found on the author's LinkedIn activity and matched to its row by text. */
export interface LinkedInPost {
  url: string;
  /** What went out with it: our image (the Asset's, or the file or project's), another image, or none. */
  image: "ours" | "other" | "none";
  /** What differs: a crop, a rewrite, whose image it was. */
  note?: string;
  /** When it was checked, as YYYY-MM-DD. */
  checked: string;
}

/** An author as their LinkedIn profile shows them, for the Content Queue's mockups. */
export interface AuthorProfile {
  /** Their name on LinkedIn. */
  name: string;
  /** linkedin.com/in/<handle> */
  handle: string;
  headline: string;
  /** Their profile photo, relative to output/social/. */
  photo?: string;
}

export interface SocialPosts {
  writers: WriterSheet[];
  plan: Record<string, PlanEntry>;
  /** By the Author cell as the sheets write it: a full name, or just a first name. */
  authors: Record<string, AuthorProfile>;
  /** Files under output/social/ that the plan names and that exist. */
  files: string[];
}
