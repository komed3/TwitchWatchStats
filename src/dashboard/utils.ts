export const t = ( key: string, sub?: string | string[] ) => browser.i18n.getMessage( key, sub ) || key;
