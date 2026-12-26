import { Outlet } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import { ToastProvider } from './components/Toast';

export default function App() {
  return (
    <ToastProvider>
      <div className="mk" style={{ fontFamily: "'Schibsted Grotesk', system-ui, sans-serif", fontSize: 16, lineHeight: 1.5 }}>
        <Header />
        <Outlet />
        <Footer />
      </div>
    </ToastProvider>
  );
}
