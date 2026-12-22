export const ogunEtiketi = (ogun) => {
  if (ogun === 'sabah') return 'Kahvaltı';
  if (ogun === 'ogle') return 'Öğle Yemeği';
  if (ogun === 'aksam') return 'Akşam Yemeği';
  return ogun;
};

export const tarihFormatla = (tarihStr) => {
  if (!tarihStr) return '';
  return new Date(tarihStr).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

// Sunucudan gelen tarihi <input type="date"> için yerel 'YYYY-MM-DD' biçimine çevirir
export const yerelTarih = (deger = new Date()) => {
  const t = new Date(deger);
  const ay = String(t.getMonth() + 1).padStart(2, '0');
  const gun = String(t.getDate()).padStart(2, '0');
  return `${t.getFullYear()}-${ay}-${gun}`;
};
