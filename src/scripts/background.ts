import { aggregate } from '../core/Aggregator';
import { CLEANUP_INTERVAL } from '../core/const';
import { exportDb, importDb } from '../core/Database';
import { cleanup, Tracker } from '../core/Tracker';


const CLEANUP_ALARM = 'tws-cleanup';
void cleanup();


browser.tabs.onRemoved.addListener( tabId => void Tracker.update( tabId, null ) );
browser.webNavigation.onCommitted.addListener( ( { frameId, tabId } ) => frameId === 0 && tabId >= 0 && void Tracker.update( tabId, null ) );
browser.alarms.create( CLEANUP_ALARM, { periodInMinutes: CLEANUP_INTERVAL / 60000 } );
browser.alarms.onAlarm.addListener( ( { name } ) => name === CLEANUP_ALARM && void cleanup() );

Object.assign( globalThis, { aggregate, cleanup, exportDb, importDb } );
