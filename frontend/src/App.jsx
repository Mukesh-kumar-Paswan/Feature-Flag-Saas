import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import AdminDashboard from './AdminDashboard';
import DemoPlayground from './DemoPlayground';

function App() {
  return (
    <BrowserRouter>
      <div style={{ fontFamily: 'sans-serif', padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #ccc', paddingBottom: '15px', marginBottom: '20px' }}>
          <h1 style={{ margin: 0, fontSize: '24px' }}>Feature Flag Portal</h1>
          <nav style={{ display: 'flex', gap: '15px' }}>
            <Link to="/admin" style={{ padding: '8px 16px', textDecoration: 'none', background: '#007bff', color: '#fff', borderRadius: '4px', fontWeight: 'bold' }}>Admin Dashboard</Link>
            <Link to="/demo" style={{ padding: '8px 16px', textDecoration: 'none', background: '#28a745', color: '#fff', borderRadius: '4px', fontWeight: 'bold' }}>Demo Playground</Link>
          </nav>
        </header>

        <main>
          <Routes>
            <Route path="/" element={<Navigate to="/admin" replace />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/demo" element={<DemoPlayground />} />
            <Route path="*" element={
              <div>
                <h2>Page Not Found</h2>
                <p>Please navigate using the links in the header.</p>
              </div>
            } />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
