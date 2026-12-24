// The checks' own count of the keys in a form file, by place, written from the amendment's words
// ("one row for every key ... by its place in the file (a question inside a group has the same place
// as any other question)"). It is the checks' independent reading, to compare the key table and the
// reader with.
export function keysByPlace(form: unknown): Map<string, number> {
  const counts = new Map<string, number>();
  const visit = (value: unknown, prefix: string): void => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item, prefix);
      return;
    }
    if (value === null || typeof value !== 'object') return;
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      const place = prefix === '' ? key : `${prefix}.${key}`;
      // A group's own questions are questions like any other.
      const counted = prefix === 'pages.sections.questions' && key === 'questions' ? prefix : place;
      counts.set(counted, (counts.get(counted) ?? 0) + 1);
      visit(inner, counted);
    }
  };
  visit(form, '');
  return counts;
}
