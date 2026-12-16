import { aggregate } from '../core/Aggregator';
import { exportDb, importDb } from '../core/Database';
import { cleanup } from '../core/Tracker';


Object.assign( globalThis, { aggregate, cleanup, exportDb, importDb } );
