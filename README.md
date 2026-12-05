# Tribün — Canlı Maç Sonuçları (Maçkolik Tarzı iOS Uygulaması)

**Tribün**, React Native (Expo + TypeScript) ile geliştirilmiş, **klasik Maçkolik tasarım diline** ve **%100 gerçek canlı spor API'sine** (API anahtarı gerekmeden) sahip iOS öncelikli canlı skor uygulamasıdır.

## Öne Çıkan Özellikler
- **%100 Gerçek Canlı Veri (Anahtarsız):** Trendyol Süper Lig, UEFA Şampiyonlar Ligi, UEFA Avrupa Ligi, Konferans Ligi, Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Eredivisie, Liga Portugal, NBA ve ATP/WTA maçları gerçek zamanlı çekilir ve 20 saniyede bir güncellenir.
- **Klasik Maçkolik Yatay Maç Düzeni:** Lacivert üst bar, tek satırda `Ev Sahibi [Logo]  2 - 1  [Logo] Deplasman` ve altında `İY` (ilk yarı) skoru, kırmızı kart işareti, canlı kırmızı dakika akışı ve açılır/kapanır lig bantları.
- **Açık (Klasik Maçkolik) & Koyu Mod:** Tek dokunuşla klasik beyaz/lacivert veya koyu tema.
- **Tarih Gezintisi & Filtreler:** `Tümü`, `Canlı`, `İddaa` (satır altı oran şeridi) ve `Favoriler` filtreleri + herhangi bir güne gitme (`< Tarih >`).
- **Gerçek Maç Detayı:** Canlı olaylar (gol, asist, kart, değişiklik), son 5 maç formu, gerçek istatistikler, gerçek formasyonlu 2D yeşil saha ilk 11 kadrosu + yedek kulübesi, gömülü canlı puan durumu, İddaa oranları ve Maç Forumu.
- **Otomatik iOS `.ipa` Derlemesi:** Her push'ta GitHub Actions (`macos-latest`) üzerinden `Tribun-iOS-unsigned.ipa` otomatik üretilir ve Releases (`latest-ios`) sayfasına eklenir.
