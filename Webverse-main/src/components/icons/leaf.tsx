import { SVGProps } from "react";

export function LeafIcon(props: SVGProps<SVGSVGElement>) {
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
            <path d="M11 20A7 7 0 0 1 4 13V7a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1.5a.5.5 0 0 0 .9.3l1.1-1.1a1 1 0 0 1 1.4 0l3.1 3.1a1 1 0 0 1 0 1.4L15.4 15a.5.5 0 0 0 .3.9H17a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-1.5a.5.5 0 0 0-.9-.3l-1.1 1.1a1 1 0 0 1-1.4 0z" />
            <path d="M4 13h4" />
        </svg>
    );
}
