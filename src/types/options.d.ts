export interface TrackerOptions {
  checkpointInterval: number;
  checkpointTolerance: number;
  checkpointMaxAge: number;
  intervalReuseWindow: number;
  cleanupInterval: number;
}

export type TrackerOptionUpdates = Partial< Pick< TrackerOptions,
  'checkpointInterval' | 'checkpointTolerance' | 'intervalReuseWindow' | 'cleanupInterval'
> >;
