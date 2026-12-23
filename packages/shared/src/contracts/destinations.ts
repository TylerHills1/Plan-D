import type { PlaceView } from './places';

export interface DestinationView {
  id: string;
  tripId: string;
  sortOrder: number;
  arriveOn: string | null;
  departOn: string | null;
  place: PlaceView;
}
