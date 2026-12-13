import { observeTwitchPageState } from './twitch';


console.info( 'Twitch Watch Stats: Observer started.' );
observeTwitchPageState( state => console.info( 'Twitch Watch Stats:', state ) );
