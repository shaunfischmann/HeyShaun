// Finale: "Say hello!" line breaking. Pure: no DOM access.

/**
 * Split the heading at its first space for the stacked phone layout, but only when both parts
 * are real words: "Say hello!" → ["Say", "hello!"], while "Coucou !" stays on one line.
 */
export function sayLines(heading: string): string[] {
  const i = heading.indexOf(" ");
  if (i < 0) return [heading];
  const first = heading.slice(0, i);
  const rest = heading.slice(i + 1);
  return first.length > 1 && rest.length > 1 ? [first, rest] : [heading];
}
