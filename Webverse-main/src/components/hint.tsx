
'use client';

import { useSessionStorage } from 'usehooks-ts';
import { Alert, AlertDescription } from './ui/alert';
import { X } from 'lucide-react';
import { Button } from './ui/button';
import { Info } from 'lucide-react';

interface HintProps {
    hintId: string;
    children: React.ReactNode;
}

export function Hint({ hintId, children }: HintProps) {
    const [isDismissed, setIsDismissed] = useSessionStorage(hintId, false);

    if (isDismissed) {
        return null;
    }

    return (
        <Alert className="mb-4 relative">
            <Info className="h-4 w-4" />
            <AlertDescription>
                {children}
            </AlertDescription>
            <Button 
                variant="ghost" 
                size="icon"
                className="absolute top-1/2 right-2 -translate-y-1/2 h-7 w-7"
                onClick={() => setIsDismissed(true)}
            >
                <X className="h-4 w-4" />
            </Button>
        </Alert>
    );
}
