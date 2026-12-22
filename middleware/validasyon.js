// Sunucu tarafı girdi doğrulama yardımcıları

const GECERLI_OGUNLER = ['sabah', 'ogle', 'aksam'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 'YYYY-MM-DD' biçiminde ve takvimde gerçekten var olan bir tarih mi?
const gecerliTarihMi = (deger) => {
  if (typeof deger !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(deger.trim())) {
    return false;
  }
  const [yil, ay, gun] = deger.trim().split('-').map(Number);
  const tarih = new Date(Date.UTC(yil, ay - 1, gun));
  return (
    tarih.getUTCFullYear() === yil &&
    tarih.getUTCMonth() === ay - 1 &&
    tarih.getUTCDate() === gun
  );
};

const gecerliOgunMu = (deger) =>
  GECERLI_OGUNLER.includes(String(deger || '').trim().toLowerCase());

const gecerliEmailMi = (deger) =>
  typeof deger === 'string' && deger.length <= 150 && EMAIL_REGEX.test(deger.trim());

// Menüye eklenecek yemek listesini doğrular ve temizler.
// Hata varsa { hata }, yoksa { yemekler } döner.
const yemekListesiniDogrula = (yemekler) => {
  if (!Array.isArray(yemekler) || yemekler.length === 0) {
    return { hata: 'Menüye en az bir yemek eklenmelidir.' };
  }

  const temizListe = [];
  for (const yemek of yemekler) {
    const ad = yemek && yemek.ad ? String(yemek.ad).trim() : '';
    if (ad === '' || ad.length > 150) {
      return { hata: 'Her yemeğin adı zorunludur ve en fazla 150 karakter olabilir.' };
    }

    let kalori = null;
    if (yemek.kalori !== undefined && yemek.kalori !== null && yemek.kalori !== '') {
      kalori = Number(yemek.kalori);
      if (!Number.isInteger(kalori) || kalori < 0 || kalori > 5000) {
        return { hata: `"${ad}" için kalori 0 ile 5000 arasında bir tam sayı olmalıdır.` };
      }
    }

    const kategori = yemek.kategori ? String(yemek.kategori).trim().slice(0, 50) : 'Ana Yemek';
    const id = yemek.id !== undefined && yemek.id !== null ? parseInt(yemek.id, 10) : null;

    temizListe.push({ id: Number.isInteger(id) ? id : null, ad, kategori: kategori || 'Ana Yemek', kalori });
  }

  return { yemekler: temizListe };
};

module.exports = {
  GECERLI_OGUNLER,
  gecerliTarihMi,
  gecerliOgunMu,
  gecerliEmailMi,
  yemekListesiniDogrula
};
