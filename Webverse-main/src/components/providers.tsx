"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { FirebaseClientProvider } from "@/firebase";
import { Toaster } from "@/components/ui/toaster";
import { useEffect, useState } from "react";
import { SplashScreen } from "./splash-screen";
import { UIProvider, useUI } from "@/context/ui-context";
import { SignInDialog } from "./sign-in-dialog";
import { PremiumPromptDialog } from "./premium-prompt-dialog";
import { RechargeSheet } from "./recharge-sheet";

function AppBootstrapper({ children }: { children: React.ReactNode }) {
  const { 
    isSignInDialogOpen, 
    closeSignInDialog, 
    isPremiumDialogOpen, 
    closePremiumDialog,
    isRechargeSheetOpen,
    closeRechargeSheet,
    spendableCoins,
    setSpendableCoins
  } = useUI();
  const [isBooting, setIsBooting] = useState(true);

  useEffect(() => {
    setIsBooting(false);
  }, []);

  const handleRecharge = (amount: number) => {
    setSpendableCoins(prev => prev + amount);
  }

  return (
    <>
      <SplashScreen isVisible={isBooting} />
        {!isBooting && children}
        <Toaster />
        <SignInDialog isOpen={isSignInDialogOpen} onOpenChange={closeSignInDialog} />
        <PremiumPromptDialog isOpen={isPremiumDialogOpen} onOpenChange={closePremiumDialog} />
        <RechargeSheet 
          isOpen={isRechargeSheetOpen}
          onOpenChange={closeRechargeSheet}
          balance={spendableCoins}
          onRecharge={handleRecharge}
        />
    </>
  )
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      <FirebaseClientProvider>
        <UIProvider>
            <AppBootstrapper>
              {children}
            </AppBootstrapper>
        </UIProvider>
      </FirebaseClientProvider>
    </ThemeProvider>
  );
}
