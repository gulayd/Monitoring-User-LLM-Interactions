import { Shield } from "lucide-react";

export default function Header() {
  return (
    <div className="text-center mb-8 sm:mb-10">
      <div className="flex items-center justify-center gap-3 mb-3">
        <Shield className="w-10 h-10 sm:w-12 sm:h-12 text-indigo-600" />
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
          LLM Anonymizer
        </h1>
      </div>
      <p className="text-slate-600 text-lg sm:text-xl">
        Detect, anonymize, and verify personal attributes in text
      </p>
    </div>
  );
}
