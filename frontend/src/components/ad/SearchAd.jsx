/** Drawn like a search result, so it keeps the look of one. */
export default function SearchAd({ creative }) {
  const headline = creative.headerVisible && creative.headline;
  const description = creative.descriptionVisible && creative.description;
  const titles = creative.headerVisible ? creative.extraHeadlines || [] : [];
  const texts = creative.descriptionVisible ? [description, ...(creative.extraDescriptions || [])].filter(Boolean) : [];

  return (
    <div className="min-h-60 flex flex-col justify-center px-7 py-6 bg-white text-[#4a4f55] text-[13px] leading-normal [font-family:Arial,Helvetica,sans-serif] [overflow-wrap:anywhere]">
      <p className="text-xs text-[#33383d]">
        <b>Ad</b> · {creative.displayUrl || "example.com"}
      </p>
      {headline && <h3 className="my-1 text-[17.5px] leading-[1.3] font-normal tracking-normal text-[#2b4a86]">{headline}</h3>}
      {texts.map((text, i) => (
        <p key={i} className={i ? "mt-1.5" : ""}>{text}</p>
      ))}
      {titles.length > 0 && <p className="mt-2 text-[13.5px] text-[#2b4a86]">{titles.join(" · ")}</p>}
    </div>
  );
}
