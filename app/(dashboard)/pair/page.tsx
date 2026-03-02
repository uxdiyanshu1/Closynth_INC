"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ArrowLeft, Check } from "lucide-react";
import { useWorkflow } from "@/lib/context/workflow-context";
import { useRouter } from "next/navigation";
import Image from "next/image";

const GARMENT_LIBRARY = [
  { id: "g1", name: "Garment 1", imageUrl: "/garments/000025_1.jpg", type: "bottom" },
  { id: "g2", name: "Garment 2", imageUrl: "/garments/000031_1.jpg", type: "bottom" },
  { id: "g3", name: "Garment 3", imageUrl: "/garments/000056_1.jpg", type: "bottom" },
  { id: "g4", name: "Garment 4", imageUrl: "/garments/013582.jpg", type: "top" },
  { id: "g5", name: "Garment 5", imageUrl: "/garments/013584.jpg", type: "top" },
  { id: "g6", name: "Garment 6", imageUrl: "/garments/013599.jpg", type: "top" },
  { id: "g7", name: "Garment 7", imageUrl: "/garments/013601.jpg", type: "bottom" },
  { id: "g8", name: "Garment 8", imageUrl: "/garments/013625.jpg", type: "top" },
  { id: "g9", name: "Garment 9", imageUrl: "/garments/013647.jpg", type: "bottom" },
];

export default function PairPage() {
  const router = useRouter();
  const { uploadedGarment, pairedGarment, setPairedGarment } = useWorkflow();

  useEffect(() => {
    if (!uploadedGarment) router.push("/upload");
  }, [uploadedGarment, router]);

  // Skip pairing for one-piece
  useEffect(() => {
    if (uploadedGarment?.type === "one-piece") {
      setPairedGarment(null);
      router.push("/style");
    }
  }, [uploadedGarment, setPairedGarment, router]);

  if (!uploadedGarment) return null;

  // Show opposite type garments
  const oppositeType = uploadedGarment.type === "top" ? "bottom" : "top";
  const items = GARMENT_LIBRARY.filter((g) => g.type === oppositeType);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Select Pair</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Step 2 — Choose a {oppositeType} to pair with your garment
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/upload")}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          <Button onClick={() => router.push("/style")} disabled={!pairedGarment}>
            Next: Select Model <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <p className="text-sm font-medium mb-3">Your uploaded garment</p>
          <div className="flex items-center gap-4">
            <div className="relative h-32 w-24 rounded-lg overflow-hidden bg-muted flex-shrink-0">
              <Image src={uploadedGarment.imageUrl} alt="Your garment" fill className="object-cover" />
            </div>
            <div>
              <Badge variant="secondary" className="capitalize">{uploadedGarment.type}</Badge>
              <p className="text-sm text-muted-foreground mt-1">Select a matching {oppositeType} below</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground text-sm">No matching garments in library</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {items.map((item) => {
            const isSelected = pairedGarment?.imageUrl === item.imageUrl;
            return (
              <Card
                key={item.id}
                className={`cursor-pointer transition-all hover:shadow-md ${isSelected ? "ring-2 ring-primary" : ""}`}
                onClick={() => setPairedGarment({ imageUrl: item.imageUrl, type: item.type })}
              >
                <CardContent className="p-0">
                  <div className="relative aspect-[3/4] rounded-t-lg overflow-hidden bg-muted">
                    <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />
                    {isSelected && (
                      <div className="absolute top-2 right-2 bg-primary rounded-full p-1">
                        <Check className="h-4 w-4 text-primary-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
