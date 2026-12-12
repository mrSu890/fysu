export type ProductImage = {
  id: number;
  url: string;
  color: string;
  // lampes : la même photo avec l'ampoule allumée
  lit_url?: string | null;
  // photo portée sur mannequin : s'affiche au survol de la carte (ordinateur)
  is_hover?: boolean | null;
  // photo portée sur mannequin : pour qui (men / women / any = tous) ; vide = photo à plat. is_hover = la photo portée principale
  worn_for?: string | null;
};

export type ProductColor = {
  id: string;
  product_id: number;
  name: string;
  hex: string;
  display_order: number;
  // tissu à motif (rayures, imprimé, texture…) : photo affichée dans la pastille à la place de la couleur
  image_url?: string | null;
};

export type ProductSize = {
  id: string;        
  product_id: number;
  size: string;
  stock: number;
  is_active: boolean;
  color_id?: string | null;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
};

export type InfoBloc = {
  id: string;
  image_url: string;
  title: string;
  subtitle: string;
  content: string;
  is_packaging?: boolean;
}

export type ProductType = {
  id: number;
  name: string;
  description: string;
  price: number;
  createdAt: string;          
  slug: string;
  gender: string;
  product_type?: string | null;
  availability?: string | null;
  brand?: string | null;
  wave_bg?: string | null;
  olfactive_family?: string | null;
  evocation?: string | null;
  scent?: import("@/lib/scent").Scent | null;
  specs?: import("@/lib/specs").Specs | null;
  set_items?: { id: number; name: string; slug: string | null; image: string | null; evocation: string | null; detail: string | null }[];
  release_date?: string | null;
  category: string;
  colors: number;
  details?: string | null;
  size_fit?: string | null;
  care_instructions: string | null;
  shipping: string | null;
  size_guide_image_url?: string | null
  size_guide?: import("@/lib/sizeGuide").SizeGuide | null

  category_id: number | null;  

  categories?: Pick<Category, "id" | "name"> | null;

  product_images: ProductImage[];
  product_sizes: ProductSize[];
  product_colors?: ProductColor[];

  product_suggestions: ProductType[];

  // « Compléter le look » : produits choisis dans l'admin (ids) et leurs données (lues par l'API)
  look_ids?: number[] | null;
  look_products?: ProductType[];

  product_info_blocks: InfoBloc[];

  // carte « une couleur » dans les rangées (voir lib/expandColors.ts)
  variant_color?: string;
};
