import { initDatabase } from '../database';
import type { TwitchStateMessage } from '../types/tracking';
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
    browser.tabs.sendMessage( tab.id, { type: 'twitch-sync' } ).catch(
      err => console.warn( 'Twitch Watch Stats: Sync failed', tab.id, err )
    );
  }
}


browser.runtime.onMessage.addListener( ( message, sender ) => {
  const tabId = sender.tab?.id;
  if ( tabId == null || ! isTrackingMessage( message ) ) return;
  return enqueue( () => recordTwitchState( tabId, message.state ) );
} );


browser.tabs.onRemoved.addListener( tabId => {
  enqueue( () => recordTwitchState( tabId, null ) ).catch(
    err => console.warn( 'Twitch Watch Stats: Record failed', tabId, err )
  );
} );


browser.webNavigation.onBeforeNavigate.addListener( ( { frameId, tabId } ) => {
  if ( frameId !== 0 ) return;
  enqueue( () => recordTwitchState( tabId, null ) ).catch(
    err => console.warn( 'Twitch Watch Stats: Record failed', tabId, err )
  );
} );


browser.webNavigation.onHistoryStateUpdated.addListener( ( { frameId, tabId } ) => {
  if ( frameId !== 0 ) return;
  browser.tabs.sendMessage( tabId, { type: 'twitch-navigation' } ).catch(
    err => console.warn( 'Twitch Watch Stats: Navigation failed', tabId, err )
  );
}, { url: [ { hostSuffix: 'twitch.tv' } ] } );


browser.runtime.onStartup.addListener( () => {
  enqueue( async () => {
    await initDatabase();
    await recoverTracking();
    await synchronizeTabs();
  } ).catch(
    err => console.error( 'Twitch Watch Stats: Startup failed', err )
  );
} );


initDatabase().catch( err => console.error( 'Twitch Watch Stats:', err ) );
