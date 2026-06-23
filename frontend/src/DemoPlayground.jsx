import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';

const BACKEND_URL = 'http://localhost:3000';
// Hardcoded test projectId as fallback
const TEST_PROJECT_ID = '60d5ec4b9b1d8a23d4e8c111';

function DemoPlayground() {
  const [projectId, setProjectId] = useState(TEST_PROJECT_ID);
  const [apiKey, setApiKey] = useState('');
  const [simulatedUserId, setSimulatedUserId] = useState('alice');
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [flags, setFlags] = useState({});
  const [log, setLog] = useState([]);

  const simulatedUserIdRef = React.useRef(simulatedUserId);
  simulatedUserIdRef.current = simulatedUserId;

  const apiKeyRef = React.useRef(apiKey);
  apiKeyRef.current = apiKey;

  // Fetch API key dynamically when projectId changes
  useEffect(() => {
    const fetchApiKey = async () => {
      try {
        const projRes = await axios.get(`${BACKEND_URL}/api/v1/admin/projects`);
        const proj = projRes.data.find(p => p._id === projectId);
        if (proj) {
          setApiKey(proj.apiKey);
        }
      } catch (err) {
        console.error('Error fetching api key:', err);
      }
    };
    if (projectId) {
      fetchApiKey();
    }
  }, [projectId]);

  // Fetch flags on mount to extract real projectId
  useEffect(() => {
    const fetchInitialFlags = async () => {
      try {
        const response = await axios.get(`${BACKEND_URL}/api/v1/admin/flags`);
        if (response.data && response.data.length > 0) {
          const firstFlag = response.data[0];
          if (firstFlag.projectId) {
            setProjectId(firstFlag.projectId);
          }
        }
      } catch (err) {
        console.error('Error fetching initial flags for DemoPlayground:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialFlags();
  }, []);

  const fetchEvaluatedFlags = async () => {
    if (!apiKey) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/v1/client/flags`, {
        params: {
          environment: 'production',
          userId: simulatedUserId,
        },
        headers: {
          'x-api-key': apiKey,
        },
      });

      const evaluated = {};
      response.data.forEach((f) => {
        evaluated[f.key] = f.isActive;
      });
      setFlags(evaluated);
    } catch (err) {
      console.error('Error fetching evaluated flags:', err);
    }
  };

  // Re-fetch evaluated flags whenever user ID or API key changes
  useEffect(() => {
    if (apiKey) {
      fetchEvaluatedFlags();
    }
  }, [simulatedUserId, apiKey]);

  useEffect(() => {
    if (loading) return;

    // Initialize Socket.io client connection
    const socket = io(BACKEND_URL);

    socket.on('connect', () => {
      setIsConnected(true);
      addLog(`Connected to WebSocket server (ID: ${socket.id})`);
      // Join the project room
      socket.emit('join_project', projectId);
      addLog(`Emitted 'join_project' with ID: ${projectId}`);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      addLog('Disconnected from WebSocket server');
    });

    // Listen for real-time feature flag updates
    socket.on('flag_updated', (data) => {
      addLog(`Event 'flag_updated' received: ${JSON.stringify(data)}. Re-evaluating flags for user: ${simulatedUserIdRef.current}...`);
      
      const currentApiKey = apiKeyRef.current;
      const currentUserId = simulatedUserIdRef.current;
      if (currentApiKey) {
        axios.get(`${BACKEND_URL}/api/v1/client/flags`, {
          params: {
            environment: 'production',
            userId: currentUserId,
          },
          headers: {
            'x-api-key': currentApiKey,
          },
        }).then(response => {
          const evaluated = {};
          response.data.forEach((f) => {
            evaluated[f.key] = f.isActive;
          });
          setFlags(evaluated);
        }).catch(err => {
          console.error('Error fetching evaluated flags after update:', err);
        });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [projectId, loading]);

  const addLog = (message) => {
    setLog((prev) => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev.slice(0, 19)]);
  };

  const handleRoomChange = (e) => {
    setProjectId(e.target.value);
  };

  if (loading) {
    return (
      <div style={{ fontSize: '18px', textAlign: 'center', padding: '50px', fontFamily: 'sans-serif', color: '#666' }}>
        Loading Demo Playground...
      </div>
    );
  }

  // Determine theme styling based on dark_mode feature flag
  const playgroundStyle = {
    padding: '30px',
    borderRadius: '8px',
    border: '1px solid #ccc',
    marginTop: '20px',
    transition: 'all 0.3s ease',
    backgroundColor: flags.dark_mode ? '#1e1e1e' : '#ffffff',
    color: flags.dark_mode ? '#f5f5f5' : '#333333',
  };

  return (
    <div style={{ padding: '10px' }}>
      <h2>Client Demo Playground</h2>
      <p style={{ color: '#666' }}>
        This page represents an external client's website. It subscribes to real-time feature flag updates using WebSockets.
      </p>

      {/* Connection and Project Room Details */}
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '6px', border: '1px solid #e9ecef' }}>
        <div>
          <strong>Status: </strong>
          <span style={{ 
            color: isConnected ? '#28a745' : '#dc3545', 
            fontWeight: 'bold' 
          }}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        
        <div>
          <strong>Project Room: </strong>
          <input 
            type="text" 
            value={projectId} 
            onChange={handleRoomChange} 
            style={{ 
              padding: '4px 8px', 
              fontSize: '14px', 
              borderRadius: '4px', 
              border: '1px solid #ccc',
              width: '240px' 
            }} 
          />
          <span style={{ fontSize: '12px', color: '#666', marginLeft: '8px' }}>
            (Defaults to hardcoded test ID)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <strong>Simulated User ID: </strong>
          <input 
            type="text" 
            value={simulatedUserId} 
            onChange={(e) => setSimulatedUserId(e.target.value)} 
            style={{ 
              padding: '4px 8px', 
              fontSize: '14px', 
              borderRadius: '4px', 
              border: '1px solid #ccc',
              width: '150px' 
            }} 
          />
          <button
            onClick={() => setSimulatedUserId(Math.random().toString(36).substring(7))}
            style={{
              padding: '4px 10px',
              fontSize: '14px',
              backgroundColor: '#007bff',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            🎲 Randomize User
          </button>
        </div>
      </div>

      {/* Visual Sandbox demonstrating feature flags */}
      <div style={playgroundStyle}>
        <h3>Sandbox Application</h3>
        <p>This box visualizes how the application state responds instantly to flag changes.</p>
        
        {/* Flag status indicator pill */}
        <div style={{ display: 'flex', gap: '10px', margin: '15px 0' }}>
          {Object.entries(flags).map(([key, active]) => (
            <span key={key} style={{ 
              fontSize: '12px', 
              padding: '4px 8px', 
              borderRadius: '12px', 
              fontWeight: 'bold',
              backgroundColor: active ? '#28a745' : '#6c757d',
              color: '#fff' 
            }}>
              {key}: {active ? 'ON' : 'OFF'}
            </span>
          ))}
        </div>

        {/* 1. Promotional Banner Feature Flag Demo */}
        {flags.promo_banner ? (
          <div style={{ 
            padding: '15px', 
            backgroundColor: '#fff3cd', 
            color: '#856404', 
            border: '1px solid #ffeeba', 
            borderRadius: '4px',
            marginBottom: '20px',
            fontWeight: 'bold',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
          }}>
            🎉 Special Summer Offer: 50% Off on All Plans! Use code <span style={{ textDecoration: 'underline' }}>SUMMER50</span>
          </div>
        ) : (
          <div style={{ padding: '15px', border: '1px dashed #ccc', borderRadius: '4px', marginBottom: '20px', textAlign: 'center', color: '#999' }}>
            (Promo banner is currently disabled by feature flag)
          </div>
        )}

        {/* 2. Checkout Flow Feature Flag Demo */}
        <div style={{ marginTop: '20px' }}>
          <h4>Checkout Module</h4>
          {flags.new_checkout ? (
            <div>
              <p style={{ color: '#28a745', fontWeight: 'bold' }}>✨ New 1-Click Smart Checkout enabled!</p>
              <button style={{ padding: '10px 20px', fontSize: '15px', backgroundColor: '#28a745', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                Express Checkout
              </button>
            </div>
          ) : (
            <div>
              <p>Standard Checkout Process</p>
              <button style={{ padding: '8px 16px', fontSize: '14px', backgroundColor: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                Proceed to Checkout
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Debug Logs list */}
      <div style={{ marginTop: '30px' }}>
        <h4>Real-Time WebSocket Log</h4>
        <div style={{ 
          backgroundColor: '#333', 
          color: '#00ff00', 
          fontFamily: 'monospace', 
          padding: '15px', 
          borderRadius: '6px', 
          maxHeight: '180px', 
          overflowY: 'auto',
          fontSize: '13px'
        }}>
          {log.length === 0 ? 'Waiting for events...' : log.map((entry, index) => (
            <div key={index} style={{ marginBottom: '4px' }}>{entry}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default DemoPlayground;
