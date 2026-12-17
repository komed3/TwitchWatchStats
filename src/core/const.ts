import type { TrackerOptions } from '../types/options';


export const DEFAULT_OPTIONS = {
  checkpointInterval: 5 * 60 * 1000,
  checkpointTolerance: 5 * 60 * 1000,
  intervalReuseWindow: 30 * 1000,
  cleanupInterval: 60 * 60 * 1000
} as const satisfies TrackerOptions;

export const OPTION_LIMITS = {
  checkpointInterval: [ 30_000, 7_200_000 ],
  checkpointTolerance: [ 60_000, 900_000 ],
  intervalReuseWindow: [ 0, 300_000 ],
  cleanupInterval: [ 1_800_000, 21_600_000 ]
} as const;
