/**
 * Abstract DeliveryMethod.
 *
 * Abstraction: every delivery option answers `calculateShippingCost(totalWeightKg)`
 * and `estimateDeliveryDays()`, while the actual pricing/duration logic is
 * fully owned by each subclass.
 */
export abstract class DeliveryMethod {
  protected readonly _id: string;
  protected readonly _name: string;
  protected readonly _baseRate: number;
  protected readonly _perKgRate: number;
  protected readonly _days: number;

  constructor(name: string, baseRate: number, perKgRate: number, days: number) {
    this._id = crypto.randomUUID();
    this._name = name;
    this._baseRate = baseRate;
    this._perKgRate = perKgRate;
    this._days = days;
  }

  get id(): string {
    return this._id;
  }
  get name(): string {
    return this._name;
  }
  get baseRate(): number {
    return this._baseRate;
  }
  get perKgRate(): number {
    return this._perKgRate;
  }
  get days(): number {
    return this._days;
  }

  abstract getType(): string;
  abstract getIcon(): string;
  abstract getColor(): string;

  /** Polymorphic shipping quote — callers never branch on delivery type. */
  calculateShippingCost(totalWeightKg: number): number {
    const safeWeight = Math.max(0, totalWeightKg);
    return this._baseRate + this._perKgRate * safeWeight;
  }

  /** Estimated delivery window in whole days (0 = same day). */
  estimateDeliveryDays(): number {
    return this._days;
  }

  describe(): string {
    const label = this._days === 0 ? "Same day" : `${this._days} business days`;
    return `${this._name} — ${label}`;
  }
}
