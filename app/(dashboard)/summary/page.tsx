"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, ArrowLeft } from "lucide-react";
import { useWorkflow } from "@/lib/context/workflow-context";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function SummaryPage() {
  const router = useRouter();
  const { uploadedGarment, pairedGarment, selectedModel } = useWorkflow();

  if (!uploadedGarment || !selectedModel) {
    return (
      <div className="max-w-md mx-auto mt-20">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground mb-4">Please complete all previous steps</p>
            <Button onClick={() => router.push("/upload")}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Start Over
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Generate</h1>
          <p className="text-muted-foreground text-sm mt-1">Step 4 — Review and generate your virtual try-on</p>
        </div>
        <Button variant="outline" onClick={() => router.push("/style")}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center gap-6">
            <div className="text-center">
              <div className="relative h-48 w-36 rounded-lg overflow-hidden bg-muted mx-auto mb-2">
                <Image src={uploadedGarment.imageUrl} alt="Your garment" fill className="object-cover" />
              </div>
              <Badge variant="secondary" className="capitalize">{uploadedGarment.type}</Badge>
            </div>

            {pairedGarment && (
              <>
                <span className="text-2xl text-muted-foreground">+</span>
                <div className="text-center">
                  <div className="relative h-48 w-36 rounded-lg overflow-hidden bg-muted mx-auto mb-2">
                    <Image src={pairedGarment.imageUrl} alt="Paired garment" fill className="object-cover" />
                  </div>
                  <Badge variant="secondary" className="capitalize">{pairedGarment.type}</Badge>
                </div>
              </>
            )}

            <span className="text-2xl text-muted-foreground">→</span>
            <div className="text-center">
              <div className="relative h-48 w-36 rounded-lg overflow-hidden bg-muted mx-auto mb-2">
                <Image src={selectedModel.imageUrl} alt="Model" fill className="object-cover" />
              </div>
              <Badge variant="secondary">Model</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Button size="lg" className="w-full gap-2" onClick={() => router.push("/queue")}>
        <Sparkles className="h-5 w-5" /> Generate Virtual Try-On
      </Button>
    </div>
  );
}
