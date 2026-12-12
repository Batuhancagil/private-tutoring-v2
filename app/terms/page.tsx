import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function TermsPage() {
  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Kullanım Koşulları
          </h1>
          <p className="mt-2 text-muted-foreground">
            Son güncelleme: {new Date().toLocaleDateString('tr-TR')}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Koşulların Kabulü</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none">
            <p>
              Bu özel ders platformunu kullanarak bu kullanım koşullarını kabul etmiş olursunuz.
              Kabul etmiyorsanız lütfen hizmeti kullanmayın.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kullanıcı Sorumlulukları</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none">
            <p>
              Kullanıcılar hesap bilgilerinin gizliliğinden ve hesapları altında gerçekleşen
              tüm işlemlerden sorumludur.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Veri Kullanımı</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none">
            <p>
              Öğrenci ilerleme verileri ve ödevler yalnızca platform içinde eğitim amacıyla kullanılır.
              Veriler açık onay olmadan üçüncü taraflarla paylaşılmaz.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sorumluluğun Sınırlandırılması</CardTitle>
          </CardHeader>
          <CardContent className="prose dark:prose-invert max-w-none">
            <p>
              Platform &quot;olduğu gibi&quot; sunulur ve herhangi bir garanti verilmez. Platformun
              kullanımından doğabilecek zararlardan sorumluluk kabul edilmez.
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

