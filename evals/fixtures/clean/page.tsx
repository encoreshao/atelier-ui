import { X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
export const Page = ({ onClose, label }) => (
  <main className="min-h-dvh bg-background text-foreground">
    <header className="sticky top-0 bg-background/95 backdrop-blur">
      <Button variant="ghost" size="icon" aria-label="Close" onClick={() => onClose({ reason: "x" })}>
        <X className="h-4 w-4" />
      </Button>
      <button className="p-2">
        <X />
        <span className="sr-only">Dismiss</span>
      </button>
      <button className="p-2">{label}</button>
      <input className="rounded border outline-none focus-visible:ring-2 focus-visible:ring-ring" />
    </header>
    <Card>
      <CardContent className="border-l border-border">
        <table>
          <thead>
            <tr><th className="text-xs uppercase tracking-wide text-muted-foreground">Name</th></tr>
          </thead>
        </table>
      </CardContent>
    </Card>
    <Card className="transition-colors">Second sibling card</Card>
    {/* atelier-ignore h-screen */}
    <div className="h-screen">waived inline</div>
  </main>
);
