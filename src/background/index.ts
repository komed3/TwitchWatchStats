import { aggregateStats } from '../aggregation';
import { exportDatabase } from '../database';
import type { TwitchStateMessage } from '../types/tracking';
import { checkpointTracker, handleTwitchState, initTracker, removeTab } from './tracker';


Object.assign( globalThis, { aggregateStats, checkpointTracker, exportDatabase } );


browser.action.onClicked.addListener( () => {
  browser.tabs.create( { url: browser.runtime.getURL( 'dashboard.html' ) } );
} );


browser.runtime.onMessage.addListener( ( message, sender ) => {
  if ( ! message || typeof message !== 'object' ) return;

  const request = message as Partial< TwitchStateMessage >;
  const tabId = sender.tab?.id;

  if ( request.type !== 'twitch-state' || ! request.state || tabId === undefined ) return;
  return handleTwitchState( tabId, request.state );
} );


browser.alarms.onAlarm.addListener( ( { name } ) => {
  if ( name === 'watch-checkpoint' ) checkpointTracker().catch(
    err => console.error( 'Twitch Watch Stats:', err )
  );
} );


browser.tabs.onRemoved.addListener( ( tabId, info ) => {
  if ( ! info.isWindowClosing ) {
    removeTab( tabId ).catch( err => console.error( 'Twitch Watch Stats:', err ) );
    return;
  }

  browser.windows.getAll().then( windows => { if ( windows.length ) return removeTab( tabId ) } ).catch(
    err => console.error( 'Twitch Watch Stats:', err )
  );
} );


browser.webNavigation.onHistoryStateUpdated.addListener( ( { frameId, url, tabId } ) => {
  if ( frameId !== 0 || ! /^https?:\/\/(?:www\.)?twitch\.tv\//i.test( url ) ) return;
  browser.tabs.sendMessage( tabId, { type: 'twitch-navigation' } ).catch( () => undefined );
} );


initTracker().catch( err => console.error( 'Twitch Watch Stats:', err ) );
