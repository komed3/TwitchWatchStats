import type { TrackerOptions, TrackerOptionUpdates } from '../types/options';
import { useDb } from './Database';


export const DEFAULT_OPTIONS = {
  checkpointInterval: 5 * 60 * 1000,
  checkpointTolerance: 5 * 60 * 1000,
  intervalReuseWindow: 30 * 1000,
  cleanupInterval: 60 * 60 * 1000
} as const satisfies TrackerOptions;


export class Options {}
