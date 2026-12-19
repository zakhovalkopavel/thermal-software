/**
 * camelCase / free-form property id → kebab-case solution-data folder name.
 */
export class PropertyIdToKebab {
  static convert(propertyId: string): string {
    return propertyId
      .trim()
      .replace(/_/g, '-')
      .replace(/ /g, '-')
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .toLowerCase();
  }
}
