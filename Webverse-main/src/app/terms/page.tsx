
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function TermsOfUsePage() {
  return (
    <div className="container mx-auto max-w-2xl py-12">
      <Link href="/more" className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
        <ArrowLeft className="w-4 h-4" />
        Back to More
      </Link>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Terms of Use</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-foreground/80">
          <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">1. Acceptance of Terms</h2>
            <p>By accessing or using WebVerse, you agree to be bound by these Terms of Use and our Content & Community Guidelines. If you do not agree, please do not use our services.</p>
          </section>
          <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">2. User Accounts</h2>
            <p>You are responsible for maintaining the confidentiality of your account information. You agree to accept responsibility for all activities that occur under your account.</p>
          </section>
           <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">3. User Conduct</h2>
            <p>You agree not to engage in any activity that is harmful, abusive, harassing, or that infringes on the rights of others. This includes all interactions in comments and other community spaces. Refer to our Community Guidelines for more details.</p>
          </section>
          <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">4. Intellectual Property</h2>
            <p>All content published on WebVerse by creators is the property of those creators. You may not use, copy, or distribute content from the service without explicit permission from the content owner.</p>
          </section>
           <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">5. Termination</h2>
            <p>We may terminate or suspend your account at any time, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.</p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
