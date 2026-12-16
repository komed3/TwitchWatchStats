import { useDb } from './Database';


const TIME_ZONE_KEY = 'aggregationTimeZone';
const LAST_RUN_KEY = 'aggregationLastRun';


export class Aggregator {
  public static async aggregate ( rebuild: boolean = false ) : Promise< void > {}
}


export const aggregate = async ( rebuild?: boolean ) => Aggregator.aggregate( rebuild );
