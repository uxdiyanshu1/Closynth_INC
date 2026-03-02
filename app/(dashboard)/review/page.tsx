"use client";

import { Button } from "@/components/ui/button";
import { Download, ArrowLeft } from "lucide-react";
import { useWorkflow } from "@/lib/context/workflow-context";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function ReviewPage() {
  const router = useRouter();
  const { generatedImages, reset } = useWorkflow();

  const downloadImage = async (url: string, name: string) => {
    const res = await fetch(url);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleNewGeneration = () => {
    reset();
    router.push("/upload");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Generated Images</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {generatedImages.length} image{generatedImages.length !== 1 ? "s" : ""} generated
          </p>
        </div>
        <Button variant="outline" onClick={handleNewGeneration}>
          <ArrowLeft className="mr-2 h-4 w-4" /> New Generation
        </Button>
      </div>

      {generatedImages.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-muted-foreground mb-4">No images generated yet</p>
          <Button onClick={() => router.push("/upload")}>Start New Generation</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {generatedImages.map((url, i) => (
            <div key={i} className="relative group rounded-lg overflow-hidden bg-muted">
              <div className="relative aspect-[3/4]">
                <Image src={url} alt={`Generated image ${i + 1}`} fill className="object-cover" />
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="sm" variant="secondary" onClick={() => downloadImage(url, `closynth-${i + 1}.png`)}>
                  <Download className="h-4 w-4 mr-2" /> Download
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
