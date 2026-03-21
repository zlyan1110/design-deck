export default function AppLoading() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      {/* Header skeleton */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm" style={{ boxShadow: '0 1px 12px rgba(0,0,0,0.05)' }}>
        <div className="max-w-[960px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#F0F0F0] animate-pulse" />
            <div className="w-24 h-5 rounded-lg bg-[#F0F0F0] animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-16 h-8 rounded-full bg-[#F0F0F0] animate-pulse" />
            <div className="w-16 h-8 rounded-full bg-[#F0F0F0] animate-pulse" />
          </div>
        </div>
      </div>

      {/* Content skeleton */}
      <div className="flex-1 px-6 py-8 max-w-[960px] mx-auto w-full">
        <div className="md:grid md:grid-cols-3 md:gap-8">
          {/* Left column */}
          <div className="md:col-span-2 space-y-5">
            {/* Greeting */}
            <div className="space-y-2">
              <div className="w-20 h-4 rounded bg-[#F0F0F0] animate-pulse" />
              <div className="w-48 h-8 rounded-lg bg-[#F0F0F0] animate-pulse" />
            </div>
            {/* Card */}
            <div className="bg-white rounded-3xl p-6 space-y-3" style={{ boxShadow: '0 2px 20px rgba(0,0,0,0.07)' }}>
              <div className="flex justify-between">
                <div className="w-32 h-6 rounded-full bg-[#F0F0F0] animate-pulse" />
                <div className="w-16 h-5 rounded bg-[#F0F0F0] animate-pulse" />
              </div>
              <div className="h-3 rounded-full bg-[#F0F0F0] animate-pulse" />
              <div className="w-40 h-4 rounded bg-[#F0F0F0] animate-pulse" />
            </div>
            {/* CTA */}
            <div className="h-16 rounded-3xl bg-[#F0F0F0] animate-pulse" />
          </div>
          {/* Right column */}
          <div className="hidden md:block space-y-3 mt-0">
            <div className="h-20 rounded-3xl bg-[#F0F0F0] animate-pulse" />
            <div className="h-20 rounded-3xl bg-[#F0F0F0] animate-pulse" />
            <div className="h-20 rounded-3xl bg-[#F0F0F0] animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  )
}
