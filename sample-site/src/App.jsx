import Navbar from './components/Navbar.jsx';
import Hero from './components/Hero.jsx';
import Features from './components/Features.jsx';
import Footer from './components/Footer.jsx';

export default function App() {
  return (
    <div className="min-h-screen bg-amber-50 text-stone-800">
      <Navbar />
      <Hero />
      <Features />
      <Footer />
    </div>
  );
}
