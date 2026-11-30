import { DEFAULT_SEASONAL } from './stamps'
import type { EventInfo } from './types'

/**
 * Event details. There is no server, so edit them here and redeploy.
 * - eventDate (year-month-day) is printed on the passport and the postcard postmark.
 * - The seasonal stamp: seasonalTitle is the activity name, seasonalStampText the capitals in the
 *   middle of the stamp (one line per row, up to 3), seasonalPrompt the instructions (one paragraph per line).
 */
export const EVENT: EventInfo = {
  name: 'Postcards from Singapore',
  eventDate: '2026-11-28',
  seasonalTitle: DEFAULT_SEASONAL.title,
  seasonalStampText: DEFAULT_SEASONAL.stampText,
  seasonalPrompt: DEFAULT_SEASONAL.prompt,
}
