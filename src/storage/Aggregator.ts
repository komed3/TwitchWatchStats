export class Aggregator {
  public static async aggregate ( rebuild: boolean = false ) : Promise< void > {}
}


export const aggregate = async ( rebuild?: boolean ) => Aggregator.aggregate( rebuild );
