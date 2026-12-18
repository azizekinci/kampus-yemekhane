import React from 'react';
import { Utensils, LogIn, LogOut, User, ShieldCheck } from 'lucide-react';

const Navbar = ({ kullanici, onGirisAc, onCikisYap }) => {
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Utensils size={26} />
        <span>Kampüs Yemekhane</span>
      </div>

      <div className="navbar-actions">
        {kullanici ? (
          <div className="user-info">
            <span className="user-badge">
              {kullanici.role === 'admin' ? (
                <ShieldCheck size={16} />
              ) : (
                <User size={16} />
              )}
              {kullanici.full_name} ({kullanici.role === 'admin' ? 'Yönetici' : 'Öğrenci'})
            </span>
            <button onClick={onCikisYap} className="btn btn-outline">
              <LogOut size={16} />
              Çıkış Yap
            </button>
          </div>
        ) : (
          <button onClick={onGirisAc} className="btn btn-primary">
            <LogIn size={16} />
            Giriş Yap / Kayıt Ol
          </button>
        )}
      </div>
    </nav>
  );
};

export default Navbar;