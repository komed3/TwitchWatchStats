import { observeTwitchPageState } from './twitch';


console.info( 'Twitch Watch Stats v0.1.0' );

observeTwitchPageState( ( { video, ...data } ) => {
  browser.runtime.sendMessage( { type: 'twitch-state', state: { ...data, hasVideo: !! video } } ).catch( () => {} );
} );
