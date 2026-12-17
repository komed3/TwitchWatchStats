export interface TrackerOptions {
  checkpointInterval: number;
  checkpointTolerance: number;
  intervalReuseWindow: number;
  cleanupInterval: number;
}

export type TrackerOptionEntries = Array< [ keyof TrackerOptions, number ] >;
export type TrackerOptionUpdates = Partial< TrackerOptions >;
