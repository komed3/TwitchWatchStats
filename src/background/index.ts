import type { TwitchStateMessage } from '../types/tracking';
import { handleTwitchState, initTracker, removeTab } from './tracker';


browser.runtime.onMessage.addListener( ( message, sender ) => {
  if ( ! message || typeof message !== 'object' ) return;

  const request = message as Partial< TwitchStateMessage >;
  const tabId = sender.tab?.id;

  if ( request.type !== 'twitch-state' || ! request.state || tabId === undefined ) return;
  return handleTwitchState( tabId, request.state );
} );


browser.tabs.onRemoved.addListener( tabId => {
  removeTab( tabId ).catch( err => console.error( 'Twitch Watch Stats:', err ) );
} );


browser.webNavigation.onHistoryStateUpdated.addListener( ( { frameId, url, tabId } ) => {
  if ( frameId !== 0 || ! /^https?:\/\/(?:www\.)?twitch\.tv\//i.test( url ) ) return;
  browser.tabs.sendMessage( tabId, { type: 'twitch-navigation' } ).catch( () => undefined );
} );


initTracker().catch( err => console.error( 'Twitch Watch Stats:', err ) );
