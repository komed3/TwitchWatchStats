import type { TrackerOptions, TrackerOptionUpdates } from '../types/options';
import { useDb } from './Database';


export const DEFAULT_OPTIONS = {
  checkpointInterval: 5 * 60 * 1000,
  checkpointTolerance: 5 * 60 * 1000,
  intervalReuseWindow: 30 * 1000,
  cleanupInterval: 60 * 60 * 1000
} as const satisfies TrackerOptions;


const OPTION_LIMITS = {
  checkpointInterval: [ 30 * 1000, 2 * 60 * 60 * 1000 ],
  checkpointTolerance: [ 60 * 1000, 15 * 60 * 1000 ],
  intervalReuseWindow: [ 0, 5 * 60 * 1000 ],
  cleanupInterval: [ 30 * 60 * 1000, 6 * 60 * 60 * 1000 ]
} as const;


export class Options {}
