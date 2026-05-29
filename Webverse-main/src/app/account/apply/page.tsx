
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useFirebase, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import {
  addDocumentNonBlocking,
  uploadFileAndGetURL,
} from '@/firebase/non-blocking-updates';
import { collection, serverTimestamp, query, where, doc, limit } from 'firebase/firestore';
import { ArrowLeft, Mail, Sparkles, UploadCloud, Clock, CheckCircle2, AlertCircle, Loader2, Globe, PenTool, Zap, BookOpen } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';
import { Label } from '@/components/ui/label';
import Image from 'next/image';
import type { CreatorApplication, UserProfile } from '@/lib/definitions';
import { Skeleton } from '@/components/ui/skeleton';

const formSchema = z.object({
  creatorName: z
    .string()
    .min(2, 'Creator name must be at least 2 characters.')
    .max(50, 'Creator name must be less than 50 characters.'),
  email: z.string().email('Please enter a valid email address.'),
  creatorType: z.enum(["Comic Creator", "Novel Writer", "Studio"], {
    required_error: 'You need to select a creator type.',
  }),
  portfolioUrl: z.string().url('Please enter a valid URL.').optional().or(z.literal('')),
  sampleFile: z
    .instanceof(File)
    .refine((file) => file.size < 10 * 1024 * 1024, 'File size must be less than 10MB.')
    .optional(),
  sampleText: z
    .string()
    .min(100, 'Please provide a more substantial sample (min 100 characters).')
    .max(10000, 'Sample text must be less than 10,000 characters.')
    .optional(),
  terms: z.boolean().refine(val => val === true, {
    message: 'You must agree to the terms and guidelines to become a creator.',
  }),
}).refine((data) => {
    if (data.creatorType === "Novel Writer") {
        return !!data.sampleText;
    }
    return !!data.sampleFile;
}, {
    message: "A work sample is required for your selected creator type.",
    path: ["creatorType"]
});

