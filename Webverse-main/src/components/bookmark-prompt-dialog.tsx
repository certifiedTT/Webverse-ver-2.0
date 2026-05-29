
'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Bookmark } from "lucide-react";

interface BookmarkPromptDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  mangaTitle: string;
}

export function BookmarkPromptDialog({ isOpen, onOpenChange, onConfirm, mangaTitle }: BookmarkPromptDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
           <div className="mx-auto bg-primary/10 text-primary w-16 h-16 rounded-full flex items-center justify-center mb-4">
                <Bookmark className="w-8 h-8" />
            </div>
          <AlertDialogTitle className="text-center">Enjoying this series?</AlertDialogTitle>
          <AlertDialogDescription className="text-center">
            Add "{mangaTitle}" to your Library to easily find it later.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center flex-col-reverse sm:flex-row gap-2">
          <AlertDialogCancel>Maybe later</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Add to Library</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
