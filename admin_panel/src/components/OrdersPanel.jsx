import { useState } from 'react';
import { ORDER_STATUSES } from '../constants/schema';
import { updateOrderStatus } from '../services/adminService';

function formatTimestamp(ts) {
  if (!ts) return 'Just now';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  return date.toLocaleString();
}

export function OrdersPanel({ orders, loading, error }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const filtered = orders.filter((order) => {
    if (statusFilter !== 'all' && order.orderStatus !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (order.orderId || order.id || '').toLowerCase().includes(q) ||
      (order.customerName || '').toLowerCase().includes(q) ||
      (order.deliveryAddress || '').toLowerCase().includes(q)
    );
  });

  async function handleStatusChange(orderId, nextStatus, customerId) {
    setUpdatingId(orderId);
    setActionError(null);
    try {
      await updateOrderStatus(orderId, nextStatus, customerId);
    } catch (err) {
      setActionError(err?.message || 'Could not update order status.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Live Orders ({orders.length})</h2>
          <p className="muted">
            Synced in real time from Firestore <code>orders/</code> without manual page refresh.
          </p>
        </div>
        <div className="toolbar">
          <input
            type="search"
            className="input-sm"
            placeholder="Search order ID, customer, address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(error || actionError) && (
        <div className="notice notice-error">{error || actionError}</div>
      )}

      {loading ? (
        <p className="empty-state">Listening for live orders...</p>
      ) : filtered.length === 0 ? (
        <p className="empty-state">No orders match the current filter.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer / Role</th>
                <th>Items &amp; Total</th>
                <th>Payment</th>
                <th>Address</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => {
                const oid = order.orderId || order.id;
                const isExpanded = expandedId === oid;
                const items = Array.isArray(order.items) ? order.items : [];
                return (
                  <tr key={oid}>
                    <td>
                      <button
                        type="button"
                        className="link-btn mono"
                        onClick={() => setExpandedId(isExpanded ? null : oid)}
                      >
                        {oid}
                      </button>
                      <div className="subtext">{formatTimestamp(order.createdAt)}</div>
                      {isExpanded && (
                        <ul className="line-items">
                          {items.map((it, idx) => (
                            <li key={`${oid}-${idx}`}>
                              {it.name} × {it.quantity} (₹{it.unitPrice} = ₹{it.lineTotal})
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td>
                      <strong>{order.customerName || 'Customer'}</strong>
                      <div>
                        <span className={`pill pill-${order.customerRole === 'dealer' ? 'blue' : 'slate'}`}>
                          {(order.customerRole || 'customer').toUpperCase()}
                        </span>
                      </div>
                    </td>
                    <td>
                      <strong>₹{Number(order.subtotal || 0).toLocaleString('en-IN')}</strong>
                      <div className="subtext">{items.length} line item(s)</div>
                    </td>
                    <td>
                      <div className="mono">{order.paymentMethod || 'cod'}</div>
                      <span className={`pill pill-${order.paymentStatus === 'paid' ? 'green' : 'amber'}`}>
                        {(order.paymentStatus || 'pending').toUpperCase()}
                      </span>
                      {order.paymentId && <div className="subtext mono">{order.paymentId}</div>}
                    </td>
                    <td className="addr-cell">
                      <div>{order.deliveryAddress}</div>
                      {order.deliveryLat != null && order.deliveryLng != null && (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${order.deliveryLat}&mlon=${order.deliveryLng}#map=16/${order.deliveryLat}/${order.deliveryLng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="map-link"
                        >
                          OpenStreetMap Pin
                        </a>
                      )}
                    </td>
                    <td>
                      <select
                        className="select-sm"
                        value={order.orderStatus || 'placed'}
                        disabled={updatingId === oid}
                        onChange={(e) => handleStatusChange(oid, e.target.value, order.customerId)}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
