import { Store } from "../domain/Store.js";
import { PhysicalProduct, DigitalProduct, SubscriptionProduct } from "../domain/productTypes.js";
import { RegularCustomer, PremiumCustomer, BusinessCustomer } from "../domain/customerTypes.js";
import { CreditCard, BankTransfer, DigitalWallet } from "../domain/paymentTypes.js";
import { StandardDelivery, ExpressDelivery, SameDayDelivery } from "../domain/deliveryTypes.js";
import { PercentageDiscount, FixedAmountDiscount, BuyOneGetOneDiscount, SeasonalDiscount } from "../domain/discountTypes.js";
import type { Customer } from "../domain/Customer.js";

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

/**
 * Populates a Store with a realistic catalogue so the whole system can be
 * exercised immediately. Returns the seeded store plus convenient lookups.
 */
export function buildSeedStore(): { store: Store; customerIds: Record<string, string>; adminId: string } {
  const store = new Store();

  // ------------------------------------------------------------ products
  const headphones = new PhysicalProduct(
    "Aurora Wireless Headphones",
    "Immersive over-ear headphones with adaptive noise cancelling and 40h battery.",
    99.99,
    "electronics",
    img("photo-1505740420928-5e560c06d30e"),
    "🎧",
    25,
    0.4,
    "20 x 18 x 8 cm"
  );
  const smartwatch = new PhysicalProduct(
    "Quantum Smartwatch Pro",
    "AMOLED display, GPS, heart-rate sensing and 10-day battery life.",
    249.0,
    "electronics",
    img("photo-1523275335684-37898b6baf30"),
    "⌚",
    12,
    0.15,
    "4 x 4 x 1 cm"
  );
  const shirt = new PhysicalProduct(
    "Linen Summer Shirt",
    "Breathable 100% European linen shirt in a relaxed fit.",
    49.5,
    "fashion",
    img("photo-1596755094514-f87e34085b2c"),
    "👕",
    60,
    0.3,
    "30 x 25 x 3 cm"
  );
  const shoes = new PhysicalProduct(
    "Cloudless Running Shoes",
    "Featherweight knit runners with responsive cloud-foam sole.",
    89.0,
    "fashion",
    img("photo-1542291026-7eec264c27ff"),
    "👟",
    40,
    0.8,
    "32 x 20 x 12 cm"
  );
  const diffuser = new PhysicalProduct(
    "Aroma Ceramic Diffuser",
    "Ultrasonic ceramic diffuser with ambient warm light.",
    39.9,
    "home",
    img("photo-1603006905003-be475563bc59"),
    "🕯️",
    33,
    1.2,
    "16 x 16 x 10 cm"
  );
  const lamp = new PhysicalProduct(
    "Noir Desk Lamp",
    "Minimalist matte-black LED lamp with three colour temperatures.",
    59.0,
    "home",
    img("photo-1507473885765-e6ed057f782c"),
    "💡",
    18,
    1.5,
    "28 x 15 x 15 cm"
  );
  const coffee = new PhysicalProduct(
    "Signature Roast Coffee Beans",
    "Small-batch arabica beans roasted dark and rich.",
    15.5,
    "home",
    img("photo-1447933601403-0c6688de566e"),
    "☕",
    100,
    0.9,
    "20 x 10 x 6 cm"
  );
  const ebook = new DigitalProduct(
    "E-book: Design Systems at Scale",
    "A 320-page field guide to building maintainable design systems.",
    24.99,
    "media",
    img("photo-1544716278-ca5e3f4abd8c"),
    "📖",
    "https://media.demo/ds-scale.pdf"
  );
  const photos = new DigitalProduct(
    "Stock Photography Bundle",
    "300 royalty-free lifestyle photos in 4K resolution.",
    79.0,
    "media",
    img("photo-1493514789931-586cb221d7a7"),
    "🖼️",
    "https://media.demo/stock-bundle.zip"
  );
  const photoEditor = new SubscriptionProduct(
    "PhotoEditor Pro 2026",
    "Professional photo editing with AI masking — yearly licence.",
    120.0,
    "software",
    img("photo-1533750349088-cd871a92f312"),
    "✨",
    "yearly",
    true
  );
  const zenFit = new SubscriptionProduct(
    "ZenFit Studio",
    "Unlimited live & on-demand fitness classes — billed monthly.",
    19.99,
    "wellness",
    img("photo-1571019613454-1cb2f99b2d8b"),
    "🧘",
    "monthly",
    true
  );
  const cloudBackup = new SubscriptionProduct(
    "Cloud Backup Plus",
    "2 TB encrypted cloud backup with version history — yearly plan.",
    48.0,
    "software",
    img("photo-1498050108023-c5249f4df085"),
    "☁️",
    "yearly",
    false
  );

  for (const p of [headphones, smartwatch, shirt, shoes, diffuser, lamp, coffee, ebook, photos, photoEditor, zenFit, cloudBackup]) {
    store.registerProduct(p);
  }

  // ------------------------------------------------------------ customers
  const alice = new RegularCustomer("Alice Johnson", "alice@demo.com", "password123", 1000);
  const bob = new PremiumCustomer("Bob Martinez", "bob@demo.com", "password123", 1500);
  const charlotte = new BusinessCustomer("Charlotte Reed", "charlotte@demo.com", "password123", 5000);
  store.registerCustomer(alice);
  store.registerCustomer(bob);
  store.registerCustomer(charlotte);

  // -------------------------------------------------------------- delivery
  store.addDeliveryMethod(new StandardDelivery());
  store.addDeliveryMethod(new ExpressDelivery());
  store.addDeliveryMethod(new SameDayDelivery());

  // -------------------------------------------------------------- payments
  store.addPaymentMethod(new CreditCard("4242 4242 4242 4242", "123", 12, 2029));
  store.addPaymentMethod(new BankTransfer("0001-2345-6789", "First National"));
  store.addPaymentMethod(new DigitalWallet("9876-5432-1098", "PayPal"));

  // ------------------------------------------------------------- discounts
  store.addDiscount(new PercentageDiscount("WELCOME10", 10));
  store.addDiscount(new FixedAmountDiscount("SAVE20", 20, 100));
  store.addDiscount(new BuyOneGetOneDiscount(headphones.id, headphones.name, headphones.basePrice));
  store.addDiscount(new SeasonalDiscount("SUMMER15", 15, new Date(Date.now() - 7 * 864e5), new Date(Date.now() + 30 * 864e5)));

  return {
    store,
    customerIds: { alice: alice.id, bob: bob.id, charlotte: charlotte.id },
    adminId: "",
  };
}

export type { Customer };
