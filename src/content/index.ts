import { observeTwitchPageState } from './twitch';


console.info( 'Twitch Watch Stats v0.1.0' );

observeTwitchPageState( ( { video, ...state } ) => {
  browser.runtime.sendMessage( {
    type: 'twitch-state', state: { ...state, hasVideo: !! video }
  } ).catch( () => {} );
} );
