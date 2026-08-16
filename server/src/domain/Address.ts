/** Immutable shipping address value object. */
export class Address {
  readonly street: string;
  readonly city: string;
  readonly state: string;
  readonly zip: string;
  readonly country: string;

  constructor(street: string, city: string, state: string, zip: string, country: string) {
    this.street = street;
    this.city = city;
    this.state = state;
    this.zip = zip;
    this.country = country;
  }

  get full(): string {
    return `${this.street}, ${this.city}, ${this.state} ${this.zip}, ${this.country}`;
  }
}
