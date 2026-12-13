/** Separates only existing quoted dialogue; never invents or changes a teen's words. */
export function ConversationScene({ situation, prompt }: { situation: string; prompt: string }) {
  const promptQuote = [...prompt.matchAll(/[“"]([^”"]+)[”"]/g)].at(-1);
  const quote = promptQuote ?? [...situation.matchAll(/[“"]([^”"]+)[”"]/g)].at(-1);
  const source = promptQuote ? prompt : situation;
  const before = quote ? source.slice(0, quote.index).trim() : "";
  const after = quote ? source.slice(quote.index! + quote[0].length).trim() : "";
  return <div className="conversation-scene">
    <p className="eyebrow">A conversation to try</p>
    <div data-scenario-prompt className="scene-setup">
      {promptQuote ? <p>{situation}</p> : <p>{quote ? before : situation}</p>}
      {promptQuote && before && <p>{before}</p>}
    </div>
    {quote && <blockquote data-teen-opening className="teen-opening">“{quote[1]}”</blockquote>}
    {after && <p className="scene-invitation">{after}</p>}
    {!promptQuote && <p data-practice-prompt className="scene-invitation">{prompt}</p>}
  </div>;
}
