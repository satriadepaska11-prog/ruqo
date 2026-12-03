// Semua foto lokal: public/assets/properties/RKO001.jpg, RKO001-1.jpg, RKO001-2.jpg ...
export const PLACEHOLDER = '/assets/properties/placeholder.jpg'
export const propertyImages = Object.fromEntries(Array.from({length:8},(_,i)=>{const c='RKO00'+(i+1);return [c,`/assets/properties/${c}.jpg`]}))
export const imgOf = (code, i = 0) => i === 0 ? (propertyImages[code] || `/assets/properties/${code}.jpg`) : `/assets/properties/${code}-${i}.jpg`
