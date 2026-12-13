import { observeTwitchPageState } from './twitch';


console.info( 'Twitch Watch Stats: Observer started.' );

observeTwitchPageState( state => {
  browser.runtime.sendMessage( { type: 'twitch-state', state } ).catch( () => undefined );
  console.log( 'Twitch Watch Stats:', state );
} );
