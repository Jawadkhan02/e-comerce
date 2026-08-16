export type ProductCategory = "electronics" | "fashion" | "home" | "media" | "software" | "wellness";

export interface ProductInfo {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  category: ProductCategory;
  image: string;
  emoji: string;
  type: string;
  stock: number | null;
  extra: Record<string, string | number>;
}

/**
 * Abstract Product.
 *
 * Abstraction: every product can answer `calculatePrice(quantity)` and
 * `getType()`, but the exact pricing math belongs to each subclass.
 *
 * Polymorphism: callers (Order, ShoppingCart) call `product.calculatePrice()`
 * and never branch on `product.type`.
 */
export abstract class Product {
  protected readonly _id: string;
  protected _name: string;
  protected _description: string;
  protected _basePrice: number;
  protected _category: ProductCategory;
  protected _image: string;
  protected _emoji: string;

  constructor(
    name: string,
    description: string,
    basePrice: number,
    category: ProductCategory,
    image: string,
    emoji: string,
    restoreId?: string
  ) {
    this._id = restoreId ?? crypto.randomUUID();
    this._name = name;
    this._description = description;
    this._basePrice = Math.max(0, basePrice);
    this._category = category;
    this._image = image;
    this._emoji = emoji;
  }

  abstract getType(): string;

  /**
   * Pricing strategy — each product family prices itself differently.
   * The order system never needs to know which kind of product it holds.
   */
  abstract calculatePrice(quantity: number): number;

  /** Whether this product physically travels to the customer. */
  abstract requiresShipping(): boolean;

  abstract getStock(): number | null;

  /** Maximum purchasable in a single order. */
  abstract getMaxPurchaseQuantity(): number;

  /** Shipping weight in kg. Digital/subscription items weigh nothing. */
  getWeightKg(): number {
    return 0;
  }

  /**
   * Reserve stock for an order. Polymorphic no-op: products without physical
   * inventory (digital/subscription) simply have nothing to reserve, so the
   * order can call this on every product without ever checking the type.
   */
  deductStock(_quantity: number): void {}

  /** Return stock to inventory (cancel/refund). No-op for digital goods. */
  restock(_quantity: number): void {}

  /** Human-readable details shown on the product card / invoice. */
  abstract describeProduct(): Record<string, string | number>;

  // ---- protected accessors ------------------------------------------------
  get id(): string {
    return this._id;
  }
  get name(): string {
    return this._name;
  }
  get description(): string {
    return this._description;
  }
  get basePrice(): number {
    return this._basePrice;
  }
  get category(): ProductCategory {
    return this._category;
  }
  get image(): string {
    return this._image;
  }
  get emoji(): string {
    return this._emoji;
  }

  getInfo(): ProductInfo {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      basePrice: this.basePrice,
      category: this.category,
      image: this.image,
      emoji: this.emoji,
      type: this.getType(),
      stock: this.getStock(),
      extra: this.describeProduct(),
    } as ProductInfo;
  }
}
