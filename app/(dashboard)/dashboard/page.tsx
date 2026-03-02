"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();

  return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center justify-center py-16 px-8 text-center">
          <div className="rounded-full bg-primary/10 p-6 mb-6">
            <Sparkles className="h-12 w-12 text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Closynth Virtual Try-On</h1>
          <p className="text-muted-foreground mb-8 text-sm">
            Upload a garment, pair it, pick a model, and generate.
          </p>
          <Button size="lg" className="gap-2" onClick={() => router.push("/upload")}>
            <Upload className="h-5 w-5" />
            Start — Upload Garment
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
