// ---------------------------------------------------------------------------
// MESS BOARD — generated from content/mess/*.md
//
// One file per hostel, named by its code: content/mess/H10.md, CVR.md
// Any hostel without a file falls back to the first menu that exists, and the
// Mess page shows a "shared menu" banner so nobody trusts the wrong food.
//
// Shape: MESS[HOSTEL][DAY][MEAL] = { items: string[], extra?: string }
// ---------------------------------------------------------------------------

import generated from './generated/mess.json'
import { NO_CLASS_DATES_MAP } from './info'
import { DAYS_7, isoToDate, todayISO } from '../lib/time'

export const MEALS = [
  {
    key: 'breakfast',
    label: 'BREAKFAST',
    time: '07:30 – 09:00 AM',
    startMins: 7 * 60 + 30,
    endMins: 9 * 60,
    accent: 'var(--color-acid)',
    iconKey: 'breakfast',
  },
  {
    key: 'lunch',
    label: 'LUNCH',
    time: '12:30 – 02:00 PM',
    startMins: 12 * 60 + 30,
    endMins: 14 * 60,
    accent: 'var(--color-orange)',
    iconKey: 'lunch',
  },
  {
    key: 'dinner',
    label: 'DINNER',
    time: '07:30 – 09:00 PM',
    startMins: 19 * 60 + 30,
    endMins: 21 * 60,
    accent: 'var(--color-sky)',
    iconKey: 'dinner',
  },
]

export const HOLIDAY_MEALS = [
  {
    ...MEALS[0],
    time: '09:00 – 10:30 AM',
    startMins: 9 * 60,
    endMins: 10 * 60 + 30,
  },
  {
    ...MEALS[1],
    time: '01:00 – 02:30 PM',
    startMins: 13 * 60,
    endMins: 14 * 60 + 30,
  },
  MEALS[2],
]

export const MESS = generated

/**
 * Returns true if the given day code or ISO date follows holiday mess timings
 * (weekends SAT/SUN or official institute holidays/breaks).
 */
export function isMessHoliday(dayCode, dateIso = null) {
  if (dayCode === 'SAT' || dayCode === 'SUN') return true
  if (dateIso) {
    const ev = NO_CLASS_DATES_MAP[dateIso]
    if (ev && (ev.isHoliday || ev.isBreak)) return true
  }
  return false
}

/** Meal schedule (normal vs holiday timings) for a given day. */
export function mealsForDay(dayCode, dateIso = null) {
  return isMessHoliday(dayCode, dateIso) ? HOLIDAY_MEALS : MEALS
}

/**
 * Check if an official menu exists for a hostel.
 */
export function hasHostelMenu(hostel) {
  return Boolean(MESS[hostel])
}

export function menuFor(hostel, dayKey, overrides = null) {
  const host = MESS[hostel] ?? {}
  const baseDay = host[dayKey] ?? {}
  if (!overrides || !overrides[dayKey]) return baseDay
  return {
    ...baseDay,
    ...overrides[dayKey],
  }
}

/** Which meal is currently active or next up. */
export function currentMeal(mins, dayCode = null, dateIso = null) {
  const meals = mealsForDay(dayCode, dateIso)
  if (mins < meals[0].endMins + 30) return meals[0]
  if (mins < meals[1].endMins + 30) return meals[1]
  return meals[2]
}

/** Check if current time falls within serving hours */
export function isLiveMeal(meal, mins) {
  return mins >= meal.startMins && mins < meal.endMins
}

/**
 * Detailed next meal resolver including real-time serving status,
 * target day code, and next-day rollover after dinner ends.
 */
export function getNextMealInfo(mins, currentDayCode, dateIso = null) {
  const dayIdx = DAYS_7.indexOf(currentDayCode)
  const todayMeals = mealsForDay(currentDayCode, dateIso)

  for (const meal of todayMeals) {
    if (mins < meal.endMins) {
      return { meal, isLive: isLiveMeal(meal, mins), dayCode: currentDayCode, isTomorrow: false }
    }
  }

  // After dinner ends: next meal is Tomorrow's Breakfast
  const nextDayCode = dayIdx !== -1 ? DAYS_7[(dayIdx + 1) % 7] : currentDayCode
  let nextDateIso = null
  if (dateIso) {
    const d = isoToDate(dateIso)
    d.setDate(d.getDate() + 1)
    nextDateIso = todayISO(d)
  }
  const tomorrowMeals = mealsForDay(nextDayCode, nextDateIso)
  return { meal: tomorrowMeals[0], isLive: false, dayCode: nextDayCode, isTomorrow: true }
}
