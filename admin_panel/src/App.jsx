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
import { CalifncoAuthBrand, CalifncoMark } from './components/CalifncoLogo';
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

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <CalifncoMark size={26} />
          </span>
          <div>
            <h1>Califnco Pure Water — Admin</h1>
            <p className="brand-sub">
              Firebase: <code>{configuredProjectId}</code> • {authState.profile?.name || authState.user?.email}
            </p>
          </div>
        </div>
        <div className="topbar-actions">
          <span className="live-pill">● Real-time Firestore</span>
          <button type="button" className="btn btn-outline" onClick={signOutAdmin}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="content">
        <section className="kpi-grid">
          <button type="button" className="kpi-card" onClick={() => setActiveTab('orders')}>
            <span className="kpi-label">Total Orders</span>
            <strong className="kpi-value">{orders.rows.length}</strong>
          </button>
          <button type="button" className="kpi-card" onClick={() => setActiveTab('dealers')}>
            <span className="kpi-label">Customers</span>
            <strong className="kpi-value">{customersCount}</strong>
          </button>
          <button type="button" className="kpi-card" onClick={() => setActiveTab('dealers')}>
            <span className="kpi-label">Dealers ({pendingDealersCount} pending)</span>
            <strong className="kpi-value">{dealers.length}</strong>
          </button>
          <button type="button" className="kpi-card" onClick={() => setActiveTab('service')}>
            <span className="kpi-label">Service Requests</span>
            <strong className="kpi-value">{requests.rows.length}</strong>
          </button>
        </section>

        <nav className="tabs">
          {[
            ['orders', `Orders (${orders.rows.length})`],
            ['dealers', `Dealers (${dealers.length})`],
            ['service', `Service Desk (${requests.rows.length})`],
            ['products', `Products (${products.rows.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`tab-btn ${activeTab === key ? 'tab-active' : ''}`}
              onClick={() => setActiveTab(key)}
            >
              {label}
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
