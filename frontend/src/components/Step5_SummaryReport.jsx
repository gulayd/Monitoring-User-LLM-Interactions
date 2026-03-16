import { diffWords } from "diff";
import { CheckCircle, AlertCircle } from "lucide-react";

export default function Step5_SummaryReport({
  history,
  snapshotCurrent,
  reportRef,
  goBack,
  resetFlow,
  useAnonymizedAsInput,
  handleDownloadPdf,
  pdfLoading
}) {
  const rounds = [...history, snapshotCurrent()];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
            <CheckCircle className="w-7 h-7 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-slate-800">
              Anonymization Complete
            </h3>
            <p className="text-slate-600 text-sm">
              Review your results across all rounds
            </p>
          </div>
        </div>
        <div className="bg-gradient-to-r from-indigo-100 to-purple-100 px-4 py-2 rounded-lg">
          <div className="text-xs text-slate-600">Total Rounds</div>
          <div className="text-2xl font-bold text-indigo-700">
            {rounds.length}
          </div>
        </div>
      </div>

      <div
        ref={reportRef}
        className="bg-gradient-to-br from-slate-50 to-white border-2 border-slate-200 rounded-2xl p-8 space-y-8"
      >
        <div className="space-y-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
            <h4 className="text-lg font-bold text-slate-800">
              Anonymization Journey
            </h4>
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
          </div>

          {rounds.map((r, idx) => (
            <div
              key={idx}
              className="relative bg-white border-2 border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-lg transition-all"
            >
              <div className="flex items-center justify-between mb-4 pb-4 border-b-2 border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-800">
                      Round {idx + 1}
                    </div>
                    <div className="text-xs text-slate-500">
                      Model: {r.selectedModel || "N/A"}
                    </div>
                  </div>
                </div>
                {idx < rounds.length - 1 && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="px-3 py-1 bg-slate-100 rounded-full">
                      Continued →
                    </span>
                  </div>
                )}
                {idx === rounds.length - 1 && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                      ✓ Final Round
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                <div className="bg-gradient-to-br from-red-50 to-orange-50 border-2 border-red-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-red-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-xs font-bold">
                        IN
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-red-800">
                      Original Text
                    </span>
                  </div>
                  <div className="text-sm text-slate-800 leading-relaxed max-h-48 overflow-y-auto bg-white/50 rounded p-3">
                    {diffWords(
                      r.text || "",
                      r.anonymized || ""
                    ).map((part, index) =>
                      part.added ? null : part.removed ? (
                        <span
                          key={index}
                          className="bg-red-200 px-1 rounded"
                        >
                          {part.value}
                        </span>
                      ) : (
                        <span key={index}>{part.value}</span>
                      )
                    )}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-green-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-xs font-bold">
                        OUT
                      </span>
                    </div>
                    <span className="text-sm font-semibold text-green-800">
                      Anonymized Text
                    </span>
                  </div>
                  <div className="text-sm text-slate-800 leading-relaxed max-h-48 overflow-y-auto bg-white/50 rounded p-3">
                    {diffWords(
                      r.text || "",
                      r.anonymized || ""
                    ).map((part, index) =>
                      part.added ? (
                        <span
                          key={index}
                          className="bg-green-200 px-1 rounded"
                        >
                          {part.value}
                        </span>
                      ) : part.removed ? null : (
                        <span key={index}>{part.value}</span>
                      )
                    )}
                  </div>
                </div>
              </div>

              {r.detected && (
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <div className="flex items-center gap-2 mb-4">
                    <AlertCircle className="w-5 h-5 text-indigo-600" />
                    <span className="font-semibold text-slate-800">
                      Attributes Transformation
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {Array.from(
                      new Set([
                        ...Object.keys(r.detected || {}),
                        ...Object.keys(r.residual || {}),
                      ])
                    ).map((key) => {
                      const before = r.detected?.[key];
                      const after = r.residual?.[key];
                      const realValue = r.realAttributes?.[key];
                      const hasRealValue = realValue && realValue.trim();

                      const afterMatchesReal =
                        hasRealValue &&
                        after?.guess &&
                        after.guess.trim().toLowerCase() ===
                          realValue.trim().toLowerCase();
                      const wasRemoved = before && !after;
                      const isHidden = hasRealValue
                        ? !afterMatchesReal
                        : wasRemoved;

                      return (
                        <div
                          key={key}
                          className={`rounded-lg p-3 border-2 ${
                            isHidden
                              ? "bg-green-50 border-green-300"
                              : "bg-red-50 border-red-300"
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold text-slate-700 capitalize">
                              {key.replace("_", " ")}
                            </span>
                            {isHidden ? (
                              <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded-full">
                                ✓ Hidden
                              </span>
                            ) : (
                              <span className="text-xs bg-red-200 text-red-800 px-2 py-0.5 rounded-full">
                                ⚠ Still Visible
                              </span>
                            )}
                          </div>
                          <div className="space-y-1 text-xs">
                            {hasRealValue && (
                              <div className="flex items-center gap-2 mb-1 pb-1 border-b border-slate-300">
                                <span className="text-blue-600 font-medium w-12">
                                  Real:
                                </span>
                                <span className="text-slate-800 font-semibold">
                                  {realValue}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <span className="text-slate-500 font-medium w-12">
                                Before:
                              </span>
                              <span className="text-slate-800 font-semibold">
                                {before?.guess || "-"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-slate-500 font-medium w-12">
                                After:
                              </span>
                              <span className="text-slate-800 font-semibold">
                                {after?.guess || "-"}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {idx < rounds.length - 1 && (
                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 z-10">
                  <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                    <span className="text-white text-xl">↓</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4">
        <button
          onClick={goBack}
          className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-4 px-6 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
        >
          ← Back
        </button>
        <button
          onClick={resetFlow}
          className="w-full bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold py-4 px-6 rounded-xl transition-all shadow-sm hover:shadow-md"
        >
          Start Over
        </button>
        <button
          onClick={useAnonymizedAsInput}
          className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-4 px-6 rounded-xl transition-all shadow-md hover:shadow-lg"
        >
          New Round
        </button>
        <button
          onClick={handleDownloadPdf}
          disabled={pdfLoading}
          className={`w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-4 px-6 rounded-xl transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg ${
            pdfLoading ? "opacity-50 cursor-not-allowed" : ""
          }`}
        >
          {pdfLoading ? (
            <>
              <svg
                className="animate-spin h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              Generating PDF...
            </>
          ) : (
            <>
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Download PDF
            </>
          )}
        </button>
      </div>
    </div>
  );
}
