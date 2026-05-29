'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useFirestore, useUser, updateProfile } from '@/firebase';
import type { UserProfile } from '@/lib/definitions';
import { doc } from 'firebase/firestore';
import { updateDocumentNonBlocking, uploadFileAndGetURL } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import { useState, useRef } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Camera, Loader2, Link as LinkIcon, Globe } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Label } from './ui/label';
import { Separator } from './ui/separator';
import { InstagramIcon } from './icons/instagram';
import { PatreonIcon } from './icons/patreon';

interface EditProfileDialogProps {
  userProfile: UserProfile;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

const formSchema = z.object({
  username: z.string().min(2, 'Username must be at least 2 characters.').max(30, 'Username must not be longer than 30 characters.'),
  bio: z.string().max(160, 'Bio must not be longer than 160 characters.').optional().or(z.literal('')),
  personalLink: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
  instagramUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
  patreonUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
});

export function EditProfileDialog({ userProfile, isOpen, onOpenChange }: EditProfileDialogProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(userProfile.profilePicture || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: userProfile.username || '',
      bio: userProfile.bio || '',
      personalLink: userProfile.personalLink || '',
      instagramUrl: userProfile.instagramUrl || '',
      patreonUrl: userProfile.patreonUrl || '',
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast({ variant: 'destructive', title: 'File too large', description: 'Please select an image under 2MB.' });
        return;
      }
      setProfileFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user || !firestore) return;

    try {
      let profilePictureUrl = userProfile.profilePicture || null;

      if (profileFile) {
        setUploadProgress(0);
        profilePictureUrl = await uploadFileAndGetURL(
          `profile_pictures/${user.uid}/${Date.now()}_${profileFile.name}`,
          profileFile,
          (progress) => setUploadProgress(progress)
        );
      }

      const authUpdates: { displayName: string; photoURL?: string } = {
        displayName: values.username,
      };
      if (profilePictureUrl) {
        authUpdates.photoURL = profilePictureUrl;
      }
      await updateProfile(user, authUpdates);

      const profileRef = doc(firestore, 'user_profiles', user.uid);
      
      // Clean data to avoid Firestore 'undefined' errors
      const updatedProfileData: any = {
        username: values.username,
        bio: values.bio || "",
      };

      if (profilePictureUrl !== undefined) {
        updatedProfileData.profilePicture = profilePictureUrl;
      }

      if (userProfile.isCreator) {
          updatedProfileData.personalLink = values.personalLink || "";
          updatedProfileData.instagramUrl = values.instagramUrl || "";
          updatedProfileData.patreonUrl = values.patreonUrl || "";
      }

      updateDocumentNonBlocking(profileRef, updatedProfileData);

      toast({
        title: 'Profile Updated',
        description: 'Your changes have been saved successfully.',
      });
      onOpenChange(false);
      setProfileFile(null);
      setUploadProgress(0);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error updating profile',
        description: error.message || 'An unexpected error occurred.',
      });
    }
  }

  const currentUsername = form.watch('username');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) {
        setProfileFile(null);
        setPreviewUrl(userProfile.profilePicture || null);
      }
      onOpenChange(open);
    }}>
      <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-headline">Edit Profile</DialogTitle>
          <DialogDescription>
            Update your identity and social links on WebVerse.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 py-4">
            {/* Avatar Section */}
            <div className="flex flex-col items-center justify-center space-y-4">
              <div 
                className="relative cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
              >
                <Avatar className="w-28 h-28 border-4 border-muted shadow-sm transition-all group-hover:opacity-90">
                  <AvatarImage src={previewUrl || user?.photoURL || undefined} className="object-cover" />
                  <AvatarFallback className="text-3xl bg-primary/10 text-primary">
                    {(currentUsername || user?.displayName || user?.email || "?").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="text-white w-8 h-8" />
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </div>
              
              <div className="text-center">
                <Label className="text-sm font-semibold cursor-pointer hover:text-primary transition-colors" onClick={() => fileInputRef.current?.click()}>
                  Change profile photo
                </Label>
                <p className="text-[11px] text-muted-foreground mt-1">PNG, JPG up to 2MB</p>
              </div>

              {uploadProgress > 0 && uploadProgress < 100 && (
                <div className="w-full max-w-[240px] space-y-2">
                  <Progress value={uploadProgress} className="h-1.5" />
                  <p className="text-[10px] text-center font-medium animate-pulse text-primary uppercase tracking-wider">Uploading photo...</p>
                </div>
              )}
            </div>

            <Separator />

            {/* Basic Info */}
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <Input placeholder="Your display name" {...field} className="bg-muted/30" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Tell the universe a bit about yourself..."
                        className="resize-none min-h-[100px] bg-muted/30"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Creator Socials */}
            {userProfile.isCreator && (
              <div className="space-y-6 pt-2">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-primary">Social Links</h3>
                  <p className="text-xs text-muted-foreground">These will be visible on your public creator profile.</p>
                </div>
                
                <div className="grid gap-4">
                  <FormField
                    control={form.control}
                    name="personalLink"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Globe className="w-3.5 h-3.5 text-muted-foreground" /> Personal Website
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="https://yourportfolio.com" {...field} className="bg-muted/30" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="instagramUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <InstagramIcon className="w-3.5 h-3.5" /> Instagram
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="https://instagram.com/..." {...field} className="bg-muted/30" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="patreonUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <PatreonIcon className="w-3.5 h-3.5" /> Patreon
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="https://patreon.com/..." {...field} className="bg-muted/30" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="pt-6">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={form.formState.isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting} className="min-w-[120px]">
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
