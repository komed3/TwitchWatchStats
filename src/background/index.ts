import type { TwitchStateMessage } from '../types/tracking';
import { initializeDatabase } from '../database';
import { recordTwitchState, recoverTracking } from './tracker';


let queue: Promise< void > = Promise.resolve();


function enqueue ( task: () => Promise< void > ) : Promise< void > {
  const result = queue.then( task );
  queue = result.catch( error => console.error( 'Twitch Watch Stats:', error ) );
  return result;
}


function isTrackingMessage ( value: unknown ) : value is TwitchStateMessage {
  if ( ! value || typeof value !== 'object' ) return false;

  const message = value as TwitchStateMessage;
  return message.type === 'twitch-state' && !! message.state;
}


async function synchronizeTabs () : Promise< void > {
  for ( const tab of await browser.tabs.query( {} ) ) {
    if ( tab.id == null ) continue;
    browser.tabs.sendMessage( tab.id, { type: 'twitch-sync' } ).catch( () => {} );
  }
}
