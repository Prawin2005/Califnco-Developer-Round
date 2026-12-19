import { useState } from 'react';
import { PRODUCT_CATEGORIES } from '../constants/schema';
import catalogData from '../data/productsCatalog.json';
import { addProduct, seedCatalogProducts, toggleProductActive } from '../services/adminService';

const BUNDLED_IMAGES = [
  'products/purifier_wall_ro.jpg',
  'products/purifier_under_sink.jpg',
  'products/purifier_commercial.jpg',
  'products/dispenser_standing.jpg',
  'products/dispenser_tabletop.jpg',
  'products/pump_booster.jpg',
  'products/pump_high_pressure.jpg',
  'products/filter_sediment_carbon.jpg',
  'products/filter_ro_membrane.jpg',
  'products/filter_alkaline_mineral.jpg',
  'products/spare_tank_smps.jpg',
  'products/spare_faucet_fittings.jpg',
];

const EMPTY_FORM = {
  name: '',
  description: '',
  category: 'purifier',
  imageUrl: 'products/purifier_wall_ro.jpg',
  retailPrice: '',
  wholesalePrice: '',
  stock: '20',
};

export function ProductsPanel({ products, loading, error }) {
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savingNew, setSavingNew] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filteredProducts = products.filter((product) => {
    if (categoryFilter !== 'all' && product.category !== categoryFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (product.name || '').toLowerCase().includes(q) ||
      (product.id || '').toLowerCase().includes(q) ||
      (product.description || '').toLowerCase().includes(q)
    );
  });

  async function handleSeed() {
    setSeeding(true);
    setSeedMessage(null);
    try {
      const count = await seedCatalogProducts(catalogData);
      setSeedMessage(`Seeded ${count} products into Firestore collection "products".`);
    } catch (err) {
      setSeedMessage(`Seed failed: ${err?.message || 'Unknown error'}`);
    } finally {
      setSeeding(false);
    }
  }

  async function handleToggle(productId, currentActive) {
    setBusyId(productId);
    try {
      await toggleProductActive(productId, !currentActive);
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSavingNew(true);
    setSeedMessage(null);
    try {
      const id = await addProduct(form);
      setSeedMessage(`Added product ${id} to Firestore.`);
      setForm(EMPTY_FORM);
      setShowAddForm(false);
    } catch (err) {
      setSeedMessage(`Create failed: ${err?.message || 'Unknown error'}`);
    } finally {
      setSavingNew(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Product Catalogue ({products.length})</h2>
          <p className="muted">
            Manage Firestore <code>products/</code> or seed the 55-product water-purifier catalog.
          </p>
        </div>
        <div className="toolbar">
          <input
            type="search"
            className="input-sm"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select-sm"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            {showAddForm ? 'Close Form' : '+ Add Product'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={seeding}
            onClick={handleSeed}
          >
            {seeding ? 'Seeding 55 Products...' : `Seed ${catalogData.length} Catalog Products`}
          </button>
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleCreate} className="add-product-form">
          <div className="form-grid">
            <label className="field">
              <span>Product Name</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Califnco Pro 12L RO"
              />
            </label>
            <label className="field">
              <span>Category</span>
              <select
                className="select-sm"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Retail Price (₹)</span>
              <input
                type="number"
                required
                min="1"
                value={form.retailPrice}
                onChange={(e) => setForm({ ...form, retailPrice: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Wholesale Price (₹)</span>
              <input
                type="number"
                required
                min="1"
                value={form.wholesalePrice}
                onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Stock</span>
              <input
                type="number"
                required
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Image Asset or URL</span>
              <select
                className="select-sm"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              >
                {BUNDLED_IMAGES.map((img) => (
                  <option key={img} value={img}>
                    {img}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="field" style={{ marginTop: 10 }}>
            <span>Description</span>
            <input
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Concise technical summary of the purifier/part"
            />
          </label>
          <div style={{ marginTop: 12 }}>
            <button type="submit" className="btn btn-primary" disabled={savingNew}>
              {savingNew ? 'Saving...' : 'Save Product to Firestore'}
            </button>
          </div>
        </form>
      )}

      {error && <div className="notice notice-error">{error}</div>}
      {seedMessage && <div className="notice notice-info">{seedMessage}</div>}

      {loading ? (
        <p className="empty-state">Loading products...</p>
      ) : products.length === 0 ? (
        <p className="empty-state">
          No products in Firestore yet. Click &quot;Seed 55 Catalog Products&quot; above to populate them.
        </p>
      ) : filteredProducts.length === 0 ? (
        <p className="empty-state">No products match the current search or category filter.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Retail</th>
                <th>Wholesale</th>
                <th>Stock</th>
                <th>Active</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="product-cell">
                      <img
                        src={
                          product.imageUrl?.startsWith('http')
                            ? product.imageUrl
                            : `/${product.imageUrl}`
                        }
                        alt={product.name}
                        className="product-thumb"
                      />
                      <div>
                        <strong>{product.name}</strong>
                        <div className="subtext mono">{product.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="pill pill-blue">{product.category}</span>
                  </td>
                  <td>₹{Number(product.retailPrice || 0).toLocaleString('en-IN')}</td>
                  <td>₹{Number(product.wholesalePrice || 0).toLocaleString('en-IN')}</td>
                  <td>{product.stock}</td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${product.isActive ? 'btn-approve' : 'btn-reject'}`}
                      disabled={busyId === product.id}
                      onClick={() => handleToggle(product.id, Boolean(product.isActive))}
                    >
                      {product.isActive ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
