import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Utensils, LogIn, LogOut, User, ShieldCheck, PlusCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { kullanici, yoneticiMi, cikisYap } = useAuth();
  const navigate = useNavigate();

  const cikisIslemi = async () => {
    await cikisYap();
    navigate('/');
  };

  return (
    <header>
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <Utensils size={26} />
          <span>Kampüs Yemekhane</span>
        </Link>

        <div className="navbar-actions">
          {kullanici ? (
            <div className="user-info">
              {yoneticiMi && (
                <Link to="/yonetim/menu/yeni" className="btn btn-primary">
                  <PlusCircle size={16} />
                  Menü Ekle
                </Link>
              )}
              <span className="user-badge">
                {yoneticiMi ? <ShieldCheck size={16} /> : <User size={16} />}
                {kullanici.full_name} ({yoneticiMi ? 'Yönetici' : 'Öğrenci'})
              </span>
              <button onClick={cikisIslemi} className="btn btn-outline">
                <LogOut size={16} />
                Çıkış Yap
              </button>
            </div>
          ) : (
            <Link to="/giris" className="btn btn-primary">
              <LogIn size={16} />
              Giriş Yap / Kayıt Ol
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
