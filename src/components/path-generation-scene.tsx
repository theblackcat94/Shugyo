"use client";

type PathGenerationSceneProps = {
  active: boolean;
  message?: string;
};

export function PathGenerationScene({ active, message = "Walking the path..." }: PathGenerationSceneProps) {
  if (!active) {
    return null;
  }

  return (
    <div className="path-gen-overlay fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#080808]/92 px-6 backdrop-blur-sm">
      <div aria-hidden className="path-gen-scene relative h-56 w-full max-w-lg overflow-hidden rounded-lg border border-stone-800">
        <div className="path-gen-sky" />
        <div className="path-gen-trees path-gen-trees-back" />
        <div className="path-gen-trees path-gen-trees-mid" />
        <div className="path-gen-ground" />
        <div className="path-gen-trail" />
        <div className="path-gen-walker" />
        <div className="path-gen-mist" />
      </div>
      <div className="text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-stone-500">Shugyo</p>
        <p className="mt-2 text-lg font-semibold text-stone-100">{message}</p>
        <p className="mt-2 text-sm text-stone-500">Shaping your first path from what you shared.</p>
      </div>
    </div>
  );
}
