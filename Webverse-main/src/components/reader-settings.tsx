
'use client';

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { ArrowDownToLine, Download, EyeOff, Settings, ArrowRightToLine, ArrowLeftToLine, Flag } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReaderSettingsProps {
    readingDirection: 'ltr' | 'rtl';
    setReadingDirection: (dir: 'ltr' | 'rtl') => void;
    pageFit: 'width' | 'height';
    setPageFit: (fit: 'width' | 'height') => void;
    isInfinityMode: boolean;
    setIsInfinityMode: (val: boolean) => void;
    hideUi: () => void;
    isOffline: boolean;
    onDownload: () => void;
    onReport: () => void;
}

export function ReaderSettings({
    readingDirection,
    setReadingDirection,
    pageFit,
    setPageFit,
    isInfinityMode,
    setIsInfinityMode,
    hideUi,
    isOffline,
    onDownload,
    onReport,
}: ReaderSettingsProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon">
          <Settings />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 bg-neutral-900 border-neutral-800 text-white">
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">Reader Settings</h4>
            <p className="text-sm text-muted-foreground">
              Customize your reading experience.
            </p>
          </div>
          <Separator className="bg-neutral-800" />
          <div className="grid gap-4">
             <div className="flex items-center justify-between">
              <Label>Page Fit</Label>
              <RadioGroup value={pageFit} onValueChange={(value: 'width' | 'height') => setPageFit(value)} className="flex items-center">
                 <div className="flex items-center space-x-2">
                    <RadioGroupItem value="width" id="fit-width" />
                    <Label htmlFor="fit-width">Width</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="height" id="fit-height" />
                    <Label htmlFor="fit-height">Height</Label>
                </div>
              </RadioGroup>
            </div>
            <div className="flex items-center justify-between">
              <Label>Reading Direction</Label>
              <RadioGroup value={readingDirection} onValueChange={(value: 'ltr' | 'rtl') => setReadingDirection(value)} className="flex items-center">
                 <div className="flex items-center space-x-2">
                    <RadioGroupItem value="ltr" id="dir-ltr" />
                    <Label htmlFor="dir-ltr" className="flex items-center gap-1"><ArrowRightToLine className="w-4 h-4"/> LTR</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="rtl" id="dir-rtl" />
                    <Label htmlFor="dir-rtl" className="flex items-center gap-1"><ArrowLeftToLine className="w-4 h-4"/> RTL</Label>
                </div>
              </RadioGroup>
            </div>
             <div className="flex items-center justify-between">
                <Label htmlFor="infinity-mode" className="flex flex-col space-y-1">
                    <span>Infinity Scroll</span>
                    <span className="font-normal leading-snug text-muted-foreground">
                        Automatically load the next chapter.
                    </span>
                </Label>
                <Switch
                    id="infinity-mode"
                    checked={isInfinityMode}
                    onCheckedChange={setIsInfinityMode}
                />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="offline-mode" className="flex flex-col space-y-1">
                  <span>Offline Mode</span>
                  <span className="font-normal leading-snug text-muted-foreground">
                      Download this series to read offline.
                  </span>
              </Label>
              <Button variant="ghost" size="icon" onClick={onDownload}>
                <Download className={cn("w-5 h-5", isOffline && "fill-current text-primary")}/>
              </Button>
            </div>
             <div className="flex items-center justify-between">
                <Label htmlFor="hide-ui" className="flex flex-col space-y-1">
                    <span>Distraction-free</span>
                     <span className="font-normal leading-snug text-muted-foreground">
                        Tap page to show UI again.
                    </span>
                </Label>
                <Button variant="ghost" size="icon" onClick={hideUi}>
                    <EyeOff />
                </Button>
            </div>
             <div className="flex items-center justify-between">
                <Label htmlFor="report-chapter" className="flex flex-col space-y-1 text-destructive">
                    <span>Report Chapter</span>
                     <span className="font-normal leading-snug text-muted-foreground">
                        Report this chapter for guideline violations.
                    </span>
                </Label>
                <Button variant="ghost" size="icon" onClick={onReport}>
                    <Flag className="w-5 h-5 text-destructive" />
                </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
