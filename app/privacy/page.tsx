import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function PrivacyPage() {
  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Gizlilik Politikası
          </h1>
          <p className="mt-2 text-muted-foreground">
            Son güncelleme: {new Date().toLocaleDateString('tr-TR')}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Veri Toplama ve Kullanım</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none">
            <p>
              Özel ders hizmetlerimizi sunmak için öğrenci ilerleme verilerini, ödev bilgilerini ve
              iletişim verilerini toplar ve kullanırız. Tüm veriler güvenle saklanır ve yalnızca
              aynı hesaptaki yetkili öğretmen, öğrenci ve velilerin erişimine açıktır.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>COPPA Uyumu</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none">
            <p>
              For students under 13 years of age, we require parental consent before collecting
              any personal information. Parents can review and manage their child&apos;s data at any time.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>GDPR Uyumu</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none">
            <p>
              Kullanıcılar verilerine erişme, dışa aktarma ve silme hakkına sahiptir. Öğretmenler
              tüm verilerini dışa aktarma özelliğiyle alabilir. Veriler depolanırken ve aktarılırken şifrelenir.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Veri Güvenliği</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none">
            <p>
              Tüm veriler endüstri standardı yöntemlerle şifrelenir. Aktarım sırasındaki veriler
              HTTPS/TLS ile korunur, depolanan veriler ise veritabanı sağlayıcısı tarafından şifrelenir.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>İletişim</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none">
            <p>
              Bu gizlilik politikasıyla ilgili sorularınız veya veri haklarınızı kullanmak için
              lütfen öğretmeninizle ya da sistem yöneticisiyle iletişime geçin.
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

