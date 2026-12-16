import { aggregate } from '../core/Aggregator';
import { useDb } from '../core/Database';
import { cleanup } from '../core/Tracker';


Object.assign( globalThis, { aggregate, cleanup, useDb } );
