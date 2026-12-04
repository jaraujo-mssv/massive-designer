const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "none";

/** Names a post by what it is, so its plan entry follows it when rows move. `writer` is the sheet's, not the cell's. */
export const postKey = (writer: string, r: { week: string; author: string; post: string }) =>
  [writer, r.week, r.author, r.post].map(slug).join("/");
