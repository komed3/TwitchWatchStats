import { CHECKPOINT_INTERVAL } from './const';
import type {
  ChannelStatus, ConnectionStatus, PlayerStatus, ReactFiber, StreamerIdentity, TwitchChannelState,
  TwitchElement, TwitchPageInfo, TwitchPageState, TwitchPageStateListener, TwitchUserState
} from '../types/twitch';


const PLAYER_SELECTOR = '[data-a-target="video-player"]';
const OFFLINE_SELECTOR = '.offline-recommendations-video-card';
const LIVE_SELECTOR = '.tw-channel-status-text-indicator';

const VIDEO_EVENTS = [
  'play', 'playing', 'pause', 'ended', 'emptied', 'waiting', 'seeking', 'seeked',
  'stalled', 'error', 'abort', 'loadeddata', 'canplay'
];

const RESERVED_ROUTES = new Set( [
  'directory', 'videos', 'clip', 'clips', 'collections', 'settings', 'downloads', 'wallet',
  'inventory', 'subscriptions', 'turbo', 'search', 'jobs', 'p', 'moderator', 'popout', 'embed',
  'drops', 'friends', 'messages', 'user', 'prime', 'bits', 'store'
] );


export class Twitch {
  private player: HTMLElement | null = null;
  private video: HTMLVideoElement | null = null;
  private root: HTMLElement | null = null;
  private rootParent: HTMLElement | null = null;
  private state: TwitchPageState | null = null;
  private frame = 0;
  private timer = 0;
  private stopped = false;
  private playerObserver: MutationObserver | null = null;
  private parentObserver: MutationObserver | null = null;

  private findPlayer () : HTMLElement | null {
    return document.querySelector< HTMLElement >( PLAYER_SELECTOR );
  }

  public constructor ( private readonly action: TwitchPageStateListener ) {}
}
