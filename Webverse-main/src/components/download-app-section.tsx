
'use client';

import Image from 'next/image';

const AppStoreButton = () => (
    <a href="#" aria-label="Download on the App Store" className="inline-flex items-center justify-center px-5 py-3 bg-black text-white rounded-lg opacity-50 cursor-not-allowed w-48 h-14 ring-1 ring-white/20">
        <svg className="w-7 h-7 mr-3" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-1.84.043-3.343 1.2-4.237 2.992-1.84 3.72-.46 9.71 1.568 12.91.89 1.408 1.917 2.993 3.385 2.993.434 0 1.21-.19 2.05-.19.84 0 1.52.19 1.98.19.646 0 1.74-.93 2.58-2.22.695-1.077 1.1-2.03 1.155-2.14-.04-.017-3.17-.998-3.21-4.78.04-3.33 2.33-4.66 2.45-4.75-.92-.93-2.32-1.05-2.73-1.05zm-.93 1.562c.433-.017.866.215 1.18.526.2.19.46.43.68.7-.38.2-.8.36-1.25.38-.69.04-1.3-.23-1.68-.48-.44-.29-.86-.6-1.04-.9.51-.31 1.11-.53 1.76-.56.12-.01.23-.01.35-.01z"></path>
        </svg>
        <div className="text-left">
            <p className="text-xs">Download on the</p>
            <p className="text-lg font-semibold -mt-1">App Store</p>
        </div>
    </a>
);

const GooglePlayButton = () => (
    <a href="#" aria-label="Get it on Google Play" className="inline-flex items-center justify-center px-5 py-3 bg-black text-white rounded-lg opacity-50 cursor-not-allowed w-48 h-14 ring-1 ring-white/20">
        <svg className="w-7 h-7 mr-3" viewBox="0 0 512 512" fill="currentColor">
            <path d="M325.3,234.3L104.6,9.1C99.2,5.8,92.5,8,89.5,14L10.3,312.3c-2.4,4.8,0.9,10.6,5.8,12.8L325.3,234.3z" />
            <path d="M495.9,252.1l-118-68.6L325.3,234.3l52.6,30.3l118-68.6C500.8,293.7,502.5,287.9,495.9,252.1z" />
            <path d="M377.9,294.6l-52.6-30.3L10.3,499.7C5.4,501.9,0.8,496.2,3.1,491.4L89.5,300.1L377.9,294.6z" />
        </svg>
        <div className="text-left">
            <p className="text-xs uppercase">Get it on</p>
            <p className="text-lg font-semibold -mt-1">Google Play</p>
        </div>
    </a>
);


export const DownloadAppSection = () => {
    return (
      <div className="py-16 border-t border-neutral-800 bg-black">
        <div className="container mx-auto max-w-lg text-center px-4">
          <h2 className="font-headline text-3xl font-bold text-white">Read on the Go</h2>
          <p className="mt-2 text-neutral-300 max-w-md mx-auto">Download the WebVerse app for the best offline reading experience and exclusive content.</p>
          
          <div className="mt-8 flex justify-center items-center flex-col sm:flex-row gap-4">
            <AppStoreButton />
            <GooglePlayButton />
          </div>
          
          <div className="mt-8 flex justify-center">
             <Image 
                src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=https://webverse.com&bgcolor=000000&color=FFFFFF&qzone=1&margin=0" 
                width={120} 
                height={120} 
                alt="QR Code to download the app"
                className="bg-white p-2 rounded-lg"
             />
          </div>

          <p className="mt-4 text-sm text-neutral-400">Scan to download. Coming soon to iOS and Android!</p>
        </div>
      </div>
    );
};
