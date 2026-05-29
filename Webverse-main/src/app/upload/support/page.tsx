'use client'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { MessageCircleQuestion, Mail, BookOpen, ShieldCheck } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

export default function SupportPage() {
    return (
        <div className="space-y-10 animate-in fade-in duration-500">
            <div>
                <h1 className="font-headline text-3xl font-black tracking-tight">Creator Support</h1>
                <p className="text-muted-foreground font-medium">We're here to help you succeed on WebVerse.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-background border-none shadow-sm p-6 rounded-2xl flex flex-col items-center text-center">
                    <Mail className="w-8 h-8 text-primary mb-4" />
                    <h3 className="font-bold">Contact Staff</h3>
                    <p className="text-xs text-muted-foreground mt-2">Get direct help from our moderation and technical team.</p>
                </Card>
                <Card className="bg-background border-none shadow-sm p-6 rounded-2xl flex flex-col items-center text-center">
                    <BookOpen className="w-8 h-8 text-primary mb-4" />
                    <h3 className="font-bold">Creator Guide</h3>
                    <p className="text-xs text-muted-foreground mt-2">Best practices for formatting, scheduling, and promotion.</p>
                </Card>
                <Card className="bg-background border-none shadow-sm p-6 rounded-2xl flex flex-col items-center text-center">
                    <ShieldCheck className="w-8 h-8 text-primary mb-4" />
                    <h3 className="font-bold">IP Protection</h3>
                    <p className="text-xs text-muted-foreground mt-2">Information on how we handle copyright and original work.</p>
                </Card>
            </div>

            <Card className="bg-background border-none shadow-sm rounded-2xl overflow-hidden">
                <CardHeader>
                    <CardTitle className="font-headline font-bold">Frequently Asked Questions</CardTitle>
                    <CardDescription>Common questions from our creative community.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                        <AccordionItem value="item-1">
                            <AccordionTrigger className="font-bold">How often can I request a payout?</AccordionTrigger>
                            <AccordionContent>
                                You can request a payout whenever your balance exceeds $25.00. Processing typically takes 3-5 business days.
                            </AccordionContent>
                        </AccordionItem>
                        <AccordionItem value="item-2">
                            <AccordionTrigger className="font-bold">What is the recommended cover size?</AccordionTrigger>
                            <AccordionContent>
                                For the best look on all devices, we recommend 600x800px (3:4 ratio) in JPG or PNG format.
                            </AccordionContent>
                        </AccordionItem>
                        <AccordionItem value="item-3">
                            <AccordionTrigger className="font-bold">Can I add collaborators to an existing series?</AccordionTrigger>
                            <AccordionContent>
                                Yes, you can edit your series settings at any time to add or remove collaborators and adjust revenue splits.
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </CardContent>
            </Card>
        </div>
    );
}
