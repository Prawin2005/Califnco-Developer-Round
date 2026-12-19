import { useEffect, useState } from 'react';
import { COLLECTIONS, DEALER_STATUSES, USER_ROLES } from './constants/schema';
import {
  configuredProjectId,
  isFirebaseConfigured,
  missingFirebaseKeys,
} from './firebase';
import {
  signOutAdmin,
  subscribeAdminAuth,
  subscribeCollection,
} from './services/adminService';
import { AdminLogin } from './components/AdminLogin';
import { CalifncoAuthBrand, CalifncoMark, PortalIcon } from './components/CalifncoLogo';
import { OrdersPanel } from './components/OrdersPanel';
import { DealersPanel } from './components/DealersPanel';
import { ServiceDeskPanel } from './components/ServiceDeskPanel';
import { ProductsPanel } from './components/ProductsPanel';
import './App.css';

function App() {
  const [authState, setAuthState] = useState({
    status: isFirebaseConfigured ? 'loading' : 'unconfigured',
    user: null,
    profile: null,
    error: null,
  });

  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState({ rows: [], loading: true, error: null });
  const [users, setUsers] = useState({ rows: [], loading: true, error: null });
  const [requests, setRequests] = useState({ rows: [], loading: true, error: null });
  const [products, setProducts] = useState({ rows: [], loading: true, error: null });

  useEffect(() => {
    const unsub = subscribeAdminAuth(setAuthState);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (authState.status !== 'ready') return undefined;

    const unsubOrders = subscribeCollection(
      COLLECTIONS.ORDERS,
      (rows) => setOrders({ rows, loading: false, error: null }),
      (error) => setOrders({ rows: [], loading: false, error }),
    );
    const unsubUsers = subscribeCollection(
      COLLECTIONS.USERS,
      (rows) => setUsers({ rows, loading: false, error: null }),
      (error) => setUsers({ rows: [], loading: false, error }),
    );
    const unsubRequests = subscribeCollection(
      COLLECTIONS.SERVICE_REQUESTS,
      (rows) => setRequests({ rows, loading: false, error: null }),
      (error) => setRequests({ rows: [], loading: false, error }),
    );
    const unsubProducts = subscribeCollection(
      COLLECTIONS.PRODUCTS,
      (rows) => setProducts({ rows, loading: false, error: null }),
      (error) => setProducts({ rows: [], loading: false, error }),
    );

    return () => {
      unsubOrders();
      unsubUsers();
      unsubRequests();
      unsubProducts();
    };
  }, [authState.status]);

  if (!isFirebaseConfigured) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <CalifncoAuthBrand subtitle="Admin Portal" />
          <h1>Firebase Not Configured</h1>
          <div className="notice notice-warn">
            Add <code>admin_panel/.env.local</code> (or Vercel environment variables). Missing:{' '}
            <code>{missingFirebaseKeys.join(', ')}</code>.
          </div>
        </section>
      </main>
    );
  }

  if (authState.status === 'loading') {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <CalifncoAuthBrand subtitle="Admin Portal" />
          <h1>Verifying Session...</h1>
        </section>
      </main>
    );
  }

  if (authState.status === 'signed_out') {
    return <AdminLogin configuredProjectId={configuredProjectId} />;
  }

  if (authState.status === 'unauthorized' || authState.status === 'error') {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <CalifncoAuthBrand subtitle="Access Verification" />
          <h1>Admin Privileges Required</h1>
          <div className="notice notice-error">{authState.error}</div>
          <button type="button" className="btn btn-primary" onClick={signOutAdmin}>
            Sign Out &amp; Switch Account
          </button>
        </section>
      </main>
    );
  }

  const customersCount = users.rows.filter((u) => u.role === USER_ROLES.CUSTOMER).length;
  const dealers = users.rows.filter((u) => u.role === USER_ROLES.DEALER);
  const pendingDealersCount = dealers.filter(
    (d) => (d.dealerStatus || DEALER_STATUSES.PENDING) === DEALER_STATUSES.PENDING,
  ).length;
  const totalRevenue = orders.rows.reduce(
    (sum, item) => sum + Number(item.totalAmount || 0),
    0,
  );
  const openServiceCount = requests.rows.filter(
    (req) => req.status !== 'completed',
  ).length;
  const activeProductsCount = products.rows.filter(
    (p) => p.isActive !== false,
  ).length;
  const adminDisplay = authState.profile?.name || authState.user?.email || 'Admin';
  const adminInitial = adminDisplay.trim().charAt(0).toUpperCase() || 'A';

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <CalifncoMark size={26} />
          </span>
          <div>
            <h1>Califnco Pure Water</h1>
            <p className="brand-sub">
              Operations &amp; Admin Portal • <code>{configuredProjectId}</code>
            </p>
          </div>
        </div>
        <div className="topbar-actions">
          <span className="live-pill">
            <span className="live-dot" aria-hidden="true" />
            Live Firestore
          </span>
          <span className="admin-user-pill" title={authState.user?.email || adminDisplay}>
            <span className="admin-avatar">{adminInitial}</span>
            <span className="admin-name">{adminDisplay}</span>
          </span>
          <button type="button" className="btn btn-outline" onClick={signOutAdmin}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="content">
        <section className="kpi-grid">
          <button
            type="button"
            className={`kpi-card kpi-blue ${activeTab === 'orders' ? 'kpi-active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <div className="kpi-head">
              <span className="kpi-label">Total Orders</span>
              <span className="kpi-icon kpi-icon-blue">
                <PortalIcon name="orders" size={18} />
              </span>
            </div>
            <strong className="kpi-value">{orders.rows.length}</strong>
            <span className="kpi-meta">
              Revenue ₹{totalRevenue.toLocaleString('en-IN')}
            </span>
          </button>

          <button
            type="button"
            className={`kpi-card kpi-teal ${activeTab === 'dealers' ? 'kpi-active' : ''}`}
            onClick={() => setActiveTab('dealers')}
          >
            <div className="kpi-head">
              <span className="kpi-label">Dealers &amp; Users</span>
              <span className="kpi-icon kpi-icon-teal">
                <PortalIcon name="dealers" size={18} />
              </span>
            </div>
            <strong className="kpi-value">{dealers.length}</strong>
            <span className="kpi-meta">
              {pendingDealersCount > 0
                ? `${pendingDealersCount} pending approval • ${customersCount} customers`
                : `${customersCount} customers • All dealers reviewed`}
            </span>
          </button>

          <button
            type="button"
            className={`kpi-card kpi-indigo ${activeTab === 'service' ? 'kpi-active' : ''}`}
            onClick={() => setActiveTab('service')}
          >
            <div className="kpi-head">
              <span className="kpi-label">Service Desk</span>
              <span className="kpi-icon kpi-icon-indigo">
                <PortalIcon name="service" size={18} />
              </span>
            </div>
            <strong className="kpi-value">{requests.rows.length}</strong>
            <span className="kpi-meta">
              {openServiceCount} active ticket{openServiceCount === 1 ? '' : 's'}
            </span>
          </button>

          <button
            type="button"
            className={`kpi-card kpi-amber ${activeTab === 'products' ? 'kpi-active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <div className="kpi-head">
              <span className="kpi-label">Catalog SKUs</span>
              <span className="kpi-icon kpi-icon-amber">
                <PortalIcon name="products" size={18} />
              </span>
            </div>
            <strong className="kpi-value">{products.rows.length}</strong>
            <span className="kpi-meta">
              {activeProductsCount} active in app store
            </span>
          </button>
        </section>

        <nav className="tabs">
          {[
            ['orders', 'Orders', orders.rows.length],
            ['dealers', 'Dealers', dealers.length],
            ['service', 'Service Desk', requests.rows.length],
            ['products', 'Products', products.rows.length],
          ].map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              className={`tab-btn ${activeTab === key ? 'tab-active' : ''}`}
              onClick={() => setActiveTab(key)}
            >
              <PortalIcon name={key} size={15} />
              <span>{label}</span>
              <span className="tab-badge">{count}</span>
            </button>
          ))}
        </nav>

        {activeTab === 'orders' && (
          <OrdersPanel orders={orders.rows} loading={orders.loading} error={orders.error} />
        )}
        {activeTab === 'dealers' && (
          <DealersPanel users={users.rows} loading={users.loading} error={users.error} />
        )}
        {activeTab === 'service' && (
          <ServiceDeskPanel
            requests={requests.rows}
            loading={requests.loading}
            error={requests.error}
          />
        )}
        {activeTab === 'products' && (
          <ProductsPanel
            products={products.rows}
            loading={products.loading}
            error={products.error}
          />
        )}
      </main>
    </div>
  );
}

export default App;
