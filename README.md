# SicilOku

[Okuma masası](https://raltap.github.io/sicil-oku/) · [Yöntem ve atıflar](NOTLAR.md)

Windows ve macOS için tarayıcıda çalışan deneysel Osmanlıca belge okuyucusu. Bir veya daha fazla fotoğraf ve PDF seçin. Metinli PDF’lerde metin katmanı doğrudan alınır. Taranan sayfalarda yazı tanıma, tarayıcının kendi iş parçacığında ONNX Runtime Web ile yapılır. Model dosyaları siteden indirilir. Sunucuya belge gönderilmez. İSAM araması seçildiğinde arama kelimesi ilgili siteye yönlendirilir.

- **Kadı sicili** çift sayfada sağdan başlar, aradaki boşluğu, farklı yönlerdeki yazı bloklarını ve değişken satır eğimini hesaplayarak el yazısı modeline iletir. Fotoğraftaki kelimelere dokunabilir, büyütülmüş kırpımı ve sözlük karşılığını inceleyebilirsiniz. İşaretli alanlar yaklaşıktır. Özellikle birbirine giren satırlar, kenar yazıları ve mühürler otomatik okumayı yanıltabilir.
- **Matbu** doğrudan Latin harfli okuma yapar. El yazısı modeliyse Arap harfleri üretir. Latin harflerine geçiş sonradan sözlük ve kurallarla yapılır. Otomatik seçim iki görsel alan arasında karar vermeye çalışır. Yanlış model seçildiyse Tekrar oku ile değiştirin.
- **Günümüz Türkçesi** sınırlı kelime ve kalıp dönüşümleri uygular. Anlam ve sözdizimi hataları kalabilir. Benzer yazımlar öneridir. İlk açılıştaki iki temsili eğitim örneği elle hazırlanmıştır. İSAM bu uygulamanın sağlayıcısı değildir.

**Araştırma uyarısı** — El yazısı sicillerini uzman kontrolü olmadan alıntı veya çeviri için kullanmayın. Noktalı alt çizgiler otomatik tanımada şüpheli bulunan kelimeleri, köşeli ayraçlar yaklaşık harf karşılıklarını gösterir. İşaretsiz kelimeler de yanlış olabilir. Otomatik sonuçları belge aslıyla karşılaştırın.

## Yöntem

İki ayrı evrişimli ağ, çift yönlü LSTM ve CTC ile satır tanır. İlk ağın ağırlıkları sıfırdan, ikinci ağın ortak katmanları birinciden aktarılıp yeniden eğitildi. Model seçim ağı iki eğitim grubundan örnekler gördü. Olası okumalar, yalnızca eğitim bölümlerinden çıkarılan kelime sayıları ve karakter dizilerine göre sıralanır. Bu uygulama Azra veya bulut yapay zekâ API’si kullanmaz. Türkçe ve alternatif tanıma seçenekleri için Tesseract da bulunur.

- AKİS verisi yeniden bölündü. 7.446 satır eğitim, 188 satır doğrulama, 299 satır son test için ayrıldı. Kaynağın tamamı kendi yayınında test olarak adlandırılır. Buradaki sonuçlar özgün çalışmayla doğrudan karşılaştırılamaz.
- OpenITI MAKHZAN Osmanlıca alt kümesi çoğunlukla nesihtir. 3.311 satır eğitim, 151 doğrulama, özgün testten 142 ayrı satır. Arap harfli çıktı değerlendirilir. Latin aktarma ve Türkçe anlam değerlendirmeye dahil değildir.
- Gruplar doğrulanmış kadı sicili koleksiyonu değildir. Tek satır hata oranı sayfa bölütleme, farklı el yazıları, kelime konumu veya çeviri başarı oranı değildir. Lisans ve veri kaynakları için NOTLAR.md dosyasına bakın. OpenITI'ye dayalı bileşenler CC BY-NC-SA 4.0, ek okunuşlar CC BY-NC 4.0 kapsamındadır.

## Yerelde çalıştırma

Node.js 24 ile `npm ci` ve `npm run dev`. Statik dosyalar için `npm run build`. GitHub Pages iş akışı yalnızca dist dizinini yayımlar. Tarayıcı testi için `npx playwright install chromium` ve `node test.mjs https://raltap.github.io/sicil-oku/`. Test geçici örnek fotoğraf ve PDF üretir.

## Eğitim ve tekrar ölçüm

Bu adımlar yalnızca geliştiriciler içindir. Tarayıcıdan kullanımda gerekmez. Python 3.10, PyTorch 2.5.1 CUDA, OpenCV, PyArrow, RapidFuzz, ONNX 1.17, NumPy ve requests kullanıldı. Önce bench klasörü oluşturulur. İndirilen veriler ve ara dosyalar burada kalır. Farklı sürüm ve GPU’larda eğitim sonucu değişebilir.

1. `python download_akis.py`, `python download_hand.py`, `python train.py`. Eğitimdeki en düşük doğrulama hatalı ağırlık bench/net.pt olur.
2. `python hand.py` mevcut matbu ağırlıklarından başlar. İlk denemede aktarıma matbu modelin 11. turunda başlandı. `python route.py` küçük seçim ağını üretir.
3. `python export_model.py` ve `python hand.py --export` tarayıcı ağırlıklarını yazar.
4. `python language.py --test` ve `python language.py --hand --test` eğitim frekansları ve yerel değerlendirme verilerini üretir. `node score.mjs --test 0.3` ve `node score.mjs --hand --test 0.3` karakter hatasını ölçer.

## Önceki Tesseract denemesi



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

