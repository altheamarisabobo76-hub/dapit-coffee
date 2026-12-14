import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { menuApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import ProductCard from "../components/ProductCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Spinner from "../components/Spinner.jsx";

export default function Menu() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const activeCategory = searchParams.get("category") || "all";
  const [search, setSearch] = useState(searchParams.get("q") || "");

  useEffect(() => {
    let active = true;
    Promise.all([menuApi.menu({ includeUnavailable: true }), menuApi.categories()])
      .then(([menu, cats]) => {
        if (!active) return;
        setProducts(menu);
        setCategories(cats);
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = activeCategory === "all" || String(product.categoryId) === activeCategory;
      const matchesSearch =
        !term ||
        product.name.toLowerCase().includes(term) ||
        (product.description || "").toLowerCase().includes(term) ||
        (product.category || "").toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [products, activeCategory, search]);

  const selectCategory = (id) => {
    const next = new URLSearchParams(searchParams);
    if (id === "all") next.delete("category");
    else next.set("category", id);
    setSearchParams(next, { replace: true });
  };

  const available = filtered.filter((p) => p.available);
  const unavailable = filtered.filter((p) => !p.available);
  const allCount = activeCategory === "all" ? products.length : products.filter(
    (p) => String(p.categoryId) === activeCategory
  ).length;

  return (
    <div className="page">
      <div className="container">
        <div className="menu-banner">
          <div>
            <span className="eyebrow" style={{ color: "var(--caramel-soft)" }}>
              Freshly made · Ready for pickup
            </span>
            <h1>Our full menu</h1>
            <p>
              {allCount} handcrafted items. Add to your cart as a guest — you will only need to sign in at
              checkout.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span className="badge" style={{ background: "rgba(255,255,255,.12)", color: "#f3e7dc" }}>
              GCash accepted
            </span>
            <span className="badge" style={{ background: "rgba(255,255,255,.12)", color: "#f3e7dc" }}>
              Cash on pickup
            </span>
          </div>
        </div>

        <div className="filter-bar">
          <div className="category-pills">
            <button
              type="button"
              className={`pill${activeCategory === "all" ? " is-active" : ""}`}
              onClick={() => selectCategory("all")}
            >
              All items
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className={`pill${String(category.id) === activeCategory ? " is-active" : ""}`}
                onClick={() => selectCategory(String(category.id))}
              >
                {category.name}
              </button>
            ))}
          </div>
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search drinks, meals..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search the menu"
            />
            {search && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                style={{ position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)" }}
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="alert-strip alert-strip--danger" style={{ marginBottom: 20 }}>
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="loading-screen">
            <div>
              <Spinner large />
              <span>Loading the menu...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Nothing matches that search"
            message="Try a different keyword or browse another category."
            action={
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setSearch("");
                  selectCategory("all");
                }}
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <div className="stack" style={{ gap: 34 }}>
            <div>
              <div className="split" style={{ marginBottom: 14 }}>
                <h2 style={{ fontSize: 24 }}>Available now</h2>
                <span className="muted" style={{ fontSize: 12.5 }}>
                  <SlidersHorizontal size={13} style={{ verticalAlign: "-2px" }} /> {available.length} item(s)
                </span>
              </div>
              {available.length === 0 ? (
                <EmptyState
                  title="Everything here is sold out"
                  message="Please check back shortly, or explore another category."
                />
              ) : (
                <div className="product-grid">
                  {available.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>

            {unavailable.length > 0 && (
              <div>
                <div className="split" style={{ marginBottom: 14 }}>
                  <h2 style={{ fontSize: 20, color: "var(--muted)" }}>Currently unavailable</h2>
                  <span className="help">These items will return once ingredients are restocked.</span>
                </div>
                <div className="product-grid" style={{ opacity: 0.68 }}>
                  {unavailable.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
