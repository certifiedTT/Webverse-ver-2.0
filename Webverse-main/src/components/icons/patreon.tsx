
import { SVGProps } from "react";

export function PatreonIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-5 h-5"
        >
            <path d="M20.28,3.22a1,1,0,0,0-1.1.1,1,1,0,0,0-.46.85V19.78a1,1,0,0,0,1.55.85,1,1,0,0,0,.46-.85V4.17A1,1,0,0,0,20.28,3.22Z" />
            <path d="M10,13a6,6,0,1,0-6-6A6,6,0,0,0,10,13Z" />
        </svg>
    )
}
