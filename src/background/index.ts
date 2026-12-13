import { handleTwitchState, initTracker, removeTab } from './tracker';
import type { TwitchStateMessage } from '../types/tracking';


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
