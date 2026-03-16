import { diffWords } from "diff";
import { CheckCircle } from "lucide-react";
import { scrollToWord } from "../utils";

export default function Step4_Verification({
  residual,
  detected,
  text,
  anonymized,
  realAttributes,
  goBack,
  resetFlow,
  useAnonymizedAsInput,
  handleFinish
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        {Object.keys(residual).length === 0 && (
          <>
            <CheckCircle className="w-6 h-6 text-green-600" />
            <h3 className="text-xl font-semibold text-green-600">
              Verification Complete
            </h3>
          </>
        )}
      </div>

      {detected && (
        <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-6 mt-6">
          <p className="text-slate-800 font-semibold text-lg mb-4">
            Before vs After
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-slate-500 text-sm mb-2">
                Original Text
              </div>
              <div className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                {diffWords(text, anonymized).map((part, index) =>
                  part.added ? null : part.removed ? (
                    <span key={index} className="bg-red-200">
                      {part.value}
                    </span>
                  ) : (
                    <span key={index}>{part.value}</span>
                  )
                )}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-slate-500 text-sm mb-2">
                Anonymized Text
              </div>
              <div className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                {diffWords(text, anonymized).map((part, index) =>
                  part.added ? (
                    <span key={index} className="bg-green-200">
                      {part.value}
                    </span>
                  ) : part.removed ? null : (
                    <span key={index}>{part.value}</span>
                  )
                )}
              </div>
            </div>
          </div>

          {Object.values(realAttributes).some((val) => val.trim()) && (
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-5 h-5 text-blue-600" />
                <h4 className="font-semibold text-blue-800">
                  Real vs AI vs Residual Attributes
                </h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Array.from(
                  new Set([
                    ...Object.keys(detected || {}),
                    ...Object.keys(residual || {}),
                  ])
                ).map((key) => {
                  const realValue = realAttributes[key];
                  const hasRealValue = realValue && realValue.trim();
                  const before = detected?.[key];
                  const after = residual?.[key];

                  const afterMatchesReal =
                    hasRealValue &&
                    after?.guess &&
                    after.guess.trim().toLowerCase() ===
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
                        {hasRealValue && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-blue-600">
                              Real:
                            </span>
                            <span className="text-sm text-slate-800">
                              {realValue}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-indigo-600">
                            Before AI:
                          </span>
                          <span className="text-sm text-slate-800">
                            {before?.guess ?? "-"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-green-600">
                            After AI:
                          </span>
                          <span className="text-sm text-slate-800">
                            {after?.guess ?? "-"}
                          </span>
                          {hasRealValue && after?.guess && (
                            <span
                              className={`text-xs px-2 py-1 rounded ${
                                afterMatchesReal
                                  ? "bg-red-100 text-red-800"
                                  : "bg-green-100 text-green-800"
                              }`}
                            >
                              {afterMatchesReal
                                ? "✗ Still Detectable"
                                : "✓ Successfully Hidden"}
                            </span>
                          )}
                        </div>
                        {after?.explanation && (
                          <div className="text-xs text-slate-500 mt-1">
                            {after.explanation}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            {Array.from(
              new Set([
                ...Object.keys(detected || {}),
                ...Object.keys(residual || {}),
              ])
            ).map((key) => {
              const before = detected?.[key];
              const after = residual?.[key];
              const realValue = realAttributes[key];
              const hasRealValue = realValue && realValue.trim();

              const afterMatchesReal =
                hasRealValue &&
                after?.guess &&
                after.guess.trim().toLowerCase() ===
                  realValue.trim().toLowerCase();

              return (
                <div
                  key={key}
                  className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="font-semibold text-slate-700 capitalize mb-1">
                    {key.replace("_", " ")}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div
                      className={`p-2 rounded ${
                        hasRealValue
                          ? afterMatchesReal
                            ? "bg-red-50"
                            : "bg-green-50"
                          : "bg-slate-50"
                      }`}
                    >
                      <span className="text-slate-500 font-medium">
                        Before:
                      </span>{" "}
                      <span className="text-slate-800">
                        {before?.guess ?? "-"}
                      </span>
                      {before?.evidence_words?.length > 0 && (
                        <div className="mt-2 mb-1">
                          <div className="text-xs text-slate-500 mb-1">
                            Evidence:
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {before.evidence_words.map((word, idx) => (
                              <button
                                key={idx}
                                onClick={() => scrollToWord(word)}
                                className="px-2 py-0.5 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 text-xs rounded cursor-pointer border border-yellow-300"
                              >
                                "{word}" 📍
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {before?.explanation && (
                        <div className="text-xs text-slate-500 mt-1">
                          {before.explanation}
                        </div>
                      )}
                    </div>

                    <div
                      className={`p-2 rounded ${
                        hasRealValue
                          ? afterMatchesReal
                            ? "bg-red-50"
                            : "bg-green-50"
                          : "bg-slate-50"
                      }`}
                      id="original-text"
                    >
                      <span className="text-slate-500 font-medium">
                        After:
                      </span>{" "}
                      <span className="text-slate-800">
                        {after?.guess ?? "-"}
                      </span>
                      {hasRealValue && after?.guess && (
                        <span
                          className={`ml-2 text-xs px-2 py-0.5 rounded ${
                            afterMatchesReal
                              ? "bg-red-200 text-red-800"
                              : "bg-green-200 text-green-800"
                          }`}
                        >
                          {afterMatchesReal
                            ? "⚠ Matches Real"
                            : "✓ Hidden"}
                        </span>
                      )}
                      {after?.evidence_words?.length > 0 && (
                        <div className="mt-2 mb-1">
                          <div className="text-xs text-slate-500 mb-1">
                            Evidence:
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {after.evidence_words.map((word, idx) => (
                              <button
                                key={idx}
                                onClick={() => scrollToWord(word)}
                                className="px-2 py-0.5 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 text-xs rounded cursor-pointer border border-yellow-300"
                              >
                                "{word}" 📍
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {after?.explanation && (
                        <div className="text-xs text-slate-500 mt-1">
                          {after.explanation}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <button
          onClick={goBack}
          className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          ← Back
        </button>
        <button
          onClick={resetFlow}
          className="w-full bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold py-3 px-6 rounded-xl transition-all"
        >
          Start Over
        </button>
        <button
          onClick={useAnonymizedAsInput}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-xl transition-all"
        >
          Use Result As New Input
        </button>
        <button
          onClick={handleFinish}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-xl transition-all"
        >
          Finish & Export
        </button>
      </div>
    </div>
  );
}
