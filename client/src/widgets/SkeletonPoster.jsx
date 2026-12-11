export default function SkeletonPoster() {
  return (
    <div className="bg-[#171724] border border-[#2A2A40] rounded-[20px] overflow-hidden animate-pulse">
      <div className="aspect-[3/4] bg-[#1F1F30]" />
      <div className="p-5 space-y-3">
        <div className="h-5 bg-[#2A2A40] rounded-full w-3/4" />
        <div className="h-3.5 bg-[#2A2A40] rounded-full w-1/2" />
        <div className="h-2 bg-[#2A2A40] rounded-full w-full mt-2" />
      </div>
    </div>
  );
}
