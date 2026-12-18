import { aggregate } from '../core/Aggregator';
import { exportDb, importDb, validate } from '../core/Database';
import { getOptions, setOptions } from '../core/Options';
import { cleanup, Tracker } from '../core/Tracker';
import type { TWSContext } from '../types/context';
import type { TwitchPageState } from '../types/twitch';


const CLEANUP_ALARM = 'tws-cleanup';

const TWS = {
  info: () => browser.runtime.getManifest(), reload: () => browser.runtime.reload(),
  validate, exportDb, importDb, getOptions, setOptions, aggregate, cleanup
} as const satisfies TWSContext;


Object.assign( globalThis, { TWS } );


browser.runtime.onMessage.addListener( ( message: unknown, { tab, frameId } ) => {
  if ( tab?.id === undefined || ( frameId !== undefined && frameId !== 0 ) ) return;
  if ( ! message || typeof message !== 'object' ) return;

  if ( ( message as { action?: string } ).action === 'get-options' ) return getOptions();

  const state = message as TwitchPageState;
  if ( ! [ 'channel', 'vod', 'other' ].includes( state.type ) ) return;
  return Tracker.update( tab.id, state );
} );

browser.tabs.onRemoved.addListener( tabId => void Tracker.update( tabId, null ) );
browser.webNavigation.onCommitted.addListener( ( { frameId, tabId } ) => frameId === 0 && tabId >= 0 && void Tracker.update( tabId, null ) );
browser.action.onClicked.addListener( () => browser.tabs.create( { url: browser.runtime.getURL( 'dashboard.html' ) } ) );
browser.alarms.onAlarm.addListener( ( { name } ) => name === CLEANUP_ALARM && void cleanup() );

void getOptions().then( ( { cleanupInterval } ) => browser.alarms.create( CLEANUP_ALARM, { periodInMinutes: cleanupInterval / 60000 } ) );
void cleanup();
