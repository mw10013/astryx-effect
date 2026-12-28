/** A mechanical contractor's service jobs, and the words that name them. */

export type JobStatus =
  | "scheduled"
  | "in_progress"
  | "on_hold"
  | "overdue"
  | "completed";
export type Priority = "urgent" | "high" | "normal";

interface SeedJob {
  readonly id: string;
  readonly summary: string;
  readonly customer: string;
  readonly address: string;
  readonly technician: string;
  readonly status: JobStatus;
  readonly priority: Priority;
  readonly scheduledAt: string;
  /** In whole dollars. */
  readonly quoted: number;
  readonly equipment: string;
}

export interface Job extends Omit<SeedJob, "scheduledAt"> {
  /** Unix milliseconds. */
  readonly scheduledAt: number;
  /** The same instant as a date, which the date filters read. */
  readonly scheduledOn: Date;
}

// Active work first, then completed jobs that make up a site's history.
const SEED: readonly SeedJob[] = [
  {
    id: "SJ-2148",
    summary: "No cooling — rooftop unit 3",
    customer: "Harborview Grand Hotel",
    address: "1200 Harbor Blvd, Bayside",
    technician: "Luis Camarena",
    status: "in_progress",
    priority: "urgent",
    scheduledAt: "2026-07-02T08:00:00Z",
    quoted: 1480,
    equipment: "Trane RTU-3, 25-ton (2019)",
  },
  {
    id: "SJ-2147",
    summary: "Quarterly preventive maintenance",
    customer: "Northgate Dental Group",
    address: "88 Northgate Mall, Suite 210",
    technician: "Dana Whitfield",
    status: "scheduled",
    priority: "normal",
    scheduledAt: "2026-07-02T10:30:00Z",
    quoted: 420,
    equipment: "Carrier split system, 5-ton",
  },
  {
    id: "SJ-2146",
    summary: "Walk-in freezer overshooting setpoint",
    customer: "Beacon Street Bistro",
    address: "412 Beacon St",
    technician: "Marcus Osei",
    status: "on_hold",
    priority: "high",
    scheduledAt: "2026-07-01T13:00:00Z",
    quoted: 2150,
    equipment: "Kolpak walk-in, Copeland compressor",
  },
  {
    id: "SJ-2145",
    summary: "Thermostat replacement, suite 400",
    customer: "Pinnacle Property Mgmt",
    address: "500 Commerce Tower, Floor 4",
    technician: "Dana Whitfield",
    status: "scheduled",
    priority: "normal",
    scheduledAt: "2026-07-02T14:00:00Z",
    quoted: 310,
    equipment: "Honeywell T6 Pro (2 units)",
  },
  {
    id: "SJ-2144",
    summary: "Boiler pilot fails to stay lit",
    customer: "Elm & 5th Lofts",
    address: "501 Elm St",
    technician: "Luis Camarena",
    status: "overdue",
    priority: "high",
    scheduledAt: "2026-07-01T09:00:00Z",
    quoted: 760,
    equipment: "Weil-McLain CGa boiler (2011)",
  },
  {
    id: "SJ-2143",
    summary: "Condenser coil cleaning",
    customer: "Riverside Athletic Club",
    address: "9 Riverside Way",
    technician: "Priya Raman",
    status: "scheduled",
    priority: "normal",
    scheduledAt: "2026-07-03T07:30:00Z",
    quoted: 540,
    equipment: "Lennox RTU, 20-ton (2018)",
  },
  {
    id: "SJ-2142",
    summary: "Intermittent short cycling",
    customer: "Harborview Grand Hotel",
    address: "1200 Harbor Blvd, Bayside",
    technician: "Marcus Osei",
    status: "on_hold",
    priority: "high",
    scheduledAt: "2026-07-01T15:30:00Z",
    quoted: 890,
    equipment: "Trane RTU-1, 25-ton (2019)",
  },
  {
    id: "SJ-2141",
    summary: "Emergency steam leak, basement",
    customer: "Elm & 5th Lofts",
    address: "501 Elm St",
    technician: "Priya Raman",
    status: "in_progress",
    priority: "urgent",
    scheduledAt: "2026-07-01T06:00:00Z",
    quoted: 3200,
    equipment: "Weil-McLain CGa boiler (2011)",
  },
  {
    id: "SJ-2140",
    summary: "Annual fire damper inspection",
    customer: "Pinnacle Property Mgmt",
    address: "500 Commerce Tower, Floor 4",
    technician: "Dana Whitfield",
    status: "scheduled",
    priority: "normal",
    scheduledAt: "2026-07-06T09:00:00Z",
    quoted: 1250,
    equipment: "Building-wide duct network",
  },
  {
    id: "SJ-2139",
    summary: "Ice machine not producing",
    customer: "Beacon Street Bistro",
    address: "412 Beacon St",
    technician: "Luis Camarena",
    status: "overdue",
    priority: "urgent",
    scheduledAt: "2026-06-30T11:00:00Z",
    quoted: 680,
    equipment: "Hoshizaki KM-660, air cooled",
  },
  {
    id: "SJ-2138",
    summary: "Makeup air unit rebalancing",
    customer: "Northgate Dental Group",
    address: "88 Northgate Mall, Suite 210",
    technician: "Priya Raman",
    status: "scheduled",
    priority: "normal",
    scheduledAt: "2026-07-07T13:00:00Z",
    quoted: 495,
    equipment: "Greenheck MAU, 4000 CFM",
  },
  {
    id: "SJ-2137",
    summary: "Chiller low refrigerant alarm",
    customer: "Summit Medical Plaza",
    address: "77 Summit Ridge Rd",
    technician: "Marcus Osei",
    status: "in_progress",
    priority: "urgent",
    scheduledAt: "2026-07-01T08:30:00Z",
    quoted: 4100,
    equipment: "Daikin air-cooled chiller, 80-ton",
  },
  {
    id: "SJ-2136",
    summary: "VAV box actuator replacement",
    customer: "Summit Medical Plaza",
    address: "77 Summit Ridge Rd",
    technician: "Dana Whitfield",
    status: "scheduled",
    priority: "high",
    scheduledAt: "2026-07-03T10:00:00Z",
    quoted: 720,
    equipment: "Titus VAV, zones 12–15",
  },
  {
    id: "SJ-2135",
    summary: "Exhaust fan bearing noise",
    customer: "Riverside Athletic Club",
    address: "9 Riverside Way",
    technician: "Luis Camarena",
    status: "on_hold",
    priority: "normal",
    scheduledAt: "2026-06-30T14:30:00Z",
    quoted: 380,
    equipment: "Greenheck exhaust fan, pool deck",
  },
  {
    id: "SJ-2134",
    summary: "Humidifier control board fault",
    customer: "Summit Medical Plaza",
    address: "77 Summit Ridge Rd",
    technician: "Priya Raman",
    status: "overdue",
    priority: "high",
    scheduledAt: "2026-06-29T09:30:00Z",
    quoted: 1340,
    equipment: "DriSteem steam humidifier",
  },
  {
    id: "SJ-2133",
    summary: "Rooftop economizer stuck closed",
    customer: "Northgate Dental Group",
    address: "88 Northgate Mall, Suite 210",
    technician: "Marcus Osei",
    status: "scheduled",
    priority: "normal",
    scheduledAt: "2026-07-08T08:00:00Z",
    quoted: 610,
    equipment: "Carrier split system, 5-ton",
  },
  {
    id: "SJ-2132",
    summary: "Hot water recirculation pump seized",
    customer: "Elm & 5th Lofts",
    address: "501 Elm St",
    technician: "Dana Whitfield",
    status: "in_progress",
    priority: "high",
    scheduledAt: "2026-07-01T12:00:00Z",
    quoted: 950,
    equipment: "Taco 007 circulator",
  },
  {
    id: "SJ-2131",
    summary: "Split system quote, new tenant build",
    customer: "Pinnacle Property Mgmt",
    address: "500 Commerce Tower, Floor 4",
    technician: "Priya Raman",
    status: "scheduled",
    priority: "normal",
    scheduledAt: "2026-07-09T11:00:00Z",
    quoted: 8600,
    equipment: "Proposed: Mitsubishi VRF, 6 zones",
  },
  {
    id: "SJ-2101",
    summary: "Compressor contactor replacement",
    customer: "Harborview Grand Hotel",
    address: "1200 Harbor Blvd, Bayside",
    technician: "Marcus Osei",
    status: "completed",
    priority: "high",
    scheduledAt: "2026-06-24T09:00:00Z",
    quoted: 640,
    equipment: "Trane RTU-3, 25-ton (2019)",
  },
  {
    id: "SJ-2095",
    summary: "Pool dehumidifier service",
    customer: "Riverside Athletic Club",
    address: "9 Riverside Way",
    technician: "Dana Whitfield",
    status: "completed",
    priority: "normal",
    scheduledAt: "2026-06-22T08:00:00Z",
    quoted: 720,
    equipment: "Seresco NP series dehumidifier",
  },
  {
    id: "SJ-2088",
    summary: "Refrigerant leak diagnostic",
    customer: "Beacon Street Bistro",
    address: "412 Beacon St",
    technician: "Luis Camarena",
    status: "completed",
    priority: "normal",
    scheduledAt: "2026-06-18T11:00:00Z",
    quoted: 390,
    equipment: "Kolpak walk-in, Copeland compressor",
  },
  {
    id: "SJ-2081",
    summary: "Chiller annual certification",
    customer: "Summit Medical Plaza",
    address: "77 Summit Ridge Rd",
    technician: "Priya Raman",
    status: "completed",
    priority: "high",
    scheduledAt: "2026-06-15T07:00:00Z",
    quoted: 2450,
    equipment: "Daikin air-cooled chiller, 80-ton",
  },
  {
    id: "SJ-2067",
    summary: "RTU belt and filter service",
    customer: "Pinnacle Property Mgmt",
    address: "500 Commerce Tower, Floor 4",
    technician: "Dana Whitfield",
    status: "completed",
    priority: "normal",
    scheduledAt: "2026-06-12T08:30:00Z",
    quoted: 280,
    equipment: "York RTU, 15-ton (2016)",
  },
  {
    id: "SJ-2044",
    summary: "Cooling tower fan bearing replacement",
    customer: "Harborview Grand Hotel",
    address: "1200 Harbor Blvd, Bayside",
    technician: "Marcus Osei",
    status: "completed",
    priority: "high",
    scheduledAt: "2026-05-28T07:30:00Z",
    quoted: 1120,
    equipment: "BAC cooling tower, cell 2",
  },
  {
    id: "SJ-2019",
    summary: "Spring maintenance visit",
    customer: "Northgate Dental Group",
    address: "88 Northgate Mall, Suite 210",
    technician: "Dana Whitfield",
    status: "completed",
    priority: "normal",
    scheduledAt: "2026-04-15T10:00:00Z",
    quoted: 420,
    equipment: "Carrier split system, 5-ton",
  },
];

