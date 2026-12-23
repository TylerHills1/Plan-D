/** System defaults have `tripId: null`. Trip-custom categories carry their trip's ID. */
export interface Category {
  id: string;
  tripId: string | null;
  parentId: string | null;
  name: string;
  sortOrder: number;
}

export interface CategoryListResponse {
  categories: Category[];
}
