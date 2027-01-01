/** Neighbours follow exactly the currently displayed (filtered/sorted) mailbox. No wraparound. */
export function mailNeighbours<T extends { id: string }>(visible: readonly T[], id: string) {
  const index = visible.findIndex((message) => message.id === id);
  return {
    previous: index > 0 ? visible[index - 1] ?? null : null,
    next: index >= 0 ? visible[index + 1] ?? null : null,
  };
}