const DAY = 86_400_000;

/**
 * The page's fixed "now", three weeks before the last job: the site prerenders
 * the page, so a real clock would draw something else in the browser.
 */
export const NOW =
  Math.max(...SEED.map(({ scheduledAt }) => Date.parse(scheduledAt))) -
  21 * DAY;

/** Past work is no longer scheduled, and old work is no longer under way. */
const statusAt = (status: JobStatus, when: number): JobStatus => {
  if (when > NOW) return "scheduled";
  const isRecent = when > NOW - 45 * DAY;
  if (status === "scheduled") return isRecent ? "overdue" : "completed";
  return status === "in_progress" && !isRecent ? "completed" : status;
};

/** The seed repeated back through the calendar, for a list worth scrolling. */
export const JOBS: readonly Job[] = Array.from({ length: 5 }, (_, cycle) =>
  SEED.map((job, index): Job => {
    const daysBack = cycle === 0 ? 0 : cycle * 37 + ((index * 13) % 29);
    const when = Date.parse(job.scheduledAt) - daysBack * DAY;
    return {
      ...job,
      id:
        cycle === 0
          ? job.id
          : `SJ-${String(1999 - (cycle - 1) * SEED.length - index)}`,
      status: statusAt(job.status, when),
      scheduledAt: when,
      scheduledOn: new Date(when),
      quoted: cycle === 0 ? job.quoted : job.quoted + ((index * 17) % 9) * 10,
    };
  }),
).flat();

