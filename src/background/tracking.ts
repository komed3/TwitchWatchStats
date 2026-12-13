import { db, initDatabase } from '../database';
import type { ActiveTab, Session, Streamer } from '../types/database';
import type { TwitchPageState } from '../types/twitch';


const tabStates = new Map< number, { streamerId: string; watching: boolean } >();
const watchingSince = new Map< string, number >();

let queue = Promise.resolve();


function enqueue ( operation: () => Promise< void > ) : Promise< void > {
  const next = queue.then( operation, operation );
  queue = next.catch( err => console.error( 'Twitch Watch Stats:', err ) );
  return next;
}
