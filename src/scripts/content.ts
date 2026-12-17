import { observe } from '../core/Twitch';
import type { TrackerOptions } from '../types/options';


console.info( 'Twitch Watch Stats: Observer started.' );

browser.runtime.sendMessage( { action: 'get-options' } ).then(
  ( { checkpointInterval }: TrackerOptions ) => observe( state => {
    browser.runtime.sendMessage( state );
    console.debug( 'Twitch Watch Stats:', state );
  }, checkpointInterval )
);
