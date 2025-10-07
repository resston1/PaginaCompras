// App.tsx
import React from "react";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Article from "./components/Article";
import ProductDetail from "./pages/ProductDetail";
import { AuthProvider } from "./context/AuthContext";

const About = () => <h1 style={{ padding: 20 }}>Acerca</h1>;
const Contact = () => <h1 style={{ padding: 20 }}>Contacto</h1>;

const App: React.FC = () => {
  return (
    <AuthProvider>
      <div className="app-container">
        <header>
          <Navbar/>
        </header> 
        <main>
          <Routes>
            <Route path="/" element={<Article/>} />
            <Route path="/producto/:id" element={<ProductDetail/>} />
            <Route path="/about" element={<About/>} />
            <Route path="/contact" element={<Contact/>} />
          </Routes>
        </main>
      </div>
    </AuthProvider>
  );
};

export default App;
