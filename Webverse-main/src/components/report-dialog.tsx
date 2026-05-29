
'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useFirestore, useUser, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';

type ReportReason = 'Inappropriate Content' | 'Spam' | 'Copyright Infringement' | 'Other';

interface ReportDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  reportedContentId: string;
  contentType: 'series' | 'chapter' | 'comment';
  creatorId?: string; // Optional: Allows content creators to see reports regarding their work
}

export function ReportDialog({ isOpen, onOpenChange, reportedContentId, contentType, creatorId }: ReportDialogProps) {
  const [reason, setReason] = useState<ReportReason | undefined>();
  const [otherDetails, setOtherDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();

  const handleSubmit = async () => {
    if (!reason) {
      toast({ variant: 'destructive', title: 'Please select a reason for your report.' });
      return;
    }

    if (!user) {
        toast({ variant: 'destructive', title: 'You must be signed in to report content.' });
        return;
    }
    
    setIsSubmitting(true);

    try {
        const reportsRef = collection(firestore, 'reports');
        await addDocumentNonBlocking(reportsRef, {
            userId: user.uid, // Primary security gate field
            reporterId: user.uid,
            reportedContentId,
            contentType,
            reason,
            creatorId: creatorId || '', // Associated creator for self-moderation visibility
            details: reason === 'Other' ? otherDetails : '',
            timestamp: serverTimestamp(),
            status: 'pending'
        });

        toast({
            title: 'Report Submitted',
            description: 'Thank you for helping keep WebVerse safe. Our team will review your report.',
        });
        
        onOpenChange(false);
        setReason(undefined);
        setOtherDetails('');
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Report Failed',
            description: 'Could not submit report at this time. Please try again later.',
        });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report Content</DialogTitle>
          <DialogDescription>
            Please select a reason for reporting this {contentType}. Your report is anonymous.
          </DialogDescription>
        </DialogHeader>

        <RadioGroup value={reason} onValueChange={(value: ReportReason) => setReason(value)} className="my-4 space-y-2">
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Inappropriate Content" id="r1" />
            <Label htmlFor="r1">Inappropriate Content</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Spam" id="r2" />
            <Label htmlFor="r2">Spam or Misleading</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Copyright Infringement" id="r3" />
            <Label htmlFor="r3">Copyright Infringement</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="Other" id="r4" />
            <Label htmlFor="r4">Other</Label>
          </div>
        </RadioGroup>

        {reason === 'Other' && (
          <Textarea
            placeholder="Please provide more details..."
            value={otherDetails}
            onChange={(e) => setOtherDetails(e.target.value)}
          />
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!reason || isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Submit Report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
