// API Calls
export const mockDetect = async (text, selectedModel) => {
  const res = await fetch("/api/detect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, model: selectedModel }),
  });
  return await res.json();
};

export const mockAnonymize = async (text, attributes, selectedModel, anonMode) => {
  const res = await fetch("/api/anonymize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ 
      text, 
      attributes, 
      model: selectedModel,
      use_deception: anonMode === "deceptive",
      use_addition: anonMode === "addition",
      use_deletion: anonMode === "deletion"
      // Base mode: all false (anonMode === "base")
    }),
  });
  return await res.json();
};

export const mockVerify = async (text, selectedModel) => {
  const res = await fetch("/api/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, model: selectedModel }),
  });
  return await res.json();
};
