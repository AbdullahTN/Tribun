# Tribün — Canlı Maç Sonuçları (iOS Öncelikli)

**Tribün**, React Native (Expo + TypeScript) ile geliştirilmiş iOS öncelikli çoklu spor canlı skor, maç detayı, 2D saha dizilişi, bülten/sanal kupon, puan durumu ve canlı tribün sohbeti uygulamasıdır.

## Özellikler
- **Çoklu Spor Canlı Skor Akışı:** Futbol, Basketbol ve Tenis için canlı dakika/periyot/set akışı, tarih seçici, sadece canlı filtresi ve anlık arama.
- **Maç Detayı:** Canlı skorboard, olay zaman çizelgesi, karşılaştırmalı istatistik barları, **SVG 2D Saha Kadrosu** (formasyon + oyuncu puanları), oranlar ve **Tribün Canlı Sohbet + Skor Tahmini**.
- **Bülten & Sanal Kupon:** MS 1/X/2, 2.5 Alt/Üst ve KG oranlarına tek dokunuşla seçim, alt barda açılan iOS modal kupon sepeti, sanal TP bakiyesi ve kupon geçmişi.
- **Favoriler & iOS Bildirimleri:** Takım/maç takibi, üstten kayan dinamik gol bildirimi banner'ı ve iOS dokunsal titreşim (`expo-haptics`).
- **Ligler & Puan Durumu:** Trendyol Süper Lig, Premier League ve EuroLeague puan tabloları (Avrupa/Play-Off/Düşme hattı renkleri) ve gol/sayı krallığı.
- **Hibrit Veri Motoru:** `API-Football` veya `football-data.org` anahtarı girildiğinde gerçek verileri çeker; anahtar yoksa veya limit dolarsa otomatik olarak gerçek zamanlı simülasyon motoruyla çalışır.

## iPhone'da Çalıştırma (Windows'tan Mac Gerekmeden)

1. iPhone'una App Store'dan **Expo Go** uygulamasını indir.
2. Bilgisayar ve iPhone'un aynı Wi-Fi ağında olsun.
3. Terminalde başlat:
   ```bash
   npm start
   ```
4. Terminalde çıkan QR kodu iPhone Kamerası ile okut — **Tribün** doğrudan iPhone'da açılır.

> Alternatif olarak tarayıcıda hızlıca görmek için: `npm run web`

## Gerçek App Store / TestFlight iOS Çıktısı (EAS Build)
```bash
npm install -g eas-cli
eas login
eas build --platform ios
```
