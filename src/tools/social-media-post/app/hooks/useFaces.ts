import { useEffect, useState } from "react";

/** The team's cut-outs, by the author's name as the sheets write it: in full, or just a first name. */
export function useFaces() {
  const [team, setTeam] = useState<{ name: string; src: string }[]>([]);
  useEffect(() => {
    fetch("/team-photo/team.json")
      .then((res) => res.json())
      .then(setTeam)
      .catch(() => setTeam([]));
  }, []);
  return (author: string) => {
    const exact = team.find((t) => t.name === author);
    const first = team.filter((t) => t.name.split(" ")[0] === author);
    return (exact ?? (first.length === 1 ? first[0] : undefined))?.src ?? null;
  };
}
