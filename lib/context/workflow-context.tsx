"use client";

import { createContext, useContext, useState, ReactNode } from "react";

export interface GarmentData {
  imageUrl: string; // blob URL or base64 data URL
  base64: string;   // raw base64 for sending to Gemini
  type: string;
}

export interface PairData {
  imageUrl: string; // static path like /garments/xxx.jpg
  type: string;
}

export interface ModelData {
  id: string;
  imageUrl: string; // static path like /models/model-1.webp
  name: string;
}

interface WorkflowState {
  uploadedGarment: GarmentData | null;
  setUploadedGarment: (g: GarmentData | null) => void;
  pairedGarment: PairData | null;
  setPairedGarment: (g: PairData | null) => void;
  selectedModel: ModelData | null;
  setSelectedModel: (m: ModelData | null) => void;
  generatedImages: string[];
  setGeneratedImages: (imgs: string[]) => void;
  isGenerating: boolean;
  setIsGenerating: (v: boolean) => void;
  generationError: string | null;
  setGenerationError: (e: string | null) => void;
  reset: () => void;
}

const WorkflowContext = createContext<WorkflowState | undefined>(undefined);

export function WorkflowProvider({ children }: { children: ReactNode }) {
  const [uploadedGarment, setUploadedGarment] = useState<GarmentData | null>(null);
  const [pairedGarment, setPairedGarment] = useState<PairData | null>(null);
  const [selectedModel, setSelectedModel] = useState<ModelData | null>(null);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const reset = () => {
    setUploadedGarment(null);
    setPairedGarment(null);
    setSelectedModel(null);
    setGeneratedImages([]);
    setIsGenerating(false);
    setGenerationError(null);
  };

  return (
    <WorkflowContext.Provider
      value={{
        uploadedGarment, setUploadedGarment,
        pairedGarment, setPairedGarment,
        selectedModel, setSelectedModel,
        generatedImages, setGeneratedImages,
        isGenerating, setIsGenerating,
        generationError, setGenerationError,
        reset,
      }}
    >
      {children}
    </WorkflowContext.Provider>
  );
}

export function useWorkflow() {
  const context = useContext(WorkflowContext);
  if (!context) throw new Error("useWorkflow must be used within WorkflowProvider");
  return context;
}
