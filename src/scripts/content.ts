import { observe } from '../core/Twitch';


console.info( 'Twitch Watch Stats: Observer started.' );

observe( state => {
  browser.runtime.sendMessage( state );
  console.info( 'Twitch Watch Stats:', state );
} );
