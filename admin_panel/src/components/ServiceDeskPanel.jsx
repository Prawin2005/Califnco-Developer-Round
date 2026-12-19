import { useState } from 'react';
import { updateServiceRequestStatus } from '../services/adminService';

const SERVICE_STATUSES = ['pending', 'scheduled', 'in_progress', 'completed', 'cancelled'];

export function ServiceDeskPanel({ requests, loading, error }) {
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);

  async function handleStatusChange(requestId, status, customerId) {
    setBusyId(requestId);
    setActionError(null);
    try {
      await updateServiceRequestStatus(requestId, status, customerId);
    } catch (err) {
      setActionError(err?.message || 'Failed to update service request.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Service Desk ({requests.length})</h2>
          <p className="muted">
            Purifier installation, filter replacement, and repair requests from customers.
          </p>
        </div>
      </div>

      {(error || actionError) && (
        <div className="notice notice-error">{error || actionError}</div>
      )}

      {loading ? (
        <p className="empty-state">Loading service requests...</p>
      ) : requests.length === 0 ? (
        <p className="empty-state">No service requests submitted yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Customer</th>
                <th>Product &amp; Issue</th>
                <th>Address &amp; Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => {
                const rid = req.requestId || req.id;
                return (
                  <tr key={rid}>
                    <td className="mono">{rid}</td>
                    <td>
                      <strong>{req.customerName || 'Customer'}</strong>
                      <div className="subtext">{req.phone}</div>
                    </td>
                    <td>
                      <strong>{req.productName}</strong>
                      <div className="subtext">{req.issue}</div>
                    </td>
                    <td>
                      <div>{req.address}</div>
                      <div className="subtext">Preferred: {req.preferredDate || '—'}</div>
                    </td>
                    <td>
                      <select
                        className="select-sm"
                        value={req.status || 'pending'}
                        disabled={busyId === rid}
                        onChange={(e) => handleStatusChange(rid, e.target.value, req.customerId)}
                      >
                        {SERVICE_STATUSES.map((st) => (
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
