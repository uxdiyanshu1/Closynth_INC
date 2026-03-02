"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, ArrowRight, X } from "lucide-react";
import { useWorkflow } from "@/lib/context/workflow-context";
import { useRouter } from "next/navigation";
import Image from "next/image";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Strip the data:xxx;base64, prefix to get raw base64
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function UploadPage() {
  const router = useRouter();
  const { uploadedGarment, setUploadedGarment } = useWorkflow();
  const [preview, setPreview] = useState<string | null>(uploadedGarment?.imageUrl || null);
  const [garmentType, setGarmentType] = useState<string>(uploadedGarment?.type || "top");

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    const base64 = await fileToBase64(file);
    setPreview(blobUrl);
    setUploadedGarment({ imageUrl: blobUrl, base64, type: garmentType });
  }, [garmentType, setUploadedGarment]);

  const clearFile = () => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setUploadedGarment(null);
  };

  const handleTypeChange = (val: string) => {
    setGarmentType(val);
    if (uploadedGarment) {
      setUploadedGarment({ ...uploadedGarment, type: val });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Upload Garment</h1>
          <p className="text-muted-foreground text-sm mt-1">Step 1 — Upload the garment you want to try on</p>
        </div>
        {uploadedGarment && (
          <Button onClick={() => router.push("/pair")}>
            Next: Select Pair <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="pt-6">
          {!preview ? (
            <label className="border-2 border-dashed rounded-lg p-12 text-center hover:border-primary transition-colors cursor-pointer block">
              <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
              <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-1">Drop your garment image here</h3>
              <p className="text-sm text-muted-foreground">or click to browse</p>
            </label>
          ) : (
            <div className="space-y-4">
              <div className="relative aspect-[3/4] max-h-[500px] mx-auto rounded-lg overflow-hidden bg-muted">
                <Image src={preview} alt="Garment preview" fill className="object-contain" />
                <Button variant="secondary" size="icon" className="absolute top-2 right-2" onClick={clearFile}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="text-sm font-medium mb-1 block">Garment Type</label>
                  <Select value={garmentType} onValueChange={handleTypeChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="top">Top</SelectItem>
                      <SelectItem value="bottom">Bottom</SelectItem>
                      <SelectItem value="one-piece">One Piece (Dress)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="mt-6" onClick={() => router.push("/pair")}>
                  Next: Select Pair <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
