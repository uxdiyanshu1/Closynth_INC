"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight } from "lucide-react";
import { useWorkflow } from "@/lib/context/workflow-context";
import { generateTryOn } from "@/lib/actions/generate";
import { useRouter } from "next/navigation";

export default function QueuePage() {
  const router = useRouter();
  const {
    uploadedGarment, pairedGarment, selectedModel,
    isGenerating, setIsGenerating,
    generatedImages, setGeneratedImages,
    generationError, setGenerationError,
  } = useWorkflow();
  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    if (!uploadedGarment || !selectedModel) return;

    hasStarted.current = true;
    setIsGenerating(true);
    setGenerationError(null);

    generateTryOn({
      garmentBase64: uploadedGarment.base64,
      pairImagePath: pairedGarment?.imageUrl || null,
      modelImagePath: selectedModel.imageUrl,
      isOnePiece: uploadedGarment.type === "one-piece",
    })
      .then((result) => {
        if (result.success) {
          setGeneratedImages(result.images);
        } else {
          setGenerationError(result.error || "Generation failed");
        }
      })
      .catch(() => {
        setGenerationError("Generation failed. Please try again.");
      })
      .finally(() => {
        setIsGenerating(false);
      });
  }, [uploadedGarment, selectedModel, pairedGarment, setIsGenerating, setGeneratedImages, setGenerationError]);

  // Auto-navigate to review when done
  useEffect(() => {
    if (!isGenerating && generatedImages.length > 0) {
      const t = setTimeout(() => router.push("/review"), 1500);
      return () => clearTimeout(t);
    }
  }, [isGenerating, generatedImages, router]);

  if (!uploadedGarment || !selectedModel) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">No generation in progress. <Button variant="link" onClick={() => router.push("/upload")}>Start over</Button></p>
      </div>
    );
  }

  const isCompleted = !isGenerating && generatedImages.length > 0;
  const isFailed = !isGenerating && !!generationError;

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
      {!isCompleted && !isFailed && (
        <>
          <Loader2 className="h-16 w-16 animate-spin text-primary" />
          <h1 className="text-2xl font-bold">Your images are processing</h1>
          <p className="text-muted-foreground text-sm">This may take a moment...</p>
        </>
      )}

      {isCompleted && (
        <>
          <div className="text-6xl">✓</div>
          <h1 className="text-2xl font-bold">Generation Complete</h1>
          <Button size="lg" onClick={() => router.push("/review")}>
            View Results <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </>
      )}

      {isFailed && (
        <>
          <div className="text-6xl">✗</div>
          <h1 className="text-2xl font-bold">Generation Failed</h1>
          <p className="text-muted-foreground text-sm">{generationError}</p>
          <Button variant="outline" onClick={() => router.push("/upload")}>Start Over</Button>
        </>
      )}
    </div>
  );
}