export default function ApplyForCreatorPage() {
  const { user, firestore, isUserLoading } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const userProfileRef = useMemoFirebase(() => user ? doc(firestore, 'user_profiles', user.uid) : null, [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  // Auth Redirect
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/signin?redirect=/account/apply');
    }
  }, [user, isUserLoading, router]);

  // Check for existing applications
  const applicationsQuery = useMemoFirebase(() => 
    user && !isProfileLoading ? query(
      collection(firestore, 'creator_applications'), 
      where('userId', '==', user.uid),
      limit(5)
    ) : null,
  [firestore, user, isProfileLoading]);

  const { data: applications, isLoading: isLoadingApps } = useCollection<CreatorApplication>(applicationsQuery);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      creatorName: '',
      email: user?.email || '',
      portfolioUrl: '',
      terms: false,
    },
  });

  const creatorType = form.watch('creatorType');

  // Sync email when user loads
  useEffect(() => {
    if (user?.email) {
      form.setValue('email', user.email);
    }
  }, [user, form]);

  // Handle preview generation
  const sampleFile = form.watch('sampleFile');
  useEffect(() => {
    if (sampleFile && sampleFile instanceof File) {
      const url = URL.createObjectURL(sampleFile);
      setPreviewUrl(url);
      return () => {
        if (url) URL.revokeObjectURL(url);
      };
    } else {
      setPreviewUrl(null);
    }
  }, [sampleFile]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Not Authenticated',
        description: 'You must be signed in to apply.',
      });
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      let sampleFileUrl = null;
      if (values.sampleFile) {
          sampleFileUrl = await uploadFileAndGetURL(
            `creator_samples/${user.uid}/${Date.now()}_${values.sampleFile.name}`,
            values.sampleFile,
            (progress) => setUploadProgress(progress)
          );
      }

      const applicationsRef = collection(firestore, 'creator_applications');
      await addDocumentNonBlocking(applicationsRef, {
        userId: user.uid,
        creatorName: values.creatorName,
        email: values.email,
        creatorType: values.creatorType,
        portfolioUrl: values.portfolioUrl,
        sampleFileUrl: sampleFileUrl,
        sampleText: values.sampleText || null,
        status: 'pending',
        submittedAt: serverTimestamp(),
      });

      toast({
        title: 'Application Submitted!',
        description: "Your application is under review. You'll be notified of the outcome.",
      });

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Submission Failed',
        description: error.message || 'An unexpected error occurred.',
      });
       setIsSubmitting(false);
    } 
  }

  const isLoading = isUserLoading || isProfileLoading || (user && isLoadingApps);
  const pendingApp = applications?.find(app => app.status === 'pending');
  const rejectedApp = applications?.find(app => app.status === 'rejected');

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Skeleton className="h-[600px] w-full rounded-xl" />
      </div>
    );
  }

  if (!user) return null;

  if (userProfile?.isCreator) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl text-center">
        <Card className="p-12">
          <div className="mx-auto bg-green-500/10 text-green-500 w-20 h-20 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <CardTitle className="text-3xl font-headline mb-4">You're already a Creator!</CardTitle>
          <CardDescription className="text-lg">
            Head over to the Creator Studio to manage your series and upload new content.
          </CardDescription>
          <Button asChild className="mt-8 px-8" size="lg">
            <Link href="/upload">Go to Creator Studio</Link>
          </Button>
        </Card>
      </div>
    );
  }

  if (pendingApp) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl text-center">
        <Card className="p-12">
          <div className="mx-auto bg-primary/10 text-primary w-20 h-20 rounded-full flex items-center justify-center mb-6">
            <Clock className="w-10 h-10" />
          </div>
          <CardTitle className="text-3xl font-headline mb-4">Application Under Review</CardTitle>
          <CardDescription className="text-lg">
            Thanks for applying! We've received your application and our team is currently reviewing your work. 
            We'll notify you via your Inbox once a decision is made.
          </CardDescription>
          <Button variant="outline" asChild className="mt-8 px-8" size="lg">
            <Link href="/more">Back to More</Link>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <div className="container mx-auto px-4 py-8 md:py-16 max-w-6xl">
        <div className="mb-8">
            <Button variant="ghost" size="sm" onClick={() => router.back()} className="rounded-xl">
                <ArrowLeft className="mr-2 w-4 h-4" /> Back
            </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Column: Info & Branding */}
            <div className="lg:col-span-5 space-y-8">
                <div>
                    <div className="bg-primary/10 text-primary w-16 h-16 rounded-[24px] flex items-center justify-center mb-6">
                        <Sparkles className="w-8 h-8" />
                    </div>
                    <h1 className="font-headline text-4xl md:text-6xl font-black tracking-tight text-foreground leading-tight">
                        Share your <br />
                        <span className="text-primary">stories</span> with <br />
                        the world.
                    </h1>
                    <p className="text-lg text-muted-foreground mt-6 leading-relaxed">
                        Join the WebVerse community. Whether you're an artist drawing epic battles or a novelist crafting deep narratives, we have a home for your creativity.
                    </p>
                </div>

                <div className="space-y-6 pt-8">
                    {[
                        { icon: Globe, title: "Global Reach", desc: "Connect with readers across continents instantly." },
                        { icon: Zap, title: "Optimized Formats", desc: "Native support for both vertical webtoons and prose." },
                        { icon: PenTool, title: "Creator Tools", desc: "Advanced scheduling and shared team management." },
                    ].map((feature, i) => (
                        <div key={i} className="flex gap-4">
                            <div className="shrink-0 p-3 bg-background rounded-2xl shadow-sm border">
                                <feature.icon className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-bold text-base">{feature.title}</h3>
                                <p className="text-sm text-muted-foreground">{feature.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Right Column: The Form */}
            <div className="lg:col-span-7">
                <Card className="shadow-2xl border-none rounded-[32px] overflow-hidden">
                    <CardHeader className="bg-primary p-8 md:p-10 text-primary-foreground">
                        <CardTitle className="font-headline text-3xl">Apply Now</CardTitle>
                        <CardDescription className="text-primary-foreground/80 text-base">
                            Our team reviews applications for quality and compliance.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 md:p-10">
                        {rejectedApp && (
                            <div className="mb-8 p-4 bg-destructive/10 border border-destructive/20 rounded-2xl flex gap-3">
                                <AlertCircle className="w-5 h-5 text-destructive shrink-0" />
                                <div>
                                    <p className="font-semibold text-destructive">Previous application rejected</p>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        {rejectedApp.rejectionReason || "You can submit a new application with updated work."}
                                    </p>
                                </div>
                            </div>
                        )}

                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <FormField
                                        control={form.control}
                                        name="creatorName"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="font-bold text-xs uppercase tracking-widest">Creator Name</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="Your public pen name" {...field} className="h-12 rounded-xl" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="email"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="font-bold text-xs uppercase tracking-widest">Contact Email</FormLabel>
                                                <FormControl>
                                                    <div className="relative">
                                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                                        <Input placeholder="you@example.com" {...field} className="pl-10 h-12 rounded-xl" />
                                                    </div>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <FormField
                                        control={form.control}
                                        name="creatorType"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="font-bold text-xs uppercase tracking-widest">Applying As</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="h-12 rounded-xl">
                                                            <SelectValue placeholder="Select path" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="Comic Creator">Comic Creator / Artist</SelectItem>
                                                        <SelectItem value="Novel Writer">Novel Writer / Novelist</SelectItem>
                                                        <SelectItem value="Studio">Studio / Publisher</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="portfolioUrl"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="font-bold text-xs uppercase tracking-widest">Portfolio Link</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="https://..." {...field} className="h-12 rounded-xl" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                {/* Dynamic Sample Section */}
                                {creatorType === 'Novel Writer' ? (
                                    <FormField
                                        control={form.control}
                                        name="sampleText"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="font-bold text-xs uppercase tracking-widest flex items-center gap-2">
                                                    <BookOpen className="w-3.5 h-3.5" /> Sample Chapter / Synopsis
                                                </FormLabel>
                                                <FormControl>
                                                    <Textarea 
                                                        placeholder="Provide a sample of your writing or a detailed synopsis of your story..." 
                                                        className="min-h-[250px] rounded-2xl bg-muted/30 p-6 leading-relaxed" 
                                                        {...field} 
                                                    />
                                                </FormControl>
                                                <FormDescription className="text-[10px]">Min 100 characters. Max 10,000.</FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                ) : (creatorType === 'Comic Creator' || creatorType === 'Studio') ? (
                                    <FormField
                                        control={form.control}
                                        name="sampleFile"
                                        render={({ field: { onChange, value, ...rest } }) => (
                                            <FormItem>
                                                <FormLabel className="font-bold text-xs uppercase tracking-widest">Work Sample</FormLabel>
                                                <FormControl>
                                                    <div className="relative border-2 border-dashed border-border rounded-3xl p-10 flex flex-col items-center justify-center text-center hover:border-primary transition-all cursor-pointer bg-muted/30 group">
                                                        {previewUrl ? (
                                                            <div className="relative w-full aspect-video rounded-2xl overflow-hidden mb-4 shadow-lg">
                                                                <Image src={previewUrl} alt="Sample Preview" fill className="object-cover" unoptimized />
                                                            </div>
                                                        ) : (
                                                            <UploadCloud className="w-16 h-16 text-muted-foreground mb-4 group-hover:scale-110 transition-transform" />
                                                        )}
                                                        <h3 className="font-bold text-lg">{value instanceof File ? value.name : 'Upload pages or character sheets'}</h3>
                                                        <p className="text-sm text-muted-foreground mt-1">PNG, JPG, or GIF up to 10MB</p>
                                                        <input
                                                            type="file"
                                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                            onChange={(e) => onChange(e.target.files ? e.target.files[0] : null)}
                                                            accept="image/png, image/jpeg, image/gif"
                                                            {...rest}
                                                        />
                                                    </div>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                ) : null}

                                <FormField
                                    control={form.control}
                                    name="terms"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-start space-x-4 space-y-0 rounded-2xl border p-6 bg-muted/20">
                                            <FormControl>
                                                <Checkbox
                                                    checked={field.value}
                                                    onCheckedChange={field.onChange}
                                                    className="mt-1"
                                                />
                                            </FormControl>
                                            <div className="space-y-1 leading-none">
                                                <FormLabel className="text-sm font-medium">
                                                    I agree to the <Link href="/terms" target="_blank" className="text-primary hover:underline">Terms of Use</Link> and <Link href="/guidelines" target="_blank" className="text-primary hover:underline">Guidelines</Link>.
                                                </FormLabel>
                                                <FormDescription className="text-xs">
                                                    I confirm that I own all rights to the content I intend to publish.
                                                </FormDescription>
                                                <FormMessage />
                                            </div>
                                        </FormItem>
                                    )}
                                />

                                {isSubmitting && uploadProgress > 0 && (
                                    <div className="space-y-3">
                                        <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-primary">
                                            <Label>Uploading Assets...</Label>
                                            <span>{uploadProgress.toFixed(0)}%</span>
                                        </div>
                                        <Progress value={uploadProgress} className="h-2" />
                                    </div>
                                )}
                                
                                <Button type="submit" className="w-full h-14 text-lg font-black rounded-2xl shadow-xl shadow-primary/20" disabled={isSubmitting}>
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                            Processing...
                                        </>
                                    ) : 'Submit Application'}
                                </Button>
                            </form>
                        </Form>
                    </CardContent>
                </Card>
            </div>
        </div>
      </div>
    </div>
  );
}
