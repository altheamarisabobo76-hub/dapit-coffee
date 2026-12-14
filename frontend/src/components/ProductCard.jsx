import { ArrowRight, CheckCircle2, Coffee, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { money } from "../utils/format.js";
import { useCart } from "../context/CartContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function ProductCard({ product }) {
  const { add } = useCart();
  const toast = useToast();

  const handleAdd = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!product.available) return;
    add(product, 1);
    toast.success(`${product.name} added to your cart.`);
  };

  return (
    <Link to={`/menu/${product.id}`} className="product-card">
      <div className="product-card__media">
        <Coffee size={44} strokeWidth={1.2} />
        {product.imageUrl && (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        )}
        <div className="product-card__flags">
          {product.bestSeller && <span className="flag flag--gold">Best seller</span>}
          {product.featured && !product.bestSeller && <span className="flag">Featured</span>}
          {!product.available && <span className="flag flag--sold">Unavailable</span>}
        </div>
      </div>
      <div className="product-card__body">
        <span className="product-card__category">{product.category}</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="product-card__bottom">
          <span className="price">
            {money(product.price)} <small>PHP</small>
          </span>
          <button
            type="button"
            className="add-btn"
            onClick={handleAdd}
            disabled={!product.available}
            aria-label={`Add ${product.name} to cart`}
          >
            {product.available ? <ArrowRight size={17} /> : <XCircle size={17} />}
          </button>
        </div>
        {product.available ? null : (
          <span className="help">
            <CheckCircle2 size={12} style={{ display: "inline", verticalAlign: "-2px" }} /> Back soon
          </span>
        )}
      </div>
    </Link>
  );
}
