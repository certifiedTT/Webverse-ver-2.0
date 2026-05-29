import { Button } from '@/components/ui/button'
import { FileQuestion } from 'lucide-react'
import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="container mx-auto flex h-[calc(100vh-10rem)] items-center justify-center text-center">
      <div>
        <FileQuestion className="mx-auto h-24 w-24 text-primary/50" />
        <h1 className="mt-8 font-headline text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
          Page Not Found
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Oops! The page you're looking for seems to have gotten lost in another dimension.
        </p>
        <div className="mt-10 flex items-center justify-center gap-x-6">
          <Button asChild>
            <Link href="/">Go back home</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="mailto:contact@webverseapp.com">Contact support <span aria-hidden="true">&rarr;</span></Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
