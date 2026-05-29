import { SVGProps } from "react";

export function CoinIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <defs>
                <linearGradient id="coinGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style={{ stopColor: '#FFD700' }} />
                    <stop offset="100%" style={{ stopColor: '#FFA500' }} />
                </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="8" fill="url(#coinGradient)" stroke="none" />
            <path d="M12 7a5 5 0 0 0 -5 5a5 5 0 0 0 5 5a5 5 0 0 0 5 -5a5 5 0 0 0 -5 -5" stroke="#E6A200" strokeOpacity="0.5" fill="none"/>
            <path d="M12 14.5a2.5 2.5 0 0 0 0 -5" stroke="#E6A200" strokeOpacity="0.7" fill="none" strokeLinecap="butt"/>
        </svg>
    );
}
