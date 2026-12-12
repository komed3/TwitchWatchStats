import { observeTwitchPageState } from './twitch';


observeTwitchPageState( ( { video, ...data } ) => {
  browser.runtime.sendMessage( { type: 'twitch-state', state: { ...data, hasVideo: !! video } } ).catch( () => {} );
} );
