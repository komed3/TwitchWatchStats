import { observeTwitchPageState } from './twitch';


observeTwitchPageState( state => console.log( 'Twitch Watch Stats:', {
  ...state, video: state.video ? { paused: state.video.paused, ended: state.video.ended, readyState: state.video.readyState } : null
} ) );
