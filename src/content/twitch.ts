import type { IdentityCandidate, ReactFiber, ReactFiberNode, StreamerIdentity, TwitchPageState, TwitchPageType } from '../types/twitch';


const PLAYER_SELECTOR = '[data-a-target="video-player"]';
const LIVE_SELECTOR = '[data-a-target="animated-channel-viewers-count"]';

const RESERVED_ROUTES = new Set( [
  'directory', 'videos', 'clip', 'clips', 'collections', 'settings', 'downloads', 'wallet',
  'inventory', 'subscriptions', 'turbo', 'search', 'jobs', 'p', 'moderator', 'popout', 'embed',
  'drops', 'friends', 'messages', 'user', 'prime', 'bits', 'store'
] );


function getPageType () : TwitchPageType {
  if ( ! /^(www\.)?twitch\.tv$/i.test( location.hostname ) ) return 'other';

  const segments = location.pathname.split( '/' ).filter( Boolean );
  if ( segments.length === 0 ) return 'other';
  if ( segments[ 0 ].toLowerCase() === 'videos' ) return 'vod';
  if ( segments.length !== 1 ) return 'other';

  const login = segments[ 0 ].toLowerCase();
  if ( RESERVED_ROUTES.has( login ) || ! /^[a-zA-Z0-9_]{1,25}$/.test( login ) ) return 'other';

  return 'channel';
}


function getChannelLogin () : string | null {
  const segments = location.pathname.split( '/' ).filter( Boolean );
  if ( segments.length !== 1 ) return null;

  return segments[ 0 ].toLowerCase();
}


function findIdentity ( value: unknown, login: string, depth = 0, seen = new WeakSet< object >() ) : StreamerIdentity | null {
  if ( ! value || typeof value !== 'object' || depth > 5 || seen.has( value ) ) return null;

  seen.add( value );

  if ( Array.isArray( value ) ) {
    for ( const item of value ) {
      const result = findIdentity( item, login, depth + 1, seen );
      if ( result ) return result;
    }

    return null;
  }

  const candidate = value as IdentityCandidate;
  const candidateLogin = ( candidate.userLogin ?? candidate.channelLogin ?? candidate.login )?.toLowerCase();

  if ( candidateLogin === login ) {
    const twitchId = candidate.userID ?? candidate.channelID ?? candidate.id;

    if ( twitchId != null && /^\d+$/.test( String( twitchId ) ) ) return {
      twitchId: String( twitchId ), login, displayName: candidate.displayName ?? candidate.formattedDisplayName ?? null
    };
  }

  for ( const key of Object.keys( candidate ) ) {
    const result = findIdentity( ( candidate as Record<string, unknown> )[ key ], login, depth + 1, seen );
    if ( result ) return result;
  }

  return null;
}


function getReactIdentity ( login: string ) : StreamerIdentity | null {
  const elements = document.querySelectorAll( '*' ), visited = new WeakSet< object >();
  let inspected = 0;

  for ( const element of elements ) {
    const keys = Object.keys( element ).filter( key => /^__react(?:Fiber|Props)\$/.test( key ) );

    for ( const key of keys ) {
      const root = ( element as unknown as Record< string, unknown > )[ key ];
      if ( ! root || typeof root !== 'object' ) continue;

      const directResult = findIdentity( root, login );
      if ( directResult ) return directResult;

      const stack: ReactFiberNode[] = [ { fiber: root as ReactFiber, depth: 0 } ];

      while ( stack.length > 0 && inspected < 10000 ) {
        const current = stack.pop()!;
        if ( visited.has( current.fiber ) ) continue;

        visited.add( current.fiber );
        inspected++;

        const result = findIdentity( current.fiber.pendingProps, login ) ?? findIdentity( current.fiber.memoizedProps, login );
        if ( result ) return result;

        if ( current.depth < 6 ) for ( const fiber of [ current.fiber.child, current.fiber.sibling ] )
          if ( fiber ) stack.push( { fiber, depth: current.depth + 1 } );
      }

      if ( inspected >= 10000 ) return null;
    }
  }

  return null;
}


function getStreamerIdentity ( login: string ) : StreamerIdentity {
  return getReactIdentity( login ) ?? { twitchId: null, login, displayName: null };
}


export function getTwitchPageState () : TwitchPageState {
  const type = getPageType();
  if ( type !== 'channel' ) return { type, streamer: null, isLive: false, video: null };

  const login = getChannelLogin();
  if ( ! login ) return { type: 'other', streamer: null, isLive: false, video: null };

  return {
    type, streamer: getStreamerIdentity( login ), isLive: !! document.querySelector( LIVE_SELECTOR ),
    video: document.querySelector( PLAYER_SELECTOR )?.querySelector( 'video' ) ?? null
  };
}
