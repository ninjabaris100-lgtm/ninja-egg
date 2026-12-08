# NinjaBox Tank Savaşı V8.9

## Değişiklikler
- AMED hediyesi Aferin eşleştirmesi güçlendirildi. Aferin ve olası alternatif adları (Thumbs Up, Like, Well Done, Bravo vb.) tanınır.
- AMED hediye kartında yalnızca “Aferin” gösterilir.
- Arka plan müziği `/osmanli_savas_muzigi.mp3` yolundan yüklenir ve döngüde çalar.
- Müzik sesi düşük seviyede (0.085) ayarlandı; tank vuruş efektlerinin ön planda kalması amaçlandı.
- Mobil tarayıcıların otomatik oynatma kısıtlaması nedeniyle müzik ilk dokunma/tıklama veya klavye etkileşiminde başlatılır.

## Müzik dosyası
`osmanli_savas_muzigi.mp3` dosyasını `index.html`, `server.js`, `package.json` ve `battle-tank.glb` ile aynı proje kök klasörüne yükleyin. Dosya adı birebir aynı olmalıdır.

## Korunanlar
- Hediye atış kuyruğu ve sıralama mantığı değiştirilmedi.
- `server.js`, `package.json` ve `battle-tank.glb` değiştirilmedi.
- Tank savaşının mevcut görseli, skorları, bombardıman ve atış efektleri korunmuştur.

Not: Aferin'in TikTok tarafından iletilen gerçek `giftName`/`giftId` değeri canlı yayın loglarında doğrulanmalıdır. Alternatif isim eşleştirmeleri olası ad farklılıklarını kapsar; gerçek LIVE testi yapılmamıştır.
