import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  Coffee,
  Croissant,
  Heart,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
} from "lucide-react";
import { menuApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import ProductCard from "../components/ProductCard.jsx";
import Spinner from "../components/Spinner.jsx";

const CATEGORY_IMAGES = {
  "Hot Coffee": "/categories/hot-coffee.jpg",
  "Iced Coffee": "/categories/iced-coffee.jpg",
  "Non-Coffee": "/categories/non-coffee.jpg",
  Sodas: "/products/blueberry-soda.jpg",
  "Rice Meals": "/categories/rice-meals.jpg",
  Snacks: "/categories/snacks.jpg",
};

const STEPS = [
  {
    icon: Coffee,
    title: "Build your cup",
    text: "Browse the menu, add your favourites, and tell the barista exactly how you like it.",
  },
  {
    icon: Smartphone,
    title: "Pay your way",
    text: "Check out with GCash and submit your reference, or pay cash when you pick up.",
  },
  {
    icon: Clock,
    title: "Skip the line",
    text: "We prepare everything fresh and notify you the moment your order is ready.",
  },
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      menuApi.menu({ includeUnavailable: true }),
      menuApi.categories(),
      menuApi.publicSettings().catch(() => ({})),
    ])
      .then(([menu, cats, config]) => {
        if (!active) return;
        setProducts(menu);
        setCategories(cats);
        setSettings(config || {});
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const featured = useMemo(() => {
    const flagged = products.filter((p) => p.featured || p.bestSeller);
    const list = flagged.length >= 4 ? flagged : products;
    return list.slice(0, 8);
  }, [products]);

  const availableCount = products.filter((p) => p.available).length;

  return (
    <div>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__content reveal">
            <span className="eyebrow" style={{ color: "var(--caramel-soft)" }}>
              Dapit Coffee Â· Est. 2024
            </span>
            <h1>
              Your favourite coffee,
              <br />
              just a few <em>clicks</em> away.
            </h1>
            <p>
              {settings["shop.tagline"] ||
                "Small-batch espresso, creamy non-coffee drinks, and rice meals cooked to order â€” ready when you are."}
            </p>
            <div className="hero__actions">
              <Link to="/menu" className="btn btn--accent btn--lg">
                Order now <ArrowRight size={17} />
              </Link>
              <Link to="/register" className="btn btn--outline btn--lg">
                Create an account
              </Link>
            </div>
            <div className="hero__stats">
              <div className="hero__stat">
                <strong>{availableCount || 36}+</strong>
                <span>Menu favourites</span>
              </div>
              <div className="hero__stat">
                <strong>4.9</strong>
                <span>Customer rating</span>
              </div>
              <div className="hero__stat">
                <strong>15â€“20</strong>
                <span>Minute pickup</span>
              </div>
            </div>
          </div>

          <div className="hero__media reveal">
            <div className="hero__image">
              <img
                src="https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1000&q=80"
                alt="Freshly brewed Dapit Coffee"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            </div>
            <div className="hero__float hero__float--one">
              <span className="float-icon">
                <Star size={16} />
              </span>
              <div>
                <strong>Best seller</strong>
                <span>Spanish Latte</span>
              </div>
            </div>
            <div className="hero__float hero__float--two">
              <span className="float-icon">
                <Clock size={16} />
              </span>
              <div>
                <strong>Fresh & fast</strong>
                <span>Ready in 15 minutes</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          <span>Single-origin espresso</span>
          <span>Cooked fresh daily</span>
          <span>GCash &amp; cash accepted</span>
          <span>Made in Dapit</span>
          <span>Single-origin espresso</span>
          <span>Cooked fresh daily</span>
          <span>GCash &amp; cash accepted</span>
          <span>Made in Dapit</span>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">The menu</span>
              <h2>Crafted for your daily ritual</h2>
              <p>
                From bold espresso and fruity sodas to hearty rice meals and snacks â€” every order is made
                when you place it.
              </p>
            </div>
            <div className="category-pills">
              {categories.slice(0, 6).map((category) => (
                <Link key={category.id} to={`/menu?category=${category.id}`} className="pill">
                  {category.name}
                </Link>
              ))}
              <Link to="/menu" className="pill is-active">
                View all <ArrowRight size={13} style={{ verticalAlign: "-2px" }} />
              </Link>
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
                <span>Warming up the espresso machine...</span>
              </div>
            </div>
          ) : (
            <div className="product-grid">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div style={{ textAlign: "center", marginTop: 30 }}>
            <Link to="/menu" className="btn btn--primary">
              Explore the full menu <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section--tight">
        <div className="container">
          <div className="grid-3">
            {categories.slice(0, 6).map((category) => (
              <Link
                key={category.id}
                to={`/menu?category=${category.id}`}
                className="card"
                style={{ overflow: "hidden", position: "relative", minHeight: 210 }}
              >
                <img
                  src={CATEGORY_IMAGES[category.name]}
                  alt={category.name}
                  style={{ width: "100%", height: 210, objectFit: "cover", opacity: 0.9 }}
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "linear-gradient(180deg, transparent 25%, rgba(36,21,15,.88))",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-end",
                    padding: 20,
                    color: "var(--cream)",
                  }}
                >
                  <span className="eyebrow" style={{ color: "var(--caramel-soft)" }}>
                    {category.productCount} items
                  </span>
                  <h3 style={{ fontSize: 25 }}>{category.name}</h3>
                  <p style={{ color: "#d6c5b8", fontSize: 12.5 }}>{category.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section--tight">
        <div className="container">
          <div
            style={{
              position: "relative",
              borderRadius: 28,
              overflow: "hidden",
              boxShadow: "var(--shadow)",
              minHeight: 320,
              display: "flex",
              alignItems: "center",
              background: "#241812",
            }}
          >
            <img
              src="/menu-poster.png"
              alt="Dapit Coffee printed menu board"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: 0.85,
              }}
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
            <div
              style={{
                position: "relative",
                padding: "clamp(26px, 5vw, 54px)",
                maxWidth: 560,
                color: "var(--cream)",
                background:
                  "linear-gradient(90deg, rgba(30,19,14,0.92), rgba(30,19,14,0.55) 68%, transparent)",
              }}
            >
              <span className="eyebrow" style={{ color: "var(--caramel-soft)" }}>
                The full menu board
              </span>
              <h2 style={{ fontSize: "clamp(26px, 3.2vw, 40px)", margin: "12px 0 12px" }}>
                Every drink, rice meal, and snack in one glance.
              </h2>
              <p style={{ color: "#e6d5c7", fontSize: 14, lineHeight: 1.7, marginBottom: 22 }}>
                The same board we hang in the shop â€” hot and iced coffee series, matcha and milk drinks,
                fruit sodas, plus our rice meals and snacks. Tap through to build your order online.
              </p>
              <Link to="/menu" className="btn btn--primary">
                Browse the menu <ArrowRight size={16} />
              </Link>
              <a
                href="/menu-poster.png"
                target="_blank"
                rel="noreferrer"
                className="btn btn--outline"
                style={{ marginLeft: 10 }}
              >
                View full board
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="story">
        <div className="container">
          <div className="grid-2" style={{ alignItems: "center", gap: 46 }}>
            <div
              style={{
                borderRadius: "28px 28px 28px 120px",
                overflow: "hidden",
                boxShadow: "var(--shadow)",
                aspectRatio: "5 / 4",
                background: "linear-gradient(150deg, #d9bea9, #8a5c42)",
              }}
            >
              <img
                src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1000&q=80"
                alt="Barista preparing coffee at Dapit Coffee"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            </div>
            <div>
              <span className="eyebrow">Our story</span>
              <h2 style={{ fontSize: "clamp(30px, 3.6vw, 44px)", margin: "12px 0 16px" }}>
                A neighbourhood corner built around good coffee.
              </h2>
              <p style={{ color: "var(--muted)", lineHeight: 1.75 }}>
                Dapit Coffee started with one small roaster, a second-hand espresso machine, and a simple
                promise: serve coffee worth slowing down for. Today we still roast in small batches, cook our
                rice meals and snacks fresh each day, and greet most customers by name.
              </p>
              <div className="stack stack--sm" style={{ marginTop: 22 }}>
                {[
                  { icon: Sparkles, text: "Small-batch beans, roasted for balance and sweetness." },
                  { icon: Heart, text: "Recipes made in-house, never from a generic syrup pump." },
                  { icon: ShieldCheck, text: "Secure GCash verification by our staff before every pickup." },
                ].map((item) => (
                  <div key={item.text} style={{ display: "flex", gap: 11, alignItems: "flex-start" }}>
                    <span className="quick-action__icon" style={{ width: 34, height: 34 }}>
                      <item.icon size={16} />
                    </span>
                    <span style={{ fontSize: 13.5, paddingTop: 6 }}>{item.text}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 18, marginTop: 26, flexWrap: "wrap" }}>
                <span className="badge badge--accent">Freshly roasted</span>
                <span className="badge badge--success">Local ingredients</span>
                <span className="badge badge--info">Made to order</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section--tight" style={{ paddingBottom: 60 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">How it works</span>
              <h2>Three steps to your next cup</h2>
            </div>
          </div>
          <div className="grid-3">
            {STEPS.map((step, index) => (
              <div key={step.title} className="card" style={{ padding: 24 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="quick-action__icon" style={{ width: 42, height: 42 }}>
                    <step.icon size={19} />
                  </span>
                  <span className="price" style={{ fontSize: 28, color: "var(--line-strong)" }}>
                    0{index + 1}
                  </span>
                </div>
                <h3 style={{ marginTop: 16, fontSize: 20 }}>{step.title}</h3>
                <p style={{ color: "var(--muted)", fontSize: 13.5, marginTop: 6 }}>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container" style={{ paddingBottom: 70 }}>
        <div
          style={{
            background: "linear-gradient(130deg, #3c2415, #24150f)",
            borderRadius: 26,
            padding: "38px 40px",
            color: "var(--cream)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 24,
            flexWrap: "wrap",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ position: "relative", zIndex: 1 }}>
            <span className="eyebrow" style={{ color: "var(--caramel-soft)" }}>
              Ready when you are
            </span>
            <h2 style={{ fontSize: "clamp(26px, 3vw, 38px)", margin: "10px 0 8px" }}>
              Order ahead. Pick up without the wait.
            </h2>
            <p style={{ color: "#d0beb0", fontSize: 14, display: "flex", gap: 8, alignItems: "center" }}>
              <MapPin size={15} /> {settings["shop.address"] || "123 Coffee Lane, Poblacion, Dapit, Philippines"}
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", position: "relative", zIndex: 1 }}>
            <Link to="/menu" className="btn btn--accent btn--lg">
              <Coffee size={17} /> Start an order
            </Link>
            <a href="#visit" className="btn btn--outline btn--lg">
              <Croissant size={17} /> Visit the shop
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

