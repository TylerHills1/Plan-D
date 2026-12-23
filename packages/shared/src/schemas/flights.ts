import { z } from 'zod';
import { parseFlightNumber } from '../flights/number';

export const flightStatusQuerySchema = z.object({
  flight: z
    .string()
    .refine((value) => parseFlightNumber(value) !== null, 'Expected a flight number such as QF79')
    .transform((value) => parseFlightNumber(value)?.code ?? value),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')
    .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), 'Expected a real date'),
});

export type FlightStatusQuery = z.infer<typeof flightStatusQuerySchema>;
