import type { Category, SuggestionStatus } from '@plan-d/shared';

export const STATUS_LABEL: Record<SuggestionStatus, string> = {
  proposed: 'Proposed',
  discussing: 'Discussing',
  approved: 'Approved',
  rejected: 'Rejected',
  pre_agreed: 'Pre-agreed',
};

export const STATUS_FILTERS: SuggestionStatus[] = ['proposed', 'discussing', 'approved', 'rejected', 'pre_agreed'];

export function isOpen(status: SuggestionStatus): boolean {
  return status === 'proposed' || status === 'discussing';
}

/** Parents first, then their children, in sort order. Works for any category tree. */
export function categoryOptions(categories: Category[]): { id: string; label: string }[] {
  const byParent = new Map<string | null, Category[]>();
  for (const category of categories) {
    const siblings = byParent.get(category.parentId) ?? [];
    siblings.push(category);
    byParent.set(category.parentId, siblings);
  }
  for (const siblings of byParent.values()) siblings.sort((a, b) => a.sortOrder - b.sortOrder);

  const options: { id: string; label: string }[] = [];
  for (const parent of byParent.get(null) ?? []) {
    options.push({ id: parent.id, label: parent.name });
    for (const child of byParent.get(parent.id) ?? []) {
      options.push({ id: child.id, label: `${parent.name} › ${child.name}` });
    }
  }
  return options;
}
