export type Cake = {
  id: string;
  name: string;
  flavour: string;
  description: string;
  price: number;
  size: string;
  image: string;
  gallery?: string[];
  tag?: string;
};

// Starter catalogue. Edit prices, copy and image URLs here without touching the ordering logic.
export const cakes: Cake[] = [
  {
    id: "vanilla-cloud",
    name: "Vanilla Cloud",
    flavour: "Classic vanilla",
    description: "Soft vanilla sponge layered with silky vanilla buttercream.",
    price: 28,
    size: "6 inch · serves 6–8",
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1000&q=85",
    tag: "Bestseller",
  },
  {
    id: "chocolate-dream",
    name: "Chocolate Dream",
    flavour: "Rich chocolate",
    description: "Deep cocoa sponge with a smooth chocolate ganache finish.",
    price: 32,
    size: "6 inch · serves 6–8",
    image:
      "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=1000&q=85",
    tag: "Rich & indulgent",
  },
  {
    id: "red-velvet",
    name: "Red Velvet",
    flavour: "Red velvet",
    description:
      "Velvety cocoa-kissed layers with a tangy cream cheese-style frosting.",
    price: 34,
    size: "6 inch · serves 6–8",
    image:
      "https://images.unsplash.com/photo-1616541823729-00fe0aacd32c?w=1000&q=85",
  },
  {
    id: "lemon-bliss",
    name: "Lemon Bliss",
    flavour: "Lemon",
    description: "Light, bright sponge with a delicate citrus buttercream.",
    price: 30,
    size: "6 inch · serves 6–8",
    image:
      "https://images.unsplash.com/photo-1519915028121-7d3463d20b13?w=1000&q=85",
  },
  {
    id: "carrot-spice",
    name: "Carrot & Spice",
    flavour: "Carrot spice",
    description: "Moist spiced carrot cake with a gentle, creamy finish.",
    price: 33,
    size: "6 inch · serves 6–8",
    image:
      "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1000&q=85",
    tag: "A little different",
  },
];
export const DELIVERY_FEE = 5;
export const WEEKLY_CAKE_LIMIT = 20;
export const currency = (amount: number) => `$${amount.toFixed(2)}`;
