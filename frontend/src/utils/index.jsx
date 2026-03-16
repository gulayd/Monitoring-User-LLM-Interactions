import { diffWords } from "diff";

export const parseExplanation = (text, selectedAttributes = null) => {
  if (!text) return null;
  
  // "|" ile ayrılmış parçalara böl
  const parts = text.split('|').map(p => p.trim()).filter(p => p);
  
  // Eğer selectedAttributes varsa, sadece seçilen attribute'ları filtrele
  const filteredParts = selectedAttributes && selectedAttributes.size > 0
    ? parts.filter((part) => {
        // **AttributeName** formatını kontrol et
        const match = part.match(/\*\*(.+?)\*\*:/);
        if (match) {
          const attributeName = match[1].trim();
          // Case-insensitive karşılaştırma ve underscore/space normalization
          const normalizedName = attributeName.replace(/\s+/g, '_').toLowerCase();
          return Array.from(selectedAttributes).some(selected => 
            selected.replace(/\s+/g, '_').toLowerCase() === normalizedName
          );
        }
        return true; // Eğer parse edilemezse göster (fallback)
      })
    : parts;
  
  return (
    <div className="space-y-3">
      {filteredParts.map((part, idx) => {
        // **Başlık**: İçerik → Açıklama formatını parse et
        const match = part.match(/\*\*(.+?)\*\*:\s*(.+?)(?:\s*→\s*(.+))?$/);
        
        if (match) {
          const [, header, content, explanation] = match;
          return (
            <div key={idx} className="bg-white rounded-lg p-3 border border-indigo-200">
              <div className="mb-1">
                <span className="font-bold text-indigo-700">{header}:</span>{' '}
                <span className="text-slate-800">{content}</span>
              </div>
              {explanation && (
                <div className="text-sm text-slate-600 italic ml-4">
                  → {explanation}
                </div>
              )}
            </div>
          );
        }
        
        return (
          <div key={idx} className="text-slate-800 bg-white rounded-lg p-3 border border-indigo-200">
            {part}
          </div>
        );
      })}
    </div>
  );
};

// Kelimeye scroll ve highlight fonksiyonu
export const scrollToWord = (word) => {
  const textContainer = document.getElementById("original-text");
  if (!textContainer) return;

  const originalHTML = textContainer.innerHTML;
  const regex = new RegExp(
    `(${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
    "gi"
  );
  const highlightedHTML = originalHTML.replace(
    regex,
    '<mark class="bg-yellow-400 animate-pulse px-1 rounded">$1</mark>'
  );

  textContainer.innerHTML = highlightedHTML;

  const mark = textContainer.querySelector("mark");
  if (mark) {
    mark.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  setTimeout(() => {
    textContainer.innerHTML = originalHTML;
  }, 3000);
};

// Helper for diff rendering
export const renderDiffWords = (originalText, anonymizedText, mode = 'both') => {
  return diffWords(originalText, anonymizedText).map((part, index) => {
    if (mode === 'removed') {
      return part.added ? null : part.removed ? (
        <span key={index} className="bg-red-200">
          {part.value}
        </span>
      ) : (
        <span key={index}>{part.value}</span>
      );
    } else if (mode === 'added') {
      return part.added ? (
        <span key={index} className="bg-green-200">
          {part.value}
        </span>
      ) : part.removed ? null : (
        <span key={index}>{part.value}</span>
      );
    }
    return <span key={index}>{part.value}</span>;
  });
};
