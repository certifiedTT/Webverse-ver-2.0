
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function GuidelinesPage() {
  return (
    <div className="container mx-auto max-w-2xl py-12">
       <Link href="/more" className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8">
        <ArrowLeft className="w-4 h-4" />
        Back to More
      </Link>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Content & Community Guidelines</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-foreground/80">
          <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">Be Respectful</h2>
            <p>WebVerse is a global community. Treat everyone with respect. Harassment, bullying, hate speech, and impersonation are not tolerated.</p>
          </section>
           <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">Content Rules for Creators</h2>
            <p>You must own the rights to all content you publish. Do not upload content that is illegal, sexually explicit, promotes self-harm, or contains extreme violence. We aim to foster a safe and creative environment.</p>
          </section>
           <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">Commenting</h2>
            <p>Keep comments constructive and relevant to the series. Do not post spam, spoilers without warning, or personal information. Use the report feature for comments that violate these rules.</p>
          </section>
          <section>
            <h2 className="font-bold text-lg mb-2 text-foreground">Reporting</h2>
            <p>If you see content or behavior that violates these guidelines, please use the report tool. Our moderation team will review all reports.</p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
