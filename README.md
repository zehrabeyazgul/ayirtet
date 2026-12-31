# Gerçek mi, yapay zekâ mı?

Yüklenen görselin yapay zekâ ile üretilmiş olma ihtimalini tahmin eden, ücretsiz ve sunucusuz bir sayfa: https://zehrabeyazgul.github.io/sahte-goruntu-tespiti/

Model tarayıcının içinde çalışır, görsel hiçbir yere gönderilmez. İlk açılışta yaklaşık 40 MB'lık model iner.

## Ne kadar doğru?

1085 görsellik bir denemede (418 gerçek fotoğraf, 15 farklı üreticiden 667 yapay görsel) sayfa şu ayarla sınandı: puan 95 ve üzerindeyse "yapay zekâ", 40 ve altındaysa "iz bulunamadı", arası "kararsız".

- Yapay görsellerin %82'sine "yapay zekâ" dedi.
- Gerçek fotoğrafların %5'ine yanlışlıkla "yapay zekâ" dedi.

95 sınırı bu denemenin sonuçlarına bakılarak seçildi; başka görsellerde sonuç daha kötü olabilir. Sonuç bir tahmindir, kanıt değildir. Tek başına buna bakılarak kimse hakkında karar verilmemelidir.

## Bilgisayarda çalıştırma

Sayfa dosyaya çift tıklanarak açılmaz, küçük bir yerel sunucu ister:

```
python -m http.server 8000
```

Ardından tarayıcıda http://localhost:8000 açılır.

## Kaynaklar ve lisanslar

`model.onnx`, [s-gehring/detectra-openfake](https://huggingface.co/s-gehring/detectra-openfake) modelidir ve değiştirilmeden kullanılmıştır. Lisansı [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): yalnız ticari olmayan kullanım. Modelin kendi atıf metni:

> Attribution: OpenFake by Victor Livernoche, Akshatha Arodi, Andreea Musulan, Zachary Yang, Adam Salvail, Gaétan Marceau Caron, Jean-François Godbout and Reihaneh Rabbany ([arXiv:2509.09495](https://arxiv.org/abs/2509.09495)). Detectra v3 by TensorFold. Community Forensics by Jeongsoo Park and Andrew Owens.
>
> Improved using Qwen: part of the self-generated training images come from Qwen-Image 2.1 and Qwen-Image 2.1 Turbo under the Qwen Research License.

`ort/` klasörü [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.31.1 dosyalarını içerir, lisansı MIT'tir (`ort/LICENSE`).
