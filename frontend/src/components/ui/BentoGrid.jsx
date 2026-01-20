"use client";

export function BentoGrid({ children, className = "" }) {
  return (
    <div className={`grid gap-4 ${className}`}>
      {children}
    </div>
  );
}

export function BentoCard({ 
  children, 
  className = "",
  span = 1,
  rowSpan = 1,
  style = {}
}) {
  const colSpanClasses = {
    1: "col-span-1",
    2: "col-span-2",
    3: "col-span-3",
    4: "col-span-4",
  };

  const rowSpanClasses = {
    1: "row-span-1",
    2: "row-span-2",
    3: "row-span-3",
  };

  return (
    <div 
      className={`bg-[#2a2a2a] rounded-3xl p-6 transition-all duration-300 hover:translate-y-[-4px] hover:shadow-[0_12px_40px_rgba(0,0,0,0.3)] ${colSpanClasses[span] || "col-span-1"} ${rowSpanClasses[rowSpan] || "row-span-1"} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
