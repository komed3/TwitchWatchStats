import type { TrackerOptionEntries, TrackerOptions, TrackerOptionUpdates } from '../types/options';
import { tx } from './Database';


export const DEFAULT_OPTIONS = {
  checkpointInterval: 5 * 60 * 1000,
  checkpointTolerance: 5 * 60 * 1000,
  intervalReuseWindow: 30 * 1000,
  cleanupInterval: 60 * 60 * 1000
} as const satisfies TrackerOptions;


export const OPTION_LIMITS = {
  checkpointInterval: [ 30 * 1000, 2 * 60 * 60 * 1000 ],
  checkpointTolerance: [ 60 * 1000, 15 * 60 * 1000 ],
  intervalReuseWindow: [ 0, 5 * 60 * 1000 ],
  cleanupInterval: [ 30 * 60 * 1000, 6 * 60 * 60 * 1000 ]
} as const;


export class Options {
  private static normalize ( values: Partial< TrackerOptions > ) : TrackerOptions {
    return Object.fromEntries( ( Object.entries( DEFAULT_OPTIONS ) as TrackerOptionEntries ).map(
      ( [ key, fb ] ) => {
        const value = values[ key ], [ min, max ] = OPTION_LIMITS[ key ];

        return [ key, typeof value === 'number' && Number.isFinite( value ) ?
          Math.min( max, Math.max( min, Math.round( value ) ) ) : fb ];
      }
    ) ) as unknown as TrackerOptions;
  }

  private static parse ( value?: string ) : Partial< TrackerOptions > {
  try {
    const parsed: unknown = value ? JSON.parse( value ) : {};
    return parsed && typeof parsed === 'object' && ! Array.isArray( parsed ) ? parsed as Partial< TrackerOptions > : {};
  } catch { return {} }
}

  public static async get () : Promise< TrackerOptions > {
    return tx( [ 'meta' ], 'readonly', ( tx, done ) => {
      const request = tx.objectStore( 'meta' ).get( 'options' );
      request.onsuccess = () => done( Options.normalize( Options.parse( request.result?.value ) ) );
    } );
  }

  public static async set ( updates: TrackerOptionUpdates ) : Promise< TrackerOptions > {
    return tx( [ 'meta' ], 'readwrite', ( tx, done ) => {
      const store = tx.objectStore( 'meta' ), request = store.get( 'options' );

      request.onsuccess = () => {
        const options = Options.normalize( { ...Options.parse( request.result?.value ), ...updates } );
        const write = store.put( { key: 'options', value: JSON.stringify( options ) } );
        write.onsuccess = () => done( options );
      };
    } );
  }
}


export const getOptions = () => Options.get();
export const setOptions = ( updates: TrackerOptionUpdates ) => Options.set( updates );
