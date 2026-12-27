import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const strong = "break-all text-foreground";

export function ConsentMock() {
  return (
    <div className="mock-app flex items-center justify-center bg-background p-6 text-foreground">
      <Card className="w-full max-w-sm">
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 font-semibold">
            <Logo /> synapse
          </div>

          <p className="text-base font-semibold">Connect Assistant to your cluster</p>

          <p className="text-sm text-secondary">
            <strong className={strong}>Assistant</strong> will be able to run commands on the machines of <strong className={strong}>you@example.com</strong> (4 connected) without a sandbox, read results and remove machines.
          </p>

          <p className="text-sm text-secondary">
            You then go back to <strong className={strong}>assistant.example.com</strong>. Continue only if you started this.
          </p>

          <div className="space-y-2">
            <Button className="h-auto min-h-control w-full py-2">Continue as you@example.com</Button>
            <Button variant="outline" className="w-full">
              Cancel
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Access ends after 7 days, when you disconnect, or when you change your password. <span className="underline underline-offset-2">Use another cluster</span>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
