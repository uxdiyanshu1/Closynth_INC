"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, ArrowLeft, Check } from "lucide-react";
import { useWorkflow } from "@/lib/context/workflow-context";
import { useRouter } from "next/navigation";
import Image from "next/image";

const MODELS = Array.from({ length: 14 }, (_, i) => ({
  id: `model-${i + 1}`,
  name: `Model ${i + 1}`,
  imageUrl: `/models/model-${i + 1}.webp`,
}));

export default function StylePage() {
  const router = useRouter();
  const { uploadedGarment, selectedModel, setSelectedModel } = useWorkflow();

  useEffect(() => {
    if (!uploadedGarment) router.push("/upload");
  }, [uploadedGarment, router]);

  if (!uploadedGarment) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Select Model</h1>
          <p className="text-muted-foreground text-sm mt-1">Step 3 — Choose a model for the virtual try-on</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/pair")}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          <Button onClick={() => router.push("/summary")} disabled={!selectedModel}>
            Next: Generate <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {MODELS.map((model) => {
          const isSelected = selectedModel?.id === model.id;
          return (
            <Card
              key={model.id}
              className={`cursor-pointer transition-all hover:shadow-md ${isSelected ? "ring-2 ring-primary" : ""}`}
              onClick={() => setSelectedModel(model)}
            >
              <CardContent className="p-0">
                <div className="relative aspect-[3/4] rounded-t-lg overflow-hidden bg-muted">
                  <Image src={model.imageUrl} alt={model.name} fill className="object-cover" />
                  {isSelected && (
                    <div className="absolute top-2 right-2 bg-primary rounded-full p-1">
                      <Check className="h-4 w-4 text-primary-foreground" />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="text-sm font-medium truncate">{model.name}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
