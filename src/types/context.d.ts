import type { DatabaseExport } from './database';
import type { TrackerOptions, TrackerOptionUpdates } from './options';


export interface TWSContext {
  info () : browser._manifest.WebExtensionManifest;
  reload () : void;
  validate ( data: unknown ) : asserts data is DatabaseExport;
  exportDb () : Promise< DatabaseExport >;
  importDb ( data: unknown ) : Promise< void >;
  getOptions () : Promise< TrackerOptions >;
  setOptions ( updates: TrackerOptionUpdates ) : Promise< TrackerOptions >;
  aggregate () : Promise< void >;
  cleanup () : Promise< void >;
}
