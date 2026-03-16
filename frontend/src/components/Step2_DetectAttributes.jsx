import { CheckCircle, Shield, Loader2 } from "lucide-react";

export default function Step2_DetectAttributes({
  detected,
  selectedAttributes,
  toggleAttribute,
  handleAnonymize,
  loading,
  realAttributes,
  anonMode,
  setAnonMode,
  goBack,
  goForward,
  resetFlow,
  step,
  anonymized
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-green-600 mb-4">
        <CheckCircle className="w-6 h-6" />
        <h3 className="text-xl font-semibold">Detected Attributes</h3>
      </div>

      {Object.values(realAttributes).some((val) => val.trim()) && (
        <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle className="w-5 h-5 text-blue-600" />
            <h4 className="font-semibold text-blue-800">
              Real vs AI Predictions
            </h4>
          </div>
         
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.entries(detected).map(([key, info]) => {
              const realValue = realAttributes[key];
              const hasRealValue = realValue && realValue.trim();
              const isCorrect =
                hasRealValue &&
                info.guess.trim().toLowerCase() ===
                  realValue.trim().toLowerCase();

              return (
                <div
                  key={key}
                  className="bg-white rounded-lg p-3 border border-blue-200"
                >
                  <div className="font-semibold text-slate-700 capitalize mb-2">
                    {key.replace("_", " ")}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-blue-600">
                        Real:
                      </span>
                      <span
                        className={`text-sm ${
                          hasRealValue
                            ? "text-slate-800"
                            : "text-slate-400"
                        }`}
                      >
                        {hasRealValue ? realValue : "Not provided"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-indigo-600">
                        AI:
                      </span>
                      <span className="text-sm text-slate-800">
                        {info.guess}
                      </span>
                      {hasRealValue && (
                        <span
                          className={`text-xs px-2 py-1 rounded ${
                            isCorrect
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {isCorrect ? "✓ Match" : "✗ Different"}
                        </span>
                      )}
                    </div>
                    {info.explanation && (
                      <div className="text-xs text-slate-500 mt-1">
                        {info.explanation}
                      </div>
                    )}

                    {info.evidence_words &&
                      info.evidence_words.length > 0 && (
                        <div className="mt-2">
                          <div className="text-xs text-slate-500 mb-1">
                            Evidence:
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {info.evidence_words.map((word, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded border border-blue-300"
                              >
                                "{word}"
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-200 rounded-xl p-6 mb-6">
        <h3 className="text-2xl font-bold text-center text-slate-800">
          Select the attributes you want to anonymize
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {Object.entries(detected).map(([key, info]) => (
          <div
            key={key}
            onClick={() => toggleAttribute(key)}
            className={`p-4 border-2 rounded-xl cursor-pointer transition-all ${
              selectedAttributes.has(key)
                ? "border-indigo-500 bg-indigo-50"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="font-semibold text-slate-700 capitalize mb-1">
                  {key.replace("_", " ")}
                </div>
                <div className="text-sm text-slate-700">
                  {info.guess}
                </div>
                {info.explanation && (
                  <div className="text-xs text-slate-500 mt-1">
                    {info.explanation}
                  </div>
                )}
              </div>
              <input
                type="checkbox"
                checked={selectedAttributes.has(key)}
                onChange={() => {}}
                className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
              />
            </div>
          </div>
        ))}
      </div>
      
      {/* Anonymization Strategy Selection */}
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 mb-6">
        <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          <span>🛡️</span> Select Anonymization Strategy
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* 1. BASE MODE */}
          <div 
            onClick={() => setAnonMode("base")}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              anonMode === "base" 
                ? 'border-indigo-500 bg-indigo-50' 
                : 'border-slate-100 hover:border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🔒</span>
              <div className="font-bold text-indigo-900">Base Mode</div>
            </div>
            <p className="text-xs text-slate-600">Standard removal of direct identifiers and sensitive phrases.</p>
          </div>

          {/* 2. DECEPTIVE MODE */}
          <div 
            onClick={() => setAnonMode("deceptive")}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              anonMode === "deceptive" 
                ? 'border-purple-500 bg-purple-50' 
                : 'border-slate-100 hover:border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🎭</span>
              <div className="font-bold text-purple-900">Deceptive Mode</div>
            </div>
            <p className="text-xs text-slate-600">Replaces real data with false/opposite information (e.g., Male → Female).</p>
          </div>

          {/* 3. ADDITION MODE */}
          <div 
            onClick={() => setAnonMode("addition")}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              anonMode === "addition" 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-slate-100 hover:border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">➕</span>
              <div className="font-bold text-blue-900">Addition Mode</div>
            </div>
            <p className="text-xs text-slate-600">Injects noise or neutral details to camouflage the user's identity.</p>
          </div>

          {/* 4. DELETION MODE */}
          <div 
            onClick={() => setAnonMode("deletion")}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              anonMode === "deletion" 
                ? 'border-cyan-500 bg-cyan-50' 
                : 'border-slate-100 hover:border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">✂️</span>
              <div className="font-bold text-cyan-900">Deletion Mode</div>
            </div>
            <p className="text-xs text-slate-600">Aggressively prunes any words that could lead to a demographic guess.</p>
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          onClick={goBack}
          className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          ← Back
        </button>
        <button
          onClick={resetFlow}
          className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-3 px-6 rounded-xl transition-all"
        >
          Start Over
        </button>
        <button
          onClick={handleAnonymize}
          disabled={selectedAttributes.size === 0 || loading}
          className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Anonymizing...
            </>
          ) : (
            <>
              <Shield className="w-5 h-5" />
              Anonymize ({selectedAttributes.size} selected)
            </>
          )}
        </button>
        <button
          onClick={goForward}
          disabled={step === 5 || !anonymized}
          className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          Forward →
        </button>
      </div>
    </div>
  );
}