import { useDb } from './Database';


const TIME_ZONE_KEY = 'aggregationTimeZone';
const LAST_RUN_KEY = 'aggregationLastRun';


export class Aggregator {
  private static getDateKey ( ts: number ) : string {
    const date = new Date( ts );

    return [
      date.getFullYear(), String( date.getMonth() + 1 ).padStart( 2, '0' ),
      String( date.getDate() ).padStart( 2, '0' )
    ].join( '-' );
  }

  public static async aggregate ( rebuild: boolean = false ) : Promise< void > {}
}


export const aggregate = async ( rebuild?: boolean ) => Aggregator.aggregate( rebuild );
