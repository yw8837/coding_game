import type {Ticket} from './cafe-rush.ts';

/** Same orders, same deadlines. Only the number of available couriers changes. */
export const WEEKEND_SHIFTS=['sat-day','sat-night','sun-day','sun-night'] as const;
export type WeekendShift=typeof WEEKEND_SHIFTS[number];
export const WEEKEND_LIMIT=124;

const saturday:readonly Ticket[]=[
 {stop:'bookshop',cups:2,due:8,walk:3},
 {stop:'flowers',cups:1,due:16,walk:5},
 {stop:'bakery',cups:3,due:9,walk:1},
];
const sunday:readonly Ticket[]=[
 {stop:'museum',cups:1,due:5,walk:2},
 {stop:'flowers',cups:2,due:21,walk:5},
 {stop:'clinic',cups:4,due:14,walk:2},
 {stop:'bookshop',cups:3,due:12,walk:3},
];

export const weekendShifts={
 'sat-day':{tickets:saturday,target:19,solo:false},
 'sat-night':{tickets:saturday,target:28,solo:true},
 'sun-day':{tickets:sunday,target:32,solo:false},
 'sun-night':{tickets:sunday,target:42,solo:true},
} as const;

export function isWeekendShift(id:string):id is WeekendShift{
 return Object.hasOwn(weekendShifts,id);
}
