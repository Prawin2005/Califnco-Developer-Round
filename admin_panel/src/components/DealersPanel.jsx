import { useState } from 'react';
import { DEALER_STATUSES } from '../constants/schema';
import { updateDealerStatus } from '../services/adminService';

export function DealersPanel({ users, loading, error }) {
  const [filter, setFilter] = useState('all');
  const [busyUid, setBusyUid] = useState(null);
  const [actionError, setActionError] = useState(null);

  const dealers = users.filter((u) => u.role === 'dealer');
  const filtered = dealers.filter((d) =>
    filter === 'all' ? true : (d.dealerStatus || 'pending') === filter,
  );

  async function handleDecision(uid, status) {
    setBusyUid(uid);
    setActionError(null);
    try {
      await updateDealerStatus(uid, status);
    } catch (err) {
      setActionError(err?.message || 'Failed to update dealer status.');
    } finally {
      setBusyUid(null);
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Dealer Applications ({dealers.length})</h2>
          <p className="muted">
            Approve or reject dealers. Approved dealers immediately unlock wholesale pricing in the mobile app.
          </p>
        </div>
        <select
          className="select-sm"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All Dealers</option>
          <option value={DEALER_STATUSES.PENDING}>Pending</option>
          <option value={DEALER_STATUSES.APPROVED}>Approved</option>
          <option value={DEALER_STATUSES.REJECTED}>Rejected</option>
        </select>
      </div>

      {(error || actionError) && (
        <div className="notice notice-error">{error || actionError}</div>
      )}

      {loading ? (
        <p className="empty-state">Loading dealer accounts...</p>
      ) : filtered.length === 0 ? (
        <p className="empty-state">No dealer applications match this filter.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Business / Contact</th>
                <th>Email &amp; Phone</th>
                <th>UID</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((dealer) => {
                const uid = dealer.uid || dealer.id;
                const status = dealer.dealerStatus || 'pending';
                const tone =
                  status === 'approved' ? 'green' : status === 'rejected' ? 'red' : 'amber';
                return (
                  <tr key={uid}>
                    <td>
                      <strong>{dealer.name || 'Unnamed Dealer'}</strong>
                    </td>
                    <td>
                      <div>{dealer.email}</div>
                      <div className="subtext">{dealer.phone || '—'}</div>
                    </td>
                    <td className="mono subtext">{uid}</td>
                    <td>
                      <span className={`pill pill-${tone}`}>{status.toUpperCase()}</span>
                    </td>
                    <td>
                      <div className="btn-row">
                        <button
                          type="button"
                          className="btn btn-sm btn-approve"
                          disabled={busyUid === uid || status === 'approved'}
                          onClick={() => handleDecision(uid, DEALER_STATUSES.APPROVED)}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-reject"
                          disabled={busyUid === uid || status === 'rejected'}
                          onClick={() => handleDecision(uid, DEALER_STATUSES.REJECTED)}
                        >
                          Reject
                        </button>
                      </div>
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
