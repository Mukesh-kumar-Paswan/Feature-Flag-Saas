import { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api/v1/admin';

function AdminDashboard() {
  const [flags, setFlags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  // Fetch flags on mount and periodically
  const fetchFlags = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/flags`);
      setFlags(response.data);
      setError('');
    } catch (err) {
      console.error('Error fetching flags:', err);
      setError('Failed to fetch feature flags from server.');
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlags(true);

    const intervalId = setInterval(() => {
      fetchFlags(false);
    }, 5000);

    return () => clearInterval(intervalId);
  }, []);

  // Toggle flag status
  const handleToggle = async (flagId) => {
    try {
      setTogglingId(flagId);
      const response = await axios.put(`${API_BASE_URL}/flags/${flagId}/toggle`);
      const updatedFlag = response.data;
      
      // Update state locally
      setFlags((prevFlags) =>
        prevFlags.map((flag) => (flag._id === flagId ? updatedFlag : flag))
      );
    } catch (err) {
      console.error('Error toggling flag:', err);
      alert('Failed to toggle feature flag.');
    } finally {
      setTogglingId(null);
    }
  };

  // Update rollout percentage status
  const handleRolloutChange = async (flagId, value) => {
    const pct = Math.max(0, Math.min(100, Number(value) || 0));
    try {
      const currentFlag = flags.find(f => f._id === flagId);
      const response = await axios.put(`${API_BASE_URL}/flags/${flagId}/toggle`, {
        rolloutPercentage: pct,
        isActive: currentFlag.isActive
      });
      const updatedFlag = response.data;
      
      setFlags((prevFlags) =>
        prevFlags.map((flag) => (flag._id === flagId ? updatedFlag : flag))
      );
    } catch (err) {
      console.error('Error updating rollout percentage:', err);
      alert('Failed to update rollout percentage.');
      fetchFlags();
    }
  };

  if (loading && flags.length === 0) {
    return <div style={{ fontSize: '18px', textAlign: 'center', padding: '50px' }}>Loading flags...</div>;
  }

  return (
    <div style={{ padding: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>Active Feature Flags</h2>
        <button 
          onClick={fetchFlags} 
          style={{
            padding: '6px 12px',
            backgroundColor: '#6c757d',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Refresh
        </button>
      </div>

      {error && (
        <div style={{ padding: '12px', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px', marginBottom: '20px' }}>
          {error}
        </div>
      )}

      {flags.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#666', padding: '20px' }}>No feature flags found. Please create one in the backend database.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
          <thead>
            <tr style={{ backgroundColor: '#f1f1f1', borderBottom: '2px solid #ccc' }}>
              <th style={{ padding: '12px', textAlign: 'left' }}>Name</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Key</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Environment</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Project ID</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Status</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Rollout %</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Total Requests</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {flags.map((flag) => (
              <tr key={flag._id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: 'bold' }}>{flag.name}</td>
                <td style={{ padding: '12px' }}><code style={{ backgroundColor: '#f4f4f4', padding: '2px 6px', borderRadius: '4px' }}>{flag.key}</code></td>
                <td style={{ padding: '12px' }}>
                  <span style={{
                    padding: '3px 8px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    backgroundColor: flag.environment === 'production' ? '#f8d7da' : '#d1ecf1',
                    color: flag.environment === 'production' ? '#721c24' : '#0c5460'
                  }}>
                    {flag.environment}
                  </span>
                </td>
                <td style={{ padding: '12px', fontSize: '12px', color: '#555' }}>{flag.projectId}</td>
                <td style={{ padding: '12px', textAlign: 'center' }}>
                  <span style={{
                    padding: '5px 10px',
                    borderRadius: '4px',
                    fontSize: '13px',
                    fontWeight: 'bold',
                    backgroundColor: flag.isActive ? '#d4edda' : '#e2e3e5',
                    color: flag.isActive ? '#155724' : '#383d41'
                  }}>
                    {flag.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td style={{ padding: '12px', textAlign: 'center' }}>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={flag.rolloutPercentage ?? 100}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFlags(prev => prev.map(f => f._id === flag._id ? { ...f, rolloutPercentage: val } : f));
                    }}
                    onBlur={(e) => handleRolloutChange(flag._id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleRolloutChange(flag._id, e.target.value);
                        e.target.blur();
                      }
                    }}
                    style={{
                      width: '60px',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      border: '1px solid #ccc',
                      textAlign: 'center'
                    }}
                  />
                </td>
                <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold' }}>
                  {flag.evaluationCount ?? 0}
                </td>
                <td style={{ padding: '12px', textAlign: 'center' }}>
                  <button
                    onClick={() => handleToggle(flag._id)}
                    disabled={togglingId === flag._id}
                    style={{
                      padding: '6px 14px',
                      backgroundColor: flag.isActive ? '#dc3545' : '#28a745',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: togglingId === flag._id ? 'not-allowed' : 'pointer',
                      fontWeight: 'bold',
                      minWidth: '80px',
                      opacity: togglingId === flag._id ? 0.7 : 1
                    }}
                  >
                    {togglingId === flag._id ? 'Saving...' : flag.isActive ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default AdminDashboard;
