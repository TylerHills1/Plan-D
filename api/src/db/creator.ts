/** Label shown for a creator who has left the trip. */
export const FORMER_MEMBER_LABEL = 'Former Member';

/** Creator columns selected by SELECT_* queries. Aliased so every table uses the same names. */
export interface CreatorColumns {
  creator_id: string | null;
  creator_name: string | null;
  /** 1 when the creator is no longer an active trip member (or never was). */
  creator_former: number | null;
}

/** Name for "Added by". Null hides the label. Former members get a generic label unless the viewer is admin. */
export function toAddedByName(row: CreatorColumns, revealFormerNames: boolean): string | null {
  if (!row.creator_id) return null;
  if (!row.creator_former) return row.creator_name ?? FORMER_MEMBER_LABEL;
  if (revealFormerNames && row.creator_name) return row.creator_name;
  return FORMER_MEMBER_LABEL;
}
