import type { BookingCategory } from '../../../lib/bookingCategories';

/** Wallet header colour per category. Flights uses the existing accent token. White text on each base is at least 8:1. */
export const CATEGORY_THEME: Record<BookingCategory, string> = {
  flights: 'bg-accent hover:bg-[#1F4F3F]',
  stays: 'bg-[#523E19] hover:bg-[#634B1E]',
  transport: 'bg-[#1D334A] hover:bg-[#284563]',
  activities: 'bg-[#3A2342] hover:bg-[#4D3057]',
  food: 'bg-[#472228] hover:bg-[#5E2E36]',
  other: 'bg-[#2C2A29] hover:bg-[#3D3A39]',
};

export const PASS_HEADER_BASE = 'border-t border-white/20 text-white';
