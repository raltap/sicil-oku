# SicilOku

[Okuma masası](https://raltap.github.io/sicil-oku/) · [Yöntem ve atıflar](NOTLAR.md)

Tarayıcıda çalışan deneysel Osmanlıca okuma aracı. Çoklu fotoğraf ve PDF yükler, metin katmanını veya yerel OCR çıktısını sözlük ve sınırlı dil kurallarıyla işler. Harf tanıma Tesseract LSTM kullanır. Çeviri için dış servis veya üretken model kullanılmaz. Belgeler sunucuya yüklenmez. İSAM bağlantıları karşılaştırma amaçlıdır. İlk açılıştaki iki temsili örnek önceden hazırlanmıştır.

**Araştırma uyarısı** — El yazısı sicillerini güvenilir biçimde okumaz. Henüz uzman kontrolü olmadan alıntı veya çeviri için kullanılmamalıdır. Tanınmayan harf gruplarının yaklaşık karşılıkları köşeli ayraçla gösterilir. İşaretsiz kelimeler de yanlış olabilir. Atlanan satırları orijinal sayfadan kontrol edin.

## Yerelde çalıştırma

Node.js 24 ile `npm ci` ve `npm run dev`. Statik dosyalar için `npm run build`. GitHub Pages iş akışı yalnızca dist dizinini yayımlar.

Tarayıcı testi için `npx playwright install chromium` ve `node test.mjs https://raltap.github.io/sicil-oku/`. Test geçici örnek fotoğraf ve PDF üretir.

## Değerlendirme

[Akis](https://huggingface.co/datasets/OttomanNLP/Akis-Ottoman-Dataset) verisinden 0–49, 3000–3049 ve 6000–6049 numaralı 150 satır. Kaynak çalışması [Taşdemir vd., 2024, Automatic Transcription of Ottoman Documents Using Deep Learning](https://doi.org/10.1007/978-3-031-70442-0_26). Örnekler kadı sicili sayfalarını temsil etmez. Karşılıkları Latin harfli okumadır. Günümüz Türkçesi çevirileri değerlendirilmedi.

İlk 50 satır ve sonraki 100 satır ayrı karşılaştırıldı. Her iki gruba da geliştirme sırasında bakıldı. Bağımsız test sayılmaz. Ölçü, boşlukları, noktalamayı ve aksanları kaldırarak hesaplanan toplam Levenshtein uzaklığının referans karakter sayısına oranıdır. Düşük değer daha iyidir. Tarayıcıdaki tam sayfa algılaması yerine kırpılmış satırlar için Tesseract PSM 7 kullanıldı.

| 100 satır | Başlangıç CER | Sözlük ve harf dönüşümü sonrası CER |
|---|---:|---:|
| Arapça | %93,44 | %52,41 |
| Farsça | %93,28 | %51,27 |
| Arapça + Farsça | %93,31 | %51,60 |

Büyütülmüş ve kontrastı artırılmış satırlarda Farsça modelin son CER değeri %51,35 (2332 / 4541). Tam eşleşen satır yok. Bu ölçüm Türkçe çeviri doğruluğu değildir.

Yeniden çalıştırmak için Python 3, requests ve Pillow ile `python collect.py`, `python augment.py`, `node prepare.mjs`, `node evaluate.mjs`, `node evaluate.mjs zoom`. bench klasöründeki tahminler tekrar kullanılır. Sözlüğün kaynaklardan tekrar üretilmesi için `python dictionary.py` kullanılabilir. Kaynakların güncellenmesi sayıları değiştirebilir.

İki okumanın karşılaştırılması da denenmiştir. Büyütülmeyen 100 satırda sözcük ve kalıp eşleşmesine göre seçilen sonuç %50,67 CER (2301 / 4541) vermiştir. İlk 50 satırdaki %55,80 ile birlikte tüm 150 satır için %52,25 (3431 / 6566). Tek başına Farsça, 150 satır toplamında %52,24 (3430 / 6566). Bu nedenle birleşik modun genel olarak daha doğru olduğu söylenemez. İki okuma arasında sayfa bazında geçiş yapılabilir.