const distinct = (values: readonly string[]) =>
  [...new Set(values)].toSorted((a, b) => a.localeCompare(b, "en"));

export const TECHNICIANS = distinct(JOBS.map(({ technician }) => technician));
export const CUSTOMERS = distinct(JOBS.map(({ customer }) => customer));

export const STATUS_LABEL: Readonly<Record<JobStatus, string>> = {
  scheduled: "Scheduled",
  in_progress: "In progress",
  on_hold: "On hold",
  overdue: "Overdue",
  completed: "Completed",
};

export const PRIORITY_LABEL: Readonly<Record<Priority, string>> = {
  urgent: "Urgent",
  high: "High",
  normal: "Normal",
};

/** The next step the details panel offers. */
export const NEXT_ACTION: Readonly<Record<JobStatus, string>> = {
  scheduled: "Dispatch technician",
  in_progress: "Mark complete",
  on_hold: "Check parts order",
  overdue: "Reschedule",
  completed: "Create follow-up",
};

const DAY_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

const formatTime = (when: number) => {
  const date = new Date(when);
  const hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${String(hours % 12 === 0 ? 12 : hours % 12)}:${minutes}${hours < 12 ? "am" : "pm"}`;
};

export const formatDate = (when: number) => DATE_FORMAT.format(when);
export const formatScheduled = (when: number) =>
  `${DAY_FORMAT.format(when)}, ${formatTime(when)}`;
export const formatScheduledInFull = (when: number) =>
  `${formatDate(when)}, ${formatTime(when)}`;
export const formatMoney = (amount: number) =>
  `$${amount.toLocaleString("en-US")}`;
