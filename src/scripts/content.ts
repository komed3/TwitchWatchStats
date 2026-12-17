import { DEFAULT_OPTIONS } from '../core/const';
import { observe } from '../core/Twitch';
import type { TrackerOptions } from '../types/options';


const start = ( checkpointInterval: number ) => {
  observe( state => {
    browser.runtime.sendMessage( state );
    console.debug( 'Twitch Watch Stats:', state );
  }, checkpointInterval );

  console.info( 'Twitch Watch Stats: Observer started.' );
};

browser.runtime.sendMessage( { action: 'get-options' } ).then(
  ( { checkpointInterval }: TrackerOptions ) => start( checkpointInterval ),
  () => start( DEFAULT_OPTIONS.checkpointInterval )
);
